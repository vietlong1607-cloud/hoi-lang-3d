// CẢNH + ĐỘNG TÁC NHẢY BAO BỐ (anh Long 12/12: "người cứ như lật đật, không có mấy hiệu ứng").
// - Bao tải gai thật: dáng phình đáy, miệng bao loe gấp nếp, dây buộc ngang bụng, vân sợi đan, dấu in "GẠO", miếng vá.
// - Động tác: nhún lấy đà (bẹp xuống) → bật (vươn dài, chúi người, vung tay) → tiếp đất (bẹp, nảy lò xo, bụi tung, vết bao in đất).
//   Nhảy 2 bước: vệt gió sau lưng. Ngã: chúi mặt đập đất, nảy lên, sao xoay quanh đầu, bò dậy.
// - Đường đua: làn đất có vạch vôi, rơm viền hai bên, cọc mốc có biển số, cổng XUẤT PHÁT, cổng VỀ ĐÍCH treo đèn lồng
//   có dải băng đỏ đứt khi người đầu tiên lao qua; dân làng đứng hai bên hò reo.
import {
  Group, Mesh, LatheGeometry, Vector2, Vector3, CylinderGeometry, BoxGeometry, PlaneGeometry, SphereGeometry, TorusGeometry,
  DodecahedronGeometry, CanvasTexture, SRGBColorSpace, RepeatWrapping, MeshBasicMaterial, DoubleSide, InstancedMesh, Object3D,
} from '../../vendor/three.min.js';
import { tm, makeCrowd, longDen } from '../hoi.js?v=713824b9';

// ---------- vân vải bao gai ----------
let BURLAP = null;
function burlapTex() {
  if (BURLAP) return BURLAP;
  const W = 256, c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d');
  x.fillStyle = '#c9a467'; x.fillRect(0, 0, W, W);
  for (let i = 0; i < W; i += 4) { // sợi dọc + ngang đan nhau
    x.fillStyle = i % 8 ? 'rgba(120,85,40,0.22)' : 'rgba(255,235,190,0.18)'; x.fillRect(i, 0, 2, W); x.fillRect(0, i, W, 2);
  }
  for (let i = 0; i < 1400; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(110,75,35,0.25)' : 'rgba(255,240,200,0.25)'; x.fillRect(Math.random() * W, Math.random() * W, 3, 1); }
  // dấu in GẠO + vòng tròn mực đỏ phai
  x.save(); x.translate(W * 0.5, W * 0.55); x.rotate(-0.08);
  x.strokeStyle = 'rgba(170,40,30,0.55)'; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 54, 0, 7); x.stroke();
  x.fillStyle = 'rgba(170,40,30,0.6)'; x.font = '900 40px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('GẠO', 0, 2);
  x.font = '700 14px sans-serif'; x.fillText('50 KG', 0, 34); x.restore();
  // miếng vá
  x.fillStyle = '#b08a4f'; x.fillRect(W * 0.08, W * 0.2, 46, 38); x.strokeStyle = 'rgba(80,50,20,0.7)'; x.setLineDash([4, 4]); x.lineWidth = 2; x.strokeRect(W * 0.08 + 3, W * 0.2 + 3, 40, 32);
  BURLAP = new CanvasTexture(c); BURLAP.colorSpace = SRGBColorSpace; BURLAP.wrapS = BURLAP.wrapT = RepeatWrapping; return BURLAP;
}
export function makeSack(ch) {
  const g = new Group(); ch.body.add(g);
  // dáng bao: đáy phình tròn, eo thắt ở dây, miệng loe gấp ra ngoài
  const prof = [[0, 0], [0.26, 0.005], [0.36, 0.04], [0.405, 0.11], [0.415, 0.22], [0.395, 0.33], [0.35, 0.41], [0.315, 0.45], [0.33, 0.48], [0.38, 0.52], [0.41, 0.555], [0.395, 0.575]]
    .map(([r, y]) => new Vector2(r, y));
  const geo = new LatheGeometry(prof, 22);
  // nếp nhăn: đẩy đỉnh ra vào theo góc (bao gai không tròn đều)
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), w = 1 + Math.sin(a * 7 + y * 9) * 0.035 + (y > 0.46 ? Math.sin(a * 11) * 0.06 : 0); p.setXYZ(i, x * w, y, z * w); }
  geo.computeVertexNormals();
  const tex = burlapTex();
  const sack = new Mesh(geo, tm('#ffffff', tex)); sack.material.side = DoubleSide; g.add(sack);
  const rope = new Mesh(new TorusGeometry(0.32, 0.028, 6, 24), tm('#8a6a3a')); rope.rotation.x = Math.PI / 2; rope.position.y = 0.45; g.add(rope);
  const knot = new Mesh(new SphereGeometry(0.05, 8, 6), tm('#8a6a3a')); knot.position.set(0.12, 0.45, 0.3); g.add(knot);
  for (const s of [-1, 1]) { const end = new Mesh(new CylinderGeometry(0.014, 0.01, 0.16, 5), tm('#8a6a3a')); end.position.set(0.12 + s * 0.03, 0.38, 0.32); end.rotation.z = s * 0.3; g.add(end); }
  g.scale.setScalar(ch.nv ? 0.95 : 1.1);
  ch.feet && (ch.feet.visible = false);
  ch.sack = g;
  return g;
}

