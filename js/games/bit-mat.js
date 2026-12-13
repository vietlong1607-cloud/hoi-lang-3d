// BỊT MẮT BẮT DÊ kiểu lây (đợt chốt 3, anh Long 12/12):
// - Ván 90 giây. Đầu ván 1 người bịt mắt, còn lại là dê.
// - Người bịt mắt chỉ thấy lờ mờ vòng nhỏ quanh mình. Đoán chỗ dê nhờ tiếng "be" có hướng,
//   máy rung khi lại gần, mép màn hình sáng phía có tiếng dê. Bấm VỒ để bắt.
// - Dê chạy trong sân rào, sân thu nhỏ dần. Dê đứng yên quá 5 giây tự kêu "be". Nút TRÊU kêu sát người bịt mắt để lấy điểm thưởng.
// - Dê bị vồ thành người bịt mắt, đi bắt cùng.
// - Còn đúng 1 dê thì dê đó thắng. Hết giờ còn từ 2 dê trở lên thì đội dê thắng.
// - Chơi lại: bốc ngẫu nhiên người bịt mắt đầu, ưu tiên người chưa bị lần nào.
import { Group, Mesh, CylinderGeometry, TorusGeometry, BoxGeometry, Vector3 } from '../../vendor/three.min.js';
import { makeToHe, mat, dust } from '../scene.js?v=61cdf7f9';
import { tm, phuon } from '../hoi.js?v=61cdf7f9';
import { CanvasTexture, SRGBColorSpace, SphereGeometry, MeshBasicMaterial } from '../../vendor/three.min.js';
// nền sân bắt dê: cỏ giẫm loang, vòng vôi trắng đồng tâm, dấu chân dê rải rác
const sanTex = () => { const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); const g = x.createRadialGradient(S / 2, S / 2, 20, S / 2, S / 2, S / 2); g.addColorStop(0, '#e9d7a6'); g.addColorStop(0.7, '#d9c98f'); g.addColorStop(1, '#8fbf5e'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { const a = Math.random() * 6.28, d = S / 2 * (0.55 + Math.random() * 0.45); x.fillStyle = ['#7cb34f', '#8fc560', '#6aa344'][i % 3]; x.fillRect(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, 2, 5); }
  x.strokeStyle = 'rgba(255,255,250,0.75)'; x.lineWidth = 5; for (const r of [0.2, 0.45]) { x.setLineDash(r < 0.3 ? [] : [14, 10]); x.beginPath(); x.arc(S / 2, S / 2, S / 2 * r, 0, 7); x.stroke(); }
  x.setLineDash([]); x.fillStyle = 'rgba(120,85,45,0.35)'; for (let i = 0; i < 26; i++) { const px = 60 + Math.random() * (S - 120), py = 60 + Math.random() * (S - 120); for (const s of [-1, 1]) { x.beginPath(); x.ellipse(px + s * 3, py, 2.5, 4.5, s * 0.2, 0, 7); x.fill(); } }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; };

const R0 = 4.2, RMIN = 2.0, DUR = 90000, CD = 12000, FREEZE = 1500, STUN = 700, LUNGE_CD = 1100, LUNGE_R = 1.05,
  IDLE = 5000, TEASE_R = 1.9, TEASE_CD = 5000, TEASE_MAX = 3, V_GOAT = 2.0, V_BLIND = 2.3;
const ri = (n) => Math.floor(Math.random() * n);
const radiusAt = (el) => R0 - (R0 - RMIN) * Math.min(1, el / (DUR * 0.8));

// 'Chơi lại' ưu tiên người CHƯA bị bịt mắt lần nào: người bị vồ (thành người bịt mắt giữa ván) cũng tính là đã bị
function markHist(g) { if (g.room) g.room.bmHist = [...new Set([...(g.room.bmHist || []), ...g.out])].slice(-12); }

