// Cảnh 3D dùng chung: renderer, sân đình, nhân vật tò he. Low-poly, không bóng thật (máy yếu vẫn mượt).
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Fog, Color, Group, Mesh,
  MeshStandardMaterial, MeshBasicMaterial, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry,
  PlaneGeometry, TorusGeometry, IcosahedronGeometry, CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace,
  DoubleSide, Vector3, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial,
  MeshToonMaterial, DataTexture, RedFormat, NearestFilter
} from '../vendor/three.min.js';
import { buildNV, nvReady, loadNV, preNV, postNV } from './nhanvat.js?v=61cdf7f9';
import { buildHoi, groundTex, tm } from './hoi.js?v=61cdf7f9';
export { loadNV, nvReady };

export const COLORS = [
  { id: 0, hex: '#d8452f', ten: 'Đỏ son' },
  { id: 1, hex: '#f0a92e', ten: 'Vàng nghệ' },
  { id: 2, hex: '#4f9d3a', ten: 'Xanh mạ' },
  { id: 3, hex: '#2f6fb8', ten: 'Xanh lam' },
  { id: 4, hex: '#8b5bb5', ten: 'Tím hoa cà' },
  { id: 5, hex: '#e07aa0', ten: 'Hồng sen' },
];

// CHẤT LƯỢNG ĐỒ HOẠ (12/12 nâng cấp): 'cao' = bóng đổ thật + vân nổi; máy yếu tự hạ 'vua' (lưu lại cho lần sau).
// Thêm ?dh=vua vào link để ép bản nhẹ khi thử.
const QK = 'hl-dohoa';
const QP = new URLSearchParams(location.search).get('dh');
export const GFX = { q: QP || localStorage.getItem(QK) || 'cao', forced: !!QP };
// CHỦ ĐỀ MÙA (anh Long 12/12): Noel tự bật 1/12–6/1, ngoài mùa tự tắt. Ép bằng ?tm=noel hoặc ?tm=thuong.
const TM = new URLSearchParams(location.search).get('tm');
const _d = new Date(), _md = (_d.getMonth() + 1) * 100 + _d.getDate();
export const NOEL = TM ? TM === 'noel' : (_md >= 1201 || _md <= 106);
if (NOEL) document.documentElement.classList.add('noel');

