// Cảnh 3D dùng chung: renderer, sân đình, nhân vật tò he. Low-poly, không bóng thật (máy yếu vẫn mượt).
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Fog, Color, Group, Mesh,
  MeshStandardMaterial, MeshBasicMaterial, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry,
  PlaneGeometry, TorusGeometry, IcosahedronGeometry, CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace,
  DoubleSide, Vector3, BufferGeometry, Float32BufferAttribute
} from '../vendor/three.min.js';

export const COLORS = [
  { id: 0, hex: '#d8452f', ten: 'Đỏ son' },
  { id: 1, hex: '#f0a92e', ten: 'Vàng nghệ' },
  { id: 2, hex: '#4f9d3a', ten: 'Xanh mạ' },
  { id: 3, hex: '#2f6fb8', ten: 'Xanh lam' },
  { id: 4, hex: '#8b5bb5', ten: 'Tím hoa cà' },
  { id: 5, hex: '#e07aa0', ten: 'Hồng sen' },
];

// Vân đất sét: lốm đốm vết ngón tay rất nhẹ, dùng chung mọi vật liệu (rẻ, không tốn máy)
const clayTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) {
    const r = 1 + Math.random() * 4, a = Math.random() * 0.045;
    x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${a})`;
    x.beginPath(); x.ellipse(Math.random() * 128, Math.random() * 128, r, r * (0.4 + Math.random() * 0.6), Math.random() * 3, 0, 7); x.fill();
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = 1000; return t; // 1000 = RepeatWrapping
})();
const mats = new Map();
// plain = mặt rộng (biển, cát, đồi): không dán vân để khỏi loang lổ
export function mat(hex, rough = 0.85, plain = false) {
  const k = hex + rough + plain;
  if (!mats.has(k)) mats.set(k, new MeshStandardMaterial({ color: new Color(hex), roughness: Math.max(0.78, rough), metalness: 0, map: plain ? null : clayTex }));
  return mats.get(k);
}
const G = {
  sph: new SphereGeometry(1, 16, 12), sphLo: new SphereGeometry(1, 10, 8),
  cyl: new CylinderGeometry(1, 1, 1, 12), box: new BoxGeometry(1, 1, 1), cone: new ConeGeometry(1, 1, 14),
};
function m(geo, hex, s, p, rough) {
  const o = new Mesh(geo, mat(hex, rough));
  if (s) Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
  if (p) o.position.set(...p);
  return o;
}

export class Stage {
  constructor(el) {
    this.el = el;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.r = new WebGLRenderer({ antialias: dpr < 1.5, powerPreference: 'low-power' });
    this.r.setPixelRatio(dpr);
    this.r.outputColorSpace = SRGBColorSpace;
    el.appendChild(this.r.domElement);
    this.scene = new Scene();
    this.scene.background = new Color('#7fd3d6');
    this.scene.fog = new Fog('#7fd3d6', 38, 90);
    this.cam = new PerspectiveCamera(42, 1, 0.1, 160);
    this.scene.add(new HemisphereLight('#fffaf0', '#7a9a6a', 1.9));
    const sun = new DirectionalLight('#fff3dc', 1.5); sun.position.set(-5, 10, 7); this.scene.add(sun);
    this.world = buildIsland(); this.scene.add(this.world);
    this.water = this.world.userData.water;
    this.layer = new Group(); this.scene.add(this.layer);
    this.frameFns = new Set();
    this.last = performance.now();
    this.fps = 60; this._fc = 0; this._ft = this.last;
    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    const loop = (t) => {
      requestAnimationFrame(loop);
      if (document.hidden) return;
      const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
      for (const f of this.frameFns) f(dt, t / 1000);
      this.declutter(dt);
      if (this.water) this.water(t / 1000);
      this.r.render(this.scene, this.cam);
      this._fc++; if (t - this._ft > 1000) { this.fps = this._fc; this._fc = 0; this._ft = t; }
    };
    requestAnimationFrame(loop);
  }
  resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
    this.r.setSize(w, h, false);
    this.r.domElement.style.width = w + 'px'; this.r.domElement.style.height = h + 'px';
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    if (this.onResize) this.onResize();
  }
  // DÀN NHÃN TÊN (G13 tái phạm 3 lần, sửa tận gốc 12/12): mọi nhãn tên được chiếu lên màn,
  // nhãn nào đè nhãn khác thì đẩy lên trên, nhãn nào thò ra mép màn thì kéo vào trong. Áp cho MỌI trò.
  declutter(dt) {
    const tags = [];
    this.layer.traverseVisible(o => { if (o.userData.tag) tags.push(o); });
    if (!tags.length) return;
    this.cam.updateMatrixWorld();
    const P = this.cam.projectionMatrix.elements, sx = P[0], sy = P[5];
    const v = this._v || (this._v = new Vector3());
    const items = tags.map(s => {
      s.getWorldPosition(v).project(this.cam);
      const w = 0.21 * sx * (s.userData.wf || 1) * Math.abs(s.scale.x / 0.21), h = 0.0525 * sy * Math.abs(s.scale.y / 0.0525) * 0.8;
      return { s, x: v.x, y: v.y, w, h, nx: v.x, ny: v.y, ok: v.z < 1 };
    }).filter(i => i.ok).sort((a, b) => a.y - b.y);
    const placed = [];
    for (const it of items) {
      // kéo vào trong mép trái/phải
      it.nx = Math.max(-1 + it.w / 2 + 0.01, Math.min(1 - it.w / 2 - 0.01, it.x));
      for (let guard = 0; guard < 12; guard++) {
        const hit = placed.find(p => Math.abs(p.nx - it.nx) < (p.w + it.w) / 2 && Math.abs(p.ny - it.ny) < (p.h + it.h) / 2);
        if (!hit) break;
        it.ny = hit.ny + (hit.h + it.h) / 2 + 0.004;
      }
      placed.push(it);
      const s = it.s, k = Math.min(1, dt * 10);
      const cx = 0.5 - (it.nx - it.x) / (0.21 * sx * Math.abs(s.scale.x / 0.21)), cy = 0.5 - (it.ny - it.y) / (0.0525 * sy * Math.abs(s.scale.y / 0.0525));
      s.center.x += (cx - s.center.x) * k; s.center.y += (cy - s.center.y) * k;
    }
  }
  clear() { this.frameFns.clear(); while (this.layer.children.length) this.layer.remove(this.layer.children[0]); this.onResize = null; }
  // Đặt camera sao cho bề ngang halfW (tại điểm nhìn) vừa khung, nhìn từ hướng dir (đã chuẩn hoá phần y riêng)
  fit(target, halfW, halfH, elev = 0.35, yaw = 0) {
    const vf = this.cam.fov * Math.PI / 180;
    const hf = 2 * Math.atan(Math.tan(vf / 2) * this.cam.aspect);
    const d = Math.max(halfW / Math.tan(hf / 2), halfH / Math.tan(vf / 2)) * 1.08;
    const dir = new Vector3(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev));
    this.cam.position.copy(target).addScaledVector(dir, d);
    this.cam.lookAt(target);
  }
}

// ĐẢO TÍ HON NẶN ĐẤT SÉT: bãi cát trắng ở giữa làm sân chơi, đồi cỏ ruộng bậc thang phía sau,
// nhà sàn, nhà rông mái tranh, dừa, thuyền, nước biển xanh ngọc. Thiết kế riêng, khối tròn mềm.
export const ISLAND = { rx: 15, rz: 14 };
export function palm(s = 1, lean = 0.15) {
  const t = new Group();
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const seg = m(G.cyl, i % 2 ? '#9a6b43' : '#8a5d38', [0.16 * s * (1 - i * 0.08), 0.5 * s, 0.16 * s * (1 - i * 0.08)], [Math.sin(lean * i) * i * 0.18 * s, (0.25 + i * 0.48) * s, 0]);
    seg.rotation.z = -lean * i * 0.5; t.add(seg);
  }
  const top = new Group(); top.position.set(Math.sin(lean * segs) * segs * 0.18 * s, segs * 0.48 * s + 0.1 * s, 0); t.add(top);
  for (let k = 0; k < 7; k++) {
    const leaf = m(G.sphLo, k % 2 ? '#4fae45' : '#3d9a3c', [0.9 * s, 0.07 * s, 0.24 * s]);
    const a = (k / 7) * Math.PI * 2; leaf.position.set(Math.cos(a) * 0.62 * s, -0.12 * s, Math.sin(a) * 0.62 * s);
    leaf.rotation.y = -a; leaf.rotation.z = -0.45; top.add(leaf);
  }
  top.add(m(G.sph, '#6d4a2a', 0.13 * s, [0.12 * s, -0.12 * s, 0]));
  top.add(m(G.sph, '#6d4a2a', 0.13 * s, [-0.08 * s, -0.14 * s, 0.1 * s]));
  return t;
}
function stiltHouse(roof = '#b07a45', wall = '#c9925b') {
  const h = new Group();
  for (const x of [-0.8, 0.8]) for (const z of [-0.55, 0.55]) h.add(m(G.cyl, '#6b4528', [0.08, 0.9, 0.08], [x, 0.45, z]));
  h.add(m(G.box, '#8a5a33', [1.9, 0.12, 1.4], [0, 0.95, 0]));
  h.add(m(G.box, wall, [1.6, 0.8, 1.1], [0, 1.4, 0]));
  h.add(m(G.box, '#5a3a22', [0.32, 0.5, 0.04], [0, 1.3, 0.56]));
  const r1 = m(G.box, roof, [2.1, 0.12, 0.95], [0, 2.05, 0.36]); r1.rotation.x = 0.62; h.add(r1);
  const r2 = m(G.box, roof, [2.1, 0.12, 0.95], [0, 2.05, -0.36]); r2.rotation.x = -0.62; h.add(r2);
  const st = m(G.box, '#8a5a33', [0.3, 0.06, 0.8], [0, 0.48, 0.95]); st.rotation.x = 0.75; h.add(st);
  return h;
}
function buildIsland() {
  const g = new Group();
  const { rx, rz } = ISLAND;
  // biển: nền sâu + vùng nước nông quanh đảo + viền bọt
  const sea = new Mesh(new PlaneGeometry(400, 400), mat('#2fb7c0', 0.8, true)); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.42; g.add(sea);
  const shallow = new Mesh(new CylinderGeometry(1, 1, 0.1, 48), mat('#6fdcd2', 0.8, true)); shallow.scale.set(rx + 3.2, 1, rz + 3.2); shallow.position.y = -0.42; g.add(shallow);
  const foam = new Mesh(new TorusGeometry(1, 0.012, 6, 64), mat('#f4fbf8', 0.9)); foam.rotation.x = Math.PI / 2; foam.scale.set(rx + 0.55, rz + 0.55, 1); foam.position.y = -0.34; g.add(foam);
  // thân đảo: lớp đất nâu dưới, lớp cát trắng trên (mép bo tròn như đất nặn)
  const dirt = new Mesh(new CylinderGeometry(1, 0.94, 0.5, 48), mat('#b98a5a', 0.95, true)); dirt.scale.set(rx, 1, rz); dirt.position.y = -0.33; g.add(dirt);
  const sand = new Mesh(new CylinderGeometry(1, 1, 0.16, 48), mat('#f7efdc', 0.95, true)); sand.scale.set(rx, 1, rz); sand.position.y = -0.08; g.add(sand);
  const rim = new Mesh(new TorusGeometry(1, 0.08, 8, 64), mat('#f7efdc', 0.95, true)); rim.rotation.x = Math.PI / 2; rim.scale.set(rx, rz, 1); rim.position.y = -0.08; g.add(rim);
  // đồi cỏ phía sau + ruộng bậc thang
  const hill = new Group(); hill.position.set(1, 0, -12.2); g.add(hill);
  [[8.5, 2.6, 0.5, '#5fb246'], [6.6, 2.0, 1.0, '#6cc04f'], [4.8, 1.5, 1.5, '#5fb246'], [3.0, 1.0, 2.0, '#79c95a']].forEach(([w, d, y, c]) => {
    const t = new Mesh(new CylinderGeometry(1, 1.04, 0.5, 32), mat(c, 0.95, true)); t.scale.set(w, 1, d); t.position.y = y - 0.25; hill.add(t);
  });
  for (let i = 0; i < 12; i++) hill.add(m(G.box, '#4c9a3a', [0.5, 0.1, 0.06], [-6 + i * 1.05, 0.52, 1.95], 0.95));
  for (let i = 0; i < 9; i++) hill.add(m(G.box, '#5aa944', [0.5, 0.1, 0.06], [-4.3 + i * 1.05, 1.02, 1.45], 0.95));
  // nhà sàn trên đồi
  [[-4.5, 0.75, -12.5, '#b07a45'], [-1.2, 1.25, -12.8, '#9a6a3f'], [3.6, 0.75, -12.2, '#b5804a'], [6.8, 0.25, -11, '#a8743f']].forEach(([x, y, z, r], i) => {
    const h = stiltHouse(r); h.position.set(x, y, z); h.rotation.y = (i - 1.5) * 0.15; h.scale.setScalar(0.85); g.add(h);
  });
  // nhà rông mái tranh nhọn bên trái
  const rong = new Group(); rong.position.set(-10.2, 0, -6.5); g.add(rong);
  for (const x of [-0.9, 0.9]) for (const z of [-0.9, 0.9]) rong.add(m(G.cyl, '#6b4528', [0.1, 1.1, 0.1], [x, 0.55, z]));
  rong.add(m(G.cyl, '#8a5a33', [1.3, 0.14, 1.3], [0, 1.15, 0]));
  rong.add(m(G.cyl, '#c48f55', [1.05, 0.9, 1.05], [0, 1.65, 0]));
  rong.add(m(G.cone, '#d9b26f', [1.9, 3.8, 1.9], [0, 4.0, 0], 0.98));
  rong.add(m(G.cone, '#c79c58', [1.95, 0.5, 1.95], [0, 2.3, 0], 0.98));
  // chòi lá + bếp lửa bên phải
  const choi = new Group(); choi.position.set(10.4, 0, -4.5); g.add(choi);
  for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) choi.add(m(G.cyl, '#6b4528', [0.06, 1.3, 0.06], [x, 0.65, z]));
  choi.add(m(G.cone, '#b9925a', [1.25, 0.8, 1.25], [0, 1.6, 0]));
  const fire = new Group(); fire.position.set(9.2, 0, -2.2); g.add(fire);
  for (let i = 0; i < 6; i++) { const s = m(G.sphLo, '#8f8a86', 0.16, [Math.cos(i) * 0.32, 0.06, Math.sin(i) * 0.32]); fire.add(s); }
  const flame = m(G.cone, '#ff8a2a', [0.16, 0.42, 0.16], [0, 0.25, 0], 0.6); fire.add(flame);
  const flame2 = m(G.cone, '#ffd24a', [0.09, 0.26, 0.09], [0, 0.2, 0.02], 0.6); fire.add(flame2);
  // hàng dừa quanh mép + bụi cây
  const palms = [[-12.5, 2, 1.1, 0.2], [-13.2, -1.5, 1.2, -0.15], [12.6, 1.5, 1.05, 0.22], [13, 4.8, 1.2, -0.2], [-11, 7.5, 1, 0.25],
    [10.8, 8.2, 1.1, -0.2], [-7.8, -10.4, 1.25, 0.1], [9.5, -9.6, 1.2, -0.1], [-13.5, -5.5, 1.05, 0.15], [5.5, 11.8, 0.95, 0.25], [-4.5, 12, 1.0, -0.2]];
  palms.forEach(([x, z, s, l]) => { const p = palm(s, l); p.position.set(x, 0, z); p.rotation.y = Math.atan2(x, z); g.add(p); });
  [[-12, 5, 0.6], [12.5, -1.5, 0.55], [-9.5, 9.8, 0.5], [8, 10.6, 0.55], [-13.4, -3, 0.45]].forEach(([x, z, s]) => {
    g.add(m(G.sphLo, '#4fa847', [s * 1.4, s, s * 1.3], [x, s * 0.6, z])); g.add(m(G.sphLo, '#5bb84f', [s, s * 0.8, s], [x + s, s * 0.5, z + 0.3]));
  });
  // đá xám ven bờ
  [[-14, 4, 0.5], [14.3, -3, 0.6], [-6, 13.5, 0.4], [7, 13, 0.45]].forEach(([x, z, s]) => g.add(m(G.sphLo, '#8f9196', [s * 1.3, s * 0.8, s], [x, -0.1, z])));
  // thuyền nan neo quanh đảo (dập dềnh)
  const boats = [];
  [[-17.5, 3, 0.4], [17.8, -2, -0.6], [-15, -12, 1.2], [16, 10, 2.4]].forEach(([x, z, r]) => {
    const b = new Group(); b.position.set(x, -0.38, z); b.rotation.y = r;
    b.add(m(G.sphLo, '#8a5a33', [1.3, 0.28, 0.42])); b.add(m(G.sphLo, '#a5703f', [1.15, 0.2, 0.33], [0, 0.07, 0]));
    g.add(b); boats.push(b);
  });
  // cờ hội ngũ sắc ở hai góc sân cát
  const flagCols = ['#d8452f', '#f0a92e', '#2f6fb8', '#ffffff', '#4f9d3a'];
  for (const x of [-8.6, 8.6]) {
    g.add(m(G.cyl, '#7a5a3a', [0.07, 4.2, 0.07], [x, 2.1, -8.2]));
    flagCols.forEach((c, i) => g.add(m(G.box, c, [0.04, 0.22, 0.9], [x, 3.95 - i * 0.22, -7.7])));
  }
  g.userData.water = (t) => {
    foam.scale.set(rx + 0.55 + Math.sin(t * 1.3) * 0.12, rz + 0.55 + Math.sin(t * 1.3) * 0.12, 1);
    boats.forEach((b, i) => { b.position.y = -0.38 + Math.sin(t * 1.6 + i * 2) * 0.04; b.rotation.z = Math.sin(t * 1.2 + i) * 0.05; });
    flame.scale.set(0.16, 0.42 + Math.sin(t * 13) * 0.06, 0.16);
  };
  return g;
}

// Nhãn tên trên đầu
export function nameTag(text, hex = '#3a2618', big = false) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.font = `700 ${big ? 34 : 30}px "Be Vietnam Pro", system-ui, sans-serif`;
  const w = Math.min(244, x.measureText(text).width + 28);
  x.fillStyle = 'rgba(255,250,240,0.92)'; roundRect(x, 128 - w / 2, 8, w, 48, 22); x.fill();
  x.lineWidth = 4; x.strokeStyle = hex; x.stroke();
  x.fillStyle = '#3a2618'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 33, 230);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  // cỡ chữ cố định trên màn (không phình to khi lại gần camera)
  const s = new Sprite(new SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false }));
  s.scale.set(0.21, 0.0525, 1); s.renderOrder = 10;
  s.userData.tag = true; s.userData.wf = (w + 8) / 256; // bề ngang thật của khung chữ (để dàn nhãn khỏi đè)
  return s;
}
export function roundRect(x, a, b, w, h, r) {
  x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
  x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
}

const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(40,25,10,0.45)'); gr.addColorStop(1, 'rgba(40,25,10,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new CanvasTexture(c);
})();
export function blobShadow(r = 0.55) {
  const s = new Mesh(new PlaneGeometry(r * 2, r * 2), new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  s.rotation.x = -Math.PI / 2; s.position.y = 0.015; return s;
}

// Nhân vật kiểu tò he (tượng bột màu): thân chuông, đầu tròn, má hồng, mỗi màu một kiểu đầu
const SKIN = '#f4d2ad';
export function makeToHe(colorId, name) {
  const col = COLORS[colorId % 6].hex;
  const root = new Group();
  const body = new Group(); root.add(body);
  // thân áo chuông + yếm + thắt lưng
  const torso = new Mesh(new CylinderGeometry(0.2, 0.36, 0.62, 14), mat(col, 0.45)); torso.position.y = 0.43; body.add(torso);
  body.add(m(G.cyl, '#f6e7c8', [0.205, 0.05, 0.205], [0, 0.75, 0], 0.5));
  const belt = new Mesh(new TorusGeometry(0.3, 0.035, 6, 18), mat('#f2c14e', 0.4)); belt.rotation.x = Math.PI / 2; belt.position.y = 0.4; belt.scale.set(0.95, 0.95, 1); body.add(belt);
  // chân
  const feet = new Group(); body.add(feet);
  feet.add(m(G.sph, '#3a2618', [0.09, 0.07, 0.13], [-0.12, 0.07, 0.03]));
  feet.add(m(G.sph, '#3a2618', [0.09, 0.07, 0.13], [0.12, 0.07, 0.03]));
  // đầu
  const head = new Group(); head.position.y = 1.02; body.add(head);
  head.add(m(G.sph, SKIN, 0.27, [0, 0, 0], 0.5));
  head.add(m(G.sph, '#2a1a12', 0.032, [-0.09, 0.02, 0.245], 0.3));
  head.add(m(G.sph, '#2a1a12', 0.032, [0.09, 0.02, 0.245], 0.3));
  head.add(m(G.sph, '#f08a8a', [0.05, 0.03, 0.02], [-0.155, -0.06, 0.215], 0.6));
  head.add(m(G.sph, '#f08a8a', [0.05, 0.03, 0.02], [0.155, -0.06, 0.215], 0.6));
  head.add(m(G.sph, '#c8402f', [0.035, 0.018, 0.02], [0, -0.1, 0.25], 0.5));
  // tóc
  const hair = m(G.sph, '#24170f', [0.285, 0.27, 0.285], [0, 0.04, -0.03], 0.6); head.add(hair);
  const kieu = colorId % 6;
  if (kieu === 0 || kieu === 3) { // nón lá
    const non = new Mesh(new ConeGeometry(0.5, 0.3, 18), mat('#e9d39a', 0.8)); non.position.y = 0.3; head.add(non);
  } else if (kieu === 1 || kieu === 4) { // khăn vấn
    const khan = new Mesh(new TorusGeometry(0.25, 0.075, 8, 20), mat(kieu === 1 ? '#7a2c1f' : '#2f4f8a', 0.6));
    khan.rotation.x = Math.PI / 2 - 0.25; khan.position.set(0, 0.14, -0.02); head.add(khan);
  } else if (kieu === 2) { // tóc trái đào
    head.add(m(G.sph, '#24170f', [0.09, 0.12, 0.09], [0, 0.31, 0.06], 0.6));
  } else { // búi tó + trâm
    head.add(m(G.sph, '#24170f', 0.11, [0, 0.2, -0.2], 0.6));
    const tram = m(G.cyl, '#f2c14e', [0.012, 0.3, 0.012], [0, 0.22, -0.2]); tram.rotation.z = 1.2; head.add(tram);
  }
  // tay: khớp vai để xoay
  const arm = (sx) => {
    const piv = new Group(); piv.position.set(sx * 0.24, 0.68, 0);
    const a = m(G.cyl, col, [0.06, 0.34, 0.06], [0, -0.17, 0], 0.45); piv.add(a);
    piv.add(m(G.sph, SKIN, 0.065, [0, -0.36, 0]));
    piv.rotation.z = sx * 0.25;
    body.add(piv); return piv;
  };
  const armL = arm(-1), armR = arm(1);
  const sh = blobShadow(0.5); root.add(sh);
  let tag = null;
  if (name) { tag = nameTag(name, col); tag.position.y = 1.72; root.add(tag); }
  return { root, body, head, armL, armR, feet, torso, tag, shadow: sh, color: col };
}

// Bao bố (bao tải gai) trùm thân dưới
export function addSack(ch) {
  const sack = new Mesh(new CylinderGeometry(0.34, 0.38, 0.62, 12, 1, true), mat('#c9a467', 0.95));
  sack.position.y = 0.34; ch.body.add(sack);
  const rim = new Mesh(new TorusGeometry(0.34, 0.04, 6, 16), mat('#b18d52', 0.95)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.65; ch.body.add(rim);
  const bottom = m(G.sph, '#c9a467', [0.38, 0.1, 0.38], [0, 0.04, 0], 0.95); ch.body.add(bottom);
  ch.feet.visible = false;
  ch.armL.rotation.set(-0.3, 0, -0.55); ch.armR.rotation.set(-0.3, 0, 0.55);
  return sack;
}
