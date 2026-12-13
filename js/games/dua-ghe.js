// ĐUA GHE: 2 đội Đỏ / Xanh chèo ghe ngoài biển về phía đảo. Trống đánh nhịp đều;
// bấm CHÈO đúng lúc vòng sáng khép vào mặt trống = cú chèo mạnh, lệch = yếu. Mỗi nhịp chỉ tính lần bấm đầu.
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, Vector3 } from '../../vendor/three.min.js';
import { makeToHe, mat, nameTag } from '../scene.js?v=713824b9';

const DUR = 45000, CD = 12000, LEN = 12.5, STROKE = 0.36, BEAT = 0.6;
const Z_START = 30, Z_FIN = Z_START - LEN; // ghe chạy từ ngoài khơi vào bờ (lên phía trên màn hình)
const BOAT_X = 1.35;

export default {
  id: 'duaghe', name: 'Đua ghe', sub: 'Chèo theo nhịp trống', minP: 2,
  hint: 'Bấm CHÈO đúng lúc vòng sáng khép vào mặt trống. Cả đội cùng trúng nhịp thì ghe lao nhanh.',
  init(players) {
    const ids = players.map(p => p.id);
    return { type: 'duaghe', k: Math.random().toString(36).slice(2, 7), st: 'cd', t: CD, left: DUR,
      red: ids.filter((_, i) => i % 2 === 0), blue: ids.filter((_, i) => i % 2 === 1),
      dR: 0, dB: 0, acc: {}, sk: {}, win: null, endT: 0 };
  },
  input(g, id, d) {
    if (g.st !== 'go' || !(d.s > 0)) return;
    g.acc[id] = (g.acc[id] || 0) + Math.min(d.s, 2); // tối đa ~2 cú mạnh mỗi lần gửi (0,2 giây)
    g.sk[id] = (g.sk[id] || 0) + (d.c || 1);
  },
  tick(g, dt, alive) {
    if (g.st === 'cd') { g.t -= dt; if (g.t <= 0) g.st = 'go'; return null; }
    if (g.st === 'go') {
      g.left -= dt;
      const team = (ids) => ids.reduce((s, id) => s + (g.acc[id] || 0), 0) / Math.max(1, ids.filter(alive).length);
      g.dR += team(g.red) * STROKE; g.dB += team(g.blue) * STROKE; g.acc = {};
      if (g.dR >= LEN || g.dB >= LEN || g.left <= 0) {
        const diff = g.dR - g.dB;
        g.win = Math.abs(diff) < 0.05 ? 'draw' : diff > 0 ? 'red' : 'blue';
        g.dR = Math.min(LEN, g.dR); g.dB = Math.min(LEN, g.dB);
        g.st = 'end'; g.endT = 2600;
      }
      return null;
    }
    if (g.st === 'end') {
      g.endT -= dt;
      if (g.endT <= 0) {
        if (g.win === 'draw') return { places: [[...g.red, ...g.blue]], note: 'Hoà! Hai ghe cập bến cùng lúc', draw: true };
        const w = g.win === 'red' ? g.red : g.blue, l = g.win === 'red' ? g.blue : g.red;
        return { places: [w, l], note: g.win === 'red' ? 'Ghe Đỏ về trước!' : 'Ghe Xanh về trước!', team: true };
      }
    }
    return null;
  },
  snap(g) { return { type: g.type, k: g.k, st: g.st, t: g.t, left: g.left, red: g.red, blue: g.blue, dR: +g.dR.toFixed(3), dB: +g.dB.toFixed(3), sk: g.sk, win: g.win }; },

  view(ctx, first) {
    const { stage, hud, panel, me } = ctx;
    let snap = first;
    const root = new Group(); stage.layer.add(root);
    // phao tiêu 2 bên đường đua + vạch đích (cổng cờ trên mặt nước gần bờ)
    for (let z = Z_START; z >= Z_FIN; z -= 1.25) for (const x of [-2.9, 0, 2.9]) {
      const b = new Mesh(new CylinderGeometry(0.1, 0.13, 0.22, 10), mat(x === 0 ? '#fffaf0' : '#f0a92e')); b.position.set(x, -0.32, z); root.add(b);
    }
    const gate = new Group(); gate.position.set(0, -0.4, Z_FIN); root.add(gate);
    for (const s of [-1, 1]) { const p = new Mesh(new CylinderGeometry(0.09, 0.1, 2.6, 10), mat('#c9ad5c')); p.position.set(s * 3.1, 1.3, 0); gate.add(p); }
    const bar = new Mesh(new BoxGeometry(6.6, 0.4, 0.1), mat('#d8452f')); bar.position.y = 2.5; gate.add(bar);
    const tg = nameTag('ĐÍCH', '#d8452f', true); tg.position.set(0, 3.0, 0); tg.scale.set(0.16, 0.04, 1); gate.add(tg);

    const myTeam = snap.red.includes(me.id) ? 'red' : snap.blue.includes(me.id) ? 'blue' : null;
    // ghe rồng: thân dài, đầu rồng, các tay chèo ngồi hàng dọc
    const makeBoat = (ids, hex, x) => {
      const b = new Group(); b.position.set(x, -0.38, Z_START); root.add(b);
      const len = Math.max(2.2, ids.length * 0.75 + 1.2);
      const hull = new Mesh(new SphereGeometry(1, 20, 12), mat(hex)); hull.scale.set(0.48, 0.3, len / 2 + 0.15); hull.position.y = 0.05; b.add(hull);
      const deck = new Mesh(new SphereGeometry(1, 16, 8), mat('#a5703f')); deck.scale.set(0.34, 0.04, len / 2 - 0.2); deck.position.y = 0.33; b.add(deck);
      const stripe = new Mesh(new SphereGeometry(1, 20, 6), mat('#f2c14e')); stripe.scale.set(0.5, 0.05, len / 2 + 0.17); stripe.position.y = 0.2; b.add(stripe);
      const neck = new Mesh(new CylinderGeometry(0.1, 0.16, 0.7, 10), mat(hex)); neck.position.set(0, 0.45, -len / 2 - 0.05); neck.rotation.x = -0.5; b.add(neck);
      const head = new Mesh(new CylinderGeometry(0.13, 0.18, 0.36, 10), mat(hex)); head.position.set(0, 0.78, -len / 2 - 0.28); head.rotation.x = -1.3; b.add(head);
      for (const s of [-1, 1]) { const e = new Mesh(new CylinderGeometry(0.035, 0.035, 0.04, 8), mat('#fffaf0')); e.rotation.z = Math.PI / 2; e.position.set(s * 0.13, 0.84, -len / 2 - 0.3); b.add(e); }
      const tail = new Mesh(new CylinderGeometry(0.02, 0.12, 0.6, 8), mat(hex)); tail.position.set(0, 0.42, len / 2 + 0.1); tail.rotation.x = 0.6; b.add(tail);
      const rowers = ids.map((id, i) => {
        const p = ctx.player(id); if (!p) return null;
        const ch = makeToHe(p.color, p.name + (id === me.id ? ' (bạn)' : ''));
        ch.root.scale.setScalar(0.8); ch.root.rotation.y = Math.PI; ch.root.position.set(0, 0.12, -len / 2 + 0.75 + i * 0.75);
        ch.tag.position.y = 1.75; ch.tag.visible = id === me.id; // tay chèo ngồi sát nhau: chỉ hiện nhãn của mình cho đỡ rối ch.feet.visible = false; ch.shadow.visible = false;
        const side = i % 2 ? 1 : -1;
        const oar = new Group(); oar.position.set(side * 0.28, 0.55, 0); ch.root.add(oar);
        const shaft = new Mesh(new CylinderGeometry(0.025, 0.025, 1.3, 6), mat('#8a5a33')); shaft.position.y = -0.55; oar.add(shaft);
        const blade = new Mesh(new BoxGeometry(0.04, 0.34, 0.16), mat('#a5703f')); blade.position.y = -1.18; oar.add(blade);
        oar.rotation.z = side * 0.55;
        (side < 0 ? ch.armL : ch.armR).rotation.set(-0.6, 0, side * 0.35);
        b.add(ch.root);
        return { id, ch, oar, side, k: 0, seen: 0 };
      }).filter(Boolean);
      const wake = new Mesh(new SphereGeometry(1, 14, 6), mat('#e8faf6')); wake.scale.set(0.42, 0.03, 0.9); wake.position.set(0, -0.02, len / 2 + 0.6); b.add(wake);
      return { b, rowers, len, wake, shown: 0 };
    };
    const boats = { red: makeBoat(snap.red, '#d8452f', -BOAT_X), blue: makeBoat(snap.blue, '#2f6fb8', BOAT_X) };

    panel.innerHTML = `
      <div class="dg-race"><div class="dg-lane red"><i id="dg-r"></i></div><div class="dg-lane blue"><i id="dg-b"></i></div></div>
      <div class="note" id="dg-note">${myTeam ? `Bạn chèo ghe <b class="${myTeam}">${myTeam === 'red' ? 'Đỏ' : 'Xanh'}</b>` : 'Bạn đang xem'}</div>
      <button class="dg-drum ${myTeam || ''}" id="dg-btn" ${myTeam ? '' : 'disabled'}><span class="ring" id="dg-ring"></span><b>CHÈO!</b></button>`;
    const btn = panel.querySelector('#dg-btn'), ring = panel.querySelector('#dg-ring'), note = panel.querySelector('#dg-note');
    const barR = panel.querySelector('#dg-r'), barB = panel.querySelector('#dg-b');

    // nhịp trống tính tại máy mình, bắt đầu khi trận chạy
    let t0 = 0, lastSlot = -1, pend = 0, pc = 0, lastBeatSnd = -1;
    const tap = (e) => {
      e.preventDefault();
      if (!myTeam || snap.st !== 'go' || !t0) return;
      const tt = (performance.now() - t0) / 1000;
      const slot = Math.round(tt / BEAT), off = Math.abs(tt - slot * BEAT);
      btn.classList.remove('hit'); void btn.offsetWidth; btn.classList.add('hit');
      if (slot === lastSlot) { note.textContent = 'Mỗi nhịp chèo 1 lần thôi!'; note.className = 'note bad'; return; }
      lastSlot = slot;
      let p;
      if (off <= 0.09) { p = 1; note.textContent = 'Trúng nhịp! Ghe lướt mạnh'; note.className = 'note good'; ctx.vibrate(12); }
      else if (off <= 0.18) { p = 0.5; note.textContent = 'Hơi lệch nhịp'; note.className = 'note'; }
      else { p = 0.1; note.textContent = 'Lệch nhịp, ghe chậm lại'; note.className = 'note bad'; }
      pend += p; pc++; ctx.sound.tap();
      const r = boats[myTeam].rowers.find(x => x.id === me.id); if (r) r.k = 1;
    };
    btn.addEventListener('pointerdown', tap);
    const iv = setInterval(() => { if (pc) { ctx.send({ s: +pend.toFixed(2), c: pc }); pend = 0; pc = 0; } }, 200);

    let t = 0;
    const frame = (dt) => {
      t += dt;
      if (snap.st === 'go' && !t0) t0 = performance.now();
      // vòng sáng khép dần vào mặt trống, chạm khít đúng lúc tiếng trống
      if (t0 && snap.st === 'go') {
        const tt = (performance.now() - t0) / 1000, ph = (tt / BEAT) % 1; // 0 = đúng nhịp
        const k = ph < 0.5 ? ph : ph - 1; // -0.5..0.5 so với nhịp gần nhất
        const sc = 1 + Math.max(0, -k) * 1.0;
        ring.style.transform = `translate(-50%,-50%) scale(${(k <= 0 ? sc : 1).toFixed(3)})`;
        ring.style.opacity = k <= 0 ? (0.35 + (1 + k * 2) * 0.65).toFixed(2) : Math.max(0, 1 - k * 6).toFixed(2);
        const beatIdx = Math.floor(tt / BEAT + 0.5);
        if (beatIdx !== lastBeatSnd) { lastBeatSnd = beatIdx; ctx.sound.drum ? ctx.sound.drum() : ctx.sound.count(1); btn.classList.remove('beat'); void btn.offsetWidth; btn.classList.add('beat'); }
      }
      for (const [team, B] of Object.entries(boats)) {
        const d = team === 'red' ? snap.dR : snap.dB;
        B.shown += (d - B.shown) * Math.min(1, dt * 5);
        B.b.position.z = Z_START - B.shown;
        B.b.rotation.z = Math.sin(t * 2 + (team === 'red' ? 0 : 1.5)) * 0.03;
        B.b.position.y = -0.38 + Math.sin(t * 2.4 + (team === 'red' ? 0 : 1)) * 0.03;
        const speed = Math.min(1, Math.max(0, (d - B.shown) * 3));
        B.wake.scale.z = 0.3 + speed * 1.1; B.wake.position.z = B.len / 2 + 0.2 + B.wake.scale.z * 0.8;
        for (const r of B.rowers) {
          const n = (snap.sk[r.id] || 0); if (n !== r.seen) { if (r.id !== me.id) r.k = 1; r.seen = n; }
          r.k = Math.max(0, r.k - dt * 2.8);
          const sw = Math.sin((1 - r.k) * Math.PI) * (r.k > 0 ? 1 : 0);
          r.oar.rotation.x = -0.2 + sw * 0.9;
          r.ch.body.rotation.x = -sw * 0.35;
        }
        if (snap.st === 'end' && snap.win && snap.win !== 'draw') {
          const won = snap.win === team;
          for (const r of B.rowers) if (won) { r.ch.armL.rotation.set(Math.PI, 0, -0.3); r.ch.armR.rotation.set(Math.PI, 0, 0.3); r.ch.body.position.y = Math.abs(Math.sin(t * 9 + r.side)) * 0.15; }
        }
      }
      barR.style.width = (Math.min(1, snap.dR / LEN) * 100) + '%';
      barB.style.width = (Math.min(1, snap.dB / LEN) * 100) + '%';
      // camera sau 2 ghe, nhìn về phía đảo (đích ở phía trên màn hình)
      const zs = [boats.red.b.position.z, boats.blue.b.position.z];
      const mid = (zs[0] + zs[1]) / 2;
      const maxLen = Math.max(boats.red.len, boats.blue.len);
      const tz = Math.max(Z_FIN + 1.5, mid - 2.2);
      stage.fit(new Vector3(0, 0, tz), 2.9, Math.max(2.4, Math.abs(zs[0] - zs[1]) / 2 + maxLen / 2 + 1.0) * 0.6, 0.5, 0);
    };
    stage.frameFns.add(frame);
    return {
      update(s) {
        snap = s;
        hud.timer(s.st === 'cd' ? null : Math.max(0, s.left));
        hud.count(s.st === 'cd' ? s.t : null);
        btn.disabled = !myTeam || s.st !== 'go';
        if (s.st === 'end') hud.banner(s.win === 'draw' ? 'Hoà!' : s.win === 'red' ? 'Ghe Đỏ về trước!' : 'Ghe Xanh về trước!');
      },
      dispose() { clearInterval(iv); stage.frameFns.delete(frame); stage.layer.remove(root); },
    };
  },
};
