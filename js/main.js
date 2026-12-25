import * as T from '../vendor/three.js';
import { World, MOODS, TREE, treeR } from './world.js';
import { TYPES, thumbnails } from './models.js';
import { Room, uid } from './room.js';
import * as audio from './audio.js';
import * as snowman from './snowman.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const ICONS = {
  hand: 'M8 12V5.5a1.5 1.5 0 0 1 3 0V11V4a1.5 1.5 0 0 1 3 0v7V5.5a1.5 1.5 0 0 1 3 0V14c0 4-2 7-6 7-3 0-4.500-1.500-6-4l-2-3.500a1.500 1.500 0 0 1 2.500-1.500L8 14',
  undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 8h-2', redo: 'M15 7l5 5-5 5M20 12H10a5 5 0 0 0 0 8h2', ball: 'M12 4a8 8 0 1 0 .01 0M9 9h.01M14 11h.01M10 15h.01',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.5.400.5 1 .5 1.600h6c0-.6 0-1.200.5-1.600A6 6 0 0 0 12 3', boom: 'M12 12V4M12 12l6-5M12 12l8 1M12 12l5 6M12 12v8M12 12l-5 6M12 12l-8 1M12 12L6 7',
  sleigh: 'M4 9c0 5 2 7 6 7h7c2 0 3-2 3-5M4 9h4l2 3h10M3 20h15c2 0 3-1 3-2M8 16v4M15 16v4', centre: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 9.500a2.500 2.500 0 1 0 .01 0',
  sound: 'M4 10v4h4l5 4V6L8 10zM17 9a4 4 0 0 1 0 6', mute: 'M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4', camera: 'M4 8h4l1.500-2h5L16 8h4v11H4zM12 10.500a3 3 0 1 0 .01 0', chat: 'M4 5h16v11H10l-4 4v-4H4z',
  fold: 'M6 9l6 6 6-6', pile: 'M3 19c3 0 4-9 9-9s6 9 9 9zM12 3v3M8 5l1 2M16 5l-1 2', dig: 'M14 4l6 6M17 7l-7 7M6 12l6 6c-2 2-6 3-8 2-1-2 0-6 2-8z', frost: 'M12 3v18M4 7.500l16 9M20 7.500l-16 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500', off: 'M5 5l14 14M19 5L5 19', wand: 'M4 20L15 9M17 3v4M15 5h4M20 10v3M18.500 11.500h3M9 4v2M8 5h2', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
};
const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', ICONS[n]); s.append(p); return s; };
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const COLORS = ['#c8102e', '#e0a83c', '#0f6b4f', '#2b5fb0', '#f8f4ea', '#c9ced6', '#e88aa8', '#7b3fa0', '#d9682b'];
const HATS = ['#c8102e', '#1c7a4d', '#2b5fb0', '#e0a83c', '#d9578a', '#7b3fa0', '#2fa3a3'];
const PALS = { Warm: ['#ffc876'], Rainbow: ['#ff3b3b', '#ffc531', '#33d56b', '#3b9cff', '#ff62c6'], Candy: ['#ff2f3f', '#fff4ea'], Ice: ['#bfe8ff', '#6ab8ff', '#ffffff'], Classic: ['#ff3232', '#24c45a', '#ffcf5a'], Blush: ['#ff9ac0', '#ffd9b8', '#ff5d92'] };
const LIGHTS = { fairy: 'Fairy lights', round: 'Globe lights', bulb: 'Classic bulbs', star: 'Star lights', icicle: 'Icicle lights' };
const GARLANDS = { tinsel: 'Tinsel', beads: 'Beads', ribbon: 'Ribbon', popcorn: 'Popcorn' };
const TABS = {
  Ornaments: ['ball', 'stripe', 'dots', 'drop', 'star', 'flake', 'heart', 'cane', 'bell', 'bow', 'ginger', 'sock', 'mitten', 'icicle', 'cone', 'holly', 'candle', 'lamp', 'bird'],
  Lights: 0, Garlands: 0, Topper: ['topStar', 'topNorth', 'topAngel', 'topFlake', 'topBow'],
  'Photos & wishes': ['photo', 'note'], Yard: ['gift', 'giftTall', 'giftFlat', 'snowman', 'teddy', 'deer', 'soldier', 'gnome', 'bigcane', 'tree', 'post', 'sled', 'fire', 'cocoa'], Snow: 0, Scene: 0,
};
const TIPS = {
  build: 'Click the snow to roll the first ball. Click it twice more to add the middle and the head.',
  deco: 'Click anywhere to place it: the tree, the snow or the cottage. Drag to look around.', light: 'Press and drag on the tree. Hold near the edge and it turns, so you can wrap all the way round.',
  pile: 'Drag across the ground to pile up snow.', dig: 'Drag across the ground to dig snow away.', frost: 'Drag over the tree to dust it with snow.', ball: 'Click to throw. Aim for your friend’s gnome!', hand: 'Drag a decoration to move it, or tap it to change it.',
};

let world, room, thumbs = {}, me = { name: '', color: HATS[Math.random() * HATS.length | 0] }, tab = 'Ornaments', selected = null, started = false;
let tool = { kind: 'hand' };
const draft = { sm: snowman.DEFAULT, sc: HATS[0], c: null, f: 'gloss', z: 1, r: 0, txt: 'Merry Christmas!', img: null, lz: 1, m: 'twinkle', pal: PALS.Warm, gpal: ['#e0a83c'], brush: 1 };

// ---------- edits and undo
const history = [], future = [];
function edit(changes, merge) {
  const ops = []; for (const [id, d] of changes) { const before = room.get(id) ?? null; if (room.set(id, d)) ops.push({ id, before, after: d }); }
  if (!ops.length) return false; const last = history.at(-1);
  if (merge && last?.tag === merge && last[0].id === ops[0].id) last[0].after = ops[0].after; else { ops.tag = merge; history.push(ops); if (history.length > 120) history.shift(); }
  future.length = 0; rail(); return true;
}
function undo() { const o = history.pop(); if (o) { o.tag = null; for (const x of [...o].reverse()) room.set(x.id, x.before); future.push(o); select(null); rail(); } }
function redo() { const o = future.pop(); if (o) { for (const x of o) room.set(x.id, x.after); history.push(o); rail(); } }
const setting = (k, v) => edit([['set:' + k, { v }]], 'set:' + k);
const newId = () => 'i' + uid(8);
const round3 = a => a.map(v => Math.round(v * 1000) / 1000);