export default {
  id: 'bitmat', name: 'Bịt mắt bắt dê', sub: 'Nghe tiếng mà vồ · 3–6 người', minP: 3,
  hint: 'Người bịt mắt nghe tiếng dê kêu để vồ. Dê bị vồ thành người bịt mắt. Dê cuối cùng còn sống thắng.',
  guide: [
    'Một người bịt mắt, còn lại làm DÊ. Kéo nút tròn để chạy.',
    'Người bịt mắt: nghe tiếng "be", lại gần rồi bấm VỒ.',
    'Dê: đứng yên lâu sẽ tự kêu. Bấm TRÊU sát người bịt mắt để lấy điểm.',
    'Bị vồ thì thành người bịt mắt. Hết giờ dê còn sống là thắng.',
  ],
  init(players, opt = {}, room) {
    const ids = players.map(p => p.id);
    // ưu tiên người chưa từng bịt mắt đầu ván trong phòng này
    const hist = (room && room.bmHist) || [];
    let pool = ids.filter(id => !hist.includes(id));
    if (!pool.length) { pool = ids; if (room) room.bmHist = []; }
    const it = pool[ri(pool.length)];
    if (room) room.bmHist = [...(room.bmHist || []), it].slice(-12);
    const pos = {}; let k = 0;
    ids.forEach(id => { if (id === it) pos[id] = [0, 0]; else { const a = (k++ / (ids.length - 1)) * Math.PI * 2; pos[id] = [+(Math.sin(a) * 3.1).toFixed(2), +(Math.cos(a) * 3.1).toFixed(2)]; } });
    const anchor = {}; ids.forEach(id => anchor[id] = { x: pos[id][0], z: pos[id][1], still: 0 });
    const g = { type: 'bitmat', k: Math.random().toString(36).slice(2, 7), st: 'cd', t: CD, left: DUR, el: 0, r: R0,
      ids, first: it, blind: [it], out: [], outT: {}, pos, anchor, frz: { [it]: 0 }, stun: {}, lc: {}, tc: {}, teased: {},
      bl: [], bs: 0, ev: null, n: 0, endT: 0, win: null };
    // giữ tham chiếu phòng (không gửi đi, không lưu) để cuối ván ghi cả người bị vồ vào lịch sử bịt mắt
    Object.defineProperty(g, 'room', { value: room, enumerable: false });
    return g;
  },
  input(g, id, d) {
    if (g.st !== 'go' || !g.ids.includes(id)) return;
    const isBlind = g.blind.includes(id);
    if (typeof d.x === 'number') {
      if (isBlind && ((g.frz[id] || 0) > 0 || (g.stun[id] || 0) > 0)) return;
      let x = d.x, z = d.z; const r = Math.hypot(x, z), lim = g.r - 0.25; if (r > lim) { x *= lim / r; z *= lim / r; }
      g.pos[id] = [+x.toFixed(2), +z.toFixed(2)];
    }
    if (d.v && isBlind) {
      // VỒ: bắt dê gần nhất trong tầm; hụt thì khựng lại
      if ((g.lc[id] || -1e9) + LUNGE_CD > g.el || (g.frz[id] || 0) > 0) return;
      g.lc[id] = g.el;
      const [bx, bz] = g.pos[id]; let best = null, bd = LUNGE_R;
      for (const o of g.ids) { if (g.blind.includes(o)) continue; const [x, z] = g.pos[o]; const dd = Math.hypot(x - bx, z - bz); if (dd < bd) { bd = dd; best = o; } }
      if (best) {
        g.blind.push(best); g.out.push(best); g.outT[best] = Math.round(g.el / 1000); g.frz[best] = FREEZE;
        g.n++; g.ev = { n: g.n, a: id, b: best };
      } else { g.stun[id] = STUN; g.ev = { n: ++g.n, a: id, miss: true }; }
    }
    if (d.te && !isBlind) {
      // TRÊU: kêu sát người bịt mắt, được điểm thưởng (tối đa 3 lần/ván)
      if ((g.tc[id] || -1e9) + TEASE_CD > g.el) return;
      const [x, z] = g.pos[id];
      const near = g.blind.some(b => Math.hypot(g.pos[b][0] - x, g.pos[b][1] - z) < TEASE_R);
      g.tc[id] = g.el;
      g.bl.push({ i: ++g.bs, id, x, z, k: 'te' });
      if (near && (g.teased[id] || 0) < TEASE_MAX) g.teased[id] = (g.teased[id] || 0) + 1;
    }
  },
  tick(g, dt, alive) {
    if (g.st === 'cd') { g.t -= dt; if (g.t <= 0) g.st = 'go'; return null; }
    if (g.st === 'go') {
      g.left -= dt; g.el += dt; g.r = +radiusAt(g.el).toFixed(2);
      for (const id of Object.keys(g.frz)) if (g.frz[id] > 0) g.frz[id] -= dt;
      for (const id of Object.keys(g.stun)) if (g.stun[id] > 0) g.stun[id] -= dt;
      // người rời phòng: bỏ khỏi cuộc chơi; không còn ai bịt mắt thì bốc 1 dê thay
      const live = g.ids.filter(alive);
      if (!g.blind.some(b => live.includes(b))) { const goats = live.filter(id => !g.blind.includes(id)); if (goats.length) { const b = goats[ri(goats.length)]; g.blind.push(b); g.frz[b] = FREEZE; g.ev = { n: ++g.n, b }; } }
      const goats = live.filter(id => !g.blind.includes(id));
      // sân thu nhỏ: đẩy mọi người vào trong rào
      for (const id of live) { const [x, z] = g.pos[id]; const r = Math.hypot(x, z), lim = g.r - 0.25; if (r > lim) g.pos[id] = [+(x * lim / r).toFixed(2), +(z * lim / r).toFixed(2)]; }
      // dê đứng yên quá 5 giây tự kêu "be"
      for (const id of goats) {
        const a = g.anchor[id], [x, z] = g.pos[id];
        if (Math.hypot(x - a.x, z - a.z) > 0.25) { a.x = x; a.z = z; a.still = 0; }
        else if ((a.still += dt) >= IDLE) { a.still = 0; g.bl.push({ i: ++g.bs, id, x, z, k: 'id' }); }
      }
      if (g.bl.length > 8) g.bl = g.bl.slice(-8);
      if (goats.length <= 1) {
        g.win = goats.length === 1 ? 'one' : 'none'; g.st = 'end'; g.endT = 2500;
      } else if (g.left <= 0) { g.win = 'team'; g.st = 'end'; g.endT = 2500; }
      return null;
    }
    if (g.st === 'end') {
      g.endT -= dt;
      if (g.endT <= 0) {
        const live = g.ids.filter(alive);
        const goats = live.filter(id => !g.blind.includes(id));
        const bonus = {}; const extra = {};
        g.ids.forEach(id => {
          const tz = g.teased[id] || 0; if (tz) bonus[id] = tz;
          extra[id] = (id === g.first ? 'Bịt mắt từ đầu' : g.outT[id] != null ? `Bị vồ giây ${g.outT[id]}` : 'Dê sống sót') + (tz ? ` · trêu ${tz} lần` : '');
        });
        if (g.win === 'team') {
          const blinds = g.ids.filter(id => g.blind.includes(id));
          markHist(g);
        return { places: [goats, blinds], team: true, note: 'Hết giờ, đội dê thắng!', bonus, extra, unit: '' };
        }
        // 1 dê sót lại thắng; sau đó ai bị vồ muộn hơn xếp trên; người bịt mắt đầu xếp cuối
        const places = [];
        if (goats.length) places.push(goats);
        [...g.out].reverse().forEach(id => places.push([id]));
        if (!places.flat().includes(g.first)) places.push([g.first]);
        const rest = g.ids.filter(id => !places.flat().includes(id)); if (rest.length) places.push(rest);
        const w = goats.length ? goats[0] : null;
        markHist(g);
        return { places, note: w ? 'Dê cuối cùng thắng!' : 'Vồ hết đàn dê!', bonus, extra, unit: '' };
      }
    }
    return null;
  },
  snap(g) {
    return { type: g.type, k: g.k, st: g.st, t: g.t, left: g.left, r: g.r, ids: g.ids, blind: g.blind, pos: g.pos,
      frz: g.frz, stun: g.stun, bl: g.bl, ev: g.ev, n: g.n, teased: g.teased,
      still: Object.fromEntries(g.ids.map(id => [id, Math.round(g.anchor[id].still / 100) / 10])) };
  },

  view(ctx, first) {
    const { stage, hud, panel, me } = ctx;
    let snap = first;
    const root = new Group(); stage.layer.add(root);
    // sân cát + rào tre có thể co lại
    const floor = new Mesh(new CylinderGeometry(R0 + 0.4, R0 + 0.4, 0.03, 64), [tm('#d9c98f'), tm('#ffffff', sanTex()), tm('#d9c98f')]);
    // vòng ngoài cố định: cột đèn lồng, ụ rơm, phướn (rào bên trong co lại, vòng ngoài đứng yên)
    const deco = new Group(); root.add(deco); const lampsBM = [];
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2, x = Math.cos(a) * (R0 + 0.95), z = Math.sin(a) * (R0 + 0.95);
      if (i % 2) { const b = new Mesh(new BoxGeometry(0.7, 0.4, 0.5), tm('#e8c35c')); b.position.set(x, 0.2, z); b.rotation.y = -a; deco.add(b); continue; }
      const p = new Mesh(new CylinderGeometry(0.04, 0.05, 1.7, 6), tm('#7a5a2e')); p.position.set(x, 0.85, z); deco.add(p);
      const l = new Mesh(new SphereGeometry(0.16, 12, 9), new MeshBasicMaterial({ color: i % 4 ? '#ffb02e' : '#ff4a32' })); l.scale.y = 1.2; l.position.set(x, 1.55, z); deco.add(l); lampsBM.push(l); }
    for (const [x, z, c] of [[-R0 - 1.4, -R0 * 0.6, '#d8452f'], [R0 + 1.4, -R0 * 0.6, '#2f6fb8']]) { const ph = phuon(c, 3.4); ph.position.set(x, 0, z); deco.add(ph); lampsBM.push(ph); } floor.position.y = 0.012; root.add(floor);
    const fence = new Group(); root.add(fence);
    const ring = new Mesh(new TorusGeometry(1, 0.045, 6, 64), mat('#a5703f')); ring.rotation.x = Math.PI / 2; ring.position.y = 0.35; fence.add(ring);
    const posts = [];
    for (let i = 0; i < 18; i++) { const p = new Mesh(new CylinderGeometry(0.06, 0.07, 0.5, 8), mat('#8a5a33')); p.position.y = 0.25; fence.add(p); posts.push([p, i / 18 * Math.PI * 2]); }
    const setFence = (r) => { ring.scale.set(r, r, 1); for (const [p, a] of posts) p.position.set(Math.sin(a) * r, 0.25, Math.cos(a) * r); };
    let fr = snap.r; setFence(fr);

    const chars = new Map();
    snap.ids.forEach((id) => {
      const p = ctx.player(id); if (!p) return;
      const ch = makeToHe(p.color, p.name + (id === me.id ? ' (bạn)' : ''));
      // băng mắt vải TRẮNG có đuôi buộc: nhìn xa vẫn thấy ai đang bịt mắt (G25)
      const band = new Group();
      const cloth = new Mesh(new TorusGeometry(0.27, 0.06, 6, 20), mat('#fbf7ee')); cloth.rotation.x = Math.PI / 2; cloth.scale.set(1, 1.05, 1.4); band.add(cloth);
      const tail = new Mesh(new BoxGeometry(0.06, 0.22, 0.03), mat('#fbf7ee')); tail.position.set(0.08, -0.12, -0.3); tail.rotation.z = 0.4; band.add(tail);
      band.position.y = 0.04; ch.head.add(band);
      // bong bóng "be!" trên đầu dê
      const be = document.createElement('div'); be.className = 'bm-be'; be.textContent = 'be!'; be.hidden = true; stage.el.appendChild(be);
      ch.band = band; ch.be = be; ch.beT = 0; ch.tag.position.y = 1.62;
      ch.root.scale.setScalar(1.35); ch.tag.scale.multiplyScalar(1 / 1.35);
      const [x, z] = snap.pos[id] || [0, 0]; ch.root.position.set(x, 0, z); ch.phase = 0; ch.lunge = 0;
      root.add(ch.root); chars.set(id, ch);
    });

    // lớp tối của người bịt mắt + vệt sáng ở mép màn phía có tiếng dê
    const dark = document.createElement('div'); dark.className = 'bm-dark'; dark.hidden = true; stage.el.appendChild(dark);
    const glow = document.createElement('div'); glow.className = 'bm-glow'; glow.hidden = true; stage.el.appendChild(glow);

    const iAmIn = snap.ids.includes(me.id);
    panel.innerHTML = `
      <div class="bm-role" id="bm-role"></div>
      <div class="bm-ctl">
        <div class="joy ${iAmIn ? '' : 'off'}" id="joy"><div class="joy-knob" id="joy-knob"></div><span>KÉO ĐỂ CHẠY</span></div>
        <button class="bm-act" id="bm-act" ${iAmIn ? '' : 'disabled'}></button>
      </div>`;
    const roleEl = panel.querySelector('#bm-role'), joy = panel.querySelector('#joy'), knob = panel.querySelector('#joy-knob'), act = panel.querySelector('#bm-act');
    const mine = { x: 0, z: 0, vx: 0, vz: 0 };
    if (iAmIn) [mine.x, mine.z] = snap.pos[me.id] || [0, 0];
    let jc = null;
    const setStick = (e) => {
      const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, max = r.width / 2 - 24;
      let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); if (d > max) { dx *= max / d; dy *= max / d; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`; mine.vx = dx / max; mine.vz = dy / max;
    };
    joy.addEventListener('pointerdown', (e) => { e.preventDefault(); try { joy.setPointerCapture(e.pointerId); } catch {} jc = e.pointerId; setStick(e); });
    joy.addEventListener('pointermove', (e) => { if (jc === e.pointerId) setStick(e); });
    const rel = () => { jc = null; mine.vx = mine.vz = 0; knob.style.transform = ''; };
    joy.addEventListener('pointerup', rel); joy.addEventListener('pointercancel', rel);
    let cool = 0; // hồi chiêu nút (giây), chỉ để hiện
    act.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (snap.st !== 'go' || cool > 0) return;
      if (amBlind()) { ctx.send({ v: 1 }); ctx.sound.whoosh(); const c = chars.get(me.id); if (c) c.lunge = 1; cool = LUNGE_CD / 1000; }
      else { ctx.send({ te: 1 }); cool = TEASE_CD / 1000; }
    });
    const iv = setInterval(() => { if (iAmIn && snap.st === 'go') ctx.send({ x: +mine.x.toFixed(2), z: +mine.z.toFixed(2) }); }, 100);

    const amBlind = () => iAmIn && snap.blind.includes(me.id);
    const nearBlind = () => snap.blind.some(b => { const p = snap.pos[b]; return p && Math.hypot(p[0] - mine.x, p[1] - mine.z) < TEASE_R; });
    const setRole = () => {
      if (!iAmIn) { roleEl.innerHTML = 'Bạn đang xem'; roleEl.className = 'bm-role'; return; }
      const goatsLeft = snap.ids.filter(id => !snap.blind.includes(id)).length;
      if (amBlind()) {
        roleEl.innerHTML = (snap.frz[me.id] || 0) > 0 ? '<b class="red">Bạn bị vồ rồi!</b> Đang buộc khăn…' : `<b class="red">Bạn đang bịt mắt</b> · còn ${goatsLeft} dê, nghe tiếng mà vồ`;
        roleEl.className = 'bm-role it';
      } else {
        const s = snap.still[me.id] || 0;
        roleEl.innerHTML = s >= 2 ? `<b>Đứng yên ${Math.max(0, 5 - s).toFixed(0)} giây nữa là kêu "be"!</b>` : `<b>Bạn là dê</b> · ${snap.blind.length} người đang bịt mắt`;
        roleEl.className = 'bm-role' + (s >= 2 ? ' warn' : '');
      }
    };
    setRole();

    const v3 = new Vector3(), v4 = new Vector3();
    let t = 0, lastN = snap.n, lastBs = snap.bl.length ? snap.bl[snap.bl.length - 1].i : 0, buzz = 0, glowT = 0;
    const screenOf = (x, y, z) => { v3.set(x, y, z).project(stage.cam); return [(v3.x + 1) / 2 * stage.el.clientWidth, (1 - v3.y) / 2 * stage.el.clientHeight]; };
    const frame = (dt) => {
      { const ts = performance.now() / 1000; lampsBM.forEach((o, i) => o.userData.tick ? o.userData.tick(ts, i) : (o.rotation.z = Math.sin(ts * 1.6 + i) * 0.1)); }
      t += dt; if (cool > 0) cool -= dt;
      const blindNow = amBlind() && snap.st !== 'end';
      // nút hành động theo vai
      const label = blindNow ? 'VỒ!' : 'TRÊU';
      const ok = snap.st === 'go' && cool <= 0 && !(blindNow && (snap.frz[me.id] || 0) > 0) && (blindNow || nearBlind());
      if (act.textContent !== label) act.textContent = label;
      act.classList.toggle('blind', blindNow); act.classList.toggle('ready', ok);
      // di chuyển của mình (máy khách tự tính, chủ phòng kẹp trong rào)
      const frozen = blindNow && ((snap.frz[me.id] || 0) > 0 || (snap.stun[me.id] || 0) > 0);
      if (iAmIn && snap.st === 'go' && !frozen) {
        const sp = blindNow ? V_BLIND : V_GOAT;
        mine.x += mine.vx * sp * dt; mine.z += mine.vz * sp * dt;
      }
      const lim = snap.r - 0.25, mr = Math.hypot(mine.x, mine.z); if (mr > lim) { mine.x *= lim / mr; mine.z *= lim / mr; }
      fr += (snap.r - fr) * Math.min(1, dt * 3); setFence(fr);
      for (const [id, ch] of chars) {
        let tx, tz, moving;
        const self = id === me.id && iAmIn;
        if (self) { tx = mine.x; tz = mine.z; moving = Math.hypot(mine.vx, mine.vz) > 0.1 && snap.st === 'go' && !frozen; }
        else { const p = snap.pos[id] || [ch.root.position.x, ch.root.position.z]; tx = p[0]; tz = p[1]; moving = Math.hypot(tx - ch.root.position.x, tz - ch.root.position.z) > 0.03; }
        const dx = tx - ch.root.position.x, dz = tz - ch.root.position.z;
        if (self) ch.root.position.set(tx, 0, tz);
        else { ch.root.position.x += dx * Math.min(1, dt * 10); ch.root.position.z += dz * Math.min(1, dt * 10); }
        const dir = self ? [mine.vx, mine.vz] : [dx, dz];
        if (Math.hypot(dir[0], dir[1]) > 0.05) { const want = Math.atan2(dir[0], dir[1]); let d = want - ch.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); ch.root.rotation.y += d * Math.min(1, dt * 12); }
        if (moving) ch.phase += dt * 14;
        const s = Math.sin(ch.phase);
        ch.body.position.y = moving ? Math.abs(s) * 0.08 : 0;
        const isBlind = snap.blind.includes(id);
        ch.band.visible = isBlind;
        if (ch.lunge > 0) { ch.lunge -= dt * 3; ch.armL.rotation.set(-1.9, 0, -0.1); ch.armR.rotation.set(-1.9, 0, 0.1); ch.body.rotation.x = 0.35 * Math.max(0, ch.lunge); }
        else if (isBlind) { ch.body.rotation.x = 0; ch.armL.rotation.set(-1.3 + s * 0.25, 0, -0.25); ch.armR.rotation.set(-1.3 - s * 0.25, 0, 0.25); }
        else { ch.body.rotation.x = 0; ch.armL.rotation.set(s * 0.6, 0, -0.25); ch.armR.rotation.set(-s * 0.6, 0, 0.25); }
        // biểu cảm: bị vồ → há hốc; vồ trúng → cười toe; dê chạy trêu → cười; người bịt mắt → mặt thường
        if (ch.shockT > 0) ch.shockT -= dt; if (ch.joyT > 0) ch.joyT -= dt;
        const mood = ch.shockT > 0 ? 'ngac' : ch.joyT > 0 ? 'vui' : isBlind ? 'thuong' : 'cuoi';
        if (ch.mood !== mood) ch.face(mood);
        // bong bóng "be!"
        if (ch.beT > 0) {
          ch.beT -= dt; const [sx, sy] = screenOf(ch.root.position.x, 2.3, ch.root.position.z);
          ch.be.hidden = blindNow; ch.be.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -100%)`;
        } else ch.be.hidden = true;
      }
      // màn của người bịt mắt: tối gần hết, chỉ thấy lờ mờ vòng nhỏ quanh mình
      dark.hidden = !blindNow;
      const mc = chars.get(me.id);
      if (blindNow && mc) {
        const [sx, sy] = screenOf(mc.root.position.x, 0.7, mc.root.position.z);
        const [ex] = screenOf(mc.root.position.x + 1.1, 0.7, mc.root.position.z);
        const rad = Math.max(40, Math.abs(ex - sx));
        // lại gần dê: tim đập (rung máy + vòng sáng đỏ nhấp nháy, máy không rung vẫn thấy)
        let nd = 99; for (const id of snap.ids) { if (snap.blind.includes(id)) continue; const c = chars.get(id); if (c) nd = Math.min(nd, c.root.position.distanceTo(mc.root.position)); }
        const near = nd < 2.2 ? 1 - nd / 2.2 : 0;
        buzz -= dt;
        if (near > 0 && buzz <= 0) { ctx.vibrate(30 + near * 50); buzz = 0.9 - near * 0.65; }
        const pulse = near > 0 ? (0.5 + 0.5 * Math.sin(t * (6 + near * 14))) * near : 0;
        dark.style.background = `radial-gradient(circle ${rad}px at ${sx}px ${sy}px, rgba(10,6,4,.35) 0%, rgba(10,6,4,.6) 60%, rgba(${Math.round(10 + 150 * pulse)},6,4,1) 100%)`;
      }
      if (glowT > 0) { glowT -= dt; glow.style.opacity = Math.min(1, glowT * 1.5); } else glow.hidden = true;
      // người bịt mắt không thấy nhãn tên ai ngoài vòng nhỏ (lộ vị trí)
      for (const [id, ch] of chars) ch.tag.visible = !blindNow || id === me.id || (mc && ch.root.position.distanceTo(mc.root.position) < 1.2);
      const NG = stage.cam.aspect > 1.2; // V3-01: màn ngang bớt lề hai bên (sân tròn vốn rộng ngang) để người to hơn
      stage.fit(new Vector3(0, 0, NG ? -0.15 : -0.7), R0 + (NG ? 0.45 : 0.9), (R0 * 0.7 + 0.6) * (NG ? 1.04 : 1), NG ? 0.72 : 0.8, 0); // ngang: bù hệ số kéo gần chung để mép sân dưới không xén người
    };
    stage.frameFns.add(frame);

    // có tiếng "be": phát tiếng có hướng; người bịt mắt thấy mép màn sáng phía đó
    const onBleat = (b) => {
      const ch = chars.get(b.id); if (ch) ch.beT = 1.2;
      const mc = chars.get(me.id);
      const ref = iAmIn && mc ? mc.root.position : v4.set(0, 0, 0);
      const dx = b.x - ref.x, dz = b.z - ref.z, dist = Math.hypot(dx, dz);
      const blindNow = amBlind();
      ctx.sound.bleat(dx / 3, blindNow ? Math.max(0.25, 1.2 - dist / 6) : 0.35);
      if (blindNow && mc && b.id !== me.id) {
        const [sx, sy] = screenOf(ref.x, 0.7, ref.z), [gx, gy] = screenOf(b.x, 0.7, b.z);
        const w = stage.el.clientWidth, h = stage.el.clientHeight;
        let vx = gx - sx, vy = gy - sy; const L = Math.hypot(vx, vy) || 1; vx /= L; vy /= L;
        // điểm chạm mép màn theo hướng tiếng
        const k = Math.min(vx > 0 ? (w - sx) / vx : vx < 0 ? -sx / vx : 1e9, vy > 0 ? (h - sy) / vy : vy < 0 ? -sy / vy : 1e9);
        glow.style.left = Math.max(0, Math.min(w, sx + vx * k)) + 'px'; glow.style.top = Math.max(0, Math.min(h, sy + vy * k)) + 'px';
        glow.style.setProperty('--s', (b.k === 'te' ? 1.3 : 1) * Math.max(0.6, 1.4 - dist / 6));
        glow.hidden = false; glowT = 1.4;
      }
    };

    return {
      update(s) {
        snap = s;
        hud.timer(s.st === 'cd' ? null : Math.max(0, s.left));
        hud.count(s.st === 'cd' ? s.t : null);
        for (const b of s.bl) if (b.i > lastBs) { lastBs = b.i; onBleat(b); }
        if (s.n !== lastN) {
          lastN = s.n; const e = s.ev;
          if (e && e.miss) { if (e.a === me.id) hud.banner('Vồ hụt!'); }
          else if (e) {
            ctx.sound.catch();
            const ca = e.a && chars.get(e.a), cb = chars.get(e.b);
            if (ca) ca.joyT = 1.8; if (cb) { cb.shockT = 1.8; dust(stage, cb.root.getWorldPosition(new Vector3()), 9, 1); stage.shake(0.6); }
            const a = e.a && ctx.player(e.a), b = ctx.player(e.b);
            hud.banner(a && b ? `${a.name} vồ được ${b.name}!` : `${b ? b.name : '?'} bịt mắt thay`);
            if (e.b === me.id) ctx.vibrate([80, 60, 160]);
          }
        }
        setRole();
        if (s.st === 'end') hud.banner('Hết ván!');
      },
      dispose() { clearInterval(iv); stage.frameFns.delete(frame); stage.layer.remove(root); dark.remove(); glow.remove(); for (const c of chars.values()) c.be.remove(); },
    };
  },
};