// ---------- động tác ----------
const ease = (x) => x * x * (3 - 2 * x);
// k: 0..1 tiến độ lần nhảy (−1 = đứng đất), big: nhảy 2 bước. Trả về độ cao để đặt bóng.
export function poseJump(ch, k, big, dt) {
  const st = ch.bbA || (ch.bbA = { land: 0, lean: 0, sy: 1, ax: 0 });
  let h = 0, sy = 1, lean = 0, arm = 0;
  if (k >= 0) {
    const C = 0.16; // nhún lấy đà
    if (k < C) { const u = ease(k / C); sy = 1 - 0.24 * u; lean = 0.15 * u; arm = -0.3 * u; }
    else {
      const u = (k - C) / (1 - C); h = Math.sin(u * Math.PI) * (big ? 0.95 : 0.6);
      const v = Math.cos(u * Math.PI); // + đang lên, − đang xuống
      sy = 1 + 0.2 * Math.max(0, v) - 0.06 * Math.max(0, -v) + (u > 0.88 ? -0.18 * (u - 0.88) / 0.12 : 0);
      lean = 0.32 * Math.sin(u * Math.PI) + (big ? 0.12 : 0); arm = 1.5 * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5) * (u < 0.85 ? 1 : (1 - u) / 0.15);
    }
  } else {
    // vừa tiếp đất: bẹp rồi nảy lò xo tắt dần
    st.land = Math.max(0, st.land - dt);
    const L = st.land; if (L > 0) { const t = 0.38 - L; sy = 1 - 0.28 * Math.exp(-t * 9) * Math.cos(t * 26); lean = 0.12 * Math.exp(-t * 8); }
  }
  st.sy += (sy - st.sy) * Math.min(1, dt * 30); st.lean += (lean - st.lean) * Math.min(1, dt * 16); st.ax += (arm - st.ax) * Math.min(1, dt * 18);
  const xz = 1 / Math.sqrt(Math.max(0.5, st.sy)); // giữ thể tích: bẹp thì phình ngang
  ch.body.scale.set(xz, st.sy, xz);
  ch.body.position.y = h;
  if (!ch.fallen) ch.body.rotation.x = st.lean;
  if (ch.armL && ch.armR) { ch.armL.rotation.set(-0.3 - st.ax * 0.5, 0, -0.55 - st.ax); ch.armR.rotation.set(-0.3 - st.ax * 0.5, 0, 0.55 + st.ax); }
  return h;
}
export const landed = (ch) => { (ch.bbA || (ch.bbA = { land: 0, lean: 0, sy: 1, ax: 0 })).land = 0.38; };

