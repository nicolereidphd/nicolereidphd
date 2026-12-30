/* The 3D world: clean room, satellite, rocket, launch, orbit and engine stand.
   Angles are in degrees around the hardware. 0 faces the default camera. */
const World = (() => {
'use strict';
const T = THREE, R = Math.PI / 180;
const canvas = document.getElementById('c');
let gl;
try { gl = new T.WebGLRenderer({canvas, antialias: true}); } catch (e) { return null; }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .02, 400);

/* ---------- small helpers ---------- */
const at = (a, r, y) => new T.Vector3(Math.sin(a * R) * r, y, Math.cos(a * R) * r);
const group = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const mesh = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const box = (p, w, h, d, m, x, y, z) => mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (p, r1, r2, h, m, x, y, z, seg = 40, open = false) => mesh(p, new T.CylinderGeometry(r1, r2, h, seg, 1, open), m, x, y, z);
const tube = (p, pts, r, m) => mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), 48, r, 10), m);
const ringGeo = (ri, ro, h) => { const s = new T.Shape(); s.absarc(0, 0, ro, 0, Math.PI * 2); const o = new T.Path(); o.absarc(0, 0, ri, 0, Math.PI * 2); s.holes.push(o);
  const g = new T.ExtrudeGeometry(s, {depth: h, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 72}); g.rotateX(-Math.PI / 2); return g; };
const paint = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
const colour = t => { t.colorSpace = T.SRGBColorSpace; return t; };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const std = (color, metalness = 0, roughness = .6, more = {}) => new T.MeshStandardMaterial({color, metalness, roughness, ...more});

/* ---------- textures and materials ---------- */
const crinkle = paint(512, 512, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) { const x = rnd() * w, y = rnd() * h, s = 14 + rnd() * 50, v = rnd() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.34)`; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 3; k++) g.lineTo(x + (rnd() - .5) * s * 2, y + (rnd() - .5) * s * 2); g.fill(); } });
crinkle.wrapS = crinkle.wrapT = T.RepeatWrapping;
const cells = colour(paint(512, 512, (g, w, h) => { g.fillStyle = '#c9d3da'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const x = i * w / 6 + 4, y = j * h / 8 + 4, a = g.createLinearGradient(x, y, x + 70, y + 60); a.addColorStop(0, '#1d3f86'); a.addColorStop(1, '#0d2358'); g.fillStyle = a; g.fillRect(x, y, w / 6 - 8, h / 8 - 8); g.fillStyle = 'rgba(200,215,235,.5)'; g.fillRect(x + 24, y, 2, h / 8 - 8); g.fillRect(x + 50, y, 2, h / 8 - 8); } }));
const words = (txt, bg, fg, w = 512, h = 96, size = 52) => colour(paint(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `700 ${size}px "Fira Sans", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 3); }));
const M = {
  white: std(0xf1f3f2, 0, .45), carbon: std(0x343b40, .2, .55), alu: std(0xc3cacd, .85, .34), steel: std(0x9aa3a8, .95, .28), dark: std(0x20272c, .3, .5),
  foil: std(0xe2a52c, .95, .3, {bumpMap: crinkle, bumpScale: 3}), silver: std(0xdfe5e8, .95, .2, {bumpMap: crinkle, bumpScale: 2}),
  cell: std(0xffffff, .2, .25, {map: cells}), red: std(0xc8202b, 0, .55), gold: std(0xf0c04a, 1, .25), black: std(0x111517, .1, .6),
  blue: std(0x2b66a8, 0, .5), foam: std(0x2c3439, 0, .95), hole: std(0x030405, 0, 1), mark: std(0xffffff, 0, .5, {emissive: 0xffffff, emissiveIntensity: .35}), orange: std(0xff7a1a, 0, .5, {emissive: 0xff7a1a, emissiveIntensity: .25}),
  on: std(0x0f8f45, 0, .4, {emissive: 0x0fae50, emissiveIntensity: .45}), off: std(0x4a5257, 0, .5), brass: std(0xb98d3e, .9, .35), cloth: std(0x7fb2d8, 0, .95, {bumpMap: crinkle, bumpScale: 8}),
  tag: new T.MeshStandardMaterial({map: words('REMOVE BEFORE FLIGHT', '#c8202b', '#fff', 640, 96, 46), side: T.DoubleSide, roughness: .8})
};

/* ---------- light: a soft-box room baked into reflections ---------- */
{ const env = new T.Scene(); env.add(new T.Mesh(new T.BoxGeometry(20, 12, 20), new T.MeshBasicMaterial({color: 0x8d9a9f, side: T.BackSide})));
  const lamp = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(k, k, k), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  lamp(5, 5, 0, 5.8, 2, 9); lamp(3, 6, -9, 2, 3, 5); lamp(3, 6, 9, 2, -2, 4); lamp(4, 3, 2, 1, 9.5, 3); const floor = new T.Mesh(new T.PlaneGeometry(20, 20), new T.MeshBasicMaterial({color: 0x59636a})); floor.rotation.x = -Math.PI / 2; floor.position.y = -5.9; env.add(floor);
  scene.environment = new T.PMREMGenerator(gl).fromScene(env, .03).texture; }
const hemi = new T.HemisphereLight(0xffffff, 0xb8c2c6, .55), sun = new T.DirectionalLight(0xffffff, 2);
sun.position.set(-5, 10, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30}); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
scene.add(hemi, sun);

/* ---------- parts used more than once ---------- */
function bolt(parent, size = 1, mark = null) { const g = group(parent); cyl(g, .052 * size, .052 * size, .012 * size, M.alu, 0, .006 * size, 0, 24); const head = group(g); cyl(head, .036 * size, .036 * size, .045 * size, M.steel, 0, .034 * size, 0, 6); cyl(head, .015 * size, .015 * size, .004, M.dark, 0, .058 * size, 0, 6);
  if (mark) { box(head, .014 * size, .003, .068 * size, mark, 0, .0585 * size, 0); box(g, .014 * size, .003, .05 * size, mark, 0, .013 * size, .066 * size); box(head, .014 * size, .045 * size, .003, mark, 0, .034 * size, .0335 * size); }
  g.head = head; g.lines = mark ? [...head.children.slice(3), ...g.children.slice(2)] : []; return g; }
