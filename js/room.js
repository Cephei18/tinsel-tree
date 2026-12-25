// Shared room: a last-write-wins map kept in sync over public MQTT relays.
// Everything on the wire is AES-GCM encrypted with a key derived from the invite
// link's #fragment, which browsers never send to any server.
import mqtt from '../vendor/mqtt.js';
import { parse, format } from './snowman.js';

// All three pass live messages. Only those marked `keeps` really store retained copies (tested; EMQX discards them).
const RELAYS = [
  { url: 'wss://broker.hivemq.com:8884/mqtt', keeps: true },
  { url: 'wss://public.cloud.shiftr.io', keeps: true, username: 'public', password: 'public' }, // shiftr's published guest login
  { url: 'wss://broker.emqx.io:8084/mqtt' },
];
const MAX_ITEMS = 900, MAX_STROKES = 160, MAX_PEERS = 12, MAX_BYTES = 260000, FRESH = 15 * 60e3;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64url = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
export const uid = (n = 9) => b64url(crypto.getRandomValues(new Uint8Array(n)));

const num = (v, lo, hi, d) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const col = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const vec = (v, n, m = 60) => Array.isArray(v) && v.length === n && v.every(Number.isFinite) ? v.map(x => num(x, -m, m, 0)) : null;

// Names are used as lookup keys elsewhere, so only known ones may pass. The first is the fallback.
const one = (v, list) => list.includes(v) ? v : list[0];
const STYLES = { light: ['bulb', 'fairy', 'round', 'star', 'icicle'], garland: ['tinsel', 'beads', 'ribbon', 'popcorn'], mound: ['pile', 'dig'], frost: ['frost'] };
const SETTINGS = {
  topper: v => one(v, ['topStar', 'topNorth', 'topAngel', 'topFlake', 'topBow', 'none']), topperColor: v => col(v, '#ffcf5a'), topperSize: v => num(v, .5, 2.5, 1),
  mood: v => one(v, ['midnight', 'aurora', 'dusk', 'morning']), snow: v => num(v, 0, 1, .4), wind: v => num(v, -1, 1, .1), frost: v => num(v, 0, 1, .4),
  bright: v => num(v, 0, 2, 1), lit: v => !!v, train: v => !!v, treeColor: v => col(v, '#1f5b35'), song: v => one(v, ['off', 'jingle', 'silent', 'wish', 'deck']),
};

/** Turn untrusted peer data into a well-formed value, or null to reject it. */
export function clean(id, d) {
  if (typeof id !== 'string' || id.length > 40 || !d || typeof d !== 'object') return null;
  if (id.startsWith('set:')) {
    const f = Object.hasOwn(SETTINGS, id.slice(4)) && SETTINGS[id.slice(4)];
    return f ? { v: f(d.v) } : null;
  }
  const by = str(d.by, 24);
  if (d.k === 'deco') {
    const p = vec(d.p, 3); if (!p) return null;
    const o = { k: 'deco', t: str(d.t, 16), p, yaw: num(d.yaw, -50, 50, 0), s: ['tree', 'ground', 'wall'].includes(d.s) ? d.s : 'tree',
      c: col(d.c, '#c8102e'), f: ['gloss', 'matte', 'glitter', 'glow'].includes(d.f) ? d.f : 'gloss', z: num(d.z, .3, 4, 1), r: num(d.r, -50, 50, 0), by };
    if (d.txt) o.txt = str(d.txt, 90);
    if (o.t === 'build') o.sm = format(parse(d.sm));
    if (typeof d.img === 'string' && d.img.length < 30000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.img)) o.img = d.img;
    return o;
  }
  if (['light', 'garland', 'mound', 'frost'].includes(d.k)) {
    if (!Array.isArray(d.pts) || !d.pts.length || d.pts.length > 420) return null;
    const pts = d.pts.map(p => vec(p, 3)); if (pts.includes(null)) return null;
    return { k: d.k, pts, st: one(d.st, STYLES[d.k]), pal: Array.isArray(d.pal) && d.pal.length ? d.pal.slice(0, 8).map(c => col(c, '#ffffff')) : ['#ffd9a0'],
      m: one(d.m, ['steady', 'twinkle', 'chase', 'fade']), z: num(d.z, .3, 4, 1), by };
  }
  return null;
}

