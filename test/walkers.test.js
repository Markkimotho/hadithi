import test from "node:test";
import assert from "node:assert/strict";
import * as planck from "planck";
import { createPhysics, STEP, PLAYER } from "../site/world/physics.js";
import { parseLayout, walkable, spawnFor } from "../site/world/layout.js";
import { layoutsFor, talesWithLayouts } from "../site/world/layouts/index.js";
import { buildLevel } from "../site/world/ray/scene.js";
import { wander, walkingGrid, follow, syncWalker, poseFor } from "../site/world/walkers.js";
import { spriteFor } from "../site/world/ray/sprites.js";
import { mulberry32 } from "../site/engine/rng.js";

const lane = parseLayout({
  ground: ["##########", "#...#....#", "#...#....#", "#...#....#", "#........#", "##########"],
  spawn: { start: [1, 1] },
  people: [{ kind: "hen", at: [2, 2], wander: 5, patrol: [[6, 2]] }],
});
function actorFor(phys, source) {
  const [x, y] = source.at.map((n) => n + 0.5);
  const body = phys.addWalker({ x, y }, 0.23);
  assert.ok(body, source.kind + " has free space at spawn");
  return {
    source,
    kind: source.kind,
    x,
    y,
    home: source.at,
    body,
    sprite: { person: source.kind === "villager" },
    next: 0,
    walked: 0,
    present: true,
  };
}
function assertClear(grid, a, label) {
  // Planck permits a small contact slop. Test the circle including near corners.
  for (let i = 0; i < 16; i++) {
    const x = Math.floor(a.x + 0.21 * Math.cos((i * Math.PI) / 8)),
      y = Math.floor(a.y + 0.21 * Math.sin((i * Math.PI) / 8));
    assert.ok(walkable(grid.layout, x, y, grid.blocked), label + " overlaps " + x + "," + y);
  }
}
for (const mode of ["hen", "companion"])
  test(mode + " must go around a wall, including at a low frame rate", () => {
    const phys = createPhysics(planck, lane, [1, 1]),
      grid = walkingGrid(lane, buildLevel(lane));
    const a = actorFor(phys, lane.people[0]);
    let carry = 0,
      passed = false;
    for (let i = 0; i < 100; i++) {
      carry = phys.advance(
        0.09,
        carry,
        (dt) => (mode === "hen" ? wander(grid, a, dt) : follow(grid, a, { x: 6.5, y: 2.5 }, dt)),
        (dt) => {
          syncWalker(a, dt);
          assertClear(grid, a, mode);
          if (a.x > 4 && a.x < 5) passed = true;
        },
      );
    }
    assert.ok(passed);
    assert.ok(Math.hypot(a.x - 6.5, a.y - 2.5) < 0.1);
  });
test("roaming actors stay on walkable ground in all six tales", () => {
  const random = mulberry32(654321);
  for (const tale of talesWithLayouts())
    for (const [scene, layout] of Object.entries(layoutsFor(tale))) {
      const walkers = layout.people.filter((p) => p.wander && !p.perch);
      if (!walkers.length || layout.shares) continue;
      const grid = walkingGrid(layout, buildLevel(layout)),
        phys = createPhysics(planck, layout, spawnFor(layout));
      const actors = walkers.map((source) => actorFor(phys, source));
      for (let i = 0; i < 900; i++) {
        for (const a of actors) wander(grid, a, STEP, random);
        phys.step();
        for (const a of actors) {
          syncWalker(a, STEP);
          assertClear(grid, a, tale + "/" + scene + "/" + a.kind);
        }
      }
    }
});
test("the player, a movable jar and two walkers collide instead of overlapping", () => {
  const room = parseLayout({
    ground: ["########", "#......#", "########"],
    spawn: { start: [1, 1] },
    props: [{ kind: "jar", physics: "jar", at: [5, 1] }],
  });
  const phys = createPhysics(planck, room, [1, 1]);
  const a = phys.addWalker({ x: 3.5, y: 1.5 }, 0.23),
    b = phys.addWalker({ x: 4.5, y: 1.5 }, 0.23);
  assert.equal(phys.addWalker({ x: 3.5, y: 1.5 }, 0.23), null);
  phys.setIntent(1, 0, true);
  for (let i = 0; i < 180; i++) {
    a.setLinearVelocity({ x: 1, y: 0 });
    b.setLinearVelocity({ x: -1, y: 0 });
    phys.step();
    const x = [phys.player, a, b, phys.props[0].body].map((body) => body.getPosition().x);
    assert.ok(x[1] - x[0] >= PLAYER.radius + 0.23 - 0.035);
    assert.ok(x[2] - x[1] >= 0.46 - 0.035);
    assert.ok(x[3] - x[2] >= 0.55 - 0.035);
    assert.ok(x[3] < 6.71);
  }
});
test("a blocked throw or drop leaves the jar in hand", () => {
  const layout = parseLayout({
    ground: ["######", "#....#", "#....#", "######"],
    spawn: { start: [1, 1] },
    props: [{ kind: "jar", physics: "jar", at: [2, 1] }],
  });
  const phys = createPhysics(planck, layout, [1, 1]);
  const jar = phys.lift();
  assert.ok(jar);
  assert.equal(phys.throw({ x: -1, y: 0 }), null);
  assert.equal(phys.throw({ x: 0, y: -1 }, 0), null);
  assert.equal(phys.carrying, jar);
  assert.equal(phys.throw({ x: 1, y: 0 }), jar);
});
test("eight distinct side poses track distance and turn with the walker", () => {
  const sprite = spriteFor("wisdom", "villager"),
    cam = { dirX: 1, dirY: 0 };
  const actor = { sprite, kind: "villager", heading: { x: 0, y: 1 }, moving: true, walked: 0 };
  const frames = new Set();
  for (let i = 0; i < 8; i++) {
    actor.walked = (1.25 * i) / 8;
    const { facing, frame, pose } = poseFor(actor, cam, true, 0);
    assert.equal(facing, "side");
    assert.equal(frame, i);
    frames.add(Buffer.from(pose.data.buffer).toString("base64"));
  }
  assert.equal(frames.size, 8);
  actor.heading = { x: 1, y: 0 };
  assert.equal(poseFor(actor, cam, true, 0).facing, "back");
  assert.equal(poseFor(actor, cam, false, 0).pose, sprite.tex);
});