// ---------- automatic decorating
const spiral = (turns, phase, lo = 1.05, hi = 6.9, off = .16, n = 260) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1), y = lo + (hi - lo) * u ** .92, a = phase + u * turns * Math.PI * 2, r = treeR(y) + off; return round3([Math.sin(a) * r, y - Math.abs(Math.sin(a * 3)) * .07, Math.cos(a) * r]); });
const lightString = o => ({ k: 'light', st: 'bulb', m: 'twinkle', pal: PALS.Warm, z: 1, by: me.name, ...o });
function surprise(n = 34, palette) {
  const pals = [['#c8102e', '#e0a83c', '#f8f4ea', '#0f6b4f'], ['#2b5fb0', '#c9ced6', '#f8f4ea', '#8fc6ef'], ['#e88aa8', '#e0a83c', '#f8f4ea', '#c8102e'], ['#d9682b', '#e0a83c', '#7a1f2b', '#0f6b4f']], cs = palette || pals[Math.random() * pals.length | 0], out = [], taken = started ? room.entries().filter(([, e]) => e.d.k === 'deco' && e.d.s === 'tree').map(([, e]) => e.d.p) : [];
  const kinds = ['ball', 'ball', 'stripe', 'drop', 'ball', 'dots', 'flake', 'bell', 'ball', 'star', 'cane', 'bow', 'heart', 'ginger'];
  for (let i = 0; i < n; i++) {
    let u, y, a, r, far = -1; // best of several random spots, so ornaments spread into the gaps
    for (let j = 0; j < 14; j++) { const U = 1 - Math.sqrt(1 - Math.random() * .94), Y = 1.2 + U * 5.4, A = Math.random() * Math.PI * 2, q = treeR(Y) + .16, d = Math.min(9, ...taken.map(p => Math.hypot(p[0] - Math.sin(A) * q, p[1] - Y, p[2] - Math.cos(A) * q))); if (d > far) { far = d; u = U; y = Y; a = A; r = q; } }
    taken.push([Math.sin(a) * r, y, Math.cos(a) * r]); const t = kinds[i % kinds.length], keep = ['flake', 'bell', 'cane', 'ginger', 'star'].includes(t);
    out.push([newId(), { k: 'deco', t, p: round3([Math.sin(a) * r, y, Math.cos(a) * r]), yaw: Math.atan2(Math.sin(a), Math.cos(a)), s: 'tree', c: keep ? TYPES[t].color : cs[i % cs.length], f: ['gloss', 'gloss', 'glitter', 'matte'][i % 4], z: 1.25 - u * .45, r: 0, by: me.name }]);
  }
  return out;
}

// ---------- tool state
function setTool(t) {
  tool = t; world.setGhost(null); if (t.kind !== 'hand') select(null); document.body.dataset.tool = t.kind; world.canvas.style.cursor = t.kind === 'hand' ? 'grab' : 'crosshair';
  hint(TIPS[t.kind === 'garland' ? 'light' : t.kind]); shelf(); rail();
}
let hintT; function hint(t) { const h = $('hint'); if (!t) return h.classList.remove('show'); h.textContent = world.low ? t.replace(/\bClick\b/g, 'Tap').replace(/\bclick\b/g, 'tap') : t; h.classList.add('show'); clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove('show'), 6500); }
function toast(name, text) { const t = el('div', { className: 'toast' }); if (name) t.append(el('b', { textContent: name })); t.append(text); $('toasts').append(t); setTimeout(() => t.remove(), 5200); while ($('toasts').children.length > 4) $('toasts').firstChild.remove(); }

// ---------- option widgets, shared by the tray and the edit popover
const rowOf = (label, ...k) => el('div', { className: 'row' }, el('span', { textContent: label }), ...k);
function swatches(cur, list, on) {
  const w = list.map(c => { const b = el('button', { className: 'sw' + (c === cur ? ' on' : ''), title: c }); b.setAttribute('aria-label', 'Colour ' + c); b.style.background = c; b.onclick = () => on(c, true); return b; });
  const i = el('input', { type: 'color', value: cur || '#c8102e' }); i.setAttribute('aria-label', 'Pick any colour'); i.oninput = () => on(i.value, false); w.push(el('label', { className: 'sw any' + (cur && !list.includes(cur) ? ' on' : ''), title: 'Any colour' }, i)); return w;
}
function seg(cur, map, on) { const s = el('div', { className: 'seg' }); for (const [k, v] of Object.entries(map)) { const b = el('button', { textContent: v, className: k === cur ? 'on' : '' }); b.setAttribute('aria-pressed', k === cur); b.onclick = () => { [...s.children].forEach(x => x.classList.toggle('on', x === b)); on(k); }; s.append(b); } return s; }
function slider(v, lo, hi, on, label) { const i = el('input', { type: 'range', min: lo, max: hi, step: .01, value: v }); i.setAttribute('aria-label', label); i.oninput = () => on(+i.value); return i; }
function palettes(cur, on, all = PALS) {
  const key = JSON.stringify(cur), w = Object.entries(all).map(([n, p]) => { const b = el('button', { className: 'sw' + (JSON.stringify(p) === key ? ' on' : ''), title: n }); b.setAttribute('aria-label', n); b.style.background = p.length > 1 ? `conic-gradient(${p.map((c, i) => `${c} ${i / p.length * 360}deg ${(i + 1) / p.length * 360}deg`).join()})` : p[0]; b.onclick = () => on(p, true); return b; });
  const i = el('input', { type: 'color', value: cur[0] }); i.setAttribute('aria-label', 'Pick any colour'); i.oninput = () => on([i.value], false); w.push(el('label', { className: 'sw any', title: 'Any colour' }, i)); return w;
}
const FIN = { gloss: 'Glossy', matte: 'Matte', glitter: 'Glitter', glow: 'Glow' }, MODES = { steady: 'Steady', twinkle: 'Twinkle', chase: 'Chase', fade: 'Fade' };
const GPALS = { Gold: ['#e0a83c'], Silver: ['#d5dae2'], Red: ['#c8102e'], Green: ['#1c7a4d'], Blue: ['#2b5fb0'], Candy: ['#c8102e', '#f8f4ea'], Classic: ['#c8102e', '#e0a83c', '#1c7a4d'] };

/** Outfit pickers for a hand-built snowman, used in the tray and the edit popover. */
function dressUp(sm, on) {
  const o = snowman.parse(sm), g = el('div', { className: 'dress' });
  for (const [k, list] of Object.entries(snowman.PARTS)) { const s = el('select', { className: 'act' }, ...Object.entries(list).map(([v, n]) => el('option', { value: v, textContent: n }))); s.value = o[k]; s.setAttribute('aria-label', k); s.onchange = () => { o[k] = s.value; on(snowman.format(o)); }; g.append(s); }
  const r = el('button', { className: 'act', textContent: 'Surprise me' }); r.onclick = () => on(snowman.randomLook(o.n), true); g.append(r); return g;
}
/** Each click adds a ball: base, middle, head. Either friend can add the next one. */
function buildAt(x, y) {
  const hit = world.pickItem(x, y), h = world.surface(x, y), open = e => e?.t === 'build' && snowman.parse(e.sm).n < 3; let id = hit?.id && open(room.get(hit.id)) ? hit.id : null;
  if (!id && h) id = room.entries().find(([, e]) => open(e.d) && Math.hypot(e.d.p[0] - h.p[0], e.d.p[2] - h.p[2]) < .8 * e.d.z)?.[0];
  if (!id && h?.s !== 'ground') return hint('Snowmen need snow. Click the ground.');
  let n = 1; if (id) { const d = room.get(id), o = snowman.parse(d.sm); n = ++o.n; edit([[id, { ...d, sm: snowman.format(o) }]]); } else { id = newId(); if (!edit([[id, { k: 'deco', t: 'build', sm: snowman.format({ ...snowman.parse(draft.sm), n: 1 }), p: h.p, yaw: h.yaw, s: 'ground', c: draft.sc, f: 'matte', z: 1.15, r: 0, by: me.name }]])) return; }
  const g = world.objects.get(id), z = room.get(id).z; world.burst(new T.Vector3(g.position.x, g.position.y + [.3, 1, 1.5][n - 1] * z, g.position.z), '#f4f8ff', 26, 1.4); audio.sfx(n === 3 ? 'jingle' : 'splat');
  world.task(.45, t => { g.scale.setScalar(z * (1 + Math.sin(t * Math.PI * 2) * (1 - t) * .16)); });
  if (n === 3) { setTool({ kind: 'hand' }); select(id); hint('Dress your snowman however you like!'); } else hint(n === 1 ? 'Now click the ball to add the middle.' : 'One more click for the head!');
}

