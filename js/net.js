// Nối người chơi qua broker MQTT công khai miễn phí (không máy chủ riêng).
// Chủ phòng nghe kênh /h, nói với cả phòng qua kênh /a.
export const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const NS = 'hlang3d/v1/';
const rid = () => Math.random().toString(36).slice(2, 10);

function connect(url, ms = 7000) {
  return new Promise((res, rej) => {
    const c = window.mqtt.connect(url, { clientId: 'hl_' + rid(), clean: true, connectTimeout: ms, reconnectPeriod: 2000, keepalive: 30 });
    const to = setTimeout(() => { c.end(true); rej(new Error('timeout')); }, ms);
    c.once('connect', () => { clearTimeout(to); res(c); });
    c.on('error', () => {});
  });
}

function wrap(c, code, listenSuffix, sendSuffix, onMsg, onStatus) {
  const base = NS + code + '/';
  c.subscribe(base + listenSuffix, { qos: 0 });
  c.on('message', (topic, buf) => {
    if (topic !== base + listenSuffix) return;
    let m; try { m = JSON.parse(buf.toString()); } catch { return; }
    onMsg(m);
  });
  c.on('offline', () => onStatus && onStatus(false));
  c.on('connect', () => onStatus && onStatus(true));
  return {
    broker: c.options.href || '',
    send(m) { if (c.connected) c.publish(base + sendSuffix, JSON.stringify(m), { qos: 0 }); },
    close() { try { c.end(true); } catch {} },
  };
}

// Chủ phòng: thử broker chính rồi dự phòng
export async function hostRoom(code, onMsg, onStatus) {
  let lastErr;
  for (const url of BROKERS) {
    try { const c = await connect(url); return wrap(c, code, 'h', 'a', onMsg, onStatus); }
    catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('Không kết nối được');
}

// Người vào: dò cả 2 broker cùng lúc, broker nào có chủ phòng trả lời thì dùng broker đó
export function joinRoom(code, hello, onMsg, onStatus, ms = 5500) {
  return new Promise((resolve, reject) => {
    const tries = []; let done = false;
    const finish = (err, link, first) => {
      if (done) return; done = true; clearTimeout(timer);
      for (const t of tries) if (!link || t.link !== link) t.link ? t.link.close() : t.c && t.c.end(true);
      for (const t of tries) clearInterval(t.iv);
      if (err) reject(err); else { link._onMsg = onMsg; resolve({ link, first }); }
    };
    const timer = setTimeout(() => finish(new Error('notfound')), ms);
    BROKERS.forEach(url => {
      const t = {}; tries.push(t);
      connect(url, ms - 500).then(c => {
        if (done) { c.end(true); return; }
        t.c = c;
        t.link = wrap(c, code, 'a', 'h', (m) => {
          if (!done) {
            if (m.to === hello.id && m.t === 'full') return finish(new Error('full'));
            if (m.to === hello.id && m.t === 'welcome') return finish(null, t.link, m);
            return;
          }
          t.link._onMsg && t.link._onMsg(m);
        }, onStatus);
        const say = () => t.link.send({ t: 'hi', ...hello });
        say(); t.iv = setInterval(say, 1200);
      }).catch(() => {});
    });
  });
}

const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function newCode() { let s = ''; for (let i = 0; i < 4; i++) s += CHARS[Math.floor(Math.random() * CHARS.length)]; return s; }
export function cleanCode(s) { return (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); }
