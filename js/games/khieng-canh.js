// CẢNH BIỂN MÀN KHIÊNG KIỆU QUA CẦU (anh Long 12/12: "map nhìn trông rộng ra, nhiều chi tiết hơn").
// - Cầu: cọc tre dưới nước, tay vịn dây thừng thấp, cột đèn lồng; bến đầu/cuối có sàn gỗ kê cọc.
// - Bến đích: chòi mái ngói cong, cổng VỀ ĐÍCH lớn, dân làng đứng đón hò reo.
// - Mặt biển: ghe buồm, thúng chai có người câu, đá ngầm sủi bọt, đèn hoa đăng trôi, phao, hải âu lượn,
//   cù lao xa có dừa, cá nhảy. Tất cả đung đưa theo sóng. Máy yếu (GFX 'vua') giảm số lượng.
import {
  Group, Mesh, InstancedMesh, Object3D, Color, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, PlaneGeometry,
  TorusGeometry, DodecahedronGeometry, MeshBasicMaterial, DoubleSide, CanvasTexture, SRGBColorSpace, Vector3,
} from '../../vendor/three.min.js';
import { tm, makeCrowd, longDen } from '../hoi.js?v=dceed434';
import { palm } from '../scene.js?v=dceed434';

const WY = -0.42; // mặt nước
const rnd = (() => { let s = 777; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const _o = new Object3D(), _c = new Color();

function signTex(text, bg, fg, w = 768, h = 160) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = '#f2c14e'; x.lineWidth = 12; x.strokeRect(10, 10, w - 20, h - 20);
  x.fillStyle = fg; x.font = `900 ${Math.round(h * 0.5)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 4);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
const rod = (a, b, r, m) => { // thanh nối 2 điểm
  const d = new Vector3().subVectors(b, a), len = d.length(), o = new Mesh(new CylinderGeometry(r, r, len, 5), m);
  o.position.copy(a).add(b).multiplyScalar(0.5); o.lookAt(b); o.rotateX(Math.PI / 2); return o;
};

// ---------- tay vịn + cọc + đèn cho 1 làn cầu (gọi trong buildCourse) ----------
export function bridgeDress(lane, P, Y0, yAt) {
  const rope = tm('#8a6a3a'), post = tm('#7a5a2e'), stilt = tm('#5e4426');
  let li = 0;
  P.segs.forEach((g) => {
    const wide = g.w > 2;
    if (wide) { // bến gỗ: cọc chống dưới nước + mép ván viền
      for (const t of [0.2, g.len - 0.2]) for (const sd of [-1, 1]) {
        const x = g.a[0] + g.ux * t + sd * g.uz * (g.w / 2 - 0.12), z = g.a[1] + g.uz * t - sd * g.ux * (g.w / 2 - 0.12);
        const s = new Mesh(new CylinderGeometry(0.09, 0.1, Y0 - WY + 0.4, 7), stilt); s.position.set(x, (Y0 + WY) / 2 - 0.2, z); lane.add(s);
      }
      return;
    }
    const n = Math.max(1, Math.round(g.len / 1.3));
    const top = [[], []];
    for (let k = 0; k <= n; k++) {
      const t = g.len * k / n, s = g.s0 + t, y = Y0 + yAt(P, Math.min(P.end - 0.01, s));
      for (const [i, sd] of [[0, -1], [1, 1]]) {
        const x = g.a[0] + g.ux * t + sd * g.uz * (g.w / 2 + 0.08), z = g.a[1] + g.uz * t - sd * g.ux * (g.w / 2 + 0.08);
        const p = new Mesh(new CylinderGeometry(0.035, 0.045, y - WY + 0.5, 6), post); p.position.set(x, (y + 0.5 + WY) / 2, z); lane.add(p);
        top[i].push(new Vector3(x, y + 0.45, z));
        // cột đèn lồng xen kẽ hai bên
        if ((li++ % 5) === 2) {
          const pl = new Mesh(new CylinderGeometry(0.03, 0.03, 0.9, 6), post); pl.position.set(x, y + 0.9, z); lane.add(pl);
          const arm = new Mesh(new BoxGeometry(0.03, 0.03, 0.22), post); arm.position.set(x + sd * 0.08, y + 1.32, z); arm.rotation.y = Math.atan2(g.uz, -g.ux); lane.add(arm);
          const lt = new Mesh(new SphereGeometry(0.1, 10, 8), new MeshBasicMaterial({ color: '#ff5a3a' })); lt.scale.y = 1.15; lt.position.set(x + sd * 0.14 * Math.abs(g.uz) , y + 1.18, z - sd * 0.14 * g.ux); lane.add(lt);
          const cap = new Mesh(new CylinderGeometry(0.05, 0.05, 0.03, 8), tm('#f2c14e')); cap.position.set(lt.position.x, y + 1.3, lt.position.z); lane.add(cap);
        }
      }
    }
    for (const side of top) for (let k = 0; k < side.length - 1; k++) {
      const a = side[k], b = side[k + 1], m = a.clone().add(b).multiplyScalar(0.5); m.y -= 0.08; // dây võng
      lane.add(rod(a, m, 0.014, rope), rod(m, b, 0.014, rope));
    }
  });
}

// ---------- vật trên biển ----------
function ghe(col = '#c23a2c') { // ghe buồm nâu
  const g = new Group();
  const hull = new Mesh(new SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), tm('#6b4528')); hull.material.side = DoubleSide; hull.scale.set(0.46, 0.38, 1.25); hull.position.y = 0.08; g.add(hull);
  const deck = new Mesh(new BoxGeometry(0.72, 0.05, 2.0), tm('#9a6b43')); deck.position.y = 0.06; g.add(deck);
  const eye = new Mesh(new SphereGeometry(0.06, 8, 6), tm('#fbf3e0')); eye.position.set(0.3, 0.0, 0.95); g.add(eye); // mắt thuyền
  const eye2 = eye.clone(); eye2.position.x = -0.3; g.add(eye2);
  const mast = new Mesh(new CylinderGeometry(0.035, 0.04, 2.2, 6), tm('#5e4426')); mast.position.set(0, 1.15, 0.1); g.add(mast);
  const sail = new Mesh(new PlaneGeometry(1.1, 1.5, 1, 4), tm(col)); sail.material.side = DoubleSide; sail.position.set(0, 1.25, -0.05); sail.rotation.y = Math.PI / 2; g.add(sail);
  for (let i = 0; i < 4; i++) { const b = new Mesh(new BoxGeometry(0.02, 0.025, 1.12), tm('#5e4426')); b.position.set(0, 0.6 + i * 0.42, -0.05); g.add(b); }
  const roof = new Mesh(new CylinderGeometry(0.38, 0.38, 0.7, 10, 1, true, 0, Math.PI), tm('#c9a35c')); roof.material.side = DoubleSide; roof.rotation.x = Math.PI / 2; roof.position.set(0, 0.1, -0.55); g.add(roof);
  return g;
}
function thung() { // thúng chai + người câu cá đội nón
  const g = new Group();
  const b = new Mesh(new SphereGeometry(0.45, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), tm('#7a5a2e')); b.material.side = DoubleSide; b.position.y = 0.15; g.add(b);
  const rim = new Mesh(new TorusGeometry(0.45, 0.04, 5, 18), tm('#5e4426')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.15; g.add(rim);
  const body = new Mesh(new CylinderGeometry(0.12, 0.18, 0.36, 8), tm('#2f4f8a')); body.position.y = 0.3; g.add(body);
  const head = new Mesh(new SphereGeometry(0.13, 10, 8), tm('#e8bd92')); head.position.y = 0.58; g.add(head);
  const hat = new Mesh(new ConeGeometry(0.25, 0.14, 12), tm('#ecd79c')); hat.position.y = 0.72; g.add(hat);
  const rodM = new Mesh(new CylinderGeometry(0.01, 0.015, 1.4, 4), tm('#5e4426')); rodM.position.set(0.45, 0.75, 0); rodM.rotation.z = -1.0; g.add(rodM);
  const line = new Mesh(new CylinderGeometry(0.004, 0.004, 1.0, 3), new MeshBasicMaterial({ color: '#ffffff' })); line.position.set(1.05, 0.62, 0); g.add(line);
  return g;
}
function culao(n = 3, s = 1) { // cù lao xa: bãi cát + cỏ + dừa
  const g = new Group();
  const sand = new Mesh(new SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), tm('#f0d9a0')); sand.scale.set(2.6 * s, 0.5 * s, 1.8 * s); sand.position.y = WY - 0.05; g.add(sand);
  const grass = new Mesh(new SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), tm('#6db54d')); grass.scale.set(1.7 * s, 0.6 * s, 1.1 * s); grass.position.y = WY; g.add(grass);
  for (let i = 0; i < n; i++) { const p = palm(0.6 * s + rnd() * 0.25, 0.1 + rnd() * 0.25); p.position.set((rnd() - 0.5) * 1.8 * s, WY + 0.4 * s, (rnd() - 0.5) * 1.0 * s); p.rotation.y = rnd() * 6; g.add(p); }
  const foam = new Mesh(new TorusGeometry(1, 0.06, 4, 32), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 })); foam.rotation.x = Math.PI / 2; foam.scale.set(2.65 * s, 1.85 * s, 1); foam.position.y = WY + 0.02; g.add(foam);
  return g;
}
export function chua(s = 1) { // chòi bến mái ngói cong
  const g = new Group();
  const floor = new Mesh(new BoxGeometry(2.4 * s, 0.12, 1.8 * s), tm('#9a6b43')); floor.position.y = 0.06; g.add(floor);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const p = new Mesh(new CylinderGeometry(0.07 * s, 0.08 * s, 1.6 * s, 8), tm('#b8322a')); p.position.set(x * 1.05 * s, 0.8 * s, z * 0.75 * s); g.add(p); }
  const roof = new Mesh(new ConeGeometry(1.95 * s, 0.75 * s, 4), tm('#8a3a22')); roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.85); roof.position.y = 1.95 * s; g.add(roof);
  const ridge = new Mesh(new BoxGeometry(0.9 * s, 0.08 * s, 0.1 * s), tm('#f2c14e')); ridge.position.y = 2.32 * s; g.add(ridge);
  for (const x of [-1, 1]) { const curl = new Mesh(new ConeGeometry(0.08 * s, 0.35 * s, 6), tm('#f2c14e')); curl.position.set(x * 0.5 * s, 2.45 * s, 0); curl.rotation.z = -x * 0.5; g.add(curl); }
  for (const x of [-1.38, 1.38]) for (const z of [-1, 1]) { const tip = new Mesh(new ConeGeometry(0.06 * s, 0.3 * s, 5), tm('#f2c14e')); tip.position.set(x * s, 1.62 * s, z * 1.0 * s); tip.rotation.z = -Math.sign(x) * 0.9; g.add(tip); }
  return g;
}

export function buildSea(root, { T, laneX, P, q }) {
  const lo = q !== 'cao', ticks = [];
  const span = T * 3.4, edge = span / 2 + 0.8; // mép ngoài cùng của các làn
  const end = P.end;
  // bến đích chung: sàn gỗ ngang qua mọi làn + chòi + cổng lớn + dân làng
  const dz = -end - 1.4;
  const deck = new Mesh(new BoxGeometry(span + 4, 0.2, 2.4), tm('#b48a45')); deck.position.set(0, 0.2, dz - 0.6); root.add(deck);
  for (let x = -span / 2 - 1.8; x <= span / 2 + 1.8; x += 1.2) for (const z of [dz + 0.4, dz - 1.6]) { const s = new Mesh(new CylinderGeometry(0.09, 0.1, 1.0, 6), tm('#5e4426')); s.position.set(x, -0.25, z); root.add(s); }
  const hall = chua(1.1); hall.position.set(0, 0.3, dz - 2.8); root.add(hall);
  const bigGate = new Group(); bigGate.position.set(0, 0.3, dz + 0.5); root.add(bigGate);
  for (const sd of [-1, 1]) { const p = new Mesh(new CylinderGeometry(0.12, 0.14, 3.2, 10), tm('#b8322a')); p.position.set(sd * (span / 2 + 0.9), 1.6, 0); bigGate.add(p); const cap = new Mesh(new SphereGeometry(0.18, 10, 8), tm('#f2c14e')); cap.position.set(sd * (span / 2 + 0.9), 3.28, 0); bigGate.add(cap); }
  const bw = Math.min(5, span + 1.2);
  const board = new Mesh(new BoxGeometry(bw, 0.6, 0.08), [tm('#7a2a1c'), tm('#7a2a1c'), tm('#7a2a1c'), tm('#7a2a1c'), new MeshBasicMaterial({ map: signTex('BẾN VỀ ĐÍCH', '#b8322a', '#fff3c4') }), new MeshBasicMaterial({ map: signTex('BẾN VỀ ĐÍCH', '#b8322a', '#fff3c4') })]);
  board.position.y = 2.95; bigGate.add(board);
  const beam = new Mesh(new BoxGeometry(span + 2.2, 0.12, 0.14), tm('#8a3a22')); beam.position.y = 3.3; bigGate.add(beam);
  const lamps = longDen(lo ? 5 : 8, -span / 2 - 0.6, 0, span / 2 + 0.6, 0, 3.2, 0.35); bigGate.add(lamps); ticks.push((dt, t) => lamps.userData.tick(t));
  const spots = [];
  for (let x = -span / 2 - 1.6; x <= span / 2 + 1.6; x += lo ? 0.9 : 0.6) spots.push([x + (rnd() - 0.5) * 0.2, dz - 1.2 - rnd() * 0.5, 0.3]);
  for (const sd of [-1, 1]) for (let z = -0.2; z > -2.2; z -= 0.7) spots.push([sd * (span / 2 + 1.3 + rnd() * 0.4), z, 0.29]); // bến đầu
  const crowd = makeCrowd(root, { q, spots, look: (x, z) => [x * 0.3, z > -3 ? z - 2 : z + 3] });
  ticks.push(crowd.tick);
  const deck0 = new Mesh(new BoxGeometry(span + 4, 0.2, 2.8), tm('#b48a45')); deck0.position.set(0, 0.19, -1.0); root.add(deck0); // bến xuất phát chung
  for (let x = -span / 2 - 1.8; x <= span / 2 + 1.8; x += 1.2) { const s = new Mesh(new CylinderGeometry(0.09, 0.1, 1.0, 6), tm('#5e4426')); s.position.set(x, -0.25, -2.3); root.add(s); }

  // ghe buồm hai bên
  const boats = [];
  const nb = lo ? 5 : 8;
  for (let i = 0; i < nb; i++) {
    const sd = i % 2 ? 1 : -1, b = ghe(['#c23a2c', '#d88a2e', '#8a3a22', '#b8322a'][i % 4]);
    b.position.set(sd * (edge + 1.6 + rnd() * 3.5), WY + 0.12, -2 - (i / nb) * (end + 4) - rnd() * 2); b.rotation.y = rnd() * 6.28; b.scale.setScalar(0.85 + rnd() * 0.4);
    root.add(b); boats.push({ o: b, ph: rnd() * 6, y: b.position.y, ry: b.rotation.y });
  }
  // thúng chai người câu
  for (let i = 0; i < (lo ? 3 : 5); i++) { const sd = i % 2 ? -1 : 1, b = thung(); b.position.set(sd * (edge + 0.5 + rnd() * 2), WY + 0.02, -3 - rnd() * end); b.rotation.y = sd > 0 ? Math.PI : 0; root.add(b); boats.push({ o: b, ph: rnd() * 6, y: b.position.y, ry: b.rotation.y, small: true }); }
  ticks.push((dt, t) => boats.forEach(b => { b.o.position.y = b.y + Math.sin(t * 1.6 + b.ph) * 0.06; b.o.rotation.z = Math.sin(t * 1.3 + b.ph) * (b.small ? 0.08 : 0.05); b.o.rotation.x = Math.sin(t * 1.1 + b.ph * 2) * 0.04; b.o.rotation.y = b.ry + Math.sin(t * 0.2 + b.ph) * 0.15; }));
  // đá ngầm + bọt
  const rocks = new InstancedMesh(new DodecahedronGeometry(1, 0), tm('#8a8478'), lo ? 14 : 26);
  const foamM = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false });
  const foams = [];
  for (let i = 0; i < rocks.count; i++) {
    const sd = i % 2 ? 1 : -1, x = sd * (edge + 0.6 + rnd() * 9), z = 1 - rnd() * (end + 6), s = 0.2 + rnd() * 0.5;
    _o.position.set(x, WY + s * 0.2, z); _o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); _o.scale.set(s * 1.3, s * 0.8, s); _o.updateMatrix(); rocks.setMatrixAt(i, _o.matrix); rocks.setColorAt(i, _c.set(['#8a8478', '#7a746a', '#9c9688'][i % 3]));
    if (i % 2 === 0) { const f = new Mesh(new TorusGeometry(s * 1.4, 0.04, 3, 18), foamM); f.rotation.x = Math.PI / 2; f.position.set(x, WY + 0.02, z); root.add(f); foams.push({ f, ph: rnd() * 6 }); }
  }
  root.add(rocks);
  ticks.push((dt, t) => { foams.forEach(({ f, ph }) => f.scale.setScalar(1 + Math.sin(t * 2 + ph) * 0.12)); });
  // đèn hoa đăng trôi (instanced: đế lá sen + ngọn đèn)
  const NL = lo ? 18 : 36;
  const leaf = new InstancedMesh(new CylinderGeometry(0.16, 0.12, 0.04, 8), tm('#e86a8a'), NL);
  const fire = new InstancedMesh(new SphereGeometry(0.05, 6, 5), new MeshBasicMaterial({ color: '#ffd23a' }), NL);
  const LP = [];
  for (let i = 0; i < NL; i++) { const sd = i % 2 ? 1 : -1; LP.push({ x: sd * (edge - 1.2 + rnd() * 3.5), z: 0.5 - rnd() * (end + 3), ph: rnd() * 6, c: ['#e86a8a', '#f2c14e', '#ffffff', '#f58fb4'][i % 4] }); leaf.setColorAt(i, _c.set(LP[i].c)); }
  root.add(leaf, fire);
  ticks.push((dt, t) => {
    LP.forEach((p, i) => {
      const x = p.x + Math.sin(t * 0.3 + p.ph) * 0.3, z = p.z + Math.cos(t * 0.25 + p.ph) * 0.3, y = WY + 0.03 + Math.sin(t * 1.8 + p.ph) * 0.03;
      _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(1); _o.updateMatrix(); leaf.setMatrixAt(i, _o.matrix);
      _o.position.y = y + 0.08; _o.scale.setScalar(0.8 + Math.sin(t * 9 + p.ph) * 0.2); _o.updateMatrix(); fire.setMatrixAt(i, _o.matrix);
    });
    leaf.instanceMatrix.needsUpdate = fire.instanceMatrix.needsUpdate = true;
  });
  // gợn sóng trắng lăn tăn khắp mặt biển (cung tròn mảnh, nhô lên hụp xuống)
  const NW = lo ? 40 : 90;
  const wav = new InstancedMesh(new TorusGeometry(0.35, 0.025, 3, 10, Math.PI * 0.7), new MeshBasicMaterial({ color: '#e9fbff', transparent: true, opacity: 0.75, depthWrite: false }), NW);
  const WV = [];
  for (let i = 0; i < NW; i++) { let x; do { x = (rnd() - 0.5) * (span + 22); } while (Math.abs(x) < edge - 0.6); WV.push({ x, z: 3 - rnd() * (end + 14), ph: rnd() * 6, s: 0.6 + rnd() * 0.8 }); }
  root.add(wav);
  ticks.push((dt, t) => {
    WV.forEach((w, i) => { const k = Math.sin(t * 1.4 + w.ph); _o.position.set(w.x + Math.sin(t * 0.5 + w.ph) * 0.2, WY + 0.01 + k * 0.02, w.z); _o.rotation.set(-Math.PI / 2, 0, 0.2); _o.scale.setScalar(w.s * (0.75 + 0.25 * k)); _o.updateMatrix(); wav.setMatrixAt(i, _o.matrix); });
    wav.instanceMatrix.needsUpdate = true;
  });
  // phao đỏ trắng
  for (let i = 0; i < 4; i++) { const sd = i % 2 ? 1 : -1, b = new Group(); const ball = new Mesh(new SphereGeometry(0.18, 10, 8), tm(i % 2 ? '#d8452f' : '#fbf3e0')); b.add(ball); const st = new Mesh(new CylinderGeometry(0.02, 0.02, 0.4, 4), tm('#333333')); st.position.y = 0.25; b.add(st); b.position.set(sd * (edge + 0.3), WY + 0.05, -4 - i * end / 4); root.add(b); boats.push({ o: b, ph: i, y: b.position.y, ry: 0, small: true }); }
  // cù lao xa + đảo hai bên
  [[-edge - 12, -end * 0.35, 1.2, 4], [edge + 13, -end * 0.6, 1.4, 5], [-edge - 7, -end - 9, 1.0, 3], [edge + 6, -end - 11, 1.3, 4], [0, -end - 16, 1.8, 6]].forEach(([x, z, s, n]) => { const c = culao(lo ? Math.min(n, 3) : n, s); c.position.set(x, 0, z); root.add(c); });
  // hải âu lượn vòng
  const gulls = [];
  for (let i = 0; i < (lo ? 3 : 6); i++) {
    const g = new Group(); const wm = tm('#fbfbf6');
    const body = new Mesh(new SphereGeometry(0.08, 8, 6), wm); body.scale.set(0.8, 0.7, 1.6); g.add(body);
    const wings = [];
    for (const sd of [-1, 1]) { const w = new Group(); const wing = new Mesh(new BoxGeometry(0.4, 0.015, 0.12), wm); wing.position.x = sd * 0.2; w.add(wing); const tip = new Mesh(new BoxGeometry(0.1, 0.016, 0.1), tm('#333333')); tip.position.x = sd * 0.38; w.add(tip); g.add(w); wings.push([w, sd]); }
    root.add(g); gulls.push({ g, wings, cx: (rnd() - 0.5) * (span + 8), cz: -rnd() * end, r: 2 + rnd() * 3, h: 3 + rnd() * 1.5, sp: 0.3 + rnd() * 0.3, ph: rnd() * 6 });
  }
  ticks.push((dt, t) => gulls.forEach(G => { const a = t * G.sp + G.ph; G.g.position.set(G.cx + Math.cos(a) * G.r, G.h + Math.sin(t * 1.3 + G.ph) * 0.2, G.cz + Math.sin(a) * G.r); G.g.rotation.y = -a; G.g.rotation.z = 0.25; G.wings.forEach(([w, sd]) => { w.rotation.z = sd * Math.sin(t * 7 + G.ph) * 0.5; }); }));
  // cá nhảy khỏi mặt nước
  const fish = new Mesh(new SphereGeometry(0.1, 8, 6), tm('#f2a03a')); fish.scale.set(0.6, 0.8, 1.8); root.add(fish);
  const ring = new Mesh(new TorusGeometry(0.3, 0.03, 3, 16), foamM); ring.rotation.x = Math.PI / 2; root.add(ring);
  let fj = { t: 9, x: 0, z: 0 };
  ticks.push((dt) => {
    fj.t += dt;
    if (fj.t > 4) { fj = { t: 0, x: (rnd() < 0.5 ? -1 : 1) * (edge + 0.5 + rnd() * 4), z: -2 - rnd() * end }; }
    const k = fj.t / 0.9; fish.visible = k < 1; ring.visible = k < 1.6;
    if (k < 1) { fish.position.set(fj.x + k * 0.8, WY + Math.sin(k * Math.PI) * 0.8, fj.z); fish.rotation.x = -1.2 + k * 2.4; fish.rotation.y = Math.PI / 2; }
    ring.position.set(fj.x + 0.8, WY + 0.02, fj.z); ring.scale.setScalar(0.3 + Math.max(0, k - 0.9) * 2); ring.material.opacity = 0.6;
  });
  return { tick: (dt, t) => ticks.forEach(f => f(dt, t)), cheer: crowd.cheer };
}
