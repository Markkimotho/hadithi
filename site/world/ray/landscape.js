import { palm } from "./palm.js";
import { texture, random, rect, polygon, line, ellipse, plot, rgb, mix } from "./paint.js";
import { spriteFor } from "./sprites.js";

// Sky, horizon, distant ridge, near ridge, foliage shadow, midtone and rim.
const colors = {
  wisdom: ["#414179", "#ff9661", "#d36150", "#893e4d", "#301d39", "#125253", "#57a35d", "#fed55d"],
  heart: ["#15578e", "#ffc375", "#9edada", "#4aa2ad", "#12374e", "#07686f", "#29b697", "#ffdf74"],
  sky: ["#271850", "#fa7864", "#a34468", "#672e67", "#281847", "#653971", "#ed6275", "#ffdc82"],
  tide: ["#19266b", "#f49585", "#794c99", "#493874", "#171d44", "#204772", "#3aa4a5", "#eecc8c"],
  orchestra: ["#101237", "#9973ab", "#655791", "#373261", "#121534", "#174054", "#2e7565", "#b7d5a2"],
  olives: ["#633483", "#ffaf69", "#ce5961", "#823858", "#301c46", "#854353", "#bf5856", "#ffce68"],
};

function ridge(t, base, scale, col, r) {
  let y = base,
    dy = 0;
  for (let x = 0; x < t.w; x++) {
    dy = dy * 0.84 + (r() - 0.5) * scale + (base - y) * 0.035;
    y += dy;
    rect(t, x, Math.round(y), 1, t.h, col);
  }
}

function leaves(t, x, y, size, palette, r) {
  const [shade, mid, light] = palette;
  for (let i = 0; i < 14; i++) {
    const u = x + (r() - 0.5) * size * 1.7,
      v = y + (r() - 0.65) * size * 0.55;
    const a = size * (0.14 + r() * 0.24);
    ellipse(t, u, v, a, a * 0.82, shade);
    ellipse(t, u - 1, v - 2, a * 0.92, a * 0.6, mid);
    ellipse(t, u - 2, v - a * 0.44, a * 0.64, a * 0.28, light);
    for (let j = 0; j < 8; j++)
      rect(t, u + (r() - 0.5) * a * 2, v + (r() - 0.5) * a, 2 + r() * 3, 1 + r() * 2, r() < 0.45 ? shade : light);
  }
}

function hut(t, x, y, w) {
  const h = Math.floor(w * 0.56);
  rect(t, x - w / 2, y - h, w, h, "#86332f");
  rect(t, x - w / 2, y - h, w * 0.63, h, "#d46333");
  rect(t, x - w / 2, y - h * 0.7, w, 3, "#fcb753");
  for (let i = 0; i < w - 3; i += 4) rect(t, x - w / 2 + i, y - h * 0.7, 2, 2, "#9d3930");
  rect(t, x - w * 0.15, y - h * 0.66, w * 0.27, h * 0.66, "#421d32");
  rect(t, x - w * 0.12, y - h * 0.58, w * 0.18, h * 0.58, "#ffb742");
  polygon(
    t,
    [
      [x - w * 0.64, y - h + 3],
      [x - 1, y - h * 1.82],
      [x + w * 0.65, y - h + 3],
    ],
    "#68273b",
  );
  polygon(
    t,
    [
      [x - w * 0.61, y - h],
      [x - 1, y - h * 1.82],
      [x + w * 0.37, y - h],
    ],
    "#da7035",
  );
  for (let i = -w * 0.5; i < w * 0.47; i += 3)
    line(t, x + i * 0.23, y - h * 1.59, x + i, y - h + (Math.abs(i) % 3), 1, i < 0 ? "#fda742" : "#a5432c");
}

function skyline(t, id, r, p, base) {
  const w = t.w;
  if (id === "olives" || id === "tide" || id === "orchestra") {
    for (let i = 0; i < w; i += 13) {
      const h = 8 + r() * 19;
      rect(t, i, base - h, 14, h, p[3]);
      if (id === "olives") ellipse(t, i + 7, base - h, 7, 8, p[3]);
      else
        polygon(
          t,
          [
            [i - 3, base - h],
            [i + 6, base - h - 10],
            [i + 17, base - h],
          ],
          p[3],
        );
      for (let j = 0; j < 3; j++) if (r() < 0.55) rect(t, i + 2 + j * 4, base - h + 3, 2, 3, p[7]);
    }
  }
  if (id === "heart" || id === "tide") {
    for (let i = 0; i < w; i += 85) {
      const x = i + Math.floor(r() * 40);
      polygon(
        t,
        [
          [x - 14, base - 2],
          [x + 12, base - 2],
          [x + 6, base + 2],
          [x - 8, base + 2],
        ],
        p[4],
      );
      polygon(
        t,
        [
          [x - 10, base - 4],
          [x + 3, base - 21],
          [x + 2, base - 6],
        ],
        "#fff2bc",
      );
    }
  } else if (id === "wisdom" || id === "sky") {
    for (let i = 0; i < w; i += 19) hut(t, i, base + 4, 12 + r() * 10);
  }
}

