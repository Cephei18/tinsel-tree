// Every decoration, modelled in code. Each type is baked once into up to three merged
// geometries: "main" (takes the chosen colour and finish), "stat" (fixed colours), "glow" (emissive).
import * as T from '../vendor/three.js';
import { parse, DEFAULT } from './snowman.js';

const GOLD = '#e0a83c', WHITE = '#fbf7ee', RED = '#c8102e', DARK = '#2a1a14', WOOD = '#7a4a2a', GREEN = '#1f6b3a', SKIN = '#eebd98';
const PI = Math.PI, TAU = PI * 2;

class Kit {
  constructor() { this.s = { main: [], stat: [], glow: [] }; }
  add(slot, geo, color = WHITE, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const sc = Array.isArray(scale) ? scale : [scale, scale, scale];
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...sc)));
    const c = new T.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new T.BufferAttribute(a, 3)); g.morphAttributes = {};
    this.s[slot].push(g); return this;
  }
  bake() { const o = {}; for (const k in this.s) o[k] = this.s[k].length ? T.mergeGeometries(this.s[k]) : null; return o; }
}
const ball = (r, w = 24, h = 16) => new T.SphereGeometry(r, w, h);
const cyl = (a, b, h, s = 16) => new T.CylinderGeometry(a, b, h, s);
const cone = (r, h, s = 16) => new T.ConeGeometry(r, h, s);
const ring = (r, t, a = TAU) => new T.TorusGeometry(r, t, 8, 28, a);
const box = (x, y, z) => new T.BoxGeometry(x, y, z);
const tube = (pts, r, n = 24, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed), n, r, 8, closed);
const plate = (shape, d = .05, b = .015) => new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -d / 2);
const shapeOf = f => { const s = new T.Shape(); f(s); return s; };
const starShape = (R, r, n = 5) => shapeOf(s => { for (let i = 0; i < n * 2; i++) { const a = i * PI / n + PI / 2, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); });
const heartShape = shapeOf(s => { s.moveTo(0, -.17); s.bezierCurveTo(-.26, .02, -.17, .2, 0, .08); s.bezierCurveTo(.17, .2, .26, .02, 0, -.17); });
/** Faceted 3D star, much prettier in the light than a flat one. */
function star3(R, r, depth, n = 5) {
  const p = [], P = i => { const a = i * PI / n + PI / 2, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q, 0]; };
  for (let i = 0; i < n * 2; i++) { const a = P(i), b = P(i + 1); p.push(...a, ...b, 0, 0, depth, ...b, ...a, 0, 0, -depth); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const cap = (k, y = -.05) => k.add('stat', cyl(.035, .04, .05), GOLD, [0, y, 0]).add('stat', ring(.022, .006), GOLD, [0, y + .04, 0]);
function bowTo(k, slot, color, pos, s = 1, rot = [0, 0, 0]) {
  const g = new Kit(), m = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(s, s, s));
  for (const x of [-1, 1]) {
    g.add('main', ball(.1), color, [x * .1, .015, 0], [0, 0, x * .35], [1, .62, .5]);
    g.add('main', box(.055, .22, .02), color, [x * .06, -.12, 0], [0, 0, x * .35]);
  }
  g.add('main', ball(.042), color, [0, 0, .03]);
  for (const q of g.s.main) { q.applyMatrix4(m); k.s[slot].push(q); }
}
function stripes(k, pts, r, n, c2 = WHITE) { // two-tone cane built from alternating tube slices
  const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
  for (let i = 0; i < n; i++) {
    const q = [0, .5, 1].map(j => curve.getPointAt(Math.min(1, (i + j) / n)));
    k.add(i % 2 ? 'stat' : 'main', new T.TubeGeometry(new T.CatmullRomCurve3(q), 4, r, 10), c2);
  }
  for (const e of [0, 1]) k.add(e && n % 2 === 0 ? 'stat' : 'main', ball(r, 10, 8), c2, curve.getPointAt(e).toArray());
}
function wrap(k, w, h, d, ribbon = GOLD) {
  k.add('main', box(w, h, d), WHITE, [0, h / 2, 0]).add('main', box(w * 1.07, h * .16, d * 1.07), WHITE, [0, h * .95, 0]);
  k.add('stat', box(w * .16, h * 1.05, d * 1.09), ribbon, [0, h * .52, 0]).add('stat', box(w * 1.09, h * 1.05, d * .16), ribbon, [0, h * .52, 0]);
  bowTo(k, 'stat', ribbon, [0, h * 1.03 + .1, 0], Math.min(w, d) * 1.35);
}
function deer(k, slot = 'main') {
  k.add(slot, ball(.3), WHITE, [0, .85, 0], [0, 0, 0], [.72, .75, 1.3]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(slot, cyl(.045, .03, .66, 8), WHITE, [x * .12, .36, z * .24]);
  k.add(slot, cyl(.09, .13, .42, 10), WHITE, [0, 1.12, .36], [.5, 0, 0]);
  k.add(slot, ball(.15), WHITE, [0, 1.36, .5], [.25, 0, 0], [.85, .85, 1.25]);
  k.add('stat', ball(.05), RED, [0, 1.33, .7]).add('stat', ball(.07), WHITE, [0, .95, -.4]);
  for (const x of [-1, 1]) {
    k.add('stat', ball(.022, 8, 6), DARK, [x * .1, 1.41, .6]).add(slot, ball(.06, 10, 8), WHITE, [x * .16, 1.44, .4], [0, 0, x * -.6], [1.4, .55, .5]);
    k.add('stat', tube([[x * .06, 1.48, .44], [x * .17, 1.66, .4], [x * .18, 1.86, .46]], .017, 10), WOOD);
    k.add('stat', tube([[x * .15, 1.63, .4], [x * .28, 1.73, .4], [x * .3, 1.84, .43]], .014, 8), WOOD);
  }
  k.add('stat', new T.TorusGeometry(.125, .03, 8, 20), RED, [0, 1.14, .37], [PI / 2 + .5, 0, 0]);
}
function face(k, y, z, s = 1) { for (const x of [-1, 1]) k.add('stat', ball(.028 * s, 8, 6), DARK, [x * .08 * s, y, z]); }

function snowman(k, sm) {
  const o = parse(sm), SNOW = '#f6faff';
  [[.44, .38], [.32, .97], [.23, 1.42]].slice(0, o.n).forEach(([r, y]) => k.add('stat', ball(r, 28, 20), SNOW, [0, y, 0]));
  if (o.n > 1) {
    for (const y of [.86, .98, 1.1]) k.add('stat', ball(.028, 8, 6), DARK, [0, y, y > 1.05 ? .29 : .32]);
    if (o.arms !== 'none') for (const x of [-1, 1]) {
      const up = o.arms === 'wave' && x > 0 ? .32 : 0, tip = [x * .7, 1.3 + up, .08];
      k.add('stat', tube([[x * .28, 1.02, 0], [x * .5, 1.14 + up * .4, .05], tip], .018, 8), WOOD);
      if (o.arms === 'mittens') k.add('main', ball(.085), WHITE, tip, [0, 0, x * -.5], [.9, 1.2, .6]).add('main', ball(.035), WHITE, [tip[0] - x * .07, tip[1] + .03, .1]);
      else k.add('stat', tube([[x * .56, 1.18 + up * .55, .05], [x * .7, 1.17 + up * .8, .1]], .012, 4), WOOD).add('stat', tube([[x * .58, 1.2 + up * .6, .06], [x * .56, 1.34 + up, .08]], .012, 4), WOOD);
    }
  }
  if (o.n < 3) return;
  if (o.neck === 'scarf') k.add('main', new T.TorusGeometry(.2, .065, 10, 24), WHITE, [0, 1.23, 0], [PI / 2, 0, 0]).add('main', box(.11, .38, .05), WHITE, [.14, 1.03, .28], [-.12, 0, .1]);
  if (o.neck === 'bow') bowTo(k, 'main', WHITE, [0, 1.22, .27], 1.1);
  if (o.nose === 'carrot') k.add('stat', cone(.04, .26, 10), '#ee7d2b', [0, 1.42, .33], [PI / 2, 0, 0]); else k.add('stat', ball(.042), o.nose === 'coal' ? DARK : RED, [0, 1.42, .24]);
  for (const x of [-1, 1]) {
    if (o.face === 'sleepy' || (o.face === 'wink' && x > 0)) k.add('stat', ring(.03, .008, PI), DARK, [x * .08, 1.485, .215], [0, 0, o.face === 'sleepy' ? PI : 0]);
    else k.add('stat', ball(o.face === 'wow' ? .034 : .026, 10, 8), DARK, [x * .08, 1.49, .21]);
  }
  if (o.face === 'wow') k.add('stat', ring(.028, .011), DARK, [0, 1.325, .215], [.35, 0, 0]);
  else { const w = o.face === 'sleepy' ? 3 : 5; for (let i = 0; i < w; i++) { const a = (i - (w - 1) / 2) * .26; k.add('stat', ball(.016, 6, 5), DARK, [Math.sin(a) * .15, 1.35 - Math.cos(a) * .035, .205]); } }
  if (o.hat === 'top') k.add('stat', cyl(.28, .28, .03), DARK, [0, 1.6, 0]).add('stat', cyl(.18, .18, .26), DARK, [0, 1.74, 0]).add('main', cyl(.185, .185, .06), WHITE, [0, 1.65, 0]);
  if (o.hat === 'santa') k.add('main', cone(.2, .42, 20), WHITE, [.02, 1.76, 0], [0, 0, -.12]).add('stat', new T.TorusGeometry(.18, .05, 10, 24), WHITE, [0, 1.57, 0], [PI / 2, 0, 0]).add('stat', ball(.055), WHITE, [.05, 1.98, 0]);
  if (o.hat === 'beanie') k.add('main', new T.SphereGeometry(.215, 22, 12, 0, TAU, 0, PI / 2), WHITE, [0, 1.54, 0]).add('stat', new T.TorusGeometry(.195, .04, 10, 24), WHITE, [0, 1.55, 0], [PI / 2, 0, 0]).add('stat', ball(.07), WHITE, [0, 1.79, 0]);
  if (o.hat === 'crown') { k.add('stat', cyl(.17, .16, .1, 20), GOLD, [0, 1.65, 0]); for (let i = 0; i < 6; i++) { const a = i * PI / 3; k.add('stat', cone(.05, .13, 8), GOLD, [Math.sin(a) * .15, 1.75, Math.cos(a) * .15]).add('main', ball(.024, 8, 6), WHITE, [Math.sin(a) * .15, 1.82, Math.cos(a) * .15]); } }
  if (o.hat === 'muffs') { k.add('stat', ring(.235, .018, PI), DARK, [0, 1.43, 0]); for (const x of [-1, 1]) k.add('main', ball(.085), WHITE, [x * .235, 1.42, 0], [0, 0, 0], [.6, 1, 1]); }
}

// hang: origin at the hook, extends down by h. Otherwise the origin is the base.
const M = {
  ball: ['Bauble', RED, 1, k => { k.add('main', ball(.19, 32, 24), WHITE, [0, -.25, 0]); cap(k); }],
  stripe: ['Striped bauble', '#0f6b4f', 1, k => {
    k.add('main', ball(.19, 32, 24), WHITE, [0, -.25, 0]); cap(k);
    for (const [y, r] of [[-.31, .181], [-.25, .19], [-.19, .181]]) k.add('stat', ring(r, .011), WHITE, [0, y, 0], [PI / 2, 0, 0]);
  }],
  dots: ['Dotted bauble', '#2b5fb0', 1, k => {
    k.add('main', ball(.19, 32, 24), WHITE, [0, -.25, 0]); cap(k);
    for (let i = 0; i < 34; i++) { const y = 1 - 2 * (i + .5) / 34, a = i * 2.39996, q = Math.sqrt(1 - y * y); k.add('stat', ball(.02, 8, 6), WHITE, [q * Math.cos(a) * .186, -.25 + y * .186, q * Math.sin(a) * .186]); }
  }],
  drop: ['Glass finial', '#7b3fa0', 1, k => {
    const p = [[0, -.62], [.012, -.56], [.03, -.46], [.12, -.33], [.15, -.25], [.12, -.17], [.05, -.11], [.03, -.06], [0, -.05]].map(q => new T.Vector2(...q));
    k.add('main', new T.LatheGeometry(new T.SplineCurve(p).getPoints(30), 28)); cap(k, -.04); k.add('stat', ring(.15, .008), GOLD, [0, -.25, 0], [PI / 2, 0, 0]);
  }],
  star: ['Star', '#ffc94d', 1, k => { k.add('main', star3(.24, .1, .07), WHITE, [0, -.27, 0]); k.add('stat', ring(.022, .006), GOLD, [0, -.02, 0]); }],
  flake: ['Snowflake', '#dff2ff', 1, k => {
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3, at = (r, o = 0) => [Math.sin(a + o) * r, -.27 + Math.cos(a + o) * r, 0];
      k.add('main', cyl(.013, .013, .24, 6), WHITE, at(.12), [0, 0, -a]);
      for (const [r, l] of [[.12, .08], [.18, .06]]) for (const s of [-1, 1]) {
        const b = a + s * .9, q = at(r); k.add('main', cyl(.01, .01, l, 6), WHITE, [q[0] + Math.sin(b) * l / 2, q[1] + Math.cos(b) * l / 2, 0], [0, 0, -b]);
      }
    }
    k.add('main', ball(.03, 10, 8), WHITE, [0, -.27, 0]);
  }],
  heart: ['Heart', '#e0335c', 1, k => { k.add('main', plate(heartShape, .06, .035), WHITE, [0, -.25, 0]); cap(k, -.1); }],
  cane: ['Candy cane', RED, 1, k => stripes(k, [[-.1, -.13, 0], [-.09, -.04, 0], [0, 0, 0], [.09, -.05, 0], [.1, -.15, 0], [.1, -.35, 0], [.1, -.55, 0]], .032, 14)],
  bell: ['Golden bell', '#e8b23f', 1, k => {
    const p = [[0, -.05], [.07, -.07], [.11, -.15], [.13, -.27], [.19, -.36], [.175, -.37], [0, -.33]].map(q => new T.Vector2(...q));
    k.add('main', new T.LatheGeometry(p, 28)).add('stat', ball(.045), '#8a5a1a', [0, -.38, 0]); bowTo(k, 'stat', RED, [0, -.05, .06], .8);
  }],
  bow: ['Velvet bow', RED, 1, k => bowTo(k, 'main', WHITE, [0, -.14, .04], 1.7)],
  ginger: ['Gingerbread', '#b5713a', 1, k => {
    k.add('main', ball(.11), WHITE, [0, -.15, 0], [0, 0, 0], [1, 1, .4]).add('main', ball(.12), WHITE, [0, -.33, 0], [0, 0, 0], [1, 1.2, .35]);
    for (const x of [-1, 1]) {
      k.add('main', new T.CapsuleGeometry(.042, .12, 4, 10), WHITE, [x * .13, -.29, 0], [0, 0, x * 1.05], [1, 1, .85]).add('main', new T.CapsuleGeometry(.05, .12, 4, 10), WHITE, [x * .07, -.49, 0], [0, 0, x * .25], [1, 1, .8]);
      k.add('stat', ball(.014, 8, 6), WHITE, [x * .04, -.13, .042]).add('stat', box(.09, .013, .014), WHITE, [x * .165, -.31, .035], [0, 0, x * -.55]).add('stat', box(.09, .013, .014), WHITE, [x * .08, -.53, .04], [0, 0, x * .25]);
    }
    k.add('stat', ring(.045, .008, PI), WHITE, [0, -.16, .043], [0, 0, PI]); [-.28, -.35].forEach((y, i) => k.add('stat', ball(.018, 8, 6), i ? GREEN : RED, [0, y, .04]));
  }],
  sock: ['Stocking', RED, 1, k => {
    k.add('main', plate(shapeOf(s => { s.moveTo(-.09, -.08); s.lineTo(.09, -.08); s.lineTo(.09, -.36); s.bezierCurveTo(.1, -.42, .27, -.4, .26, -.5); s.bezierCurveTo(.24, -.58, .02, -.58, -.05, -.54); s.bezierCurveTo(-.12, -.48, -.09, -.38, -.09, -.3); }), .07, .03));
    k.add('stat', box(.27, .11, .17), WHITE, [0, -.08, 0]);
  }],
  mitten: ['Mitten', '#2f7fb5', 1, k => {
    k.add('main', ball(.13), WHITE, [0, -.29, 0], [0, 0, 0], [1, 1.25, .5]).add('main', ball(.055), WHITE, [.14, -.25, 0], [0, 0, -.6], [.9, 1.6, .9]).add('stat', cyl(.1, .1, .09), WHITE, [0, -.12, 0], [0, 0, 0], [1, 1, .65]).add('stat', plate(starShape(.05, .02, 6), .01, 0), WHITE, [0, -.29, .068]);
  }],
  icicle: ['Icicle', '#cfeeff', 1, k => { k.add('main', cone(.045, .55, 8), WHITE, [0, -.29, 0], [PI, 0, 0]); [-.12, -.24, -.36].forEach((y, i) => k.add('main', ball(.042 - i * .009, 10, 8), WHITE, [0, y, 0], [0, 0, 0], [1, .6, 1])); }],
  cone: ['Pine cone', '#80522f', 1, k => {
    k.add('stat', ball(.09), DARK, [0, -.22, 0], [0, 0, 0], [1, 1.7, 1]);
    for (let i = 0; i < 48; i++) { const u = i / 48, a = i * 2.39996, r = Math.sin(PI * (u * .86 + .1)) * .115; k.add(i % 5 ? 'main' : 'stat', ball(.035, 6, 5), WHITE, [Math.cos(a) * r, -.07 - u * .31, Math.sin(a) * r], [0, -a, .5], [1.1, .4, .9]); }
  }],
  holly: ['Holly', '#1d7a42', 1, k => {
    const l = shapeOf(s => { s.moveTo(0, 0); for (const [x, y] of [[.05, .07], [.035, .09], [.075, .16], [.05, .18], [.05, .25], [0, .33], [-.05, .25], [-.05, .18], [-.075, .16], [-.035, .09], [-.05, .07]]) s.lineTo(x, y); });
    [-2.2, 2.2, PI].forEach(a => k.add('main', plate(l, .012, .006), WHITE, [0, -.1, 0], [.15, 0, a])); [[0, -.08], [.05, -.13], [-.05, -.13]].forEach(([x, y]) => k.add('stat', ball(.036), RED, [x, y, .04]));
  }],
  candle: ['Candle', '#f5ead2', 0, k => { k.add('stat', cyl(.09, .06, .04), GOLD, [0, .02, 0]).add('main', cyl(.035, .038, .26), WHITE, [0, .16, 0]).add('glow', ball(.03), '#ffb347', [0, .34, 0], [0, 0, 0], [.8, 1.9, .8]); }],
  lamp: ['Lantern', '#b3202c', 1, k => {
    k.add('main', cone(.15, .12, 6), WHITE, [0, -.1, 0]).add('main', cyl(.14, .15, .04, 6), WHITE, [0, -.45, 0]).add('glow', cyl(.075, .085, .25, 12), '#ffc069', [0, -.3, 0]);
    for (let i = 0; i < 6; i++) k.add('main', cyl(.009, .009, .28, 6), WHITE, [Math.cos(i * PI / 3) * .125, -.3, Math.sin(i * PI / 3) * .125]); k.add('stat', ring(.03, .008), GOLD, [0, -.02, 0]);
  }],
  bird: ['Robin', '#7b5a44', 0, k => {
    k.add('main', ball(.13), WHITE, [0, .15, 0], [.3, 0, 0], [1, .95, 1.2]).add('stat', ball(.1), '#d9482b', [0, .14, .06]).add('main', ball(.085), WHITE, [0, .29, .08]).add('stat', cone(.022, .06, 8), GOLD, [0, .28, .18], [PI / 2, 0, 0]).add('main', box(.07, .02, .17), WHITE, [0, .17, -.19], [.4, 0, 0]);
    for (const x of [-1, 1]) k.add('stat', ball(.013, 8, 6), DARK, [x * .045, .31, .15]).add('main', ball(.08), WHITE, [x * .11, .17, -.03], [.3, 0, 0], [.35, .7, 1.3]);
  }],
  photo: ['Photo', '#f8f3e6', 1, k => k.add('main', box(.5, .6, .025), WHITE, [0, -.35, 0]).add('stat', cyl(.02, .02, .06), GOLD, [0, -.05, 0], [PI / 2, 0, 0])],
  note: ['Wish tag', '#e9c98f', 1, k => k.add('main', plate(shapeOf(s => { s.moveTo(-.3, -.5); s.lineTo(.3, -.5); s.lineTo(.3, -.14); s.lineTo(.2, -.05); s.lineTo(-.2, -.05); s.lineTo(-.3, -.14); }), .02, 0)).add('stat', ring(.03, .008), RED, [0, -.05, 0])],
  // standing decorations
  gift: ['Gift', RED, 0, k => wrap(k, .62, .5, .62)],
  giftTall: ['Tall gift', '#1c6e52', 0, k => wrap(k, .46, .8, .46, '#f4e3c1')],
  giftFlat: ['Flat gift', '#2d4f9e', 0, k => wrap(k, .95, .28, .62, '#e9e9ee')],
  snowman: ['Snowman', RED, 0, k => {
    for (const [r, y] of [[.44, .38], [.32, .97], [.23, 1.42]]) k.add('stat', ball(r), '#f6faff', [0, y, 0]);
    k.add('main', new T.TorusGeometry(.2, .065, 10, 24), WHITE, [0, 1.23, 0], [PI / 2, 0, 0]).add('main', box(.11, .38, .05), WHITE, [.14, 1.03, .28], [-.12, 0, .1]).add('stat', cone(.04, .26, 10), '#ee7d2b', [0, 1.42, .33], [PI / 2, 0, 0]);
    k.add('stat', cyl(.28, .28, .03), DARK, [0, 1.6, 0]).add('stat', cyl(.18, .18, .26), DARK, [0, 1.74, 0]).add('main', cyl(.185, .185, .06), WHITE, [0, 1.65, 0]);
    face(k, 1.49, .2); for (const y of [.86, .98, 1.1]) k.add('stat', ball(.028, 8, 6), DARK, [0, y, y > 1.05 ? .29 : .32]);
    for (const x of [-1, 1]) k.add('stat', tube([[x * .28, 1.02, 0], [x * .5, 1.16, .05], [x * .72, 1.34, .08]], .018, 8), WOOD).add('stat', tube([[x * .56, 1.2, .05], [x * .7, 1.2, .1]], .012, 4), WOOD);
    for (let i = 0; i < 5; i++) { const a = (i - 2) * .26; k.add('stat', ball(.016, 6, 5), DARK, [Math.sin(a) * .15, 1.35 - Math.cos(a) * .035, .2]); }
  }],
  build: ['Your snowman', RED, 0, snowman],
  teddy: ['Teddy', '#a86f3f', 0, k => {
    k.add('main', ball(.26), WHITE, [0, .28, 0], [0, 0, 0], [1, 1.1, .9]).add('main', ball(.21), WHITE, [0, .67, .02]).add('stat', ball(.09), '#f0d5b0', [0, .61, .18], [0, 0, 0], [1, .8, .8]).add('stat', ball(.17), '#f0d5b0', [0, .29, .1], [0, 0, 0], [1, 1.1, .85]).add('stat', ball(.028, 8, 6), DARK, [0, .64, .255]); face(k, .72, .2, .95);
    for (const x of [-1, 1]) k.add('main', ball(.08), WHITE, [x * .17, .84, 0], [0, 0, 0], [1, 1, .6]).add('main', ball(.1), WHITE, [x * .27, .38, .1], [0, 0, x * .8], [.75, 1.5, .8]).add('main', ball(.11), WHITE, [x * .17, .1, .25], [0, 0, 0], [.9, .9, 1.3]).add('stat', ball(.06), '#f0d5b0', [x * .17, .1, .365], [0, 0, 0], [1, 1, .4]);
    bowTo(k, 'stat', RED, [0, .48, .24], .8);
  }],
  deer: ['Reindeer', '#a5713f', 0, k => deer(k)],
  soldier: ['Nutcracker', RED, 0, k => {
    k.add('main', cyl(.17, .19, .44), WHITE, [0, .72, 0]).add('stat', cyl(.195, .195, .05), DARK, [0, .56, 0]).add('stat', box(.07, .06, .03), GOLD, [0, .56, .185]).add('stat', cyl(.13, .13, .22), SKIN, [0, 1.06, 0]).add('stat', cyl(.155, .145, .34), DARK, [0, 1.33, 0]).add('stat', box(.09, .09, .02), GOLD, [0, 1.32, .15]).add('stat', cyl(.3, .3, .06), GREEN, [0, .03, 0]);
    k.add('stat', ball(.05), RED, [0, 1.54, 0]).add('stat', box(.17, .1, .04), WHITE, [0, .97, .12]).add('stat', ball(.024, 8, 6), SKIN, [0, 1.05, .14]); face(k, 1.1, .12, .62);
    for (const x of [-1, 1]) k.add('stat', cyl(.075, .075, .28), WHITE, [x * .09, .4, 0]).add('stat', cyl(.085, .085, .2), DARK, [x * .09, .16, 0]).add('main', cyl(.055, .06, .4), WHITE, [x * .235, .7, 0]).add('stat', ball(.055), SKIN, [x * .235, .48, 0]).add('stat', cyl(.09, .07, .045), GOLD, [x * .22, .93, 0]);
    for (const y of [.68, .77, .86]) k.add('stat', ball(.02, 8, 6), GOLD, [0, y, .19]);
  }],
  gnome: ['Gnome', RED, 0, k => {
    k.add('main', cone(.3, .75, 20), WHITE, [0, .84, 0], [.05, 0, .06]).add('stat', cone(.27, .5, 16), '#f2efe8', [0, .34, .09], [PI, 0, 0], [1, 1, .75]).add('stat', cyl(.22, .3, .42), '#59636e', [0, .22, 0]).add('stat', ball(.075), SKIN, [0, .52, .26]).add('stat', ring(.27, .05), WHITE, [0, .49, 0], [PI / 2, 0, 0]).add('stat', ball(.06), WHITE, [-.03, 1.22, .02]);
    for (const x of [-1, 1]) k.add('stat', ball(.1), DARK, [x * .13, .05, .2], [0, 0, 0], [1, .7, 1.4]);
  }],
  bigcane: ['Giant cane', RED, 0, k => stripes(k, [[0, 0, 0], [0, .6, 0], [0, 1.2, 0], [.03, 1.5, 0], [.2, 1.65, 0], [.38, 1.52, 0], [.4, 1.35, 0]], .075, 16)],
  tree: ['Little tree', '#2a7548', 0, k => {
    k.add('stat', cyl(.07, .09, .25), WOOD, [0, .12, 0]);
    [[.5, .6, .45], [.4, .55, .8], [.28, .5, 1.13]].forEach(([r, h, y]) => k.add('main', cone(r, h, 14), WHITE, [0, y, 0]).add('stat', cone(r * .6, h * .55, 14), '#f4f9ff', [0, y + h * .245, 0]));
    for (let i = 0; i < 12; i++) k.add('glow', ball(.026, 8, 6), ['#ffcf6e', '#ff6b5e', '#7fd0ff'][i % 3], [Math.cos(i * 2.4) * (.43 - i * .025), .32 + i * .09, Math.sin(i * 2.4) * (.43 - i * .025)]);
  }],
  post: ['Lamp post', '#26352f', 0, k => {
    k.add('main', cyl(.05, .065, 1.9), WHITE, [0, .95, 0]).add('main', cyl(.11, .15, .16), WHITE, [0, .08, 0]).add('main', cone(.2, .17, 6), WHITE, [0, 2.32, 0]).add('main', cyl(.13, .09, .06, 6), WHITE, [0, 1.92, 0]).add('glow', cyl(.12, .1, .29, 12), '#ffc873', [0, 2.09, 0]).add('stat', cone(.15, .09, 6), '#f4f9ff', [0, 2.39, 0]); bowTo(k, 'stat', RED, [0, 1.72, .08], 1.1);
  }],
  sled: ['Sled', RED, 0, k => {
    for (const x of [-1, 0, 1]) k.add('main', box(.16, .035, 1.1), WHITE, [x * .18, .24, 0]);
    for (const x of [-1, 1]) { k.add('stat', tube([[x * .22, .03, -.6], [x * .22, .02, .4], [x * .22, .14, .7], [x * .22, .32, .68]], .022, 20), WOOD); for (const z of [-.35, .3]) k.add('stat', box(.04, .2, .05), WOOD, [x * .22, .13, z]); }
    k.add('stat', tube([[-.22, .3, .68], [0, .32, .7], [.22, .3, .68]], .02, 8), WOOD);
  }],
  fire: ['Campfire', '#6b4024', 0, k => {
    for (let i = 0; i < 5; i++) k.add('main', cyl(.06, .06, .65, 8), WHITE, [Math.cos(i * TAU / 5) * .13, .13, Math.sin(i * TAU / 5) * .13], [Math.sin(i * TAU / 5) * -1.05, 0, Math.cos(i * TAU / 5) * 1.05]);
    for (let i = 0; i < 9; i++) k.add('stat', ball(.1, 8, 6), '#77808a', [Math.cos(i * TAU / 9) * .45, .04, Math.sin(i * TAU / 9) * .45], [0, i, 0], [1.1, .7, 1]);
    k.add('glow', ball(.17), '#ff7a26', [0, .33, 0], [0, 0, 0], [1, 1.7, 1]).add('glow', ball(.1), '#ffd070', [.05, .42, .1], [0, 0, 0], [.9, 2, .9]).add('glow', ball(.09), '#ff9a3c', [-.12, .3, .06], [0, 0, 0], [.9, 1.8, .9]);
  }],
  cocoa: ['Cocoa mug', '#c23b32', 0, k => { k.add('main', cyl(.17, .15, .3, 24), WHITE, [0, .15, 0]).add('main', ring(.09, .026), WHITE, [.19, .16, 0]).add('stat', cyl(.15, .15, .02, 24), '#5a3018', [0, .295, 0]); [[.04, .05], [-.06, .02], [.02, -.07]].forEach(([x, z]) => k.add('stat', cyl(.04, .04, .045), WHITE, [x, .32, z], [.3, 0, .2])); }],
  // toppers
  topStar: ['Star', '#ffcf5a', 0, k => k.add('main', star3(.5, .21, .15), WHITE, [0, .5, 0]).add('stat', cone(.1, .3, 12), GOLD, [0, .05, 0])],
  topNorth: ['North star', '#ffe9b0', 0, k => k.add('main', star3(.62, .12, .12, 4), WHITE, [0, .6, 0]).add('main', star3(.32, .1, .1, 4), WHITE, [0, .6, 0], [0, 0, PI / 4]).add('stat', cone(.09, .3, 12), GOLD, [0, .05, 0])],
  topAngel: ['Angel', '#fff1cf', 0, k => {
    k.add('main', cone(.32, .75, 24), WHITE, [0, .37, 0]).add('stat', ball(.13), SKIN, [0, .82, 0]).add('stat', ball(.14), '#c98f3d', [0, .86, -.03]).add('glow', ring(.13, .016), '#ffd873', [0, 1.06, 0], [PI / 2, 0, 0]); face(k, .83, .12, .55);
    const w = shapeOf(s => { s.moveTo(0, 0); s.bezierCurveTo(.1, .35, .5, .42, .55, .3); s.bezierCurveTo(.5, .1, .4, -.05, .3, -.12); s.bezierCurveTo(.2, -.16, .05, -.1, 0, 0); });
    k.add('main', plate(w, .02, .01), WHITE, [.03, .48, -.12], [0, .3, 0]).add('main', plate(w, .02, .01), WHITE, [-.03, .48, -.12], [0, PI - .3, 0]);
    for (const x of [-1, 1]) k.add('main', cyl(.04, .06, .3), WHITE, [x * .1, .52, .14], [1, 0, x * -.5]);
  }],
  topFlake: ['Snowflake', '#cdeeff', 0, k => {
    for (let i = 0; i < 6; i++) { const a = i * PI / 3, S = Math.sin, C = Math.cos; k.add('main', box(.05, .5, .05), WHITE, [S(a) * .25, .52 + C(a) * .25, 0], [0, 0, -a]); for (const s of [-1, 1]) for (const [r, l] of [[.26, .18], [.38, .13]]) { const b = a + s * .85; k.add('main', box(.035, l, .035), WHITE, [S(a) * r + S(b) * l / 2, .52 + C(a) * r + C(b) * l / 2, 0], [0, 0, -b]); } }
  }],
  topBow: ['Grand bow', RED, 0, k => bowTo(k, 'main', WHITE, [0, .28, .05], 3)],
};
export const TYPES = Object.fromEntries(Object.entries(M).map(([k, [name, color, hang]]) => [k, { name, color, hang: !!hang }]));

