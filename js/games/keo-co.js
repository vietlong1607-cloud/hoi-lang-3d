// KÉO CO: 2 đội Đỏ / Xanh, bấm nhanh. Luật lực ở keo-co-luat.js (giằng co theo hiệu số, đội thua hồi nhẹ, tối đa 60 giây).
import { Group, Mesh, CylinderGeometry, BoxGeometry, Vector3 } from '../../vendor/three.min.js';
import { makeToHe, mat, confetti, dust } from '../scene.js?v=713824b9';
import { phuon, trongHoi, tm } from '../hoi.js?v=713824b9';
import { DUR, pullStep, judge } from './keo-co-luat.js?v=713824b9';

const CD = 12000, CAP = 14;

export default {
  id: 'keoco', name: 'Kéo co', sub: 'Bấm nhanh · 2 đội', minP: 2,
  guide: ['Bấm KÉO thật nhanh. Phải nhanh hơn đội kia mới kéo được dây.', 'Kéo dải lụa đỏ qua vạch bên mình là thắng.', 'Hết 60 giây: dây lệch về đội nào, đội đó thắng.'],
  hint: 'Bấm nút KÉO thật nhanh. Đội nào kéo dải lụa đỏ qua vạch bên mình trước thì thắng.',
  init(players) {
    const ids = players.map(p => p.id);
    return { type: 'keoco', k: Math.random().toString(36).slice(2, 7), st: 'cd', t: CD, left: DUR,
      red: ids.filter((_, i) => i % 2 === 0), blue: ids.filter((_, i) => i % 2 === 1),
      pos: 0, acc: {}, ra: 0, rb: 0, win: null, endT: 0 };
  },
  input(g, id, d) {
    if (g.st !== 'go' || !(d.n > 0)) return;
    g.acc[id] = (g.acc[id] || 0) + Math.min(d.n, CAP);
  },
  tick(g, dt, alive) {
    if (g.st === 'cd') { g.t -= dt; if (g.t <= 0) g.st = 'go'; return null; }
    if (g.st === 'go') {
      g.left -= dt;
      const sum = (team) => team.reduce((s, id) => s + (g.acc[id] || 0), 0);
      const nR = Math.max(1, g.red.filter(alive).length), nB = Math.max(1, g.blue.filter(alive).length);
      const r = sum(g.red) / nR, b = sum(g.blue) / nB;
      g.acc = {};
      pullStep(g, r, b, dt);
      if (Math.abs(g.pos) >= 1 || g.left <= 0) {
        g.pos = Math.max(-1, Math.min(1, g.pos));
        g.win = judge(g.pos);
        g.st = 'end'; g.endT = 2600;
      }
      return null;
    }
    if (g.st === 'end') {
      g.endT -= dt;
      if (g.endT <= 0) {
        if (g.win === 'draw') return { places: [[...g.red, ...g.blue]], note: 'Hoà! Hai đội ngang sức', draw: true };
        const w = g.win === 'red' ? g.red : g.blue, l = g.win === 'red' ? g.blue : g.red;
        return { places: [w, l], note: g.win === 'red' ? 'Đội Đỏ thắng!' : 'Đội Xanh thắng!', team: true };
      }
    }
    return null;
  },
  snap(g) { return { type: g.type, k: g.k, st: g.st, t: g.t, left: g.left, red: g.red, blue: g.blue, pos: +g.pos.toFixed(3), ra: +g.ra.toFixed(1), rb: +g.rb.toFixed(1), win: g.win }; },

  view(ctx, first) {
    const { stage, hud, panel, me } = ctx;
    const root = new Group(); stage.layer.add(root);
    const ropeG = new Group(); root.add(ropeG);
    const rope = new Mesh(new CylinderGeometry(0.045, 0.045, 12, 8), mat('#b08a55', 0.9)); rope.rotation.z = Math.PI / 2; rope.position.y = 0.62; ropeG.add(rope);
    // xoắn dây
    for (let i = -24; i <= 24; i++) { const k = new Mesh(new BoxGeometry(0.05, 0.1, 0.1), mat('#8f6a3c', 0.9)); k.position.set(i * 0.25, 0.62, 0); k.rotation.x = 0.7; ropeG.add(k); }
    const ribbon = new Mesh(new BoxGeometry(0.08, 0.5, 0.06), mat('#e0302a', 0.5)); ribbon.position.set(0, 0.4, 0); ropeG.add(ribbon);
    // vạch vôi: giữa + 2 vạch thắng
    const WIN = 1.7; // vạch thắng đặt xa (anh Long 12/12: ván phải giằng co lâu)
    const line = (x, c) => { const l = new Mesh(new BoxGeometry(0.1, 0.02, 2.4), mat(c, 0.9)); l.position.set(x, 0.03, 0); root.add(l); };
    line(0, '#fffaf0'); line(-WIN, '#e0302a'); line(WIN, '#2f6fb8');
    // cờ hai bên
    const flag = (x, c) => { const p = new Mesh(new CylinderGeometry(0.03, 0.03, 1.6, 6), mat('#6b4a2f')); p.position.set(x, 0.8, -1.4); root.add(p);
      const f = new Mesh(new BoxGeometry(0.5, 0.32, 0.03), mat(c, 0.6)); f.position.set(x + 0.25 * Math.sign(x), 1.45, -1.4); root.add(f); };
    flag(-WIN, '#e0302a'); flag(WIN, '#2f6fb8');
    // SÂN KÉO CO (12/12): vũng bùn giữa sân, hàng rào tre buộc dây quanh sân, phướn hai đội, trống trọng tài
    const mud = new Mesh(new CylinderGeometry(1, 1, 0.025, 28), tm('#8a6238')); mud.scale.set(0.95, 1, 0.75); mud.position.y = 0.02; root.add(mud);
    for (let i = 0; i < 6; i++) { const b = new Mesh(new CylinderGeometry(0.06 + (i % 3) * 0.03, 0.06, 0.03, 10), tm('#a57a48')); b.position.set(Math.cos(i * 1.1) * 0.55, 0.03, Math.sin(i * 1.7) * 0.4); root.add(b); }
    const shine = new Mesh(new CylinderGeometry(0.22, 0.22, 0.03, 16), tm('#c9a070')); shine.scale.set(1.6, 1, 0.5); shine.position.set(-0.25, 0.032, -0.2); root.add(shine);
    { const FX = 1.35 + (Math.max(first.red.length, first.blue.length) - 1) * 0.85 + WIN + 0.9, FZ = 1.5, post = tm('#c9b05a'), ropeM = tm('#8a6a3a');
      for (let x = -FX; x <= FX + 1e-3; x += FX / 3) for (const z of [-FZ, FZ]) { const p = new Mesh(new CylinderGeometry(0.035, 0.04, 0.6, 6), post); p.position.set(x, 0.3, z); root.add(p); }
      for (const z of [-FZ, FZ]) for (const y of [0.32, 0.52]) { const r = new Mesh(new CylinderGeometry(0.012, 0.012, FX * 2, 4), ropeM); r.rotation.z = Math.PI / 2; r.position.set(0, y, z); root.add(r); }
      const pr = phuon('#e0302a', 3.2), pb = phuon('#2f6fb8', 3.2); pr.position.set(-FX - 0.3, 0, -FZ); pb.position.set(FX + 0.3, 0, -FZ); root.add(pr, pb); root.userData.ph = [pr, pb];
      const dr = trongHoi(0.8); dr.position.set(0, 0, -FZ - 0.5); root.add(dr); }

    const chars = new Map();
    let snap = first;
    const build = () => {
      for (const c of chars.values()) ropeG.remove(c.root); chars.clear();
      const place = (ids, side) => ids.forEach((id, i) => {
        const p = ctx.player(id); if (!p) return;
        const ch = makeToHe(p.color, p.name + (id === me.id ? ' (bạn)' : '')); ch.noAir = true; // ăn mừng nhún nhanh: không tự đổi dáng nhảy/rơi (G67)
        ch.root.position.set(side * (1.35 + i * 0.85), 0, (i % 2 ? -0.18 : 0.18));
        ch.root.rotation.y = side < 0 ? Math.PI / 2 - 0.55 : -Math.PI / 2 + 0.55;
        ch.armL.rotation.set(-1.25, 0, -0.1); ch.armR.rotation.set(-1.25, 0, 0.1);
        // nhãn sát đầu; chống đè do Stage.declutter lo (G13)
        ch.tag.position.y = 1.6;
        ch.side = side; ch.i = i;
        ropeG.add(ch.root); chars.set(id, ch);
      });
      place(snap.red, -1); place(snap.blue, 1);
    };
    build();
    const maxN = Math.max(snap.red.length, snap.blue.length);
    // chừa chỗ cho dây trượt tối đa 1 đơn vị + bề ngang nhân vật
    // màn dọc: nhìn chéo dọc theo dây cho nhân vật to hơn (dây chạy chéo màn hình)
    const halfLen = 1.35 + (maxN - 1) * 0.85 + WIN * 0.75;
    // V2-06: màn dọc mà dây nằm ngang thì nhân vật bé tí, nửa dưới trống → quay chéo mạnh theo dây, nhìn cao hơn
    const YAW = maxN > 1 ? 0.95 : 0.6;
    stage.onResize = () => {
      const a = stage.cam.aspect, yaw = a < 0.8 ? YAW : 0.5;
      stage.fit(new Vector3(0, 0.7, 0), halfLen * Math.cos(yaw) + 0.8, 1.2 + halfLen * Math.sin(yaw) * 0.45, 0.42, yaw);
    };
    stage.onResize();

    const myTeam = snap.red.includes(me.id) ? 'red' : snap.blue.includes(me.id) ? 'blue' : null;
    panel.innerHTML = `
      <div class="kc-bars"><div class="kc-team red"><b>ĐỎ</b><span id="kc-ra">0</span></div>
        <div class="kc-team blue"><b>XANH</b><span id="kc-rb">0</span></div></div>
      <div class="note">${myTeam ? `Bạn ở đội <b class="${myTeam}">${myTeam === 'red' ? 'Đỏ' : 'Xanh'}</b>` : 'Bạn đang xem'}</div>
      <button class="big-btn ${myTeam || ''}" id="kc-btn" ${myTeam ? '' : 'disabled'}>KÉO!</button>`;
    const btn = panel.querySelector('#kc-btn');
    let pending = 0, myTaps = 0;
    const tap = (e) => { e.preventDefault(); if (snap.st !== 'go') return; pending++; myTaps++; ctx.sound.tap(); btn.classList.remove('hit'); void btn.offsetWidth; btn.classList.add('hit'); };
    btn.addEventListener('pointerdown', tap);
    const iv = setInterval(() => { if (pending) { ctx.send({ n: pending }); pending = 0; } }, 200);

    let shownPos = 0, t = 0, boomed = false;
    const frame = (dt) => {
      t += dt;
      shownPos += (snap.pos - shownPos) * Math.min(1, dt * 8);
      ropeG.position.x = shownPos * WIN;
      root.userData.ph.forEach((p, i) => p.userData.tick(t, i * 2));
      rope.position.z = Math.sin(t * 38) * 0.012 * (snap.st === 'go' ? 1 : 0); // dây căng rung bần bật
      const pull = snap.st === 'go' ? 1 : 0;
      for (const ch of chars.values()) {
        const rate = ch.side < 0 ? snap.ra : snap.rb;
        const lean = pull * Math.min(0.5, 0.18 + rate * 0.03);
        ch.body.rotation.x = -lean + Math.sin(t * 14 + ch.i) * 0.04 * pull;
        // chân guồng tại chỗ khi ghì dây (bám đất lùi từng bước), bụi tung sau gót khi kéo mạnh
        if (ch.nv) { if (pull && snap.st === 'go') ch.anim('walk', { speed: 0.35 + Math.min(1.2, rate * 0.09) }); else if (ch._st.force === 'walk') ch.anim(null); }
        ch.dz = (ch.dz || 0) - dt; if (pull && rate > 2 && ch.dz <= 0) { ch.dz = 0.5 - Math.min(0.3, rate * 0.02); const wp = ch.root.getWorldPosition(new Vector3()); wp.x += ch.side * 0.25; dust(stage, wp, 2, 0.35); }
        const won = snap.st === 'end' && snap.win !== 'draw' && (snap.win === 'red') === (ch.side < 0);
        const mood = snap.st === 'go' ? 'gang' : snap.st === 'end' ? (snap.win === 'draw' ? 'cuoi' : won ? 'vui' : 'buon') : 'thuong';
        if (ch.mood !== mood) ch.face(mood);
        if (snap.st === 'end' && snap.win !== 'draw') {
          ch.body.position.y = won ? Math.abs(Math.sin(t * 9 + ch.i)) * 0.25 : 0;
          ch.body.rotation.x = won ? 0 : 0.5;
          if (won) { ch.armL.rotation.set(Math.PI, 0, -0.3); ch.armR.rotation.set(Math.PI, 0, 0.3); }
        }
      }
    };
    stage.frameFns.add(frame);
    return {
      update(s) {
        const reb = s.red.join() !== snap.red.join() || s.blue.join() !== snap.blue.join();
        snap = s; if (reb) build();
        panel.querySelector('#kc-ra').textContent = s.ra.toFixed(0) + ' lần/giây';
        panel.querySelector('#kc-rb').textContent = s.rb.toFixed(0) + ' lần/giây';
        hud.timer(s.st === 'cd' ? null : Math.max(0, s.left));
        hud.count(s.st === 'cd' ? s.t : null);
        btn.disabled = !myTeam || s.st !== 'go';
        if (s.st === 'end' && !boomed) {
          boomed = true;
          if (s.win !== 'draw') { const sd = s.win === 'red' ? -1 : 1, wx = ropeG.position.x + sd * (1.35 + 0.85 * (maxN - 1) / 2); confetti(stage, new Vector3(wx, 1.8, 0), 80, 1.2); stage.shake(0.8); stage.focus(new Vector3(wx, 0.8, 0), 1.8, 0.4, 0.25); }
          for (const ch of chars.values()) if (s.win !== 'draw' && (s.win === 'red') !== (ch.side < 0)) dust(stage, new Vector3(ropeG.position.x + ch.root.position.x, 0, ch.root.position.z), 7, 0.8);
        }
        if (s.st === 'end') hud.banner(s.win === 'draw' ? 'Hoà!' : s.win === 'red' ? 'Đội Đỏ thắng!' : 'Đội Xanh thắng!');
      },
      dispose() { clearInterval(iv); stage.frameFns.delete(frame); stage.layer.remove(root); },
    };
  },
};
