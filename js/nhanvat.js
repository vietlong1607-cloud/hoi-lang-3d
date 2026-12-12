// NHÂN VẬT MỚI (12/12, anh Long duyệt đổi đồ hoạ): mẫu Kenney Mini Characters (CC0, assets/nv/NGUON.txt)
// có sẵn động tác đi/chạy/nhảy/ngã. Tô lại: áo màu đội (kiểu áo bà ba), quần sẫm, đội nón lá (mùa Noel thì mũ Noel).
// Giữ NGUYÊN giao diện cũ của makeToHe (root, body, head, armL, armR, feet, torso, tag, shadow, face, mood)
// để 7 trò không phải viết lại: trò xoay tay/đầu thì đè lên động tác, không đụng thì động tác tự chạy.
import {
  GLTFLoader, cloneSkinned, AnimationMixer, LoopOnce, LoopRepeat, Group, Object3D, Vector3, Quaternion, Box3,
  MeshToonMaterial, CanvasTexture, DataTexture, RedFormat, NearestFilter, LinearFilter, SRGBColorSpace,
  Bone, Skeleton, SkinnedMesh, Float32BufferAttribute, Color, Sprite, SpriteMaterial,
} from '../vendor/three.min.js';

// BONG BÓNG BIỂU CẢM cho nhân vật chibi (mặt vẽ sẵn không đổi được): vẽ bằng canvas, dùng chung
const MOOD = {};
function moodTex(m) {
  if (MOOD[m]) return MOOD[m];
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.strokeStyle = '#5a3a22'; g.lineWidth = 10;
  g.beginPath(); g.arc(128, 116, 100, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(60, 190); g.lineTo(36, 246); g.lineTo(104, 210); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 116, 95, 0, Math.PI * 2); g.fill();
  const face = { vui: '#ffd23f', buon: '#9cc9f5', ngac: '#ffd23f', gang: '#ff8a5c' }[m] || '#ffd23f';
  g.fillStyle = face; g.beginPath(); g.arc(128, 116, 72, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#3b2412'; g.fillStyle = '#3b2412'; g.lineWidth = 9; g.lineCap = 'round';
  const L = (pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
  if (m === 'vui') { L([88, 104, 102, 88, 116, 104]); L([140, 104, 154, 88, 168, 104]); g.beginPath(); g.arc(128, 126, 34, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = '#e2534a'; g.beginPath(); g.arc(128, 146, 16, 0, Math.PI); g.fill(); }
  else if (m === 'buon') { L([86, 96, 112, 82]); L([170, 96, 144, 82]); g.beginPath(); g.arc(102, 112, 8, 0, 7); g.arc(154, 112, 8, 0, 7); g.fill(); g.beginPath(); g.arc(128, 168, 26, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); g.fillStyle = '#3d8be0'; g.beginPath(); g.moveTo(102, 124); g.quadraticCurveTo(88, 150, 102, 156); g.quadraticCurveTo(116, 150, 102, 124); g.fill(); }
  else if (m === 'ngac') { g.beginPath(); g.arc(102, 104, 11, 0, 7); g.arc(154, 104, 11, 0, 7); g.fill(); L([88, 80, 114, 76]); L([142, 76, 168, 80]); g.beginPath(); g.ellipse(128, 152, 15, 20, 0, 0, 7); g.fill(); }
  else { L([86, 94, 114, 106]); L([170, 94, 142, 106]); L([94, 112, 112, 116]); L([162, 112, 144, 116]); g.fillStyle = '#fff'; g.fillRect(100, 136, 56, 24); g.strokeRect(100, 136, 56, 24); L([114, 136, 114, 160]); L([128, 136, 128, 160]); L([142, 136, 142, 160]); g.fillStyle = '#5ab4f0'; g.beginPath(); g.moveTo(186, 60); g.quadraticCurveTo(172, 84, 186, 90); g.quadraticCurveTo(200, 84, 186, 60); g.fill(); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return (MOOD[m] = t);
}
const BASE = new URL('../assets/nv/', import.meta.url).href;
// 12/12 tối: 6 nhân vật chibi tròn mềm (Dreamina vẽ → Tripo dựng 3D, assets/nv/NGUON.txt).
// Tripo bản miễn phí không có xương, Mixamo không gắn được dáng đầu to → TỰ gắn xương lúc nạp (rigChibi),
// xương đặt tên y như Kenney để mượn luôn động tác đi/chạy/nhảy/ngã của Kenney.
export const NV_PICK = ['co-thon-nu', 'ong-do', 'nong-dan', 'chu-be', 'ba-cu', 'linh'];
const KENNEY = ['male-c', 'male-e']; // male-c: lấy động tác; male-e: ông Noel
const lib = {};
let ready = false, loading = null;
export const nvReady = () => ready;
export function loadNV() {
  if (loading) return loading;
  const ld = new GLTFLoader();
  loading = Promise.all(KENNEY.map(n => ld.loadAsync(BASE + 'character-' + n + '.glb').then(g => { lib[n] = prep(g, n); })))
    .then(() => Promise.all(NV_PICK.map(n => ld.loadAsync(BASE + n + '.glb').then(g => { lib[n] = rigChibi(g, n, lib['male-c']); }))))
    .then(() => { ready = true; }).catch(e => { console.warn('Không nạp được nhân vật mới, dùng tò he cũ', e); });
  return loading;
}

// TỰ GẮN XƯƠNG cho mẫu chibi đứng chữ T (cao 1, chân ở y=0, mặt nhìn +Z):
// đo lưới để tìm hông, vai, cổ; mỗi đỉnh chia cho đầu / tay / chân / thân theo vị trí, mép nối pha mềm.
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rigChibi(gltf, name, KP) {
  let src = null; gltf.scene.traverse(o => { if (o.isMesh && !src) src = o; });
  const geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld);
  const p = geo.attributes.position, n = p.count;
  const bb = new Box3().setFromBufferAttribute(p), H = bb.max.y - bb.min.y;
  const X = i => p.getX(i), Y = i => (p.getY(i) - bb.min.y) / H, Z = i => p.getZ(i);
  // tay: đỉnh xa tâm nhất trong khoảng thân (bỏ vành nón ở cao)
  let ax = 0; for (let i = 0; i < n; i++) { const y = Y(i); if (y > 0.15 && y < 0.62) ax = Math.max(ax, Math.abs(X(i))); }
  let sy = 0, c = 0; for (let i = 0; i < n; i++) { const y = Y(i); if (y > 0.15 && y < 0.62 && Math.abs(X(i)) > ax * 0.85) { sy += y; c++; } }
  const armY = sy / c;
  // bề ngang thân ngay dưới tay = vai
  const half = (y0, y1) => { let m = 0; for (let i = 0; i < n; i++) { const y = Y(i); if (y > y0 && y < y1) m = Math.max(m, Math.abs(X(i))); } return m; };
  let tMin = 1, tMax = 0; for (let i = 0; i < n; i++) { const y = Y(i), x = Math.abs(X(i)); if (x > ax * 0.85 && Math.abs(y - armY) < 0.15) { tMin = Math.min(tMin, y); tMax = Math.max(tMax, y); } }
  const thick = Math.max(0.03, (tMax - tMin) / 2);
  const shX = Math.min(ax * 0.75, half(armY - thick - 0.08, armY - thick - 0.02) * 0.92);
  // cổ: lát hẹp nhất phía trên tay; hông: khe giữa hai chân cao nhất (váy dài thì lấy 0,2)
  let neckY = armY + thick + 0.03, best = 9;
  for (let y = armY + thick * 0.6; y < Math.min(0.8, armY + 0.25); y += 0.01) { const w = half(y, y + 0.012); if (w > 0 && w < best) { best = w; neckY = y; } }
  let hipY = 0.2;
  for (let y = 0.02; y < armY - 0.08; y += 0.01) {
    let mid = 0, l = 0, r = 0;
    for (let i = 0; i < n; i++) { const yy = Y(i); if (yy < y || yy > y + 0.012) continue; const x = X(i); if (Math.abs(x) < 0.015) mid++; else if (x < 0) l++; else r++; }
    if (!mid && l && r) hipY = y + 0.02; else if (y > 0.08) break;
  }
  hipY = Math.min(Math.max(hipY, armY * 0.55), armY - 0.1); // chân chibi dính nhau: hông ít nhất ~nửa chiều cao tới tay
  let lx = 0, lc = 0, zc = 0, zn = 0;
  for (let i = 0; i < n; i++) { const y = Y(i); if (y < hipY - 0.04) { lx += Math.abs(X(i)); lc++; } if (Math.abs(y - armY) < 0.05 && Math.abs(X(i)) < shX) { zc += Z(i); zn++; } }
  const legX = lc ? lx / lc : 0.08; zc = zn ? zc / zn : 0;
  // trọng số 4 khớp/đỉnh: 0 root, 1 leg-left(+x), 2 leg-right(−x), 3 torso, 4 arm-left(+x), 5 arm-right(−x), 6 head
  const si = new Float32Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = X(i), y = Y(i), ax2 = Math.abs(x);
    const h = sstep(neckY - 0.02, neckY + 0.03, y);
    const inArm = Math.abs(y - armY) < thick * 1.6 + 0.03 && y < neckY + 0.02;
    const a = inArm ? sstep(shX - 0.03, shX + 0.05, ax2) * (1 - h) : 0;
    const lg = (1 - sstep(hipY - 0.07, hipY + 0.01, y)) * (1 - h - a);
    const t = Math.max(0, 1 - h - a - lg);
    const k = i * 4;
    si[k] = 6; sw[k] = h; si[k + 1] = x >= 0 ? 4 : 5; sw[k + 1] = a; si[k + 2] = x >= 0 ? 1 : 2; sw[k + 2] = lg; si[k + 3] = 3; sw[k + 3] = t;
  }
  geo.setAttribute('skinIndex', new Float32BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new Float32BufferAttribute(sw, 4));
  // khung xương cùng tên, cùng cây như Kenney (quay nghỉ = 0 nên động tác Kenney dùng thẳng)
  const s = H, y0 = bb.min.y;
  const mk = (nm, x, y, z) => { const b = new Bone(); b.name = nm; b.position.set(x, y, z); return b; };
  const root = mk('root', 0, 0, 0);
  const legL = mk('leg-left', legX * 1, y0 + hipY * s, zc), legR = mk('leg-right', -legX, y0 + hipY * s, zc);
  const torso = mk('torso', 0, y0 + hipY * s, zc);
  const armL = mk('arm-left', shX, (armY - hipY) * s, 0), armR = mk('arm-right', -shX, (armY - hipY) * s, 0);
  const head = mk('head', 0, (neckY - hipY) * s, 0);
  root.add(legL, legR, torso); torso.add(armL, armR, head);
  const bones = [root, legL, legR, torso, armL, armR, head];
  const mat0 = src.material;
  const sk = new SkinnedMesh(geo, mat0); sk.name = name + '-mesh';
  const scene = new Group(); scene.add(root, sk); scene.updateMatrixWorld(true);
  sk.bind(new Skeleton(bones));
  // động tác Kenney: quay giữ nguyên; dời chỗ thì đổi theo tỉ lệ + vị trí nghỉ của xương mới
  const kRest = {}; KP.gltf.scene.traverse(o => { if (o.isBone) kRest[o.name] = o.position.clone(); });
  const rest = Object.fromEntries(bones.map(b => [b.name, b.position.clone()]));
  const ks = H / KP.H, clips = {};
  for (const [nm, clip] of Object.entries(KP.clips)) {
    const c2 = clip.clone();
    for (const tr of c2.tracks) {
      const [bn, prop] = tr.name.split('.');
      if (prop !== 'position' || !rest[bn] || !kRest[bn]) continue;
      const v = tr.values, r = rest[bn], kr = kRest[bn];
      for (let j = 0; j < v.length; j += 3) { v[j] = r.x + (v[j] - kr.x) * ks; v[j + 1] = r.y + (v[j + 1] - kr.y) * ks; v[j + 2] = r.z + (v[j + 2] - kr.z) * ks; }
    }
    clips[nm] = c2;
  }
  // khung đầu (toạ độ mẫu) cho kính/khăn bịt mắt của các trò
  const hb = new Box3(); const v3 = new Vector3();
  for (let i = 0; i < n; i++) if (Y(i) > neckY + 0.02 && Math.abs(X(i)) < ax) hb.expandByPoint(v3.set(X(i), p.getY(i), Z(i)));
  // TẦM MẮT (đo tay trên ảnh chụp thẳng 6 mẫu, 12/12): khăn bịt mắt/kính của các trò đặt theo đây
  const EYE = { 'co-thon-nu': [0.605, 0.075], 'ong-do': [0.70, 0.057], 'nong-dan': [0.812, 0.051], 'chu-be': [0.60, 0.07], 'ba-cu': [0.736, 0.047], 'linh': [0.663, 0.069] };
  const e0 = EYE[name] || [hb.min.y + (hb.max.y - hb.min.y) * 0.35, 0.06];
  const eye = { y: bb.min.y + e0[0] * H, dx: e0[1] * H };
  let fz = -9; for (let i = 0; i < n; i++) if (Math.abs(p.getY(i) - eye.y) < 0.03 && Math.abs(X(i)) < eye.dx) fz = Math.max(fz, Z(i));
  eye.z = fz;
  if (localStorage.__kkdbg) console.log('rig', name, JSON.stringify({ neckY, hipY, shX, eye }));
  return { gltf: { scene }, name, H, hb, chibi: true, map: mat0.map, eye, clips };
}

// bảng màu toon 3 nấc: sáng – vừa – tối, ranh giới gọn như hoạt hình
const toonGrad = (() => { const t = new DataTexture(new Uint8Array([90, 175, 255]), 3, 1, RedFormat); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; })();

// Đọc 1 mẫu: chiều cao, khung đầu, ô màu da, đỉnh nào thuộc áo/quần/mắt để tô lại
function prep(gltf, name) {
  const sc = gltf.scene; sc.updateMatrixWorld(true);
  const box = new Box3().setFromObject(sc), H = box.max.y - box.min.y;
  const meshes = []; sc.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const img = meshes[0].material.map.image;
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
  const px = cx.getImageData(0, 0, cv.width, cv.height).data, W = cv.width;
  const lum = (u, v) => { const x = Math.min(W - 1, Math.max(0, u * W | 0)), y = Math.min(W - 1, Math.max(0, v * W | 0)), i = (y * W + x) * 4; return (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255; };
  const cell = (u, v) => (u * 16 | 0) + ',' + (v * 4 | 0);
  const headM = meshes.find(m => /head/.test(m.name)) || meshes[1], bodyM = meshes.find(m => m !== headM);
  // ô da = màu bàn tay (đỉnh tay xa vai nhất), tóc mái che mặt nên không lấy theo mặt
  const hp = headM.geometry.attributes.position, hn = headM.geometry.attributes.normal, hu = headM.geometry.attributes.uv;
  const bp0 = bodyM.geometry.attributes.position, bu0 = bodyM.geometry.attributes.uv;
  let mx = 0; for (let i = 0; i < bp0.count; i++) mx = Math.max(mx, Math.abs(bp0.getX(i)));
  const cnt = {}; let skinUV = null;
  for (let i = 0; i < bp0.count; i++) if (Math.abs(bp0.getX(i)) > mx * 0.88) { const k = cell(bu0.getX(i), bu0.getY(i)); cnt[k] = (cnt[k] || 0) + 1; }
  // khung đầu trước để lấy vùng má/cằm
  const hb0 = new Box3(); for (let i = 0; i < hp.count; i++) hb0.expandByPoint(new Vector3(hp.getX(i), hp.getY(i), hp.getZ(i)));
  const hh0 = hb0.max.y - hb0.min.y, low = {}, top = new Set();
  for (let i = 0; i < hp.count; i++) {
    const k = cell(hu.getX(i), hu.getY(i)), y = (hp.getY(i) - hb0.min.y) / hh0;
    if (hn.getZ(i) > 0.5 && y < 0.45) low[k] = (low[k] || 0) + 1;
    if (y > 0.9) top.add(k);
  }
  // da = ô vừa có ở bàn tay vừa có ở má/cằm (găng tay/tay áo dài không lấy nhầm)
  const lows = Object.keys(low).sort((a, b) => low[b] - low[a]);
  const skinCell = lows.find(k => cnt[k]) || lows[0];
  for (let i = 0; i < hp.count; i++) if (cell(hu.getX(i), hu.getY(i)) === skinCell) { skinUV = [hu.getX(i), hu.getY(i)]; break; }
  // khung đầu (toạ độ mẫu) để gắn mặt biểu cảm + nón
  const hb = new Box3(); for (let i = 0; i < hp.count; i++) hb.expandByPoint(new Vector3(hp.getX(i), hp.getY(i), hp.getZ(i)));
  // mắt vẽ sẵn ở mặt trước → tô màu da (mặt biểu cảm của game vẽ đè lên)
  const eyeIdx = [];
  for (let i = 0; i < hp.count; i++) if (hn.getZ(i) > 0.5 && hp.getY(i) < hb.min.y + (hb.max.y - hb.min.y) * 0.7 && lum(hu.getX(i), hu.getY(i)) < 0.3) eyeIdx.push(i);
  // tóc: đỉnh đầu mang ô màu của chỏm đầu (không phải da, không phải mắt)
  top.delete(skinCell);
  const eyeSet = new Set(eyeIdx), hair = [];
  for (let i = 0; i < hp.count; i++) if (!eyeSet.has(i) && top.has(cell(hu.getX(i), hu.getY(i)))) hair.push(i);
  // thân: khớp nặng nhất của mỗi đỉnh (0 root, 1-2 chân, 3 thân, 4-5 tay, 6 đầu)
  const bg = bodyM.geometry, bu = bg.attributes.uv, si = bg.attributes.skinIndex, sw = bg.attributes.skinWeight;
  const shirt = [], pants = [];
  for (let i = 0; i < bu.count; i++) {
    let j = 0, w = -1; for (let c = 0; c < 4; c++) { const ww = sw.getComponent(i, c); if (ww > w) { w = ww; j = si.getComponent(i, c); } }
    if (cell(bu.getX(i), bu.getY(i)) === skinCell) continue;
    if (j === 3 || j === 4 || j === 5) shirt.push(i); else if (j === 1 || j === 2) pants.push(i);
  }
  return { gltf, name, H, hb, skinUV, eyeIdx, hair, shirt, pants, img, clips: Object.fromEntries(gltf.animations.map(a => [a.name, a])) };
}

// Chất liệu chibi: bóng mềm 4 nấc (không gắt) + viền sáng ven người (rim) cho nổi khỏi nền
const softGrad = (() => { const t = new DataTexture(new Uint8Array([120, 170, 215, 255]), 4, 1, RedFormat); t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t; })();
const chibiMats = new Map();
function chibiMat(map) {
  if (chibiMats.has(map)) return chibiMats.get(map);
  const m = new MeshToonMaterial({ map, gradientMap: softGrad });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float rim = 1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
        totalEmissiveRadiance += vec3(1.0, 0.93, 0.8) * pow(rim, 3.0) * 0.45; }`);
  };
  chibiMats.set(map, m); return m;
}

// Bảng màu riêng mỗi màu áo: chép bảng gốc + vẽ ô áo (dải sáng→tối) và ô quần sẫm vào vùng trống phía trên
const texCache = new Map();
function teamTex(P, hex) {
  const key = P.name + hex; if (texCache.has(key)) return texCache.get(key);
  const W = P.img.width, cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d');
  x.drawImage(P.img, 0, 0);
  const band = W / 4;
  const g = x.createLinearGradient(0, 0, 0, band); g.addColorStop(0, shade(hex, 0.18)); g.addColorStop(1, shade(hex, -0.22));
  x.fillStyle = g; x.fillRect(0, 0, W / 4, band);
  const g2 = x.createLinearGradient(0, 0, 0, band); g2.addColorStop(0, '#4a3a33'); g2.addColorStop(1, '#2b211d');
  x.fillStyle = g2; x.fillRect(W / 4, 0, W / 4, band);
  const g3 = x.createLinearGradient(0, 0, 0, band); g3.addColorStop(0, '#3d2c24'); g3.addColorStop(1, '#1d1512');
  x.fillStyle = g3; x.fillRect(W / 2, 0, W / 4, band);
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.flipY = false; t.magFilter = NearestFilter;
  texCache.set(key, t); return t;
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const f = (c) => Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

const LIVE = new Set();
if (localStorage.__kkdbg) window.__nv = LIVE;
const _v = new Vector3(), _q = new Quaternion(), _pq = new Quaternion(), ID = new Quaternion();

// Dựng 1 nhân vật. helpers: { makeFace, hat(kind, head) } từ scene.js để khỏi vòng lặp import.
export function buildNV(colorId, hex, opts, helpers) {
  const P = lib[opts.model || NV_PICK[colorId % NV_PICK.length]] || lib[NV_PICK[0]];
  const K = 1.32 / P.H; // cao ~1,32 như tò he cũ (nhãn tên, máy quay các trò giữ nguyên)
  const model = cloneSkinned(P.gltf.scene); model.scale.setScalar(K);
  const tex = P.chibi ? null : teamTex(P, opts.shirt || hex);
  const bones = {};
  model.traverse(o => {
    if (o.isBone) bones[o.name] = o;
    if (o.isSkinnedMesh && P.chibi) { o.frustumCulled = false; o.material = chibiMat(P.map); o.castShadow = true; }
    else if (o.isSkinnedMesh) {
      o.frustumCulled = false;
      // tô lại UV: áo → ô màu đội, quần → ô sẫm, mắt vẽ sẵn → màu da
      const g = o.geometry.clone(), uv = g.attributes.uv.clone(); g.setAttribute('uv', uv);
      const head = /head/.test(o.name);
      if (head) {
        if (P.skinUV) for (const i of P.eyeIdx) uv.setXY(i, P.skinUV[0], P.skinUV[1]);
        for (const i of P.hair) uv.setXY(i, 0.56 + (uv.getX(i) % (1 / 16)) * 0.2, (uv.getY(i) * 4 % 1) * 0.25); // tóc đen
      }
      else {
        for (const i of P.shirt) uv.setXY(i, 0.06 + (uv.getX(i) % (1 / 16)) * 0.2, (uv.getY(i) * 4 % 1) * 0.25);
        if (!opts.keepPants) for (const i of P.pants) uv.setXY(i, 0.31 + (uv.getX(i) % (1 / 16)) * 0.2, (uv.getY(i) * 4 % 1) * 0.25);
      }
      uv.needsUpdate = true; o.geometry = g;
      o.material = new MeshToonMaterial({ map: tex, gradientMap: toonGrad });
      o.castShadow = true;
    }
  });
  const root = new Group(), body = new Group(); root.add(body); body.add(model);
  // ĐẦU: nhóm gắn vào xương đầu, toạ độ như tò he cũ (bán kính ~0,27) để kính, khăn bịt mắt, nón của các trò vẫn khớp
  const hb = P.hb, hBone = bones.head; model.updateMatrixWorld(true);
  const hbW = hBone.getWorldPosition(new Vector3()); model.worldToLocal(hbW); // vị trí xương đầu trong toạ độ mẫu
  const head = new Group(); head.scale.setScalar(1 / K);
  const E = P.eye, cz = (hb.min.z + hb.max.z) / 2;
  // chibi: gốc nhóm đầu đặt ngang tầm mắt (khăn bịt mắt, kính của các trò rơi đúng mắt, không trùm lên nón)
  if (P.chibi) head.position.set(-hbW.x, E.y - hbW.y, cz - hbW.z);
  else head.position.set((hb.min.x + hb.max.x) / 2 - hbW.x, (hb.min.y + hb.max.y) / 2 - hbW.y, cz - hbW.z);
  hBone.add(head);
  const hw = (hb.max.x - hb.min.x) / 2 * K, hd = (hb.max.z - hb.min.z) / 2 * K;
  const hh = P.chibi ? (hb.max.y - E.y) * K : (hb.max.y - hb.min.y) / 2 * K;
  const face = helpers.makeFace();
  head.userData.top = hh; head.userData.hw = hw;
  let setFace = face.set, chMood = null;
  if (P.chibi) {
    // mặt vẽ sẵn giữ nguyên (cười hiền). Trò đổi biểu cảm → bong bóng biểu cảm to, rõ nổi cạnh đầu (đọc được trên điện thoại)
    const bub = new Sprite(new SpriteMaterial({ map: moodTex('vui'), depthTest: false, transparent: true }));
    bub.renderOrder = 9; bub.scale.setScalar(0.42); bub.position.set(hw * 0.95 + 0.12, hh * 0.55, 0); bub.visible = false; head.add(bub);
    let mood = 'thuong'; chMood = () => mood;
    setFace = (m = 'thuong') => {
      mood = m; const show = m === 'vui' || m === 'buon' || m === 'ngac' || m === 'gang';
      bub.visible = show; if (show) { bub.material.map = moodTex(m); bub.material.needsUpdate = true; bub.userData.t = 0; }
    };
    if (P.name === 'nong-dan' && helpers.noel && helpers.hat) helpers.hat(head, { hat: 'noel' }, hh, hw, hd); // người duy nhất đầu trần: đội mũ Noel mùa Noel
  } else {
    const fs = Math.min(hw, hh) / 0.27 * 0.95;
    face.g.scale.setScalar(fs); face.g.position.set(0, -hh * 0.12, hd - 0.245 * fs + 0.01); head.add(face.g);
    if (helpers.hat) helpers.hat(head, opts, hh, hw, hd);
  }
  // TAY: mẫu Kenney đứng chữ T (xương tay để nguyên = tay dang ngang). Trò cũ xoay tay theo kiểu tò he (để nguyên = tay buông).
  // → armL/armR là khớp vai 'giả' gắn trong body (toạ độ như tò he cũ); trò xoay/kéo giãn khớp giả, cuối khung đổi sang xương thật.
  // Trò không đụng tới tay thì tay chạy theo động tác đi/đứng. Tay trái màn hình (x âm) là armL như cũ.
  const shoulder = (b) => { const w = b.getWorldPosition(new Vector3()); body.worldToLocal(w); const o = new Object3D(); o.position.copy(w); body.add(o); return o; };
  model.updateMatrixWorld(true); body.updateMatrixWorld(true);
  const armL = shoulder(bones['arm-right']), armR = shoulder(bones['arm-left']);
  armL.userData = { bone: bones['arm-right'], rest: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2) };
  armR.userData = { bone: bones['arm-left'], rest: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 2) };
  const feet = new Group(); feet.add(new Object3D(), new Object3D()); // giữ chỗ cho trò cũ (ẩn/hiện chân)
  const torso = new Object3D();
  // ĐỘNG TÁC
  const mixer = new AnimationMixer(model), acts = {};
  const act = (n) => { if (!acts[n] && P.clips[n]) acts[n] = mixer.clipAction(P.clips[n]); return acts[n]; };
  let cur = null;
  const play = (n, { once = false, fade = 0.18, speed = 1 } = {}) => {
    const a = act(n); if (!a) return;
    a.timeScale = speed;
    if (cur === a) return;
    a.reset(); a.setLoop(once ? LoopOnce : LoopRepeat, Infinity); a.clampWhenFinished = once; a.enabled = true; a.setEffectiveWeight(1);
    if (cur) a.crossFadeFrom(cur, fade, false); a.play(); cur = a;
  };
  play('idle');
  const ch = {
    root, body, head, armL, armR, feet, torso, tag: null, shadow: null, color: hex, face: setFace,
    get mood() { return P.chibi ? chMood() : face.mood; }, nv: true, model, mixer, bones,
    // trò muốn ép động tác: ch.anim('jump'|'fall'|'die'|'sit'|'pick-up'|'emote-yes'...); ch.anim(null) trả về tự đi/đứng
    anim(n, o) { st.force = n; if (n) play(n, o); },
  };
  const st = { last: null, spd: 0, force: null, headQ: new Quaternion(), ly: null, vy: 0, air: null, airT: 0 };
  ch._st = st; ch._play = play;
  LIVE.add(ch);
  return ch;
}

const attached = (o) => { let n = 0; while (o && n++ < 12) { if (o.isScene) return true; o = o.parent; } return false; };
// Gọi TRƯỚC các trò mỗi khung: chạy động tác theo tốc độ di chuyển, rồi giữ tư thế tay mà trò đã đặt
export function preNV(dt) {
  for (const ch of LIVE) {
    if (!attached(ch.root)) { if (ch._gone = (ch._gone || 0) + 1, ch._gone > 120) LIVE.delete(ch); continue; }
    ch._gone = 0;
    const st = ch._st; ch.root.getWorldPosition(_v);
    if (st.last) { const sp = Math.hypot(_v.x - st.last.x, _v.z - st.last.z) / Math.max(dt, 1e-3); st.spd += (Math.min(sp, 8) - st.spd) * Math.min(1, dt * 8); }
    st.last = (st.last || new Vector3()).copy(_v);
    // tự nhảy/rơi: thân bật lên nhanh → động tác nhảy; rơi nhanh → động tác ngã chới với (trò leo chậm đặt ch.noAir)
    ch.body.getWorldPosition(_v);
    if (st.ly != null) { const vy = (_v.y - st.ly) / Math.max(dt, 1e-3); st.vy += (vy - st.vy) * Math.min(1, dt * 12); }
    st.ly = _v.y;
    if (!ch.noAir) { if (st.vy > 1.1) { st.air = 'jump'; st.airT = 0.22; } else if (st.vy < -1.3) { st.air = 'fall'; st.airT = 0.3; } }
    if (st.airT > 0) st.airT -= dt; else st.air = null;
    if (!st.force && st.air) ch._play(st.air, { fade: 0.1 });
    else if (!st.force) {
      if (st.spd < 0.25) ch._play('idle');
      else if (st.spd < 2.4) ch._play('walk', { speed: Math.max(0.7, st.spd / 1.3) });
      else ch._play('sprint', { speed: Math.max(0.8, st.spd / 3.2) });
    }
    ch.mixer.update(dt);
  }
}
// Gọi SAU các trò: trò nào vừa xoay tay thì từ đó giữ tay theo trò; xoay đầu thì chuyển sang xương đầu
export function postNV() {
  for (const ch of LIVE) {
    const st = ch._st;
    // khung xương thân (root × torso) để đổi hướng tay từ toạ độ body sang toạ độ xương
    _pq.copy(ch.bones.root.quaternion).multiply(ch.bones.torso.quaternion).invert();
    for (const a of [ch.armL, ch.armR]) {
      const s = a.scale, used = Math.abs(a.quaternion.w) < 0.99999 || Math.abs(s.x - 1) + Math.abs(s.y - 1) + Math.abs(s.z - 1) > 1e-5;
      if (!used) continue;
      const b = a.userData.bone; b.quaternion.copy(_pq).multiply(a.quaternion).multiply(a.userData.rest);
      b.scale.set(s.y, s.x, s.z); // xương tay nằm dọc trục X của nó
    }
    const h = ch.head;
    if (Math.abs(h.quaternion.dot(ID)) < 0.99999) { st.headQ.copy(h.quaternion); h.quaternion.identity(); }
    else st.headQ.slerp(ID, 0.08);
    const hb = h.parent; if (hb) hb.quaternion.multiply(st.headQ);
    // ẩn chân (bao bố, ngồi thuyền)
    const lv = ch.feet.visible ? 1 : 0.001;
    if (ch.bones['leg-left']) { ch.bones['leg-left'].scale.setScalar(lv); ch.bones['leg-right'].scale.setScalar(lv); }
  }
}
export function clearNV() { LIVE.clear(); }