// KIỂU HOẠT HÌNH TƯƠI BÓNG (anh Long 12/12 "Đổi đi", bỏ hẳn đất sét): vật liệu toon 3 nấc sáng,
// màu tươi, mặt trơn bóng; không vân, không méo mép → nhẹ máy hơn hẳn bản đất sét.
const toonG = (() => { const t = new DataTexture(new Uint8Array([150, 215, 255]), 3, 1, RedFormat); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; })();
const mats = new Map();
// rough/plain giữ chữ ký cũ cho các trò; plain = mặt rộng (biển, cát) dùng nấc mềm hơn
export function mat(hex, rough = 0.85, plain = false) {
  const k = hex + plain;
  if (!mats.has(k)) mats.set(k, new MeshToonMaterial({ color: new Color(hex), gradientMap: toonG }));
  return mats.get(k);
}// Trời chiều: xanh ngọc trên đỉnh, vàng nắng sát chân trời
function skyTex() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#5fc6d4'); g.addColorStop(0.55, '#a9e2dc'); g.addColorStop(0.82, '#ffe7bf'); g.addColorStop(1, '#ffd49a');
  x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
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
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    try { this.r = new WebGLRenderer({ antialias: dpr < 1.5, powerPreference: 'high-performance' }); }
    catch (e) { el.insertAdjacentHTML('beforeend', '<div style="position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;font:600 18px sans-serif;color:#3a2a1a;background:#bfe6dc">Máy chưa mở được hình 3D.<br>Anh/chị tải lại trang giúp nhé.</div>'); throw e; }
    // CARD RỜI MẠNH (anh Long đổi máy RTX 13/12): bỏ mức 'vua' máy cũ đã lưu, bóng nét gấp đôi, viền mịn, độ nét tới 2x
    try { const gl = this.r.getContext(), ex = gl.getExtension('WEBGL_debug_renderer_info'), gpu = ex ? gl.getParameter(ex.UNMASKED_RENDERER_WEBGL) : '';
      GFX.hi = /RTX|GTX 1[6-9]|Radeon RX|Apple M\d/i.test(gpu);
      if (GFX.hi && !GFX.forced && GFX.q === 'vua') { GFX.q = 'cao'; try { localStorage.removeItem(QK); } catch {} }
      if (GFX.hi && GFX.q === 'cao') dpr = Math.min(window.devicePixelRatio || 1, 2);
    } catch {}
    this.r.setPixelRatio(dpr);
    this.r.outputColorSpace = SRGBColorSpace;
    el.appendChild(this.r.domElement);
    this.scene = new Scene();
    this.scene.background = skyTex();
    this.scene.fog = new Fog('#bfe6dc', 38, 90);
    this.cam = new PerspectiveCamera(42, 1, 0.1, 160);
    // Nắng chiều vàng ấm chiếu xiên + ánh trời xanh hắt từ sau lưng (viền sáng nhân vật)
    this.scene.add(new HemisphereLight('#fff6e6', '#9aa87a', 1.05));
    const sun = new DirectionalLight('#ffe9c8', 1.45); sun.position.set(-7, 9, 8); this.scene.add(sun); this.scene.add(sun.target);
    const rim = new DirectionalLight('#bfe9ff', 0.55); rim.position.set(4, 5, -9); this.scene.add(rim);
    this.sun = sun;
    if (GFX.q === 'cao') {
      this.r.shadowMap.enabled = true; this.r.shadowMap.type = 1; // PCF
      sun.castShadow = true;
      const sc = sun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 40;
      if (GFX.hi) this.r.shadowMap.type = 2; // PCF mềm
      sun.shadow.mapSize.set(GFX.hi ? 2048 : 1024, GFX.hi ? 2048 : 1024); sun.shadow.radius = 3; sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.02;
    }
    this.world = buildIsland(); this.scene.add(this.world);
    this.water = this.world.userData.water;
    this.layer = new Group(); this.scene.add(this.layer);
    this.frameFns = new Set();
    this.last = performance.now();
    this.fps = 60; this._fc = 0; this._ft = this.last;
    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    // ?raf=16: chạy theo hẹn giờ thay vì nhịp màn hình — chỉ cho máy quay video thử (cửa sổ ẩn vẫn chạy đủ nhịp); người chơi không có tham số này
    const RAFT = +new URLSearchParams(location.search).get('raf') || 0;
    const next = RAFT ? (f) => setTimeout(() => f(performance.now()), RAFT) : (f) => requestAnimationFrame(f);
    const loop = (t) => {
      next(loop);
      if (document.hidden) return;
      const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
      preNV(dt);
      for (const f of this.frameFns) f(dt, t / 1000);
      postNV();
      const cs = this.cine(dt, t / 1000);
      this.declutter(dt);
      if (this.water) this.water(t / 1000);
      if (this.sun.castShadow && t - (this._sh || 0) > 400) { this._sh = t; this.shadowAll(); }
      if (t - (this._skt || 0) > 600) { this._skt = t; this.scene.fog.color.set(skyPaint(this.scene.background, t / 1000)); }
      this.r.render(this.scene, this.cam);
      if (cs) { this.cam.position.copy(cs[0]); this.cam.quaternion.copy(cs[1]); }
      this._fc++; if (t - this._ft > 1000) { this.fps = this._fc; this._fc = 0; this._ft = t; this.watchFps(t); }
    };
    next(loop);
  }
  // mọi khối đặc trong sân chơi đổ bóng + hứng bóng (bỏ qua nhãn tên, bóng giả, vật trong suốt)
  shadowAll() {
    this.layer.traverse(o => {
      if (!o.isMesh || o.userData.sh) return; o.userData.sh = 1;
      const mt = o.material; if (!mt || mt.transparent || !(mt.isMeshStandardMaterial || mt.isMeshToonMaterial)) return;
      o.castShadow = true; o.receiveShadow = true;
    });
  }
  // Máy yếu: 3 giây liền dưới 40 khung/giây (sau 4 giây đầu) → tắt bóng đổ, giảm độ nét, nhớ cho lần sau
  watchFps(t) {
    if (GFX.q !== 'cao' || GFX.forced || document.hidden || t < 4000) { this._low = 0; return; }
    this._low = this.fps < 40 ? (this._low || 0) + 1 : 0;
    if (this._low < 3) return;
    GFX.q = 'vua'; try { localStorage.setItem(QK, 'vua'); } catch {}
    this.sun.castShadow = false; this.r.shadowMap.enabled = false;
    this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25)); this.resize();
    this.layer.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    this.world.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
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
    // V3-02/V3-07 (13/12, G13/G29 tái phạm lần 4): sửa tận gốc cho MỌI trò và màn kết quả:
    // (1) vùng đồng hồ/nút HUD là chỗ cấm, nhãn không chui xuống dưới; (2) thử nhiều chỗ (lên, sang trái/phải, lên chéo),
    // chọn chỗ gần đầu nhất mà không đè; (3) người ra ngoài khung thì ẩn nhãn, không kéo nhãn rời xa người vào mép.
    const tags = [];
    this.layer.traverseVisible(o => { if (o.userData.tag) tags.push(o); });
    if (!tags.length) return;
    const tk = Math.max(1, Math.min(2.6, 470 / (this.el.clientHeight || 470)));
    for (const s of tags) { const b = s.userData.base || (s.userData.base = [s.scale.x, s.scale.y]); s.scale.set(b[0] * tk, b[1] * tk, 1); }
    this.cam.updateMatrixWorld();
    const P = this.cam.projectionMatrix.elements, sx = P[0], sy = P[5];
    const v = this._v || (this._v = new Vector3());
    // vùng HUD (đồng hồ, nút thoát/âm thanh, dòng báo) đổi sang toạ độ màn -1..1
    const er = this.el.getBoundingClientRect(), W = er.width || 1, Hh = er.height || 1, block = [];
    for (const id of ['hud-timer', 'quit', 'mute', 'hud-banner']) {
      const d = document.getElementById(id); if (!d || d.hidden || !d.offsetParent) continue;
      const r = d.getBoundingClientRect(); if (!r.width) continue;
      const x0 = (r.left - er.left) / W * 2 - 1, x1 = (r.right - er.left) / W * 2 - 1, y0 = 1 - (r.bottom - er.top) / Hh * 2, y1 = 1 - (r.top - er.top) / Hh * 2;
      block.push({ nx: (x0 + x1) / 2, ny: (y0 + y1) / 2, w: x1 - x0 + 0.02, h: y1 - y0 + 0.02 });
    }
    const items = [];
    for (const s of tags) {
      s.getWorldPosition(v).project(this.cam);
      const w = sx * (s.userData.wf || 1) * Math.abs(s.scale.x), h = sy * Math.abs(s.scale.y) * 0.8;
      const off = v.z >= 1 || v.x < -1.08 || v.x > 1.08 || v.y < -1.1 || v.y > 1.25;
      s.material.opacity = off ? 0 : 1;
      if (!off) items.push({ s, x: v.x, y: v.y, w, h, nx: v.x, ny: v.y });
    }
    items.sort((a, b) => a.y - b.y);
    const placed = block.slice();
    const hits = (x, y, it) => placed.some(p => Math.abs(p.nx - x) < (p.w + it.w) / 2 + 0.004 && Math.abs(p.ny - y) < (p.h + it.h) / 2 + 0.004);
    for (const it of items) {
      const x0 = Math.max(-1 + it.w / 2 + 0.01, Math.min(1 - it.w / 2 - 0.01, it.x)), top = 1 - it.h / 2 - 0.01;
      let best = null;
      for (let k = 0; k <= 8 && !best; k++) {
        const dy = k * it.h * 1.05;
        for (const dx of [0, -it.w * 0.6, it.w * 0.6, -it.w * 1.05, it.w * 1.05]) {
          const x = Math.max(-1 + it.w / 2 + 0.01, Math.min(1 - it.w / 2 - 0.01, x0 + dx));
          const y = Math.min(top, it.y + dy);
          if (!hits(x, y, it)) { best = [x, y]; break; }
        }
        // hết chỗ phía trên (sát đỉnh) thì thử phía dưới đầu
        if (!best && k > 0) for (const dx of [0, -it.w * 0.6, it.w * 0.6]) {
          const x = Math.max(-1 + it.w / 2 + 0.01, Math.min(1 - it.w / 2 - 0.01, x0 + dx)), y = it.y - dy;
          if (y > -1 + it.h && !hits(x, y, it)) { best = [x, y]; break; }
        }
      }
      [it.nx, it.ny] = best || [x0, Math.min(top, it.y)];
      placed.push(it);
      const s = it.s, k = Math.min(1, dt * 16);
      const cx = 0.5 - (it.nx - it.x) / (sx * Math.abs(s.scale.x)), cy = 0.5 - (it.ny - it.y) / (sy * Math.abs(s.scale.y));
      s.center.x += (cx - s.center.x) * k; s.center.y += (cy - s.center.y) * k;
    }
  }  // GÓC MÁY NHƯ PHIM (12/12): áp tạm lên máy quay ngay trước khi vẽ rồi trả lại, nên các trò vẫn đặt máy như cũ.
  // intro: máy lượn từ trên cao xa sà vào sân; focus: đẩy cận vào người thắng rồi lùi ra; shake: rung máy khi ngã/vồ.
  intro(dur = 1.5) { this._in = { t: 0, d: dur }; }
  focus(pos, hold = 1.6, zoom = 0.5, delay = 0) { this._fo = { p: pos.clone(), t: -delay, h: hold, z: zoom }; }
  shake(a = 0.6) { this._sk = Math.max(this._sk || 0, a); this.cheer(a * 0.5); }
  cheer(k = 1) { const h = this.world.userData.hoi; if (h) h.cheer(k); } // dân làng quanh sân hò reo
  cine(dt, ts) {
    const T = this._tgt; if (!T) return null;
    let mul = 1, yaw = Math.sin(ts * 0.23) * 0.018, el = Math.sin(ts * 0.31) * 0.01, k = 0;
    if (this._in) { const p = Math.min(1, (this._in.t += dt) / this._in.d), e = 1 - Math.pow(1 - p, 3); mul *= 1 + 1.1 * (1 - e); yaw += 0.75 * (1 - e); el += 0.38 * (1 - e); if (p >= 1) this._in = null; }
    if (this._fo) { const f = this._fo; f.t += dt; const a = f.t < 0 ? 0 : f.t < 0.6 ? f.t / 0.6 : f.t < 0.6 + f.h ? 1 : 1 - (f.t - 0.6 - f.h) / 0.9; k = Math.max(0, a); k = k * k * (3 - 2 * k); mul *= 1 - f.z * k; if (f.t > 1.5 + f.h) this._fo = null; }
    const sk = this._sk || 0;
    const c = this.cam, save = [c.position.clone(), c.quaternion.clone()];
    const tg = this._tg2 || (this._tg2 = new Vector3()); tg.copy(T); if (this._fo) tg.lerp(this._fo.p, 0.8 * k);
    const rel = c.position.clone().sub(T), r0 = rel.length() || 1, r = r0 * mul;
    const y0 = Math.atan2(rel.x, rel.z) + yaw, e0 = Math.min(1.35, Math.asin(Math.max(-1, Math.min(1, rel.y / r0))) + el);
    c.position.set(Math.sin(y0) * Math.cos(e0) * r, Math.sin(e0) * r, Math.cos(y0) * Math.cos(e0) * r).add(tg);
    if (sk) { const s = sk * r * 0.012; c.position.x += (Math.random() - 0.5) * s; c.position.y += (Math.random() - 0.5) * s; this._sk = sk < 0.02 ? 0 : sk * Math.pow(0.02, dt); }
    c.lookAt(tg); return save;
  }
  clear() { this._in = null; this._fo = null; this._sk = 0; this._tgt = null; this.frameFns.clear(); while (this.layer.children.length) this.layer.remove(this.layer.children[0]); this.onResize = null; }
  // Đặt camera sao cho bề ngang halfW (tại điểm nhìn) vừa khung, nhìn từ hướng dir (đã chuẩn hoá phần y riêng)
  fit(target, halfW, halfH, elev = 0.35, yaw = 0) {
    // KHỔ NGANG (V3-01, 13/12): trước đây lùi máy x1.3 → người chỉ cao ~14% màn. Nay kéo máy lại gần (x0.78):
    // nhân vật phải cao ≥15% chiều cao màn khi 6 người (đo: tools/kiem trong tester ?ngang=1).
    if (this.cam.aspect > 1.2) halfH *= 0.78; // bề ngang giữ nguyên: không xén người hai mép
    const vf = this.cam.fov * Math.PI / 180;
    const hf = 2 * Math.atan(Math.tan(vf / 2) * this.cam.aspect);
    const d = Math.max(halfW / Math.tan(hf / 2), halfH / Math.tan(vf / 2)) * 1.08;
    const dir = new Vector3(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev));
    this.cam.position.copy(target).addScaledVector(dir, d);
    this.cam.lookAt(target); this._tgt = (this._tgt || new Vector3()).copy(target);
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
  const top = new Group(); top.position.set(Math.sin(lean * segs) * segs * 0.18 * s, segs * 0.48 * s + 0.1 * s, 0); t.add(top); t.userData.top = top;
  for (let k = 0; k < 7; k++) {
    const leaf = m(G.sphLo, k % 2 ? '#4fae45' : '#3d9a3c', [0.9 * s, 0.07 * s, 0.24 * s]);
    const a = (k / 7) * Math.PI * 2; leaf.position.set(Math.cos(a) * 0.62 * s, -0.12 * s, Math.sin(a) * 0.62 * s);
    leaf.rotation.y = -a; leaf.rotation.z = -0.45; top.add(leaf);
  }
  top.add(m(G.sph, '#6d4a2a', 0.13 * s, [0.12 * s, -0.12 * s, 0]));
  top.add(m(G.sph, '#6d4a2a', 0.13 * s, [-0.08 * s, -0.14 * s, 0.1 * s]));
  return t;
}
// CÂY THÔNG NOEL nặn đất sét: 4 tầng lá, quả châu, đèn nháy, ngôi sao vàng
const bulbCols = ['#ff4a3a', '#ffd23a', '#4ad0ff', '#7dff6a', '#ff8ad8'];
const bulbMats = bulbCols.map(c => new MeshBasicMaterial({ color: c })), bulbOff = new MeshBasicMaterial({ color: '#5a4a40' });
export function xmasTree(s = 1) {
  const t = new Group(), lights = [];
  t.add(m(G.cyl, '#7a4a2a', [0.16 * s, 0.5 * s, 0.16 * s], [0, 0.25 * s, 0]));
  [[1.0, 1.0, 0.75], [0.82, 0.9, 1.35], [0.62, 0.8, 1.9], [0.4, 0.7, 2.4]].forEach(([r, h, y], k) => {
    t.add(m(G.cone, k % 2 ? '#2f8a3e' : '#277a36', [r * s, h * s, r * s], [0, y * s, 0], 0.9));
    const n = 4 + (3 - k) * 2;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k * 0.6, rr = r * s * 0.78, yy = (y - h * 0.32) * s;
      if (i % 2) t.add(m(G.sph, ['#d8452f', '#f2c14e', '#2f6fb8', '#f4f4f4'][(i + k) % 4], 0.07 * s, [Math.cos(a) * rr, yy, Math.sin(a) * rr], 0.35));
      else { const b = new Mesh(G.sphLo, bulbMats[(i + k) % 5]); b.scale.setScalar(0.045 * s); b.position.set(Math.cos(a + 0.3) * rr * 1.02, yy + 0.08 * s, Math.sin(a + 0.3) * rr * 1.02); b.userData.on = bulbMats[(i + k) % 5]; t.add(b); lights.push(b); }
    }
  });
  const star = new Mesh(new IcosahedronGeometry(0.17 * s, 0), new MeshBasicMaterial({ color: '#ffd84a' })); star.position.y = 2.85 * s; t.add(star);
  t.userData.tick = (tt) => { star.rotation.y = tt * 1.2; const sc = 1 + Math.sin(tt * 4) * 0.08; star.scale.setScalar(sc); lights.forEach((b, i) => { b.material = Math.sin(tt * 3 + i * 1.7) > -0.3 ? b.userData.on : bulbOff; }); };
  return t;
}
export function giftBox(hex = '#d8452f', rib = '#f2c14e', s = 0.35) {
  const g = new Group();
  g.add(m(G.box, hex, [s, s * 0.8, s], [0, s * 0.4, 0], 0.7));
  g.add(m(G.box, rib, [s * 1.02, s * 0.82, s * 0.18], [0, s * 0.4, 0], 0.5));
  g.add(m(G.box, rib, [s * 0.18, s * 0.82, s * 1.02], [0, s * 0.4, 0], 0.5));
  const bow = new Mesh(new TorusGeometry(s * 0.14, s * 0.05, 6, 12), mat(rib, 0.5)); bow.position.y = s * 0.85; g.add(bow);
  return g;
}
// cây thông nhỏ + quà đặt cạnh nhân vật ở màn chào / phòng chờ (tự nháy đèn)
export function xmasCorner(stage, x, z, s = 0.55) {
  const g = new Group(); g.position.set(x, 0, z);
  const tr = xmasTree(s); g.add(tr);
  [['#d8452f', '#f2c14e', 0.3, 0.5, 0.35], ['#2f6fb8', '#ffffff', -0.45, 0.35, 0.28], ['#4f9d3a', '#d8452f', 0.1, 0.6, 0.24]].forEach(([c, r, gx, gz, sz]) => { const b = giftBox(c, r, sz); b.position.set(gx, 0, gz); b.rotation.y = gx * 2; g.add(b); });
  stage.layer.add(g);
  stage.frameFns.add((dt, t) => tr.userData.tick(t));
  return g;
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
  if (NOEL) { const s1 = m(G.box, '#fbf9f4', [2.14, 0.06, 0.8], [0, 2.13, 0.32], 0.95); s1.rotation.x = 0.62; h.add(s1); const s2 = m(G.box, '#fbf9f4', [2.14, 0.06, 0.8], [0, 2.13, -0.32], 0.95); s2.rotation.x = -0.62; h.add(s2); }
  return h;
}
// ===== CẢNH LÀNG (12/12): lũy tre, cây đa, mái đình, đống rơm, ao sen =====
function bamboo(s = 1) { // một bụi tre: 5–7 cây đốt xanh nghiêng tỏa ra, ngọn lá rủ
  const g = new Group(), n = 5 + (Math.random() * 3 | 0), tops = [];
  for (let i = 0; i < n; i++) {
    const c = new Group(), h = (3.6 + Math.random() * 1.8) * s, a = i / n * 6.28 + Math.random();
    c.position.set(Math.cos(a) * 0.25 * s, 0, Math.sin(a) * 0.25 * s); c.rotation.set(Math.sin(a) * 0.16, 0, Math.cos(a) * 0.16);
    for (let k = 0; k < 4; k++) { c.add(m(G.cyl, k % 2 ? '#7fb348' : '#8cc152', [0.07 * s, h / 4 - 0.03, 0.07 * s], [0, h / 8 + k * h / 4, 0])); c.add(m(G.cyl, '#5e8f33', [0.085 * s, 0.05, 0.085 * s], [0, (k + 1) * h / 4, 0])); }
    const top = new Group(); top.position.y = h; c.add(top);
    for (let k = 0; k < 4; k++) top.add(m(G.sphLo, k % 2 ? '#5fae3e' : '#6fc04a', [0.55 * s, 0.28 * s, 0.5 * s], [Math.cos(k * 1.6) * 0.35 * s, -k * 0.35 * s, Math.sin(k * 1.6) * 0.35 * s]));
    g.add(c); tops.push(top);
  }
  g.userData.tops = tops; return g;
}
function banyan(s = 1) { // cây đa: gốc to, rễ phụ thả xuống, tán xòe rộng
  const g = new Group();
  g.add(m(G.cyl, '#7a5638', [0.55 * s, 2.6 * s, 0.55 * s], [0, 1.3 * s, 0]));
  for (let i = 0; i < 5; i++) { const a = i * 1.26, r = m(G.cyl, '#6b4a30', [0.12 * s, 0.9 * s, 0.12 * s], [Math.cos(a) * 0.55 * s, 0.3 * s, Math.sin(a) * 0.55 * s]); r.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); g.add(r); }
  for (let i = 0; i < 9; i++) { const a = i * 0.7, d = 1 + (i % 3) * 0.6; g.add(m(G.cyl, '#8a6646', [0.035 * s, 1.8 * s, 0.035 * s], [Math.cos(a) * d * s, 2.2 * s, Math.sin(a) * d * s])); }
  [[0, 3.6, 0, 2.2], [1.4, 3.3, 0.4, 1.5], [-1.4, 3.4, -0.3, 1.6], [0.3, 3.4, 1.3, 1.4], [-0.4, 3.5, -1.3, 1.5], [0.2, 4.4, 0, 1.4]].forEach(([x, y, z, r], i) =>
    g.add(m(G.sphLo, i % 2 ? '#3f9a3a' : '#4bab42', [r * s, r * 0.62 * s, r * s], [x * s, y * s, z * s])));
  return g;
}
function dinh() { // đình làng: nền đá, cột đỏ son, mái ngói nâu đỏ cong vút 4 góc, bờ nóc
  const g = new Group();
  g.add(m(G.box, '#c9b89a', [4.2, 0.3, 2.8], [0, 0.15, 0]));
  for (const x of [-1.7, -0.6, 0.6, 1.7]) for (const z of [-1.0, 1.0]) g.add(m(G.cyl, '#b8322a', [0.1, 1.5, 0.1], [x, 1.05, z]));
  g.add(m(G.box, '#f1e2c2', [3.4, 1.3, 1.6], [0, 1.0, -0.1]));
  for (const x of [-0.9, 0, 0.9]) g.add(m(G.box, '#8a3b22', [0.5, 0.9, 0.04], [x, 0.9, 0.71]));
  const roofC = '#9c4a2e', roofD = '#7d3a24';
  const r1 = m(G.box, roofC, [4.8, 0.14, 1.9], [0, 2.25, 0.62]); r1.rotation.x = 0.5; g.add(r1);
  const r2 = m(G.box, roofD, [4.8, 0.14, 1.9], [0, 2.25, -0.62]); r2.rotation.x = -0.5; g.add(r2);
  g.add(m(G.box, '#6a2e1c', [4.6, 0.2, 0.22], [0, 2.7, 0]));
  for (const x of [-2.2, 2.2]) g.add(m(G.cone, '#6a2e1c', [0.12, 0.6, 0.12], [x, 2.98, 0]));
  for (const x of [-2.45, 2.45]) for (const z of [-1.4, 1.4]) { const c = m(G.cone, roofD, [0.11, 0.55, 0.11], [x, 1.95, z]); c.rotation.set(z > 0 ? 0.9 : -0.9, 0, x > 0 ? -0.9 : 0.9); g.add(c); }
  g.add(m(G.sphLo, '#f2c14e', [0.2, 0.2, 0.2], [0, 2.95, 0]));
  if (NOEL) { const s1 = m(G.box, '#fbf9f4', [4.85, 0.06, 1.5], [0, 2.36, 0.56]); s1.rotation.x = 0.5; g.add(s1); const s2 = m(G.box, '#fbf9f4', [4.85, 0.06, 1.5], [0, 2.36, -0.56]); s2.rotation.x = -0.5; g.add(s2); }
  return g;
}
function haystack(s = 1) { // đống rơm vàng: thân trụ phình + chóp nhọn + cọc giữa
  const g = new Group();
  g.add(m(G.cyl, '#e8bf55', [0.75 * s, 1.0 * s, 0.75 * s], [0, 0.5 * s, 0]));
  g.add(m(G.sphLo, '#f0ca62', [0.8 * s, 0.5 * s, 0.8 * s], [0, 1.0 * s, 0]));
  g.add(m(G.cone, '#e3b54b', [0.62 * s, 0.9 * s, 0.62 * s], [0, 1.55 * s, 0]));
  g.add(m(G.cyl, '#6b4528', [0.04 * s, 0.6 * s, 0.04 * s], [0, 2.1 * s, 0]));
  return g;
}
function lotusPond(r = 2) { // ao sen: mặt nước xanh, lá sen tròn, hoa hồng nở
  const g = new Group();
  g.add(m(G.cyl, '#b98a5a', [r + 0.18, 0.14, r * 0.8 + 0.18], [0, -0.02, 0]));
  const w = new Mesh(new CylinderGeometry(1, 1, 0.06, 32), mat('#45b8c8', 0.8, true)); w.scale.set(r, 1, r * 0.8); w.position.y = 0.05; g.add(w);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.4 + (i % 3) * 0.45; g.add(m(G.cyl, i % 2 ? '#4f9d3a' : '#5fb246', [0.32, 0.03, 0.32], [Math.cos(a) * d * r / 1.6, 0.1, Math.sin(a) * d * r / 2])); }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + 0.5, d = 0.6 * r / 1.6, f = new Group(); f.position.set(Math.cos(a) * d, 0.12, Math.sin(a) * d * 0.8);
    f.add(m(G.cyl, '#4f8f35', [0.02, 0.3, 0.02], [0, 0.15, 0]));
    for (let k = 0; k < 6; k++) { const p = m(G.sphLo, k % 2 ? '#f59ab8' : '#f7b8cd', [0.07, 0.16, 0.05], [Math.cos(k * 1.05) * 0.08, 0.36, Math.sin(k * 1.05) * 0.08]); p.rotation.set(Math.sin(k * 1.05) * 0.5, 0, -Math.cos(k * 1.05) * 0.5); f.add(p); }
    f.add(m(G.sphLo, '#f2c14e', [0.05, 0.04, 0.05], [0, 0.38, 0])); g.add(f);
  }
  return g;
}
// Trời đổi màu chậm: sáng trong → trưa xanh → chiều vàng → hoàng hôn hồng, vòng 3 phút
const SKY = [['#7fd3f2', '#c9eef5', '#fff4d6'], ['#4fb8e8', '#a8e0f0', '#f3f8e8'], ['#5fc6d4', '#a9e2dc', '#ffd49a'], ['#7a8fdc', '#d9a6c8', '#ffb98a']];
const _ca = new Color(), _cb = new Color();
function skyPaint(tex, t) {
  const u = (t / 45) % SKY.length, i = u | 0, f = u - i, A = SKY[i], B = SKY[(i + 1) % SKY.length], x = tex.image.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256), cs = [];
  for (let k = 0; k < 3; k++) { _ca.set(A[k]).lerp(_cb.set(B[k]), f); cs.push('#' + _ca.getHexString()); }
  g.addColorStop(0, cs[0]); g.addColorStop(0.55, cs[1]); g.addColorStop(1, cs[2]);
  x.fillStyle = g; x.fillRect(0, 0, 4, 256); tex.needsUpdate = true; return cs[1];
}// GỘP KHỐI ĐỨNG YÊN (máy yếu): mọi khối tĩnh cùng màu gộp thành 1 khối → hàng nghìn lần vẽ còn vài chục
function bakeStatic(S) {
  S.updateMatrixWorld(true);
  const byMat = new Map();
  S.traverse(o => {
    if (!o.isMesh) return;
    const gg = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); gg.applyMatrix4(o.matrixWorld);
    const k = o.material.uuid; if (!byMat.has(k)) byMat.set(k, { mt: o.material, list: [] }); byMat.get(k).list.push(gg);
  });
  const out = new Group();
  for (const { mt, list } of byMat.values()) {
    let n = 0; for (const gg of list) n += gg.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let off = 0;
    for (const gg of list) { P.set(gg.attributes.position.array, off * 3); N.set(gg.attributes.normal.array, off * 3); off += gg.attributes.position.count; gg.dispose(); }
    const bg = new BufferGeometry(); bg.setAttribute('position', new Float32BufferAttribute(P, 3)); bg.setAttribute('normal', new Float32BufferAttribute(N, 3)); bg.computeBoundingSphere();
    out.add(new Mesh(bg, mt));
  }
  return out;
}function buildIsland() {
  const g = new Group(), S = new Group(); // S: khối tĩnh, cuối hàm gộp lại
  const { rx, rz } = ISLAND;
  // biển: nền sâu + vùng nước nông quanh đảo + viền bọt
  const sea = new Mesh(new PlaneGeometry(400, 400), mat('#2fb7c0', 0.8, true)); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.42; g.add(sea);
  const shallow = new Mesh(new CylinderGeometry(1, 1, 0.1, 48), mat('#6fdcd2', 0.8, true)); shallow.scale.set(rx + 3.2, 1, rz + 3.2); shallow.position.y = -0.42; g.add(shallow);
  const foam = new Mesh(new TorusGeometry(1, 0.012, 6, 64), mat('#f4fbf8', 0.9)); foam.rotation.x = Math.PI / 2; foam.scale.set(rx + 0.55, rz + 0.55, 1); foam.position.y = -0.34; g.add(foam);
  // thân đảo: lớp đất nâu dưới, lớp cát trắng trên (mép bo tròn như đất nặn)
  const dirt = new Mesh(new CylinderGeometry(1, 0.94, 0.5, 48), mat('#b98a5a', 0.95, true)); dirt.scale.set(rx, 1, rz); dirt.position.y = -0.33; g.add(dirt);
  const sand = new Mesh(new CylinderGeometry(1, 1, 0.16, 48), mat('#7cc35a', 0.95, true)); sand.scale.set(rx, 1, rz); sand.position.y = -0.08; g.add(sand);
  const rim = new Mesh(new TorusGeometry(1, 0.08, 8, 64), mat('#7cc35a', 0.95, true)); rim.rotation.x = Math.PI / 2; rim.scale.set(rx, rz, 1); rim.position.y = -0.08; g.add(rim);
  // sân đất nện giữa làng (chỗ chơi) + viền cỏ quanh
  const yard = new Mesh(new CylinderGeometry(1, 1, 0.04, 64), tm('#ffffff', groundTex())); yard.scale.set(rx - 4.2, 1, rz - 4.6); yard.position.y = 0.0; g.add(yard); // đất nện có vân (12/12)
  // đồi cỏ phía sau + ruộng bậc thang
  const hill = new Group(); hill.position.set(1, 0, -12.2); S.add(hill);
  [[8.5, 2.6, 0.5, '#5fb246'], [6.6, 2.0, 1.0, '#6cc04f'], [4.8, 1.5, 1.5, '#5fb246'], [3.0, 1.0, 2.0, '#79c95a']].forEach(([w, d, y, c]) => {
    const t = new Mesh(new CylinderGeometry(1, 1.04, 0.5, 32), mat(c, 0.95, true)); t.scale.set(w, 1, d); t.position.y = y - 0.25; hill.add(t);
  });
  for (let i = 0; i < 12; i++) hill.add(m(G.box, '#4c9a3a', [0.5, 0.1, 0.06], [-6 + i * 1.05, 0.52, 1.95], 0.95));
  for (let i = 0; i < 9; i++) hill.add(m(G.box, '#5aa944', [0.5, 0.1, 0.06], [-4.3 + i * 1.05, 1.02, 1.45], 0.95));
  // nhà sàn trên đồi
  [[-4.5, 0.75, -12.5, '#b5482c'], [-1.2, 1.25, -12.8, '#a8432a'], [3.6, 0.75, -12.2, '#c0532f'], [6.8, 0.25, -11, '#b04a2d']].forEach(([x, y, z, r], i) => {
    const h = stiltHouse(r); h.position.set(x, y, z); h.rotation.y = (i - 1.5) * 0.15; h.scale.setScalar(0.85); S.add(h);
  });
  // đình làng bên trái, quay mặt vào sân + cây đa đầu làng
  const dn = dinh(); dn.position.set(-10.8, 0, -6.4); dn.rotation.y = 1.0; S.add(dn);
  const da = banyan(1); da.position.set(-12.4, 0, 2.6); S.add(da);
  // chòi lá + bếp lửa bên phải
  const choi = new Group(); choi.position.set(10.4, 0, -4.5); S.add(choi);
  for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) choi.add(m(G.cyl, '#6b4528', [0.06, 1.3, 0.06], [x, 0.65, z]));
  choi.add(m(G.cone, '#b9925a', [1.25, 0.8, 1.25], [0, 1.6, 0]));
  const fire = new Group(); fire.position.set(9.2, 0, -2.2); g.add(fire);
  for (let i = 0; i < 6; i++) { const s = m(G.sphLo, '#8f8a86', 0.16, [Math.cos(i) * 0.32, 0.06, Math.sin(i) * 0.32]); fire.add(s); }
  const flame = m(G.cone, '#ff8a2a', [0.16, 0.42, 0.16], [0, 0.25, 0], 0.6); fire.add(flame);
  const flame2 = m(G.cone, '#ffd24a', [0.09, 0.26, 0.09], [0, 0.2, 0.02], 0.6); fire.add(flame2);
  // lũy tre quanh mép làng (ngọn đung đưa) + đống rơm + ao sen bên phải
  const tops = [];
  [[-8.2, -10.6, 1], [-6.4, -11.4, 0.9], [9.8, -9.8, 1.05], [11.6, -8.4, 0.95], [-13.9, -1.2, 1], [13.8, -3.2, 1], [-12.6, 8.6, 0.8], [11.8, 9.6, 0.8], [-13.6, 5.6, 0.9]].forEach(([x, z, s]) => {
    const b = bamboo(s); b.position.set(x, 0, z); b.rotation.y = x * 3.1 + z; S.add(b);
  });
  [[12.8, -0.4, 0.95], [11.5, 1.7, 0.8]].forEach(([x, z, s]) => { const h = haystack(s); h.position.set(x, 0, z); S.add(h); });
  const ao = lotusPond(2); ao.position.set(11.3, 0, 5.6); ao.rotation.y = 0.3; S.add(ao);
  [[-12, 5.2, 0.6], [13.4, 2.6, 0.5], [-9.5, 9.8, 0.5], [8, 10.6, 0.55], [-13.4, -3.4, 0.45], [-9.6, -9.2, 0.5], [7.6, -10, 0.5]].forEach(([x, z, s]) => {
    S.add(m(G.sphLo, '#4fa847', [s * 1.4, s, s * 1.3], [x, s * 0.6, z])); S.add(m(G.sphLo, '#5bb84f', [s, s * 0.8, s], [x + s, s * 0.5, z + 0.3]));
  });
  // đá xám ven bờ
  [[-14, 4, 0.5], [14.3, -3, 0.6], [-6, 13.5, 0.4], [7, 13, 0.45]].forEach(([x, z, s]) => S.add(m(G.sphLo, '#8f9196', [s * 1.3, s * 0.8, s], [x, -0.1, z])));
  // thuyền nan neo quanh đảo (dập dềnh)
  const boats = [];
  [[-17.5, 3, 0.4], [17.8, -2, -0.6], [-15, -12, 1.2], [16, 10, 2.4]].forEach(([x, z, r]) => {
    const b = new Group(); b.position.set(x, -0.38, z); b.rotation.y = r;
    b.add(m(G.sphLo, '#8a5a33', [1.3, 0.28, 0.42])); b.add(m(G.sphLo, '#a5703f', [1.15, 0.2, 0.33], [0, 0.07, 0]));
    g.add(b); boats.push(b);
  });
  // cờ hội ngũ sắc ở hai góc sân cát
  const flagCols = ['#d8452f', '#f0a92e', '#2f6fb8', '#ffffff', '#4f9d3a'], flags = [];
  for (const x of [-8.6, 8.6]) {
    g.add(m(G.cyl, '#7a5a3a', [0.07, 4.2, 0.07], [x, 2.1, -8.2]));
    flagCols.forEach((c, i) => { const fl = new Group(); fl.position.set(x, 3.95 - i * 0.22, -8.2); fl.add(m(G.box, c, [0.04, 0.22, 0.9], [0, 0, 0.45])); g.add(fl); flags.push(fl); });
  }
  let bigTree = null, snow = null, garland = [];
  if (NOEL) {
    bigTree = xmasTree(1.25); bigTree.position.set(-4.8, 0, -9.3); g.add(bigTree);
    const t2 = xmasTree(0.8); t2.position.set(6.2, 0, -9.0); g.add(t2); bigTree.userData.t2 = t2;
    [['#d8452f', '#f2c14e', -3.7, -8.6, 0.45], ['#2f6fb8', '#ffffff', -5.9, -8.4, 0.38], ['#f0a92e', '#d8452f', -4.5, -8.0, 0.32], ['#4f9d3a', '#f2c14e', 5.4, -8.3, 0.36], ['#8b5bb5', '#ffffff', 6.9, -8.2, 0.3]]
      .forEach(([c, r, x, z, s]) => { const b = giftBox(c, r, s); b.position.set(x, 0, z); b.rotation.y = x; g.add(b); });
    // dây đèn võng giữa 2 cột cờ
    for (let i = 0; i <= 34; i++) { const u = i / 34, x = -8.6 + u * 17.2, y = 4.05 - Math.sin(u * Math.PI) * 1.3; const b = new Mesh(G.sphLo, bulbMats[i % 5]); b.scale.setScalar(0.07); b.position.set(x, y, -8.2); b.userData.on = bulbMats[i % 5]; g.add(b); garland.push(b); }
    // tuyết rơi
    const N = GFX.q === 'cao' ? 700 : 350, pos = new Float32Array(N * 3), spd = new Float32Array(N);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 40; pos[i * 3 + 1] = Math.random() * 16; pos[i * 3 + 2] = (Math.random() - 0.5) * 40; spd[i] = 0.5 + Math.random() * 0.7; }
    const sg = new BufferGeometry(); sg.setAttribute('position', new Float32BufferAttribute(pos, 3));
    const fc = document.createElement('canvas'); fc.width = fc.height = 32; const fx = fc.getContext('2d'); const fg = fx.createRadialGradient(16, 16, 1, 16, 16, 15); fg.addColorStop(0, 'rgba(255,255,255,1)'); fg.addColorStop(0.5, 'rgba(255,255,255,0.8)'); fg.addColorStop(1, 'rgba(255,255,255,0)'); fx.fillStyle = fg; fx.fillRect(0, 0, 32, 32);
    snow = new Points(sg, new PointsMaterial({ size: 0.18, map: new CanvasTexture(fc), transparent: true, depthWrite: false }));
    snow.userData.spd = spd; g.add(snow);
  }
  const hoi = buildHoi(g, { rx, rz, yardX: rx - 4.2, yardZ: rz - 4.6, q: GFX.q }); g.userData.hoi = hoi; // không khí hội làng (12/12)
  g.add(bakeStatic(S));
  if (GFX.q === 'cao') g.traverse(o => { if (o.isMesh && o !== sea && o !== shallow && o !== foam && !o.isInstancedMesh) { o.receiveShadow = true; o.castShadow = o !== sand && o !== dirt && o !== rim && o !== yard; } });
  // mây bông nặn đất (trôi chậm)
  const clouds = [];
  [[-14, 13, -34, 1.6], [6, 15, -38, 2.1], [20, 12, -30, 1.3], [-28, 11, -24, 1.4], [-4, 10, -30, 1.2], [14, 9, -26, 1.0], [-20, 15, -40, 1.9], [30, 14, -36, 1.7]].forEach(([x, y, z, s]) => {
    const c = new Group(); c.position.set(x, y, z);
    [[0, 0, 0, 1], [1.1, -0.2, 0.2, 0.75], [-1.1, -0.25, 0.1, 0.7], [0.4, 0.45, -0.1, 0.7]].forEach(([a, b, d, k]) => c.add(m(G.sphLo, '#ffffff', [s * k * 1.3, s * k, s * k], [a * s, b * s, d * s], 0.95)));
    g.add(c); clouds.push(c);
  });
  // sóng xô bờ: vòng bọt thứ hai loang ra rồi tan
  const wave = new Mesh(new TorusGeometry(1, 0.02, 6, 64), mat('#ffffff', 0.9)); wave.rotation.x = Math.PI / 2; wave.position.y = -0.36; g.add(wave);
  // lấp lánh mặt biển
  const glint = []; const gm = new MeshBasicMaterial({ color: '#ffffff' }), gg = new PlaneGeometry(0.5, 0.08);
  for (let i = 0; i < 18; i++) { const s = new Mesh(gg, gm); const a = Math.random() * 6.3, d = 19 + Math.random() * 16; s.position.set(Math.cos(a) * d, -0.4, Math.sin(a) * d); s.rotation.x = -Math.PI / 2; s.rotation.z = Math.random() * 3; s.userData.ph = Math.random() * 6.3; g.add(s); glint.push(s); }
  // chim hải âu lượn vòng trên trời
  const birds = [];
  for (let i = 0; i < 4; i++) {
    const b = new Group(), wl = new Group(), wr = new Group();
    wl.add(m(G.box, '#ffffff', [0.5, 0.04, 0.16], [-0.25, 0, 0])); wr.add(m(G.box, '#ffffff', [0.5, 0.04, 0.16], [0.25, 0, 0]));
    wl.add(m(G.box, '#3a3a3a', [0.15, 0.045, 0.16], [-0.55, 0, 0])); wr.add(m(G.box, '#3a3a3a', [0.15, 0.045, 0.16], [0.55, 0, 0]));
    const beak = m(G.cone, '#f0a92e', [0.03, 0.1, 0.03], [0, 0, 0.27]); beak.rotation.x = Math.PI / 2;
    b.add(wl, wr, m(G.sphLo, '#ffffff', [0.1, 0.09, 0.24]), beak);
    b.userData = { wl, wr, r: 13 + i * 3.5, h: 7 + (i % 2) * 2.5, sp: (i % 2 ? -1 : 1) * (0.16 + i * 0.03), a: i * 1.7 };
    g.add(b); birds.push(b);
  }
  // khói bếp lửa bay lên
  const smoke = []; const smG = new SphereGeometry(1, 8, 6);
  for (let i = 0; i < 6; i++) { const s = new Mesh(smG, new MeshBasicMaterial({ color: '#e9e4dc', transparent: true, opacity: 0, depthWrite: false })); s.userData.ph = i / 6; fire.add(s); smoke.push(s); }
  // cá nhảy khỏi mặt nước + vòng nước toé
  const fish = new Group(); fish.add(m(G.sphLo, '#f08a3a', [0.28, 0.13, 0.1])); const tail = m(G.cone, '#e0702a', [0.12, 0.16, 0.05], [-0.3, 0, 0]); tail.rotation.z = Math.PI / 2; fish.add(tail); fish.visible = false; g.add(fish);
  const splash = new Mesh(new TorusGeometry(1, 0.03, 6, 24), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); splash.rotation.x = Math.PI / 2; splash.position.y = -0.38; g.add(splash);
  let fishT = 3, fishA = 0, fishD = 18, sp0 = 0, tPrev = 0;
  g.userData.water = (t) => {
    const dt = Math.min(0.05, Math.max(0, t - tPrev)); tPrev = t;
    hoi.tick(dt, t);
    if (bigTree) { bigTree.userData.tick(t); bigTree.userData.t2.userData.tick(t + 1); garland.forEach((b, i) => { b.material = Math.sin(t * 2.5 + i * 0.9) > -0.2 ? b.userData.on : bulbOff; }); }
    if (snow) { const a = snow.geometry.attributes.position, p = a.array, sp = snow.userData.spd; for (let i = 0; i < sp.length; i++) { p[i * 3 + 1] -= sp[i] * dt; p[i * 3] += Math.sin(t * 0.8 + i) * 0.15 * dt; if (p[i * 3 + 1] < 0) p[i * 3 + 1] += 16; } a.needsUpdate = true; }
    tops.forEach((tp, i) => { tp.rotation.z = Math.sin(t * 1.1 + i * 1.3) * 0.07; tp.rotation.x = Math.sin(t * 0.8 + i) * 0.04; });
    flags.forEach((fl, i) => { fl.rotation.y = Math.sin(t * 4.5 - i * 0.6) * 0.32 + 0.1; });
    const wp = (t * 0.28) % 1; wave.scale.set(rx + 0.3 + wp * 1.8, rz + 0.3 + wp * 1.8, 1 + (1 - wp) * 2); wave.visible = wp < 0.85;
    glint.forEach(s => { const k = Math.max(0, Math.sin(t * 2.2 + s.userData.ph)); s.scale.set(k || 0.001, k || 0.001, 1); });
    birds.forEach(b => { const u = b.userData; u.a += u.sp * dt; b.position.set(Math.cos(u.a) * u.r, u.h + Math.sin(t * 0.7 + u.r) * 0.4, Math.sin(u.a) * u.r); b.rotation.y = -u.a + (u.sp > 0 ? Math.PI : 0); const fl = Math.sin(t * 7 + u.r) * 0.5; u.wl.rotation.z = fl; u.wr.rotation.z = -fl; });
    smoke.forEach(s => { const p = (t * 0.22 + s.userData.ph) % 1; s.position.set(Math.sin(p * 5 + s.userData.ph * 9) * 0.15, 0.5 + p * 3.2, 0); s.scale.setScalar(0.12 + p * 0.38); s.material.opacity = Math.sin(p * Math.PI) * 0.55; });
    fishT -= dt;
    if (fishT <= 0 && !fish.visible) { fish.visible = true; fishA = Math.random() * 6.3; fishD = 17 + Math.random() * 4; sp0 = t; }
    if (fish.visible) {
      const p = (t - sp0) / 0.9, x = Math.cos(fishA) * fishD, z = Math.sin(fishA) * fishD, dx = -Math.sin(fishA), dz = Math.cos(fishA);
      fish.position.set(x + dx * (p - 0.5) * 1.6, -0.4 + Math.sin(Math.min(1, p) * Math.PI) * 1.3, z + dz * (p - 0.5) * 1.6); fish.rotation.set(0, -fishA - Math.PI / 2, (0.5 - p) * 2.2);
      if (p > 1) { fish.visible = false; fishT = 4 + Math.random() * 5; splash.position.x = x + dx * 0.8; splash.position.z = z + dz * 0.8; splash.userData.t = 0; }
    }
    if (splash.userData.t != null) { const q = (splash.userData.t += dt) / 0.8; splash.scale.setScalar(0.2 + q * 0.9); splash.material.opacity = Math.max(0, 0.8 * (1 - q)); if (q >= 1) splash.userData.t = null; }
    clouds.forEach((c, i) => { c.position.x += 0.004 * (i % 2 ? 1 : 0.7); if (c.position.x > 34) c.position.x = -34; });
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
  const s = new Mesh(new PlaneGeometry(r * 2, r * 2), new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: GFX.q === 'cao' ? 0.6 : 1 }));
  s.rotation.x = -Math.PI / 2; s.position.y = 0.015; return s;
}

