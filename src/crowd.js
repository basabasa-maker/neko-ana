// 大量の食べ物を軽く描く。画面の外は描かず、画面で小さい物ほど粗い形に切り替える
import * as THREE from 'three';
import { ITEMS } from './items.js';
import { glossGeometry } from './gloss.js';
const QS = [0.9, 0.55, 0.32, 0.18], LIM = [58, 24, 11]; // 細かさと、切り替える大きさ(画面上の半径。CSSピクセル)
const MAX = 1e6;
const cache = {}; export const geometry = (id, k = 1) => (cache[id + k] ??= glossGeometry(id, QS[k]));
export class Crowd {
  // groups = { 食べ物id: 個数 }
  constructor(scene, mat, groups) {
    this.scene = scene; this.g = []; this.sp = new THREE.Sphere(); this.fr = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.tri = 0; this.ease = 1;
    for (const id in groups) this.g.push({ id, d: ITEMS[id], n: groups[id], ms: QS.map(() => null), c: [0, 0, 0, 0] });
    this.mat = mat;
  }
  mesh(g, k) {
    if (g.ms[k]) return g.ms[k]; const m = g.ms[k] = new THREE.InstancedMesh(geometry(g.id, k), this.mat, g.n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m); return m;
  }
  begin(cam, h, detail = 1) { this.cam = cam.position; this.px = h / 2 / Math.tan(cam.fov * Math.PI / 360) * detail * this.ease; cam.updateMatrixWorld(); this.fr.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const g of this.g) g.c.fill(0); }
  // 1個ぶん。位置x,y,zと行列M。s=縮み
  add(g, x, y, z, M, s = 1) {
    const r = Math.max(g.d.reach, g.d.half) * s; this.sp.center.set(x, y, z); this.sp.radius = r * 1.25 + 1.2; if (!this.fr.intersectsSphere(this.sp)) return;
    const c = this.cam, p = r / Math.hypot(x - c.x, y - c.y, z - c.z) * this.px, k = p > LIM[0] ? 0 : p > LIM[1] ? 1 : p > LIM[2] ? 2 : 3;
    M.toArray(this.mesh(g, k).instanceMatrix.array, g.c[k]++ * 16);
  }
  end() { this.tri = 0; for (const g of this.g) for (let k = 0; k < 4; k++) { const m = g.ms[k]; if (!m) continue; m.count = g.c[k]; m.visible = g.c[k] > 0; if (m.visible) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, g.c[k] * 16); m.instanceMatrix.needsUpdate = true; this.tri += m.geometry.index.count / 3 * g.c[k]; } }
    // 描く面の数が上限を超えたら、少しずつ粗い形へ寄せる。余裕ができたら戻す
    if (this.tri > MAX) this.ease = Math.max(0.3, this.ease * 0.96); else if (this.tri < MAX * 0.7) this.ease = Math.min(1, this.ease * 1.01); }
  dispose() { for (const g of this.g) for (const m of g.ms) if (m) { this.scene.remove(m); m.dispose(); } }
}
