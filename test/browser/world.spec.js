import { test, expect } from "@playwright/test";
import { play, walkthroughs } from "../walkthroughs.js";
import AxeBuilder from "@axe-core/playwright";

import { enter, save, world as state, walk, settle, perform, shot } from "./helpers.js";

const moved = (a, b) => Math.hypot(a.position.x - b.position.x, a.position.y - b.position.y);

test("the world loads on entry in first person, walking needs no click, and dialogs and the journal pause it", async ({ page }, info) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.goto("/?nosw&worldtest");
  expect(requests.some((u) => u.includes("planck"))).toBe(false);
  expect(requests.some((u) => u.includes("phaser"))).toBe(false);
  await enter(page);
  await expect(page.locator(".world-stage")).toHaveAttribute("data-light", "dawn");
  await expect(page.locator(".world-weather")).toBeVisible();
  const before = await state(page), initialSave = await save(page);
  expect(before.art.walls).toBeGreaterThan(1);
  expect(before.art.sprites).toBeGreaterThan(10);
  expect(before.art.hands).toBe(true);
  expect(before.art.animated).toBeGreaterThan(4);
  expect(before.frame.walls).toBeGreaterThan(0);
  // The raycast view is a real canvas with pixels in it, scaled with crisp pixels.
  const painted = await page.evaluate(() => {
    const c = document.querySelector(".world-view");
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let lit = 0;
    for (let i = 0; i < d.length; i += 4 * 97) if (d[i] + d[i + 1] + d[i + 2] > 30) lit++;
    return { lit, pixelated: getComputedStyle(c).imageRendering };
  });
  expect(painted.lit).toBeGreaterThan(50);
  expect(painted.pixelated).toBe("pixelated");
  // No click into the canvas: the keys walk and turn straight away.
  await page.keyboard.down("w");
  await expect.poll(async () => moved(await state(page), before)).toBeGreaterThan(0.7);
  await page.keyboard.up("w");
  const turning = await state(page);
  await page.keyboard.down("ArrowRight");
  await expect.poll(async () => (await state(page)).angle).toBeGreaterThan(turning.angle + 0.3);
  await page.keyboard.up("ArrowRight");
  expect((await save(page)).actions).toEqual(initialSave.actions);
  // Let him come to rest, so any later movement can only come from input.
  let last = null;
  await expect.poll(async () => {
    const now = JSON.stringify((await state(page)).position);
    const still = now === last;
    last = now;
    return still;
  }, { intervals: [150] }).toBe(true);
  // Any dialog pauses the world (the guide is on every screen; Source is hidden on phones).
  await page.keyboard.press("?");
  await expect(page.locator("dialog")).toBeVisible();
  const paused = await state(page);
  await page.keyboard.down("w");
  await page.waitForTimeout(300);
  await page.keyboard.up("w");
  expect((await state(page)).position).toEqual(paused.position);
  await page.locator("#close-modal").click();
  await page.keyboard.press("j");
  await page.keyboard.down("s");
  await page.waitForTimeout(300);
  await page.keyboard.up("s");
  expect((await state(page)).position).toEqual(paused.position);
  await page.keyboard.press("Escape");
  await shot(page, `world-${info.project.name}`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("the crosshair finds what you face, and the minimap and bag follow the story", async ({ page }) => {
  await enter(page);
  await settle(page);
  await page.evaluate(() => window.__hadithi.walkTo("tracks", false));
  await expect.poll(async () => (await state(page)).walking).toBe(false);
  const s = await state(page);
  expect(s.near).toBe("tracks");
  await expect(page.locator(".play-prompt")).toContainText("E");
  await expect(page.locator(".play")).toHaveAttribute("data-aim", "place");
  // The minimap is drawn.
  expect(await page.evaluate(() => document.querySelector(".hud-minimap").width)).toBe(132);
  await expect(page.locator(".hud-bag .bag-slot.filled")).toHaveCount(0);
  await walk(page, "takeCord");
  await expect(page.locator(".hud-bag .bag-slot.filled")).toHaveCount(1);
  await expect(page.locator(".hud-objective")).not.toBeEmpty();
});

test("travel through an exit, then resume where you stood in the story", async ({ page }) => {
  await enter(page);
  await perform(page, { id: "tracks" });
  await perform(page, { id: "market" });
  await expect(page.locator(".world-stage")).toHaveAttribute("data-scene", "market");
  const saved = await save(page);
  await page.reload();
  await page.locator('[data-start="wisdom"]').click();
  await expect(page.locator('.world-stage[data-ready="true"]')).toHaveAttribute("data-scene", "market");
  expect((await save(page)).actions).toEqual(saved.actions);
});

test("signposts name the roads, and undo walks the story back to the courtyard", async ({ page }) => {
  await enter(page);
  await perform(page, { id: "trail" });
  await expect(page.locator('.world-stage[data-scene="trail"]')).toBeVisible();
  await settle(page);
  await expect(page.locator('.world-marker.world-exit').first()).toBeVisible();
  await page.locator("#undo").click();
  await expect(page.locator('.world-stage[data-ready="true"]')).toHaveAttribute("data-scene", "courtyard");
});

test("the scale challenge uses discovered evidence and settles the chosen weight", async ({ page }) => {
  await page.goto("/?nosw&worldtest");
  await page.evaluate(async () => {
    const { runSkillChallenge } = await import("./world/skill-challenge.js");
    const root = document.createElement("div"); document.body.append(root);
    window.scaleResult = runSkillChallenge({ root, skillActive: false, motion: false }, "scale", {
      chance: 0.7, skill: { patience: 4 }, clues: ["promiseSeal"],
      deductions: ["selfSealed"], flags: ["savedWhisper"], stats: {},
    });
  });
  const modal = page.locator(".world-skill");
  await expect(modal.getByRole("button", { name: /new seal was his promise/ })).toBeVisible();
  await expect(modal.getByRole("button", { name: /gourd kept one voice/ })).toBeVisible();
  await modal.getByRole("button", { name: /new seal was his promise/ }).click();
  await modal.getByRole("button", { name: /gourd kept one voice/ }).click();
  await expect(modal.locator(".scale-total")).toHaveText("Weight: 4 · Balance: 4");
  await modal.getByRole("button", { name: "Set the scale" }).click();
  const result = await page.evaluate(() => window.scaleResult);
  expect(result).toEqual({ mode: "skill", pass: true, score: 1 });
});

test("the balance challenge moves its safe point when the pot rides behind", async ({ page }) => {
  await page.goto("/?nosw&worldtest");
  await page.evaluate(async () => {
    const { runSkillChallenge } = await import("./world/skill-challenge.js");
    const root = document.createElement("div"); document.body.append(root);
    window.balanceResult = runSkillChallenge({ root, skillActive: false, motion: false }, "balance", {
      chance: 0.65, assist: false, flags: ["behind"], stats: {},
    });
  });
  const modal = page.locator(".world-skill");
  await expect(modal.locator(".skill-instructions")).toContainText("rides against your back");
  await expect(modal.locator(".balance-sweetspot")).toHaveAttribute("style", /left:\s*42%/);
  await modal.getByRole("button", { name: "Leave the challenge" }).click();
  expect(await page.evaluate(() => window.balanceResult)).toBeNull();
});

test("the touch stick walks and turns, and a tap on something walks you to it", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "touch input");
  await enter(page);
  await settle(page);
  const p = await state(page);
  const stick = await page.locator(".world-joystick").boundingBox();
  const cx = stick.x + stick.width / 2,
    cy = stick.y + stick.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx, stick.y + 4);
  await expect.poll(async () => moved(await state(page), p)).toBeGreaterThan(0.6);
  await page.mouse.move(stick.x + stick.width - 4, cy);
  await expect.poll(async () => Math.abs((await state(page)).angle - p.angle)).toBeGreaterThan(0.3);
  await page.mouse.up();
  // Face the tracks and tap them.
  const [x, y] = [12.5, 5.5];
  await page.evaluate(([x, y]) => window.__hadithi.face(x, y), [x, y]);
  const stage = await page.locator(".world-stage").boundingBox();
  // screenOf uses the last rendered camera. The frame before the turn
  // can still project the tracks to a point outside the phone screen.
  const point = await page.waitForFunction((width) => {
    const p = window.__hadithi.screenOf("tracks");
    return p && Math.abs(p.x - width / 2) < width * 0.1 && p;
  }, stage.width);
  const at = await point.jsonValue();
  await page.touchscreen.tap(stage.x + at.x, stage.y + at.y);
  await expect.poll(async () => (await save(page)).actions.at(-1)?.id, { timeout: 15000 }).toBe("tracks");
});

