// 床。鮮やかな市松の地面と、まわりの縁
import * as THREE from 'three';
const C = [['#5da024', '#66ac2a', '#3f7d1a', '#fff3dc'], ['#d8862c', '#e09236', '#a8601a', '#fff3dc'], ['#1590b8', '#1d9cc4', '#0c6a94', '#ffffff'], ['#14927e', '#1b9f8a', '#0c6a5c', '#fff3dc'], ['#7a58c8', '#8563d2', '#553a98', '#fff3dc']];
export const FLOORS = C.length;
export function ground(W, H, i, holed = (m) => m) {
  const [a, b, out, edge] = C[i], g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 256, 256); x.fillStyle = b; x.fillRect(0, 0, 128, 128); x.fillRect(128, 128, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; const cell = Math.max(5, W / 3); t.repeat.set(W * 2 / cell, H * 2 / cell);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, H * 2).rotateX(-Math.PI / 2), holed(new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, envMapIntensity: 0.6 })));
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(W * 14, H * 14).rotateX(-Math.PI / 2), holed(new THREE.MeshStandardMaterial({ color: out, roughness: 0.95, envMapIntensity: 0.6 }))); sea.position.y = -0.03; top.receiveShadow = sea.receiveShadow = true; g.add(sea, top);
  const m = new THREE.MeshPhysicalMaterial({ color: edge, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.2 }), k = 0.5 + W * 0.02, bar = (w, d, px, pz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, k * 1.1, d), m); o.position.set(px, k * 0.5, pz); o.castShadow = o.receiveShadow = true; g.add(o); };
  bar(W * 2 + k * 2, k, 0, -H - k / 2); bar(W * 2 + k * 2, k, 0, H + k / 2); bar(k, H * 2, -W - k / 2, 0); bar(k, H * 2, W + k / 2, 0); g.userData.out = new THREE.Color(out); return g;
}
