import { buildSanVao, makeBong } from './san-vao.js?v=61cdf7f9';
import './xoay.js?v=61cdf7f9';
import { Stage, COLORS, makeToHe, mat, confetti, NOEL, xmasCorner, loadNV, nvReady } from './scene.js?v=61cdf7f9';
import { hostRoom, joinRoom, newCode, cleanCode } from './net.js?v=61cdf7f9';
import { sound } from './sound.js?v=61cdf7f9';
import keoco from './games/keo-co.js?v=61cdf7f9';
import baobo from './games/bao-bo.js?v=61cdf7f9';
import duaghe from './games/dua-ghe.js?v=61cdf7f9';
import cotmo from './games/cot-mo.js?v=61cdf7f9';
import bitmat from './games/bit-mat.js?v=61cdf7f9';
import duoihinh from './games/duoi-hinh.js?v=61cdf7f9';
import rungchuong from './games/rung-chuong.js?v=61cdf7f9';
import khieng from './games/khieng.js?v=61cdf7f9';
import { BUN } from './games/khieng-bun.js?v=61cdf7f9';
// Khiêng ông Noel thay khiêng chum (anh Long 13/12 "đưa game lên"). localStorage.bun = '0' để chơi lại bản chum.
// Nạp động: lỗi nạp thì tự quay về khiêng chum, không hỏng game chính.
let khiengNoel = null;
if ((() => { try { return localStorage.bun !== '0'; } catch { return true; } })()) { try { khiengNoel = (await import('./games/khieng-noel.js?v=61cdf7f9')).default; } catch (e) { console.error('mau khieng noel loi', e); } }
import { Group, Mesh, BoxGeometry, Vector3 } from '../vendor/three.min.js';
import { loadBank, getSeen } from './bo-cau.js?v=61cdf7f9';
loadBank(); // kho câu đố ở data/bo-cau (thêm bộ mới không sửa mã)

// Bầu cua (12/12) và Đua ghe (đợt chốt 3, anh Long thấy không hay) giữ mã, ẩn khỏi danh sách
const GAME_LIST = [keoco, baobo, khiengNoel || khieng, cotmo, bitmat, rungchuong]; // anh Long 12/12 tối: BỎ Đuổi hình bắt chữ (mã giữ lại, không hiện)
const GAMES = Object.fromEntries(GAME_LIST.map(g => [g.id, g]));
const ICONS = {
  keoco: '<svg viewBox="0 0 48 48"><path d="M4 26h40" stroke="#8f6a3c" stroke-width="4" stroke-linecap="round"/><rect x="22" y="22" width="4" height="12" rx="1" fill="#e0302a"/><circle cx="9" cy="17" r="5" fill="#d8452f"/><circle cx="39" cy="17" r="5" fill="#2f6fb8"/></svg>',
  baobo: '<svg viewBox="0 0 48 48"><path d="M14 22h20l-2 20H16z" fill="#c9a467" stroke="#8f6a3c" stroke-width="2"/><circle cx="24" cy="13" r="7" fill="#f4d2ad"/><path d="M6 44h36" stroke="#fff" stroke-width="3" stroke-dasharray="4 4"/></svg>',
  duaghe: '<svg viewBox="0 0 48 48"><path d="M4 30h40" stroke="#2fb7c0" stroke-width="4" stroke-linecap="round"/><path d="M6 24h36l-5 7H11z" fill="#d8452f"/><path d="M40 24l5-6" stroke="#d8452f" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="19" r="3.5" fill="#f4d2ad"/><circle cx="26" cy="19" r="3.5" fill="#f4d2ad"/><path d="M30 14l-8 18" stroke="#8f6a3c" stroke-width="2.5"/></svg>',
  cotmo: '<svg viewBox="0 0 48 48"><rect x="21" y="8" width="6" height="36" rx="3" fill="#c9925b"/><path d="M27 8h12l-4 4 4 4H27z" fill="#d8452f"/><circle cx="24" cy="30" r="5" fill="#f4d2ad"/><path d="M18 26l6-3 6 3" stroke="#4f9d3a" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  bitmat: '<svg viewBox="0 0 48 48"><circle cx="17" cy="22" r="9" fill="#f4d2ad"/><rect x="7" y="18" width="20" height="6" rx="3" fill="#3a2618"/><circle cx="35" cy="28" r="6" fill="#f4d2ad"/><path d="M30 38l4-4 5 4" stroke="#2f6fb8" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M8 42h34" stroke="#e6d2ab" stroke-width="3"/></svg>',
};
ICONS.duoihinh = '<svg viewBox="0 0 48 48"><rect x="5" y="5" width="38" height="24" rx="3" fill="#fff2c2" stroke="#8a5a33" stroke-width="3"/><circle cx="16" cy="18" r="5" fill="#fff" stroke="#3a2618" stroke-width="1.5"/><path d="M27 22l4-8 4 8z" fill="#d0574b"/><rect x="5" y="34" width="8" height="9" rx="2" fill="#fff" stroke="#c9b48f" stroke-width="2"/><rect x="15" y="34" width="8" height="9" rx="2" fill="#dff3d6" stroke="#5aa64a" stroke-width="2"/><rect x="25" y="34" width="8" height="9" rx="2" fill="#fff" stroke="#c9b48f" stroke-width="2"/><rect x="35" y="34" width="8" height="9" rx="2" fill="#fff" stroke="#c9b48f" stroke-width="2"/></svg>';
ICONS.rungchuong = '<svg viewBox="0 0 48 48"><path d="M24 7c-8 0-12 7-12 15v8l-4 5h32l-4-5v-8c0-8-4-15-12-15z" fill="#e8b03a" stroke="#a87a20" stroke-width="2"/><circle cx="24" cy="39" r="4" fill="#a87a20"/><circle cx="24" cy="6" r="2.5" fill="#a87a20"/><path d="M8 16c-2 3-2 7 0 10M40 16c2 3 2 7 0 10" stroke="#d8452f" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>';
ICONS.khieng = '<svg viewBox="0 0 48 48"><path d="M2 38h44" stroke="#2fb7c0" stroke-width="4"/><path d="M4 33h40" stroke="#c9a35c" stroke-width="4" stroke-linecap="round"/><path d="M6 22h36" stroke="#8a5a33" stroke-width="3" stroke-linecap="round"/><path d="M17 20V12h14v8z" fill="#c23a2c"/><path d="M14 12l10-7 10 7z" fill="#e8b03a"/><circle cx="8" cy="18" r="4" fill="#f4d2ad"/><circle cx="40" cy="18" r="4" fill="#f4d2ad"/><path d="M8 22v9M40 22v9" stroke="#2f6fb8" stroke-width="4" stroke-linecap="round"/></svg>';
const PTS = [3, 2, 1];
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---- danh tính trên máy (slot cho phép thử nhiều khung trong 1 trình duyệt) ----
const qs = new URLSearchParams(location.search);
const SLOT = qs.get('slot') || '';
const KEY = (k) => `hl_${k}${SLOT}`;
const me = {
  id: localStorage.getItem(KEY('id')) || (() => { const v = Math.random().toString(36).slice(2, 10); localStorage.setItem(KEY('id'), v); return v; })(),
  name: localStorage.getItem(KEY('name')) || '',
  color: +(localStorage.getItem(KEY('color')) ?? Math.floor(Math.random() * 6)),
};
if (qs.get('name')) me.name = qs.get('name').slice(0, 12);
if (qs.get('color')) me.color = +qs.get('color') % 6;

