import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sim, initPhysics, DT } from './sim.js';
import { ITEMS, RADII } from './items.js';
import { LEVELS, print } from './levels.js';
import { foodGeometry, foodMaterial } from './foods.js';
import * as snd from './sound.js';

const $ = (id) => document.getElementById(id);
const store = { get() { try { return JSON.parse(localStorage.getItem('neko-ana') || '{}'); } catch { return {}; } }, set(v) { try { localStorage.setItem('neko-ana', JSON.stringify(v)); } catch {} } };
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap /* iPhoneのSafariでPCFの影が全面に落ちたため */;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#7b4f33');
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4;
const cam = new THREE.PerspectiveCamera(42, 1, 0.5, 120);
scene.add(new THREE.HemisphereLight('#fff4de', '#b98a78', 0.75));
const sun = new THREE.DirectionalLight('#ffeccb', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.blurSamples = 8;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3; scene.add(sun, sun.target);

// 床には穴の位置だけ描かない処理を入れる
const holeU = { value: new THREE.Vector3(0, 0, 1) };
const holed = (m) => { m.onBeforeCompile = (s) => {
  s.uniforms.uHole = holeU;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;uniform vec3 uHole;').replace('#include <clipping_planes_fragment>', 'if(distance(vWp.xz,uHole.xy)<uHole.z)discard;\n#include <clipping_planes_fragment>');
}; return m; };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
const CLOTH = [['#8ed8cf', '#bdeae3', '#d9f5f0'], ['#f7c6bf', '#fbdcd6', '#fff0ec'], ['#a9c9f2', '#c9def8', '#e6f0fd'], ['#f5d27a', '#fae5ab', '#fff5d8'], ['#c3b2ea', '#dbd0f4', '#f1ebfc']];
const cloth = (i) => canvasTex(256, 256, (g) => { const [a, b, c] = CLOTH[i]; g.fillStyle = b; g.fillRect(0, 0, 256, 256); g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.fillStyle = c; g.fillRect(128, 128, 128, 128);
  g.globalAlpha = 0.1; g.fillStyle = '#fff'; for (let k = 0; k < 256; k += 4) { g.fillRect(k, 0, 1, 256); g.fillRect(0, k, 256, 1); } });
const wood = canvasTex(512, 512, (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = ['#a86f45', '#9c643d', '#b0774b', '#a26a42'][i]; g.fillRect(0, i * 128, 512, 128); g.strokeStyle = 'rgba(70,35,15,.16)'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { g.beginPath(); const y = i * 128 + 8 + k * 14; g.moveTo(0, y); g.bezierCurveTo(150, y + 9, 340, y - 9, 512, y); g.stroke(); } g.fillStyle = 'rgba(50,25,10,.5)'; g.fillRect(0, i * 128, 512, 4); } });
wood.repeat.set(8, 12);

