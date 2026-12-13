// BẦU CUA TÔM CÁ (xu ảo, chơi vui): 5 ván, mỗi người 20 xu. Đặt xu → chủ phòng lắc 3 xúc xắc → mở bát.
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, PlaneGeometry, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, Vector3 } from '../../vendor/three.min.js';
import { makeToHe, mat } from '../scene.js?v=61cdf7f9';
import { SYMS, symCanvas } from './icons.js?v=61cdf7f9';

const ROUNDS = 5, START = 20, T_BET = 12000, T_ROLL = 2200, T_SHOW = 3800, CD = 12000;

export default {
  id: 'baucua', name: 'Bầu cua', sub: 'Xu ảo · ai cũng chơi được', minP: 2,
  hint: 'Chạm vào con vật để đặt 1 xu (xu ảo). Mở bát ra trúng mấy con thì ăn gấp bấy nhiêu.',
  init(players) {
    const coins = {}, bets = {};
    players.forEach(p => { coins[p.id] = START; bets[p.id] = [0, 0, 0, 0, 0, 0]; });
    return { type: 'baucua', k: Math.random().toString(36).slice(2, 7), st: 'cd', t: CD, round: 1,
      ids: players.map(p => p.id), coins, bets, res: null, delta: {} };
  },
  input(g, id, d) {
    if (g.st !== 'bet' || !g.coins.hasOwnProperty(id)) return;
    if (d.c) { const tot = g.bets[id].reduce((a, b) => a + b, 0); g.coins[id] += tot; g.bets[id] = [0, 0, 0, 0, 0, 0]; return; }
    const s = d.b | 0; if (s < 0 || s > 5) return;
    if (g.coins[id] > 0) { g.coins[id]--; g.bets[id][s]++; }
  },
  tick(g, dt) {
    g.t -= dt;
    if (g.st === 'cd' && g.t <= 0) { g.st = 'bet'; g.t = T_BET; g.res = null; g.delta = {}; }
    else if (g.st === 'bet' && g.t <= 0) {
      g.st = 'roll'; g.t = T_ROLL;
      g.res = [0, 0, 0].map(() => Math.floor(Math.random() * 6));
    } else if (g.st === 'roll' && g.t <= 0) {
      g.st = 'show'; g.t = T_SHOW;
      for (const id of g.ids) {
        let win = 0, bet = 0;
        g.bets[id].forEach((b, s) => { if (!b) return; bet += b; const n = g.res.filter(r => r === s).length; if (n) win += b * (n + 1); });
        g.coins[id] += win; g.delta[id] = win - bet;
      }
    } else if (g.st === 'show' && g.t <= 0) {
      g.ids.forEach(id => g.bets[id] = [0, 0, 0, 0, 0, 0]);
      if (g.round >= ROUNDS) { g.st = 'end'; g.t = 1800; }
      else { g.round++; g.st = 'bet'; g.t = T_BET; g.delta = {}; }
    } else if (g.st === 'end' && g.t <= 0) {
      const sorted = [...g.ids].sort((a, b) => g.coins[b] - g.coins[a]);
      const places = []; let last = null;
      for (const id of sorted) { if (last !== null && g.coins[id] === last) places[places.length - 1].push(id); else places.push([id]); last = g.coins[id]; }
      return { places, note: 'Hết 5 ván', extra: g.coins };
    }
    return null;
  },
  snap(g) { return { type: g.type, k: g.k, st: g.st, t: g.t, round: g.round, ids: g.ids, coins: g.coins, bets: g.bets, res: g.st === 'roll' ? null : g.res, delta: g.delta }; },

  view(ctx, first) {
    const { stage, hud, panel, me } = ctx;
    let snap = first;
    const root = new Group(); stage.layer.add(root);
    // chiếu hoa đỏ + đĩa + bát
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
    x.fillStyle = '#b8322a'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#f2c14e'; x.lineWidth = 10; x.strokeRect(14, 14, 228, 228); x.lineWidth = 3; x.strokeRect(30, 30, 196, 196);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#d9483a' : '#a32a22'; x.beginPath(); x.arc(56 + i * 48, 56 + j * 48, 12, 0, 7); x.fill(); }
    const tx = new CanvasTexture(cv); tx.colorSpace = SRGBColorSpace;
    const chieu = new Mesh(new PlaneGeometry(4.4, 4.4), new MeshStandardMaterial({ map: tx, roughness: 0.95 })); chieu.rotation.x = -Math.PI / 2; chieu.position.y = 0.02; root.add(chieu);
    const plate = new Group(); root.add(plate);
    plate.add(new Mesh(new CylinderGeometry(1.05, 0.9, 0.08, 28), mat('#f6f1e4', 0.35)));
    plate.children[0].position.y = 0.06;
    const rim = new Mesh(new CylinderGeometry(1.06, 1.06, 0.02, 28), mat('#2f6fb8', 0.4)); rim.position.y = 0.11; plate.add(rim);
    const bowl = new Group(); plate.add(bowl);
    const dome = new Mesh(new SphereGeometry(0.95, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#f6f1e4', 0.3)); dome.position.y = 0.1; bowl.add(dome);
    const band = new Mesh(new CylinderGeometry(0.96, 0.96, 0.12, 24, 1, true), mat('#2f6fb8', 0.4)); band.position.y = 0.16; bowl.add(band);
    const knob = new Mesh(new CylinderGeometry(0.16, 0.22, 0.14, 12), mat('#2f6fb8', 0.4)); knob.position.y = 1.08; bowl.add(knob);
    // 3 xúc xắc
    const faceMats = SYMS.map(s => { const t = new CanvasTexture(symCanvas(s.k, 128, '#fffaf0', '#c8402f')); t.colorSpace = SRGBColorSpace; return new MeshStandardMaterial({ map: t, roughness: 0.4 }); });
    const ROT = [[0, 0, Math.PI / 2], [0, 0, -Math.PI / 2], [0, 0, 0], [Math.PI, 0, 0], [-Math.PI / 2, 0, 0], [Math.PI / 2, 0, 0]];
    const dice = [[-0.42, -0.12], [0.42, -0.12], [0, 0.4]].map(([a, b], i) => {
      const yaw = new Group(); yaw.position.set(a, 0.36, b); yaw.rotation.y = (i - 1) * 0.35; plate.add(yaw);
      const d = new Mesh(new BoxGeometry(0.46, 0.46, 0.46), faceMats); yaw.add(d); return { yaw, d };
    });
    const setDice = (res) => res && res.forEach((r, i) => dice[i].d.rotation.set(...ROT[r]));
    setDice([0, 1, 3]);

    // người chơi đứng vòng sau chiếu
    const chars = new Map();
    const n = snap.ids.length;
    snap.ids.forEach((id, i) => {
      const p = ctx.player(id); if (!p) return;
      const ch = makeToHe(p.color, p.name + (id === me.id ? ' (bạn)' : ''));
      const a = (n === 1 ? 0 : (i / (n - 1) - 0.5)) * Math.min(2.0, 0.45 * n);
      ch.root.position.set(Math.sin(a) * 3, 0, -Math.cos(a) * 3 + 0.4);
      ch.root.rotation.y = -a;
      ch.tag.position.y = 1.72 + (i % 2) * 0.3;
      root.add(ch.root); chars.set(id, ch);
    });
    const spanX = Math.max(2.3, 3 * Math.sin(Math.min(2.0, 0.45 * n) / 2) + 0.7);
    stage.onResize = () => stage.fit(new Vector3(0, 0.4, -0.4), spanX, 2.0, 0.8);
    stage.onResize();

    const iAmIn = snap.ids.includes(me.id);
    panel.innerHTML = `
      <div class="bc-top"><span id="bc-round"></span><span class="bc-coin" id="bc-coin"></span></div>
      <div class="bc-grid">${SYMS.map(s => `<button class="bc-tile" data-s="${s.id}" ${iAmIn ? '' : 'disabled'}>
          <canvas width="96" height="96"></canvas><b>${s.ten}</b><i class="bc-mine"></i><span class="bc-dots"></span></button>`).join('')}</div>
      <div class="bc-foot"><span class="note" id="bc-note">Xu ảo, chơi vui, không đổi tiền thật</span><button class="ghost-btn" id="bc-clear" ${iAmIn ? '' : 'disabled'}>Bỏ cược</button></div>`;
    panel.querySelectorAll('.bc-tile').forEach((b, i) => {
      b.querySelector('canvas').getContext('2d').drawImage(symCanvas(SYMS[i].k, 96), 0, 0);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (snap.st !== 'bet') return; ctx.send({ b: i }); ctx.sound.coin(); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); });
    });
    panel.querySelector('#bc-clear').addEventListener('click', () => ctx.send({ c: 1 }));

    let t = 0, bowlY = 0, lastSt = '';
    const frame = (dt) => {
      t += dt;
      const open = snap.st === 'show' || snap.st === 'end' || snap.st === 'cd';
      bowlY += ((open ? 1.6 : 0) - bowlY) * Math.min(1, dt * 6);
      bowl.position.y = bowlY; bowl.position.z = -bowlY * 0.5; bowl.rotation.x = -bowlY * 0.35;
      if (snap.st === 'roll') {
        plate.position.x = Math.sin(t * 38) * 0.12; plate.position.z = Math.cos(t * 31) * 0.08; plate.rotation.z = Math.sin(t * 27) * 0.08;
        dice.forEach((d, i) => { d.d.rotation.x += dt * (9 + i); d.d.rotation.y += dt * (7 - i); });
      } else { plate.position.set(0, 0, 0); plate.rotation.z = 0; }
      for (const [id, ch] of chars) {
        const dlt = snap.delta && snap.delta[id];
        const happy = snap.st === 'show' && dlt > 0;
        ch.body.position.y = happy ? Math.abs(Math.sin(t * 8)) * 0.2 : 0;
        ch.armR.rotation.x = happy ? -2.6 : (snap.st === 'roll' ? -0.6 + Math.sin(t * 10) * 0.2 : 0);
      }
    };
    stage.frameFns.add(frame);

    const coinEl = panel.querySelector('#bc-coin'), roundEl = panel.querySelector('#bc-round'), noteEl = panel.querySelector('#bc-note');
    const tiles = [...panel.querySelectorAll('.bc-tile')];
    return {
      update(s) {
        snap = s;
        if (s.st === 'show' && lastSt !== 'show') { setDice(s.res); ctx.sound.win(); }
        if (s.st === 'roll' && lastSt !== 'roll') ctx.sound.shake();
        lastSt = s.st;
        hud.count(s.st === 'cd' ? s.t : null);
        hud.timer(s.st === 'bet' ? Math.max(0, s.t) : null);
        roundEl.textContent = `Ván ${s.round}/${ROUNDS}`;
        coinEl.textContent = iAmIn ? `${s.coins[me.id]} xu` : '';
        const mine = s.bets[me.id] || [0, 0, 0, 0, 0, 0];
        tiles.forEach((b, i) => {
          b.querySelector('.bc-mine').textContent = mine[i] ? mine[i] : '';
          const dots = s.ids.filter(id => id !== me.id && s.bets[id] && s.bets[id][i] > 0)
            .map(id => { const p = ctx.player(id); return p ? `<em style="background:${ctx.colorHex(p.color)}">${s.bets[id][i]}</em>` : ''; }).join('');
          b.querySelector('.bc-dots').innerHTML = dots;
          const hitN = s.st === 'show' && s.res ? s.res.filter(r => r === i).length : 0;
          b.classList.toggle('won', hitN > 0);
          b.disabled = !iAmIn || s.st !== 'bet';
        });
        if (s.st === 'bet') { noteEl.textContent = s.coins[me.id] > 0 || !iAmIn ? 'Chạm con vật để đặt 1 xu' : 'Hết xu rồi, ngồi xem ván này'; noteEl.className = 'note'; }
        else if (s.st === 'roll') { noteEl.textContent = 'Đang lắc…'; noteEl.className = 'note'; }
        else if (s.st === 'show' && iAmIn) {
          const d = s.delta[me.id] || 0;
          noteEl.textContent = d > 0 ? `Lời ${d} xu!` : d < 0 ? `Mất ${-d} xu` : s.bets[me.id].some(b => b) ? 'Hoà vốn' : 'Ván này bạn không đặt';
          noteEl.className = 'note ' + (d > 0 ? 'good' : d < 0 ? 'bad' : '');
          hud.banner(s.res.map(r => SYMS[r].ten).join(' · '));
        }
        if (s.st === 'end') hud.banner('Hết 5 ván!');
      },
      dispose() { stage.frameFns.delete(frame); stage.layer.remove(root); },
    };
  },
};
