// KHÔNG KHÍ HỘI LÀNG dùng chung cho MỌI màn (anh Long 12/12: "đồ hoạ các màn còn đơn giản quá, chi tiết hơn").
// - Nền sân đất nện có vân (vết chân, sỏi, mảng cỏ mép sân) thay mặt cát trơn.
// - Cỏ + hoa dại phủ vành đảo, sỏi viền sân (InstancedMesh: vài lần vẽ cho hàng trăm cụm).
// - Dân làng đứng xem quanh sân (phía sau + hai bên, chừa phía máy quay), nhún nhảy, hò reo khi có biến (hoi.cheer()).
// - Dây cờ đuôi nheo ngũ sắc giăng ngang sân, phướn dọc, trống hội, lều hàng nước sọc.
// Tự có vật liệu riêng (không import scene.js → khỏi vòng import).
import {
  Group, Mesh, InstancedMesh, Object3D, Color, CanvasTexture, SRGBColorSpace, RepeatWrapping,
  MeshToonMaterial, MeshBasicMaterial, DataTexture, RedFormat, NearestFilter, DoubleSide,
  CylinderGeometry, SphereGeometry, ConeGeometry, BoxGeometry, PlaneGeometry, BufferGeometry, Float32BufferAttribute,
} from '../vendor/three.min.js';

const toonG = (() => { const t = new DataTexture(new Uint8Array([150, 215, 255]), 3, 1, RedFormat); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; })();
const MT = new Map();
export const tm = (hex, map = null) => { const k = hex + (map ? map.uuid : ''); if (!MT.has(k)) MT.set(k, new MeshToonMaterial({ color: new Color(hex), gradientMap: toonG, map })); return MT.get(k); };
const rnd = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); // cố định: máy nào cũng y hệt
const _o = new Object3D(), _c = new Color();