function cover(parent, r, h) { const g = group(parent); cyl(g, r, r, h, M.red, 0, 0, 0, 32); const t = mesh(g, new T.PlaneGeometry(.42, .063), M.tag, r + .012, -.2, 0); t.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ'); return g; }
function satellite(parent) {
  const g = group(parent), s = {g};
  mesh(g, ringGeo(1.02, 1.32, .06), M.alu); cyl(g, .98, 1.05, .16, M.carbon, 0, .13, 0, 48, true);
  box(g, 1.5, 1.7, 1.5, M.foil, 0, 1.06, 0);
  for (const x of [-.75, .75]) for (const z of [-.75, .75]) box(g, .05, 1.72, .05, M.alu, x, 1.06, z);
  for (const y of [.21, 1.91]) for (const z of [-.75, .75]) { box(g, 1.5, .05, .05, M.alu, 0, y, z); const b = box(g, .05, .05, 1.5, M.alu, z, y, 0); b.castShadow = false; }
  box(g, .7, .62, .03, M.silver, -.32, 1.4, .765); box(g, .34, .3, .12, M.dark, .48, .62, .8); for (let i = 0; i < 5; i++) box(g, .3, .012, .02, M.steel, .48, .52 + i * .05, .866);
  const label = mesh(g, new T.PlaneGeometry(.56, .17), new T.MeshStandardMaterial({map: words('KITE 1', '#f1f3f2', '#17222b', 320, 96, 66)}), -.42, .6, .757); label.castShadow = false; s.label = label;
  /* dish */
  const pts = []; for (let i = 0; i <= 14; i++) { const r = i / 14 * .55; pts.push(new T.Vector2(r, r * r * .55)); } const dish = group(g, .1, 2.12, 0); const d = mesh(dish, new T.LatheGeometry(pts, 48), std(0xf6f7f6, 0, .4, {side: T.DoubleSide})); cyl(dish, .05, .09, .2, M.alu, 0, -.08, 0); cyl(dish, .012, .012, .34, M.alu, 0, .17, 0); cyl(dish, .045, .03, .07, M.gold, 0, .35, 0); dish.rotation.set(.35, 0, -.2);
  /* star tracker: the camera that finds the stars */
  const st = s.tracker = group(g, -.52, 1.98, .52); st.rotation.set(.75, -.35, 0); cyl(st, .15, .1, .3, M.black, 0, .15, 0, 32, true); cyl(st, .09, .09, .02, M.blue, 0, .05, 0); s.trackerCover = cover(st, .17, .07); s.trackerCover.position.y = .31;
  /* sensor underneath */
  const u = s.under = group(g, .3, .1, .3); cyl(u, .11, .13, .12, M.black, 0, 0, 0); cyl(u, .07, .07, .01, M.blue, 0, -.062, 0); s.underCover = cover(u, .145, .09); s.underCover.position.y = -.05; cyl(g, .98, .98, .03, M.silver, 0, .2, 0);
  /* patch of taped foil */
  s.patch = box(g, .42, .34, .012, std(0xe9b84c, .8, .38, {bumpMap: crinkle, bumpScale: 9}), .38, 1.38, .757);
  /* folded solar panels */
  s.wings = [1, -1].map(k => { const w = group(g, .79 * k, 1.08, 0); w.scale.x = k; const a = group(w, 0, 0, -.7); box(a, .03, 1.4, 1.4, M.alu, 0, 0, .7); const face2 = (p, z) => [1, -1].forEach(q => { mesh(p, new T.PlaneGeometry(1.36, 1.36), M.cell, .017 * q, 0, z).rotation.y = q * Math.PI / 2; }); face2(a, .7); const b = group(a, .04, 0, 1.4); box(b, .03, 1.4, 1.4, M.alu, 0, 0, -.7); face2(b, -.7); return {a, b}; });
  return s; }
const spread = (s, k) => s.wings.forEach(w => { w.a.rotation.y = k * Math.PI / 2; w.b.rotation.y = -k * Math.PI; w.b.position.x = .04 * (1 - k); });

/* ---------- 1. clean room ---------- */
const hall = group(scene), H = {bolts: [], low: [], tools: [], covers: []};
{ const floor = mesh(hall, new T.PlaneGeometry(40, 40), std(0xbfcacd, .05, .3)); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const wall = std(0xd3dcde, 0, .7), seam = std(0xaebabe, 0, .7);
  for (let i = 0; i < 28; i++) { const a = i * 360 / 28, p = at(a, 11, 4), w = box(hall, 2.5, 8, .1, wall, p.x, p.y, p.z); w.rotation.y = a * R; w.castShadow = false; const q = at(a + 180 / 28, 10.95, 4), s = box(hall, .05, 8, .1, seam, q.x, q.y, q.z); s.rotation.y = (a + 180 / 28) * R; s.castShadow = false; if (i % 7 === 3) { const o = at(a, 10.9, 1.3), d = box(hall, 1.7, 2.6, .1, std(0xb9c6ca, .1, .5), o.x, o.y, o.z); d.rotation.y = a * R; } }
  const line = mesh(hall, new T.RingGeometry(3.05, 3.17, 96), std(0xe5b52e, 0, .6), 0, .004, 0); line.rotation.x = -Math.PI / 2; line.castShadow = false;
  /* top of the rocket */
  cyl(hall, 1.86, 1.86, .7, M.white, 0, .35, 0, 80); for (let i = 0; i < 24; i++) { const p = at(i * 15 + 7, 1.862, .35); const v = box(hall, .02, .5, .008, seam, p.x, p.y, p.z); v.rotation.y = (i * 15 + 7) * R; }
  mesh(hall, ringGeo(1.5, 1.86, .07), M.alu, 0, .7, 0);
  for (let i = 0; i < 12; i++) { const p = at(i * 30, 1.75, .775), b = bolt(hall, 1.35, M.orange); b.position.copy(p); b.rotation.y = i * 30 * R; const h = cyl(hall, .036, .036, .006, M.hole, p.x, .778, p.z, 24); mesh(hall, new T.TorusGeometry(.04, .006, 8, 28), M.steel, p.x, .781, p.z).rotation.x = Math.PI / 2; b.hole = h; H.low.push(b); }
  /* adapter cone and upper ring, which lean together if the lower ring opens */
  H.stack = group(hall);
  cyl(H.stack, 1.18, 1.6, .92, M.carbon, 0, 1.24, 0, 80, true); mesh(H.stack, ringGeo(1.02, 1.32, .07), M.alu, 0, 1.68, 0); cyl(H.stack, 1.0, 1.0, .02, M.dark, 0, 1.2, 0);
  for (const a of [90, 270]) { const p = at(a, 1.09, 1.82); cyl(H.stack, .02, .032, .12, M.steel, p.x, p.y, p.z, 24); }
  { const p = at(44, 1.17, 1.758); cyl(H.stack, .042, .042, .004, M.hole, p.x, p.y, p.z, 32); mesh(H.stack, new T.TorusGeometry(.05, .007, 8, 32), M.steel, p.x, 1.759, p.z).rotation.x = Math.PI / 2; }
  H.washer = mesh(H.stack, new T.TorusGeometry(.034, .011, 8, 28), M.brass, 0, 1.768, 0); { const p = at(322, 1.13, 1.768); H.washer.position.copy(p); H.washer.rotation.set(Math.PI / 2 + .15, .1, 0); H.washer.scale.z = .7; }
  for (let i = 0; i < 6; i++) { const p = at(i * 60, 1.21, 1.759); cyl(H.stack, .022, .022, .004, M.hole, p.x, p.y, p.z, 20); }
  H.sat = satellite(hall);
  for (let i = 0; i < 6; i++) { const b = bolt(H.sat.g, 1.25, M.orange); b.position.copy(at(i * 60, 1.21, .07)); b.rotation.y = i * 60 * R; b.visible = false; H.bolts.push(b); }
  /* sling and hook */
  const sl = H.sling = group(H.sat.g); for (const x of [-.7, .7]) for (const z of [-.7, .7]) tube(sl, [[x, 1.9, z], [x / 2, 2.75, z / 2], [0, 3.6, 0]], .014, M.blue); cyl(sl, .05, .05, 5, M.steel, 0, 6.2, 0); box(sl, .24, .3, .16, std(0xe5b52e, .1, .5), 0, 3.72, 0);
  /* wrench */
  const w = H.wrench = group(hall); cyl(w, .05, .05, .14, M.steel, 0, .1, 0, 24); cyl(w, .035, .035, .16, M.steel, 0, .22, 0, 24); const hd = box(w, .1, .06, .12, M.steel, 0, .31, 0); hd.castShadow = true; const bar = cyl(w, .022, .022, .7, M.steel, 0, .31, .38, 20); bar.rotation.x = Math.PI / 2; const grip = cyl(w, .035, .035, .26, M.blue, 0, .31, .82, 20); grip.rotation.x = Math.PI / 2; w.visible = false;
  /* grounding cable */
  const p1 = at(335, 1.33, 1.84), post = at(332, 2.45, 0); H.ground = group(hall); cyl(H.ground, .05, .05, 1, M.steel, post.x, .5, post.z); cyl(H.ground, .2, .22, .05, M.dark, post.x, .025, post.z); tube(H.ground, [[p1.x, 1.85, p1.z], [p1.x * 1.25, 1.5, p1.z * 1.25], [post.x * .92, .75, post.z * .92], [post.x, 1, post.z]], .016, std(0x2d9a55, 0, .5)); box(H.ground, .09, .07, .09, M.brass, p1.x, p1.y, p1.z);
}
/* cable connector */
{ const A = 22, g = H.con = group(H.stack); g.position.copy(at(A, 1.36, 1.45)); g.rotation.y = A * R; box(g, .36, .34, .05, M.alu, 0, 0, -.02);
  const face = z => { const f = group(g, 0, 0, z); f.rotation.x = Math.PI / 2; return f; };
  const rec = face(0); cyl(rec, .105, .105, .13, M.steel, 0, .06, 0, 40, true).material = std(0xaab3b7, .9, .3, {side: T.DoubleSide}); cyl(rec, .1, .1, .02, M.black, 0, .02, 0, 40);
  H.pins = [[0, 0]].concat([0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * 60 * R) * .055, Math.sin(i * 60 * R) * .055])).map(q => { const p = group(rec, q[0], .03, q[1]); cyl(p, .0075, .0085, .08, M.gold, 0, .04, 0, 12); return p; });
  const KEY = H.key = 40; { const m = group(g); m.rotation.z = -KEY * R; box(m, .024, .006, .12, M.mark, 0, .108, .065); H.recMark = m; }
  const pl = H.plug = group(g, 0, 0, .52); const spin = H.spin = group(pl); const sh = face(0); pl.add(sh); sh.position.set(0, 0, 0); cyl(sh, .118, .118, .14, std(0x4b555b, .8, .35, {side: T.DoubleSide}), 0, .07, 0, 40, true); H.collar = cyl(sh, .13, .13, .07, M.steel, 0, .13, 0, 24); cyl(sh, .1, .05, .16, M.black, 0, .24, 0, 32); box(spin, .024, .006, .18, M.mark, 0, .133, .09); spin.add(sh);
  H.band = mesh(g, new T.TorusGeometry(.112, .008, 10, 40), M.on, 0, 0, .012); H.band.visible = false;
  H.cap = group(pl); const cp = cyl(H.cap, .128, .128, .06, M.red, 0, 0, -.02, 32); cp.rotation.x = Math.PI / 2;
  H.cable = group(pl); tube(H.cable, [[0, 0, .3], [0, 0, .5], [.05, -.25, .7], [.1, -.8, .72], [.2, -1.4, .9]], .042, M.black);
  /* power switch and wrist strap on a small stand */
  const s = H.stand = group(hall); s.position.copy(at(50, 2.35, 0)); s.rotation.y = 40 * R; cyl(s, .03, .03, 1.3, M.steel, 0, .65, 0); cyl(s, .2, .22, .05, M.dark, 0, .025, 0); box(s, .3, .36, .12, M.white, 0, 1.4, 0);
  H.lamp = mesh(s, new T.SphereGeometry(.026, 20, 14), M.on, .08, 1.5, .065); H.lever = box(s, .035, .1, .05, M.red, -.06, 1.42, .08); const lb = mesh(s, new T.PlaneGeometry(.24, .055), new T.MeshStandardMaterial({map: words('POWER', '#f1f3f2', '#17222b', 320, 76, 50)}), 0, 1.28, .062); lb.castShadow = false;
  H.strap = group(s, 0, 1.08, .06); mesh(H.strap, new T.TorusGeometry(.085, .022, 10, 36), M.blue); const coil = []; for (let i = 0; i <= 60; i++) coil.push([Math.sin(i * .9) * .025 - .09 - i * .002, -.05 - i * .009, Math.cos(i * .9) * .025]); mesh(H.strap, new T.TubeGeometry(new T.CatmullRomCurve3(coil.map(q => new T.Vector3(...q))), 220, .006, 6), M.blue);
  H.strapOn = H.strap.position.clone(); }
