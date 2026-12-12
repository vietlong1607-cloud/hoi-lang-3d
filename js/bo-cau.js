// KHO CÂU ĐỐ (anh Long 12/12): bộ câu nằm ở file JSON riêng trong data/bo-cau/, thêm bộ mới chỉ cần
// thêm file + 1 dòng vào data/bo-cau/index.json, không sửa mã.
// Chống lặp: mỗi máy nhớ câu đã gặp (localStorage); khi vào ván, chủ phòng gom câu đã gặp của mọi người,
// chọn câu CHƯA AI gặp trước, hết thì lấy câu gặp lâu nhất.
export const BANK = {};   // { rungchuong: [...], duoihinh: [...] }
export const META = {};   // { rungchuong: { moi: 'Bộ câu mới: …' } }
let loading = null;

export function loadBank() {
  if (loading) return loading;
  loading = (async () => {
    try {
      const ix = await fetch('data/bo-cau/index.json', { cache: 'no-cache' }).then(r => r.json());
      for (const [game, def] of Object.entries(ix)) {
        META[game] = { moi: def.moi || '' };
        const all = [];
        const packs = await Promise.all((def.packs || []).map(p => fetch('data/bo-cau/' + p, { cache: 'no-cache' }).then(r => r.json()).catch(() => [])));
        const ids = new Set();
        for (const arr of packs) for (const q of arr) if (q && q.id && !ids.has(q.id)) { ids.add(q.id); all.push(q); }
        BANK[game] = all;
      }
    } catch (e) { console.warn('Không tải được bộ câu', e); }
  })();
  return loading;
}

// ---- câu đã gặp trên máy này: { mã câu: phút gặp gần nhất } ----
const KEY = 'hl-qseen', CAP = 2500;
const nowMin = () => Math.floor(Date.now() / 60000);
export function getSeen() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } }
export function markSeen(ids) {
  const m = getSeen(), t = nowMin(); let ch = false;
  for (const id of [].concat(ids)) if (id && m[id] !== t) { m[id] = t; ch = true; }
  if (!ch) return false;
  const ks = Object.keys(m);
  if (ks.length > CAP) ks.sort((a, b) => m[a] - m[b]).slice(0, ks.length - CAP).forEach(k => delete m[k]);
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch {}
  return true;
}
// lần gặp gần nhất của câu trong cả phòng (0 = chưa ai gặp)
export function lastSeen(id, maps) { let t = 0; for (const m of maps) if (m && m[id] > t) t = m[id]; return t; }
// xếp theo độ "mới": chưa ai gặp (xáo ngẫu nhiên) trước, rồi câu gặp lâu nhất
export function byFresh(items, keyOf, maps) {
  return items.map(x => ({ x, t: lastSeen(keyOf(x), maps), r: Math.random() })).sort((a, b) => a.t - b.t || a.r - b.r).map(o => o.x);
}
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