// ===== NỀN SÂN ĐẤT NỆN (ảnh vẽ tay bằng canvas, 1 lần) =====
export function groundTex() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.fillStyle = '#ecd29c'; x.fillRect(0, 0, S, S);
  // mảng đậm nhạt loang
  for (let i = 0; i < 260; i++) {
    const px = rnd() * S, py = rnd() * S, r = 20 + rnd() * 90, g = x.createRadialGradient(px, py, 0, px, py, r);
    const dark = rnd() < 0.5; g.addColorStop(0, dark ? 'rgba(196,150,90,0.10)' : 'rgba(255,240,200,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  // hạt cát li ti
  for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(170,125,70,0.35)' : 'rgba(255,248,225,0.5)'; x.fillRect(rnd() * S, rnd() * S, 1.6, 1.6); }
  // sỏi nhỏ
  for (let i = 0; i < 420; i++) {
    const px = rnd() * S, py = rnd() * S, r = 2 + rnd() * 4.5;
    x.fillStyle = ['#b9a58a', '#cbb79a', '#a8927a', '#d9c7a8'][i % 4]; x.beginPath(); x.ellipse(px, py, r, r * 0.75, rnd() * 3, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.ellipse(px - r * 0.3, py - r * 0.3, r * 0.35, r * 0.25, 0, 0, 7); x.fill();
  }
  // vết chân người qua lại
  for (let i = 0; i < 70; i++) {
    let px = rnd() * S, py = rnd() * S; const a = rnd() * 6.28;
    for (let k = 0; k < 5; k++) { x.fillStyle = 'rgba(160,115,65,0.16)'; x.beginPath(); x.ellipse(px + (k % 2 ? 6 : -6) * Math.cos(a + 1.57), py + (k % 2 ? 6 : -6) * Math.sin(a + 1.57), 6, 3.2, a, 0, 7); x.fill(); px += Math.cos(a) * 18; py += Math.sin(a) * 18; }
  }
  // mép sân: cỏ lấn vào thành viền xanh lởm chởm
  const cx = S / 2;
  for (let i = 0; i < 2600; i++) {
    const a = rnd() * 6.283, d = cx * (0.86 + rnd() * 0.16);
    x.fillStyle = ['#7cc35a', '#6db54d', '#8fd06a', '#5fa844'][i % 4];
    x.beginPath(); x.ellipse(cx + Math.cos(a) * d, cx + Math.sin(a) * d, 3 + rnd() * 6, 2 + rnd() * 3, rnd() * 3, 0, 7); x.fill();
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}

// ===== CỎ, HOA, SỎI (instanced) =====
function tuftGeo() { // 1 cụm cỏ = 5 lá nhọn toả ra
  const P = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 6.283 + 0.3, lx = Math.cos(a) * 0.06, lz = Math.sin(a) * 0.06, tx = Math.cos(a) * 0.16, tz = Math.sin(a) * 0.16, h = 0.22 + (i % 3) * 0.06, w = 0.03;
    const px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    P.push(lx - px, 0, lz - pz, lx + px, 0, lz + pz, tx, h, tz);
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
export function scatterGreens(root, { rx, rz, yardX, yardZ, q }) {
  const lo = q !== 'cao';
  const NT = lo ? 260 : 620, NF = lo ? 70 : 170, NP = lo ? 60 : 140;
  const tuft = new InstancedMesh(tuftGeo(), new MeshToonMaterial({ color: '#ffffff', gradientMap: toonG, side: DoubleSide }), NT);
  const flower = new InstancedMesh(new SphereGeometry(1, 7, 5), new MeshToonMaterial({ color: '#ffffff', gradientMap: toonG }), NF);
  const peb = new InstancedMesh(new SphereGeometry(1, 7, 5), new MeshToonMaterial({ color: '#ffffff', gradientMap: toonG }), NP);
  const ring = (min, max) => { // điểm ngẫu nhiên trên vành elip giữa sân và mép đảo
    for (;;) { const a = rnd() * 6.283, u = min + rnd() * (max - min), x = Math.cos(a) * u * rx, z = Math.sin(a) * u * rz; if (z > -9.5 || Math.abs(x) > 9) return [x, z, a]; }
  };
  const inYard = (x, z) => (x * x) / (yardX * yardX) + (z * z) / (yardZ * yardZ) < 1;
  let i = 0;
  while (i < NT) {
    const [x, z] = ring(0.66, 0.97); if (inYard(x, z)) continue;
    const s = 0.7 + rnd() * 0.9; _o.position.set(x, 0, z); _o.rotation.set(0, rnd() * 6.28, 0); _o.scale.set(s, s * (0.8 + rnd() * 0.6), s); _o.updateMatrix();
    tuft.setMatrixAt(i, _o.matrix); tuft.setColorAt(i, _c.set(['#5fa844', '#6db54d', '#4f9a3a', '#7cc35a'][i % 4])); i++;
  }
  i = 0;
  while (i < NF) {
    const [x, z] = ring(0.68, 0.96); if (inYard(x, z)) continue;
    const s = 0.045 + rnd() * 0.035; _o.position.set(x, 0.12 + rnd() * 0.12, z); _o.rotation.set(0, 0, 0); _o.scale.set(s, s * 0.7, s); _o.updateMatrix();
    flower.setMatrixAt(i, _o.matrix); flower.setColorAt(i, _c.set(['#fff6f0', '#ffd23a', '#f58fb4', '#ffffff', '#c8a0f0'][i % 5])); i++;
  }
  for (i = 0; i < NP; i++) { // sỏi viền mép sân
    const a = rnd() * 6.283, k = 0.98 + rnd() * 0.06, s = 0.05 + rnd() * 0.09;
    _o.position.set(Math.cos(a) * yardX * k, 0.01, Math.sin(a) * yardZ * k); _o.rotation.set(0, rnd() * 3, 0); _o.scale.set(s * 1.3, s * 0.6, s); _o.updateMatrix();
    peb.setMatrixAt(i, _o.matrix); peb.setColorAt(i, _c.set(['#b8b2a6', '#d6cfc2', '#9e978b'][i % 3]));
  }
  root.add(tuft, flower, peb);
}

// ===== DÂN LÀNG ĐI XEM HỘI (instanced: thân, đầu, nón, tay) =====
const SHIRT = ['#7a4a2e', '#2f4f8a', '#b8322a', '#4f8a3a', '#e8d9b8', '#3a2a22', '#c9762e', '#8b5bb5', '#e07aa0', '#f0f0ea'];
const SKIN = ['#f4d2ad', '#e8bd92', '#f0c9a0', '#d9a87c'];
// spots: [[x,z],...] đặt sẵn (vd hai bên đường đua), mặt quay về điểm look [x,z]; bỏ trống = vòng quanh sân
export function makeCrowd(root, { rx, rz, q, spots = null, look = null }) {
  const N = spots ? spots.length : q !== 'cao' ? 26 : 46;
  const body = new InstancedMesh(new CylinderGeometry(0.16, 0.25, 0.5, 10), tm('#ffffff'), N);
  const head = new InstancedMesh(new SphereGeometry(0.19, 12, 9), tm('#ffffff'), N);
  const hat = new InstancedMesh(new ConeGeometry(0.33, 0.2, 14), tm('#ecd79c'), N);
  const arm = new InstancedMesh(new CylinderGeometry(0.045, 0.045, 0.3, 6), tm('#ffffff'), N * 2);
  const eye = new InstancedMesh(new SphereGeometry(0.025, 6, 4), new MeshBasicMaterial({ color: '#2a1a12' }), N * 2);
  const P = [];
  for (let i = 0; i < N; i++) {
    // vòng sau và hai bên sân (góc -200°..20°), chừa nửa trước cho máy quay
    const a = Math.PI * (-1.12 + (i / N) * 1.24) + (rnd() - 0.5) * 0.05;
    const row = i % 2, d = 1 + row * 0.07;
    const x = spots ? spots[i][0] : Math.cos(a) * rx * d, z = spots ? spots[i][1] : Math.sin(a) * rz * d;
    if (!spots) { if (z < -8.6 && Math.abs(x) < 3.2) continue; // chừa lối đồi/nhà phía sau chính giữa
    if ([[-10.8, -6.4, 3], [-11.8, -0.6, 1.6], [-7.9, -7.7, 0.9], [7.9, -7.7, 0.9], [10.4, -4.5, 1.4], [9.2, -2.2, 1]].some(([ex, ez, er]) => Math.hypot(x - ex, z - ez) < er)) continue; } // không đứng lấn đình, lều, trống, chòi, bếp
    const lx = look ? (typeof look === 'function' ? look(x, z)[0] : look[0]) : 0, lz = look ? (typeof look === 'function' ? look(x, z)[1] : look[1]) : 0;
    P.push({ x, z, y: spots ? spots[i][2] || 0 : 0, ry: Math.atan2(lx - x, lz - z), s: 0.95 + rnd() * 0.3, ph: rnd() * 6.28, sp: 1.6 + rnd() * 1.4, hat: rnd() < 0.55, wave: rnd() < 0.35 });
    const k = P.length - 1;
    body.setColorAt(k, _c.set(SHIRT[(i * 7) % SHIRT.length])); head.setColorAt(k, _c.set(SKIN[i % 4]));
    arm.setColorAt(k * 2, _c.set(SHIRT[(i * 7) % SHIRT.length])); arm.setColorAt(k * 2 + 1, _c.set(SHIRT[(i * 7) % SHIRT.length]));
  }
  for (const im of [body, head, hat, arm, eye]) im.count = im === arm || im === eye ? P.length * 2 : P.length;
  root.add(body, head, hat, arm, eye);
  let hype = 0;
  const put = (im, k, x, y, z, ry, rx2, rz2, s) => { _o.position.set(x, y, z); _o.rotation.set(rx2, ry, rz2); _o.scale.setScalar(s); _o.updateMatrix(); im.setMatrixAt(k, _o.matrix); };
  const tick = (dt, t) => {
    hype = Math.max(0, hype - dt * 0.45);
    P.forEach((p, k) => {
      const ex = Math.min(1, 0.25 + hype), hop = Math.max(0, Math.sin(t * p.sp * (1 + hype * 1.6) + p.ph)) * (0.03 + ex * 0.16) * p.s;
      const c = Math.cos(p.ry), s = Math.sin(p.ry), fx = s, fz = c; // hướng mặt
      const y0 = hop + p.y;
      put(body, k, p.x, y0 + 0.25 * p.s, p.z, p.ry, 0, 0, p.s);
      put(head, k, p.x, y0 + 0.66 * p.s, p.z, p.ry, 0, 0, p.s);
      put(hat, k, p.x, p.hat ? y0 + 0.84 * p.s : -5, p.z, p.ry, 0, 0, p.s);
      // tay: vẫy khi hào hứng
      const up = (p.wave || hype > 0.3) ? 2.4 + Math.sin(t * 9 + p.ph) * 0.4 : 0.25;
      for (const sd of [-1, 1]) {
        const ax = p.x + c * sd * 0.2 * p.s, az = p.z - s * sd * 0.2 * p.s;
        const lift = sd > 0 || hype > 0.3 ? up : 0.25;
        put(arm, k * 2 + (sd > 0 ? 1 : 0), ax + c * sd * Math.sin(lift) * 0.12 * p.s, y0 + (0.42 + Math.cos(lift) * -0.12 + (lift > 1 ? 0.2 : 0)) * p.s, az - s * sd * Math.sin(lift) * 0.12 * p.s, p.ry, 0, -sd * lift, p.s);
      }
      for (const sd of [-1, 1]) put(eye, k * 2 + (sd > 0 ? 1 : 0), p.x + c * sd * 0.065 * p.s + fx * 0.17 * p.s, y0 + 0.68 * p.s, p.z - s * sd * 0.065 * p.s + fz * 0.17 * p.s, p.ry, 0, 0, p.s);
    });
    for (const im of [body, head, hat, arm, eye]) im.instanceMatrix.needsUpdate = true;
  };
  return { tick, cheer: (k = 1) => { hype = Math.min(1.6, hype + k); } };
}

// ===== CỜ ĐUÔI NHEO, PHƯỚN, TRỐNG, LỀU =====
const FLAG = ['#d8452f', '#f2c14e', '#2f6fb8', '#4f9d3a', '#ffffff', '#e07aa0'];
export function makeBunting(root, lines, q) {
  // mỗi dây: [x1,y1,z1,x2,y2,z2,sag]
  const tri = new BufferGeometry(); tri.setAttribute('position', new Float32BufferAttribute([-0.13, 0, 0, 0.13, 0, 0, 0, -0.32, 0], 3)); tri.computeVertexNormals();
  const per = q !== 'cao' ? 12 : 20, N = lines.length * per;
  const im = new InstancedMesh(tri, new MeshToonMaterial({ color: '#ffffff', gradientMap: toonG, side: DoubleSide }), N);
  const rope = new MeshBasicMaterial({ color: '#6b4a30' });
  const F = [];
  lines.forEach(([x1, y1, z1, x2, y2, z2, sag], L) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([x1 + (x2 - x1) * u, y1 + (y2 - y1) * u - Math.sin(u * Math.PI) * sag, z1 + (z2 - z1) * u]); }
    for (let i = 0; i < 24; i++) { // dây = đoạn trụ mảnh
      const [ax, ay, az] = pts[i], [bx, by, bz] = pts[i + 1], dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz);
      const seg = new Mesh(new CylinderGeometry(0.012, 0.012, len, 4), rope); seg.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
      seg.lookAt(bx, by, bz); seg.rotateX(Math.PI / 2); root.add(seg);
    }
    for (let i = 0; i < per; i++) {
      const u = (i + 0.5) / per, x = x1 + (x2 - x1) * u, y = y1 + (y2 - y1) * u - Math.sin(u * Math.PI) * sag, z = z1 + (z2 - z1) * u;
      F.push({ x, y, z, ry: Math.atan2(x2 - x1, z2 - z1) + Math.PI / 2, ph: u * 9 + L });
      im.setColorAt(F.length - 1, _c.set(FLAG[(i + L) % FLAG.length]));
    }
  });
  root.add(im);
  return (dt, t) => {
    F.forEach((f, k) => { _o.position.set(f.x, f.y, f.z); _o.rotation.set(Math.sin(t * 3.2 + f.ph) * 0.35, f.ry, 0); _o.scale.setScalar(1); _o.updateMatrix(); im.setMatrixAt(k, _o.matrix); });
    im.instanceMatrix.needsUpdate = true;
  };
}
export function phuon(col = '#d8452f', h = 4.2) { // cây phướn: cột tre + dải vải dài đung đưa + chóp
  const g = new Group();
  for (let k = 0; k < 4; k++) { const c = new Mesh(new CylinderGeometry(0.06, 0.07, h / 4, 8), tm(k % 2 ? '#c9ad5c' : '#b89a4a')); c.position.set(0, h / 8 + k * h / 4, 0); g.add(c); }
  const top = new Mesh(new ConeGeometry(0.1, 0.3, 8), tm('#f2c14e')); top.position.y = h + 0.12; g.add(top);
  const cloth = new Group(); cloth.position.set(0.05, h - 0.15, 0); g.add(cloth);
  const segs = [];
  for (let i = 0; i < 6; i++) { const s = new Mesh(new BoxGeometry(0.02, 0.38, 0.42), tm(i % 2 ? col : '#f2c14e')); s.position.set(0, -0.19, 0.21); const p = new Group(); p.position.y = i ? -0.38 : 0; p.add(s); (segs[i - 1] || cloth).add(p); segs.push(p); }
  g.userData.tick = (t, ph = 0) => segs.forEach((s, i) => { s.rotation.y = Math.sin(t * 3 - i * 0.7 + ph) * (0.12 + i * 0.04); });
  return g;
}
export function trongHoi(s = 1) { // trống hội đỏ trên giá chữ X
  const g = new Group();
  const drum = new Mesh(new CylinderGeometry(0.42 * s, 0.42 * s, 0.6 * s, 20), tm('#b8322a')); drum.rotation.z = Math.PI / 2; drum.position.y = 0.75 * s; g.add(drum);
  for (const sd of [-1, 1]) {
    const face = new Mesh(new CylinderGeometry(0.4 * s, 0.4 * s, 0.02, 20), tm('#f3e2b8')); face.rotation.z = Math.PI / 2; face.position.set(sd * 0.31 * s, 0.75 * s, 0); g.add(face);
    const ring = new Mesh(new CylinderGeometry(0.43 * s, 0.43 * s, 0.05 * s, 20), tm('#f2c14e')); ring.rotation.z = Math.PI / 2; ring.position.set(sd * 0.27 * s, 0.75 * s, 0); g.add(ring);
    for (const k of [-1, 1]) { const leg = new Mesh(new CylinderGeometry(0.035 * s, 0.035 * s, 1.0 * s, 6), tm('#6b4528')); leg.position.set(sd * 0.2 * s, 0.4 * s, 0); leg.rotation.x = k * 0.5; g.add(leg); }
  }
  const dot = new Mesh(new CylinderGeometry(0.16 * s, 0.16 * s, 0.025, 16), tm('#f2c14e')); dot.rotation.z = Math.PI / 2; dot.position.set(0.325 * s, 0.75 * s, 0); g.add(dot);
  return g;
}
function stripeTex(a, b) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 8; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(i * 8, 0, 8, 8); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; return t;
}
export function leuHang(a = '#d8452f', b = '#fbf3e0') { // lều hàng nước mái sọc + bàn + ấm chén + chum
  const g = new Group();
  for (const x of [-0.8, 0.8]) for (const z of [-0.5, 0.5]) { const p = new Mesh(new CylinderGeometry(0.04, 0.04, 1.5, 6), tm('#7a5638')); p.position.set(x, 0.75, z); g.add(p); }
  const roof = new Mesh(new ConeGeometry(1.25, 0.55, 4, 1, true), tm('#ffffff', stripeTex(a, b))); roof.rotation.y = Math.PI / 4; roof.scale.set(1.1, 1, 0.75); roof.position.y = 1.75; roof.material.side = DoubleSide; g.add(roof);
  for (let i = 0; i < 8; i++) { const fr = new Mesh(new ConeGeometry(0.1, 0.16, 3), tm(i % 2 ? a : b)); fr.rotation.x = Math.PI; const u = (i + 0.5) / 8; fr.position.set(-0.95 + u * 1.9, 1.42, 0.66); g.add(fr); }
  const tb = new Mesh(new BoxGeometry(1.3, 0.06, 0.6), tm('#9a6b43')); tb.position.y = 0.6; g.add(tb);
  for (const x of [-0.55, 0.55]) { const l = new Mesh(new BoxGeometry(0.06, 0.6, 0.5), tm('#7a5638')); l.position.set(x, 0.3, 0); g.add(l); }
  const pot = new Mesh(new SphereGeometry(0.11, 10, 8), tm('#3f6f8a')); pot.scale.y = 0.8; pot.position.set(-0.3, 0.72, 0); g.add(pot);
  for (let i = 0; i < 3; i++) { const cup = new Mesh(new CylinderGeometry(0.035, 0.028, 0.05, 8), tm('#f4f0e6')); cup.position.set(0.05 + i * 0.12, 0.66, 0.08); g.add(cup); }
  const chum = new Mesh(new SphereGeometry(0.28, 12, 9), tm('#8a5a33')); chum.scale.y = 1.15; chum.position.set(0.95, 0.3, 0.4); g.add(chum);
  const fruit = new Mesh(new SphereGeometry(0.1, 8, 6), tm('#f0a92e')); fruit.position.set(0.3, 0.72, -0.12); g.add(fruit);
  return g;
}
export function longDen(n, x1, z1, x2, z2, h = 3.2, sag = 0.5) { // dây đèn lồng đỏ (không đèn thật → nhẹ máy)
  const g = new Group(), L = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, x = x1 + (x2 - x1) * u, z = z1 + (z2 - z1) * u, y = h - Math.sin(u * Math.PI) * sag;
    const l = new Group(); l.position.set(x, y, z);
    const b = new Mesh(new SphereGeometry(0.17, 12, 9), new MeshBasicMaterial({ color: i % 3 === 1 ? '#ffb02e' : '#ff4a32' })); b.scale.y = 0.85; b.position.y = -0.22; l.add(b);
    const cap = new Mesh(new CylinderGeometry(0.08, 0.08, 0.05, 8), tm('#f2c14e')); cap.position.y = -0.06; l.add(cap);
    const tas = new Mesh(new CylinderGeometry(0.015, 0.015, 0.18, 4), tm('#f2c14e')); tas.position.y = -0.46; l.add(tas);
    g.add(l); L.push(l);
  }
  g.userData.tick = (t) => L.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.7 + i) * 0.08; });
  return g;
}