/* tool cart: tray with eight slots, board with three pegs */
{ const c = H.cart = group(hall); c.position.copy(at(62, 3.75, 0)); c.rotation.y = -20 * R; for (const x of [-.6, .6]) for (const z of [-.32, .32]) { cyl(c, .025, .025, .9, M.alu, x, .5, z, 12); const w = cyl(c, .06, .06, .04, M.dark, x, .06, z, 20); w.rotation.z = Math.PI / 2; } box(c, 1.3, .04, .75, M.alu, 0, .35, 0); box(c, 1.34, .05, .8, M.alu, 0, .95, 0); box(c, 1.2, .05, .66, M.foam, 0, .99, 0);
  const slot = (x, z, w, d) => { const m = box(c, w, .004, d, std(0xf0d35c, 0, .9), x, 1.017, z); m.castShadow = false; return m; };
  const shapes = [[-.48, -.16, .1, .26], [-.32, -.16, .1, .26], [-.16, -.16, .1, .26], [0, -.16, .1, .26], [.3, -.16, .38, .12], [-.42, .17, .22, .14], [-.12, .17, .2, .2], [.28, .17, .38, .12]];
  shapes.forEach((q, i) => { slot(...q); const t = group(c, q[0], 1.03, q[1]);
    if (i < 4) { const b = cyl(t, .012, .012, .22, M.steel, 0, .015, -.01, 12); b.rotation.x = Math.PI / 2; const h = cyl(t, .025, .022, .12, [M.red, M.blue, M.dark, M.brass][i], 0, .02, .06, 16); h.rotation.x = Math.PI / 2; }
    else if (i === 4 || i === 7) { const b = cyl(t, .017, .017, .34, M.steel, 0, .02, 0, 16); b.rotation.z = Math.PI / 2; cyl(t, .04, .04, .05, M.steel, -.15, .03, 0, 24); }
    else if (i === 5) { cyl(t, .045, .045, .09, M.steel, -.05, .05, 0, 24); cyl(t, .035, .035, .09, M.steel, .055, .05, 0, 24); }
    else { mesh(t, new T.TorusGeometry(.07, .018, 10, 32), M.dark, 0, .02, 0).rotation.x = Math.PI / 2; }
    H.tools.push(t); });
  H.board = group(c); box(H.board, 1.2, .62, .03, M.white, 0, 1.42, -.36); const lb = mesh(H.board, new T.PlaneGeometry(.7, .09), new T.MeshStandardMaterial({map: words('RED COVERS: 3', '#f1f3f2', '#17222b', 640, 84, 56)}), 0, 1.65, -.342); lb.castShadow = false;
  for (let i = 0; i < 3; i++) { const x = -.36 + i * .36, g = cyl(H.board, .014, .014, .1, M.steel, x, 1.48, -.31, 12); g.rotation.x = Math.PI / 2; const k = cover(H.board, .1, .06); k.position.set(x, 1.46, -.28); k.rotation.x = Math.PI / 2; k.children[1].position.set(0, .02, .2); k.children[1].rotation.set(-Math.PI / 2, 0, Math.PI / 2); H.covers.push(k); } 
  /* the missing tool, left on the rocket */
  H.lost = group(hall); H.lost.position.copy(at(205, 1.6, .8)); cyl(H.lost, .045, .045, .09, M.steel, -.05, 0, 0, 24).rotation.z = 1.57; cyl(H.lost, .035, .035, .09, M.steel, .06, 0, .02, 24).rotation.z = 1.4; }