// Nhân vật: CHỈ dùng chibi 3D (anh Long 12/12 "xoá nhân vật cũ"). Phải nạp xong loadNV() trước khi gọi (G71).
export function makeToHe(colorId, name, opts = {}) {
  if (!nvReady()) throw new Error('makeToHe: nhân vật chưa nạp xong, phải await loadNV() trước');
  return nvChar(colorId, COLORS[colorId % 6].hex, name, opts);
}

// MẶT BIỂU CẢM: 'thuong' (mắt tròn, tự chớp), 'vui' (mắt ^^ miệng cười há), 'cuoi' (mắt tròn miệng cười),
// 'buon' (mày chau, miệng mếu, giọt nước mắt), 'ngac' (mắt to, miệng chữ O), 'gang' (nhắm tịt, nghiến răng)
const FG = {
  arc: new TorusGeometry(1, 0.28, 6, 12, Math.PI), // nửa vòng: dùng cho mắt ^ và miệng cười/mếu
};
function makeFace() {
  const g = new Group();
  const dark = '#2a1a12';
  const mk = (geo, hex, s, p, rz = 0, rx = 0) => { const o = m(geo, hex, s, p, 0.4); o.rotation.set(rx, 0, rz); g.add(o); return o; };
  const eyes = [-0.09, 0.09].map(x => mk(G.sph, dark, 0.032, [x, 0.02, 0.245]));
  const shine = [-0.09, 0.09].map(x => mk(G.sphLo, '#ffffff', 0.009, [x + 0.01, 0.033, 0.274]));
  const happy = [-0.09, 0.09].map(x => mk(FG.arc, dark, [0.032, 0.032, 0.03], [x, 0.005, 0.25], 0, -0.15));
  const squint = [-0.09, 0.09].map(x => { const o = mk(G.box, dark, [0.06, 0.012, 0.02], [x, 0.02, 0.25]); o.rotation.z = x < 0 ? -0.35 : 0.35; return o; });
  const brows = [-0.09, 0.09].map(x => mk(G.box, dark, [0.055, 0.012, 0.02], [x, 0.085, 0.235]));
  const mDot = mk(G.sph, '#c8402f', [0.035, 0.018, 0.02], [0, -0.1, 0.25]);
  const mSmile = mk(FG.arc, '#a8301f', [0.055, 0.05, 0.04], [0, -0.085, 0.245], Math.PI, -0.3);
  const mOpen = mk(G.sph, '#7a1f16', [0.05, 0.035, 0.02], [0, -0.105, 0.245]);
  const mO = mk(G.sph, '#5a1610', [0.03, 0.04, 0.02], [0, -0.11, 0.245]);
  const mFrown = mk(FG.arc, '#c0281c', [0.07, 0.055, 0.07], [0, -0.145, 0.24], 0, -0.55);
  const mGrit = mk(G.box, '#ffffff', [0.08, 0.025, 0.02], [0, -0.1, 0.248]);
  const tear = mk(G.sph, '#8fd3ff', [0.018, 0.026, 0.018], [-0.12, -0.04, 0.235]);
  const all = [...eyes, ...shine, ...happy, ...squint, ...brows, mDot, mSmile, mOpen, mO, mFrown, mGrit, tear];
  const st = { mood: 'thuong' };
  const set = (mood = 'thuong') => {
    st.mood = mood;
    all.forEach(o => o.visible = false);
    const on = (...a) => a.flat().forEach(o => o.visible = true);
    const openEyes = (k) => { eyes.forEach(e => { e.scale.setScalar(0.032 * k); }); on(eyes, shine); };
    brows.forEach((b, i) => { b.rotation.z = 0; b.position.y = 0.085; });
    if (mood === 'vui') { on(happy, mSmile, mOpen); mOpen.scale.set(0.045, 0.03, 0.02); mOpen.position.y = -0.112; }
    else if (mood === 'cuoi') { openEyes(1); on(mSmile); }
    else if (mood === 'buon') { openEyes(0.9); on(brows, mFrown, tear); brows[0].rotation.z = 0.45; brows[1].rotation.z = -0.45; brows.forEach(b => b.position.y = 0.075); }
    else if (mood === 'ngac') { openEyes(1.35); on(brows, mO); brows.forEach(b => b.position.y = 0.11); }
    else if (mood === 'gang') { on(squint, brows, mGrit); brows[0].rotation.z = -0.4; brows[1].rotation.z = 0.4; brows.forEach(b => b.position.y = 0.07); }
    else { openEyes(1); on(mDot); }
  };
  set('thuong');
  // tự chớp mắt mỗi vài giây (chỉ khi mắt đang mở)
  const seed = Math.random() * 10;
  eyes[0].onBeforeRender = () => {
    if (st.mood !== 'thuong' && st.mood !== 'cuoi') return;
    const ph = (performance.now() / 1000 + seed) % 3.6;
    const k = ph < 0.13 ? 0.15 : 1;
    eyes.forEach(e => e.scale.y = 0.032 * k); shine.forEach(s => s.visible = k === 1);
  };
  return { g, set, get mood() { return st.mood; } };
}

