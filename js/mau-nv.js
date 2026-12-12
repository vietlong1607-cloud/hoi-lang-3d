// MẪU NHÂN VẬT CHO ANH LONG CHỌN (12/12) — chỉ chạy khi link có ?mau=a|b|c, KHÔNG đụng game thật.
// A: KayKit Adventurers (CC0, Kay Lousberg) tô lại áo màu đội + nón lá
// B: "hạt đậu" tự dựng bằng code (thân tròn, mắt to, má hồng)
// C: búp bê chibi đầu to tự dựng bằng code
import {
  GLTFLoader, cloneSkinned, AnimationMixer, Group, Mesh, Box3, Vector3, Color,
  CapsuleGeometry, SphereGeometry, ConeGeometry, TorusGeometry, CylinderGeometry, LatheGeometry, Vector2,
  MeshBasicMaterial, MeshToonMaterial, CanvasTexture, SRGBColorSpace, DataTexture, RedFormat, NearestFilter,
} from '../vendor/three.min.js';

const grad = (() => { const t = new DataTexture(new Uint8Array([120, 200, 255]), 3, 1, RedFormat); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; })();
const T = hex => new MeshToonMaterial({ color: new Color(hex), gradientMap: grad });
const B = hex => new MeshBasicMaterial({ color: new Color(hex) });
const SKIN = '#ffd2b0', HAIR = '#2b211c', PANTS = '#2f2a3a', NON = '#ecd28c';
const shade = (hex, k) => '#' + new Color(hex).multiplyScalar(k).getHexString();
const mesh = (g, m, p = [0, 0, 0], s = [1, 1, 1]) => { const o = new Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.castShadow = true; return o; };

// nón lá: chóp nhọn + vành mỏng + quai đỏ
function nonLa(r) {
  const g = new Group();
  g.add(mesh(new ConeGeometry(r, r * 0.62, 28, 1, true), T(NON), [0, r * 0.31, 0]));
  g.children[0].material.side = 2;
  g.add(mesh(new TorusGeometry(r * 0.98, r * 0.035, 6, 32), T(shade(NON, 0.8)), [0, 0.005, 0]));
  g.children[1].rotation.x = Math.PI / 2;
  for (let i = 1; i <= 3; i++) { const v = mesh(new TorusGeometry(r * (1 - i * 0.22), r * 0.012, 4, 28), T(shade(NON, 0.85)), [0, r * 0.62 * i * 0.22, 0]); v.rotation.x = Math.PI / 2; g.add(v); }
  return g;
}
// mặt dễ thương: mắt to có chấm sáng, má hồng, miệng cười
function face(R, z0, y0, k = 1) {
  const g = new Group();
  for (const sx of [-1, 1]) {
    g.add(mesh(new SphereGeometry(0.07 * k, 16, 12), B('#1d1622'), [sx * 0.13 * k, y0, z0], [1, 1.25, 0.6]));
    g.add(mesh(new SphereGeometry(0.024 * k, 8, 6), B('#ffffff'), [sx * 0.13 * k + 0.022 * k, y0 + 0.035 * k, z0 + 0.04 * k]));
    g.add(mesh(new SphereGeometry(0.05 * k, 12, 8), B('#ff9a9a'), [sx * 0.21 * k, y0 - 0.085 * k, z0 - 0.01 * k], [1.2, 0.7, 0.4]));
  }
  const m = mesh(new TorusGeometry(0.045 * k, 0.012 * k, 6, 16, Math.PI), B('#7a2f2f'), [0, y0 - 0.1 * k, z0 + 0.01 * k]);
  m.rotation.z = Math.PI; g.add(m);
  return g;
}
// thân áo bà ba: hình chuông, cổ tròn, hàng cúc giữa
function aoBaBa(hex, h, r0, r1) {
  const pts = [new Vector2(0.001, 0), new Vector2(r1, 0), new Vector2(r1 * 0.98, h * 0.25), new Vector2(r0 * 1.05, h * 0.8), new Vector2(r0 * 0.7, h), new Vector2(0.001, h)];
  const g = new Group(); g.add(mesh(new LatheGeometry(pts, 28), T(hex)));
  for (let i = 0; i < 3; i++) { const y = h * (0.25 + i * 0.22), rr = r1 + (r0 * 1.05 - r1) * ((y / h - 0.25) / 0.55); g.add(mesh(new SphereGeometry(0.022, 8, 6), T('#fff6e0'), [0, y, rr * 0.99])); }
  return g;
}

