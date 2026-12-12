// KÉO CO: 2 đội Đỏ / Xanh, bấm nhanh. Luật lực ở keo-co-luat.js (giằng co theo hiệu số, đội thua hồi nhẹ, tối đa 60 giây).
import { Group, Mesh, CylinderGeometry, BoxGeometry, Vector3 } from '../../vendor/three.min.js';
import { makeToHe, mat, confetti, dust } from '../scene.js?v=351c70cb';
import { DUR, pullStep, judge } from './keo-co-luat.js?v=351c70cb';

const CD = 3000, CAP = 14;

export default {
  id: 'keoco', name: 'Kéo co', sub: 'Bấm nhanh · 2 đội', minP: 2,
  guide: ['Hai đội Đỏ và Xanh, mỗi đội giữ một đầu dây.', 'Bấm nút KÉO thật nhanh, càng nhiều lần càng khoẻ.', 'Hai đội bấm ngang nhau thì dây đứng yên, phải bấm nhanh HƠN đội kia mới kéo được.', 'Kéo dải lụa đỏ qua vạch bên đội mình là thắng. Hết 60 giây thì đội đang kéo dây về phía mình nhiều hơn thắng.'],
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
      const pull = snap.st === 'go' ? 1 : 0;
      for (const ch of chars.values()) {
        const rate = ch.side < 0 ? snap.ra : snap.rb;
        const lean = pull * Math.min(0.5, 0.18 + rate * 0.03);
        ch.body.rotation.x = -lean + Math.sin(t * 14 + ch.i) * 0.04 * pull;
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
