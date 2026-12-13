// SÂN VÀO (màn chào) — anh Long 12/12: "cho cái sân lúc vào nhìn trông sang đẹp hơn".
// Một khoảnh sân đình nhỏ quanh nhân vật: sân gạch đỏ viền đá, đài tròn sen vàng dưới chân,
// cổng tam quan mái cong phía sau (biển HỘI LÀNG), 2 cột đèn lồng, kim tuyến vàng bay nhẹ.
// Tự dựng bằng khối + vân vẽ canvas, không lấy ảnh ngoài.
import {
  Group, Mesh, CylinderGeometry, BoxGeometry, SphereGeometry, TorusGeometry, PlaneGeometry, CanvasTexture, SRGBColorSpace,
  MeshToonMaterial, MeshBasicMaterial, Color, DataTexture, RedFormat, NearestFilter, RepeatWrapping, PointLight,
  BufferGeometry, Float32BufferAttribute, Points, PointsMaterial, AdditiveBlending, DoubleSide, CatmullRomCurve3, Vector3, Quaternion,
} from '../vendor/three.min.js';
import { mat } from './scene.js?v=713824b9';

const grad = (() => { const t = new DataTexture(new Uint8Array([150, 215, 255]), 3, 1, RedFormat); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; })();
const toonMap = (map, hex = '#ffffff') => new MeshToonMaterial({ color: new Color(hex), map, gradientMap: grad });
const glow = (hex) => new MeshBasicMaterial({ color: new Color(hex) });
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; };