/* Lean the joined stack by k radians, away from angle a */
function lean(a, k) { const d = at(a + 180, 1, 0), ax = new T.Vector3(d.z, 0, -d.x), hinge = d.clone().multiplyScalar(1.75).setY(.77); [[H.stack, 0], [H.sat.g, 1.76]].forEach(([o, y]) => { o.position.set(0, y, 0).sub(hinge).applyAxisAngle(ax, k).add(hinge); o.quaternion.setFromAxisAngle(ax, k); }); wake(); }
/* Put the clean room in a given state */
function setHall(o) { const s = Object.assign({satY: 3.15, bolts: false, lined: true, washer: true, under: true, tracker: true, bent: true, bentPin: 2, lowMissing: [], tool: -1, coversOn: 2, joined: false, plugged: false, collar: true, cap: true, power: true, strap: true, ground: false, stand: false, cart: true}, o);
  lean(0, 0); H.sat.g.position.set(0, s.satY, 0); H.sat.g.rotation.set(0, 0, 0); H.sat.g.visible = true; H.sling.visible = !s.joined; H.bolts.forEach(b => { b.visible = s.bolts; b.lines.forEach(l => { l.visible = s.lined; }); b.head.rotation.y = 0; b.position.y = .07; }); H.washer.visible = s.washer; H.sat.underCover.visible = s.under; H.sat.trackerCover.visible = s.tracker;
  H.pins.forEach((p, i) => { p.rotation.z = 0; if (s.bent && i === s.bentPin) p.rotation.z = .75; }); H.low.forEach((b, i) => { b.visible = !s.lowMissing.includes(i); });
  H.tools.forEach((t, i) => t.visible = i !== s.tool); H.lost.visible = s.tool === 5; H.covers.forEach((c, i) => c.visible = i < s.coversOn);
  H.plug.position.z = s.plugged ? .06 : .52; H.plug.visible = s.stand || s.plugged; H.spin.rotation.z = (s.plugged ? -H.key : 95) * R; H.cap.visible = s.cap && !s.plugged; H.band.visible = s.plugged && s.collar; H.collar.position.y = s.plugged && !s.collar ? .2 : .13;
  hall.add(H.cart, H.wrench); H.cart.position.copy(at(62, 3.75, 0)); H.cart.rotation.y = -20 * R; H.board.visible = true; H.wrench.scale.setScalar(1);
  H.upLoose = s.upLoose; H.bolts.forEach((b, i) => { if (i === s.upLoose) b.head.rotation.y = 48 * R; });
  H.lamp.material = s.power ? M.on : M.off; H.lever.position.y = s.power ? 1.42 : 1.36; H.strap.visible = s.strap; H.stand.visible = s.stand; H.ground.visible = s.ground; H.wrench.visible = false; H.cart.visible = s.cart; spread(H.sat, 0); }

