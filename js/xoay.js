// XOAY NGANG (anh Long 12/12 "Có quay ngang đc điện thoại k nhỉ"):
// - Android: vào trận thì xin toàn màn hình + khoá ngang (cần 1 lần chạm: lấy luôn lần chạm gần nhất hoặc lần chạm kế tiếp).
// - iPhone (không khoá được): hiện nhắc "xoay ngang để chơi sướng hơn" khi đang dọc trong trận.
// - Rời trận về sảnh thì nhả khoá, thoát toàn màn hình.
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isTouch = matchMedia('(pointer: coarse)').matches;
const portrait = () => matchMedia('(orientation: portrait)').matches;
let want = false, locked = false, tip = null, tipT = 0;

async function lockLand() {
  if (locked || !want || isIOS || !isTouch) return;
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
    locked = true;
  } catch { /* trình duyệt không cho: vẫn chơi dọc bình thường */ }
}
function unlock() {
  want = false; if (!locked) return; locked = false;
  try { screen.orientation.unlock && screen.orientation.unlock(); } catch {}
  try { document.fullscreenElement && document.exitFullscreen(); } catch {}
}
function showTip() {
  if (!isIOS || !isTouch || !portrait() || document.body.dataset.screen !== 'play' || Date.now() - tipT < 60000) return;
  tipT = Date.now();
  if (!tip) {
    tip = document.createElement('div'); tip.className = 'xoay-tip';
    tip.innerHTML = '<i></i><span>Xoay ngang để chơi sướng hơn</span>';
    tip.addEventListener('click', () => tip.classList.remove('on'));
    document.body.appendChild(tip);
  }
  tip.classList.add('on'); setTimeout(() => tip && tip.classList.remove('on'), 4500);
}
function onScreen() {
  const s = document.body.dataset.screen;
  if (s === 'play' || s === 'room') { want = true; if (s === 'play') { lockLand(); showTip(); } }
  else if (s === 'home') unlock();
}
new MutationObserver(onScreen).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
// lần chạm kế tiếp (ở phòng chờ hoặc trong trận) là đủ quyền để khoá ngang
addEventListener('pointerup', () => { if (want && document.body.dataset.screen === 'play') lockLand(); }, { passive: true });
addEventListener('orientationchange', () => setTimeout(() => { dispatchEvent(new Event('resize')); showTip(); }, 250));
