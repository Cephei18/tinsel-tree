// Music-box carols and sound effects, all synthesised. Every tune is public domain.
let ctx, out, musicBus, echo, muted = false, playing = null, timer = null;

export function unlock() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = muted ? 0 : .8; out.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = .34; musicBus.connect(out);
    echo = ctx.createDelay(1); echo.delayTime.value = .29;
    const fb = ctx.createGain(); fb.gain.value = .32; const wet = ctx.createGain(); wet.gain.value = .35;
    musicBus.connect(echo); echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(out);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export function setMuted(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : .8, ctx.currentTime, .05); }

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const freq = n => { const [, l, a, o] = n.match(/([A-G])([#b]?)(\d)/); return 440 * 2 ** ((NOTE[l] + (a === '#') - (a === 'b') + (o - 4) * 12 - 9) / 12); };

function bell(f, at, vol = .5, len = 1.6, bus = musicBus) {
  for (const [h, g, d] of [[1, 1, 1], [2, .35, .7], [3.01, .22, .45], [5.4, .1, .2]]) {
    const o = ctx.createOscillator(), v = ctx.createGain();
    o.frequency.value = f * h; v.gain.setValueAtTime(0, at);
    v.gain.linearRampToValueAtTime(vol * g, at + .006); v.gain.exponentialRampToValueAtTime(.0005, at + len * d);
    o.connect(v); v.connect(bus); o.start(at); o.stop(at + len * d + .05);
  }
}

// "note:beats"; chords are roots played softly underneath, one per bar.
export const SONGS = {
  jingle: { name: 'Jingle Bells', bpm: 190, bar: 4, chords: 'C C C C F C D G C C C C F C G C',
    notes: 'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:1 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:1 G5:1 G5:1 F5:1 D5:1 C5:4' },
  silent: { name: 'Silent Night', bpm: 96, bar: 3, chords: 'C C C C G G C C F F C C F F C C G G C C C G C C',
    notes: 'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:6' },
  wish: { name: 'We Wish You a Merry Christmas', bpm: 160, bar: 3, lead: 1, chords: 'C F D G E A F C C F D G E A F C',
    notes: 'G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2 G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2' },
  deck: { name: 'Deck the Halls', bpm: 170, bar: 4, chords: 'C C G C C C G C G C G G C C F C',
    notes: 'G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:1 C5:2 G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:1 C5:2 D5:1.5 E5:.5 F5:1 D5:1 E5:1.5 F5:.5 G5:1 D5:1 E5:.5 F5:.5 G5:1 A5:.5 B5:.5 C6:1 B5:1 A5:1 G5:2 G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5 E5:1 D5:1 C5:2' },
};

export function play(id) {
  if (playing === id) return; stop();
  const s = SONGS[id]; if (!s || !ctx) return;
  playing = id; const beat = 60 / s.bpm;
  const run = () => {
    if (playing !== id) return;
    const bus = musicBus, t0 = ctx.currentTime + .12; let b = 0;
    for (const n of s.notes.split(' ')) { const [p, d] = n.split(':'); bell(freq(p) * 2, t0 + b * beat, .34, 1.5, bus); b += +d; }
    s.chords.split(' ').forEach((c, i) => {
      const at = t0 + ((s.lead || 0) + i * s.bar) * beat, minor = 'DEA'.includes(c), r = freq(c + '4');
      bell(r / 2, at, .2, 2.2, bus); bell(r * (minor ? 1.189 : 1.26), at + beat, .1, 1.4, bus); bell(r * 1.498, at + beat * 2, .1, 1.4, bus);
    });
    timer = setTimeout(run, (b * beat + 1.6) * 1000);
  };
  run();
}
export function stop() {
  playing = null; clearTimeout(timer);
  if (!ctx) return;
  // Already-scheduled notes live on the old bus: fade it out and start a fresh one.
  const old = musicBus; old.gain.setTargetAtTime(0, ctx.currentTime, .12); setTimeout(() => old.disconnect(), 900);
  musicBus = ctx.createGain(); musicBus.gain.value = .34; musicBus.connect(out); musicBus.connect(echo);
}

function noise(at, len, f, vol, type = 'lowpass') {
  const n = Math.ceil(ctx.sampleRate * len), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; fl.type = type; fl.frequency.value = f; g.gain.value = vol; s.connect(fl); fl.connect(g); g.connect(out); s.start(at);
}
export function sfx(name) {
  if (!ctx || muted) return; const t = ctx.currentTime;
  if (name === 'place') { bell(880 * 2 ** ([0, 2, 4, 7, 9][Math.random() * 5 | 0] / 12), t, .1, .6, out); }
  else if (name === 'jingle') for (let i = 0; i < 4; i++) bell(2100 + Math.random() * 1400, t + i * .045, .035, .35, out);
  else if (name === 'throw') noise(t, .22, 900, .16, 'bandpass');
  else if (name === 'splat') { noise(t, .2, 700, .5); noise(t, .1, 2600, .1, 'highpass'); }
  else if (name === 'remove') bell(330, t, .08, .3, out);
  else if (name === 'tick') bell(660, t, .16, .5, out);
  else if (name === 'chat') { bell(988, t, .07, .4, out); bell(1319, t + .09, .07, .5, out); }
  else if (name === 'boom') { noise(t, .7, 300, .4); noise(t + .15, .9, 5000, .05, 'highpass'); }
  else if (name === 'glory') [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => bell(f, t + i * .09, .14, 2.4, out));
}