// ---------- B: hạt đậu ----------
function makeBean(hex) {
  const root = new Group(), body = new Group(); root.add(body);
  body.add(mesh(new CapsuleGeometry(0.4, 0.5, 8, 24), T(hex), [0, 0.7, 0]));
  body.add(mesh(new SphereGeometry(0.33, 24, 16), T(SKIN), [0, 0.98, 0.22], [1, 0.8, 0.66]));   // khuôn mặt
  body.add(face(0.3, 0.425, 0.99, 1.05));
  body.add(mesh(new TorusGeometry(0.33, 0.035, 8, 28), T(shade(hex, 0.75)), [0, 0.74, 0.0], [1.15, 1.15, 1]).rotateX(Math.PI / 2)); // cổ áo
  for (let i = 0; i < 3; i++) body.add(mesh(new SphereGeometry(0.03, 8, 6), T('#fff6e0'), [0, 0.6 - i * 0.12, 0.395 - i * 0.005]));
  body.add(mesh(new CapsuleGeometry(0.39, 0.12, 6, 24), T(PANTS), [0, 0.32, 0], [1.01, 1, 1.01]));
  const armL = new Group(), armR = new Group(); armL.position.set(-0.4, 0.78, 0); armR.position.set(0.4, 0.78, 0);
  for (const [a, s] of [[armL, -1], [armR, 1]]) { a.add(mesh(new CapsuleGeometry(0.09, 0.2, 4, 12), T(hex), [s * 0.04, -0.15, 0])); a.add(mesh(new SphereGeometry(0.085, 12, 8), T(SKIN), [s * 0.05, -0.3, 0])); a.rotation.z = s * 0.35; body.add(a); }
  for (const s of [-1, 1]) body.add(mesh(new SphereGeometry(0.12, 12, 8), T('#3a2b24'), [s * 0.16, 0.06, 0.06], [1, 0.6, 1.4]));
  const hat = nonLa(0.42); hat.position.set(0, 1.27, -0.02); body.add(hat);
  let t = 0;
  return { root, update(dt) { t += dt; body.position.y = Math.abs(Math.sin(t * 2.2)) * 0.06; body.scale.set(1 + Math.sin(t * 4.4) * 0.02, 1 - Math.sin(t * 4.4) * 0.02, 1); armR.rotation.z = 2.5 + Math.sin(t * 7) * 0.35; armL.rotation.z = -0.35 - Math.sin(t * 2.2) * 0.1; } };
}

// ---------- C: búp bê chibi ----------
function makeChibi(hex) {
  const root = new Group(), body = new Group(); root.add(body);
  body.add(aoBaBa(hex, 0.36, 0.17, 0.25)); body.children[0].position.y = 0.2;
  for (const s of [-1, 1]) { body.add(mesh(new CapsuleGeometry(0.075, 0.1, 4, 12), T(PANTS), [s * 0.1, 0.13, 0])); body.add(mesh(new SphereGeometry(0.085, 12, 8), T('#3a2b24'), [s * 0.1, 0.04, 0.04], [1, 0.6, 1.4])); }
  const head = new Group(); head.position.y = 0.88; body.add(head);
  head.add(mesh(new SphereGeometry(0.4, 32, 24), T(SKIN), [0, 0, 0], [1.05, 0.95, 1]));
  const hair = mesh(new SphereGeometry(0.425, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.42), T(HAIR), [0, 0.02, -0.02], [1.06, 1, 1.04]); hair.rotation.x = -0.32; head.add(hair);
  head.add(mesh(new SphereGeometry(0.43, 24, 16, Math.PI * 1.08, Math.PI * 0.84, Math.PI * 0.3, Math.PI * 0.42), T(HAIR), [0, 0, -0.03], [1.04, 1, 1]));
  
  head.add(face(0.4, 0.37, -0.04, 1.25));
  for (const s of [-1, 1]) head.add(mesh(new SphereGeometry(0.06, 10, 8), T(SKIN), [s * 0.41, -0.03, 0]));
  const armL = new Group(), armR = new Group(); armL.position.set(-0.2, 0.5, 0); armR.position.set(0.2, 0.5, 0);
  for (const [a, s] of [[armL, -1], [armR, 1]]) { a.add(mesh(new CapsuleGeometry(0.065, 0.14, 4, 12), T(hex), [s * 0.02, -0.11, 0])); a.add(mesh(new SphereGeometry(0.06, 10, 8), T(SKIN), [s * 0.02, -0.23, 0])); a.rotation.z = s * 0.3; body.add(a); }
  const hat = nonLa(0.5); hat.position.set(0, 0.3, -0.02); hat.rotation.x = -0.1; head.add(hat);
  let t = 0;
  return { root, update(dt) { t += dt; body.position.y = Math.abs(Math.sin(t * 2.2)) * 0.05; head.rotation.z = Math.sin(t * 2.2) * 0.08; armR.rotation.z = 1.1 + Math.sin(t * 7) * 0.35; armL.rotation.z = -0.3 - Math.sin(t * 2.2) * 0.1; } };
}