const stage = new Stage($('#view'));
// nhân vật mới nạp xong (vài trăm KB) thì thay nhân vật đang đứng ở màn chào
// Chỉ có nhân vật chibi (G71). Lỗi mạng thì thử lại 3 lần; nạp xong mới đứng ra màn chào.
async function needNV() { for (let i = 0; ; i++) { try { return await loadNV(); } catch (e) { if (i >= 2) throw e; await new Promise(r => setTimeout(r, 1500)); } } }
needNV().then(() => { if (screen === 'home') homeChar(); }).catch(() => toast('Mạng yếu, chưa tải được nhân vật. Tải lại trang nhé.', 6000));
const panel = $('#panel');
const hud = makeHud();
let link = null, role = null, S = null, view = null, viewKey = '', lastHostMsg = 0, screen = '';
let H = null; // trạng thái riêng của chủ phòng

// ================= HUD =================
function makeHud() {
  const timer = $('#hud-timer'), count = $('#hud-count'), banner = $('#hud-banner'), hint = $('#hud-hint');
  let lastN = null, bTo = 0, auto = false, open = false;
  const help = $('#help');
  const showHint = () => { hint.hidden = !(auto || open); help.classList.toggle('on', !hint.hidden); };
  help.addEventListener('click', () => { open = !(open || auto); auto = false; showHint(); });
  hint.addEventListener('click', () => { open = false; auto = false; showHint(); });
  return {
    timer(ms) { if (ms == null) { timer.hidden = true; return; } timer.hidden = false; timer.textContent = Math.ceil(ms / 1000) + 's'; timer.classList.toggle('low', ms < 5000); },
    count(ms) {
      if (ms == null) { if (lastN != null) { auto = false; showHint(); } count.hidden = true; lastN = null; return; }
      const n = Math.ceil(ms / 1000); count.hidden = false;
      if (n !== lastN) { count.textContent = n > 0 ? n : 'ĐI!'; count.classList.remove('pop'); void count.offsetWidth; count.classList.add('pop'); sound.count(n); lastN = n; }
    },
    banner(t) { banner.textContent = t; banner.hidden = false; clearTimeout(bTo); bTo = setTimeout(() => banner.hidden = true, 2500); },
    // FR-015: hướng dẫn hiện tự động lúc chuẩn bị (trừ khi Chơi lại); nút ? mở lại bất cứ lúc nào
    hint(title, lines, autoShow) {
      hint.innerHTML = `<b>${esc(title)}</b><ol>${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ol><small>Chạm để đóng · nút ? để xem lại</small>`;
      auto = !!autoShow; open = false; showHint(); help.hidden = false;
    },
    reset() { timer.hidden = count.hidden = banner.hidden = hint.hidden = true; lastN = null; auto = open = false; $('#help').hidden = true; },
  };
}
function toast(t, ms = 2600) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => el.hidden = true, ms); }
function setConn(ok) { $('#conn').hidden = ok; }
$('#mute').addEventListener('click', () => { const m = sound.toggle(); $('#mute').classList.toggle('off', m); });
$('#mute').classList.toggle('off', sound.muted);
const quitBtn = $('#quit');
quitBtn.addEventListener('click', () => { if (confirm(role === 'host' ? 'Rời phòng? Phòng sẽ đóng với mọi người.' : 'Rời phòng?')) leave(); });