// ---------- hiệu ứng ----------
const ringGeo = new TorusGeometry(1, 0.05, 4, 28);
export function landRing(stage, pos, big) { // vòng bụi loang trên mặt đất
  const mt = new MeshBasicMaterial({ color: '#f1e2c2', transparent: true, opacity: 0.8, depthWrite: false });
  const r = new Mesh(ringGeo, mt); r.rotation.x = Math.PI / 2; r.position.copy(pos).setY(0.04); stage.layer.add(r);
  let t = 0; const f = (dt) => { t += dt; const q = t / 0.45; r.scale.setScalar(0.25 + q * (big ? 0.9 : 0.6)); mt.opacity = 0.8 * (1 - q); if (q >= 1) { stage.frameFns.delete(f); stage.layer.remove(r); mt.dispose(); } };
  stage.frameFns.add(f);
}
const printGeo = new PlaneGeometry(0.62, 0.46);
let printMat = null;
export function sackPrint(root, x, z) { // vết bao in xuống đất, mờ dần
  printMat = printMat || (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const k = c.getContext('2d'); const gr = k.createRadialGradient(32, 24, 4, 32, 24, 28); gr.addColorStop(0, 'rgba(150,105,55,0.55)'); gr.addColorStop(1, 'rgba(150,105,55,0)'); k.fillStyle = gr; k.beginPath(); k.ellipse(32, 24, 30, 22, 0, 0, 7); k.fill(); const t = new CanvasTexture(c); return t; })();
  const m = new Mesh(printGeo, new MeshBasicMaterial({ map: printMat, transparent: true, depthWrite: false, opacity: 1 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.035, z); root.add(m);
  return m;
}
export function makeStars(ch) { // 3 ngôi sao vàng xoay quanh đầu khi ngã
  const g = new Group(); g.visible = false;
  for (let i = 0; i < 3; i++) { const s = new Mesh(new DodecahedronGeometry(0.06, 0), new MeshBasicMaterial({ color: i === 1 ? '#fff3a0' : '#ffd23a' })); s.scale.set(1, 1.4, 0.5); g.add(s); }
  ch.root.add(g); ch.stars = g; return g;
}
export function tickStars(ch, on, t, headY) {
  const g = ch.stars; if (!g) return; g.visible = on; if (!on) return;
  g.position.set(0, headY, 0);
  g.children.forEach((s, i) => { const a = t * 5 + i * 2.09; s.position.set(Math.cos(a) * 0.32, Math.sin(t * 7 + i) * 0.04, Math.sin(a) * 0.32); s.rotation.y = t * 6; });
}
export function makeWind(ch) { // vệt gió khi nhảy 2 bước
  const g = new Group(); g.visible = false;
  const mt = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false, side: DoubleSide });
  for (let i = 0; i < 4; i++) { const l = new Mesh(new PlaneGeometry(0.035, 0.55 + i * 0.1), mt); l.rotation.x = Math.PI / 2; l.position.set(-0.3 + i * 0.2, 0.35 + (i % 2) * 0.35, 0.7); g.add(l); }
  ch.root.add(g); ch.wind = g; g.userData.mt = mt; return g;
}

