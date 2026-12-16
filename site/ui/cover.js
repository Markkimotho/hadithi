import { landscape } from "../world/ray/landscape.js";
import { spriteFor } from "../world/ray/sprites.js";
import { poseFor } from "../world/walkers.js";

// Cover scenes and gameplay use the same characters and the same gait.
const cast = {
  wisdom: [
    ["villager", 118, 143, 45, 32],
    ["hen", 238, 163, 21, 27],
    ["anansi", 196, 168, 86, 0],
  ],
  heart: [
    ["shark", 196, 164, 59, 32],
    ["gull", 235, 68, 17, 46],
  ],
  sky: [
    ["sun", 204, 163, 90, 0],
    ["fish", 145, 149, 22, 30],
  ],
  tide: [
    ["turtle", 189, 154, 63, 0],
    ["fish", 236, 166, 24, 30],
  ],
  orchestra: [
    ["donkey", 174, 157, 66, 42],
    ["dog", 225, 163, 37, 48],
    ["rooster", 248, 168, 26, 36],
  ],
  olives: [
    ["merchant", 214, 158, 80, 0],
    ["child", 159, 171, 52, 48],
    ["streetcat", 242, 170, 21, 33],
  ],
};
const figures = new Map(),
  scenes = new Map(),
  textures = new WeakMap();
function canvasFor(tex) {
  if (!textures.has(tex)) {
    const c = document.createElement("canvas");
    c.width = tex.w;
    c.height = tex.h;
    c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(tex.data.buffer), tex.w, tex.h), 0, 0);
    textures.set(tex, c);
  }
  return textures.get(tex);
}
function draw(ctx, id, time, motion) {
  if (!scenes.has(id)) scenes.set(id, canvasFor(landscape(id, true)));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(scenes.get(id), 0, 0);
  for (const [kind, home, y, h, range] of cast[id]) {
    const key = id + kind;
    if (!figures.has(key)) figures.set(key, spriteFor(id, kind));
    const sprite = figures.get(key);
    const travel = time * (kind === "hen" ? 20 : 15);
    const lap = range ? (travel + range) % (range * 4) : 0;
    const x = range ? Math.round(home + range - Math.abs(lap - 2 * range)) : home;
    const actor = {
      kind,
      sprite,
      moving: !!range,
      heading: { x: 0, y: lap < 2 * range ? 1 : -1 },
      walked: (travel * 1.6) / h,
      source: { perch: kind === "gull" ? 1 : 0 },
    };
    const { pose, flip, z } = poseFor(actor, { dirX: 1, dirY: 0 }, motion, time);
    const w = Math.round((h * pose.w) / pose.h);
    ctx.fillStyle = "#150f2c88";
    if (kind !== "gull") {
      ctx.beginPath();
      ctx.ellipse(x, y, w * 0.42, Math.ceil(h * 0.045), 0, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(x, y - Math.round(z * h * 0.8));
    ctx.scale(flip ? -1 : 1, 1);
    ctx.drawImage(canvasFor(pose), -Math.floor(w / 2), -h, w, h);
    if (kind === "anansi") {
      if (!figures.has("pot")) figures.set("pot", spriteFor("wisdom", "pot"));
      ctx.drawImage(canvasFor(figures.get("pot").tex), -16, -59, 32, 32);
      ctx.fillStyle = "#ffd764";
      ctx.fillRect(-7, -46, 14, 2);
      ctx.fillRect(-1, -40, 3, 3);
      ctx.fillStyle = "#6e3c25";
      ctx.fillRect(-11, -37, 5, 4);
      ctx.fillRect(7, -37, 5, 4);
    }
    ctx.restore();
  }
  if (id === "wisdom" || id === "sky" || id === "orchestra")
    for (let i = 0; i < 21; i++) {
      ctx.fillStyle = i % 3 ? "#ffde65" : "#fffbc6";
      const x = Math.round(70 + ((i * 59) % 237) + Math.sin(time + i) * 4),
        y = Math.round(65 + ((i * 37 - time * 4 + 95 * 1000) % 95));
      ctx.fillRect(x, y, 1, 1);
      if (Math.cos(time * 3 + i) > 0.93) {
        ctx.fillRect(x - 1, y, 3, 1);
        ctx.fillRect(x, y - 1, 1, 3);
      }
    }
}

export function preview(canvas, id, live = false) {
  canvas.width = 320;
  canvas.height = 200;
  const ctx = canvas.getContext("2d");
  let timer,
    time = 0;
  const tick = () => {
    if (!canvas.isConnected) return;
    const motion = live && document.body.dataset.motion !== "off" && !document.hidden && !document.querySelector("dialog[open]");
    if (time === 0 || motion) draw(ctx, id, time, motion);
    if (motion) time += 1 / 16;
    if (live) timer = setTimeout(tick, motion ? 62.5 : 250);
  };
  tick();
  return () => clearTimeout(timer);
}
