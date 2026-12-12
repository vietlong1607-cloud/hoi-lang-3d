// NHÂN VẬT MỚI (12/12, anh Long duyệt đổi đồ hoạ): mẫu Kenney Mini Characters (CC0, assets/nv/NGUON.txt)
// có sẵn động tác đi/chạy/nhảy/ngã. Tô lại: áo màu đội (kiểu áo bà ba), quần sẫm, đội nón lá (mùa Noel thì mũ Noel).
// Giữ NGUYÊN giao diện cũ của makeToHe (root, body, head, armL, armR, feet, torso, tag, shadow, face, mood)
// để 7 trò không phải viết lại: trò xoay tay/đầu thì đè lên động tác, không đụng thì động tác tự chạy.
import {
  GLTFLoader, cloneSkinned, AnimationMixer, LoopOnce, LoopRepeat, Group, Object3D, Vector3, Quaternion, Box3,
  MeshToonMaterial, CanvasTexture, DataTexture, RedFormat, NearestFilter, SRGBColorSpace,
} from '../vendor/three.min.js';

const BASE = new URL('../assets/nv/', import.meta.url).href;
// mỗi màu một dáng người (tóc đen cho ra người làng); ông Noel riêng
export const NV_PICK = ['female-a', 'male-f', 'female-e', 'male-a', 'female-c', 'male-g'];
const ALL = [...new Set([...NV_PICK, 'male-e'])];
const lib = {};
let ready = false, loading = null;
export const nvReady = () => ready;
export function loadNV() {
  if (loading) return loading;
  const ld = new GLTFLoader();
  loading = Promise.all(ALL.map(n => ld.loadAsync(BASE + 'character-' + n + '.glb').then(g => { lib[n] = prep(g, n); })))
    .then(() => { ready = true; }).catch(e => { console.warn('Không nạp được nhân vật mới, dùng tò he cũ', e); });
  return loading;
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
  // ô da = ô hay gặp nhất ở mặt trước của đầu (bỏ ô tối là mắt)
  const hp = headM.geometry.attributes.position, hn = headM.geometry.attributes.normal, hu = headM.geometry.attributes.uv;
  const cnt = {}; let skinUV = null;
  for (let i = 0; i < hp.count; i++) if (hn.getZ(i) > 0.7 && lum(hu.getX(i), hu.getY(i)) > 0.35) { const k = cell(hu.getX(i), hu.getY(i)); cnt[k] = (cnt[k] || 0) + 1; }
  const skinCell = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  for (let i = 0; i < hp.count; i++) if (cell(hu.getX(i), hu.getY(i)) === skinCell) { skinUV = [hu.getX(i), hu.getY(i)]; break; }
  // khung đầu (toạ độ mẫu) để gắn mặt biểu cảm + nón
  const hb = new Box3(); for (let i = 0; i < hp.count; i++) hb.expandByPoint(new Vector3(hp.getX(i), hp.getY(i), hp.getZ(i)));
  // mắt vẽ sẵn ở mặt trước → tô màu da (mặt biểu cảm của game vẽ đè lên)
  const eyeIdx = [];
  for (let i = 0; i < hp.count; i++) if (hn.getZ(i) > 0.5 && hp.getY(i) < hb.min.y + (hb.max.y - hb.min.y) * 0.7 && lum(hu.getX(i), hu.getY(i)) < 0.3) eyeIdx.push(i);
  // thân: khớp nặng nhất của mỗi đỉnh (0 root, 1-2 chân, 3 thân, 4-5 tay, 6 đầu)
  const bg = bodyM.geometry, bu = bg.attributes.uv, si = bg.attributes.skinIndex, sw = bg.attributes.skinWeight;
  const shirt = [], pants = [];
  for (let i = 0; i < bu.count; i++) {
    let j = 0, w = -1; for (let c = 0; c < 4; c++) { const ww = sw.getComponent(i, c); if (ww > w) { w = ww; j = si.getComponent(i, c); } }
    if (cell(bu.getX(i), bu.getY(i)) === skinCell) continue;
    if (j === 3 || j === 4 || j === 5) shirt.push(i); else if (j === 1 || j === 2) pants.push(i);
  }
  return { gltf, name, H, hb, skinUV, eyeIdx, shirt, pants, img, clips: Object.fromEntries(gltf.animations.map(a => [a.name, a])) };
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
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.flipY = false; t.magFilter = NearestFilter;
  texCache.set(key, t); return t;
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const f = (c) => Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

const LIVE = new Set();
const _v = new Vector3(), _q = new Quaternion(), ID = new Quaternion();

// Dựng 1 nhân vật. helpers: { makeFace, hat(kind, head) } từ scene.js để khỏi vòng lặp import.
export function buildNV(colorId, hex, opts, helpers) {
  const P = lib[opts.model || NV_PICK[colorId % NV_PICK.length]] || lib[NV_PICK[0]];
  const K = 1.32 / P.H; // cao ~1,32 như tò he cũ (nhãn tên, máy quay các trò giữ nguyên)
  const model = cloneSkinned(P.gltf.scene); model.scale.setScalar(K);
  const tex = teamTex(P, opts.shirt || hex);
  const bones = {};
  model.traverse(o => {
    if (o.isBone) bones[o.name] = o;
    if (o.isSkinnedMesh) {
      o.frustumCulled = false;
      // tô lại UV: áo → ô màu đội, quần → ô sẫm, mắt vẽ sẵn → màu da
      const g = o.geometry.clone(), uv = g.attributes.uv.clone(); g.setAttribute('uv', uv);
      const head = /head/.test(o.name);
      if (head) { if (P.skinUV) for (const i of P.eyeIdx) uv.setXY(i, P.skinUV[0], P.skinUV[1]); }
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
  head.position.set((hb.min.x + hb.max.x) / 2 - hbW.x, (hb.min.y + hb.max.y) / 2 - hbW.y, (hb.min.z + hb.max.z) / 2 - hbW.z);
  hBone.add(head);
  const hw = (hb.max.x - hb.min.x) / 2 * K, hh = (hb.max.y - hb.min.y) / 2 * K, hd = (hb.max.z - hb.min.z) / 2 * K;
  const face = helpers.makeFace(); const fs = Math.min(hw, hh) / 0.27 * 0.95;
  face.g.scale.setScalar(fs); face.g.position.set(0, -hh * 0.12, hd - 0.245 * fs + 0.01); head.add(face.g);
  head.userData.top = hh; head.userData.hw = hw;
  if (helpers.hat) helpers.hat(head, opts, hh, hw, hd);
  // TAY: chính xương tay (đứng nghỉ = tay buông). Tay trái màn hình (x âm) là armL như tò he cũ.
  const armL = bones['arm-right'], armR = bones['arm-left'];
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
    root, body, head, armL, armR, feet, torso, tag: null, shadow: null, color: hex, face: face.set,
    get mood() { return face.mood; }, nv: true, model, mixer, bones,
    // trò muốn ép động tác: ch.anim('jump'|'fall'|'die'|'sit'|'pick-up'|'emote-yes'...); ch.anim(null) trả về tự đi/đứng
    anim(n, o) { st.force = n; if (n) play(n, o); },
  };
  const st = { last: null, spd: 0, force: null, armHeld: [false, false], armQ: [new Quaternion(), new Quaternion()], armS: [new Vector3(1, 1, 1), new Vector3(1, 1, 1)], s1: [new Quaternion(), new Quaternion()], s1s: [new Vector3(), new Vector3()], headQ: new Quaternion() };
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
    if (!st.force) {
      if (st.spd < 0.25) ch._play('idle');
      else if (st.spd < 2.4) ch._play('walk', { speed: Math.max(0.7, st.spd / 1.3) });
      else ch._play('sprint', { speed: Math.max(0.8, st.spd / 3.2) });
    }
    ch.mixer.update(dt);
    [ch.armL, ch.armR].forEach((b, i) => {
      if (st.armHeld[i]) { b.quaternion.copy(st.armQ[i]); b.scale.copy(st.armS[i]); }
      st.s1[i].copy(b.quaternion); st.s1s[i].copy(b.scale);
    });
  }
}
// Gọi SAU các trò: trò nào vừa xoay tay thì từ đó giữ tay theo trò; xoay đầu thì chuyển sang xương đầu
export function postNV() {
  for (const ch of LIVE) {
    const st = ch._st;
    [ch.armL, ch.armR].forEach((b, i) => {
      if (!st.armHeld[i] && (Math.abs(b.quaternion.dot(st.s1[i])) < 0.99999 || b.scale.distanceToSquared(st.s1s[i]) > 1e-8)) st.armHeld[i] = true;
      if (st.armHeld[i]) { st.armQ[i].copy(b.quaternion); st.armS[i].copy(b.scale); }
    });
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