// ---------- A: KayKit ----------
const KAY = new URL('../assets/nv-thu/Rogue.glb', import.meta.url).href;
let kayP = null;
function makeKay(hex) {
  const root = new Group(); let mixer = null;
  kayP = kayP || new GLTFLoader().loadAsync(KAY);
  kayP.then(g => {
    const m = cloneSkinned(g.scene);
    const keep = /Rogue_(Body|Head|ArmLeft|ArmRight|LegLeft|LegRight)$/;
    m.traverse(o => { if (o.isMesh && !keep.test(o.name)) o.visible = false; });
    // tô lại các ô áo (xanh lá/xanh ngọc) trong bảng màu thành màu đội
    const src = g.parser.json && m.getObjectByName('Rogue_Body').material.map.image;
    const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; const c = cv.getContext('2d'); c.drawImage(src, 0, 0);
    const cw = cv.width / 8, ch = cv.height / 4; // ô màu 128x256: (0,1)(1,1) là áo, (3,2) là quần
    for (const [cx, cy, col] of [[0, 1, hex], [1, 1, hex], [3, 2, PANTS]]) { const gr = c.createLinearGradient(0, cy * ch, 0, (cy + 1) * ch); gr.addColorStop(0, shade(col, 1.15)); gr.addColorStop(1, shade(col, 0.7)); c.fillStyle = gr; c.fillRect(cx * cw, cy * ch, cw, ch); }
    const tex = new CanvasTexture(cv); tex.flipY = false; tex.colorSpace = SRGBColorSpace;
    m.traverse(o => { if (o.isMesh) o.material = new MeshToonMaterial({ map: tex, gradientMap: grad }), o.castShadow = true; });
    m.updateMatrixWorld(true);
    const bb = new Box3().setFromObject(m.getObjectByName('Rogue_Body')); const all = new Box3(); m.traverse(o => { if (o.isMesh && o.visible) all.expandByObject(o); });
    const K = 1.25 / (all.max.y - all.min.y); m.scale.setScalar(K); root.add(m); root.updateMatrixWorld(true);
    let headB = null; m.traverse(o => { if (o.isBone && /^head$/i.test(o.name)) headB = o; });
    const hb = new Box3().setFromObject(m.getObjectByName('Rogue_Head'));
    const hat = nonLa((hb.max.x - hb.min.x) * 0.8);
    if (headB) { m.updateMatrixWorld(true); hat.position.set((hb.min.x + hb.max.x) / 2, hb.max.y - (hb.max.y - hb.min.y) * 0.14, (hb.min.z + hb.max.z) / 2); root.add(hat); hat.updateMatrixWorld(true); headB.attach(hat); }
    mixer = new AnimationMixer(m);
    const clip = g.animations.find(a => a.name === 'Cheer') || g.animations[0]; mixer.clipAction(clip).play();
    void bb;
  });
  return { root, update(dt) { if (mixer) mixer.update(dt); } };
}

export function makeMau(kind, hex) {
  return kind === 'a' ? makeKay(hex) : kind === 'b' ? makeBean(hex) : makeChibi(hex);
}