/* ---------- 2. launch pad ---------- */
const pad = group(scene), L = {}; pad.visible = false;
{ const sand = mesh(pad, new T.CircleGeometry(180, 64), std(0x8d9a77, 0, 1)); sand.rotation.x = -Math.PI / 2; const con = cyl(pad, 11, 11.5, .5, std(0xb7babb, 0, .9), 0, .1, 0, 64); con.castShadow = false; const sea = mesh(pad, new T.PlaneGeometry(500, 90), std(0x4d8fae, .3, .3), 0, .03, -130); sea.rotation.x = -Math.PI / 2;
  const r = L.rocket = group(pad, 0, 1.2, 0); cyl(r, .95, .95, 11, M.white, 0, 5.5, 0, 48); cyl(r, .96, .96, .7, M.dark, 0, 8.6, 0, 48); cyl(r, .97, .97, .16, M.red, 0, 9.2, 0, 48); const f = [[0, 0], [1.15, 0], [1.15, 2.2]]; for (let i = 0; i <= 12; i++) { const a = i / 12 * 1.57; f.push([1.15 * Math.cos(a), 2.2 + 1.7 * Math.sin(a)]); } mesh(r, new T.LatheGeometry(f.map(q => new T.Vector2(...q)), 48), M.white, 0, 11.3, 0); cyl(r, 1.15, .95, .4, M.white, 0, 11.1, 0, 48);
  for (let i = 0; i < 4; i++) { const p = at(i * 90 + 45, .5, -.25); cyl(r, .2, .36, .6, M.dark, p.x, p.y, p.z, 24); const q = at(i * 90, 1.25, .9), fin = box(r, .06, 1.6, .9, M.dark, q.x, q.y, q.z); fin.rotation.y = i * 90 * R; }
  const nm = mesh(r, new T.PlaneGeometry(1.1, 3.6), new T.MeshStandardMaterial({map: colour(paint(128, 420, (g) => { g.fillStyle = '#f1f3f2'; g.fillRect(0, 0, 128, 420); g.save(); g.translate(64, 210); g.rotate(-Math.PI / 2); g.fillStyle = '#17222b'; g.font = '700 84px "Fira Sans", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HERON', 0, 4); g.restore(); }))}), 0, 5, .955); nm.scale.set(.72, 1, 1);
  const beam = std(0x9b4a3a, .3, .6), t = L.tower = group(pad, 3.6, 0, -1); for (const x of [-.7, .7]) for (const z of [-.7, .7]) box(t, .14, 16, .14, beam, x, 8, z); for (let i = 1; i < 9; i++) { box(t, 1.5, .1, 1.5, beam, 0, i * 1.9, 0); const d = box(t, .08, 2.3, .08, beam, 0, i * 1.9 - .95, .7); d.rotation.z = i % 2 ? .65 : -.65; } L.arm = group(t, -.7, 12.6, .6); box(L.arm, 1.9, .16, .3, beam, -.9, 0, 0);
  const puff = paint(128, 128, (g) => { const a = g.createRadialGradient(64, 64, 4, 64, 64, 62); a.addColorStop(0, 'rgba(255,255,255,.95)'); a.addColorStop(.5, 'rgba(255,255,255,.5)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); });
  L.puff = puff; L.smoke = Array.from({length: 70}, () => { const s = new T.Sprite(new T.SpriteMaterial({map: puff, transparent: true, depthWrite: false, color: 0xf7f3ee})); s.visible = false; pad.add(s); return s; }); L.fire = new T.Sprite(new T.SpriteMaterial({map: puff, transparent: true, depthWrite: false, color: 0xffb648, blending: T.AdditiveBlending})); L.fire.scale.set(3, 7, 1); L.fire.position.y = -3.2; L.fire.visible = false; r.add(L.fire); }
/* ---------- 3. orbit ---------- */
const orbit = group(scene), O = {}; orbit.visible = false;
{ O.sat = satellite(orbit); O.sat.under.children.forEach(() => {}); O.sat.trackerCover.visible = O.sat.underCover.visible = false; O.sat.g.position.y = -1;
  const map = colour(paint(1024, 512, (g, w, h) => { g.fillStyle = '#1e5f9c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = rnd() * w, y = 60 + rnd() * (h - 120); g.fillStyle = ['#6f8f58', '#8b9a62', '#a69a6d'][i % 3]; for (let k = 0; k < 16; k++) { g.beginPath(); g.ellipse(x + (rnd() - .5) * 110, y + (rnd() - .5) * 70, 8 + rnd() * 26, 6 + rnd() * 16, rnd() * 3, 0, 7); g.fill(); } } for (let i = 0; i < 2600; i++) { const q = i % 40, cx = (Math.floor(i / 40) * 397) % w, cy = (Math.floor(i / 40) * 211) % h; g.fillStyle = `rgba(255,255,255,${.05 + rnd() * .16})`; g.beginPath(); g.ellipse(cx + (rnd() - .5) * (60 + q * 4), cy + (rnd() - .5) * 46, 4 + rnd() * 20, 2 + rnd() * 6, (rnd() - .5) * .5, 0, 7); g.fill(); } }));
  map.wrapS = map.wrapT = T.MirroredRepeatWrapping; map.repeat.set(4, 3);
  O.earth = mesh(orbit, new T.SphereGeometry(60, 96, 64), std(0xffffff, 0, .8, {map, envMapIntensity: .3}), 14, -66, -34); O.earth.rotation.set(1.35, 0, .5); O.earth.castShadow = O.earth.receiveShadow = false; const halo = mesh(orbit, new T.SphereGeometry(61.2, 64, 48), new T.MeshBasicMaterial({color: 0x8fc8ff, transparent: true, opacity: .22, side: T.BackSide}), 14, -66, -34); halo.castShadow = false;
  const p = []; for (let i = 0; i < 900; i++) { const v = new T.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(180); p.push(v.x, v.y, v.z); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); orbit.add(new T.Points(sg, new T.PointsMaterial({color: 0xffffff, size: 1.6, sizeAttenuation: false})));
  O.waves = [0, 1, 2].map(() => { const m = mesh(orbit, new T.TorusGeometry(1, .012, 8, 64), new T.MeshBasicMaterial({color: 0xffffff, transparent: true})); m.castShadow = false; m.visible = false; return m; }); }
/* ---------- 4. engine stand ---------- */
const shop = group(scene), E = {fl: []}; shop.visible = false;
{ const floor = mesh(shop, new T.PlaneGeometry(40, 40), std(0xb4bcbd, .05, .5)); floor.rotation.x = -Math.PI / 2; for (let i = 0; i < 28; i++) { const a = i * 360 / 28, p = at(a, 10, 4), w = box(shop, 2.3, 8, .1, i % 2 ? std(0xc9d2d0, 0, .8) : std(0xbfc9c8, 0, .8), p.x, p.y, p.z); w.rotation.y = a * R; w.castShadow = false; }
  const beam = std(0x2f6d8c, .2, .5); for (const x of [-1.7, 1.7]) for (const z of [-1.3, 1.3]) box(shop, .14, 4.3, .14, beam, x, 2.15, z); for (const z of [-1.3, 1.3]) box(shop, 3.54, .14, .14, beam, 0, 4.3, z); for (const x of [-1.7, 0, 1.7]) box(shop, .14, .14, 2.74, beam, x, 4.3, 0);
  const e = E.g = group(shop, 0, 0, 0), pr = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pr.push(new T.Vector2(.16 + .66 * Math.pow(t, .62), 2.3 - 1.5 * t)); } const bell = new T.LatheGeometry(pr, 72), n = bell.attributes.position, cl = [], C = new T.Color(); for (let i = 0; i < n.count; i++) { const y = n.getY(i), t = (2.3 - y) / 1.5; C.set(0xb8bcbd); if (t < .62) C.lerp(new T.Color(t < .2 ? 0x5a5f9e : t < .36 ? 0x8a5a8f : 0xc59a4a), .75 * (1 - Math.abs((t % .2) - .1) * 3)); cl.push(C.r, C.g, C.b); } bell.setAttribute('color', new T.Float32BufferAttribute(cl, 3));
  mesh(e, bell, std(0xffffff, .85, .32, {vertexColors: true, side: T.DoubleSide})); for (const y of [.82, 1.15, 1.5]) { const t = (2.3 - y) / 1.5; mesh(e, new T.TorusGeometry(.165 + .66 * Math.pow(t, .62), .018, 10, 72), M.steel, 0, y, 0).rotation.x = Math.PI / 2; }
  cyl(e, .3, .17, .3, M.steel, 0, 2.44, 0); cyl(e, .32, .32, .5, M.alu, 0, 2.84, 0); cyl(e, .42, .42, .08, M.steel, 0, 3.1, 0); for (let i = 0; i < 12; i++) { const b = bolt(e, .8); b.position.copy(at(i * 30, .37, 3.14)); } mesh(e, new T.SphereGeometry(.31, 40, 20, 0, 7, 0, 1.57), M.alu, 0, 3.14, 0); cyl(e, .1, .1, .9, M.steel, 0, 3.85, 0);
  /* pump, lines and the fuel-line joint */
  const pu = group(e, .78, 2.75, .1); cyl(pu, .2, .2, .62, M.steel, 0, 0, 0); cyl(pu, .26, .26, .12, M.alu, 0, .2, 0); cyl(pu, .26, .26, .12, M.alu, 0, -.2, 0); mesh(pu, new T.TorusGeometry(.2, .075, 14, 40), M.dark, 0, -.36, 0).rotation.x = Math.PI / 2;
  tube(e, [[.78, 3.06, .1], [.78, 3.4, .1], [.5, 3.62, .05], [.2, 3.4, 0]], .055, M.steel); tube(e, [[-.8, 1.55, .35], [-.78, 2.1, .4], [-.7, 2.45, .42]], .06, M.steel); tube(e, [[-.7, 2.62, .42], [-.62, 3, .35], [-.3, 2.95, .1]], .06, M.steel); tube(e, [[-.8, 1.55, .35], [-.86, 1.2, .3], [-.6, 1, .15]], .06, M.steel);
  const fl = group(e, -.7, 2.5, .42); cyl(fl, .17, .17, .05, M.alu, 0, 0, 0); cyl(fl, .17, .17, .05, M.alu, 0, .058, 0); for (let i = 0; i < 6; i++) { const b = bolt(fl, .72, M.orange); b.position.copy(at(i * 60, .118, .084)); b.rotation.y = i * 60 * R; E.fl.push(b); }
  /* sensor port: a line that should be open, with a cap that may be left on */
  const se = group(e, .24, 2.86, .27); se.rotation.y = 42 * R; box(se, .16, .16, .05, M.alu, 0, 0, 0); const sp = cyl(se, .035, .035, .16, M.brass, 0, 0, .1, 24); sp.rotation.x = Math.PI / 2; const so = cyl(se, .02, .02, .004, M.hole, 0, 0, .181, 20); so.rotation.x = Math.PI / 2; E.cap = group(se, 0, 0, .19); const cc = cyl(E.cap, .05, .05, .07, std(0xf0d022, 0, .5), 0, 0, 0, 24); cc.rotation.x = Math.PI / 2;
  /* red-handled valve, normal */
  const v = group(e, .92, 2.05, .35); tube(e, [[.78, 2.35, .1], [.9, 2.2, .3], [.9, 1.85, .34], [.52, 1.42, .2]], .04, M.steel); mesh(v, new T.SphereGeometry(.075, 24, 16), M.brass); E.handle = group(v, 0, .1, 0); box(E.handle, .035, .035, .3, M.red, 0, 0, .1); 
  /* spare mounting plate, normal */
  const pl = group(e, 0, 2.88, .325); box(pl, .2, .12, .02, M.alu, -.02, .06, .015).castShadow = false; for (const x of [-.07, .03]) { const h = cyl(pl, .016, .016, .004, M.hole, x, .06, .027, 16); h.rotation.x = Math.PI / 2; }
  /* cloth left in the nozzle */
  const rg = new T.IcosahedronGeometry(.17, 3), q = rg.attributes.position; for (let i = 0; i < q.count; i++) { const k = .72 + .38 * Math.sin(q.getX(i) * 31 + q.getZ(i) * 17) * Math.cos(q.getY(i) * 23); q.setXYZ(i, q.getX(i) * k * 1.25, q.getY(i) * k * .7, q.getZ(i) * k * 1.1); } rg.computeVertexNormals(); E.rag = mesh(e, rg, M.cloth, .13, 1.63, .05); }
const FLY = E.fl[0].position.y;
/* loose: bolt with a broken line. high: bolt that never seated. bare: bolts with no paint yet. tool: empty slot in the tray, when the cart is out */
function setEngine(o) { E.fl.forEach((b, i) => { b.head.rotation.y = i === o.loose ? 48 * R : 0; b.position.y = FLY + (i === o.high ? .022 : 0); b.lines.forEach(l => { l.visible = !(o.bare || []).includes(i); }); }); E.cap.visible = !!o.cap; E.rag.visible = !!o.rag; E.handle.rotation.y = o.turned ? -80 * R : 0;
  shop.add(H.cart, H.wrench); H.wrench.visible = false; H.wrench.scale.setScalar(.5); H.cart.visible = o.tool !== undefined; H.board.visible = false; H.cart.position.set(2.5, 0, 1.7); H.cart.rotation.y = -30 * R; H.tools.forEach((t, i) => { t.visible = i !== o.tool; }); wake(); }
/* Put the wrench on an engine bolt; deg turns it */
function engineWrench(i, deg) { const b = E.fl[i], w = H.wrench; w.visible = true; b.getWorldPosition(w.position); w.rotation.y = i * 60 * R + .5 - deg * R; wake(); }

/* ---------- camera ---------- */
const now = {yaw: 25, pitch: 14, dist: 9, x: 0, y: 2.2, z: 0}, goal = {...now}; let home = {...now}, lim = [-8, 80];
function look(v, snap) { Object.assign(goal, v); let d = (goal.yaw - now.yaw) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; goal.yaw = now.yaw + d; if (snap || calm) Object.assign(now, goal); wake(); }
function setHome(v, snap) { home = {...goal, ...v}; look(home, snap); }
const turn = (dx, dy) => { goal.yaw -= dx; goal.pitch = Math.max(lim[0], Math.min(lim[1], goal.pitch + dy)); wake(); };
const zoom = k => { goal.dist = Math.max(.7, Math.min(home.max || 11, goal.dist * k)); wake(); };
{ const pts = new Map(); let moved = 0, gap = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; });
  canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (pts.size === 1) turn(dx * .4, dy * .3); else { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / g); gap = g; } });
  const up = e => { if (pts.delete(e.pointerId) && e.type === 'pointerup' && moved < 7 && api.onpick) { const h = pick(e); if (h) api.onpick(h); } gap = 0; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .004)); }, {passive: false});
  canvas.addEventListener('keydown', e => { const k = {ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 8], ArrowDown: [0, -8]}[e.key]; if (k) { turn(...k); e.preventDefault(); } if (e.key === '+' || e.key === '=') zoom(.85); if (e.key === '-') zoom(1.18); }); }