// ---------- tray
function tabs() {
  $('tabs').replaceChildren(...Object.keys(TABS).map(t => { const b = el('button', { textContent: t }); b.role = 'tab'; b.setAttribute('aria-selected', t === tab); b.onclick = () => { tab = t; fold(false); tabs(); if (!['hand', 'ball'].includes(tool.kind)) setTool({ kind: 'hand' }); else shelf(); }; return b; }),
    (() => { const b = el('button', { className: 'fold' }, icon('fold')); b.setAttribute('aria-label', 'Show or hide decorations'); b.onclick = () => fold(!$('tray').classList.contains('folded')); return b; })());
}
function fold(f) { $('tray').classList.toggle('folded', f); document.body.classList.toggle('trayfold', f); world?.frameView(); }
function slot(label, pic, on, click) { const b = el('button', { className: 'slot' + (on ? ' on' : '') }, pic, el('span', { textContent: label })); b.setAttribute('aria-pressed', !!on); b.onclick = click; return b; }
const pic = t => el('img', { src: thumbs[t], alt: '', draggable: false }), ico = n => el('div', { className: 'ico' }, icon(n));
function stringPic(kind, st) {
  const c = el('canvas', { width: 168, height: 140 }), x = c.getContext('2d'), cols = kind === 'light' ? draft.pal : draft.gpal; x.lineWidth = 3; x.strokeStyle = kind === 'light' ? '#2b5a42' : '#a98a55';
  const at = t => [12 + t * 144, 34 + Math.sin(t * Math.PI) * 62]; if (st === 'ribbon') { x.lineWidth = 16; x.strokeStyle = cols[0]; } x.beginPath(); for (let i = 0; i <= 30; i++) x.lineTo(...at(i / 30)); x.stroke(); if (st === 'ribbon') return c;
  const n = { fairy: 13, round: 7, bulb: 8, star: 7, icicle: 11, tinsel: 50, beads: 13, popcorn: 11 }[st];
  for (let i = 0; i < n; i++) { const [px, py] = at((i + .5) / n); x.save(); x.translate(px, py); x.fillStyle = cols[i % cols.length]; x.strokeStyle = '#17352a40'; x.lineWidth = 1.5; x.beginPath();
    if (st === 'tinsel') { x.strokeStyle = cols[i % cols.length]; x.lineWidth = 2.5; x.rotate(i * 2.4); x.moveTo(-15, 0); x.lineTo(15, 0); x.stroke(); }
    else { if (st === 'bulb') x.ellipse(0, 10, 7, 12, 0, 0, 7); else if (st === 'icicle') { x.moveTo(-5, 0); x.lineTo(5, 0); x.lineTo(0, 34); x.closePath(); } else if (st === 'star') for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5 - Math.PI / 2, r = j % 2 ? 5 : 12; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } else x.arc(0, 0, { fairy: 4.5, round: 9, beads: 6, popcorn: 7 }[st], 0, 7); if (st === 'popcorn') x.fillStyle = i % 4 ? '#fff8e2' : '#c8102e'; x.fill(); x.stroke(); } x.restore(); }
  return c;
}
function shelf() {
  if (!started) return; const s = $('shelf'), o = $('opts'), keep = s.scrollLeft, same = s.dataset.tab === tab; s.dataset.tab = tab; o.hidden = false; const list = TABS[tab]; let slots = [], opts = [];
  if (tab === 'Topper') {
    const cur = room.setting('topper', 'topStar'), col = room.setting('topperColor', TYPES.topStar.color);
    slots = [...list.map(t => slot(TYPES[t].name, pic(t), cur === t, () => { edit([['set:topper', { v: t }], ['set:topperColor', { v: TYPES[t].color }]]); audio.sfx('jingle'); shelf(); })), slot('None', ico('off'), cur === 'none', () => { setting('topper', 'none'); shelf(); })];
    opts = [rowOf('Colour', ...swatches(col, ['#ffcf5a', '#ffe9b0', '#cdeeff', '#c8102e', '#ff9ac0', '#8fe0b0'], (c, re) => { setting('topperColor', c); if (re) shelf(); })), rowOf('Size', slider(room.setting('topperSize', 1), .5, 2.5, v => setting('topperSize', v), 'Topper size'))];
  } else if (list) {
    slots = list.map(t => { const b = slot(TYPES[t].name, pic(t), tool.kind === 'deco' && tool.t === t, () => { if (b.dragged) { b.dragged = false; return; } choose(t); }); b.onpointerdown = e => trayDrag(e, b, t); return b; });
    if (tab === 'Ornaments') slots.unshift(slot('Surprise me', ico('wand'), false, () => { edit(surprise(18)); audio.sfx('jingle'); toast('', 'Eighteen ornaments added. Undo if it’s too much!'); }));
    const t = tool.kind === 'deco' ? tool.t : null;
    if (t === 'note') { const i = el('input', { type: 'text', maxLength: 90, value: draft.txt }); i.setAttribute('aria-label', 'Your wish'); i.oninput = () => { draft.txt = i.value; }; opts.push(i); }
    if (t === 'photo') { const b = el('button', { className: 'act', textContent: draft.img ? 'Choose another photo' : 'Choose a photo' }); b.onclick = () => $('file').click(); opts.push(el('div', { className: 'row' }, b)); }
    opts.push(rowOf('Colour', ...swatches(draft.c || (t && TYPES[t].color), COLORS, (c, re) => { draft.c = c; if (re) shelf(); })), rowOf('Finish', seg(draft.f, FIN, f => { draft.f = f; })), rowOf('Size', slider(draft.z, .4, 3, v => { draft.z = v; }, 'Size')));
  } else if (tab === 'Lights' || tab === 'Garlands') {
    const L = tab === 'Lights', kind = L ? 'light' : 'garland', set = L ? LIGHTS : GARLANDS;
    slots = Object.entries(set).map(([st, n]) => slot(n, stringPic(kind, st), tool.kind === kind && tool.st === st, () => setTool({ kind, st })));
    const wrap = el('button', { className: 'act', textContent: 'Wrap the whole tree' }); wrap.onclick = () => { const st = tool.kind === kind ? tool.st : Object.keys(set)[L ? 2 : 0]; edit([[newId(), stringData(kind, st, spiral(L ? 8 : 5.5, Math.random() * 6))]]); audio.sfx('jingle'); };
    opts = [rowOf('Colour', ...palettes(L ? draft.pal : draft.gpal, (p, re) => { draft[L ? 'pal' : 'gpal'] = p; if (re) shelf(); }, L ? PALS : GPALS))];
    if (L) opts.push(rowOf('Blink', seg(draft.m, MODES, m => { draft.m = m; }))); opts.push(rowOf('Size', slider(draft.lz, .5, 2.5, v => { draft.lz = v; }, 'Size'), wrap));
  } else if (tab === 'Snow') {
    slots = [['ball', 'Snowballs'], ['pile', 'Pile snow'], ['dig', 'Dig'], ['frost', 'Dust the tree']].map(([k, n]) => slot(n, ico(k), tool.kind === k, () => setTool({ kind: k }))); slots.unshift(slot('Make a snowman', pic('build'), tool.kind === 'build', () => setTool({ kind: tool.kind === 'build' ? 'hand' : 'build' })));
    opts = [rowOf('Falling', slider(room.setting('snow', .4), 0, 1, v => setting('snow', v), 'Falling snow')), rowOf('Wind', slider(room.setting('wind', .1), -1, 1, v => setting('wind', v), 'Wind')), rowOf('On tree', slider(room.setting('frost', .4), 0, 1, v => setting('frost', v), 'Snow on the tree')), rowOf('Brush', slider(draft.brush, .5, 3, v => { draft.brush = v; }, 'Brush size'))];
    if (tool.kind === 'build') opts = [rowOf('Colour', ...swatches(draft.sc, COLORS, (c, re) => { draft.sc = c; if (re) shelf(); })), dressUp(draft.sm, (sm, re) => { draft.sm = sm; if (re) shelf(); })];
  } else {
    o.hidden = true; const clear = el('button', { className: 'act warn', textContent: 'Clear the tree' }); clear.onclick = () => $('clear').showModal();
    const songs = { off: 'Off', jingle: 'Jingle Bells', silent: 'Silent Night', wish: 'We Wish You', deck: 'Deck the Halls' }, sel = el('select', { className: 'act' }, ...Object.entries(songs).map(([v, n]) => el('option', { value: v, textContent: n }))); sel.value = room.setting('song', 'off'); sel.setAttribute('aria-label', 'Carol'); sel.onchange = () => setting('song', sel.value);
    slots = [el('div', { className: 'sets' }, rowOf('Sky', seg(room.setting('mood', 'midnight'), Object.fromEntries(Object.entries(MOODS).map(([k, m]) => [k, m.name])), m => setting('mood', m))), rowOf('Carol', sel),
      rowOf('Tree', ...swatches(room.setting('treeColor', '#1f5b35'), ['#1f5b35', '#3b7d5c', '#2f6f86', '#dfe8ea', '#c97a94'], (c, re) => { setting('treeColor', c); if (re) shelf(); })), rowOf('Lights', slider(room.setting('bright', 1), .1, 2, v => setting('bright', v), 'Light brightness')), rowOf('Train', seg(room.setting('train', false) ? 'y' : 'n', { y: 'Running', n: 'Away' }, v => setting('train', v === 'y'))), el('div', { className: 'row' }, clear))];
  }
  s.replaceChildren(...slots); o.replaceChildren(...opts); s.scrollLeft = same ? keep : 0;
}
function choose(t) {
  if (tool.kind === 'deco' && tool.t === t) return setTool({ kind: 'hand' });
  draft.c = null; draft.f = ['bow', 'ginger', 'sock', 'mitten', 'cone', 'candle', 'photo', 'note', 'teddy', 'deer', 'gnome', 'bird', 'tree', 'snowman', 'fire', 'holly'].includes(t) ? 'matte' : 'gloss'; setTool({ kind: 'deco', t }); if (t === 'photo' && !draft.img) $('file').click();
}
function trayDrag(e, b, t) { // drag straight out of the tray onto the tree
  const y0 = e.clientY; let live = false;
  const move = m => { if (!live && y0 - m.clientY > 26) { live = b.dragged = true; if (tool.t !== t) { draft.c = null; tool = { kind: 'deco', t }; } } if (live) { ptr.x = m.clientX; ptr.y = m.clientY; ptr.moved = ptr.over = true; } };
  const end = m => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (!live) return; if (m.type === 'pointerup' && m.clientY < $('tray').getBoundingClientRect().top) placeAt(m.clientX, m.clientY); setTool({ kind: 'hand' }); setTimeout(() => { b.dragged = false; }); };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
}