// gạch Bát Tràng đỏ, lát so le, mạch vữa kem
const brickTex = () => {
  const t = cv(512, 512, (g, W) => {
    g.fillStyle = '#efe0c4'; g.fillRect(0, 0, W, W);
    const n = 8, s = W / n;
    for (let r = 0; r < n; r++) for (let c = -1; c < n; c++) {
      const x = c * s + (r % 2 ? s / 2 : 0), y = r * s, k = (r * 7 + c * 13) % 5;
      g.fillStyle = ['#c8573a', '#c0502f', '#cf6040', '#bb4c2e', '#c55a3c'][(k + 5) % 5];
      g.fillRect(x + 3, y + 3, s - 6, s - 6);
      g.fillStyle = 'rgba(255,220,180,0.18)'; g.fillRect(x + 3, y + 3, s - 6, 5); // mép sáng
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(3, 3); return t;
};
// đài sen: vòng cánh sen vàng trên nền đỏ son
const lotusTex = () => cv(512, 512, (g, W) => {
  const c = W / 2; g.fillStyle = '#b8322a'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
  g.strokeStyle = '#f3c74f'; g.lineWidth = 10; g.beginPath(); g.arc(c, c, c - 14, 0, 7); g.stroke();
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2; g.save(); g.translate(c, c); g.rotate(a);
    g.fillStyle = i % 2 ? '#f6d36b' : '#e9b23c'; g.beginPath(); g.moveTo(0, -40); g.quadraticCurveTo(52, -130, 0, -200); g.quadraticCurveTo(-52, -130, 0, -40); g.fill();
    g.restore();
  }
  g.fillStyle = '#f6d36b'; g.beginPath(); g.arc(c, c, 46, 0, 7); g.fill();
  g.fillStyle = '#b8322a'; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(a) * 24, c + Math.sin(a) * 24, 7, 0, 7); g.fill(); }
});
// ngói vảy cá
const tileTex = () => {
  const t = cv(256, 256, (g, W) => {
    g.fillStyle = '#a8432c'; g.fillRect(0, 0, W, W);
    const s = 32;
    for (let r = 0; r < W / s + 1; r++) for (let c = -1; c < W / s + 1; c++) {
      const x = c * s + (r % 2 ? s / 2 : 0) + s / 2, y = r * s;
      g.fillStyle = (r + c) % 3 ? '#c8573a' : '#bf4f33'; g.beginPath(); g.arc(x, y, s / 2, 0, Math.PI); g.fill();
      g.strokeStyle = 'rgba(90,30,20,0.45)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, s / 2, 0, Math.PI); g.stroke();
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping; return t;
};
const plaqueTex = () => cv(512, 160, (g, W, H) => {
  g.fillStyle = '#7a1e18'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#f3c74f'; g.lineWidth = 12; g.strokeRect(10, 10, W - 20, H - 20);
  g.lineWidth = 3; g.strokeRect(26, 26, W - 52, H - 52);
  g.fillStyle = '#f6d36b'; g.font = 'bold 74px "Be Vietnam Pro", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowOffsetY = 3; g.fillText('HỘI LÀNG', W / 2, H / 2 + 4);
});

// thanh cong (thay TubeGeometry): các đoạn trụ nối theo đường cong
const _up = new Vector3(0, 1, 0);
function rod(pts, r, m) {
  const g = new Group(), P = new CatmullRomCurve3(pts).getPoints(10);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], len = a.distanceTo(b);
    const c = new Mesh(new CylinderGeometry(r, r, len * 1.15, 7), m); c.position.copy(a).add(b).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(_up, b.clone().sub(a).normalize()); g.add(c);
  }
  return g;
}
// mái cong: tấm ngói hơi cong + 2 đầu đao vểnh
function roof(w, d, h, tex, crest = true) {
  const g = new Group();
  const tm = toonMap(tex);
  for (const s of [-1, 1]) { // 2 mái dốc trước/sau
    const geo = new PlaneGeometry(w, Math.hypot(d / 2, h), 12, 4);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2); p.setZ(i, Math.pow(Math.abs(x), 3) * 0.12); } // võng giữa, vểnh 2 đầu
    geo.computeVertexNormals();
    const m = new Mesh(geo, tm); m.material.side = DoubleSide;
    m.rotation.x = -s * (Math.PI / 2 - Math.atan2(h, d / 2));
    m.position.set(0, h / 2, s * d / 4); g.add(m);
    tm.map.repeat.set(w * 2.2, 1.6);
  }
  const ridge = new Mesh(new CylinderGeometry(0.05, 0.05, w * 0.98, 10), mat('#e9dcc0')); ridge.rotation.z = Math.PI / 2; ridge.position.y = h + 0.02; g.add(ridge);
  // đầu đao cong vểnh ở 4 góc
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pts = [new Vector3(sx * w * 0.44, 0.04, sz * d * 0.44), new Vector3(sx * w * 0.53, 0.02, sz * d * 0.52), new Vector3(sx * w * 0.6, 0.12, sz * d * 0.58), new Vector3(sx * w * 0.62, 0.28, sz * d * 0.6)];
    g.add(rod(pts, 0.035, mat('#e9dcc0')));
    const tip = new Mesh(new SphereGeometry(0.05, 8, 6), mat('#f3c74f')); tip.position.copy(pts[3]); g.add(tip);
  }
  if (!crest) return g;
  // đỉnh: hoả châu vàng giữa 2 rồng chầu (cách điệu)
  const pearl = new Mesh(new SphereGeometry(0.11, 14, 10), glow('#ffd34f')); pearl.position.y = h + 0.2; g.add(pearl);
  const ring = new Mesh(new TorusGeometry(0.17, 0.025, 6, 24), mat('#e8762c')); ring.position.y = h + 0.2; g.add(ring);
  for (const sx of [-1, 1]) {
    const pts = [new Vector3(sx * 0.62, h + 0.04, 0), new Vector3(sx * 0.48, h + 0.18, 0), new Vector3(sx * 0.36, h + 0.1, 0), new Vector3(sx * 0.25, h + 0.22, 0)];
    g.add(rod(pts, 0.04, mat('#3aa37a')));
    const hd = new Mesh(new SphereGeometry(0.06, 10, 8), mat('#3aa37a')); hd.position.copy(pts[3]); g.add(hd);
  }
  return g;
}