document.getElementById('cam').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ({l: () => turn(30, 0), r: () => turn(-30, 0), i: () => zoom(.75), o: () => zoom(1.33), h: () => look(home)})[b.dataset.m](); });

/* ---------- markers and picking ---------- */
let spots = []; const wrap = document.getElementById('spots'), v3 = new T.Vector3(), n3 = new T.Vector3();
function mark(list) { wrap.innerHTML = ''; spots = list; list.forEach(s => { if (!s.hot) return; s.el = document.createElement('button'); s.el.type = 'button'; s.el.setAttribute('aria-label', s.name); s.el.innerHTML = '<i></i><b>' + s.n + '</b>'; s.el.onclick = () => api.onpick && api.onpick(s.id); wrap.appendChild(s.el); }); wake(); }
/* Numbers never overlap each other or the view buttons. One that has to move keeps a line to its part. */
const camBar = document.getElementById('cam');
function place() { const w = canvas.clientWidth, h = canvas.clientHeight, on = [], GAP = 42, bx = camBar.offsetLeft + camBar.offsetWidth + 24, by = camBar.offsetTop - 24;
  spots.forEach((s, i) => { if (!s.el) return; v3.copy(s.pos).project(cam); n3.copy(cam.position).sub(s.pos).normalize(); const hide = v3.z > 1 || Math.abs(v3.x) > .97 || Math.abs(v3.y) > .95 || s.id === api.open || (s.nrm && n3.dot(s.nrm) < -.05); s.el.hidden = hide; if (hide) return; const ax = (v3.x + 1) / 2 * w, ay = (1 - v3.y) / 2 * h; on.push({s, ax, ay, x: ax + i * .01, y: ay}); });
  for (let k = 0; k < 60; k++) { let still = true;
    on.forEach((a, i) => { for (let j = i + 1; j < on.length; j++) { const c = on[j], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || .01; if (d < GAP) { const q = (GAP + .5 - d) / 2 / d; a.x -= dx * q; a.y -= dy * q; c.x += dx * q; c.y += dy * q; still = false; } } });
    on.forEach(a => { if (a.x < bx && a.y > by) { if (a.y - by < bx - a.x) a.y = by; else a.x = bx; still = false; } a.x = Math.max(20, Math.min(w - 20, a.x)); a.y = Math.max(20, Math.min(h - 20, a.y)); }); if (still) break; }
  on.forEach(({s, ax, ay, x, y}) => { const d = Math.hypot(ax - x, ay - y), l = s.el.firstChild; s.el.style.transform = `translate(${x}px,${y}px)`; l.hidden = d < 5; if (d >= 5) { l.style.width = d + 'px'; l.style.transform = `rotate(${Math.atan2(ay - y, ax - x)}rad)`; } }); }