// ================= SẢNH =================
function showHome(msg) {
  screen = 'home'; hud.reset(); stage.clear(); view = null; viewKey = '';
  document.body.dataset.screen = 'home';
  const code = cleanCode(qs.get('p') || '');
  panel.innerHTML = `
    <div class="home">
      <h1>Hội Làng <span>3D</span></h1>
      <p class="sub">${NOEL ? 'Giáng sinh trên đảo tí hon · 2–6 người' : 'Lên đảo tí hon chơi trò dân gian · 2–6 người'}</p>
      <label class="fld"><input id="h-name" maxlength="12" placeholder="Tên của bạn" aria-label="Tên của bạn" value="${esc(me.name)}" autocomplete="off"></label>
      <div class="swatches">${COLORS.map(c => `<button class="sw ${c.id === me.color ? 'on' : ''}" data-c="${c.id}" style="--c:${c.hex}" aria-label="${c.ten}"></button>`).join('')}</div>
      ${code ? `
        <div class="invite">Bạn được mời vào phòng <b>${code}</b></div>
        <button class="btn primary" id="h-join-link">Vào phòng ${code}</button>
        <button class="btn ghost" id="h-create">Tạo phòng mới</button>` : `
        <button class="btn primary" id="h-create">Tạo phòng</button>
        <div class="row"><input id="h-code" maxlength="4" placeholder="Mã phòng bạn" autocomplete="off" autocapitalize="characters"><button class="btn" id="h-join">Vào</button></div>`}
    </div>`;
  if (msg) toast(msg, 3500);
  const nameEl = $('#h-name');
  nameEl.addEventListener('input', () => { me.name = nameEl.value.trim().slice(0, 12); localStorage.setItem(KEY('name'), me.name); });
  panel.querySelectorAll('.sw').forEach(b => b.addEventListener('click', () => {
    me.color = +b.dataset.c; localStorage.setItem(KEY('color'), me.color);
    panel.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', x === b)); homeChar();
  }));
  const need = () => { if (!me.name) { nameEl.focus(); nameEl.classList.add('shake'); setTimeout(() => nameEl.classList.remove('shake'), 500); toast('Gõ tên trước đã'); return false; } sound.unlock(); return true; };
  $('#h-create').addEventListener('click', () => need() && createRoom());
  if (code) $('#h-join-link').addEventListener('click', () => need() && doJoin(code));
  else {
    const ce = $('#h-code'); ce.addEventListener('input', () => ce.value = cleanCode(ce.value));
    $('#h-join').addEventListener('click', () => { const c = cleanCode(ce.value); if (c.length !== 4) { toast('Mã phòng có 4 ký tự'); return; } need() && doJoin(c); });
  }
  homeChar();
}
let homeCh = null;
function homeChar() {
  stage.clear();
  if (qs.get('mau')) return import('./mau-nv.js?v=61cdf7f9').then(({ makeMau }) => { // ảnh mẫu cho anh Long chọn
    const mm = makeMau(qs.get('mau'), COLORS[me.color].hex); stage.layer.add(mm.root);
    if (NOEL) xmasCorner(stage, 1.05, -0.55, 0.42);
    stage.onResize = () => stage.fit(new Vector3(0, 0.75, 0), 1.1, 1.0, 0.18); stage.onResize();
    let t = 0; stage.frameFns.add(dt => { t += dt; mm.root.rotation.y = Math.sin(t * 0.8) * 0.4; mm.update(dt); });
  });
  buildSanVao(stage, { noel: NOEL }); // sân đình nhỏ: sang hơn (anh Long 12/12)
  if (NOEL) xmasCorner(stage, -1.75, -2.2, 0.42);
  stage.onResize = () => stage.fit(new Vector3(0, 1.0, -0.6), 1.25, 1.35, 0.2);
  stage.onResize();
  if (!nvReady()) { const b = makeBong(); b.root.position.set(0, 0.16, 0); stage.layer.add(b.root); stage.frameFns.add(b.tick); homeCh = null; return; } // chưa nạp xong: bóng mờ
  const ch = homeCh = makeToHe(me.color, null); stage.layer.add(ch.root); ch.root.position.set(0, 0.16, 0); // đứng trên đài sen
  ch.armR.rotation.z = 2.4; ch.face('cuoi');
  let t = 0; stage.frameFns.add(dt => { t += dt; ch.root.rotation.y = Math.sin(t * 0.8) * 0.5; ch.armR.rotation.z = 2.4 + Math.sin(t * 6) * 0.3; ch.body.position.y = Math.abs(Math.sin(t * 2)) * 0.05; });
  ch.noAir = true;
}
// Huỷ thật (G23): mỗi lần kết nối có số vé; bấm Huỷ đổi vé, kết nối về muộn thì đóng luôn
let tok = 0;
function busy(text) { const t = ++tok; panel.innerHTML = `<div class="busy"><div class="spin"></div><p>${esc(text)}</p><button class="btn ghost" id="b-cancel">Huỷ</button></div>`; $('#b-cancel').addEventListener('click', () => { tok++; leave(); }); return t; }