test("gamepad movement and world accessibility", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one gamepad and accessibility audit");
  await enter(page);
  const p = await state(page);
  await page.evaluate(() => {
    window.testPad = { connected: true, axes: [0, -1, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
    Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => [window.testPad] });
  });
  await expect.poll(async () => moved(await state(page), p)).toBeGreaterThan(0.6);
  await page.evaluate(() => { window.testPad.axes = [0, 0, 0, 0]; });
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);
});

test("a loose jar can be lifted and thrown without spending story turns", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one physical interaction check");
  await enter(page);
  await settle(page);
  // Turn toward the jar and walk up to it.
  const jar = (await state(page)).props.find((p) => p.id.startsWith("jar"));
  await page.evaluate(([x, y]) => window.__hadithi.face(x, y), [jar.x, jar.y]);
  await page.keyboard.down("w");
  await expect.poll(async () => {
    const s = await state(page);
    await page.evaluate(([x, y]) => window.__hadithi.face(x, y), [jar.x, jar.y]);
    return Math.hypot(s.position.x - jar.x, s.position.y - jar.y);
  }, { intervals: [30] }).toBeLessThan(1.05);
  await page.keyboard.up("w");
  await expect(page.locator(".play-prompt")).toContainText(/lift/i);
  await page.keyboard.press("q");
  await expect.poll(async () => (await state(page)).props.some((p) => p.carried)).toBe(true);
  const held = (await state(page)).props.find((p) => p.carried);
  await page.keyboard.press("f");
  // The jar flies off on its own. Whether it cracks depends on the wall it
  // meets; test/physics.test.js checks cracking exactly.
  await expect.poll(async () => {
    const jar = (await state(page)).props.find((p) => p.id === held.id);
    return !jar.carried && Math.hypot(jar.x - held.x, jar.y - held.y) > 0.8;
  }).toBe(true);
  expect((await save(page)).actions).toEqual([]);
});

