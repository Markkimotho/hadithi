import { blockedTiles, findPath, walkable, tileAt } from "./layout.js";

// The player's collision grid plus every surface that actually stops a ray.
// Keeping both in sync prevents a decorative structure swallowing a passerby.
export function walkingGrid(layout, level) {
  const blocked = blockedTiles(layout);
  for (let y = 0; y < layout.height; y++) for (let x = 0; x < layout.width; x++) if (level.solid(x, y)) blocked.add(`${x},${y}`);
  return { layout, blocked };
}

const tile = (p) => [Math.floor(p.x), Math.floor(p.y)];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Check the whole footprint at sub-tile intervals, including at corners.
// Companions can start between waypoints when the player's trail turns.
export function clearStep(grid, from, to, radius = 0.23) {
  const count = Math.max(1, Math.ceil(distance(from, to) / 0.09));
  for (let i = 1; i <= count; i++) {
    const x = from.x + ((to.x - from.x) * i) / count,
      y = from.y + ((to.y - from.y) * i) / count;
    for (let a = Math.floor(x - radius); a <= Math.floor(x + radius); a++)
      for (let b = Math.floor(y - radius); b <= Math.floor(y + radius); b++)
        if (!walkable(grid.layout, a, b, grid.blocked)) return false;
  }
  return true;
}

function route(grid, actor, goal) {
  const path = findPath(grid.layout, tile(actor), goal, grid.blocked);
  return path?.map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 })) ?? [];
}

// Steering chooses velocity. Only the Planck solver changes a grounded
// actor's position. Perched birds have no contact with ground traffic.
function steer(grid, actor, goal, speed, dt) {
  const d = distance(actor, goal);
  if (d < 0.0001) return;
  const k = Math.min(speed, d / dt) / d;
  const velocity = { x: (goal.x - actor.x) * k, y: (goal.y - actor.y) * k };
  if (actor.body) actor.body.setLinearVelocity(velocity);
  else if (actor.source?.perch && clearStep(grid, actor, goal)) {
    actor.x += velocity.x * dt;
    actor.y += velocity.y * dt;
    actor.moving = true;
    actor.walked += Math.hypot(velocity.x, velocity.y) * dt;
    actor.heading = { x: velocity.x / speed, y: velocity.y / speed };
  }
}

export function syncWalker(actor, dt) {
  if (!actor.body) return;
  const at = actor.body.getPosition();
  const step = distance(actor, at);
  actor.moving = step > 0.04 * dt;
  if (actor.moving) {
    actor.walked += step;
    actor.heading = { x: (at.x - actor.x) / step, y: (at.y - actor.y) / step };
  }
  actor.x = at.x;
  actor.y = at.y;
  if (actor.route?.length) {
    const d = distance(actor, actor.route[0]);
    actor.wait = d >= (actor.lastDistance ?? Infinity) - 0.0005 ? (actor.wait ?? 0) + dt : 0;
    actor.lastDistance = d;
    if (actor.wait > 0.55) {
      actor.route = [];
      actor.next = 0.3;
      actor.wait = 0;
    }
  }
}

export function wander(grid, actor, dt, random = Math.random) {
  actor.moving = false;
  actor.body?.setLinearVelocity({ x: 0, y: 0 });
  const radius = actor.source.wander;
  if (!radius || !actor.present) return;
  if (!actor.route?.length) {
    actor.next -= dt;
    if (actor.next > 0) return;
    actor.next = actor.sprite.person ? 0.6 + random() * 1.5 : 0.9 + random() * 1.9;
    const [hx, hy] = actor.home;
    for (let attempt = 0; attempt < 8; attempt++) {
      const target = actor.source.patrol
        ? actor.source.patrol[actor.stop ?? 0]
        : [hx + Math.round((2 * random() - 1) * radius), hy + Math.round((2 * random() - 1) * radius)];
      if (actor.source.patrol) actor.stop = ((actor.stop ?? 0) + 1) % actor.source.patrol.length;
      if (!walkable(grid.layout, ...target, grid.blocked)) continue;
      const path = route(grid, actor, target);
      // A hen stays in her yard even if there is a long route outside via the gate.
      if (path.length < 2 || path.some((p) => Math.max(Math.abs(Math.floor(p.x) - hx), Math.abs(Math.floor(p.y) - hy)) > radius))
        continue;
      actor.route = path.slice(1);
      break;
    }
  }
  while (actor.route?.length && distance(actor, actor.route[0]) < 0.035) actor.route.shift();
  if (actor.route?.length) {
    const speed = (actor.sprite.person ? 1.24 : 1.06) * (tileAt(grid.layout, ...tile(actor)).slow ?? 1);
    steer(grid, actor, actor.route[0], speed, dt);
  }
}

// Prefer a clear line to the recorded trail. If a corner intervenes, follow
// the map route until the trail comes back into sight.
export function follow(grid, actor, goal, dt) {
  actor.moving = false;
  actor.body?.setLinearVelocity({ x: 0, y: 0 });
  if (distance(actor, goal) < 0.05) return;
  let target = goal;
  if (!clearStep(grid, actor, goal)) {
    const key = tile(goal).join(",");
    if (actor.destination !== key || !actor.route?.length) {
      actor.destination = key;
      actor.route = route(grid, actor, tile(goal));
    }
    while (actor.route.length && distance(actor, actor.route[0]) < 0.02) actor.route.shift();
    target = actor.route[0];
    if (!target) return;
  } else actor.route = null;
  steer(grid, actor, target, Math.min(5, distance(actor, goal) * 8), dt);
}

// Pick a view in camera space. The stride clock only advances by distance
// covered after collision resolution, so a blocked actor won't walk in place.
export function poseFor(actor, cam, motion, time) {
  const { sprite, heading, kind } = actor;
  const side = heading ? -heading.x * cam.dirY + heading.y * cam.dirX : 0;
  const forward = heading ? heading.x * cam.dirX + heading.y * cam.dirY : 0;
  const facing =
    sprite.person && actor.moving && Math.abs(side) > 0.45
      ? "side"
      : sprite.person && actor.moving && forward > 0
        ? "back"
        : "front";
  const flip = (facing === "side" || sprite.side) && side < 0;
  const water = ["shark", "turtle", "fish"].includes(kind);
  const clock = motion ? time + (actor.home?.[0] ?? 0) * 0.71 : 0;
  let z = actor.source?.perch ?? sprite.lift ?? 0;
  if (water && motion) z += Math.sin(clock * 2) * 0.045;
  const walking = motion && actor.moving;
  const cycle = sprite.person ? 1.25 : sprite.peck ? 0.55 : 0.86;
  let frame = -1,
    pose = sprite.tex;
  if ((walking || (motion && (water || actor.source?.perch))) && sprite.frames) {
    const phase = actor.source?.perch ? clock * 3 : water ? clock * 1.3 : actor.walked / cycle;
    frame = Math.floor(phase * sprite.frames.length) % sprite.frames.length;
    pose = (sprite.view?.(facing) ?? sprite.frames)[frame];
  } else if (sprite.blink && clock % 3.4 > 3.25) pose = sprite.blink;
  else if (sprite.peck && clock % 2.5 > 1.8) {
    const index = Math.min(2, Math.floor(Math.sin((((clock % 2.5) - 1.8) * Math.PI) / 0.7) * 3));
    pose = sprite.peck[index] ?? sprite.tex;
  }
  return { pose, frame, facing, flip, z };
}
