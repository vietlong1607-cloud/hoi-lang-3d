// CẢNH ĐƯỜNG LÀNG cho mẫu "Khiêng chum qua làng" (anh Long 13/12: bỏ rơi nước, khiêng đồ dễ vỡ vượt chướng ngại).
// Ruộng lúa hai bên bờ, mương nước có cầu tre (có tay vịn, không rơi), lũy tre, giếng làng có cần vọt, ngõ gạch hẹp,
// cổng làng: bỏ, vì máy quay nhìn từ sau lưng nên cột cổng che người khiêng, sân đình + dân làng ở đích. Máy yếu (GFX khác 'cao') giảm số lượng.
import { Group, Mesh, InstancedMesh, Object3D, Color, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, PlaneGeometry, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, Vector3 } from '../../vendor/three.min.js';
import { tm, makeCrowd, longDen } from '../hoi.js?v=713824b9';
import { chua } from './khieng-canh.js?v=713824b9';

const rnd = (() => { let s = 4242; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const _o = new Object3D(), _c = new Color();

function signTex(text, bg, fg, w = 768, h = 170) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = '#f2c14e'; x.lineWidth = 12; x.strokeRect(10, 10, w - 20, h - 20);
  x.fillStyle = fg; x.font = `900 ${Math.round(h * 0.48)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 4);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
function tre(h = 3.2) { // khóm tre: vài cây cong + tán lá nón
  const g = new Group();
  for (let i = 0; i < 4; i++) {
    const a = rnd() * 6.28, lean = 0.08 + rnd() * 0.15, hh = h * (0.75 + rnd() * 0.35);
    const st = new Mesh(new CylinderGeometry(0.035, 0.05, hh, 5), tm('#8fae4a')); st.position.set(Math.cos(a) * 0.15, hh / 2, Math.sin(a) * 0.15); st.rotation.set(Math.sin(a) * lean, 0, Math.cos(a) * lean); g.add(st);
    const lf = new Mesh(new ConeGeometry(0.55, 1.3, 6), tm(i % 2 ? '#5f9a3a' : '#4f8a32')); lf.position.set(Math.cos(a) * (0.15 + hh * lean), hh - 0.2, Math.sin(a) * (0.15 + hh * lean)); lf.rotation.x = Math.PI; lf.scale.y = 0.8; g.add(lf);
    const lf2 = new Mesh(new ConeGeometry(0.45, 1.0, 6), tm('#6fae45')); lf2.position.copy(lf.position); lf2.position.y += 0.35; g.add(lf2);
  }
  return g;
}

// cần vọt múc nước giếng: trả { g, arm } để xoay arm.rotation.z (0 = nằm ngang chắn đường, 0.9 = vểnh lên)
export function canVot() {
  const g = new Group();
  const well = new Mesh(new CylinderGeometry(0.42, 0.46, 0.55, 14), tm('#9c9688')); well.position.y = 0.27; g.add(well);
  const wat = new Mesh(new CylinderGeometry(0.34, 0.34, 0.02, 14), new MeshBasicMaterial({ color: '#3f8fb0' })); wat.position.y = 0.5; g.add(wat);
  const post = new Mesh(new CylinderGeometry(0.06, 0.08, 1.3, 6), tm('#7a5a2e')); post.position.set(0.55, 0.65, 0); g.add(post);
  const fork = new Mesh(new BoxGeometry(0.16, 0.08, 0.08), tm('#7a5a2e')); fork.position.set(0.55, 1.28, 0); g.add(fork);
  const arm = new Group(); arm.position.set(0.55, 1.3, 0); g.add(arm);
  const pole = new Mesh(new CylinderGeometry(0.035, 0.045, 3.4, 6), tm('#c9a35c')); pole.rotation.z = Math.PI / 2; pole.position.x = -1.2; arm.add(pole); // tay dài chìa ra đường
  for (let i = 0; i < 6; i++) { const n = new Mesh(new CylinderGeometry(0.05, 0.05, 0.03, 6), tm('#a8843f')); n.rotation.z = Math.PI / 2; n.position.x = -2.8 + i * 0.55; arm.add(n); } // đốt tre
  const stone = new Mesh(new SphereGeometry(0.2, 8, 6), tm('#7a746a')); stone.scale.set(1.2, 0.9, 1); stone.position.x = 0.5; arm.add(stone); // đá đối trọng
  const rope = new Mesh(new CylinderGeometry(0.008, 0.008, 0.55, 3), tm('#5e4426')); rope.position.set(-2.85, -0.28, 0); arm.add(rope);
  const bucket = new Mesh(new CylinderGeometry(0.11, 0.08, 0.16, 8), tm('#6b4528')); bucket.position.set(-2.85, -0.6, 0); arm.add(bucket);
  return { g, arm, bucket };
}
// gà / vịt nhỏ (đầu quay theo hướng chạy)
export function conGa(vit = false) {
  const g = new Group(), c = vit ? '#fbfbf6' : ['#c87a3a', '#f4e9d8', '#8a4a2a'][Math.floor(rnd() * 3)];
  const body = new Mesh(new SphereGeometry(0.13, 10, 8), tm(c)); body.scale.set(1, 0.85, 1.25); body.position.y = 0.17; g.add(body);
  const head = new Mesh(new SphereGeometry(0.075, 8, 6), tm(c)); head.position.set(0, 0.32, 0.12); g.add(head);
  const beak = new Mesh(new ConeGeometry(0.03, 0.07, 5), tm(vit ? '#f2a03a' : '#f2c14e')); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.31, 0.21); if (vit) beak.scale.set(1.6, 0.7, 1.3); g.add(beak);
  if (!vit) { const comb = new Mesh(new BoxGeometry(0.02, 0.06, 0.08), tm('#d8452f')); comb.position.set(0, 0.4, 0.12); g.add(comb); }
  const tail = new Mesh(new ConeGeometry(0.06, 0.14, 5), tm(vit ? '#e8e8e0' : '#3a2a1c')); tail.position.set(0, 0.26, -0.15); tail.rotation.x = -0.9; g.add(tail);
  for (const s of [-1, 1]) { const l = new Mesh(new CylinderGeometry(0.012, 0.012, 0.12, 4), tm('#f2a03a')); l.position.set(s * 0.05, 0.05, 0); g.add(l); }
  g.userData.body = body; return g;
}

// ---------- con đường cho 1 làn: mặt đường theo từng đoạn (bờ đất / cầu tre / ngõ gạch / sân) ----------
export function laneDress(lane, P, Y0, yAt, kinds) {
  const dirt = tm('#b98d58'), grassEdge = tm('#7fb24c'), plank = [tm('#c9a35c'), tm('#b48a45')], brick = [tm('#b5553a'), tm('#a34a32')], yard = tm('#d9b98a'), post = tm('#7a5a2e'), rope = tm('#8a6a3a'), wall = tm('#c8b9a0'), wallTop = tm('#8a3a22');
  P.segs.forEach((g, si) => {
    const kind = kinds[si], rot = Math.atan2(g.ux, g.uz), nx = g.uz, nz = -g.ux;
    const n = kind === 'san' ? 1 : Math.max(1, Math.round(g.len / (kind === 'cau' ? 0.36 : 0.5)));
    for (let k = 0; k < n; k++) {
      const t0 = g.len * k / n, t1 = g.len * (k + 1) / n, sm = g.s0 + (t0 + t1) / 2, y = yAt(P, sm), cx = g.a[0] + g.ux * (t0 + t1) / 2, cz = g.a[1] + g.uz * (t0 + t1) / 2;
      const th = kind === 'cau' ? 0.08 : 0.24 + y;
      const m = kind === 'san' ? yard : kind === 'cau' ? plank[k % 2] : kind === 'ngo' ? brick[k % 2] : dirt;
      const pl = new Mesh(new BoxGeometry(g.w, th, (t1 - t0) - (kind === 'cau' || kind === 'ngo' ? 0.03 : 0) + (kind === 'bo' ? 0.02 : 0)), m);
      pl.position.set(cx, Y0 + y - th / 2, cz); pl.rotation.y = rot; lane.add(pl);
      if (kind === 'bo') { // mép cỏ hai bên bờ ruộng
        for (const sd of [-1, 1]) { const e = new Mesh(new BoxGeometry(0.1, th + 0.03, (t1 - t0) + 0.02), grassEdge); e.position.set(cx + sd * nx * (g.w / 2 + 0.03), Y0 + y - th / 2 + 0.015, cz + sd * nz * (g.w / 2 + 0.03)); e.rotation.y = rot; lane.add(e); }
      }
      if (kind === 'cau') { // cầu tre: cọc + tay vịn tre hai bên (có tay vịn nên không rơi)
        for (const sd of [-1, 1]) {
          if (k % 3 === 0) { const p = new Mesh(new CylinderGeometry(0.035, 0.04, 1.4, 5), post); p.position.set(cx + sd * nx * (g.w / 2 + 0.05), Y0 + y - 0.2, cz + sd * nz * (g.w / 2 + 0.05)); lane.add(p); }
          const r = new Mesh(new CylinderGeometry(0.025, 0.025, (t1 - t0) + 0.02, 5), rope); r.rotation.x = Math.PI / 2; r.rotation.y = rot; r.position.set(cx + sd * nx * (g.w / 2 + 0.05), Y0 + y + 0.45, cz + sd * nz * (g.w / 2 + 0.05)); lane.add(r);
        }
      }
      if (kind === 'ngo') { // tường gạch vôi hai bên ngõ, mái ngói đỏ trên đầu tường
        for (const sd of [-1, 1]) {
          const w = new Mesh(new BoxGeometry(0.16, 0.85, (t1 - t0) + 0.01), wall); w.position.set(cx + sd * nx * (g.w / 2 + 0.1), Y0 + 0.2, cz + sd * nz * (g.w / 2 + 0.1)); w.rotation.y = rot; lane.add(w);
          const cap = new Mesh(new BoxGeometry(0.26, 0.07, (t1 - t0) + 0.01), wallTop); cap.position.set(w.position.x, Y0 + 0.66, w.position.z); cap.rotation.y = rot; lane.add(cap);
        }
      }
    }
  });
}

// ---------- cảnh chung: đất, ruộng lúa, mương, lũy tre, cổng làng, sân đình ----------
export function buildLang(root, { T, laneX, P, q, Y0, mS }) {
  const lo = q !== 'cao', ticks = [], span = T * 3.4, end = P.end, W = span + 24;
  // nền đất + ruộng nước hai bên
  const ground = new Mesh(new BoxGeometry(W, 0.2, end + 26), tm('#8fb85a')); ground.position.set(0, Y0 - 0.34, -end / 2 - 2); root.add(ground);
  const paddyM = tm('#79a7a0');
  const NR = lo ? 380 : 900, rice = new InstancedMesh(new ConeGeometry(0.06, 0.32, 4), tm('#ffffff'), NR);
  for (let i = 0; i < NR; i++) {
    let x, z; do { x = (rnd() - 0.5) * (W - 2); z = 2 - rnd() * (end + 10); } while (lanesHit(x, T, laneX));
    _o.position.set(x, Y0 - 0.1, z); _o.rotation.set((rnd() - 0.5) * 0.3, rnd() * 3, (rnd() - 0.5) * 0.3); _o.scale.setScalar(0.8 + rnd() * 0.7); _o.updateMatrix(); rice.setMatrixAt(i, _o.matrix); rice.setColorAt(i, _c.set(['#7fbf45', '#9acb52', '#6aa83c', '#b7d35a'][i % 4]));
  }
  root.add(rice);
  // các ô ruộng nước (mặt nước xanh xám) chừa chỗ cho làn đường
  for (let r = 0; r < 6; r++) for (const sd of [-1, 1]) { const p = new Mesh(new BoxGeometry(5.5, 0.02, 4.2), paddyM); p.position.set(sd * (span / 2 + 3.4), Y0 - 0.23, -2.5 - r * 4.6); root.add(p); }
  // mương nước cắt ngang dưới cầu tre (không ai rơi được: cầu có tay vịn)
  const [mS0, mS1] = mS;
  const mz = -(mS0 + mS1) / 2, ml = mS1 - mS0 - 0.4;
  const water = new Mesh(new BoxGeometry(W, 0.05, ml), new MeshBasicMaterial({ color: '#4fa6c4' })); water.position.set(0, Y0 - 0.5, mz); root.add(water);
  for (const sd of [-1, 1]) { const bank = new Mesh(new BoxGeometry(W, 0.4, 0.2), tm('#7a6a4a')); bank.position.set(0, Y0 - 0.4, mz + sd * ml / 2); root.add(bank); }
  // vịt bơi dưới mương + lục bình
  const ducks = [];
  for (let i = 0; i < (lo ? 3 : 5); i++) { const d = new Group(); const b = new Mesh(new SphereGeometry(0.12, 8, 6), tm('#fbfbf6')); b.scale.set(1, 0.7, 1.4); d.add(b); const h = new Mesh(new SphereGeometry(0.07, 8, 6), tm('#fbfbf6')); h.position.set(0, 0.1, 0.13); d.add(h); const bk = new Mesh(new BoxGeometry(0.06, 0.02, 0.07), tm('#f2a03a')); bk.position.set(0, 0.09, 0.21); d.add(bk); root.add(d); ducks.push({ d, x0: (rnd() - 0.5) * W * 0.8, ph: rnd() * 6 }); }
  ticks.push((dt, t) => ducks.forEach(D => { const x = ((D.x0 + t * 0.35 + W / 2) % W) - W / 2; D.d.position.set(x, Y0 - 0.45 + Math.sin(t * 3 + D.ph) * 0.01, mz + Math.sin(t * 0.5 + D.ph) * ml * 0.25); D.d.rotation.y = Math.PI / 2; }));
  // lũy tre hai bên (dày ở mép ngoài cùng)
  for (let i = 0; i < (lo ? 10 : 18); i++) { const sd = i % 2 ? 1 : -1, b = tre(2.6 + rnd()); b.position.set(sd * (span / 2 + 5.5 + rnd() * 4), Y0 - 0.25, -1 - rnd() * (end + 6)); root.add(b); }
  // bù nhìn giữa ruộng
  for (const [x, z] of [[-(span / 2 + 2.6), -6], [span / 2 + 2.8, -13]]) { const g = new Group(); const st = new Mesh(new CylinderGeometry(0.03, 0.03, 1.4, 4), tm('#7a5a2e')); st.position.y = 0.7; g.add(st); const ar = new Mesh(new CylinderGeometry(0.025, 0.025, 0.9, 4), tm('#7a5a2e')); ar.rotation.z = Math.PI / 2; ar.position.y = 1.05; g.add(ar); const sh = new Mesh(new BoxGeometry(0.5, 0.4, 0.15), tm('#2f4f8a')); sh.position.y = 1.0; g.add(sh); const hd = new Mesh(new SphereGeometry(0.13, 8, 6), tm('#e8d4a0')); hd.position.y = 1.32; g.add(hd); const hat = new Mesh(new ConeGeometry(0.28, 0.16, 10), tm('#ecd79c')); hat.position.y = 1.47; g.add(hat); g.position.set(x, Y0 - 0.25, z); root.add(g); ticks.push((dt, t) => { g.rotation.z = Math.sin(t * 1.2 + x) * 0.05; }); }
  // cổng làng: bỏ, vì máy quay nhìn từ sau lưng nên cột cổng che người khiêng
  const gate = new Group(); gate.position.set(0, Y0 - 0.25, -2.7); /* cổng che máy quay (đã thử 13/12): không gắn vào cảnh */
  for (const sd of [-1, 1]) { const p = new Mesh(new BoxGeometry(0.35, 2.9, 0.35), tm('#d9c9a8')); p.position.set(sd * (span / 2 + 0.6), 1.45, 0); gate.add(p); const cap = new Mesh(new ConeGeometry(0.3, 0.35, 4), tm('#8a3a22')); cap.rotation.y = Math.PI / 4; cap.position.set(sd * (span / 2 + 0.6), 3.07, 0); gate.add(cap); }
  const gb = new Mesh(new BoxGeometry(span + 1.6, 0.5, 0.12), [tm('#7a2a1c'), tm('#7a2a1c'), tm('#7a2a1c'), tm('#7a2a1c'), new MeshBasicMaterial({ map: signTex('CỔNG LÀNG', '#b8322a', '#fff3c4') }), new MeshBasicMaterial({ map: signTex('CỔNG LÀNG', '#b8322a', '#fff3c4') })]); gb.position.y = 2.6; gate.add(gb);
  // sân đình đích: sân gạch chung, đình mái cong, cổng VỀ ĐÍCH, dân làng, đèn lồng
  const dz = -end - 1.2;
  const yardM = new Mesh(new BoxGeometry(span + 6, 0.22, 4.4), tm('#c9925f')); yardM.position.set(0, Y0 - 0.11, dz - 1.4); root.add(yardM);
  const hall = chua(1.3); hall.position.set(0, Y0, dz - 3.6); root.add(hall);
  const fg = new Group(); fg.position.set(0, Y0, dz + 0.6); root.add(fg);
  for (const sd of [-1, 1]) { const p = new Mesh(new CylinderGeometry(0.12, 0.14, 3.0, 10), tm('#b8322a')); p.position.set(sd * (span / 2 + 0.8), 1.5, 0); fg.add(p); }
  const fb = new Mesh(new BoxGeometry(Math.min(5, span + 1), 0.55, 0.08), [tm('#7a2a1c'), tm('#7a2a1c'), tm('#7a2a1c'), tm('#7a2a1c'), new MeshBasicMaterial({ map: signTex('SÂN ĐÌNH · VỀ ĐÍCH', '#b8322a', '#fff3c4') }), new MeshBasicMaterial({ map: signTex('SÂN ĐÌNH · VỀ ĐÍCH', '#b8322a', '#fff3c4') })]); fb.position.y = 2.7; fg.add(fb);
  const lamps = longDen(lo ? 5 : 8, -span / 2 - 0.6, 0, span / 2 + 0.6, 0, 3.0, 0.3); fg.add(lamps); ticks.push((dt, t) => lamps.userData.tick(t));
  const spots = [];
  for (let x = -span / 2 - 2; x <= span / 2 + 2; x += lo ? 0.9 : 0.6) spots.push([x + (rnd() - 0.5) * 0.2, dz - 1.6 - rnd() * 0.6, Y0]);
  for (const sd of [-1, 1]) for (let z = 0.6; z > -1.8; z -= 0.8) spots.push([sd * (span / 2 + 1.4 + rnd() * 0.4), z, Y0]);
  const crowd = makeCrowd(root, { q, spots, look: (x, z) => [x * 0.3, z > -3 ? z - 2 : z + 3] });
  ticks.push(crowd.tick);
  return { tick: (dt, t) => ticks.forEach(f => f(dt, t)), cheer: crowd.cheer };
}
function lanesHit(x, T, laneX) { for (let i = 0; i < T; i++) if (Math.abs(x - laneX(i)) < 1.7) return true; return false; }