const baked = new Map();
function model(t, sm = DEFAULT) {
  const id = t === 'build' ? t + sm : t;
  if (!baked.has(id)) {
    const k = new Kit(); M[t][3](k, sm); const g = k.bake(), b = new T.Box3();
    for (const s in g) if (g[s]) { g[s].computeBoundingBox(); b.union(g[s].boundingBox); }
    baked.set(id, { ...g, box: b });
  }
  return baked.get(id);
}

const statMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .08, side: T.DoubleSide });
const mats = new Map();
function mainMat(c, f) {
  const key = c + f; let m = mats.get(key); if (m) return m;
  const o = { color: c, side: T.DoubleSide };
  if (f === 'matte') m = new T.MeshStandardMaterial({ ...o, roughness: .85 });
  else if (f === 'glow') m = new T.MeshStandardMaterial({ ...o, emissive: c, emissiveIntensity: 1.5 * glowLevel, roughness: .4 });
  else if (f === 'topglow') m = new T.MeshStandardMaterial({ ...o, emissive: c, emissiveIntensity: .95 * glowLevel, roughness: .25, metalness: .35, flatShading: true });
  else if (f === 'glitter') {
    m = new T.MeshStandardMaterial({ ...o, roughness: .42, metalness: .55 });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGl=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGl;\nfloat gh(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec3 gc=floor(vGl*85.);float ga=gh(gc);float gs=pow(max(0.,sin(ga*60.+dot(normalize(vViewPosition),vec3(gh(gc+1.),gh(gc+2.),gh(gc+3.))-.5)*90.)),9.);totalEmissiveRadiance+=(diffuseColor.rgb*.8+.35)*gs*step(.45,ga)*1.1;');
    };
  } else m = new T.MeshPhysicalMaterial({ ...o, roughness: .13, metalness: .42, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.5 });
  m.userData.glow = f === 'topglow' ? .95 : 1.5; mats.set(key, m); return m;
}
const glowMats = new Map(); let glowLevel = 1;
function glowMat(c) {
  if (!glowMats.has(c)) glowMats.set(c, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(.12 + 1.4 * glowLevel), vertexColors: true, side: T.DoubleSide }));
  return glowMats.get(c);
}