test("the world and its fonts load offline from the production cache", async ({ page, context }, info) => {
  test.skip(info.project.name !== "desktop", "one offline world check");
  await page.goto("http://127.0.0.1:4174/?worldtest");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await page.locator('[data-start="wisdom"]').click();
  await expect(page.locator('.world-stage[data-ready="true"]')).toBeVisible();
  await settle(page);
  await walk(page, "tracks");
  await expect.poll(async () => (await save(page))?.actions.at(-1)?.id).toBe("tracks");
  await context.setOffline(false);
});

test("the courtyard weaver walks across the view with different stride frames", async ({ page }) => {
  await enter(page, "wisdom", { motion: true });
  const first = (await state(page)).actors.find((a) => a.id === "weaver");
  const frames = new Set();
  await expect
    .poll(
      async () => {
        const actor = (await state(page)).actors.find((a) => a.id === "weaver");
        if (actor.moving && actor.facing === "side") frames.add(actor.frame);
        return frames.size >= 4 && actor.walked > 0.7 && actor.x > first.x + 0.6;
      },
      { intervals: [40, 60, 80] },
    )
    .toBe(true);
});

test("turning at the window keeps companions clear of the player and the song", async ({ page }) => {
  const run = walkthroughs.find((w) => w.episode === "orchestra" && w.expect.ending === "home");
  const rehearsal = play({ ...run, steps: run.steps.slice(0, run.steps.indexOf("ready")) });
  await page.addInitScript((data) => localStorage.setItem("hadithi.v1.save.orchestra", JSON.stringify(data)), rehearsal.save());
  await enter(page, "orchestra", { clear: false });
  await perform(page, { id: "ready" }, "orchestra");
  await settle(page);
  const before = await state(page);
  expect(before.actors.map((actor) => actor.kind)).toEqual(["dog", "cat", "rooster"]);
  await page.evaluate(() => window.__hadithi.face(11.5, 12.5));
  await page.waitForTimeout(650);
  expect(moved(before, await state(page))).toBeLessThan(0.01);
  await perform(page, { id: "song" }, "orchestra");
  await expect(page.locator(".world-stage")).toHaveAttribute("data-scene", "hearth");
});

test("companions leave the orchard exit clear at the window", async ({ page }) => {
  const run = walkthroughs.find((w) => w.episode === "orchestra" && w.steps.includes("timed"));
  const gate = play({ ...run, steps: run.steps.slice(0, run.steps.indexOf("timed")) });
  await page.addInitScript((data) => localStorage.setItem("hadithi.v1.save.orchestra", JSON.stringify(data)), gate.save());
  await enter(page, "orchestra", { clear: false });
  await perform(page, { id: "timed" }, "orchestra");
  await settle(page);
  const { position, actors } = await state(page);
  expect(actors).toHaveLength(3);
  expect(actors.some((a) => a.x > position.x && Math.abs(a.y - position.y) < 0.55)).toBe(false);
  await perform(page, { id: "escape" }, "orchestra");
  await expect(page.locator(".world-stage")).toHaveAttribute("data-scene", "escape");
});
