// NGƯỜI MỀM NHƯ BÚN (mẫu thử 13/12, anh Long muốn kiểu búp bê vải lắc lư, oặt oẹo, dễ ngã buồn cười).
// Chỉ là HIỂN THỊ: mỗi máy tự mô phỏng thân/đầu/tay bằng lò xo yếu (con lắc ngược). Luật chơi, mạng giữ nguyên.
// Bật: localStorage.bun = '1' (hoặc ?bun=1). Tắt mặc định để bản đang chạy không đổi.
import { Vector3, Quaternion } from '../../vendor/three.min.js';

export const BUN = (() => { try { return localStorage.bun === '1' || /[?&]bun=1/.test(location.search); } catch { return false; } })();

const cl = (v, a) => Math.max(-a, Math.min(a, v));
const R = () => Math.random() - 0.5;

// o: { fwd, side (vận tốc m/s theo hướng nhìn), spd 0..1, strain 0..1 (lệch nhịp với bạn), itRoll, itPitch (độ nghiêng kiệu),
//      falling, fk 0..1, k (0 trước, 1 sau), popped (vừa nổi lên lại) }
export function bunPose(ch, dt, o) {
  const b = ch.bun || (ch.bun = { px: 0, pv: 0, rx: 0, rv: 0, hx: 0, hv: 0, hz: 0, hzv: 0, ph: Math.random() * 6, kd: 1, lf: 0, ls: 0, dip: 0, dipV: 0, wob: 0, knee: -1, arms: [new Vector3(), new Vector3()] });
  dt = Math.min(dt, 1 / 30);
  // gia tốc (đà): khởi động thì thân bật ngửa, dừng gấp thì chúi tới
  const af = (o.fwd - b.lf) / dt, as = (o.side - b.ls) / dt; b.lf = o.fwd; b.ls = o.side;
  b.pv += cl(-af, 12) * 0.05; b.rv += cl(as, 12) * 0.06;
  b.ph += dt * (3 + o.spd * 8);
  // lắc hông theo bước (bước đi ì ạch nghiêng qua nghiêng lại), kiệu nghiêng thì người nghiêng theo
  let tp = 0.06 * o.spd + o.itPitch * 0.5 * (o.k ? -1 : 1), tr = Math.sin(b.ph) * 0.2 * o.spd + o.itRoll * 1.1;
  // lệch nhịp với bạn: lảo đảo (đẩy ngẫu nhiên), đôi khi khuỵu gối
  if (o.strain > 0.05) { b.pv += R() * o.strain * 55 * dt; b.rv += R() * o.strain * 70 * dt; b.wob += dt * o.strain; }
  if (o.strain > 0.45 && b.knee <= -0.8 && !o.falling && Math.random() < dt * 1.2) { b.knee = 1.0; b.kd = Math.random() < 0.5 ? 1 : -1; b.dipV -= 2; } // khuỵu oặt xuống cầu rồi lồm cồm dậy
  b.knee = Math.max(-1, b.knee - dt);
  if (o.popped) { b.pv = 5 * (Math.random() < 0.5 ? 1 : -1); b.rv = R() * 8; b.dipV = -2.5; } // vừa nổi lên lại: đứng dậy oặt oẹo
  let K = 16, D = 2.4;
  if (o.hold) { tr *= 0.45; K = 24; D = 3.4; } // giữ thăng bằng: khom gối, cứng người hơn, bước rón rén
  if (b.knee > 0.35) { tp = b.kd * 1.15; tr += b.kd * 0.25; K = 10; } // đang khuỵu: gập người đổ về trước/sau
  if (o.falling) { tp = (o.k ? -1 : 1) * 1.45 * Math.min(1, o.fk * 1.6); tr = Math.sin(o.fk * 9) * 0.6; K = 9; D = 2; } // đổ oặt ra
  b.pv += ((tp - b.px) * K - b.pv * D) * dt; b.px = cl(b.px + b.pv * dt, 1.6);
  b.rv += ((tr - b.rx) * K - b.rv * D) * dt; b.rx = cl(b.rx + b.rv * dt, 1.3);
  // đầu: con lắc thứ hai trên cổ mềm, trễ theo thân → lúc lắc
  b.hv += ((-b.pv * 0.16 - b.hx) * 38 - b.hv * 3) * dt; b.hx = cl(b.hx + b.hv * dt, 0.7);
  b.hzv += ((-b.rv * 0.2 + Math.sin(b.ph * 0.5) * 0.08 * o.spd - b.hz) * 38 - b.hzv * 3) * dt; b.hz = cl(b.hz + b.hzv * dt, 0.7);
  // nhún: gối mềm, bước nào cũng sụp một chút; khuỵu thì sụp sâu
  const tdip = -Math.abs(Math.sin(b.ph)) * 0.06 * o.spd - (b.knee > 0.3 ? 0.34 : 0) - (o.hold ? 0.13 : 0);
  b.dipV += ((tdip - b.dip) * 60 - b.dipV * 7) * dt; b.dip = Math.max(-0.35, Math.min(0.15, b.dip + b.dipV * dt));
  ch.body.rotation.set(b.px, 0, b.rx);
  ch.body.position.y = b.dip;
  ch.head.rotation.set(b.hx, 0, b.hz);
  return b;
}

// tay dây thun lỏng: với tới chỗ nắm nhưng trễ, chùng xuống; ngã/lảo đảo mạnh thì buông tay vung loạn xạ
const fl = new Vector3(), q = new Quaternion(), down = new Vector3(0, -1, 0), tmp = new Vector3();
export function bunArm(ch, piv, wp, side, grip) {
  const b = ch.bun; if (!b) return;
  ch.body.updateMatrixWorld(true); const loc = ch.body.worldToLocal(tmp.copy(wp)).sub(piv.position);
  let len = loc.length(); if (len < 1e-3) return;
  if (grip < 1) { // buông tay: vung theo nhịp
    const t = performance.now() / 1000;
    loc.lerp(fl.set(side * 0.6 + Math.sin(t * 11 + side) * 0.3, 0.5 + Math.sin(t * 13) * 0.4, Math.cos(t * 9 + side) * 0.3).multiplyScalar(len), 1 - grip);
    len = loc.length();
  }
  loc.y -= 0.05; // chùng xuống
  q.setFromUnitVectors(down, loc.normalize()); piv.quaternion.slerp(q, 0.22);
  const sy = Math.max(0.8, Math.min(3.0, len / 0.37));
  piv.scale.y += (sy - piv.scale.y) * 0.25; const th = 1 / Math.sqrt(Math.max(1, piv.scale.y)); piv.scale.x = piv.scale.z = 1.25 * th;
}