export class Room extends EventTarget {
  constructor(secret, me) {
    super();
    this.secret = secret; this.me = me; this.id = uid(6);
    this.state = new Map();           // id -> { t, c, d } ; d === null is a tombstone
    this.peers = new Map(); this.seen = new Set(); this.clients = []; this.clock = 0; this.saved = true;
    this.sendQueue = new Map(); this.online = 0;
  }
  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  get(id) { return this.state.get(id)?.d ?? undefined; }
  setting(name, fallback) { const e = this.get('set:' + name); return e ? e.v : fallback; }
  entries() { return [...this.state].filter(([, e]) => e.d); }

  async open() {
    const bits = await crypto.subtle.digest('SHA-256', enc.encode('tinsel-topic:' + this.secret));
    const key = await crypto.subtle.digest('SHA-256', enc.encode('tinsel-key:' + this.secret));
    this.topic = 'tinsel/v1/' + b64url(new Uint8Array(bits)).slice(0, 26);
    this.key = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt', 'decrypt']);
    this.storeKey = 'tinsel:' + this.topic.slice(-26);
    try { this.merge(JSON.parse(localStorage.getItem(this.storeKey) || '[]'), true); } catch { /* fresh start */ }

    for (const { url, keeps, ...login } of RELAYS) {
      const c = mqtt.connect(url, { clientId: 'tn' + uid(9), connectTimeout: 9000, reconnectPeriod: 3000, keepalive: 30, clean: true, ...login });
      c.keeps = keeps; c.sent = [];
      c.on('connect', () => c.subscribe([this.topic + '/ev', this.topic + '/snap/+'], err => {
        if (err) return;
        this.count(); this.cast({ a: 'hello', ...this.me });
        c.sent = []; c.readyAt = Date.now() + 1500; // let the existing copy arrive first, so a newcomer never overwrites it
        setTimeout(() => this.snapshot(), 1600);
      }));
      c.on('close', () => { c.readyAt = Infinity; this.count(); });
      c.on('error', () => {});
      c.on('message', (t, payload) => this.receive(payload));
      this.clients.push(c);
    }
    this.beat = setInterval(() => {
      this.cast({ a: 'here', ...this.me, ...this.pose });
      if (!this.saved && !this.snapT) this.snapshot();   // retry until a relay confirms
      const now = Date.now();
      for (const [id, p] of this.peers) if (now - p.at > 16000) this.drop(id);
    }, 5000);
    addEventListener('visibilitychange', () => { if (document.hidden && !this.saved) this.snapshot(); });
    addEventListener('pagehide', () => { this.save(); this.cast({ a: 'bye' }); });
  }
  /** Token bucket: about `rate` per second on average, with a burst of ten seconds' worth. */
  allow(name, rate) {
    const b = (this.buckets ??= {})[name] ??= { n: rate * 10, t: Date.now() }, now = Date.now();
    b.n = Math.min(rate * 10, b.n + (now - b.t) / 1000 * rate); b.t = now; if (b.n < 1) return false; b.n--; return true;
  }
  strokes() { let n = 0; for (const e of this.state.values()) if (e.d?.pts) n++; return n; }
  count() { this.online = this.clients.filter(c => c.connected).length; this.emit('status', this.online); }
  drop(id) { const p = this.peers.get(id); if (p) { this.peers.delete(id); this.emit('leave', p); } }