// ---------- placing, drawing, moving
const decoData = h => ({ k: 'deco', t: tool.t, p: h.p, yaw: h.yaw, s: h.s, c: draft.c || TYPES[tool.t].color, f: draft.f, z: draft.z, r: draft.r, by: me.name, ...(tool.t === 'note' && { txt: draft.txt || 'Merry Christmas!' }), ...(tool.t === 'photo' && draft.img && { img: draft.img }) });
const stringData = (kind, st, pts) => ({ k: kind, st, pts, z: draft.lz, by: me.name, ...(kind === 'light' ? { m: draft.m, pal: draft.pal } : { pal: st === 'popcorn' ? ['#fff4d8', '#fff4d8', '#fff4d8', '#c8102e'] : draft.gpal }) });
function placeAt(x, y) {
  const h = world.surface(x, y); if (!h) return; if (tool.t === 'photo' && room.entries().filter(([, e]) => e.d.img).length >= 16) return toast('', 'This tree holds 16 photos. Remove one to add another.');
  const id = newId(); edit([[id, decoData(h)]]); const g = world.objects.get(id); if (g) { world.kick(g, 2.4, 0); world.burst(g.position, '#ffe3a1', 9, .8, 1.6); } audio.sfx('place');
}
const ptr = { x: 0, y: 0, moved: false, over: false, down: null, ids: new Set() }; let act = null;
function strokeHit() { // keep the brush on the tree even when the pointer slips past its edge
  if (act.on !== 'tree') return world.surface(ptr.x, ptr.y, act.on); const cx = world.screen(world.controls.target.clone().setX(0).setZ(0)).x;
  for (let i = 0; i < 24; i++) { const h = world.surface(cx + (ptr.x - cx) * (1 - i * .035), ptr.y, 'tree'); if (h) return h; } return null;
}
function strokeStep() {
  const h = strokeHit(); if (!h) return; const p = h.p, last = act.pts.at(-1), gap = act.kind === 'light' || act.kind === 'garland' ? .13 : .16; if (h.s === 'ground' && act.mode === 'string') p[1] += .05;
  const d = last ? Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) : 9; if (d < gap || act.pts.length >= 400) return;
  if (d > 1.6 && act.mode === 'string' && last && act.on !== 'tree') return; act.pts.push(round3(p));
  if (act.mode === 'mound') { world.addDabs([World.dab(p, act.kind, draft.brush)]); world.settle(); if (act.pts.length % 3 === 0) world.burst(new T.Vector3(...p), '#f4f8ff', 3, .6); }
  else world.apply('draft', act.mode === 'frost' ? { k: 'frost', pts: act.pts, z: draft.brush } : stringData(act.kind, tool.st, act.pts));
}
function endStroke(cancel) {
  const a = act; act = null; world.controls.enabled = true; if (a.mode !== 'mound') world.apply('draft', null); if (cancel || a.pts.length < (a.mode === 'string' ? 2 : 1)) { if (a.mode === 'mound') world.rebuildSnow(); return; }
  edit([[newId(), a.mode === 'string' ? stringData(a.kind, tool.st, a.pts) : { k: a.mode === 'mound' ? 'mound' : 'frost', st: a.kind, pts: a.pts, z: draft.brush, by: me.name }]]); if (a.mode === 'string') audio.sfx('jingle');
}
function bindPointer(cv) {
  addEventListener('pointerdown', e => {
    if (e.target !== cv) return; document.activeElement?.blur?.(); ptr.ids.add(e.pointerId); ptr.x = e.clientX; ptr.y = e.clientY; ptr.over = true;
    if (ptr.ids.size > 1) { if (act?.pts) endStroke(true); else if (act?.move) endMove(); ptr.down = null; world.controls.enabled = true; return; }
    if (e.button !== 0) return; ptr.down = { x: e.clientX, y: e.clientY };
    if (tool.kind === 'hand') { const hit = world.pickItem(e.clientX, e.clientY); if (hit?.id && room.get(hit.id)?.k === 'deco') { const o = world.screen(world.objects.get(hit.id).position); act = { move: hit.id, from: room.get(hit.id), sent: 0, ox: o.x - e.clientX, oy: o.y - e.clientY }; world.controls.enabled = false; } }
    else if (['light', 'garland', 'pile', 'dig', 'frost'].includes(tool.kind)) {
      const mode = tool.kind === 'frost' ? 'frost' : ['pile', 'dig'].includes(tool.kind) ? 'mound' : 'string', h = world.surface(e.clientX, e.clientY, mode === 'mound' ? 'ground' : mode === 'frost' ? 'tree' : undefined);
      if (h) { act = { pts: [], kind: tool.kind, mode, on: h.s === 'wall' ? undefined : h.s }; world.controls.enabled = false; strokeStep(); }
    }
  }, true);
  addEventListener('pointermove', e => { if (e.target === cv || act) { ptr.x = e.clientX; ptr.y = e.clientY; ptr.moved = ptr.over = true; } else ptr.over = false; });
  const up = e => {
    if (!ptr.ids.delete(e.pointerId)) return; const d = ptr.down; ptr.down = null; const tap = d && e.type === 'pointerup' && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7;
    if (act?.pts) return endStroke(e.type === 'pointercancel'); if (act?.move) { const id = act.move; endMove(); if (tap) { select(id); const g = world.objects.get(id); if (g) world.kick(g, 3, 2); audio.sfx('jingle'); } return; } if (!tap) return;
    if (tool.kind === 'deco') placeAt(e.clientX, e.clientY); else if (tool.kind === 'build') buildAt(e.clientX, e.clientY); else if (tool.kind === 'ball') { const b = world.throwAt(e.clientX, e.clientY); world.ball(b.o, b.v, me.name, true); room.cast({ a: 'ball', ...b }); audio.sfx('throw'); }
    else if (tool.kind === 'hand') { const h = world.pickItem(e.clientX, e.clientY); if (h?.topper) { tab = 'Topper'; fold(false); tabs(); shelf(); } select(h?.id || null); }
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
}
function moveStep(now) {
  if (!ptr.down || Math.hypot(ptr.x - ptr.down.x, ptr.y - ptr.down.y) < 7 && !act.d) return; const h = world.surface(ptr.x + act.ox, ptr.y + act.oy) || world.surface(ptr.x, ptr.y); if (!h) return; if (!act.d) select(null);
  act.d = { ...act.from, p: h.p, yaw: h.s === 'ground' && act.from.s === 'ground' ? act.from.yaw : h.yaw, s: h.s }; world.apply(act.move, act.d); if (now - act.sent > 130) { act.sent = now; room.set(act.move, act.d); }
}
function endMove() { const a = act; act = null; world.controls.enabled = true; if (!a.d) return; room.set(a.move, a.d); const op = [{ id: a.move, before: a.from, after: a.d }]; history.push(op); future.length = 0; rail(); const g = world.objects.get(a.move); if (g) world.kick(g, 2, 1); audio.sfx('place'); }

// ---------- edit popover
function select(id) {
  selected = id && room.get(id) ? id : null; world.outline(selected); const p = $('pop'); if (!selected) { p.hidden = true; return; }
  const d = room.get(id), up = (o, tag) => { edit([[id, { ...room.get(id), ...o }]], tag && tag + id); }, k = []; const deco = d.k === 'deco', nm = deco ? TYPES[d.t]?.name : { light: LIGHTS[d.st], garland: GARLANDS[d.st], frost: 'Dusted snow' }[d.k];
  k.push(el('div', {}, el('b', { textContent: nm || 'Decoration' }), el('div', { className: 'by', textContent: d.by ? (d.k === 'deco' && TYPES[d.t]?.hang ? 'Hung by ' : 'Added by ') + d.by : '' })));
  if (deco) {
    if (d.t === 'note') { const i = el('input', { type: 'text', maxLength: 90, value: d.txt || '' }); i.setAttribute('aria-label', 'Wish'); i.oninput = () => up({ txt: i.value }, 'txt'); k.push(i); }
    k.push(el('div', { className: 'row' }, ...swatches(d.c, COLORS, (c, re) => { up({ c }, 'c'); if (re) select(id); })), d.t === 'build' ? dressUp(d.sm, (sm, re) => { up({ sm: snowman.format({ ...snowman.parse(sm), n: snowman.parse(room.get(id).sm).n }) }, 'sm'); if (re) select(id); }) : seg(d.f, FIN, f => up({ f }, 'f')), rowOf('Size', slider(d.z, .4, 4, z => up({ z }, 'z'), 'Size')), rowOf('Turn', slider(d.r, -3.14, 3.14, r => up({ r }, 'r'), 'Turn')));
  } else if (d.k !== 'frost') { k.push(el('div', { className: 'row' }, ...palettes(d.pal, (pal, re) => { up({ pal }, 'pal'); if (re) select(id); }, d.k === 'light' ? PALS : GPALS))); if (d.k === 'light') k.push(seg(d.m, MODES, m => up({ m }, 'm'))); k.push(rowOf('Size', slider(d.z, .5, 2.5, z => up({ z }, 'z'), 'Size'))); }
  const del = el('button', { className: 'act warn', textContent: 'Remove' }); del.onclick = remove; const acts = el('div', { className: 'row' }, del); if (deco) { const dup = el('button', { className: 'act', textContent: 'Duplicate' }); dup.onclick = duplicate; acts.prepend(dup); } k.push(acts);
  p.replaceChildren(...k); p.hidden = false; const g = world.objects.get(id); let q = { x: ptr.x, y: ptr.y }; if (deco && g) q = world.screen(g.position); const w = 292, hgt = p.offsetHeight, bottom = $('tray').getBoundingClientRect().top - 10; let x = q.x + 70; if (x + w > innerWidth - 76) x = q.x - w - 70; p.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px'; p.style.top = Math.max(66, Math.min(bottom - hgt, q.y - hgt / 2)) + 'px';
}
function remove() { if (!selected) return; const id = selected; select(null); edit([[id, null]]); audio.sfx('remove'); }
function duplicate() { const d = selected && room.get(selected); if (d?.k !== 'deco') return; const id = newId(), a = .16, [x, y, z] = d.p, p = d.s === 'tree' ? [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)] : [x + .5 * d.z, y, z + .1]; edit([[id, { ...d, p: round3(p), yaw: d.s === 'tree' ? d.yaw + a : d.yaw, by: me.name }]]); select(id); audio.sfx('place'); }