function pick(e) { const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, bd = 44; spots.forEach(s => { v3.copy(s.pos).project(cam); if (v3.z > 1) return; const px = (v3.x + 1) / 2 * b.width, py = (1 - v3.y) / 2 * b.height, reach = Math.max(34, (s.size || .1) / cam.position.distanceTo(s.pos) * b.height / .69), d = Math.hypot(px - x, py - y); n3.copy(cam.position).sub(s.pos).normalize(); if (s.nrm && n3.dot(s.nrm) < -.1) return; if (d < reach && d / reach * 44 < bd) { bd = d / reach * 44; best = s.id; } }); return best; }

/* ---------- animation loop: draws only while something moves ---------- */
const jobs = new Set(); let need = 40, last = 0, W = 0, Hh = 0;
const wake = () => { need = Math.max(need, 50); };
function run(ms, fn) { return new Promise(done => { if (calm && ms < 9000) { fn(1); wake(); return done(true); } const j = {t: 0, ms, fn, done}; jobs.add(j); }); }
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
const move = (o, k, v, ms = 700) => { const a = o[k]; return run(ms, t => { o[k] = a + (v - a) * ease(t); }); };
function stop() { jobs.forEach(j => j.done(false)); jobs.clear(); }
/* Slow computers get fewer pixels first, then no shadows, so the wrench still feels right */
let slow = 0, level = 0; const lighter = () => { level++; slow = 0; gl.setPixelRatio(level === 1 ? 1 : .6); W = 0; if (level === 2) { sun.castShadow = false; } };
if (window.simLite) { gl.setPixelRatio(.3); sun.castShadow = false; level = 2; }
function frame(t) { requestAnimationFrame(frame); const raw = t - last, dt = Math.min(110, raw); last = t; if (level < 2 && need > 0 && raw < 1000) { slow = raw > 48 ? slow + 1 : Math.max(0, slow - 2); if (slow > 24) lighter(); } const w = canvas.clientWidth, h = canvas.clientHeight; if (w !== W || h !== Hh) { W = w; Hh = h; gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 46 : 38; cam.updateProjectionMatrix(); wake(); }
  if (!w || (need <= 0 && !jobs.size && !api.tick)) return; need--;
  jobs.forEach(j => { j.t += dt; const k = Math.min(1, j.t / j.ms); j.fn(k); if (k === 1) { jobs.delete(j); j.done(true); } }); if (api.tick) api.tick(dt / 1000);
  const k = 1 - Math.exp(-dt / 170); for (const q in now) if (q in goal) now[q] += (goal[q] - now[q]) * k;
  draw(); }