export function landscape(id, cover = false) {
  const r = random(147 + id.charCodeAt(0)),
    p = colors[id] ?? colors.wisdom;
  const w = cover ? 320 : 768,
    h = cover ? 200 : 144,
    t = texture(w, h),
    base = cover ? 132 : 139;
  const sea = id === "heart" || id === "tide";
  const moon = id === "orchestra" || id === "tide";
  const sunX = cover ? ({ heart: 116, tide: 228, olives: 133, sky: 168, orchestra: 213 }[id] ?? 188) : 336,
    sunY = cover ? ({ heart: 82, tide: 42, sky: 54, orchestra: 50 }[id] ?? 65) : 47;
  for (let y = 0; y < h; y++) rect(t, 0, y, w, 1, mix(rgb(p[0]), rgb(p[1]), Math.min(1, (Math.floor(y / 5) * 5) / (base - 30))));
  for (let i = 0; i < 160; i++) plot(t, r() * w, r() * base * 0.65, "#fff5be", r() * 0.8);
  for (let i = 5; i > 0; i--) ellipse(t, sunX, sunY, 28 + i * 8, 28 + i * 8, moon ? "#abe8ff" : "#ffbc45", { alpha: 0.11 });
  ellipse(t, sunX, sunY, 28, 28, moon ? "#ecffff" : "#ffe882");
  ellipse(t, sunX, sunY - 4, 26, 23, moon ? "#fffedf" : "#fff5bd");
  for (let i = 0; i < w / 11; i++) {
    const x = r() * w,
      y = 16 + r() * 72,
      n = 7 + r() * 42;
    for (let j = 0; j < 4; j++) rect(t, x + r() * 12, y + j * 2, n * r() + 6, 2, p[1], 0.55);
    rect(t, x - 5, y + 6, n + 10, 1, "#ffe596", 0.65);
  }
  ridge(t, base - (sea ? 11 : 38), 1.65, p[2], r);
  ridge(t, base - (sea ? 6 : 22), 1.25, p[3], r);
  if (!sea) for (let i = 0; i < w; i += 9) leaves(t, i, base - 13, 8, [p[4], p[3], p[2]], r);
  skyline(t, id, r, p, base - 2);
  if (!cover) return t;
  if (sea || id === "sky") {
    rect(t, 0, base, w, h - base, p[6]);
    for (let i = 0; i < 450; i++) {
      const x = r() * w,
        y = base + r() * 60;
      rect(t, x, y, 2 + r() * 14, 1 + r() * 2, Math.abs(x - sunX) < r() * 40 ? p[7] : r() < 0.6 ? p[5] : "#cbfbe9");
    }
  }
  if (!sea) {
    if (id === "wisdom" || id === "sky") {
      hut(t, 106, 146, 55);
      hut(t, 146, 145, 35);
      hut(t, 274, 147, 62);
    }
    polygon(
      t,
      [
        [10, 134],
        [173, 144],
        [320, 136],
        [320, 200],
        [0, 200],
      ],
      p[5],
    );
    polygon(
      t,
      [
        [149, 142],
        [170, 143],
        [206, 163],
        [279, 200],
        [50, 200],
        [165, 161],
      ],
      p[2],
    );
    for (let i = 0; i < 280; i++) rect(t, r() * w, 146 + r() * 52, r() * 6 + 1, 2, p[7], 0.46);
  }
  if (id === "wisdom" || id === "orchestra") {
    // A spreading tree frames the village against the setting sun.
    polygon(
      t,
      [
        [261, 155],
        [282, 128],
        [296, 63],
        [245, 35],
        [234, 12],
        [276, 37],
        [305, 45],
        [306, 0],
        [320, 0],
        [320, 164],
      ],
      p[4],
    );
    for (const [x, y] of [
      [216, 2],
      [246, 12],
      [276, 15],
      [306, 32],
      [318, 15],
      [88, 38],
      [50, 22],
    ])
      leaves(t, x, y, 40, [p[4], p[5], p[6]], r);
  } else {
    palm(t, 265, 148, 95, p[4], p[5], p[6]);
    palm(t, 305, 158, 131, p[4], p[5], p[6]);
  }
  if (!sea) palm(t, 96, 137, 72, p[4], p[5], p[6]);
  for (const x of [28, 67, 95, 281, 315]) leaves(t, x, 176 + r() * 18, 33, [p[4], p[5], p[6]], r);
  return t;
}

export function foliageFor(ground, art) {
  if (art.tale !== "wisdom" || ground !== "courtyard") return [];
  const plants = [
    ["reeds", 9.1, 4.5],
    ["reeds", 15.5, 4.4],
    ["reeds", 26.4, 6],
    ["reeds", 25.5, 14.5],
    ["reeds", 8.5, 14.6],
  ];
  return plants.map(([kind, x, y]) => ({ sprite: spriteFor(art.tale, kind), x, y }));
}