// ---------- action rail
function rail() {
  if (!started) return; const lit = room.setting('lit', true), B = (n, t, f, on, dis) => { const b = el('button', { className: 'round' + (on ? ' on' : ''), title: t, disabled: !!dis }, icon(n)); b.setAttribute('aria-label', t); b.onclick = f; return b; };
  $('rail').replaceChildren(B('hand', 'Move and edit', () => setTool({ kind: 'hand' }), tool.kind === 'hand'), B('undo', 'Undo', undo, 0, !history.length), B('redo', 'Redo', redo, 0, !future.length), B('ball', 'Throw snowballs', () => setTool({ kind: tool.kind === 'ball' ? 'hand' : 'ball' }), tool.kind === 'ball'),
    B('bulb', lit ? 'Turn the lights off' : 'Light the tree together', () => { if (lit) setting('lit', false); else { room.cast({ a: 'count' }); countdown(true); } }, lit), B('boom', 'Fireworks', () => { room.cast({ a: 'boom' }); world.fireworks(); }), B('sleigh', 'Call Santa', () => { room.cast({ a: 'santa' }); world.sleigh(); }), B('centre', 'Reset the view', () => { world.camera.position.set(3.9, 4.1, 16.4); world.controls.target.set(0, 3.8, 0); }));
}
let counting = false;
function countdown(lead) {
  if (counting) return; counting = true; const c = $('count'), show = n => { c.textContent = n; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); audio.sfx('tick'); };
  [3, 2, 1].forEach((n, i) => setTimeout(show, i * 1000, n)); setTimeout(() => { counting = false; c.textContent = ''; if (lead) setting('lit', true); setTimeout(() => world.fireworks(), 1700); }, 3000);
}