/* Point the camera and render one picture */
function draw() { const p = now.pitch * R, y = now.yaw * R, d = now.dist; cam.position.set(now.x + Math.sin(y) * Math.cos(p) * d, Math.max(.12, now.y + Math.sin(p) * d), now.z + Math.cos(y) * Math.cos(p) * d); cam.lookAt(now.x, now.y, now.z); cam.updateMatrixWorld(); place(); gl.render(scene, cam); }
requestAnimationFrame(frame);
function show(name) { hall.visible = name === 'hall'; pad.visible = name === 'pad'; orbit.visible = name === 'orbit'; shop.visible = name === 'shop'; const c = {hall: 0xd5dee0, pad: 0xf0c9a4, orbit: 0x050a14, shop: 0xc3cccb}[name]; scene.background = new T.Color(c); scene.fog = name === 'pad' ? new T.Fog(0xf0c9a4, 40, 170) : null; lim = {hall: [-8, 80], pad: [-3, 50], orbit: [-60, 60], shop: [-82, 70]}[name]; hemi.intensity = name === 'orbit' ? .08 : .55; sun.intensity = name === 'orbit' ? 4 : 2; const z = name === 'pad' ? 22 : 6; Object.assign(sun.shadow.camera, {left: -z, right: z, top: z, bottom: -z, far: z * 5}); sun.shadow.camera.updateProjectionMatrix(); sun.position.set(-5, 10, 7).multiplyScalar(name === 'pad' ? 3 : 1); wake(); }

/* ---------- the flight ---------- */
async function launch() { show('pad'); L.rocket.position.y = 1.2; L.arm.rotation.y = 0; L.fire.visible = false; L.smoke.forEach(s => s.visible = false); setHome({yaw: -28, pitch: 1, dist: 30, x: 1, y: 7.5, z: 0, max: 40}, true); if (calm) return true;
  await move(L.arm.rotation, 'y', -1.3, 1300); L.fire.visible = true;
  const ps = L.smoke.map((s, i) => ({s, b: i / 70, a: rnd() * 6.28, v: .5 + rnd()})); let flown = false;
  flown = await run(6500, k => { const u = Math.max(0, k - .16) / .84; L.rocket.position.y = 1.2 + 62 * u * u * u + 3 * u * u; L.rocket.position.x = Math.sin(k * 160) * .012; L.fire.scale.set(2.6 + Math.random() * .7, 6.5 + Math.random() * 1.5, 1); goal.y = 7.5 + Math.min(30, 40 * u * u * u); ps.forEach(p => { const a = k - p.b * .5; p.s.visible = a > 0; if (a <= 0) return; const r = (2 + 13 * a) * p.v; p.s.position.set(Math.cos(p.a) * r, .8 + a * 3.5 * p.v, Math.sin(p.a) * r); const z = 2 + 9 * a; p.s.scale.set(z, z, 1); p.s.material.opacity = Math.max(0, .75 - a * .7); }); }); return flown; }
async function inOrbit(ok, blind) { show('orbit'); spread(O.sat, 0); O.sat.trackerCover.visible = !!blind; O.waves.forEach(w => w.visible = false); setHome({yaw: -30, pitch: 16, dist: 9.5, x: 0, y: 0, z: 0, max: 16}, true); O.sat.g.rotation.set(0, 0, 0); if (!await run(2600, k => { spread(O.sat, ease(k)); O.sat.g.rotation.y = k * .5; })) return false;
  if (!calm) { let t = 0; api.tick = d => { t += d; O.earth.rotation.x += d * .008; if (ok) { O.sat.g.rotation.y += d * .05; O.waves.forEach((w, i) => { const k = (t * .35 + i / 3) % 1; w.visible = true; w.position.set(k * 1.2, 1.4 + k * 3, 0); w.rotation.x = 1.4; w.scale.setScalar(.2 + k * 1.3); w.material.opacity = 1 - k; }); } else { O.sat.g.rotation.y += d * .35; O.sat.g.rotation.x += d * .22; } }; } return true; }

const api = {gl3d: true, spread: k => spread(O.sat, k), still: v => { Object.assign(now, v); Object.assign(goal, v); draw(); return canvas; }, sets: {hall, pad, orbit, shop, O, L}, lean, engineWrench, T, at, H, E, M, R, show, setHall, setEngine, look, setHome, mark, move, run, stop, launch, inOrbit, wake, calm, onpick: null, tick: null, open: null, spin: g => { H.spin.rotation.z = -g * R; wake(); }};
return api;
})();
