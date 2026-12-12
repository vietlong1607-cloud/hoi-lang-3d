// Luật lực kéo co (tách riêng để chạy thử bằng bot trong node: tools/thu_keo_co.mjs).
// Anh Long 12/12: ván phải giằng co lâu, 2 đội ngang sức kéo 40–60 giây mới phân thắng thua.
// - Lực mỗi đội = tốc độ bấm trung bình mỗi người, làm mượt ~0,8 giây (một cú bấm dồn không giật dây).
// - Dây chạy theo HIỆU SỐ tương đối giữa 2 đội: bấm ngang nhau thì dây gần như đứng yên.
// - Đội đang bị kéo về phía đối thủ được hồi sức nhẹ (càng gần vạch thua càng được thêm lực) để còn lật kèo.
// - Vạch thắng ở |pos| = 1. Hết giờ chưa ai qua vạch thì đội kéo dây về phía mình nhiều hơn thắng.
export const DUR = 60000;      // tối đa 60 giây
export const VMAX = 0.14;      // một đội áp đảo hoàn toàn: ~8 giây từ giữa tới vạch
export const CURVE = 0.5;      // <1: lệch nhỏ vẫn nhích được chút, lệch lớn không quá nhanh
export const COME = 0.08;       // hồi sức của đội đang thua: +8% lực khi dây sát vạch thua (lớn hơn sẽ thành thế cân bằng, đội yếu hơn 20% vẫn không bao giờ thua)
export const TAU = 800;        // làm mượt tốc độ bấm (ms)
export const DRAW_EPS = 0.03;  // hết giờ mà dây lệch dưới mức này thì hoà

// r, b: số lần bấm TRUNG BÌNH MỖI NGƯỜI của đội Đỏ / Xanh trong tick dài dt (ms)
export function pullStep(g, r, b, dt) {
  const k = Math.min(1, dt / TAU);
  g.ra += (r * 1000 / dt - g.ra) * k;
  g.rb += (b * 1000 / dt - g.rb) * k;
  // pos > 0: dây đang về phía Xanh (Xanh lấn) → Đỏ được hồi sức, và ngược lại
  const fr = g.ra * (1 + COME * Math.max(0, g.pos));
  const fb = g.rb * (1 + COME * Math.max(0, -g.pos));
  const d = (fb - fr) / Math.max(fb + fr, 3);
  g.pos += Math.sign(d) * Math.pow(Math.abs(d), CURVE) * VMAX * dt / 1000;
  return g.pos;
}

export function judge(pos) { return Math.abs(pos) < DRAW_EPS ? 'draw' : pos > 0 ? 'blue' : 'red'; }