// ================= CHỦ PHÒNG =================
// V3-06/V3-16 (13/12): nhớ phòng đang chơi trong tab này → tải lại trang tự vào lại (chủ mở lại đúng mã, giữ điểm)
const SSK = 'hl-phong' + (SLOT ? '-' + SLOT : '');
const ssSave = (o) => { try { sessionStorage.setItem(SSK, JSON.stringify({ ...o, name: me.name, color: me.color, t: Date.now() })); } catch {} };
const ssGet = () => { try { const o = JSON.parse(sessionStorage.getItem(SSK) || 'null'); return o && Date.now() - o.t < 180000 ? o : null; } catch { return null; } };
async function createRoom(restore) {
  const t = busy('Đang mở phòng…');
  try { await needNV(); } catch { if (t === tok) showHome('Mạng yếu, chưa tải được nhân vật. Thử lại nhé.'); return; }
  if (t !== tok) return;
  const code = restore ? restore.code : newCode();
  let l;
  try {
    l = await hostRoom(code, hostHandle, setConn);
  } catch { if (t === tok) showHome('Không kết nối được mạng. Thử lại nhé.'); return; }
  if (t !== tok) { try { l.close(); } catch {} return; }
  link = l;
  role = 'host';
  H = { seen: {}, gone: {}, qseen: {}, g: null, mod: null, resT: 0, iv: null, lastB: 0,
    S: { code, hostId: me.id, players: [{ id: me.id, name: me.name, color: me.color, score: 0 }], sel: 'keoco', opt: {}, phase: 'lobby', g: null, res: null } };
  if (restore && restore.players) { H.S.players = restore.players.map(p => ({ ...p })); if (!H.S.players.some(p => p.id === me.id)) H.S.players.unshift({ id: me.id, name: me.name, color: me.color, score: 0 }); const now = Date.now(); H.S.players.forEach(p => H.seen[p.id] = now); if (restore.sel) H.S.sel = restore.sel; toast('Đã mở lại phòng ' + code + ', điểm vẫn giữ'); }
  H.iv = setInterval(hostTick, 100);
  history.replaceState(null, '', location.pathname + '?p=' + code + (SLOT ? '&slot=' + SLOT : ''));
  broadcast();
}
function uniqName(name, id) {
  let n = name || 'Bạn', k = 2; const taken = new Set(H.S.players.filter(p => p.id !== id).map(p => p.name));
  while (taken.has(n)) n = `${[...name].slice(0, 9).join('').trim()} ${k++}`; return n;
}
function hostHandle(m) {
  if (!H || !m || !m.id) return;
  const now = Date.now();
  const P = H.S.players;
  if (m.t === 'hi') {
    H.seen[m.id] = now;
    let p = P.find(x => x.id === m.id);
    if (!p) {
      if (P.length >= 6) { link.send({ t: 'full', to: m.id }); return; }
      // tải lại trang / quay lại sau khi rớt: trả lại điểm và chỗ cũ (lỗi T01)
      const old = H.gone[m.id];
      p = { id: m.id, name: uniqName(String(m.name || '').slice(0, 12), m.id), color: (m.color | 0) % 6, score: old ? old.score : 0 };
      if (old) { P.splice(Math.min(old.idx, P.length), 0, p); delete H.gone[m.id]; } else P.push(p);
      broadcast(); sound.join();
    }
    if (m.j) link.send({ t: 'welcome', to: m.id, name: p.name });
  } else if (m.t === 'seen') {
    // câu đố đã gặp trên máy khách: chủ phòng gom lại để ra câu chưa ai gặp
    if (m.m && typeof m.m === 'object') { const o = {}; let k = 0; for (const [id, t] of Object.entries(m.m)) { if (k++ > 3000) break; if (typeof t === 'number') o[String(id).slice(0, 24)] = t; } H.qseen[m.id] = o; }
  } else if (m.t === 'bye') {
    removePlayer(m.id);
  } else if (m.t === 'in') {
    H.seen[m.id] = now;
    if (H.g && H.S.phase === 'play') H.mod.input(H.g, m.id, m.d || {});
  }
}
function removePlayer(id) {
  if (id === me.id) return;
  const i = H.S.players.findIndex(p => p.id === id);
  if (i >= 0) { const p = H.S.players[i]; H.gone[id] = { score: p.score, idx: i }; H.S.players.splice(i, 1); delete H.seen[id]; toast(`${p.name} đã rời phòng`); broadcast(); }
}
function hostTick() {
  const now = Date.now();
  for (const p of [...H.S.players]) if (p.id !== me.id && now - (H.seen[p.id] || now) > 8000) removePlayer(p.id);
  if (H.S.phase === 'play' && H.g) {
    const alive = (id) => H.S.players.some(p => p.id === id);
    const res = H.mod.tick(H.g, 100, alive);
    H.S.g = H.mod.snap(H.g);
    if (res) finishGame(res);
    broadcast(); return;
  }
  if (H.S.phase === 'result') { H.resT -= 100; if (H.resT <= 0) hostBackToLobby(); }
  if (now - H.lastB > 1000) broadcast();
}
function finishGame(res) {
  const P = H.S.players;
  const rows = [];
  res.places.forEach((ids, i) => ids.forEach(id => {
    const p = P.find(x => x.id === id); if (!p) return;
    // kéo co theo đội: đội thắng mỗi người +3, đội thua 0; hoà mỗi người +1
    // điểm thưởng riêng của trò (vd. dê trêu người bịt mắt) cộng thêm
    // V3-05 (13/12): đứng im cả ván (0 bước / 0 m) thì 0 điểm, kể cả khi đồng hạng với người khác
    const idle = res.zero && res.zero.includes(id);
    const pts = idle ? 0 : (res.draw ? 1 : res.team ? (i === 0 ? 3 : 0) : (PTS[i] || 0)) + ((res.bonus && res.bonus[id]) || 0); p.score += pts;
    rows.push({ id, name: p.name, color: p.color, place: i + 1, pts, extra: res.extra ? res.extra[id] : null });
  }));
  // câu vừa ra coi như mọi người trong phòng đã gặp (Chơi lại không lặp câu)
  if (res.asked) { const t = Math.floor(Date.now() / 60000); for (const p of P) { const m = H.qseen[p.id] || (H.qseen[p.id] = {}); for (const id of res.asked) m[id] = t; } }
  H.S.res = { game: H.mod.id, note: res.note, rows, team: !!res.team, draw: !!res.draw };
  H.S.phase = 'result'; H.S.g = null; H.g = null; H.resT = 20000;
}
function hostStart(replay) {
  replay = replay === true;
  const mod = GAMES[H.S.sel];
  // chưa đủ người thì KHÔNG đổi trò đang chạy (tránh máy chủ chạy luật trò mới trên ván cũ)
  if (H.S.players.length < (mod.minP || 2)) { toast(`Cần ít nhất ${mod.minP || 2} người`); return; }
  H.mod = mod;
  const seen = [getSeen(), ...H.S.players.filter(p => p.id !== me.id).map(p => H.qseen[p.id] || {})];
  H.g = H.mod.init(H.S.players, gameOpt(H.S, H.mod), H.S, { seen });
  // FR-016: chuẩn bị + đọc hướng dẫn 12 giây (mất ~2 giây nạp màn → người chơi thấy đủ 10 giây, Long 12/12); Chơi lại chỉ đếm 3 giây
  H.g.t = replay ? 3000 : 12000; H.S.replay = replay;
  H.S.g = H.mod.snap(H.g); H.S.phase = 'play'; H.S.res = null;
  broadcast();
}
// lựa chọn riêng của trò (vd. quãng đường bao bố): lấy giá trị chủ phòng chọn, thiếu thì mặc định
function gameOpt(S, mod) {
  const o = {}; const cur = (S.opt || {})[mod.id] || {};
  for (const [k, d] of Object.entries(mod.opts || {})) o[k] = d.vals.some(v => v[0] === cur[k]) ? cur[k] : d.def;
  return o;
}
function hostBackToLobby() { H.S.phase = 'lobby'; H.S.res = null; H.S.g = null; H.g = null; broadcast(); }
function broadcast() {
  if (!H) return; H.lastB = Date.now();
  if (!H.ssT || H.lastB - H.ssT > 1000) { H.ssT = H.lastB; ssSave({ code: H.S.code, role: 'host', players: H.S.players, sel: H.S.sel }); }
  const st = { t: 'st', S: H.S };
  link.send(st);
  applyState(JSON.parse(JSON.stringify(H.S)));
}

