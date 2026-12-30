// 画質と大きさの見本。lab.html?s=foods|tower|whale
import * as THREE from 'three';
import { ITEMS } from '../src/items.js';
import { glossGeometry, glossMaterial, studio } from '../src/gloss.js';
const S = new URLSearchParams(location.search).get('s') || 'foods', PR = +(new URLSearchParams(location.search).get('pr') || 2);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(PR); r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.VSMShadowMap;
const s = new THREE.Scene(); s.environment = studio(r); s.environmentIntensity = 0.75;
s.add(new THREE.HemisphereLight('#fff8ee', '#d9a884', 1.5));
const sun = new THREE.DirectionalLight('#fff0d6', 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.blurSamples = 12; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; s.add(sun, sun.target);
const mat = glossMaterial(), put = {}, O = new THREE.Object3D();
const extra = { whale: { x: 26, y: 9, z: 12, shape: 'whale', half: 4.5, reach: 13 } }, D = (id) => ITEMS[id] ?? extra[id];
const add = (id, x, z, y = 0, rot = 0, k = 1) => { const d = D(id); O.rotation.set(0, 0, 0); O.rotation.order = 'YXZ'; O.rotation.y = rot; if (d.shape === 'cap') O.rotation.z = Math.PI / 2; O.position.set(x, y + d.half * k, z); O.scale.setScalar(k); O.updateMatrix(); (put[id] ??= []).push(O.matrix.clone()); };
const tower = (id, x, z, n, k = 1, rot = 0) => { const d = D(id), h = d.half * 2 * k * (d.shape === 'ball' ? 0.94 : 0.97); for (let i = 0; i < n; i++) add(id, x, z, i * h, rot + i * 0.35, k); };
const ring = (id, cx, cz, R, n, k = 1, st = 1, rad = false, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; tower(id, cx + Math.cos(a) * R, cz + Math.sin(a) * R, st, k, -a + (rad ? 0 : Math.PI / 2)); } };
const line = (id, x1, z1, x2, z2, n, k = 1, st = 1, rot = 0) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; tower(id, x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, st, k, rot); } };
const ctex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
const ground = (kind) => { let t; if (kind === 'sea') t = ctex(512, 512, (g) => { g.fillStyle = '#1590b8'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 70; i++) { g.strokeStyle = i % 3 ? 'rgba(255,255,255,.13)' : 'rgba(0,90,150,.13)'; g.lineWidth = 3 + i % 4; g.beginPath(); const x = (i * 197) % 512, y = (i * 83) % 512; g.arc(x, y, 14 + i % 22, 0.2, 2.2); g.stroke(); } });
  else t = ctex(512, 512, (g) => { g.fillStyle = '#5da024'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#64a92a'; g.fillRect(0, 0, 256, 256); g.fillRect(256, 256, 256, 256); });
  t.repeat.set(50, 50); const m = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, envMapIntensity: 0.6 })); m.receiveShadow = true; s.add(m); };