  async seal(obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify(obj))));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out;
  }
  async cast(msg) {
    if (!this.key) return;
    const body = await this.seal({ ...msg, id: this.id, n: uid(6), at: Date.now() });
    for (const c of this.clients) if (c.connected) c.publish(this.topic + '/ev', body);
  }
  async receive(payload) {
    if (payload.length > MAX_BYTES || !this.allow('all', 150)) return; // drop floods before spending time decrypting
    let m;
    try {
      const u = new Uint8Array(payload);
      m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, this.key, u.slice(12))));
    } catch { return; }
    if (!m || m.id === this.id || typeof m.id !== 'string' || typeof m.n !== 'string' || this.seen.has(m.n)) return;
    this.seen.add(m.n); if (this.seen.size > 3000) this.seen = new Set([...this.seen].slice(-1000));
    if (m.a === 'state') return this.merge(m.e);
    if (!(Math.abs(Date.now() - m.at) < FRESH)) return;              // a relay can't replay old chats or snowballs
    if (m.a === 'bye') return this.drop(m.id);
    if (m.a === 'hello' || m.a === 'here') {
      if (!this.peers.has(m.id) && (this.peers.size >= MAX_PEERS || m.id.length > 16 || !this.allow('join', 1))) return;
      const isNew = !this.peers.has(m.id), p = this.peers.get(m.id) || { id: m.id };
      Object.assign(p, { name: str(m.name, 24) || 'Friend', color: col(m.color, '#c8102e'), at: Date.now() });
      if (Number.isFinite(m.az)) p.az = m.az;
      this.peers.set(m.id, p);
      if (isNew) { this.emit('join', p); this.cast({ a: 'here', ...this.me, ...this.pose }); }
      if (m.a === 'hello' && this.allow('sync', .5)) setTimeout(() => this.sendAll(), Math.random() * 500);
      return this.emit('peers');
    }
    const from = this.peers.get(m.id);
    if (from) { from.at = Date.now(); this.emit('event', { m, from }); }
  }

  /** Merge remote (or stored) entries; newest timestamp wins, client id breaks ties. */
  merge(list, local = false) {
    if (!Array.isArray(list)) return;
    const limit = Date.now() + 864e5; let changed = false;
    for (const e of list) {
      if (!Array.isArray(e)) continue;
      const [id, t, c, raw] = e;
      if (typeof id !== 'string' || !Number.isFinite(t) || t > limit || typeof c !== 'string') continue;
      const cur = this.state.get(id);
      if (cur && (cur.t > t || (cur.t === t && cur.c >= c))) continue;
      const d = raw === null ? null : clean(id, raw);
      if (raw !== null && !d) continue;
      if (!cur && this.state.size >= MAX_ITEMS * 6) continue;
      if (d?.pts && !cur?.d?.pts && this.strokes() >= MAX_STROKES + 20) continue;
      this.clock = Math.max(this.clock, t); this.state.set(id, { t, c, d }); changed = true;
      this.emit('change', { id, d, local });
    }
    if (changed && !local) this.saveSoon();
  }
  set(id, d) {
    if (d) { d = clean(id, d); if (!d) return false; }
    if (d && !this.get(id) && !id.startsWith('set:') && (this.entries().length >= MAX_ITEMS || (d.pts && this.strokes() >= MAX_STROKES))) { this.emit('full'); return false; }
    this.clock = Math.max(Date.now(), this.clock + 1);
    this.state.set(id, { t: this.clock, c: this.id, d: d || null });
    this.emit('change', { id, d: d || null, mine: true });
    this.sendQueue.set(id, 1);                    // coalesce rapid edits (drags, sliders)
    this.flush ??= setTimeout(() => {
      this.flush = null; const ids = [...this.sendQueue.keys()]; this.sendQueue.clear(); this.sendEntries(ids);
    }, 90);
    this.saveSoon(); this.snapshotSoon();
    return true;
  }
  batches(ids) {
    const out = []; let cur = [], size = 0;
    for (const id of ids) {
      const e = this.state.get(id); if (!e) continue;
      const row = [id, e.t, e.c, e.d], n = JSON.stringify(row).length;
      if (size + n > 50000 && cur.length) { out.push(cur); cur = []; size = 0; }
      cur.push(row); size += n;
    }
    if (cur.length) out.push(cur);
    return out;
  }
  sendEntries(ids) { for (const e of this.batches(ids)) this.cast({ a: 'state', e }); }
  sendAll() { this.sendEntries(this.state.keys()); }
  /** Retained copy on the relays, so a friend can open the link while you're away. */
  snapshotSoon() {
    this.setSaved(false); this.snapT ??= setTimeout(() => this.snapshot(), 600);
  }
  setSaved(v) { if (v !== this.saved) { this.saved = v; this.emit('status', this.online); } }
  async snapshot() {
    clearTimeout(this.snapT); this.snapT = null;
    const parts = this.batches(this.state.keys()), rows = parts.map(e => JSON.stringify(e)), sealed = [];
    const check = () => { if (!this.snapT) this.setSaved(!rows.length || this.clients.some(c => c.keeps && rows.every((x, i) => c.sent[i] === x))); };
    for (const c of this.clients) {
      if (!c.keeps || !c.connected || !(Date.now() > c.readyAt)) continue;
      for (let i = 0; i < rows.length; i++) {
        if (c.sent[i] === rows[i]) continue;
        const body = await (sealed[i] ??= this.seal({ a: 'state', e: parts[i], id: this.id, n: uid(6), at: Date.now() }));
        c.publish(this.topic + '/snap/' + i, body, { qos: 1, retain: true }, err => { if (!err) { c.sent[i] = rows[i]; check(); } }); // counts only once acknowledged
      }
    }
    check();
  }
  saveSoon() { this.saveT ??= setTimeout(() => { this.saveT = null; this.save(); }, 800); }
  save() {
    try { localStorage.setItem(this.storeKey, JSON.stringify([...this.state].map(([id, e]) => [id, e.t, e.c, e.d]))); } catch { /* storage full */ }
  }
}