// ================= NGƯỜI VÀO =================
async function doJoin(code) {
  const t = busy(`Đang tìm phòng ${code}…`);
  try { await needNV(); } catch { if (t === tok) showHome('Mạng yếu, chưa tải được nhân vật. Thử lại nhé.'); return; }
  if (t !== tok) return;
  try {
    const { link: l, first } = await joinRoom(code, { id: me.id, name: me.name, color: me.color, j: 1 }, guestHandle, setConn);
    if (t !== tok) { try { l.send({ t: 'bye', id: me.id }); l.close(); } catch {} return; }
    link = l; role = 'guest'; lastHostMsg = Date.now(); ssSave({ code, role: 'guest' });
    history.replaceState(null, '', location.pathname + '?p=' + code + (SLOT ? '&slot=' + SLOT : ''));
    clearInterval(guestIv);
    guestIv = setInterval(() => {
      if (!link) { clearInterval(guestIv); return; } // V2: đã rời phòng mà nhịp cũ còn chạy
      link.send({ t: 'hi', id: me.id, name: me.name, color: me.color });
      ssSave({ code, role: 'guest' }); // G87: làm tươi giờ lưu mỗi giây, ván dài hơn 3 phút tải lại vẫn tự vào lại
      // chủ phòng chuyển sang Zalo gửi link thì máy chủ tạm dừng: chờ tới 45 giây, có báo, rồi mới đóng phòng
      // V3-06: mất tin chủ phòng >2,5 giây là báo ngay, đếm lùi; chủ tải lại trang thì tự mở lại phòng trong vài giây
      const quiet = Date.now() - lastHostMsg;
      if (quiet > 30000) leave('Chủ phòng đã rời, phòng đóng.');
      else if (quiet > 2500) { const c = $('#conn'); c.textContent = `Đang chờ chủ phòng quay lại… ${Math.ceil((30000 - quiet) / 1000)}s`; c.hidden = false; c.dataset.wait = '1'; }
      else if ($('#conn').dataset.wait) { const c = $('#conn'); delete c.dataset.wait; c.textContent = 'Mất mạng, đang nối lại…'; c.hidden = true; }
    }, 1000);
    sound.join();
  } catch (e) {
    if (t !== tok) return;
    showHome(e.message === 'full' ? 'Phòng đã đủ 6 người.' : `Không thấy phòng ${code}. Kiểm tra lại mã.`);
  }
}
let guestIv = null;
function guestHandle(m) {
  if (role !== 'guest') return; // đã rời phòng: bỏ qua tin còn đến muộn (lỗi T02)
  lastHostMsg = Date.now();
  if (m.t === 'st') applyState(m.S);
  else if (m.t === 'close') leave('Chủ phòng đã đóng phòng.');
  else if (m.t === 'away') lastHostMsg = Date.now() - 2600; // chủ đang tải lại trang: báo ngay, không im 30 giây
}
function sendInput(d) {
  if (role === 'host') hostHandle({ t: 'in', id: me.id, d });
  else if (link) link.send({ t: 'in', id: me.id, d });
}
function leave(msg) {
  if (link) { try { link.send(role === 'host' ? { t: 'close', id: me.id } : { t: 'bye', id: me.id }); } catch {} setTimeout(((l) => () => l.close())(link), 300); }
  if (H && H.iv) clearInterval(H.iv);
  clearInterval(guestIv); guestIv = null;
  link = null; role = null; H = null; S = null;
  if (view) { view.dispose(); view = null; }
  try { sessionStorage.removeItem(SSK); } catch {}
  history.replaceState(null, '', location.pathname + (SLOT ? '?slot=' + SLOT : ''));
  qs.delete('p'); quitBtn.hidden = true;
  releaseWake();
  showHome(msg);
}
// tải lại trang / chuyển app: khách KHÔNG báo rời (vào lại vẫn giữ điểm); chủ phòng thì đóng phòng
// chủ tải lại trang: báo 'away' (không đóng phòng) → khách hiện 'Đang chờ chủ phòng' và chờ chủ tự mở lại
window.addEventListener('pagehide', () => { if (link && role === 'host') link.send({ t: 'away', id: me.id }); });

