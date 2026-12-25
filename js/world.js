// The scene: sky, snow, cottage, tree, light strings, snowballs, fireworks.
import * as T from '../vendor/three.js';
import { makeDeco, freeDeco, setGlow } from './models.js';

const PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const TREE = { y0: .85, y1: 7.35 };
export const treeR = y => { const u = (y - TREE.y0) / (TREE.y1 - TREE.y0); return u < 0 || u > 1 ? 0 : 2.75 * (1 - u) ** .92 + .06; };

export const MOODS = {
  midnight: { name: 'Midnight', top: '#050d24', mid: '#12284e', low: '#2c4673', stars: 1, aurora: 0, moon: 1, hemi: ['#7f9fe0', '#2d3c66', .5], dir: ['#b4ccff', .95], snow: '#c3d3f5', exp: 1.08, bloom: .42 },
  aurora: { name: 'Aurora', top: '#030b1c', mid: '#0b2a3d', low: '#1d5a5c', stars: 1, aurora: 1, moon: .6, hemi: ['#6fc6c0', '#26405c', .48], dir: ['#a9eedb', .8], snow: '#bfe0e2', exp: 1.08, bloom: .42 },
  dusk: { name: 'Dusk', top: '#2b2a5e', mid: '#a4567f', low: '#f7a878', fog: '#93638f', stars: .35, aurora: 0, moon: .8, hemi: ['#e3a5bd', '#5c4a7c', .75], dir: ['#ffb68a', 1.35], snow: '#f3d3d8', exp: 1, bloom: .36 },
  morning: { name: 'Morning', top: '#6fa3cf', mid: '#a9cbe2', low: '#e6eef2', stars: 0, aurora: 0, moon: 0, hemi: ['#e4f1ff', '#9fb2c8', 1.6], dir: ['#fff0d2', 2.3], snow: '#f7fbff', exp: .82, bloom: .16 },
};

const nameTag = (text, color) => {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 96;
  x.font = '600 44px Figtree, system-ui, sans-serif'; const w = Math.min(490, x.measureText(text).width + 48);
  x.fillStyle = color; x.beginPath(); x.roundRect(256 - w / 2, 12, w, 72, 36); x.fill();
  const q = new T.Color(color); x.fillStyle = q.r * .3 + q.g * .6 + q.b * .1 > .45 ? '#1b1b1b' : '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 50, 450);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(1.6, .3, 1); s.renderOrder = 10; return s;
};