// HIỆU ỨNG: pháo giấy tung lên (ăn mừng) và bụi đất phụt ra (ngã, tiếp đất). Tự dọn khi xong.
const fxGeo = { paper: new PlaneGeometry(0.09, 0.14), puff: new SphereGeometry(1, 8, 6) };
const PAPER = ['#d8452f', '#f0a92e', '#4f9d3a', '#2f6fb8', '#e07aa0', '#ffe58a', '#ffffff'];
const paperMats = PAPER.map(c => new MeshBasicMaterial({ color: c, side: DoubleSide }));
export function confetti(stage, pos, n = 60, spread = 1) {
  if (stage.cheer) stage.cheer(1.2); // pháo giấy nổ là dân làng quanh sân hò reo, nhảy cẫng
  const g = new Group(); g.position.copy(pos); stage.layer.add(g);
  const ps = [];
  for (let i = 0; i < n; i++) {
    const p = new Mesh(fxGeo.paper, paperMats[i % paperMats.length]);
    const a = Math.random() * Math.PI * 2, sp = (1.4 + Math.random() * 2.6) * spread;
    p.userData.v = new Vector3(Math.cos(a) * sp, 3.2 + Math.random() * 2.6, Math.sin(a) * sp * 0.6);
    p.userData.w = new Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9);
    p.rotation.set(Math.random() * 6, Math.random() * 6, 0); g.add(p); ps.push(p);
  }
  let life = 0;
  const f = (dt) => {
    life += dt;
    for (const p of ps) {
      const v = p.userData.v; v.y -= 4.2 * dt; v.multiplyScalar(1 - 1.0 * dt); if (v.y < -0.9) v.y = -0.9;
      p.position.addScaledVector(v, dt);
      p.rotation.x += p.userData.w.x * dt; p.rotation.y += p.userData.w.y * dt;
      p.position.x += Math.sin(life * 4 + p.userData.w.z) * 0.004;
    }
    if (life > 3.4) { stage.frameFns.delete(f); stage.layer.remove(g); }
  };
  stage.frameFns.add(f);
}
export function dust(stage, pos, n = 9, size = 1) {
  const g = new Group(); g.position.copy(pos); stage.layer.add(g);
  const mt = new MeshBasicMaterial({ color: '#eadbbf', transparent: true, opacity: 0.85, depthWrite: false });
  const ps = [];
  for (let i = 0; i < n; i++) {
    const p = new Mesh(fxGeo.puff, mt); const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    p.userData.v = new Vector3(Math.cos(a) * (0.8 + Math.random() * 0.6), 0.3 + Math.random() * 0.5, Math.sin(a) * (0.8 + Math.random() * 0.6)).multiplyScalar(size);
    p.scale.setScalar(0.08 * size); p.position.y = 0.08; g.add(p); ps.push(p);
  }
  let life = 0;
  const f = (dt) => {
    life += dt;
    for (const p of ps) { p.position.addScaledVector(p.userData.v, dt); p.userData.v.multiplyScalar(1 - 3 * dt); p.scale.setScalar((0.08 + life * 0.32) * size); }
    mt.opacity = Math.max(0, 0.85 * (1 - life / 0.9));
    if (life > 0.9) { stage.frameFns.delete(f); stage.layer.remove(g); mt.dispose(); }
  };
  stage.frameFns.add(f);
}