// ================= HIỂN THỊ THEO TRẠNG THÁI PHÒNG =================
const player = (id) => S && S.players.find(p => p.id === id);
function applyState(ns) {
  if (!role) return;
  const prev = S; S = ns;
  quitBtn.hidden = S.phase === 'lobby';
  if (role === 'guest' && !S.players.some(p => p.id === me.id)) { /* bị xoá tạm: lượt chào sau sẽ vào lại */ }
  if (role === 'guest' && S.phase === 'lobby' && (!prev || prev.phase !== 'lobby') && link) link.send({ t: 'seen', id: me.id, m: getSeen() });
  if (S.phase === 'lobby') { if (view) { view.dispose(); view = null; viewKey = ''; } releaseWake(); renderRoom(prev); }
  else if (S.phase === 'play' && S.g) {
    const k = S.g.type + S.g.k;
    if (k !== viewKey) {
      if (view) view.dispose(); stage.clear(); hud.reset();
      screen = 'play'; document.body.dataset.screen = 'play';
      viewKey = k; const mod = GAMES[S.g.type];
      // chỉ tự bật hướng dẫn khi vào lúc đang chuẩn bị; vào giữa trận thì không che sân (V2-07), vẫn có nút ?
      hud.hint(mod.name, mod.guide || [mod.hint], !S.replay && S.g.st === 'cd');
      view = mod.view({ stage, hud, panel, me, send: sendInput, player, sound, vibrate, colorHex: (c) => COLORS[c % 6].hex }, S.g);
      // máy lượn sà vào sân: đợi bảng hướng dẫn đóng rồi mới lượn (G40), không thì người chơi không thấy
      if (S.g.st === 'cd') { const w = () => { if ($('#hud-hint').hidden) { stage.intro(1.6); stage.frameFns.delete(w); } }; stage.frameFns.add(w); }
      requestWake();
    }
    view.update(S.g);
  } else if (S.phase === 'result' && S.res) {
    if (view) { view.dispose(); view = null; viewKey = ''; }
    if (screen !== 'result' || !prev || prev.phase !== 'result') renderResult();
  }
}
function vibrate(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch {} }
let wake = null;
async function requestWake() { try { if ('wakeLock' in navigator && !wake) wake = await navigator.wakeLock.request('screen'); } catch {} }
function releaseWake() { try { wake && wake.release(); } catch {} wake = null; }