// ---------- chữ trên biển gỗ ----------
function signTex(text, bg = '#d8452f', fg = '#fff3c4', w = 512, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#f2c14e'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16);
  x.fillStyle = fg; x.font = `900 ${Math.round(h * 0.52)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 4);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}
const bambooPole = (h, r = 0.07) => {
  const g = new Group();
  const n = Math.max(2, Math.round(h / 0.55));
  for (let k = 0; k < n; k++) { const s = new Mesh(new CylinderGeometry(r, r * 1.05, h / n - 0.01, 8), tm(k % 2 ? '#c9b05a' : '#b9a04c')); s.position.y = h / n / 2 + k * h / n; g.add(s); const j = new Mesh(new CylinderGeometry(r * 1.18, r * 1.18, 0.03, 8), tm('#8f7a35')); j.position.y = (k + 1) * h / n; g.add(j); }
  return g;
};

// ---------- đường đua ----------
export function buildTrack(root, { n, laneX, LANE, z0, zEnd, q }) {
  const half = n * LANE / 2, len = z0 - zEnd, mid = (z0 + zEnd) / 2;
  // nền làn: đất nện đậm hơn sân + vạch vôi trắng giữa các làn (nét đứt)
  const bed = new Mesh(new BoxGeometry(half * 2 + 0.5, 0.03, len + 2.4), tm('#d9b77c')); bed.position.set(0, 0.012, mid); root.add(bed);
  for (let i = 0; i < n; i++) { const l = new Mesh(new BoxGeometry(LANE - 0.1, 0.034, len + 1.6), tm(i % 2 ? '#e6c891' : '#e0c085')); l.position.set(laneX(i), 0.016, mid); root.add(l); }
  const chalk = tm('#fffaf0');
  for (let i = 0; i <= n; i++) {
    const x = -half + i * LANE;
    for (let z = zEnd - 0.6; z < z0 + 0.8; z += 0.7) { const d = new Mesh(new BoxGeometry(0.05, 0.036, 0.4), chalk); d.position.set(x, 0.02, z + 0.2); root.add(d); }
  }
  // số làn sơn ở vạch xuất phát
  for (let i = 0; i < n; i++) { const p = new Mesh(new PlaneGeometry(0.42, 0.42), new MeshBasicMaterial({ map: signTex(String(i + 1), '#00000000', '#fffaf0', 128, 128), transparent: true })); p.rotation.x = -Math.PI / 2; p.position.set(laneX(i), 0.04, z0 + 0.75); root.add(p); }
  // rơm viền hai bên (instanced) + bó lạt
  const nb = Math.ceil((len + 2) / 0.9) * 2, bale = new InstancedMesh(new BoxGeometry(0.62, 0.36, 0.82), tm('#e8c35c'), nb), band = new InstancedMesh(new BoxGeometry(0.64, 0.37, 0.06), tm('#b38a35'), nb * 2);
  const o = new Object3D(); let bi = 0;
  for (const s of [-1, 1]) for (let z = zEnd - 0.8; z < z0 + 1.2 && bi < nb; z += 0.9) {
    o.position.set(s * (half + 0.62), 0.18, z); o.rotation.set(0, (Math.sin(z * 3.1 + s) * 0.06), 0); o.scale.set(1, 1, 1); o.updateMatrix(); bale.setMatrixAt(bi, o.matrix);
    for (const d of [-0.22, 0.22]) { o.position.set(s * (half + 0.62), 0.18, z + d); o.updateMatrix(); band.setMatrixAt(bi * 2 + (d > 0 ? 1 : 0), o.matrix); }
    bi++;
  }
  bale.count = bi; band.count = bi * 2; root.add(bale, band);
  // cọc mốc mỗi 5 bước: cọc tre + biển gỗ số bước + cờ đuôi nheo
  const SL = len / Math.round(len / 0.5);
  const steps = Math.round(len / 0.5);
  for (let s = 5; s < steps; s += 5) for (const sd of [-1, 1]) {
    const z = z0 - s * 0.5, pole = bambooPole(1.0, 0.035); pole.position.set(sd * (half + 0.98), 0, z); root.add(pole);
    const plank = new Mesh(new BoxGeometry(0.42, 0.24, 0.03), [tm('#9a6b43'), tm('#9a6b43'), tm('#9a6b43'), tm('#9a6b43'), new MeshBasicMaterial({ map: signTex(s + ' bước', '#9a6b43', '#fff3c4', 256, 128) }), tm('#9a6b43')]);
    plank.position.set(sd * (half + 0.98), 0.8, z); plank.rotation.y = sd * 0.35; root.add(plank);
    const fl = new Mesh(new PlaneGeometry(0.3, 0.18), new MeshBasicMaterial({ color: ['#d8452f', '#2f6fb8', '#4f9d3a', '#f2c14e'][s / 5 % 4], side: DoubleSide })); fl.position.set(sd * (half + 0.98) + 0.15, 1.0, z); root.add(fl);
  }
  // XUẤT PHÁT: sơn chữ nằm trên mặt đường sau vạch + 2 cọc tre thấp cắm cờ (không treo băng ngang để khỏi che người)
  const sp = new Mesh(new PlaneGeometry(Math.min(half * 2, 2.4), Math.min(half * 2, 2.4) / 3.4), new MeshBasicMaterial({ map: signTex('XUẤT PHÁT', '#00000000', '#fffaf0', 768, 226), transparent: true, depthWrite: false }));
  sp.rotation.x = -Math.PI / 2; sp.position.set(0, 0.04, z0 + 1.42); root.add(sp);
  for (const s of [-1, 1]) {
    const p = bambooPole(1.3); p.position.set(s * (half + 0.45), 0, z0 + 0.25); root.add(p);
    const fl = new Mesh(new PlaneGeometry(0.5, 0.32), new MeshBasicMaterial({ color: '#2f6fb8', side: DoubleSide })); fl.position.set(s * (half + 0.45) - s * 0.25, 1.15, z0 + 0.25); root.add(fl);
  }  const sline = new Mesh(new BoxGeometry(half * 2 + 0.2, 0.04, 0.1), chalk); sline.position.set(0, 0.03, z0 + 0.25); root.add(sline);
  // cổng VỀ ĐÍCH: 2 cột tre quấn vải đỏ, mái tre, biển, đèn lồng, ô cờ caro, dải băng đỏ ngang ngực
  const gate = new Group(); gate.position.z = zEnd; root.add(gate);
  for (const s of [-1, 1]) {
    const p = bambooPole(2.5, 0.09); p.position.x = s * (half + 0.3); gate.add(p);
    for (let k = 0; k < 6; k++) { const w = new Mesh(new TorusGeometry(0.1, 0.022, 5, 12), tm('#d8452f')); w.rotation.x = Math.PI / 2 + 0.3; w.position.set(s * (half + 0.3), 0.3 + k * 0.33, 0); gate.add(w); }
    const cap = new Mesh(new SphereGeometry(0.13, 10, 8), tm('#f2c14e')); cap.position.set(s * (half + 0.3), 2.62, 0); gate.add(cap);
  }
  const beam = new Mesh(new CylinderGeometry(0.07, 0.07, half * 2 + 1.1, 8), tm('#b9a04c')); beam.rotation.z = Math.PI / 2; beam.position.y = 2.42; gate.add(beam);
  const board = new Mesh(new BoxGeometry(Math.min(2.6, half * 2 + 0.2), 0.46, 0.06), [tm('#7a2a1c'), tm('#7a2a1c'), tm('#7a2a1c'), tm('#7a2a1c'), new MeshBasicMaterial({ map: signTex('VỀ ĐÍCH', '#b8322a', '#fff3c4', 768, 160) }), new MeshBasicMaterial({ map: signTex('VỀ ĐÍCH', '#b8322a', '#fff3c4', 768, 160) })]);
  board.position.set(0, 2.08, 0.08); gate.add(board); // đèn treo lùi sau biển: không che chữ, gần đích vẫn trong khung
  const lamps = longDen(Math.max(3, n + 1), -half - 0.1, -0.3, half + 0.1, -0.3, 2.36, 0.12); gate.add(lamps);
  const cw = 0.25, nc = Math.ceil(half * 2 / cw);
  for (let i = 0; i < nc; i++) for (let j = 0; j < 2; j++) { const c = new Mesh(new BoxGeometry(cw, 0.038, cw), tm((i + j) % 2 ? '#2a1a12' : '#fffaf0')); c.position.set(-half + cw / 2 + i * cw, 0.03, (j - 0.5) * cw); gate.add(c); }
  // dải băng: 2 nửa, người đầu tiên chạm thì đứt bay ra hai bên
  const tape = []; for (const s of [-1, 1]) { const tp = new Mesh(new BoxGeometry(half + 0.25, 0.07, 0.015), tm('#e8322a')); tp.position.set(s * (half + 0.25) / 2, 0.85, 0.02); gate.add(tp); tape.push(tp); }
  let cut = 0;
  // dân làng hai bên đường đua, mặt nhìn vào làn
  const spots = [];
  for (const s of [-1, 1]) for (let z = zEnd + 0.4; z < z0 + 0.6; z += q === 'cao' ? 0.95 : 1.6) spots.push([s * (half + 1.55 + (Math.abs(z * 7) % 1) * 0.35), z + (s > 0 ? 0.3 : 0)]);
  const crowd = makeCrowd(root, { q, spots, look: (x, z) => [0, z - 1.2] });
  return {
    gate, lamps, crowd,
    tick(dt, t) {
      crowd.tick(dt, t); lamps.userData.tick(t);
      if (cut) { cut += dt; tape.forEach((tp, i) => { const s = i ? 1 : -1; tp.rotation.z = s * Math.min(1.4, cut * 5); tp.rotation.y = s * Math.min(0.8, cut * 2); tp.position.y = Math.max(0.05, 0.85 - cut * 1.2); }); }
    },
    cutTape() { if (!cut) { cut = 0.001; crowd.cheer(1.5); } },
  };
}