// ---------- room events
const DEF = { topper: 'topStar', topperColor: '#ffcf5a', topperSize: 1 };
function applySetting(k, mine, local) {
  const v = room.setting(k), w = world;
  if (k.startsWith('topper')) { const g = n => room.setting(n, DEF[n]); w.topper(g('topper'), g('topperColor'), g('topperSize')); }
  else if (k === 'mood') w.mood(v ?? 'midnight'); else if (k === 'snow') w.u.amount.value = v ?? .4; else if (k === 'wind') w.u.wind.value = v ?? .1; else if (k === 'frost') w.u.frost.value = v ?? .4; else if (k === 'bright') w.u.bright.value = v ?? 1; else if (k === 'treeColor') w.treeColor(v ?? '#1f5b35'); else if (k === 'train') w.trainG.visible = !!v;
  else if (k === 'lit') { const on = v ?? true; if (on !== w.lit) { w.switchOn(on, local); if (on && !local) audio.sfx('glory'); } rail(); } else if (k === 'song') v && v !== 'off' ? audio.play(v) : audio.stop();
  if (!mine && ['Scene', 'Topper', 'Snow'].includes(tab)) refreshSoon();
}
let refT; const refreshSoon = () => { clearTimeout(refT); refT = setTimeout(() => { if (!$('tray').contains(document.activeElement)) shelf(); }, 300); };
function people() {
  const chip = (n, c, cls = '') => { const i = el('i'); i.style.background = c; return el('div', { className: 'person ' + cls }, i, n); }, list = [chip(me.name + ' (you)', me.color), ...[...room.peers.values()].map(p => chip(p.name, p.color))];
  if (!room.online) list.push(chip('Reconnecting…', '#f1d08e', 'off')); else if (!room.saved) list.push(chip('Saving…', '#f1d08e', 'off')); $('people').replaceChildren(...list);
}
const okv = v => Array.isArray(v) && v.length === 3 && v.every(n => Number.isFinite(n) && Math.abs(n) < 100);
function onEvent({ m, from }) {
  const now = performance.now(); from.rate = Math.max(0, (from.rate || 0) - (now - (from.last || now)) / 60) + 1; from.last = now; if (from.rate > 40) return;
  if (m.a === 'cur') { if (Number.isFinite(m.az)) world.friend({ ...from, az: m.az }); if (okv(m.p)) world.pointer(from.id, m.p); }
  else if (m.a === 'ball' && okv(m.o) && okv(m.v)) { world.ball(m.o, m.v, from.name); audio.sfx('throw'); }
  else if (m.a === 'splat' && m.to === room.id) { splat(); toast(from.name, 'got you with a snowball!'); }
  else if (m.a === 'chat' && typeof m.t === 'string') say(from.name, from.color, m.t.slice(0, 300)); else if (m.a === 'react' && REACTS.includes(m.e)) float(m.e);
  else if (m.a === 'santa') world.sleigh(); else if (m.a === 'boom') world.fireworks(); else if (m.a === 'count') countdown(false);
}
function splat() { audio.sfx('splat'); for (let i = 0; i < 9; i++) { const s = 90 + Math.random() * 250, b = el('i'); b.style.cssText = `width:${s}px;height:${s * .9}px;left:${Math.random() * 90}%;top:${Math.random() * 75}%;margin:-60px;rotate:${Math.random() * 360}deg`; $('frosted').append(b); setTimeout(() => b.remove(), 4600); } }
const REACTS = ['❤️', '🎄', '😂', '🥹', '❄️', '🎁'];
function float(e) { for (let i = 0; i < 6; i++) { const s = el('span', { textContent: e }); s.style.left = 10 + Math.random() * 80 + '%'; s.style.animationDelay = Math.random() * .7 + 's'; $('floaters').append(s); setTimeout(() => s.remove(), 3800); } }
function say(name, color, text, mine) { $('log').querySelector('.empty')?.remove(); const b = el('b', { textContent: name + ' ' }); b.style.color = `color-mix(in srgb, ${color} 65%, #17352a)`; $('log').append(el('p', {}, b, text)); while ($('log').children.length > 200) $('log').firstChild.remove(); $('log').scrollTop = 1e6; if (!mine) { audio.sfx('chat'); if ($('chat').hidden) { toast(name, text); $('bChat').classList.add('dot'); } } }

// ---------- postcard and photos
let shot = 'all';
function snapshot() {
  const w = world, halo = w.halo?.visible; if (w.halo) w.halo.visible = false; w.setGhost(null); const src = w.canvas, c = $('card'), W = 1500, H = 1000, M = 44, foot = 120; c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), iw = W - M * 2, ih = H - M - foot, restore = w.photo(iw, ih, shot === 'all');
  x.fillStyle = '#f7f0e1'; x.fillRect(0, 0, W, H); x.drawImage(src, M, M, iw, ih); restore(); if (halo) w.halo.visible = true; world.cardImg = x.getImageData(0, 0, W, H); caption();
}
function caption() { const c = $('card'), x = c.getContext('2d'); x.putImageData(world.cardImg, 0, 0); x.fillStyle = '#b01e2c'; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 58; do x.font = `${s -= 2}px "Berkshire Swash", Georgia, serif`; while (x.measureText($('cardText').value).width > 1380 && s > 20); x.fillText($('cardText').value, 750, 942); }
async function readPhoto(file) {
  try { const b = await createImageBitmap(file), c = el('canvas', { width: 256, height: 256 }), s = Math.min(b.width, b.height); c.getContext('2d').drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, 256, 256); let q = .8, u; do { u = c.toDataURL('image/jpeg', q); q -= .1; } while (u.length > 29000 && q > .1); draft.img = u; if (tool.t !== 'photo') choose('photo'); shelf(); hint('Now click where you want to hang it.'); }
  catch { toast('', 'That file couldn’t be opened as a photo. Try a JPG or PNG.'); }
}