export class World {
  constructor(canvas) {
    this.canvas = canvas; this.low = matchMedia('(pointer: coarse)').matches;
    const r = this.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = T.ACESFilmicToneMapping;
    this.ratio = Math.min(devicePixelRatio, this.low ? 1.5 : 1.75);
    const s = this.scene = new T.Scene(); s.fog = new T.FogExp2('#35507c', .017);
    s.environment = new T.PMREMGenerator(r).fromScene(new T.RoomEnvironment(), .04).texture; s.environmentIntensity = .3;
    this.camera = new T.PerspectiveCamera(42, 1, .1, 200); this.camera.position.set(3.2, 3.6, 13.6);
    const c = this.controls = new T.OrbitControls(this.camera, canvas);
    Object.assign(c, { enableDamping: true, dampingFactor: .07, minDistance: 2.2, maxDistance: 17.5, minPolarAngle: .35, maxPolarAngle: 1.66, zoomSpeed: .8, rotateSpeed: .75 }); c.target.set(0, 3.8, 0);
    this.u = { time: { value: 0 }, sweep: { value: 9 }, bright: { value: 1 }, wind: { value: .1 }, frost: { value: .4 }, amount: { value: .4 }, px: { value: 1 } };
    this.objects = new Map(); this.data = new Map(); this.balls = []; this.friends = new Map(); this.splats = []; this.tasks = []; this.glow = 1; this.lit = true;
    this.sky(); this.lights(); this.ground(); this.tree(); this.cottage(); this.forest(); this.snowfall(); this.particles(); this.train();
    this.composer = new T.EffectComposer(r, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 2 }));
    this.composer.addPass(new T.RenderPass(s, this.camera));
    this.bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), .42, .5, 1.3); this.composer.addPass(this.bloom); this.composer.addPass(new T.OutputPass());
    this.mood('midnight'); this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() {
    const w = innerWidth, h = innerHeight; this.camera.aspect = w / h; this.camera.fov = w < h ? 58 : 42; this.camera.updateProjectionMatrix();
    this.frameView?.(); this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(this.ratio); this.composer.setSize(w, h); this.u.px.value = h * this.ratio;
  }

  // ---------- scenery
  sky() {
    this.skyU = { top: { value: new T.Color() }, mid: { value: new T.Color() }, low: { value: new T.Color() }, stars: { value: 1 }, aurora: { value: 0 }, moon: { value: 1 }, time: this.u.time };
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 top,mid,low;uniform float stars,aurora,moon,time;
        float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
        float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(vec3(i,0.)),h(vec3(i+vec2(1,0),0.)),f.x),mix(h(vec3(i+vec2(0,1),0.)),h(vec3(i+1.,0.)),f.x),f.y);}
        void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.28,y));c=mix(c,top,smoothstep(.2,.8,y));
          vec3 q=v*95.,g=floor(q);float r=h(g);vec3 o=fract(q)-.5;
          c+=stars*smoothstep(.22,.0,length(o))*step(.972,r)*(.5+.5*sin(time*(1.+r*3.)+r*900.))*smoothstep(.03,.3,y)*vec3(1.,.95,.85)*1.3;
          vec3 md=normalize(vec3(-.62,.235,-.80));float a=dot(v,md);
          float disc=smoothstep(.99885,.9991,a);float cr=n2(v.xy*46.)*.5+n2(v.xy*110.)*.25;
          c+=moon*(vec3(1.,.96,.86)*disc*(1.02-cr*.55)+vec3(.45,.55,.8)*pow(max(a,0.),260.)*.55+vec3(.25,.32,.5)*pow(max(a,0.),18.)*.3);
          if(aurora>.01){vec2 an=normalize(v.xz);for(int i=0;i<3;i++){float f=float(i);float w=n2(an*2.6+vec2(f*7.+time*.03,time*.04+f))*.26+.17+f*.07;float ray=.45+.55*n2(an*30.+vec2(f*20.,time*.25));
            float b=smoothstep(w-.015,w+.02,y)*exp(-(y-w)*8.5);c+=aurora*b*ray*mix(vec3(.1,.85,.5),vec3(.5,.25,.85),smoothstep(0.,.25,y-w))*.55;}}
          gl_FragColor=vec4(c,1.);}` });
    const o = new T.Mesh(new T.SphereGeometry(140, 40, 24), m); o.renderOrder = -1; this.scene.add(o); this.dome = o;
  }
  lights() {
    this.hemi = new T.HemisphereLight(); const d = this.dir = new T.DirectionalLight(); d.position.set(-9, 13, 7); d.castShadow = true;
    d.shadow.mapSize.setScalar(this.low ? 1024 : 2048); Object.assign(d.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 }); d.shadow.bias = -.0006; d.shadow.normalBias = .04; d.shadow.radius = 5;
    this.scene.add(this.hemi, d);
    this.treeLights = [[2.9, 1.6, 2.3], [-3, 2.2, 1.6], [.4, 2, -3.2]].map(p => { const l = new T.PointLight('#ffc27a', 0, 9, 1.6); l.position.set(...p); this.scene.add(l); return l; });
    this.topLight = new T.PointLight('#ffd98a', 0, 9, 1.6); this.topLight.position.set(0, 8.1, .8); this.scene.add(this.topLight);
  }
  mood(name) {
    const m = MOODS[name] || MOODS.midnight, k = this.skyU;
    k.top.value.set(m.top); k.mid.value.set(m.mid); k.low.value.set(m.low); k.stars.value = m.stars; k.aurora.value = m.aurora; k.moon.value = m.moon;
    this.hemi.color.set(m.hemi[0]); this.hemi.groundColor.set(m.hemi[1]); this.hemi.intensity = m.hemi[2]; this.dir.color.set(m.dir[0]); this.dir.intensity = m.dir[1];
    this.scene.fog.color.set(m.fog || m.low); this.groundMat.color.set(m.snow); this.renderer.toneMappingExposure = m.exp; this.bloom.strength = m.bloom; this.bloom.threshold = name === 'morning' ? 1.8 : 1.3;
  }
  baseH(x, z) {
    const r = Math.hypot(x, z), far = clamp((r - 9) / 30, 0, 1), near = clamp((r - 4) / 6, 0, 1);
    return near * (.13 * Math.sin(x * .55 + 1) * Math.cos(z * .48) + .06 * Math.sin(x * 1.3 + z * .9)) + far * far * (5 + 3.4 * Math.sin(x * .13 + 2) + 2.6 * Math.cos(z * .16 + x * .05)) + Math.exp(-r * r / 2.2) * .24;
  }
  height(x, z) {
    let s = 0; for (const d of this.dabs) { const q = ((x - d[0]) ** 2 + (z - d[1]) ** 2) / d[2]; if (q < 6) s += d[3] * Math.exp(-q); }
    return this.baseH(x, z) + clamp(s, -.3, 1.9);
  }
  ground() {
    const N = this.N = this.low ? 160 : 220, ax = this.ax = new Float32Array(N + 1); this.dabs = [];
    for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1; ax[i] = 10 * t + 55 * t ** 5; }
    const g = this.gGeo = new T.PlaneGeometry(1, 1, N, N), p = g.attributes.position; this.base = new Float32Array(p.count); this.pile = new Float32Array(p.count);
    for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++, k++) { this.base[k] = this.baseH(ax[i], ax[j]); p.setXYZ(k, ax[i], this.base[k], ax[j]); }
    p.setUsage(T.DynamicDrawUsage); g.computeVertexNormals(); g.boundingSphere = new T.Sphere(V(), 120);
    const m = this.groundMat = new T.MeshStandardMaterial({ roughness: .92, envMapIntensity: .5 });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;float sh(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec3 sc=floor(vW*38.);float sa=sh(sc);vec3 sv=normalize(cameraPosition-vW);totalEmissiveRadiance+=diffuseColor.rgb*step(.955,sa)*pow(max(0.,sin(sa*900.+dot(sv,vec3(70.,50.,60.)))),14.)*.75*smoothstep(26.,6.,length(cameraPosition-vW));');
    };
    this.groundMesh = new T.Mesh(g, m); this.groundMesh.receiveShadow = true; this.scene.add(this.groundMesh);
  }
  /** Add gaussian snow dabs [x, z, r², height] to the terrain, touching only nearby vertices. */
  addDabs(list) {
    const { N, ax, pile, base } = this, p = this.gGeo.attributes.position, S = N + 1;
    for (const d of list) {
      this.dabs.push(d); const R = Math.sqrt(d[2] * 6); let a = 0, b = 0;
      while (a < N && ax[a] < d[0] - R) a++; while (b < N && ax[b] < d[1] - R) b++;
      for (let j = b; j <= N && ax[j] < d[1] + R; j++) for (let i = a; i <= N && ax[i] < d[0] + R; i++) {
        const k = j * S + i; pile[k] += d[3] * Math.exp(-((ax[i] - d[0]) ** 2 + (ax[j] - d[1]) ** 2) / d[2]); p.array[k * 3 + 1] = base[k] + clamp(pile[k], -.3, 1.9);
      }
    }
    this.groundDirty = true;
  }
  static dab(p, st, z) { const r = .34 * z; return [p[0], p[2], r * r, (st === 'dig' ? -.055 : .075) * Math.sqrt(z)]; }
  rebuildSnow() {
    this.dabs = []; this.pile.fill(0); const p = this.gGeo.attributes.position.array; for (let k = 0; k < this.base.length; k++) p[k * 3 + 1] = this.base[k];
    const l = []; for (const d of this.data.values()) if (d.k === 'mound') for (const q of d.pts) l.push(World.dab(q, d.st, d.z)); this.addDabs(l);
  }
  settle() { for (const [id, g] of this.objects) { const d = this.data.get(id); if (d?.k === 'deco' && d.s === 'ground') g.position.y = this.height(d.p[0], d.p[2]) + (g.userData.hang ? -g.userData.box.min.y * d.z : -.02); } }

  tree() {
    const R = rng(7), geos = [], twig = new T.CylinderGeometry(.008, .014, .62, 4).toNonIndexed(); twig.rotateX(PI / 2); twig.translate(0, 0, .29); geos.push(twig);
    for (let i = 0; i < 32; i++) {
      const g = new T.ConeGeometry(.0155, .21, 3, 1, true).toNonIndexed(); g.translate(0, .1, 0); g.rotateX(1.02 - i / 32 * .3); g.rotateZ(i * 2.39996); g.translate(0, 0, i / 32 * .56); geos.push(g);
    }
    const sprig = T.mergeGeometries(geos), mats = [], q = new T.Quaternion(), scale = V(), cols = [];
    const put = (pos, dir, s) => { q.setFromUnitVectors(V(0, 0, 1), dir.normalize()); mats.push(new T.Matrix4().compose(pos, q, scale.setScalar(s))); cols.push(.72 + R() * .5); };
    const tiers = this.low ? 20 : 22;
    for (let i = 0; i < tiers; i++) {
      const u = i / (tiers - 1), y = mix(TREE.y0 + .25, TREE.y1 - .3, u ** .94), len = treeR(y - .1) * 1.02, n = Math.round(mix(17, 5, u)), off = R() * TAU;
      for (let j = 0; j < n; j++) {
        const a = off + (j + R() * .5) / n * TAU, L = len * mix(.9, 1.06, R()), out = V(Math.sin(a), 0, Math.cos(a)), side = V(out.z, 0, -out.x), steps = Math.max(2, Math.round(L / .3));
        const at = t => out.clone().multiplyScalar(L * t).setY(y + .3 * (1 - u) * (1 - t) - .42 * t * t * L * .33 + (R() - .5) * .05);
        for (let k = steps * .3 | 0; k < steps; k++) {
          const t = k / steps, p = at(t);
          for (const s of [-1, 1]) put(p, out.clone().multiplyScalar(.85).addScaledVector(side, s * mix(.95, .6, t)).setY(-.16 + R() * .22), mix(1.15, .8, u) * mix(1.05, .85, t));
        }
        put(at(1 - .42 / Math.max(L, .5)), out.clone().setY(-.1), 1);
      }
    }
    for (let i = 0; i < 16; i++) { const a = i * 2.4; put(V(0, TREE.y1 - .5 + i * .02, 0), V(Math.sin(a) * .5, 1, Math.cos(a) * .5), .75); }
    const mat = this.treeMat = new T.MeshStandardMaterial({ color: '#1f5b35', roughness: .75, side: T.DoubleSide, envMapIntensity: .6 });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uTime: this.u.time, uWind: this.u.wind, uFrost: this.u.frost });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;varying float vUp,vTip,vRnd;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 ip=instanceMatrix[3].xyz;vRnd=fract(sin(dot(ip,vec3(12.9,78.2,37.7)))*4375.5);vTip=position.z;
          vUp=normalize(mat3(instanceMatrix)*normal).y+(mat3(instanceMatrix)*position).y*3.;
          transformed.y+=sin(uTime*1.7+ip.x*2.+ip.y*1.3+ip.z)*position.z*(.02+abs(uWind)*.09);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFrost;varying float vUp,vTip,vRnd;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb*=mix(.5,1.25,smoothstep(0.,.6,vTip));diffuseColor.rgb+=vec3(.05,.045,.0)*vRnd;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.96,1.),smoothstep(.75-uFrost*1.1,1.1-uFrost*1.1,vUp*.6+vRnd*.5)*step(.01,uFrost)*min(1.,uFrost*1.6));`);
    };
    const mesh = this.needles = new T.InstancedMesh(sprig, mat, mats.length), c = new T.Color();
    mats.forEach((m, i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.setScalar(cols[i])); }); mesh.receiveShadow = true; mesh.frustumCulled = false;
    const trunk = new T.Mesh(new T.CylinderGeometry(.06, .27, 7, 12), new T.MeshStandardMaterial({ color: '#4a3020', roughness: .95 })); trunk.position.y = 3.4; trunk.castShadow = true;
    const inner = [], prof = []; for (let i = 0; i <= 24; i++) { const y = mix(TREE.y0, TREE.y1, i / 24); inner.push(new T.Vector2(treeR(y) * .66, y)); prof.push(new T.Vector2(treeR(y), y)); }
    const core = this.core = new T.Mesh(new T.LatheGeometry([new T.Vector2(0, 1.25), ...inner], 32), new T.MeshStandardMaterial({ color: '#0b2415', roughness: 1, side: T.DoubleSide }));
    const proxy = this.proxy = new T.Mesh(new T.LatheGeometry([new T.Vector2(0, TREE.y0), ...prof, new T.Vector2(0, TREE.y1 + .05)], 56), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })); proxy.castShadow = true;
    this.scene.add(mesh, trunk, core, proxy);
  }
  treeColor(c) { this.treeMat.color.set(c); this.core.material.color.set(c).multiplyScalar(.22); }

  cottage() {
    const g = new T.Group(), solid = this.solid = [], M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .9, ...o });
    const add = (geo, mat, p, r = [0, 0, 0], s = true) => { const m = new T.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.castShadow = m.receiveShadow = true; g.add(m); if (s) solid.push(m); return m; };
    const wood = M('#7d4b30'), dark = M('#4b2c1d'), snow = M('#f2f7ff'), win = new T.MeshBasicMaterial({ color: new T.Color('#ffb85a').multiplyScalar(1.35) });
    add(new T.BoxGeometry(4.2, 2.3, 3.2), wood, [0, 1.15, 0]); for (let i = 0; i < 9; i++) add(new T.CylinderGeometry(.14, .14, 4.4, 8), i % 2 ? wood : dark, [0, .15 + i * .26, 1.6], [0, 0, PI / 2], false);
    const tri = new T.Shape(); tri.moveTo(-1.85, 0); tri.lineTo(1.85, 0); tri.lineTo(0, 1.7); add(new T.ExtrudeGeometry(tri, { depth: 4.2, bevelEnabled: false }), wood, [-2.1, 2.3, 0], [0, PI / 2, 0]);
    for (const s of [-1, 1]) { add(new T.BoxGeometry(4.9, .12, 2.7), dark, [0, 3.1, s * 1.02], [s * .745, 0, 0]); add(new T.BoxGeometry(5, .2, 2.72), snow, [0, 3.24, s * 1.06], [s * .745, 0, 0]); }
    add(new T.CylinderGeometry(.2, .2, 5, 10), snow, [0, 4.12, 0], [0, 0, PI / 2]); add(new T.BoxGeometry(.6, 1.7, .6), M('#8a5a4c'), [1.3, 4, -.5]); add(new T.BoxGeometry(.74, .16, .74), snow, [1.3, 4.9, -.5]);
    add(new T.BoxGeometry(.85, 1.65, .1), M('#8e1f27'), [0, .85, 1.76]); add(new T.TorusGeometry(.22, .07, 8, 22), M('#1f6b3a'), [0, 1.2, 1.85]); add(new T.SphereGeometry(.05), M('#e0a83c'), [.3, .8, 1.84]);
    for (const x of [-1.35, 1.35]) { add(new T.BoxGeometry(.86, .86, .06), win, [x, 1.35, 1.75]); for (const r of [0, PI / 2]) add(new T.BoxGeometry(.06, .9, .08), dark, [x, 1.35, 1.77], [0, 0, r], false); for (const s of [-1, 1]) add(new T.BoxGeometry(.09, 1, .1), snow, [x + s * .46, 1.35, 1.77], [0, 0, 0], false); add(new T.BoxGeometry(1.1, .12, .24), snow, [x, .87, 1.82]); }
    const l = new T.PointLight('#ffac54', 7, 9, 1.7); l.position.set(0, 1.5, 3); g.add(l);
    g.position.set(-7.6, this.baseH(-7.6, -6.2) - .12, -6.2); g.rotation.y = .72; this.scene.add(g); g.updateMatrixWorld(true); this.chimney = g.localToWorld(V(1.3, 5.1, -.5)); this.house = g;
  }
  forest() {
    const R = rng(21), n = 150, cg = (r, h, y, c) => { const g = new T.ConeGeometry(r, h, 9).toNonIndexed(); g.translate(0, y, 0); const a = new Float32Array(g.attributes.position.count * 3), k = new T.Color(c); for (let i = 0; i < a.length; i += 3) k.toArray(a, i); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
    const geo = T.mergeGeometries([[1, 1.6, 1.2], [.8, 1.4, 2], [.55, 1.2, 2.8]].flatMap(([r, h, y]) => [cg(r, h, y, '#1c4636'), cg(r * .5, h * .5, y + h * .262, '#dfeaf8')]));
    const m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), n), o = new T.Object3D();
    for (let i = 0; i < n; i++) { let x, z; do { const a = R() * TAU, r = 19 + R() ** .8 * 27; x = Math.sin(a) * r; z = Math.cos(a) * r; } while (Math.hypot(x + 7.6, z + 6.2) < 5.5); o.position.set(x, this.baseH(x, z) - .3, z); o.scale.setScalar(.8 + R() * 1.2); o.scale.y *= .9 + R() * .5; o.rotation.y = R() * 6; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    this.scene.add(m);
  }
  snowfall() {
    const n = this.low ? 4000 : 9000, a = new Float32Array(n * 3), r = new Float32Array(n), R = rng(3); for (let i = 0; i < n; i++) { a[i * 3] = R(); a[i * 3 + 1] = R(); a[i * 3 + 2] = R(); r[i] = i / n; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('r', new T.BufferAttribute(r, 1));
    this.drift = { value: 0 };
    const p = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: this.u.time, drift: this.drift, amount: this.u.amount, px: this.u.px },
      vertexShader: `attribute float r;uniform float time,drift,amount,px;varying float a;void main(){vec3 p=position;float k=fract(r*917.);
        p.y=fract(p.y-time*(.035+k*.04));p.x=fract(p.x+drift*(.6+k)*.05+sin(time*.5+r*400.)*.008);p.z=fract(p.z+cos(time*.4+r*300.)*.008);
        p=(p-vec3(.5,0.,.5))*vec3(34.,15.,34.);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;a=step(r,amount)*step(.01,amount)*smoothstep(0.,1.2,p.y)*smoothstep(15.,12.,p.y)*smoothstep(1.,3.,-m.z);gl_PointSize=px*(.03+k*.045)/-m.z;}`,
      fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);float s=smoothstep(.5,.1,d)*a*.85;if(s<.01)discard;gl_FragColor=vec4(vec3(.95,.97,1.),s);}' }));
    p.frustumCulled = false; this.scene.add(p);
  }
  particles() {
    const n = this.PN = 2600, g = this.pg = new T.BufferGeometry(); this.pp = new Float32Array(n * 3).fill(-99); this.pc = new Float32Array(n * 4); this.ps = new Float32Array(n); this.pv = new Float32Array(n * 3); this.pl = new Float32Array(n); this.pm = new Float32Array(n).fill(1); this.pgr = new Float32Array(n); this.pi = 0;
    for (const [k, a, s] of [['position', this.pp, 3], ['c', this.pc, 4], ['s', this.ps, 1]]) g.setAttribute(k, new T.BufferAttribute(a, s).setUsage(T.DynamicDrawUsage));
    const p = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: this.u.px },
      vertexShader: 'attribute vec4 c;attribute float s;uniform float px;varying vec4 v;void main(){v=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=c.a<.01?0.:px*s/-m.z;}',
      fragmentShader: 'varying vec4 v;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.12,d)*v.a;if(a<.01)discard;gl_FragColor=vec4(v.rgb,a);}' })); p.frustumCulled = false; this.scene.add(p);
  }
  spark(p, v, color, size, life, grav = 1, boost = 1) {
    const i = this.pi = (this.pi + 1) % this.PN, c = this._c ??= new T.Color(); c.set(color).multiplyScalar(boost);
    this.pp.set([p.x, p.y, p.z], i * 3); this.pv.set([v.x, v.y, v.z], i * 3); this.pc.set([c.r, c.g, c.b, 1], i * 4); this.ps[i] = size; this.pl[i] = this.pm[i] = life; this.pgr[i] = grav;
  }
  burst(p, color = '#f4f8ff', n = 26, sp = 1.7, boost = 1) { for (let i = 0; i < n; i++) this.spark(p, V(Math.random() - .5, Math.random() * .8 - .15, Math.random() - .5).multiplyScalar(sp * 2 * Math.random()), color, .05 + Math.random() * .07, .5 + Math.random() * .6, 3.4, boost); }
  firework(x, z, y, color) {
    const from = V(x, 0, z), to = V(x, y, z);
    this.task(.9, t => { this.spark(from.clone().lerp(to, 1 - (1 - t) ** 2), V(), '#ffd9a0', .1, .4, .3, 1.5); }, () => {
      this.onBoom?.(); for (let i = 0; i < 130; i++) { const a = i * 2.39996, h = 1 - 2 * (i + .5) / 130, q = Math.sqrt(1 - h * h), s = 3 + Math.random() * .7; this.spark(to, V(Math.cos(a) * q * s, h * s, Math.sin(a) * q * s), i % 5 ? color : '#fff3cf', .15, 1.3 + Math.random() * .7, .9, 2.2); }
    });
  }
  fireworks() { const c = ['#ff4b5c', '#ffd15a', '#58e09a', '#6fc3ff', '#ff8fd0']; for (let i = 0; i < 9; i++) this.later(i * .42 + Math.random() * .2, () => this.firework((Math.random() - .5) * 17, -7 - Math.random() * 5, 8 + Math.random() * 4, c[i % 5])); }
  task(len, step, done) { this.tasks.push({ t: 0, len, step, done }); }
  later(s, f) { this.task(s, () => {}, f); }

  train() {
    const g = this.trainG = new T.Group(), M = (c, m = .2) => new T.MeshStandardMaterial({ color: c, roughness: .4, metalness: m }), r = 3.7; this.trainR = r;
    for (const q of [r - .12, r + .12]) { const t = new T.Mesh(new T.TorusGeometry(q, .018, 6, 120), M('#c9a050', .7)); t.rotation.x = PI / 2; t.position.y = .1; g.add(t); }
    const ties = new T.InstancedMesh(new T.BoxGeometry(.42, .03, .08), M('#5a3a26'), 64), o = new T.Object3D(); for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; o.position.set(Math.sin(a) * r, .075, Math.cos(a) * r); o.rotation.y = a + PI; o.updateMatrix(); ties.setMatrixAt(i, o.matrix); } g.add(ties);
    this.cars = ['#b81f2d', '#1d6b48', '#d9a441', '#2c5b9c'].map((c, i) => {
      const k = new T.Group(), add = (geo, m, p, rot = [0, 0, 0]) => { const x = new T.Mesh(geo, m); x.position.set(...p); x.rotation.set(...rot); x.castShadow = true; k.add(x); };
      for (const x of [-.13, .13]) for (const z of [-.17, .17]) add(new T.CylinderGeometry(.075, .075, .05, 14), M('#26211f'), [x, .08, z], [0, 0, PI / 2]);
      if (!i) { add(new T.CylinderGeometry(.13, .13, .42, 18), M(c), [0, .27, .1], [PI / 2, 0, 0]); add(new T.BoxGeometry(.3, .36, .22), M('#1d6b48'), [0, .32, -.18]); add(new T.BoxGeometry(.36, .04, .3), M('#d9a441', .6), [0, .52, -.18]); add(new T.CylinderGeometry(.06, .04, .18, 12), M('#d9a441', .6), [0, .46, .22]); add(new T.SphereGeometry(.045), new T.MeshBasicMaterial({ color: new T.Color('#ffd98a').multiplyScalar(1.6) }), [0, .28, .33]); }
      else { add(new T.BoxGeometry(.3, .2, .48), M(c), [0, .23, 0]); for (let j = 0; j < 3; j++) add(new T.BoxGeometry(.15, .15, .13), M(['#f3e6c8', '#b81f2d', '#2c5b9c', '#1d6b48'][(i + j) % 4]), [(j % 2 - .5) * .08, .38, (j - 1) * .15], [0, j, 0]); }
      g.add(k); return k;
    });
    g.visible = false; this.scene.add(g);
  }
  sleigh() {
    if (this.flying) return; this.flying = true; const g = new T.Group();
    const add = (t, z, c, s = 1.1) => { const d = makeDeco({ t, c, f: 'matte' }); d.position.set(0, 0, z); d.scale.setScalar(s); g.add(d); return d; };
    const herd = [0, 1, 2, 3].flatMap(i => [-.42, .42].map(x => { const d = add('deer', 1.9 + i * 1.35, '#a5713f'); d.position.x = x; return d; })); add('sled', 0, '#c8102e', 1.7); const santa = add('gnome', -.1, '#c8102e', 1.15); santa.position.y = .4; add('gift', -.75, '#1c6e52', .95).position.y = .4;
    const side = this.camera.position.clone().setY(0).normalize(), right = V(side.z, 0, -side.x), A = right.clone().multiplyScalar(-21).addScaledVector(side, -9).setY(5.2), B = right.clone().multiplyScalar(21).addScaledVector(side, -8).setY(6.6);
    this.scene.add(g); g.lookAt(B.clone().sub(A)); this.onSleigh?.();
    this.task(9, t => {
      g.position.lerpVectors(A, B, t); g.position.y += Math.sin(t * PI) * 1 + Math.sin(t * 24) * .12; g.lookAt(g.position.clone().add(B).sub(A).add(V(0, Math.cos(t * PI) * 3, 0)));
      herd.forEach((d, i) => { d.position.y = Math.sin(t * 60 + i * 1.7) * .13; d.rotation.x = Math.sin(t * 60 + i) * .07; });
      for (let i = 0; i < 3; i++) this.spark(g.position.clone().add(V(Math.random() - .5, Math.random() * .4, Math.random() - .5)), V((Math.random() - .5) * .5, -.2, (Math.random() - .5) * .5), i ? '#ffd76a' : '#fff', .1, 1.2 + Math.random(), .25, 2);
    }, () => { this.scene.remove(g); this.flying = false; });
  }

  // ---------- shared items
  place(g, d) {
    const S = g.userData, [x, y, z] = d.p; g.scale.setScalar(d.z);
    g.position.set(x, d.s === 'ground' ? this.height(x, z) + (S.hang ? -S.box.min.y * d.z : -.02) : y, z);
    if (d.s !== 'ground' && !S.hang) g.position.y -= S.box.max.y * d.z * .4;
    g.rotation.y = d.yaw + (d.s === 'ground' ? d.r : 0); S.swing.rotation.set(0, 0, 0); S.roll = d.s === 'ground' ? 0 : d.r; S.swing.rotation.z = S.roll;
  }
  apply(id, d) {
    const old = this.objects.get(id), was = this.data.get(id);
    if (d) this.data.set(id, d); else this.data.delete(id);
    if (d?.k === 'mound' || was?.k === 'mound') { this.rebuildSnow(); this.settle(); return; }
    if (old && d?.k === 'deco' && was.k === 'deco' && ['t', 'c', 'f', 'txt', 'img', 'sm'].every(k => d[k] === was[k])) return this.place(old, d);
    if (old) { this.scene.remove(old); this.free(old); this.objects.delete(id); }
    if (!d) return; let g;
    if (d.k === 'deco') { g = makeDeco(d); this.place(g, d); } else if (d.k === 'frost') g = this.puffs(d.pts, d.z); else g = this.string(d);
    g.userData.id = id; g.userData.k = d.k; this.objects.set(id, g); this.scene.add(g);
  }
  free(g) { if (g.userData.k === 'deco') freeDeco(g); else g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); o.dispose?.(); } }); }
  puffs(pts, z = 1) {
    const g = new T.Group(), R = rng(pts.length * 77 + (pts[0][0] * 1000 | 0)), n = pts.length * 5, m = new T.InstancedMesh(new T.IcosahedronGeometry(.1, 2), new T.MeshStandardMaterial({ color: '#f5f9ff', roughness: .95, emissive: '#8fa8d8', emissiveIntensity: .12 }), n), o = new T.Object3D();
    for (let i = 0; i < n; i++) { const p = pts[i / 5 | 0], s = z * (.5 + R() * .9); o.position.set(p[0] + (R() - .5) * .3 * z, p[1] + (R() - .5) * .2 * z, p[2] + (R() - .5) * .3 * z); o.scale.set(s * 1.3, s * .6, s * 1.2); o.rotation.set(R() * .5, R() * 6, R() * .5); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.castShadow = false; g.add(m); return g;
  }
  string(d) {
    const g = new T.Group(), pts = d.pts.map(p => V(...p)); if (pts.length === 1) pts.push(pts[0].clone().add(V(.05, 0, 0)));
    const curve = new T.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = Math.min(1600, pts.length * 8); const len = curve.getLength(), seg = clamp(len * 9 | 0, 6, 900);
    const wire = (r, mat, flat) => { const m = new T.Mesh(new T.TubeGeometry(curve, seg, r, flat ? 4 : 6), mat); g.add(m); return m; };
    const beads = (geo, step, mat, fn) => {
      const n = clamp(Math.floor(len / step), 1, 700), m = new T.InstancedMesh(geo, mat, n), o = new T.Object3D(), c = new T.Color(), ix = new Float32Array(n);
      for (let i = 0; i < n; i++) { const p = curve.getPointAt(n > 1 ? i / (n - 1) : 0); o.position.copy(p); o.rotation.set(0, 0, 0); o.scale.setScalar(1); fn(o, i, p); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(d.pal[i % d.pal.length])); ix[i] = i; }
      geo.setAttribute('ix', new T.InstancedBufferAttribute(ix, 1)); g.add(m); return m;
    };
    if (d.k === 'light') {
      wire(.009, new T.MeshStandardMaterial({ color: '#123021', roughness: .8 }));
      const S = { fairy: [new T.SphereGeometry(.03, 8, 6), .12], round: [new T.SphereGeometry(.062, 14, 10), .25], bulb: [new T.SphereGeometry(.058, 12, 10).scale(1, 1.7, 1).translate(0, -.07, 0), .24], star: [new T.OctahedronGeometry(.085, 0).scale(1, 1.25, .6), .3], icicle: [new T.ConeGeometry(.026, .34, 8).rotateX(PI).translate(0, -.17, 0), .16] }[d.st] || [new T.SphereGeometry(.055, 12, 10), .24];
      const mode = { value: Math.max(0, ['steady', 'twinkle', 'chase', 'fade'].indexOf(d.m)) }, mat = new T.MeshBasicMaterial();
      mat.onBeforeCompile = s => {
        Object.assign(s.uniforms, { uTime: this.u.time, uMode: mode, uSweep: this.u.sweep, uB: this.u.bright });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ix;uniform float uTime,uMode,uSweep,uB;varying float vB;').replace('#include <begin_vertex>', `#include <begin_vertex>
          float b=1.;if(uMode>2.5)b=.12+.88*(.5+.5*sin(uTime*1.6-ix*.12));else if(uMode>1.5)b=mod(ix-floor(uTime*5.),3.)<.5?1.25:.16;else if(uMode>.5)b=.42+.85*pow(.5+.5*sin(uTime*(1.4+fract(ix*.618)*2.6)+ix*2.4),2.);
          float w=instanceMatrix[3].y;vB=mix(.09,b*uB*2.3,smoothstep(w-.15,w+.15,uSweep));`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vB;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=pow(diffuseColor.rgb,vec3(1.45))*vB;');
      };
      beads(S[0], S[1] * Math.sqrt(d.z), mat, (o, i, p) => { const r = Math.hypot(p.x, p.z) || 1; o.position.x += p.x / r * .045; o.position.z += p.z / r * .045; o.rotation.y = Math.atan2(p.x, p.z); o.scale.setScalar(d.z); });
    } else if (d.st === 'tinsel') {
      const a = [], N = Math.min(70, 26 * len / Math.max(1, len) + 14), R = rng(5); for (let i = 0; i < N; i++) { const q = V(R() - .5, R() - .5, R() - .5).normalize(), s = V(-q.y, q.x, .2).multiplyScalar(.008), e = q.multiplyScalar(.13); a.push(-s.x, -s.y, -s.z, s.x, s.y, s.z, e.x, e.y, e.z); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(a, 3)); geo.computeVertexNormals();
      beads(geo, .055, new T.MeshStandardMaterial({ metalness: .75, roughness: .22, side: T.DoubleSide, envMapIntensity: 2.6 }), (o, i) => { o.rotation.set(i * 1.3, i * 2.1, i * .7); o.scale.setScalar(d.z); });
    } else if (d.st === 'ribbon') { const m = wire(.075 * d.z, new T.MeshPhysicalMaterial({ color: d.pal[0], roughness: .35, sheen: 1, sheenColor: '#ffffff', side: T.DoubleSide }), true); m.castShadow = true; }
    else if (d.st === 'popcorn') { wire(.008, new T.MeshStandardMaterial({ color: '#efe3c4' })); beads(new T.IcosahedronGeometry(.062, 0), .13, new T.MeshStandardMaterial({ roughness: .9, flatShading: true }), (o, i) => { o.rotation.set(i, i * 2, i * 3); o.scale.setScalar(d.z * (.8 + (i * 7 % 5) * .09)); }); }
    else { wire(.008, new T.MeshStandardMaterial({ color: '#8a6a35' })); beads(new T.SphereGeometry(.055, 14, 10), .118 * d.z, new T.MeshPhysicalMaterial({ metalness: .5, roughness: .16, clearcoat: 1, envMapIntensity: 1.6 }), o => o.scale.setScalar(d.z)); }
    return g;
  }
  topper(t, c, z) {
    if (this.top) { this.scene.remove(this.top); freeDeco(this.top); this.top = null; } this.topLight.color.set(c); this.hasTop = t !== 'none'; if (!this.hasTop) return;
    const g = this.top = makeDeco({ t: t || 'topStar', c, f: 'topglow' }); g.position.y = TREE.y1 - .14; g.scale.setScalar(z); g.userData.topper = true; this.scene.add(g);
  }

  // ---------- pointing
  ray(x, y) { const r = this.rc ??= new T.Raycaster(); r.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.camera); return r; }
  surface(x, y, only) {
    const h = this.ray(x, y).intersectObjects(only === 'tree' ? [this.proxy] : only === 'ground' ? [this.groundMesh] : [this.proxy, this.groundMesh, ...(this.house.visible ? this.solid : [])])[0]; if (!h) return null;
    if (h.object === this.groundMesh && Math.hypot(h.point.x, h.point.z) > 26) return null;
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(this.rc.ray.direction) > 0) n.negate();
    let s = h.object === this.proxy ? 'tree' : h.object === this.groundMesh ? 'ground' : 'wall'; const p = h.point.clone();
    if (s === 'tree') { const r = Math.hypot(p.x, p.z) || 1; n.set(p.x / r, .3, p.z / r).normalize(); }
    p.addScaledVector(n, s === 'tree' ? .16 : s === 'wall' ? .06 : 0);
    const yaw = s === 'ground' || n.y > .9 ? Math.atan2(this.camera.position.x - p.x, this.camera.position.z - p.z) : Math.atan2(n.x, n.z);
    return { p: p.toArray().map(v => Math.round(v * 1000) / 1000), yaw: Math.round(yaw * 100) / 100, s, n, d: h.distance };
  }
  pickItem(x, y) {
    const rc = this.ray(x, y), list = [...this.objects.values()]; if (this.top) list.push(this.top);
    const h = rc.intersectObjects(list, true)[0]; if (!h) return null; const solid = rc.intersectObjects([this.core, this.groundMesh, ...(this.house.visible ? this.solid : [])])[0]; if (solid && solid.distance < h.distance - .25) return null;
    let o = h.object; while (o && !o.userData.id && !o.userData.topper) o = o.parent; return o ? { id: o.userData.id, topper: o.userData.topper, point: h.point } : null;
  }
  screen(p) { const v = p.clone().project(this.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, front: v.z < 1 }; }
  kick(g, dx, dz, k = 1) { g.userData.vz += dx * k; g.userData.vx += dz * k; }
  setGhost(d) {
    if (!d) { if (this.ghost) this.ghost.visible = false; return; }
    const key = [d.t, d.c, d.f, d.txt, d.img?.length].join();
    if (this.ghostKey !== key) { if (this.ghost) { this.scene.remove(this.ghost); freeDeco(this.ghost); } this.ghost = makeDeco(d); this.ghostKey = key; this.scene.add(this.ghost); }
    this.ghost.visible = true; this.place(this.ghost, d);
  }
  outline(id) {
    const g = this.objects.get(id); this.selId = id; if (!this.halo) { this.halo = new T.Mesh(new T.RingGeometry(.94, 1, 64), new T.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: .9, depthTest: false, side: T.DoubleSide })); this.halo.renderOrder = 9; this.scene.add(this.halo); } this.halo.visible = !!g && g.userData.k === 'deco';
  }

  // ---------- snowballs
  throwAt(x, y) { const r = this.ray(x, y).ray, right = V(1, 0, 0).applyQuaternion(this.camera.quaternion), o = this.camera.position.clone().addScaledVector(right, .35).addScaledVector(r.direction, .6).add(V(0, -.3, 0)); const near = this.rc.intersectObjects([...this.friends.values()].filter(f => !f.me && f.g.visible).map(f => f.g), true)[0]?.point, h = this.surface(x, y), target = near && (!h || near.distanceTo(o) < V(...h.p).distanceTo(o) + .3) ? near.clone() : h ? V(...h.p) : r.at(16, V()), T1 = clamp(o.distanceTo(target) / 17, .15, 1.4), v = target.sub(o).divideScalar(T1); v.y += 4.9 * T1; return { o: o.toArray(), v: v.toArray() }; }
  ball(o, v, by, mine) { const m = new T.Mesh(this.bg ??= new T.IcosahedronGeometry(.13, 2), this.bm ??= new T.MeshStandardMaterial({ color: '#f7faff', roughness: .95, emissive: '#8fa8d8', emissiveIntensity: .25 })); m.position.set(...o); m.castShadow = true; this.scene.add(m); this.balls.push({ m, v: V(...v), t: 0, by, mine }); }
  stepBalls(dt) {
    const w = V(); this.balls = this.balls.filter(b => {
      for (let i = 0; i < 4; i++) {
        const p = b.m.position; p.addScaledVector(b.v, dt / 4); b.v.y -= 9.8 * dt / 4; b.t += dt / 4; let hit = null;
        for (const [id, f] of this.friends) if (f.g.visible && !(f.me && b.mine) && p.distanceTo(w.copy(f.g.position).add(V(0, .8, 0))) < .75) hit = { friend: id };
        if (!hit) for (const [id, g] of this.objects) if (g.userData.k === 'deco') { const S = g.userData, R = (S.box.max.y - S.box.min.y) / 2 * g.scale.x; w.copy(g.position); w.y += (S.box.max.y + S.box.min.y) / 2 * g.scale.x; if (p.distanceTo(w) < R + .12) { hit = { item: id }; break; } }
        if (!hit && Math.hypot(p.x, p.z) < treeR(p.y)) hit = { tree: 1 }; if (!hit && p.y < this.height(p.x, p.z) + .05) hit = { ground: 1 };
        if (!hit) { const l = this.house.worldToLocal(w.copy(p)); if (Math.abs(l.x) < 2.3 && Math.abs(l.z) < 1.85 && l.y < 2.4 + 1.8 * (1 - Math.abs(l.z) / 1.9)) hit = { wall: 1 }; }
        if (hit || b.t > 5) {
          this.scene.remove(b.m); if (hit) {
            this.burst(p, '#f4f8ff', 34, 1.9); for (const g of this.objects.values()) if (g.userData.hang && g.position.distanceTo(p) < 1.3) this.kick(g, b.v.x > 0 ? 5 : -5, 4, 1.3 - g.position.distanceTo(p));
            if (!hit.friend) { const s = this.puffs([p.toArray()], hit.ground ? 1.2 : .9); this.scene.add(s); this.splats.push({ s, t: 24 }); if (this.splats.length > 30) this.splats[0].t = 0; } this.onHit?.(hit, b);
          } return false;
        }
      } return true;
    });
  }

  // ---------- friends
  friend(p) {
    let f = this.friends.get(p.id);
    if (!f || f.key !== p.name + p.color) { if (f) this.unfriend(p.id); const g = makeDeco({ t: 'gnome', c: p.color, f: 'matte' }), tag = nameTag(p.name, p.color), cur = new T.Group(), dot = new T.Mesh(new T.SphereGeometry(.07, 14, 10), new T.MeshBasicMaterial({ color: p.color, depthTest: false, transparent: true })), t2 = nameTag(p.name, p.color); tag.position.y = 1.65; dot.renderOrder = 10; t2.position.y = .3; t2.scale.multiplyScalar(.7); cur.add(dot, t2); cur.visible = false; g.add(tag); g.scale.setScalar(1.15); this.scene.add(g, cur); f = { g, cur, tag, sid: p.sid || p.id, me: p.id === 'me', key: p.name + p.color, az: p.az ?? .5, to: p.az ?? .5, curT: 0, aim: V() }; this.friends.set(p.id, f); }
    if (Number.isFinite(p.az)) f.to = p.az;
  }
  /** Everyone's gnome, in the same order on every screen, so friends stand side by side. */
  crew() { return [...this.friends.values()].sort((a, b) => a.sid < b.sid ? -1 : 1); }
  stand(f, n, az, hop = 0) {
    // Wide screens have room beside the tree; tall ones need everyone closer to the middle.
    const [a, b] = (this.camera.aspect > 1 ? [[3.35, 1.7], [4.35, 1.6], [-3.35, 1.7], [-4.35, 1.6], [5.35, 1.4], [-5.35, 1.4]] : [[1.5, 4.2], [2.4, 3.9], [-1.5, 4.2], [-2.4, 3.9], [.5, 4.5], [-.5, 4.5]])[n % 6], out = b + (n / 6 | 0);
    const x = Math.cos(az) * a + Math.sin(az) * out, z = Math.cos(az) * out - Math.sin(az) * a; // a: to the viewer's right, out: towards them
    f.g.position.set(x, this.height(x, z) + hop, z); f.g.rotation.y = az; f.tag.position.y = 1.65 + n % 2 * .3;
  }
  /** Draw one still at an exact size. "together" steps back and gathers every gnome beside the tree. */
  photo(w, h, together) {
    const c = this.camera, pos = c.position.clone(), quat = c.quaternion.clone(), az = this.azimuth, house = this.house.visible, crew = this.crew(), was = crew.map(f => [f.g.visible, f.cur.visible]);
    c.clearViewOffset(); c.aspect = w / h; c.fov = 42;
    if (together) { c.position.set(Math.sin(az) * 13.4, 3.7, Math.cos(az) * 13.4); c.lookAt(0, 3.75, 0); this.house.visible = Math.cos(az - Math.atan2(this.house.position.x, this.house.position.z)) <= .8; crew.forEach((f, n) => { this.stand(f, n, az); f.g.visible = true; }); }
    crew.forEach(f => { f.cur.visible = false; }); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.dome.position.copy(c.position);
    this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(1); this.composer.setSize(w, h); this.u.px.value = h; this.renderer.shadowMap.needsUpdate = true; this.composer.render(0);
    return () => { c.position.copy(pos); c.quaternion.copy(quat); this.house.visible = house; crew.forEach((f, n) => { [f.g.visible, f.cur.visible] = was[n]; }); this.resize(); this.frame(0); };
  }
  unfriend(id) { const f = this.friends.get(id); if (f) { this.scene.remove(f.g, f.cur); this.friends.delete(id); } }
  pointer(id, p) { const f = this.friends.get(id); if (f) { f.aim.set(...p); if (!f.cur.visible) f.cur.position.copy(f.aim); f.curT = 3; } }
  switchOn(on, instant) { this.lit = on; if (instant) { this.u.sweep.value = on ? 9 : -1; this.glow = -1; } else if (on) this.u.sweep.value = 0; }

  frame(dt) {
    const u = this.u, t = u.time.value += dt; this.drift.value += dt * u.wind.value * 9;
    u.sweep.value = clamp(u.sweep.value + (this.lit ? dt * 3.6 : -dt * 14), -1, 9);
    const glow = this.lit ? clamp((u.sweep.value - 7) / 1.4, 0, 1) * clamp(u.bright.value, .15, 1.5) : 0; if (glow !== this.glow) { this.glow = glow; setGlow(glow); }
    const base = clamp(u.sweep.value / 7, 0, 1) * u.bright.value * (this.hasStrings ? 1 : .25); for (const l of this.treeLights) l.intensity = 4.5 * base; this.topLight.intensity = this.hasTop ? 9 * glow : 0;
    if (this.groundDirty) { this.groundDirty = false; this.gGeo.attributes.position.needsUpdate = true; this.gGeo.computeVertexNormals(); }
    for (const g of this.objects.values()) {
      const S = g.userData; if (!S.hang || (this.data.get(S.id)?.s === 'ground')) continue; const w = u.wind.value * .9;
      S.vx += (-26 * S.sx - 2.1 * S.vx + Math.sin(t * 1.4 + g.position.x * 3) * w) * dt; S.vz += (-26 * S.sz - 2.1 * S.vz + Math.sin(t * 1.1 + g.position.y * 2) * w) * dt;
      S.sx = clamp(S.sx + S.vx * dt, -.9, .9); S.sz = clamp(S.sz + S.vz * dt, -1.1, 1.1); S.swing.rotation.set(-Math.abs(S.sx), 0, S.roll + S.sz);
    }
    if (this.top) this.top.rotation.y = Math.sin(t * .5) * .35;
    this.stepBalls(dt);
    this.splats = this.splats.filter(q => { q.t -= dt; if (q.t < 2) q.s.children[0].material.opacity = Math.max(0, q.t / 2), q.s.children[0].material.transparent = true; if (q.t > 0) return true; this.scene.remove(q.s); this.free(q.s); return false; });
    const due = this.tasks; this.tasks = []; // callbacks may queue new tasks
    const left = due.filter(k => { k.t += dt; k.step(Math.min(1, k.t / k.len)); if (k.t < k.len) return true; k.done?.(); return false; }); this.tasks.push(...left);
    for (const [n, f] of this.crew().entries()) {
      const d = Math.atan2(Math.sin(f.to - f.az), Math.cos(f.to - f.az)); f.az += d * Math.min(1, dt * 3); this.stand(f, n, f.az, Math.abs(Math.sin(t * 9)) * Math.min(.22, Math.abs(d) * .9)); f.g.rotation.y += clamp(d * 3, -1.3, 1.3);
      if (f.me) f.g.visible = this.camera.position.distanceTo(f.g.position) > 4; // don't block your own close-ups
      f.curT -= dt; f.cur.visible = f.curT > 0; f.cur.position.lerp(f.aim, Math.min(1, dt * 12));
    }
    if (this.trainG.visible) { this.cars.forEach((c, i) => { const a = t * .33 - i * .17; c.position.set(Math.sin(a) * this.trainR, .1, Math.cos(a) * this.trainR); c.rotation.y = a + PI / 2; }); if (Math.random() < dt * 9) this.spark(this.cars[0].position.clone().add(V(0, .62, 0)), V(0, .5, 0), '#e8eef7', .16, 1.1, -.2); }
    if (Math.random() < dt * 9) this.spark(this.chimney, V(u.wind.value * .9 + .08 + (Math.random() - .5) * .25, .5 + Math.random() * .3, (Math.random() - .5) * .25), '#9dabc6', .2 + Math.random() * .22, 3.8, -.06);
    for (let i = 0; i < this.PN; i++) if (this.pl[i] > 0) { this.pl[i] -= dt; const k = i * 3; this.pv[k + 1] -= this.pgr[i] * dt; const q = 1 - dt * .9; for (let j = 0; j < 3; j++) { this.pv[k + j] *= q; this.pp[k + j] += this.pv[k + j] * dt; } this.pc[i * 4 + 3] = clamp(this.pl[i] / this.pm[i], 0, 1) * .8; }
    for (const a of Object.values(this.pg.attributes)) a.needsUpdate = true;
    if (this.halo?.visible) { const g = this.objects.get(this.selId); if (!g) this.halo.visible = false; else { const b = g.userData.box, s = g.scale.x; this.halo.position.copy(g.position); this.halo.position.y += (b.max.y + b.min.y) / 2 * s; this.halo.quaternion.copy(this.camera.quaternion); this.halo.scale.setScalar((Math.max(b.max.y - b.min.y, b.max.x - b.min.x) / 2 * s + .07) * (1 + Math.sin(t * 4) * .025)); } }
    const c = this.controls; c.target.x = clamp(c.target.x, -7, 7); c.target.y = clamp(c.target.y, .5, 8); c.target.z = clamp(c.target.z, -7, 7); c.update(); const cp = this.camera.position, gh = this.height(cp.x, cp.z) + .35; if (cp.y < gh) cp.y = gh; this.dome.position.copy(cp);
    // Step the cottage aside when it would stand between you and the tree.
    const hp = this.house.position, away = Math.atan2(cp.x, cp.z) - Math.atan2(hp.x, hp.z); this.house.visible = !(Math.cos(away) > .8 && Math.hypot(cp.x, cp.z) > 5.5);
    this.tick = (this.tick || 0) + 1; this.renderer.shadowMap.needsUpdate = this.tick % 4 === 0; // shadows can lag a few frames
    this.composer.render(dt); this.adapt(dt);
  }
  /** Lower resolution on slow devices rather than dropping frames. */
  adapt(dt) { if (document.hidden) return; this.ft = mix(this.ft ?? .016, dt, .04); this.fc = (this.fc || 0) + 1; if (this.fc > 90 && this.ft > .026 && this.ratio > .8) { this.ratio = Math.max(.8, this.ratio * .82); this.fc = 0; this.resize(); } }
  get azimuth() { return Math.atan2(this.camera.position.x, this.camera.position.z); }
}