// Bao bố (bao tải gai) trùm thân dưới
export function addSack(ch) {
  const sh = ch.nv ? 0.4 : 0.62; // người mới đầu to, thân thấp: bao chỉ tới ngang bụng để còn thấy mặt
  const sack = new Mesh(new CylinderGeometry(0.34, 0.38, sh, 12, 1, true), mat('#c9a467', 0.95));
  sack.position.y = 0.03 + sh / 2; ch.body.add(sack);
  const rim = new Mesh(new TorusGeometry(0.34, 0.04, 6, 16), mat('#b18d52', 0.95)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.03 + sh; ch.body.add(rim);
  const bottom = m(G.sph, '#c9a467', [0.38, 0.1, 0.38], [0, 0.04, 0], 0.95); ch.body.add(bottom);
  ch.feet.visible = false;
  ch.armL.rotation.set(-0.3, 0, -0.55); ch.armR.rotation.set(-0.3, 0, 0.55);
  return sack;
}

// NHÂN VẬT MỚI (Kenney CC0) + nón lá / mũ Noel đội đúng đầu vuông
function nvHat(head, opts, hh, hw, hd) {
  const kind = opts.hat || (NOEL ? 'noel' : 'non');
  if (kind === 'none') return;
  if (kind === 'noel') {
    const hat = new Group(); hat.position.set(0, hh * 0.78, -0.03); hat.rotation.x = -0.15; head.add(hat);
    const r = hw * 0.9;
    hat.add(m(G.cone, '#d23a2c', [r * 0.95, r * 1.7, r * 0.95], [0, r * 0.85, 0], 0.7));
    const tip = m(G.cone, '#d23a2c', [r * 0.38, r * 0.8, r * 0.38], [r * 0.3, r * 1.75, -0.02], 0.7); tip.rotation.z = -0.9; hat.add(tip);
    const brim = new Mesh(new TorusGeometry(r, r * 0.24, 8, 22), mat('#fbf7f0', 0.95)); brim.rotation.x = Math.PI / 2; brim.scale.set(1, 1.05, 1); hat.add(brim);
    hat.add(m(G.sph, '#fbf7f0', r * 0.28, [r * 0.78, r * 1.85, -0.03], 0.95));
  } else {
    const non = new Mesh(new ConeGeometry(hw * 1.12, hw * 0.68, 20), mat('#ecd79c', 0.8)); non.position.y = hh * 0.78 + hw * 0.25; head.add(non);
    const ring = new Mesh(new TorusGeometry(hw * 1.1, 0.02, 4, 24), mat('#c9a95a', 0.8)); ring.rotation.x = Math.PI / 2; ring.position.y = hh * 0.78 - hw * 0.12; head.add(ring);
  }
}
function nvChar(colorId, col, name, opts) {
  const o = opts.santa ? { model: 'male-e', shirt: '#d23a2c', hat: 'noel' } : opts;
  const ch = buildNV(colorId, col, o, { makeFace, hat: nvHat, noel: NOEL });
  if (opts.santa) { const hd = ch.head, hh = hd.userData.top, hw = hd.userData.hw; const beard = m(G.sph, '#fbf7f0', [hw * 0.95, hh * 0.75, hw * 0.4], [0, -hh * 0.75, hw * 0.95], 0.95); hd.add(beard); }
  const sh = blobShadow(0.5); ch.root.add(sh); ch.shadow = sh;
  if (name) { const tag = nameTag(name, col); tag.position.y = 1.72; ch.root.add(tag); ch.tag = tag; }
  return ch;
}