// ---------- main loop
let last = 0, sentAt = 0, sentAz = 9;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  if (started) {
    if (act?.pts) { if (act.on === 'tree') { const c = world.screen(new T.Vector3(0, 3, 0)), e = world.screen(new T.Vector3(Math.cos(world.azimuth), 1.2, -Math.sin(world.azimuth)).multiply(new T.Vector3(2.4, 1, 2.4))), half = Math.max(40, Math.abs(e.x - c.x)), q = (ptr.x - c.x) / half; if (Math.abs(q) > .5) { const a = Math.sign(q) * Math.min(1, (Math.abs(q) - .5) * 1.7) * dt * 1.5; world.camera.position.applyAxisAngle(new T.Vector3(0, 1, 0), a); world.controls.target.applyAxisAngle(new T.Vector3(0, 1, 0), a); world.camera.lookAt(world.controls.target); world.camera.updateMatrixWorld(); } } strokeStep(); }
    else if (act?.move) moveStep(now);
    else if (ptr.moved || tool.kind === 'deco') {
      const h = ptr.over && !ptr.down ? world.surface(ptr.x, ptr.y) : null; world.setGhost(h && tool.kind === 'deco' ? decoData(h) : null);
      if (tool.kind === 'hand' && ptr.moved && !ptr.down && !world.low) world.canvas.style.cursor = world.pickItem(ptr.x, ptr.y) ? 'pointer' : 'grab';
    }
    const az = world.azimuth, mine = world.friends.get('me'); if (mine) mine.to = az; room.pose = { az: Math.round(az * 100) / 100 };
    if (room.peers.size && now - sentAt > 140 && (ptr.moved || Math.abs(az - sentAz) > .04)) { const h = ptr.over && ptr.moved ? world.surface(ptr.x, ptr.y) : null; sentAt = now; sentAz = az; ptr.moved = false; room.cast({ a: 'cur', az: room.pose.az, ...(h && { p: h.p }) }); } else if (!room.peers.size) ptr.moved = false;
  } else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { world.camera.position.applyAxisAngle(new T.Vector3(0, 1, 0), dt * .035); }
  world.frame(dt);
}