// 猫の穴
const cat = new THREE.Group(); scene.add(cat);
const holeMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 p;uniform float t;float h(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*43758.5);}
  void main(){float a=atan(p.z,p.x),d=-p.y;vec2 g=vec2((a+d*.35-t*.25)*7.64,d*6.-t*.8);vec2 c=floor(g),f=fract(g)-.5;c.x=mod(c.x,48.);float r=h(c);
  float s=step(.8,r)*smoothstep(.22,.0,length(f))*(.5+.5*sin(t*3.+r*40.));
  vec3 col=mix(vec3(.30,.13,.42),vec3(.05,.02,.13),smoothstep(0.,1.6,d));col+=vec3(.25,.12,.42)*smoothstep(.55,1.,sin(a*2.+d*2.2-t*.9))*(1.-smoothstep(.3,3.,d));
  gl_FragColor=vec4(col+vec3(1.,.9,.7)*s,1.);
  #include <colorspace_fragment>
  }` });
const pit = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.9, 4, 48, 1, true).translate(0, -2, 0), holeMat); cat.add(pit);
const pitEnd = new THREE.Mesh(new THREE.CircleGeometry(0.95, 32).rotateX(-Math.PI / 2).translate(0, -4, 0), new THREE.MeshBasicMaterial({ color: '#0d0520' })); cat.add(pitEnd);
const fur = new THREE.MeshStandardMaterial({ color: '#2a2533', roughness: 0.6 }), pink = new THREE.MeshStandardMaterial({ color: '#ff9fb0', roughness: 0.6 }), white = new THREE.MeshStandardMaterial({ color: '#fff7ea', roughness: 0.5 });
const flatPart = (shape, mat, y) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24).rotateX(-Math.PI / 2), mat); m.position.y = y; m.receiveShadow = true; cat.add(m); return m; };
{
  const ringS = (a, b) => { const s = new THREE.Shape(); s.absarc(0, 0, b, 0, Math.PI * 2); const h = new THREE.Path(); h.absarc(0, 0, a, 0, Math.PI * 2, true); s.holes.push(h); return s; };
  flatPart(ringS(1.0, 1.26), fur, 0.03); flatPart(ringS(1.0, 1.06), white, 0.034);
  for (const s of [-1, 1]) {
    const ear = (k) => { const e = new THREE.Shape(), rot = (x, y) => { const a = -s * 0.62; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
      const p = [[-0.46 * k, 1.12], [-0.1 * k * 1, 1.12 + 0.72 * k], [0.1 * k, 1.12 + 0.72 * k], [0.46 * k, 1.12]].map(([x, y]) => rot(x, y)); const q = rot(0, 1.12 + 0.84 * k);
      e.moveTo(...p[0]); e.lineTo(...p[1]); e.quadraticCurveTo(...q, ...p[2]); e.lineTo(...p[3]); e.closePath(); return e; };
    flatPart(ear(1), fur, 0.028); flatPart(ear(0.55), pink, 0.036);
    for (const a of [-0.16, 0.08, 0.32]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.045).rotateX(-Math.PI / 2).translate(1.5, 0.036, 0), fur); w.rotation.y = s > 0 ? -a : Math.PI + a; cat.add(w); }
  }
}
// 穴の奥で光る目
const eyes = [-1, 1].map((s) => { const e = new THREE.Group(); const a = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: '#ffe45c' })), b = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), new THREE.MeshBasicMaterial({ color: '#1a1026' })), c = new THREE.Mesh(new THREE.CircleGeometry(0.035, 10), new THREE.MeshBasicMaterial({ color: '#fff' }));
  b.scale.x = 0.62; b.position.z = 0.02; c.position.set(0.05, 0.07, 0.04); e.add(a, b, c); e.position.set(s * 0.33, -1.0, -0.3); e.userData = { s, b }; cat.add(e); return e; });
const arrow = new THREE.Mesh((() => { const s = new THREE.Shape(); s.moveTo(0, 0.42); s.lineTo(0.34, -0.2); s.lineTo(0, -0.05); s.lineTo(-0.34, -0.2); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); })(), new THREE.MeshBasicMaterial({ color: '#e8443a', depthTest: false, transparent: true })); arrow.renderOrder = 5; scene.add(arrow);

// 穴のふちの成長ゲージと、進む向きの印
const gauge = new THREE.Mesh(new THREE.RingGeometry(1.08, 1.2, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: { p: { value: 0 }, c: { value: new THREE.Color('#ffc534') } }, vertexShader: 'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 q;uniform float p;uniform vec3 c;void main(){float a=atan(q.x,q.z)/6.28318+.5;gl_FragColor=vec4(a<p?c:vec3(.32,.28,.4),1.);\n#include <colorspace_fragment>\n}' })); gauge.position.y = 0.04; cat.add(gauge);
const dir = new THREE.Mesh((() => { const s = new THREE.Shape(); s.moveTo(0, 0.3); s.lineTo(0.24, -0.08); s.lineTo(-0.24, -0.08); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); })(), new THREE.MeshBasicMaterial({ color: '#fff', depthTest: false, transparent: true })); dir.renderOrder = 4; scene.add(dir);
// 隠れたおやつの場所を、ときどき光で知らせる
const glintGeo = (() => { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 0.12 : 0.55; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } s.closePath(); return new THREE.ShapeGeometry(s); })();
const glints = [0, 1].map(() => { const m = new THREE.Mesh(glintGeo, new THREE.MeshBasicMaterial({ color: '#fff6b0', depthTest: false, transparent: true })); m.renderOrder = 6; m.visible = false; scene.add(m); return m; });

const foodMat = foodMaterial();
const geos = {}; let table = null, sim = null, meshes = [], mode = 'title', cur = 0, acc = 0, intro = 0, shake = 0, blockedT = 0, tl = 0, lastTick = 0;
const icons = {}, tools = [
  { id: 'big', name: 'でっかく', sec: 10, on: '#ff7b54' }, { id: 'magnet', name: '吸いよせ', sec: 8, on: '#5a8dee' }, { id: 'freeze', name: '時間とめ', sec: 10, on: '#38b6a8' } ]; let stock = {}, freeze = 0;
// 残りの食材アイコン。ゲームと同じ立体をその場で写して作る
function icon(id) {
  if (icons[id]) return icons[id]; const d = ITEMS[id], sc = new THREE.Scene(); sc.environment = scene.environment; sc.environmentIntensity = 0.6;
  sc.add(new THREE.HemisphereLight('#fff', '#d8b0a0', 1.1)); const l = new THREE.DirectionalLight('#fff4e0', 2.8); l.position.set(-4, 9, 4); sc.add(l);
  const m = new THREE.InstancedMesh(geos[id] ??= foodGeometry(id), foodMat, 1), o = new THREE.Object3D(); if (d.shape === 'cap') { o.rotation.order = 'YXZ'; o.rotation.set(0, 0.6, Math.PI / 2); } o.scale.setScalar(1 / Math.max(d.reach, d.half * 0.95)); o.updateMatrix(); m.setMatrixAt(0, o.matrix); sc.add(m);
  const c = new THREE.PerspectiveCamera(24, 1, 1, 30); c.position.set(0, 4.4, 3.9); c.lookAt(0, 0.05, 0); renderer.setPixelRatio(1); renderer.setSize(128, 128, false); renderer.setClearColor(0, 0); renderer.render(sc, c); icons[id] = renderer.domElement.toDataURL(); m.dispose(); return icons[id];
}
const input = { x: 0, z: 0, id: null, ox: 0, oy: 0 }, keys = {};

function load(n) {
  cur = n; if (sim) sim.free(); for (const m of meshes) { scene.remove(m); m.dispose(); } meshes = [];
  sim = new Sim(n); const L = LEVELS[n];
  if (table) { scene.remove(table); table.traverse((o) => { o.geometry?.dispose(); o.material?.map !== wood && o.material?.map?.dispose(); }); }
  table = new THREE.Group(); scene.add(table);
  const W = L.W + 1, H = L.H + 1, ct = cloth(n % CLOTH.length); ct.repeat.set(W * 2 / 2.4, H * 2 / 2.4);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, H * 2).rotateX(-Math.PI / 2), holed(new THREE.MeshStandardMaterial({ map: ct, roughness: 0.95 }))); top.receiveShadow = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), holed(new THREE.MeshStandardMaterial({ map: wood, roughness: 0.85 }))); floor.position.y = -0.02; floor.receiveShadow = true;
  const fr = new THREE.MeshStandardMaterial({ color: '#fff3dc', roughness: 0.7 });
  const bar = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, d), fr); m.position.set(x, 0.23, z); m.castShadow = m.receiveShadow = true; table.add(m); };
  bar(W * 2 + 0.9, 0.45, 0, -H); bar(W * 2 + 0.9, 0.45, 0, H); bar(0.45, H * 2, -W, 0); bar(0.45, H * 2, W, 0);
  table.add(floor, top);
  $('chips').innerHTML = ''; const by = {}; for (const it of sim.items) (by[it.d.id] ??= []).push(it);
  for (const id in by) { const m = new THREE.InstancedMesh(geos[id] ??= foodGeometry(id), foodMat, by[id].length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.items = by[id]; meshes.push(m); scene.add(m); }
  for (const id of Object.keys(by).filter((k) => !ITEMS[k].bonus).sort((a, b) => ITEMS[a].need - ITEMS[b].need)) $('chips').insertAdjacentHTML('beforeend', `<div class="chip" data-id="${id}" title="${ITEMS[id].name}"><img alt="${ITEMS[id].name}" src="${icon(id)}"><b></b></div>`);
  resize(); freeze = 0; stock = { big: 1, magnet: 1, freeze: 1 };
  const s = sun.shadow.camera; s.left = s.bottom = -16; s.right = s.top = 16; s.near = 1; s.far = 60; s.updateProjectionMatrix();
  const f = store.get().f?.[n] ?? 0, more = Math.round(L.time * Math.min(0.3, Math.max(0, f - 1) * 0.1)); // 2回続けて失敗したら、少しずつ時間のおまけ
  acc = 0; tl = L.time + more; sim.more = more; lastTick = 0; hud(true); draw(0);
}
function start(n) { snd.unlock(); load(n); mode = 'play'; intro = 1.5; input.x = input.z = 0; input.id = null; show(null); $('hud').hidden = false; $('hint').hidden = false; $('stage').textContent = `${n + 1}. ${LEVELS[n].name}`; $('card').hidden = false; $('card').innerHTML = `<small>${n + 1}面${LEVELS[n].boss ? '　難関' : ''}</small><b>${LEVELS[n].name}</b>${sim.more ? `<small>おまけ +${sim.more}秒</small>` : ''}`; $('card').classList.toggle('boss', LEVELS[n].boss); setTimeout(() => { $('card').hidden = true; }, 1700); }
function show(id) { for (const p of ['title', 'result', 'pause']) $(p).hidden = p !== id; }

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), K = new THREE.Vector3();
let clock = 0; const look = new THREE.Vector3(), ctarget = new THREE.Vector3();
function draw(dt) {
  clock += dt; const h = sim.hole;
  for (const m of meshes) { m.userData.items.forEach((it, i) => {
    if (it.state === 2) K.setScalar(0); else { const p = it.body.translation(), q = it.body.rotation(); P.set(p.x, p.y, p.z); Q.set(q.x, q.y, q.z, q.w); K.setScalar(it.state === 1 ? Math.max(0.05, Math.min(1, 1 + (p.y + 0.6) / 6)) : 1); }
    M.compose(P, Q, K); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; }
  holeU.value.set(h.x, h.z, h.r);
  const pulse = 1 + shake * 0.05 * Math.sin(clock * 40); shake = Math.max(0, shake - dt * 3);
  cat.position.set(h.x, 0, h.z); cat.scale.set(h.r * pulse, Math.max(1, h.r), h.r * pulse); holeMat.uniforms.t.value = clock;
  const blink = (clock % 3.4) < 0.12 ? 0.1 : 1;
  for (const e of eyes) { e.quaternion.copy(cam.quaternion); e.scale.set(1, blink, 1); e.userData.b.position.x = h.vx * 0.008; e.userData.b.position.y = -h.vz * 0.008; }
  const near = mode === 'play' && sim.left <= 15 ? sim.nearest() : null; arrow.visible = !!near && near.d > h.r + 1.5;
  if (arrow.visible) { const a = Math.atan2(near.x - h.x, near.z - h.z), r = h.r * 1.3 + 0.8 + Math.sin(clock * 7) * 0.12; arrow.position.set(h.x + Math.sin(a) * r, 0.1, h.z + Math.cos(a) * r); arrow.rotation.y = a + Math.PI; arrow.scale.setScalar(0.9 + h.r * 0.35); }
  gauge.material.uniforms.p.value = sim.growth; gauge.material.uniforms.c.value.set(sim.big > 0 ? '#ff7b54' : '#ffc534');
  const sp = Math.hypot(h.vx, h.vz); dir.visible = mode === 'play' && sp > 1; if (dir.visible) { const a = Math.atan2(h.vx, h.vz), r = h.r * 1.26 + 0.34; dir.position.set(h.x + Math.sin(a) * r, 0.1, h.z + Math.cos(a) * r); dir.rotation.y = a + Math.PI; dir.scale.setScalar(0.8 + h.r * 0.4); }
  const bo = sim.items.filter((i) => i.d.bonus && i.state === 0); glints.forEach((g, i) => { const t = (clock + i * 2.3) % 4.6, b = bo[i]; g.visible = !!b && mode === 'play' && t < 0.7; if (g.visible) { const p = b.body.translation(), k = Math.sin(t / 0.7 * Math.PI); g.position.set(p.x, 0.9, p.z); g.quaternion.copy(cam.quaternion); g.rotateZ(t * 1.4); g.scale.setScalar(0.9 * k + 0.01); } });
  // カメラ。始まりは全体を見せてから穴へ寄る
  const L = sim.level, asp = cam.aspect, wide = Math.max(1, 0.62 / asp), e = mode === 'play' ? Math.min(1, Math.max(0, 1 - intro)) : 0, ez = e * e * (3 - 2 * e);
  const k = (10.5 + h.r * 3.4) * Math.min(wide, 1.35), far = Math.max(L.H * 2.75, L.W * 2.9 / Math.min(asp, 1));
  ctarget.set(h.x * 0.82 * ez, 0, THREE.MathUtils.lerp(0.5, h.z * 0.9 - 0.4, ez)); if (dt) look.lerp(ctarget, 1 - Math.exp(-dt * 7)); else look.copy(ctarget);
  const D = THREE.MathUtils.lerp(far, k * 1.35, ez); cam.position.set(look.x, D * 0.84, look.z + D * 0.54); cam.lookAt(look);
  sun.position.set(look.x - 10, 20, look.z - 7); sun.target.position.copy(look);
  renderer.render(scene, cam);
  P.set(h.x, 0, h.z + h.r * 1.32).project(cam); $('tag').style.transform = `translate(${(P.x + 1) / 2 * innerWidth}px,${(1 - P.y) / 2 * innerHeight}px) translate(-50%,2px)`; $('tag').hidden = mode !== 'play' || intro > 0.4;
}
let hs = '';
function hud(force) {
  const t = Math.ceil(tl), key = [t, sim.left, sim.level2, Math.ceil(freeze), Math.ceil(sim.big), Math.ceil(sim.magnet), JSON.stringify(stock)].join(); if (key === hs && !force) return; hs = key;
  $('time').textContent = `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`; $('time').classList.toggle('low', t <= 15 && freeze <= 0); $('time').classList.toggle('ice', freeze > 0);
  $('done').style.width = `${(1 - sim.left / sim.total) * 100}%`; $('size').textContent = sim.level2 + 1;
  $('restn').textContent = sim.left;
  const c = {}; for (const i of sim.items) if (i.state === 0) c[i.d.id] = (c[i.d.id] ?? 0) + 1;
  for (const e of $('chips').children) { const k = c[e.dataset.id] ?? 0, b = e.lastChild; if (b.textContent !== String(k)) b.textContent = k; e.classList.toggle('ok', !k); }
  const left = { big: sim.big, magnet: sim.magnet, freeze }; for (const b of $('tools').children) { const id = b.dataset.t, s = Math.ceil(left[id]); b.classList.toggle('run', s > 0); b.disabled = !stock[id] && s <= 0; b.querySelector('em').textContent = s > 0 ? s : stock[id]; }
}
function pop(text, cls, x, y, z) { P.set(x, y, z).project(cam); const e = document.createElement('b'); e.className = 'pop ' + cls; e.textContent = text; e.style.left = `${(P.x + 1) * 50}%`; e.style.top = `${(1 - P.y) * 50}%`; $('pops').append(e); setTimeout(() => e.remove(), 900); }
let gain = 0, gainT = 0;
function finish(win) {
  mode = 'end'; const L = LEVELS[cur], st = win ? (tl > L.time * 0.35 ? 3 : tl > L.time * 0.15 ? 2 : 1) : 0;
  if (win) { const s = store.get(); s[cur] = Math.max(s[cur] || 0, st); (s.f ??= {})[cur] = 0; store.set(s); snd.clear(); } else { const s = store.get(); s.f ??= {}; s.f[cur] = (s.f[cur] || 0) + 1; store.set(s); snd.lose(); }
  $('rt').textContent = win ? '完食！' : `あと${sim.left}個！`; $('rs').innerHTML = [1, 2, 3].map((i) => `<svg viewBox="0 0 24 24" class="${i <= st ? 'on' : ''}"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21.2l1.4-7L2 9.400l7-.8z"/></svg>`).join('');
  $('rd').textContent = win ? `${sim.total}個ぜんぶ、${Math.round(sim.time)}秒　${sim.score.toLocaleString()}点` : `${sim.total - sim.left}個食べて${sim.score.toLocaleString()}点`;
  $('next').hidden = !win || cur + 1 >= LEVELS.length; $('more').hidden = win; setTimeout(() => { if (mode === 'end') show('result'); }, win ? 900 : 300);
}
function tickGame(dt) {
  if (intro > 0) { intro -= dt; if (intro > 0.45) return; }
  let x = input.x, z = input.z; const kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), kz = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0); if (kx || kz) { x = kx; z = kz; $('hint').hidden = true; }
  acc = Math.min(acc + dt, DT * 4);
  while (acc >= DT) { acc -= DT; if (mode === 'play') { if (freeze > 0) freeze -= DT; else tl -= DT; } sim.step(x, z); if (sim.blocked) blockedT += DT; else blockedT = 0; }
  for (const e of sim.events) {
    if (e.t === 'eat') { snd.eat(e.it.d.pts); gain += e.it.d.pts; if (e.it.d.pts > 20) shake = 1; }
    else if (e.t === 'bonus') { snd.bonus(); shake = 1; navigator.userActivation?.hasBeenActive && navigator.vibrate?.([30, 40, 60]); pop(e.it.d.bonus === 'can' ? '猫缶！ 穴サイズ+1' : 'スティック！ 12秒でっかく', 'big', sim.hole.x, 0, sim.hole.z - sim.hole.r * 1.6); }
    else { snd.grow(); shake = 1; pop('大きくなった！', 'big', sim.hole.x, 0, sim.hole.z - sim.hole.r * 1.6); navigator.userActivation?.hasBeenActive && navigator.vibrate?.(30); }
  } sim.events.length = 0; gainT -= dt;
  if (gain && gainT <= 0) { pop('+' + gain, '', sim.hole.x + sim.hole.r, 0.5, sim.hole.z - sim.hole.r); gain = 0; gainT = 0.16; }
  if (blockedT > 0.5) { blockedT = -1.5; pop('まだ入らない', 'no', sim.hole.x, 0, sim.hole.z + sim.hole.r * 1.8); }
  if (mode !== 'play') return;
  if (tl <= 10 && Math.ceil(tl) !== lastTick) { lastTick = Math.ceil(tl); snd.tick(); }
  hud(); if (sim.left === 0) finish(true); else if (tl <= 0) { tl = 0; hud(); finish(false); }
}
let prev = 0; function loop(t) { const dt = Math.min(0.05, (t - prev) / 1000 || 0); prev = t; if (sim) { if (mode !== 'title' && mode !== 'pause') tickGame(dt); draw(dt); } requestAnimationFrame(loop); }
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, w * h > 700000 ? 1.75 : 2)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
let lastW = innerWidth; addEventListener('resize', () => { resize(); if (Math.abs(innerWidth - lastW) > lastW * 0.2) pause(); lastW = innerWidth; }); // 折りたたみの開閉や回転では、時間が減らないよう一時停止
const pad = $('view');
pad.addEventListener('pointerdown', (e) => { if (mode !== 'play') return; snd.unlock(); input.id = e.pointerId; input.ox = e.clientX; input.oy = e.clientY; try { pad.setPointerCapture(e.pointerId); } catch {} $('hint').hidden = true; const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; $('knob').style.transform = ''; });
pad.addEventListener('pointermove', (e) => { if (e.pointerId !== input.id) return; let x = e.clientX - input.ox, y = e.clientY - input.oy; const d = Math.hypot(x, y), R = 52;
  if (d > R) { input.ox += x * (1 - R / d); input.oy += y * (1 - R / d); x *= R / d; y *= R / d; $('stick').style.left = input.ox + 'px'; $('stick').style.top = input.oy + 'px'; }
  input.x = x / R; input.z = y / R; $('knob').style.transform = `translate(${x}px,${y}px)`; });
