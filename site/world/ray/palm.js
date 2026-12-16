import { line, plot, rect } from "./paint.js";
export function palm(t, x, y, h, shade, mid, light) {
  const u = x + h * 0.12,
    v = y - h;
  line(t, x, y, x + 1, y - h * 0.48, h * 0.088, shade);
  line(t, x + 1, y - h * 0.48, u, v, h * 0.078, shade);
  for (let i = 1; i < 14; i++) {
    const a = i / 14;
    rect(t, x - 1 + Math.max(0, a - 0.5) * 0.24 * h, y - a * h, Math.max(1, h * 0.06), h * 0.025, mid);
  }
  for (const sign of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const len = (0.54 - Math.abs(i - 1) * 0.11) * h;
      const drop = h * (i * 0.14 - 0.22) + sign * 3;
      const color = i === 0 ? light : i === 3 ? shade : mid;
      for (let k = 0; k <= len; k++) {
        const d = k / len,
          arc = Math.sin(d * Math.PI);
        const px = u + sign * k,
          py = v + d * drop - arc * h * 0.14;
        line(t, px, py, px - sign * (1 - d) * 3, py + (0.02 + arc * (k % 5 === 0 ? 0.055 : 0.13)) * h, 1.8, color);
        if (i < 3) plot(t, px, py, light);
      }
    }
}