// ===== GẮN VÀO ĐẢO =====
export function buildHoi(world, { rx, rz, yardX, yardZ, q }) {
  const root = new Group(); world.add(root);
  scatterGreens(root, { rx, rz, yardX, yardZ, q });
  const crowd = makeCrowd(root, { rx: yardX + 0.9, rz: yardZ + 0.7, q });
  const ticks = [crowd.tick];
  // cờ đuôi nheo: 3 dây giăng qua phía sau và hai bên sân (cao, không che sân chơi)
  ticks.push(makeBunting(root, [
    [-9.5, 4.6, -7.6, 9.5, 4.6, -7.6, 0.9],
    [-9.5, 4.6, -7.6, -10.6, 4.2, 3.5, 0.7],
    [9.5, 4.6, -7.6, 10.6, 4.2, 3.5, 0.7],
  ], q));
  // phướn ở 4 góc
  const ph = [];
  [[-9.5, -7.6, '#d8452f'], [9.5, -7.6, '#2f6fb8'], [-10.6, 3.5, '#4f9d3a'], [10.6, 3.5, '#8b5bb5']].forEach(([x, z, c], i) => { const p = phuon(c, 4.8); p.position.set(x, 0, z); p.rotation.y = i * 1.3; root.add(p); ph.push(p); });
  ticks.push((dt, t) => ph.forEach((p, i) => p.userData.tick(t, i)));
  // trống hội hai bên + lều hàng nước
  [[-7.9, -7.7, 0.5], [7.9, -7.7, -0.5]].forEach(([x, z, r]) => { const d = trongHoi(1); d.position.set(x, 0, z); d.rotation.y = r; root.add(d); });
  [[-11.8, -0.6, 1.3, '#d8452f'], [13.0, -6.0, -1.0, '#2f6fb8']].forEach(([x, z, r, c]) => { const l = leuHang(c); l.position.set(x, 0, z); l.rotation.y = r; root.add(l); });
  // đèn lồng giăng phía sau
  const ld = longDen(q !== 'cao' ? 7 : 11, -7, -8.4, 7, -8.4, 3.4, 0.6); root.add(ld);
  ticks.push((dt, t) => ld.userData.tick(t));
  root.userData = { tick: (dt, t) => ticks.forEach(f => f(dt, t)), cheer: crowd.cheer };
  return root.userData;
}