function lantern(x, z, h = 1.25) {
  const g = new Group(); g.position.set(x, 0, z);
  const base = new Mesh(new CylinderGeometry(0.13, 0.16, 0.12, 12), mat('#d9cdb4')); base.position.y = 0.06; g.add(base);
  const post = new Mesh(new CylinderGeometry(0.045, 0.05, h, 10), mat('#7a2a1e')); post.position.y = h / 2; g.add(post);
  const arm = new Mesh(new BoxGeometry(0.34, 0.04, 0.04), mat('#7a2a1e')); arm.position.set(x > 0 ? 0.14 : -0.14, h - 0.04, 0); g.add(arm);
  const L = new Group(); L.position.set(x > 0 ? 0.27 : -0.27, h - 0.24, 0); g.add(L);
  const body = new Mesh(new SphereGeometry(0.15, 18, 12), glow('#ff5a3c')); body.scale.y = 1.15; L.add(body);
  const inner = new Mesh(new SphereGeometry(0.12, 12, 8), glow('#ffb46b')); inner.scale.set(0.7, 1.1, 0.7); L.add(inner);
  for (const y of [0.17, -0.17]) { const cap = new Mesh(new CylinderGeometry(0.075, 0.075, 0.04, 12), mat('#f3c74f')); cap.position.y = y; L.add(cap); }
  const tas = new Mesh(new CylinderGeometry(0.012, 0.03, 0.18, 6), mat('#f3c74f')); tas.position.y = -0.28; L.add(tas);
  const halo = new Mesh(new SphereGeometry(0.24, 16, 10), new MeshBasicMaterial({ color: new Color('#ffb070'), transparent: true, opacity: 0.09, depthWrite: false, blending: AdditiveBlending })); L.add(halo);
  const pl = new PointLight('#ffb070', 1.2, 2.6, 2); L.add(pl);
  g.userData.L = L; g.userData.halo = halo;
  return g;
}

function gate() {
  const g = new Group();
  const red = mat('#b8322a'), gold = mat('#f3c74f'), stone = mat('#e3d8c2');
  // bậc đá
  const st1 = new Mesh(new BoxGeometry(2.7, 0.12, 0.7), stone); st1.position.y = 0.06; g.add(st1);
  // 4 cột đỏ chân đá, đầu vàng
  for (const x of [-1.15, -0.45, 0.45, 1.15]) {
    const big = Math.abs(x) < 1;
    const c = new Mesh(new CylinderGeometry(0.075, 0.085, big ? 1.55 : 1.15, 14), red); c.position.set(x, (big ? 1.55 : 1.15) / 2 + 0.12, 0); g.add(c);
    const b = new Mesh(new CylinderGeometry(0.12, 0.13, 0.12, 14), stone); b.position.set(x, 0.18, 0); g.add(b);
    const t = new Mesh(new CylinderGeometry(0.1, 0.09, 0.06, 14), gold); t.position.set(x, (big ? 1.55 : 1.15) + 0.12, 0); g.add(t);
  }
  // xà ngang + biển
  const beam = new Mesh(new BoxGeometry(1.1, 0.1, 0.14), red); beam.position.set(0, 1.42, 0); g.add(beam);
  const pl = new Mesh(new PlaneGeometry(0.86, 0.27), new MeshBasicMaterial({ map: plaqueTex() })); pl.position.set(0, 1.2, 0.075); g.add(pl);
  for (const x of [-0.8, 0.8]) { const b2 = new Mesh(new BoxGeometry(0.7, 0.08, 0.12), red); b2.position.set(x, 1.05, 0); g.add(b2); }
  // mái giữa cao, 2 mái bên thấp
  const tex = tileTex();
  const r0 = roof(1.35, 0.62, 0.32, tex); r0.position.y = 1.72; g.add(r0);
  for (const x of [-0.8, 0.8]) { const r = roof(0.85, 0.5, 0.22, tileTex(), false); r.position.set(x, 1.32, 0); g.add(r); }
  return g;
}