// ---------- your trees: remembered only in this browser
function myTrees() {
  let l; try { l = JSON.parse(store.get('tinsel-trees') || '[]'); } catch { /* start over */ }
  l = (Array.isArray(l) ? l : []).filter(t => t && /^[\w-]{16,40}$/.test(t.s)); const old = store.get('tinsel-last');
  if (old && /^[\w-]{16,40}$/.test(old) && !l.some(t => t.s === old)) l.push({ s: old, friends: [], n: 0, at: 0 }); return l;
}
function remember() {
  const l = myTrees(), was = l.find(t => t.s === room.secret), friends = [...new Set([...(was?.friends || []), ...[...room.peers.values()].map(p => p.name)])].slice(-4);
  store.set('tinsel-trees', JSON.stringify([{ s: room.secret, friends, n: room.entries().filter(([id]) => !id.startsWith('set:')).length, at: Date.now() }, ...l.filter(t => t !== was && t.s !== room.secret)].slice(0, 30)));
}
/** Leave for the home screen, giving the online copy a moment to finish saving. */
async function goHome() {
  remember(); room.save(); if (!room.saved) { toast('', 'Saving your tree…'); room.snapshot(); for (let i = 0; i < 30 && !room.saved; i++) await new Promise(r => setTimeout(r, 100)); }
  location.assign(location.pathname);
}
function when(at) { if (!at) return 'your last tree'; const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago'; }

// ---------- start-up
const secretFrom = () => (location.hash.match(/r=([\w-]{16,40})/) || [])[1];
async function start(secret) {
  me.name = $('name').value.trim().slice(0, 20) || 'Friend'; store.set('tinsel-me', JSON.stringify(me)); audio.unlock();
  for (const id of [...world.objects.keys()]) world.apply(id, null); world.camera.position.set(3.9, 4.1, 16.4); world.controls.enabled = true;
  history.length = 0; globalThis.history.replaceState(null, '', '#r=' + secret); room = new Room(secret, me); const strings = () => { world.hasStrings = room.entries().some(([, e]) => e.d.k === 'light'); };
  room.addEventListener('change', ({ detail: { id, d, mine, local } }) => { if (id.startsWith('set:')) return applySetting(id.slice(4), mine, local); if (act?.move === id && !mine) return; world.apply(id, d); strings(); if (id === selected && !mine) d ? select(id) : select(null); });
  room.addEventListener('join', ({ detail: p }) => { world.friend(p); toast(p.name, 'is here!'); audio.sfx('jingle'); people(); remember(); }); room.addEventListener('leave', ({ detail: p }) => { world.unfriend(p.id); toast(p.name, 'left the tree.'); people(); });
  room.addEventListener('peers', () => { people(); for (const p of room.peers.values()) world.friend(p); }); room.addEventListener('status', people); room.addEventListener('event', e => onEvent(e.detail)); room.addEventListener('full', () => toast('', 'This tree is full. Remove something to add more.'));
  world.friend({ id: 'me', sid: room.id, name: me.name, color: me.color, az: world.azimuth }); started = true; world.frameView(); world.lit = true; applySetting('topper', true); strings(); document.body.classList.remove('intro'); $('intro').hidden = true; tabs(); setTool({ kind: 'hand' }); people(); bindPointer(world.canvas); await room.open(); shelf(); rail(); remember(); addEventListener('pagehide', remember);
  const link = location.href, msg = 'Come decorate our Christmas tree with me!'; $('link').value = link; $('viaMail').href = `mailto:?subject=${encodeURIComponent('Our Christmas tree is waiting')}&body=${encodeURIComponent(`${msg}\n\n${link}\n\nOpen it on a phone or computer, no account needed.\n\n${me.name}`)}`; $('viaWa').href = 'https://wa.me/?text=' + encodeURIComponent(msg + ' ' + link);
  hint('Pick something from the tray, then click the tree. Drag to look around.'); globalThis.tinsel = { world, room };
}
async function boot() {
  const invited = secretFrom(), trees = myTrees(); try { Object.assign(me, JSON.parse(store.get('tinsel-me') || '{}')); } catch { /* ignore */ } $('name').value = me.name;
  const hats = () => $('hats').replaceChildren(...HATS.map(c => { const b = el('button', { type: 'button', className: 'sw' + (c === me.color ? ' on' : '') }); b.style.background = c; b.setAttribute('aria-label', 'Hat colour ' + c); b.setAttribute('aria-pressed', c === me.color); b.onclick = () => { me.color = c; hats(); }; return b; })); hats();
  const n = new Date(), xmas = new Date(n.getFullYear() + (n.getMonth() === 11 && n.getDate() > 25 ? 1 : 0), 11, 25), days = Math.ceil((xmas - n) / 864e5); $('when').textContent = n.getMonth() === 11 && n.getDate() === 25 ? 'Merry Christmas! It’s today.' : days === 1 ? 'One sleep until Christmas' : `${days} sleeps until Christmas`;
  if (invited) { $('introTitle').textContent = 'Your tree is waiting'; $('introText').textContent = 'Tell us your name and step into the snow. You’ll be decorating the same tree, live.'; } else if (trees.length) {
    $('introTitle').textContent = 'Welcome back'; $('introText').textContent = 'Open one of your trees, or start a new one for another friend.'; $('mine').hidden = false;
    $('trees').append(...trees.map(t => { const f = (Array.isArray(t.friends) ? t.friends : []).map(String), b = el('button', { type: 'button', className: 'treecard', disabled: true }, el('b', { textContent: f.length ? 'With ' + f.join(', ') : 'No friends yet' }), el('span', { textContent: (t.n ? t.n + (t.n === 1 ? ' decoration, ' : ' decorations, ') : '') + when(t.at) })); b.onclick = () => { if ($('joinForm').reportValidity()) begin(t.s); }; return b; }));
  }
  $('toHome').hidden = !invited || !trees.length;
  await new Promise(r => setTimeout(r, 30));
  try { world = new World($('scene')); } catch (e) { console.error(e); $('go').textContent = '3D graphics are unavailable'; $('introText').textContent = 'This browser couldn’t start WebGL. Turn on hardware acceleration, or open the link in another browser.'; return; }
  world.controls.enabled = false; world.topper('topStar', '#ffcf5a', 1); world.hasStrings = true; world.apply('d1', lightString({ pts: spiral(8, 1) })); world.apply('d2', { k: 'garland', st: 'beads', pal: ['#e0a83c'], z: 1, pts: spiral(5, 4) }); surprise(46, ['#c8102e', '#e0a83c', '#f8f4ea', '#0f6b4f']).forEach(([id, d]) => world.apply(id, d));
  [['gift', 1.9, 2.5, '#c8102e'], ['giftTall', 2.7, 1.9, '#1c6e52'], ['giftFlat', 1.2, 3, '#2d4f9e'], ['snowman', 4.6, 1, '#c8102e']].forEach(([t, x, z, c], i) => world.apply('g' + i, { k: 'deco', t, p: [x, 0, z], yaw: .5 - i * .3, s: 'ground', c, f: 'gloss', z: 1, r: 0 })); world.switchOn(true);
  // Slide the picture so the tree sits clear of the join card, and later of the tray.
  world.frameView = () => { const W = innerWidth, H = innerHeight, wide = W > 820, up = $('tray').classList.contains('folded') ? 20 : wide ? 78 : 130; started ? world.camera.setViewOffset(W, H, 0, up, W, H) : wide ? world.camera.setViewOffset(W, H, -W * .17, 0, W, H) : world.camera.setViewOffset(W, H, 0, H * .2, W, H); }; world.frameView();
  world.onBoom = () => audio.sfx('boom'); world.onSleigh = () => { for (let i = 0; i < 9; i++) setTimeout(() => audio.sfx('jingle'), i * 420); }; world.onHit = (h, b) => { audio.sfx('splat'); if (h.friend && b.mine) { room.cast({ a: 'splat', to: h.friend }); toast('', 'Direct hit!'); } };
  requestAnimationFrame(loop); const all = ['build', ...new Set(Object.values(TABS).filter(Boolean).flat())]; await new Promise(r => setTimeout(r, 60)); thumbs = thumbnails(all);
  $('go').disabled = false; $('go').textContent = invited ? 'Join the tree' : trees.length ? 'Start a new tree' : 'Start decorating'; document.querySelectorAll('.treecard').forEach(b => { b.disabled = false; }); const begin = s => { $('go').disabled = true; start(s); }; $('bHome').onclick = $('bMark').onclick = $('bNew').onclick = goHome; $('joinForm').onsubmit = e => { e.preventDefault(); begin(invited || uid(16)); };
  addEventListener('hashchange', () => { if (secretFrom() && secretFrom() !== room?.secret) location.reload(); });

  for (const [b, i] of [['bPhoto', 'camera'], ['bChat', 'chat'], ['bMusic', 'sound']]) $(b).append(icon(i)); let muted = false; $('bMusic').onclick = () => { muted = !muted; audio.setMuted(muted); $('bMusic').replaceChildren(icon(muted ? 'mute' : 'sound')); $('bMusic').setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound'); };
  $('bInvite').onclick = () => $('invite').showModal(); $('bCopy').onclick = async () => { try { await navigator.clipboard.writeText($('link').value); $('bCopy').textContent = 'Copied'; } catch { $('link').select(); $('bCopy').textContent = 'Press Ctrl+C'; } setTimeout(() => { $('bCopy').textContent = 'Copy link'; }, 2000); };
  if (navigator.share) { $('viaShare').hidden = false; $('viaShare').onclick = () => navigator.share({ title: 'Our Christmas tree', text: 'Come decorate our Christmas tree with me!', url: $('link').value }).catch(() => {}); }
  document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); }); document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }));
  $('bPhoto').onclick = () => { const names = [me.name, ...[...room.peers.values()].map(p => p.name)]; $('cardText').value = 'Merry Christmas from ' + names.join(' & '); shot = 'all'; snapshot(); $('shotPick').replaceChildren(seg(shot, { all: 'All of us', view: 'My view' }, v => { shot = v; snapshot(); })); $('postcard').showModal(); }; $('cardText').oninput = caption;
  const blob = () => new Promise(r => $('card').toBlob(r, 'image/png')); $('saveCard').onclick = async () => { const u = URL.createObjectURL(await blob()); el('a', { href: u, download: 'our-christmas-tree.png' }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
  if (navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] })) { $('shareCard').hidden = false; $('shareCard').onclick = async () => navigator.share({ files: [new File([await blob()], 'our-christmas-tree.png', { type: 'image/png' })] }).catch(() => {}); }
  $('clearYes').onclick = () => { select(null); edit(room.entries().filter(([id]) => !id.startsWith('set:')).map(([id]) => [id, null])); $('clear').close(); }; $('file').onchange = e => { if (e.target.files[0]) readPhoto(e.target.files[0]); e.target.value = ''; };
  $('bChat').onclick = () => { const c = $('chat'); c.hidden = !c.hidden; $('bChat').classList.remove('dot'); $('bChat').classList.toggle('on', !c.hidden); if (!c.hidden) $('chatIn').focus(); }; $('chatForm').onsubmit = e => { e.preventDefault(); const t = $('chatIn').value.trim(); if (!t) return; room.cast({ a: 'chat', t }); say(me.name, me.color, t, true); $('chatIn').value = ''; };
  $('reacts').append(...REACTS.map(r => { const b = el('button', { type: 'button', textContent: r }); b.setAttribute('aria-label', 'Send ' + r); b.onclick = () => { room.cast({ a: 'react', e: r }); float(r); }; return b; }));
  addEventListener('keydown', e => {
    if (!started || e.target.matches('input:not([type=range]):not([type=color]),select') || document.querySelector('dialog[open]')) return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (c && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (c && k === 'y') { e.preventDefault(); redo(); } else if (c && k === 'd') { e.preventDefault(); duplicate(); } else if (c) return; else if (k === 'delete' || k === 'backspace') remove(); else if (k === 'escape') { if (act?.pts) endStroke(true); setTool({ kind: 'hand' }); select(null); }
    else if ('[]qe'.includes(k)) { const d = selected && room.get(selected), o = k === '[' ? { z: .9 } : k === ']' ? { z: 1.1 } : { r: k === 'q' ? .15 : -.15 }; if (d?.k === 'deco') { edit([[selected, { ...d, z: d.z * (o.z || 1), r: d.r + (o.r || 0) }]], 'key' + selected); } else if (tool.kind === 'deco') { draft.z = Math.min(4, Math.max(.3, draft.z * (o.z || 1))); draft.r += o.r || 0; } }
  });
}
boot();
