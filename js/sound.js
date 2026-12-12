// Tiếng động nhẹ tự tạo bằng WebAudio (không tải file âm thanh)
let ac = null, muted = localStorage.getItem('hl_mute') === '1';
function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } } if (ac.state === 'suspended') ac.resume(); return ac; }
function beep(f, d = 0.08, type = 'sine', v = 0.15, slide = 0) {
  if (muted) return; const a = ctx(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), a.currentTime + d);
  g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + d);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d + 0.02);
}
export const sound = {
  unlock() { ctx(); },
  get muted() { return muted; },
  toggle() { muted = !muted; localStorage.setItem('hl_mute', muted ? '1' : '0'); return muted; },
  tap() { beep(520 + Math.random() * 80, 0.05, 'triangle', 0.12); },
  hop() { beep(300, 0.12, 'sine', 0.15, 300); },
  land() { beep(160, 0.06, 'triangle', 0.12); },
  bad() { beep(180, 0.3, 'sawtooth', 0.1, -100); },
  coin() { beep(880, 0.06, 'square', 0.06); setTimeout(() => beep(1320, 0.08, 'square', 0.05), 50); },
  shake() { for (let i = 0; i < 8; i++) setTimeout(() => beep(200 + Math.random() * 120, 0.05, 'triangle', 0.08), i * 110); },
  count(n) { beep(n ? 600 : 900, n ? 0.12 : 0.3, 'triangle', 0.16); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.14, 'triangle', 0.13), i * 110)); },
  drum() { beep(110, 0.18, 'sine', 0.32, -50); beep(70, 0.12, 'triangle', 0.12); },
  splash() { beep(400, 0.35, 'sawtooth', 0.06, -320); },
  slip() { beep(500, 0.25, 'sine', 0.1, -350); },
  catch() { beep(880, 0.1, 'square', 0.08); setTimeout(() => beep(440, 0.2, 'square', 0.08), 90); },
  // tiếng dê "be-e-e" có hướng: pan -1 (trái) … 1 (phải), v độ to 0..1
  bleat(pan = 0, v = 1) {
    if (muted) return; const a = ctx(); if (!a) return;
    const t = a.currentTime, o = a.createOscillator(), lfo = a.createOscillator(), lg = a.createGain(), g = a.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(430, t + 0.5);
    lfo.frequency.value = 28; lg.gain.value = 38; lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * v + 0.001, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    let out = g; if (a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); out = p; }
    o.connect(g); out.connect(a.destination); o.start(t); lfo.start(t); o.stop(t + 0.6); lfo.stop(t + 0.6);
  },
  whoosh() { beep(260, 0.2, 'triangle', 0.12, -150); },
  join() { beep(700, 0.08, 'sine', 0.1); setTimeout(() => beep(1000, 0.1, 'sine', 0.1), 80); },
};