let roomSig = '', room3dSig = '';
function renderRoom(prev) {
  const isHost = S.hostId === me.id;
  const sig = JSON.stringify([S.players, S.sel, S.opt, isHost, S.code]);
  if (screen !== 'room') { roomSig = ''; room3dSig = ''; hud.reset(); }
  screen = 'room'; document.body.dataset.screen = 'room';
  const sig3 = S.players.map(p => p.id + p.color + p.name + ':' + p.score).join('|');
  if (sig3 !== room3dSig) { room3dSig = sig3; roomScene(); }
  if (sig === roomSig) return; roomSig = sig;
  const n = S.players.length;
  const mod = GAMES[S.sel] || GAME_LIST[0];
  const need = mod.minP || 2;
  const opt = gameOpt(S, mod);
  const optHtml = Object.entries(mod.opts || {}).map(([k, d]) => `<div class="opts"><span>${d.label}</span>${d.vals.map(([v, t]) =>
    `<button class="opt ${opt[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}" ${isHost ? '' : 'disabled'}>${t}</button>`).join('')}</div>`).join('');
  panel.innerHTML = `
    <div class="room">
      <div class="room-head">
        <div class="code"><small>Phòng</small>${S.code}<small class="cnt">${n}/6</small></div>
        <button class="btn invite-btn" id="r-share">Mời bạn</button>
        <button class="leave-x" id="r-leave" aria-label="Rời phòng">Rời</button>
      </div>
      <ul class="plist">${S.players.map(p => `<li${p.id === S.hostId ? ' class="host" title="Chủ phòng"' : ''}><i style="background:${COLORS[p.color % 6].hex}"></i><span>${esc(p.name)}</span>${p.score ? `<strong>${p.score}đ</strong>` : ''}</li>`).join('')}<li class="empty">${n}/6</li></ul>
      <div class="glist">${GAME_LIST.map(g => `<button class="gcard ${g.id === S.sel ? 'on' : ''}" data-g="${g.id}" ${isHost ? '' : 'disabled'}>${ICONS[g.id]}<span><b>${g.name}</b><small>Từ ${g.minP || 2} người</small></span></button>`).join('')}</div>
      ${optHtml}
      ${isHost ? `<button class="btn primary" id="r-start" ${n < need ? 'disabled' : ''}>${n < need ? `Cần ít nhất ${need} người` : 'Bắt đầu: ' + mod.name}</button>`
        : `<div class="waiting">Chờ chủ phòng bắt đầu <b>${mod.name}</b>…</div>`}
    </div>`;
  $('#r-share').addEventListener('click', share);
  $('#r-leave').addEventListener('click', () => leave());
  if (isHost) {
    panel.querySelectorAll('.gcard').forEach(b => b.addEventListener('click', () => { H.S.sel = b.dataset.g; broadcast(); }));
    panel.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
      const o = H.S.opt[H.S.sel] = H.S.opt[H.S.sel] || {}; o[b.dataset.k] = +b.dataset.v; broadcast();
    }));
    $('#r-start').addEventListener('click', hostStart);
  }
}
async function share() {
  const url = location.origin + location.pathname + '?p=' + S.code;
  const text = `Lên đảo chơi kéo co, nhảy bao bố, bịt mắt bắt dê với mình! Mã phòng ${S.code}`;
  try { if (navigator.share) { await navigator.share({ title: 'Hội Làng 3D', text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('Đã chép link mời, dán vào Zalo/Messenger nhé'); }
  catch { prompt('Chép link này gửi bạn bè:', url); }
}
function roomScene() {
  stage.clear();
  const n = S.players.length;
  // V3-10 (13/12): tổng điểm cộng dồn ngay trên đầu, người đang dẫn có vương miện
  const top = Math.max(0, ...S.players.map(p => p.score)), lead = S.players.filter(p => p.score === top).length === 1 ? top : -1;
  const chars = S.players.map((p, i) => {
    const ch = makeToHe(p.color, (p.score === lead ? '👑 ' : '') + p.name + (p.id === me.id ? ' (bạn)' : '') + (p.score ? ' · ' + p.score + 'đ' : ''));
    const x = (i - (n - 1) / 2) * 0.95;
    ch.root.position.set(x, 0, -Math.abs(x) * 0.25);
    ch.tag.position.y = 1.55 + (n > 3 ? (i % 2) * 0.3 : 0); ch.face('cuoi');
    stage.layer.add(ch.root); return ch;
  });
  if (NOEL) xmasCorner(stage, (n - 1) / 2 * 0.95 + 1.0, -0.7, 0.42);
  stage.onResize = () => stage.fit(new Vector3(NOEL ? 0.3 : 0, 0.85, 0), Math.max(1.2, (n - 1) / 2 * 0.95 + 0.7) + (NOEL ? 0.35 : 0), 1.15, 0.2);
  stage.onResize();
  let t = 0;
  stage.frameFns.add(dt => { t += dt; chars.forEach((ch, i) => { ch.armR.rotation.z = 2.3 + Math.sin(t * 5 + i) * 0.35; ch.body.rotation.y = Math.sin(t * 0.7 + i) * 0.25; }); });
}

function renderResult() {
  screen = 'result'; document.body.dataset.screen = 'result'; hud.reset();
  const r = S.res; const isHost = S.hostId === me.id; const mod = GAMES[r.game];
  stage.clear();
  // bục vinh danh
  const top = r.rows.filter(x => x.place <= 3), rest = r.rows.filter(x => x.place > 3);
  const g = new Group(); stage.layer.add(g);
  const H3 = { 1: 0.9, 2: 0.6, 3: 0.35 };
  const groups = {};
  top.forEach(row => (groups[row.place] = groups[row.place] || []).push(row));
  // V3-07 (13/12): bục xếp sát nhau theo bề rộng thật (5 người đồng hạng 2 không còn che bục nhất)
  const PW = (p) => groups[p] ? Math.max(1.4, groups[p].length * 0.72) : 0;
  const SX = { 1: 0, 2: -(PW(1) / 2 + PW(2) / 2 + 0.08), 3: PW(1) / 2 + PW(3) / 2 + 0.08 };
  const slots = [[2, SX[2]], [1, SX[1]], [3, SX[3]]];
  for (const [place, x] of slots) {
    const list = groups[place]; if (!list) continue;
    const w = PW(place);
    const b = new Mesh(new BoxGeometry(w, H3[place], 1), mat(place === 1 ? '#f2c14e' : place === 2 ? '#d7dde3' : '#d9a074', 0.5));
    b.position.set(x, H3[place] / 2, 0); g.add(b);
    list.forEach((row, i) => {
      const ch = makeToHe(row.color, row.name + (row.id === me.id ? ' (bạn)' : ''));
      ch.root.position.set(b.position.x + (i - (list.length - 1) / 2) * 0.68, H3[place], 0.05);
      ch.tag.position.y = 1.72 + (i % 2) * 0.3;
      if (place === 1) { ch.armL.rotation.z = -2.6; ch.armR.rotation.z = 2.6; }
      // mặt theo hạng: nhất cười toe, giữa cười, bét (khi có từ 2 hạng) mếu; hoà thì cùng cười
      const last = Math.max(...r.rows.map(x => x.place));
      ch.face(r.draw ? 'cuoi' : place === 1 ? 'vui' : place === last ? 'buon' : 'cuoi');
      if (!r.draw && place === last && last > 1) { ch.head.rotation.x = 0.25; ch.armL.rotation.z = -0.1; ch.armR.rotation.z = 0.1; }
      g.add(ch.root);
    });
  }
  let span = 0.8;
  g.children.forEach(c => { if (c.geometry) span = Math.max(span, Math.abs(c.position.x) + c.geometry.parameters.width / 2); });
  // V3-07d: hạng 4–6 không còn biến mất: đứng dưới đất, hàng trước bục, có '(bạn)'
  rest.forEach((row, i) => {
    const ch = makeToHe(row.color, row.name + (row.id === me.id ? ' (bạn)' : ''));
    const edge = (groups[3] ? SX[3] + PW(3) / 2 : groups[1] ? PW(1) / 2 : 0) + 0.5;
    ch.root.position.set(edge + i * 0.72, 0, 0.25); ch.face('buon'); ch.head.rotation.x = 0.2; g.add(ch.root);
  });
  // cả bục + hàng 4–6 đứng cạnh bục: lấy tâm theo bề rộng thật để không ai bị cắt mép
  let xl = 0, xr = 0; g.children.forEach(c => { const hw = c.geometry ? c.geometry.parameters.width / 2 : 0.4; xl = Math.min(xl, c.position.x - hw); xr = Math.max(xr, c.position.x + hw); });
  stage.onResize = () => stage.fit(new Vector3((xl + xr) / 2, 1.15, 0), (xr - xl) / 2 + 0.3, 1.35, 0.26);
  stage.onResize();
  if (!r.draw) stage.focus(new Vector3(0, H3[1] + 0.75, 0), 1.4, rest.length ? 0.15 : 0.25); else stage.intro(1.2); // V3-07a: cận vừa phải, hạng 2 không ra khỏi khung
  let t = 0, boom = 0.3; stage.frameFns.add(dt => {
    t += dt; g.children.forEach((c, i) => { if (c.type === 'Group') c.children[0].position.y = Math.abs(Math.sin(t * 4 + i)) * 0.08; });
    // pháo giấy bắn lên trên bục nhất: phát đầu ngay, sau đó 3 giây một lần
    boom -= dt; if (boom <= 0 && !r.draw) { boom = 3; confetti(stage, new Vector3(0, H3[1] + 1.1, 0.4), 80, 1.1); }
  });
  sound.win();
  const myRow = r.rows.find(x => x.id === me.id);
  panel.innerHTML = `
    <div class="result">
      <h2>${esc(mod.name)} · ${esc(r.note)}</h2>
      ${myRow ? `<p class="me-line">${myRow.pts > 0 ? `Bạn được <b>+${myRow.pts} điểm</b>` : 'Ván sau gỡ lại nhé!'}</p>` : ''}
      <ol class="rank">${r.rows.map(x => `<li class="${x.id === me.id ? 'mine' : ''}"><span class="pl">${r.draw ? '=' : x.place}</span><i style="background:${COLORS[x.color % 6].hex}"></i><span class="nm">${esc(x.name)}</span>${x.extra != null ? `<small>${esc(x.extra)}</small>` : ''}<b>+${x.pts}</b><em class="tot">${(player(x.id) || {}).score ?? ''}đ</em></li>`).join('')}</ol>
      ${isHost ? '<div class="row2"><button class="btn primary" id="rs-again">Chơi lại</button><button class="btn ghost" id="rs-back">Về phòng chờ</button></div>' : '<div class="waiting">Chờ chủ phòng chơi lại hoặc về phòng chờ…</div>'}
    </div>`;
  if (isHost) { $('#rs-back').addEventListener('click', hostBackToLobby); $('#rs-again').addEventListener('click', () => { H.S.sel = r.game; hostStart(true); }); }
}

// Kiểm tra nhanh trong khung thử (tester/nhieu-nguoi.html)
window.__hl = { me, get S() { return S; }, get role() { return role; }, get fps() { return stage.fps; }, get stage() { return localStorage.__kkdbg ? stage : null; }, createRoom, doJoin, hostStart, sendInput, leave, get H() { return H; } };
showHome();
{ const sv = ssGet(), pc = cleanCode(qs.get('p') || ''); if (sv && pc && sv.code === pc && (me.name || sv.name)) { if (!me.name) { me.name = sv.name; me.color = sv.color ?? me.color; } sv.role === 'host' ? createRoom(sv) : doJoin(pc); } }