function textPlane(d) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), photo = d.t === 'photo';
  c.width = photo ? 256 : 384; c.height = photo ? 256 : 256;
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  if (photo) {
    x.fillStyle = '#46584f'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#f8f3e6'; x.beginPath(); x.arc(128, 100, 38, 0, 7); x.arc(128, 220, 72, 0, 7); x.fill();
    if (d.img) { const i = new Image(); i.onload = () => { if (i.naturalWidth > 512 || i.naturalHeight > 512) return; x.drawImage(i, 0, 0, 256, 256); tex.needsUpdate = true; }; i.src = d.img; }
  } else {
    const draw = () => {
      x.clearRect(0, 0, 384, 256); x.fillStyle = '#4a2413'; x.textAlign = 'center'; x.textBaseline = 'middle';
      let size = 58, lines; const words = (d.txt || 'Merry Christmas').split(/\s+/);
      do { x.font = `${size}px "Berkshire Swash", Georgia, serif`; lines = ['']; for (const w of words) { const t = (lines.at(-1) + ' ' + w).trim(); if (x.measureText(t).width > 340 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; } size -= 3; } while (size > 16 && (lines.length * size * 1.2 > 225 || lines.some(l => x.measureText(l).width > 350)));
      lines.forEach((l, i) => x.fillText(l, 192, 128 + (i - (lines.length - 1) / 2) * size * 1.2)); tex.needsUpdate = true;
    };
    draw(); document.fonts?.load('40px "Berkshire Swash"').then(draw).catch(() => {});
  }
  const m = new T.Mesh(new T.PlaneGeometry(photo ? .42 : .52, photo ? .42 : .34), new T.MeshStandardMaterial({ map: tex, transparent: !photo, roughness: .7, emissive: '#fff', emissiveMap: tex, emissiveIntensity: photo ? .25 : 0 }));
  m.position.set(0, photo ? -.31 : -.31, .017); m.userData.own = true; return m;
}