const hole = (x, z, R) => { const a = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1b0b30' })), b = new THREE.Mesh(new THREE.RingGeometry(R, R * 1.2, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a2533', roughness: 0.4 })); a.position.set(x, 0.03, z); b.position.set(x, 0.04, z); s.add(a, b);
  for (const q of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(R * 0.17, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe45c' })); e.position.set(x + q * R * 0.32, 0.05, z + R * 0.15); s.add(e); const t = new THREE.Shape(); t.moveTo(-0.45, 0); t.lineTo(0, 0.8); t.lineTo(0.45, 0); const ear = new THREE.Mesh(new THREE.ShapeGeometry(t).rotateX(-Math.PI / 2), b.material); ear.scale.setScalar(R); ear.rotation.y = -q * 0.6; ear.position.set(x + q * R * 0.62, 0.045, z - R * 0.92); s.add(ear); } };
let cp, look = [0, 0, 0], fov = 30, span = 14, hi = 1;
if (S === 'foods') { ground('grass'); const k = (id, x, z, q, rot = 0) => add(id, x, z, 0, rot, q);
  k('strawberry', -2.5, -1.9, 3.0); k('apple', 0, -1.9, 1.6); k('tomato', 2.5, -1.9, 3.4); k('corn', -2.45, 0.75, 1.15, 0.35); k('maguro', 0.15, 0.7, 1.9, 0.35); k('bonemeat', 2.6, 0.8, 1.0, 0.5); cp = [0, 8.6, 6.6]; look = [0, 0.35, -0.45]; fov = 38; span = 6; }
if (S === 'tower') { ground('grass'); hole(0, 11, 1.36);
  const free = (x, z, R) => Math.hypot(x, z - 11) > R;
  for (let i = 0; i < 150; i++) { const a = i * 2.39996, R = 2.1 + Math.sqrt(i) * 0.36; add('strawberry', Math.cos(a) * R, 11 + Math.sin(a) * R, 0, a * 3); }
  for (let R = 5; R < 12; R += 1.25) ring(['corn', 'maguro', 'apple', 'bonemeat', 'tomato', 'apple'][(R - 5) / 1.25 | 0], 0, -2, R, 0);
  // らせんの寿司の塔
  for (let i = 0; i < 170; i++) { const a = i / 13 * Math.PI * 2; add('maguro', Math.cos(a) * 2.3, -2 + Math.sin(a) * 2.3, i * 0.075, -a + Math.PI / 2, 1.0); } ring('apple', 0, -2, 0.75, 3, 1.05, 12);
  ring('tomato', 0, -2, 3.7, 34, 1.2); ring('maguro', 0, -2, 4.8, 24, 1.1, 1, true); ring('apple', 0, -2, 6.1, 26); 
  for (const q of [-1, 1]) { ring('apple', q * 8.6, -9, 1.3, 6, 1, 14); ring('watermelon', q * 12, 3, 1.75, 3, 1, 6); ring('corn', q * 7.8, 9.5, 1.6, 9, 1, 1, true); ring('tomato', q * 7.8, 9.5, 0.33, 3, 1.1, 16); ring('bonemeat', q * 8.6, -2, 0.1, 1, 1, 1); }
  line('bonemeat', -8, 16.5, 8, 16.5, 8, 1, 1, 1.57); line('watermelon', -14, -18, 14, -18, 9, 1.05, 4); line('corn', -9, -14.5, 9, -14.5, 12, 1.1, 1, 1.57);
  cp = [0, 25, 31]; look = [0, 1, 3]; fov = 40; span = 24; }
if (S === 'whale') { ground('sea'); hole(0, 36, 6.5);
  add('whale', 0.5, -2, 0, 0.12, 1.32); ring('watermelon', 0, -2, 25, 0);
  for (let i = 0; i < 520; i++) { const a = i * 2.39996, R = 8.6 + Math.sqrt(i) * 0.95, X = Math.cos(a) * R, Z = 36 + Math.sin(a) * R; if (Z > 16 && Math.abs(X) < 27) add(['apple', 'maguro', 'apple', 'tomato', 'strawberry'][i % 5], X, Z, 0, a, [1.4, 1.5, 1.4, 2.6, 2.4][i % 5]); }
  for (const q of [-1, 1]) { ring('watermelon', q * 21, -31, 2.3, 4, 1.25, 15); ring('watermelon', q * 27, 13, 2, 3, 1.1, 8); ring('bonemeat', q * 27, 13, 5.5, 12, 1.6, 1, true); add('whale', q * 40, -14, 0, q > 0 ? 1.1 : 2, 0.7); line('corn', q * 8, 13, q * 21, 13, 7, 2.2, 1, 1.57); }
  ring('apple', 0, -34, 5.2, 18, 2.2, 16); ring('watermelon', 0, -34, 2.4, 4, 1.3, 12); line('bonemeat', -20, -19, 20, -19, 15, 2.2, 1, 1.57);
  cp = [0, 66, 84]; look = [0, 0, 9]; fov = 42; span = 58; }
const c = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, 0.5, 400); c.position.set(...cp); c.lookAt(...look); c.updateMatrixWorld();
let tri = 0, count = 0; const V = new THREE.Vector3(), pxu = innerHeight / 2 / Math.tan(fov * Math.PI / 360), fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)), sp = new THREE.Sphere();
// 画面での大きさで細かさを選ぶ。小さく写る物は粗い形で足りる
for (const id in put) { count += put[id].length; const lv = [1.4, 0.7, 0.4, 0.22].map((q) => ({ q, l: [] })), d = D(id);
  for (const m of put[id]) { V.setFromMatrixPosition(m); const k = m.getMaxScaleOnAxis(), px = d.reach * k / V.distanceTo(c.position) * pxu; sp.set(V, d.reach * k * 1.3); if (!fr.intersectsSphere(sp)) continue; lv[px > 70 ? 0 : px > 26 ? 1 : px > 13 ? 2 : 3].l.push(m); }
  for (const { q, l } of lv) if (l.length) { const g = glossGeometry(id, q, d), m = new THREE.InstancedMesh(g, mat, l.length); l.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; s.add(m); tri += g.index.count / 3 * l.length; } }
sun.position.set(look[0] - span * 0.8, span * 1.7, look[2] - span * 0.35); sun.target.position.set(...look); const sc = sun.shadow.camera; sc.left = sc.bottom = -span * 1.3; sc.right = sc.top = span * 1.3; sc.near = 0.5; sc.far = span * 5; if (S === 'foods') sun.shadow.radius = 6;
s.background = new THREE.Color(S === 'whale' ? '#1590b8' : '#5da024'); r.render(s, c);
window.info = { count, tri }; document.title = 'ok';
