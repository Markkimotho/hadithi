// A small articulated pixel puppet. All coordinates are in the same local
// space, so the support foot stays on the ground throughout each stride.
import { texture, ellipse, polygon, rect, line, rgb, shade, mix, outline, random } from "./paint.js";

const ink = "#211729",
  honey = "#ffcb57",
  cream = "#fff2bd";
export const CYCLE = 8;

export function humanFrame(pal, look, seed, facing, frame, blink = false) {
  const t = texture(64, 96);
  const side = facing === "side",
    back = facing === "back";
  const walking = frame >= 0;
  const phase = (frame * Math.PI) / 4;
  const reach = walking ? Math.cos(phase) : 0;
  const lift = walking ? Math.sin(phase) : 0;
  const bob = walking ? Math.round(2 * lift * lift) : 0;
  const c = (key) => rgb(pal[key] ?? key);
  const body = c(look.robe),
    trim = c(look.trim),
    hair = c(look.hair ?? "hair");
  const skin = c(random(seed)() > 0.5 ? "skinLight" : "skin");
  const light = mix(skin, [255, 183, 115], 0.42),
    shadow = shade(skin, 0.68);
  const w = side ? (look.stout ? 11 : 8) : look.stout ? 15 : look.thin ? 10 : 12;
  const cx = 32,
    waist = 58 - bob,
    foot = 93,
    shoulder = 34 - bob,
    lean = side ? (look.stoop ? 5 : 2) : 0;
  const head = 20 - bob + (look.stoop ? 3 : 0),
    hx = cx + lean;
  const path = (points, color) => polygon(t, points, color);
  const stroke = (x, y, xx, yy, r, color) => line(t, x, y, xx, yy, r, color);
  const oval = (x, y, a, b, color) => ellipse(t, x, y, a, b, color);
  const band = (x, y, a, b, color) => rect(t, x, y, a, b, color);
  // Heel strike, planted foot, toe-off and the bent knee of the passing leg.
  for (const sign of [-1, 1]) {
    const swing = reach * sign,
      up = Math.max(0, lift * sign);
    const x = cx + sign * (side ? 2 : 6),
      y = waist + 4;
    const heelX = x + (side ? Math.round(14 * swing - 4 * up) : sign * 2);
    const heelY = foot - Math.round(up * 8 + (side ? 0 : walking ? (1 - swing) * 2 : 0));
    const kneeX = x + Math.round(side ? 8 * swing + 7 * up : sign * (2 + up));
    const kneeY = y + 14 - Math.round(4 * up);
    const col = sign < 0 ? shadow : skin;
    stroke(x, y, kneeX, kneeY, 9, col);
    stroke(kneeX, kneeY, heelX, heelY - 2, 6, col);
    stroke(kneeX + 1, kneeY, heelX + 1, heelY - 4, 2, sign < 0 ? skin : light);
    const toe = heelX + (side ? 6 : sign * 3);
    stroke(heelX, heelY - 1, toe, heelY, 4, ink);
    stroke(heelX, heelY - 2, toe, heelY - 1, 2, shade(col, 1.3));
    band(heelX - 3, heelY - 6, 6, 2, trim);
  }

  const arm = (sign) => {
    const swing = -sign * reach;
    const x = cx + lean + (side ? 0 : sign * w),
      y = shoulder + 2;
    const elbowX = x + (side ? Math.round(swing * 7) - 3 : sign * 4);
    let handX = x + (side ? Math.round(swing * 13) + 3 : sign * 3 + Math.round(3 * swing)),
      handY = waist + 4 - Math.round(6 * Math.abs(swing));
    if (look.carry === "bundle") {
      handX = cx + sign * 13;
      handY = 7;
    }
    if (sign === 1 && ["pole", "staff", "rod", "scroll", "clay"].includes(look.carry)) {
      handX = cx + (side ? 16 : 18);
      handY = waist - 6;
    }
    const elbowY = look.carry === "bundle" ? shoulder - 8 : shoulder + 15;
    const sleeve = sign < 0 ? shade(body, 0.72) : body;
    stroke(x, y, elbowX, elbowY, 9, shade(sleeve, 0.65));
    stroke(x - 1, y, elbowX - 1, elbowY - 2, 6, sleeve);
    stroke(elbowX, elbowY, handX, handY, 6, skin);
    stroke(elbowX - 1, elbowY, handX - 1, handY, 2, light);
    oval(elbowX, elbowY - 1, 4, 2, trim);
    oval(handX, handY, 3.5, 4, skin);
    band(handX - 2, handY - 4, 5, 2, honey);
    if (sign < 0) return;
    if (["staff", "pole", "rod"].includes(look.carry)) {
      stroke(handX + 1, foot, handX + 3, 10, 3, "#6f4231");
      stroke(handX + 2, foot, handX + 4, 10, 1, "#f5ae61");
      oval(handX + 3, 10, 3, 3, honey);
    }
    if (look.carry === "clay" || look.carry === "sack") {
      oval(handX + 1, handY - 3, 8, 8, "#a1462d");
      oval(handX - 1, handY - 5, 6, 5, "#ed8040");
      band(handX - 4, handY - 12, 10, 3, "#753128");
      band(handX - 5, handY - 13, 12, 2, honey);
    }
    if (look.carry === "scroll") stroke(handX - 2, handY - 7, handX + 3, handY + 6, 5, cream);
  };
  if (side) arm(-1);
  const long = look.tall || look.woman || look.pattern === "kimono";
  const hem = (long ? 83 : 69) - bob,
    skirt = w + (long ? 5 : 2),
    flare = side ? Math.round(4 * Math.abs(reach)) : 0;
  const left = cx - skirt - flare,
    right = cx + skirt + flare;
  path(
    [
      [hx - w, shoulder],
      [hx, shoulder - 5],
      [hx + w, shoulder],
      [cx + w - 2, waist],
      [right, hem],
      [cx, hem + 2],
      [left, hem],
      [cx - w + 2, waist],
    ],
    shade(body, 0.7),
  );
  path(
    [
      [hx - w, shoulder],
      [hx, shoulder - 5],
      [hx + w - 4, shoulder],
      [cx + 4, waist],
      [right - 6, hem - 1],
      [left, hem],
      [cx - w + 2, waist],
    ],
    body,
  );
  path(
    [
      [left + 2, hem - 3],
      [cx - 3, waist],
      [cx - 6, hem - 2],
    ],
    shade(body, 1.26),
  );
  path(
    [
      [cx + 3, hem],
      [cx + 1, waist],
      [cx + 8, hem],
    ],
    shade(body, 0.72),
  );
  band(left + 1, hem - 5, right - left - 2, 3, trim);
  for (let i = left + 2; i < right - 2; i += 5) band(i, hem - 5, 2, 2, honey);
  if (look.pattern === "stripe")
    for (let x = cx - w + 4; x < cx + w - 2; x += 5) band(x, shoulder + 3, 2, waist - shoulder - 4, trim);
  if (look.apron) band(cx - w + 4, waist - 12, 2 * w - 8, 20, look.apron);
  if (look.bare)
    path(
      [
        [hx - w, shoulder],
        [hx, shoulder - 3],
        [hx - 4, shoulder + 13],
      ],
      skin,
    );
  if (look.pattern === "kente" || look.pattern === "kimono" || look.sun) {
    stroke(hx + w - 3, shoulder + 1, cx - w + 4, waist, 7, trim);
    for (let i = 0; i < 6; i++)
      band(hx + w - 5 - Math.round(((2 * w - 7) * i) / 6), shoulder + 4 * i, 4, 3, i % 2 ? honey : shade(body, 0.6));
  }
  band(cx - w, waist - 2, w * 2, 4, shade(trim, 0.65));
  band(cx - w, waist - 2, w * 2, 2, trim);
  if (!back) band(cx - 2, waist - 3, 5, 5, honey);
  if (!side) arm(-1);
  arm(1);
  if (look.spider)
    for (const sign of [-1, 1])
      for (let i = 0; i < 2; i++) {
        const y = shoulder + 8 + i * 9;
        stroke(cx + sign * 12, y, cx + sign * 23, y - 5, 3, ink);
        stroke(cx + sign * 23, y - 5, cx + sign * 28, y + 6 + Math.round(reach * 3), 2, ink);
        band(cx + sign * 23 - 1, y - 6, 3, 3, honey);
      }
  // Head, ears, brow and expression.
  if (look.sun)
    for (let i = 0; i < 16; i++) {
      const x = Math.cos((i * Math.PI) / 8),
        y = Math.sin((i * Math.PI) / 8);
      stroke(hx + x * 12, head + y * 12, hx + x * 18, head + y * 18, 2, honey);
    }
  oval(hx, head + 11, 7, 5, shadow);
  oval(hx, head + 1, 11, 12, shadow);
  oval(hx - 1, head, 10, 11, skin);
  oval(hx - 3, head - 3, 7, 6, light);
  oval(hx, head + 4, 9, 6, skin);
  for (const sign of [-1, 1]) {
    const ear = hx + (side ? -5 : sign * 10);
    oval(ear, head + 3, 3, 4, skin);
    if (look.woman || look.sun) oval(ear, head + 7, 2, 2, honey);
  }
  if (!back) {
    if (look.mask) band(hx - 10, head - 3, 20, 7, ink);
    for (const x of side ? [hx + 6] : [hx - 5, hx + 5]) {
      band(x - 2, head - 3, 5, 2, ink);
      if (blink) band(x - 2, head + 2, 4, 1, ink);
      else {
        band(x - 2, head, 4, 4, ink);
        band(x - 1, head, 1, 1, cream);
      }
    }
    if (side) band(hx + 9, head + 3, 3, 3, light);
    else band(hx - 1, head + 4, 3, 2, light);
    if (look.beard)
      path(
        [
          [hx - 9, head + 4],
          [hx, head + 8],
          [hx + 9, head + 4],
          [hx + 4, head + 15],
          [hx - 5, head + 13],
        ],
        look.beard,
      );
    band(hx + (side ? 5 : -2), head + 7, 4, 1, ink);
  }
  if (back) oval(hx, head - 1, 12, 11, hair);
  if (side) oval(hx - 7, head - 3, 5, 8, hair);
  oval(hx, head - 7, 12, 6, hair);
  for (let i = -2; i <= 2; i++) oval(hx + 4 * i, head - 7 + (i * i) / 2, 4, 4, hair);
  band(hx - 7, head - 11, 7, 2, shade(hair, 1.7));
  if (look.head === "long" || look.head === "hood") {
    for (const k of [-1, 1]) if (!side || k < 0) band(hx + k * 10 - 2, head - 7, 5, 24, look.head === "hood" ? body : hair);
    if (back) band(hx - 10, head, 20, 24, hair);
  }
  if (["turban", "wrap", "cap", "hood"].includes(look.head)) {
    const cloth = c(look[look.head] ?? look.cap ?? look.robe);
    oval(hx, head - 9, 13, 8, shade(cloth, 0.68));
    oval(hx - 1, head - 11, 12, 6, cloth);
    stroke(hx - 11, head - 9, hx + 10, head - 5, 4, shade(cloth, 1.2));
    if (look.head === "wrap") oval(hx - 6, head - 15, 6, 4, shade(cloth, 1.22));
    band(hx + 3, head - 9, 4, 4, honey);
  }
  if (look.head === "bun") oval(hx - 2, head - 14, 6, 4, hair);
  if (look.head === "kasa")
    path(
      [
        [hx - 18, head - 4],
        [hx, head - 18],
        [hx + 18, head - 4],
      ],
      honey,
    );
  if (look.carry === "bundle") band(cx - 16, 3, 32, 6, pal.wood);
  return outline(t, ink, 1);
}