const up = (e) => { if (e.pointerId !== input.id) return; input.id = null; input.x = input.z = 0; $('stick').hidden = true; }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
addEventListener('keydown', (e) => { keys[e.key] = true; if (e.key.startsWith('Arrow') && mode === 'play') e.preventDefault(); }); addEventListener('keyup', (e) => { keys[e.key] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.addEventListener('visibilitychange', () => { prev = performance.now(); if (document.hidden) pause(); });
document.addEventListener('gesturestart', (e) => e.preventDefault());
function title() { mode = 'title'; $('hud').hidden = true; $('hint').hidden = true; $('stick').hidden = true; const s = store.get();
  $('list').innerHTML = LEVELS.map((L, i) => `<button data-n="${i}" class="${L.boss ? 'boss' : ''}" aria-label="${i + 1}面 ${L.name}"><b>${i + 1}</b><em>${[1, 2, 3].map((k) => `<i class="${k <= (s[i] || 0) ? 'on' : ''}"></i>`).join('')}</em></button>`).join(''); show('title'); }
$('list').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) start(+b.dataset.n); });
$('next').onclick = () => start(cur + 1); $('again').onclick = () => start(cur); $('home').onclick = () => { load(cur); title(); };
$('more').onclick = () => { tl = 30; mode = 'play'; input.x = input.z = 0; show(null); };
$('quit').onclick = () => { load(cur); title(); };
const pause = () => { if (mode !== 'play') return; mode = 'pause'; up({ pointerId: input.id }); show('pause'); };
$('stop').onclick = pause; $('back').onclick = () => { mode = 'play'; show(null); }; $('redo').onclick = () => start(cur);
$('tools').innerHTML = tools.map((t) => `<button data-t="${t.id}" style="--on:${t.on}">${$('i-' + t.id).innerHTML}<span>${t.name}</span><em>1</em></button>`).join('');
$('tools').addEventListener('click', (e) => { const b = e.target.closest('button'), t = tools.find((q) => q.id === b?.dataset.t); if (!t || mode !== 'play' || !stock[t.id]) return; stock[t.id]--; if (t.id === 'freeze') freeze = t.sec; else sim[t.id] = Math.max(sim[t.id], t.sec); snd.grow(); shake = 1; hud(true); });
// 残りの内訳は普段たたんでおく。開閉は端末に覚えさせる(l)
const list = (open) => { $('chips').hidden = !open; $('rest').setAttribute('aria-expanded', open); };
$('rest').onclick = () => { const s = store.get(); s.l = !s.l; store.set(s); list(s.l); }; list(!!store.get().l);
$('snd').onclick = () => { const o = snd.toggle(); $('snd').textContent = o ? '音：あり' : '音：なし'; };
initPhysics().then(() => { resize(); load(0); title(); $('wait').remove(); requestAnimationFrame(loop); if (location.hash === '#check') document.body.innerHTML = '<h2>' + LEVELS.map(print).reduce((a, b) => (Math.imul(a, 33) + b) | 0, 5) + '</h2>'; window.__neko = { print: () => LEVELS.map(print).join(), get sim() { return sim; }, get mode() { return mode; }, input, get info() { return renderer.info.render; }, get tl() { return tl; }, set tl(v) { tl = v; } }; })
  .catch((e) => { $('wait').textContent = '読み込めませんでした：' + e.message; });