// dựng 1 lần rồi dùng lại (đổi màu nhân vật không tạo thêm khối/ảnh → không rò bộ nhớ đồ hoạ, G70)
let CACHE = null;
export function buildSanVao(stage, opts = {}) {
  if (!CACHE) CACHE = makeSan();
  stage.layer.add(CACHE.root); stage.frameFns.add(CACHE.tick);
  return CACHE.root;
}
function makeSan() {
  const root = new Group();
  // sân gạch tròn viền đá
  const floor = new Mesh(new CylinderGeometry(3.4, 3.4, 0.06, 64), toonMap(brickTex())); floor.position.y = 0.03; root.add(floor);
  const rim = new Mesh(new TorusGeometry(3.42, 0.07, 8, 72), mat('#e3d8c2')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.06; root.add(rim);
  // đài sen dưới chân
  const dais = new Mesh(new CylinderGeometry(0.62, 0.68, 0.1, 48), mat('#e3d8c2')); dais.position.y = 0.09; root.add(dais);
  const top = new Mesh(new CylinderGeometry(0.58, 0.58, 0.02, 48), [mat('#e3d8c2'), toonMap(lotusTex()), mat('#e3d8c2')]); top.position.y = 0.15; root.add(top);
  const goldRim = new Mesh(new TorusGeometry(0.6, 0.025, 6, 48), mat('#f3c74f')); goldRim.rotation.x = Math.PI / 2; goldRim.position.y = 0.155; root.add(goldRim);
  // cổng phía sau
  const gt = gate(); gt.scale.setScalar(1.12); gt.position.set(0, 0.06, -3.3); root.add(gt);
  // đèn lồng 2 bên
  const lanterns = [lantern(-0.95, -1.15), lantern(0.95, -1.15)]; lanterns.forEach(l => root.add(l));
  // chậu cây cảnh (quất mùa Tết/Noel) 2 góc trước
  for (const x of [-1.5, 1.5]) { const pz = -0.45;
    const pot = new Mesh(new CylinderGeometry(0.2, 0.15, 0.26, 14), mat('#2f6fb8')); pot.position.set(x, 0.19, pz); root.add(pot);
    const band = new Mesh(new TorusGeometry(0.2, 0.02, 6, 20), mat('#f3f0e6')); band.rotation.x = Math.PI / 2; band.position.set(x, 0.27, pz); root.add(band);
    const bush = new Mesh(new SphereGeometry(0.3, 16, 12), mat('#3f8f3a')); bush.position.set(x, 0.55, pz); bush.scale.y = 1.1; root.add(bush);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, yy = 0.42 + (i % 3) * 0.12; const f = new Mesh(new SphereGeometry(0.045, 8, 6), mat('#ff9a1f')); f.position.set(x + Math.cos(a) * 0.27, yy, pz + Math.sin(a) * 0.27); root.add(f); }
  }
  // kim tuyến vàng bay lên chậm
  const N = 70, pos = new Float32Array(N * 3), sp = [];
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 4; pos[i * 3 + 1] = Math.random() * 2.6; pos[i * 3 + 2] = (Math.random() - 0.5) * 3 - 0.3; sp.push(0.12 + Math.random() * 0.2); }
  const pg = new BufferGeometry(); pg.setAttribute('position', new Float32BufferAttribute(pos, 3));
  const dot = cv(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,180,1)'); r.addColorStop(0.35, 'rgba(255,205,90,0.7)'); r.addColorStop(1, 'rgba(255,190,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const pts = new Points(pg, new PointsMaterial({ size: 0.09, map: dot, transparent: true, depthWrite: false, blending: AdditiveBlending, sizeAttenuation: true })); root.add(pts);
  const tick = (dt, t) => {
    const a = pg.attributes.position;
    for (let i = 0; i < N; i++) { let y = a.getY(i) + sp[i] * dt; if (y > 2.6) y = 0.1; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t * 0.8 + i) * dt * 0.05); }
    a.needsUpdate = true;
    lanterns.forEach((l, k) => { l.userData.L.rotation.z = Math.sin(t * 1.3 + k * 2) * 0.06; l.userData.halo.material.opacity = 0.08 + Math.sin(t * 3 + k) * 0.02; });
  };
  return { root, tick };
}

// BÓNG MỜ chờ nhân vật (G71): lúc chibi chưa tải xong thì đứng tạm một dáng người trắng mờ thở nhẹ,
// KHÔNG dựng nhân vật cũ. Trả về { root, tick }.
export function makeBong() {
  const root = new Group();
  const m = new MeshBasicMaterial({ color: new Color('#fffaf0'), transparent: true, opacity: 0.32, depthWrite: false });
  const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); root.add(o); return o; };
  add(new SphereGeometry(0.34, 20, 14), 0, 1.02, 0);               // đầu to kiểu chibi
  add(new CylinderGeometry(0.2, 0.33, 0.58, 18), 0, 0.42, 0);      // thân
  add(new SphereGeometry(0.1, 12, 8), -0.12, 0.08, 0.03, 1, 0.7, 1.3);
  add(new SphereGeometry(0.1, 12, 8), 0.12, 0.08, 0.03, 1, 0.7, 1.3);
  const tick = (dt, t) => { m.opacity = 0.22 + Math.sin(t * 3) * 0.1; root.scale.y = 1 + Math.sin(t * 3) * 0.02; };
  return { root, tick };
}