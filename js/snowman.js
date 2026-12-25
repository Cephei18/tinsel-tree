// A hand-built snowman is stored as "balls.hat.face.nose.arms.neck", e.g. "3.top.happy.carrot.sticks.scarf".
export const PARTS = {
  hat: { top: 'Top hat', santa: 'Santa hat', beanie: 'Bobble hat', crown: 'Crown', muffs: 'Earmuffs', none: 'No hat' },
  face: { happy: 'Happy', wink: 'Winking', wow: 'Surprised', sleepy: 'Sleepy' },
  nose: { carrot: 'Carrot nose', coal: 'Coal nose', cherry: 'Red nose' },
  arms: { sticks: 'Stick arms', wave: 'Waving', mittens: 'Mittens', none: 'No arms' },
  neck: { scarf: 'Scarf', bow: 'Bow tie', none: 'Bare neck' },
};
export const DEFAULT = '3.top.happy.carrot.sticks.scarf';
/** Parse untrusted text; anything unknown falls back to the default part. */
export function parse(s) {
  const a = String(s).split('.'), n = +a[0], o = { n: n === 1 || n === 2 ? n : 3 };
  Object.entries(PARTS).forEach(([k, v], i) => { o[k] = Object.hasOwn(v, a[i + 1]) ? a[i + 1] : Object.keys(v)[0]; });
  return o;
}
export const format = o => [o.n, ...Object.keys(PARTS).map(k => o[k])].join('.');
export const randomLook = n => format({ n, ...Object.fromEntries(Object.entries(PARTS).map(([k, v]) => { const l = Object.keys(v).filter(x => x !== 'none'); return [k, l[Math.random() * l.length | 0]]; })) });