/** Dim or brighten everything that shines (used when the tree is switched on or off). */
export function setGlow(v) {
  glowLevel = v;
  for (const [c, m] of glowMats) m.color.set(c).multiplyScalar(.12 + 1.4 * v);
  for (const [k, m] of mats) if (k.endsWith('glow')) m.emissiveIntensity = m.userData.glow * v;
}

/** Build a decoration. The returned group's child `swing` pivots at the hook. */
export function makeDeco(d) {
  const t = Object.hasOwn(M, d.t) ? d.t : 'ball', g = new T.Group(), swing = new T.Group(), b = model(t, d.sm); g.add(swing);
  const add = (geo, mat) => { if (geo) { const m = new T.Mesh(geo, mat); m.castShadow = true; swing.add(m); } };
  add(b.main, mainMat(d.c, d.f)); add(b.stat, statMat); add(b.glow, glowMat(t.startsWith('top') && t !== 'topAngel' ? d.c : '#ffffff'));
  if (t === 'photo' || t === 'note') swing.add(textPlane(d));
  g.userData = { swing, hang: TYPES[t].hang, box: b.box, sx: 0, sz: 0, vx: 0, vz: 0 };
  return g;
}
export function freeDeco(g) { g.traverse(o => { if (o.userData.own) { o.material.map.dispose(); o.material.dispose(); o.geometry.dispose(); } }); }

/** Tray thumbnails, photographed from the real models. */
export function thumbnails(types) {
  const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(120, 120); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
  const s = new T.Scene(), pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; s.environmentIntensity = .8;
  const l = new T.DirectionalLight('#fff3dd', 2.4); l.position.set(-2, 3, 4); s.add(l);
  const cam = new T.PerspectiveCamera(26, 1, .1, 30), out = {};
  for (const t of types) {
    const g = makeDeco({ t, c: TYPES[t].color, f: 'gloss' }); s.add(g);
    const c = g.userData.box.getCenter(new T.Vector3()), q = g.userData.box.getSize(new T.Vector3()), R = Math.max(q.x, q.y, q.z * .8);
    g.rotation.y = ['deer', 'sled'].includes(t) ? .9 : .3; cam.position.set(0, c.y + R * .35, R * 2.75); cam.lookAt(0, c.y, 0);
    r.render(s, cam); out[t] = r.domElement.toDataURL(); s.remove(g); freeDeco(g);
  }
  pm.dispose(); r.dispose(); r.forceContextLoss(); return out;
}
