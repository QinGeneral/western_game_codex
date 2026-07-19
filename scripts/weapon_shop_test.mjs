import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const url = process.argv[2] ?? "http://127.0.0.1:5174/";
const outputDir = path.resolve("output/web-game-weapons-focused");
fs.mkdirSync(outputDir, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader"],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});
page.on("pageerror", (error) => errors.push(`page: ${String(error)}`));

const readState = async () =>
  JSON.parse(await page.evaluate(() => window.render_game_to_text()));
const advance = async (milliseconds) =>
  page.evaluate((amount) => window.advanceTime(amount), milliseconds);

await page.goto(url, { waitUntil: "domcontentloaded" });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: "domcontentloaded" });
await page.click("#start-btn");
await page.waitForFunction(
  () => getComputedStyle(document.querySelector("#start-screen")).visibility === "hidden",
);

assert.equal(
  await page.evaluate(() => window.__dustwaterMissionTest.placeAtGunsmith(0)),
  true,
);
await page.waitForTimeout(200);
let state = await readState();
assert.equal(state.interaction, "open-gunsmith");
await page.screenshot({
  path: path.join(outputDir, "gunsmith-exterior.png"),
  fullPage: true,
});

await page.keyboard.press("KeyE");
state = await readState();
assert.equal(state.mode, "shopping");
assert.equal(state.shop.open, true);

await page.click('[data-shop-action="weapon"][data-shop-id="rifle"]');
assert.match(await page.textContent("#shop-message"), /还差 \$105/);
state = await readState();
assert.equal(state.player.money, 0);
assert.equal(state.weapon.inventory.find((item) => item.id === "rifle").owned, false);

await page.evaluate(() => window.__dustwaterMissionTest.setMoney(200));
await page.click('[data-shop-action="weapon"][data-shop-id="rifle"]');
state = await readState();
assert.equal(state.player.money, 95);
assert.equal(state.weapon.id, "rifle");
assert.deepEqual(
  state.weapon.inventory.find((item) => item.id === "rifle"),
  {
    id: "rifle",
    name: "河谷连发步枪",
    slot: 2,
    owned: true,
    ammo: 10,
    reserve: 20,
  },
);

await page.click('[data-shop-action="ammo"][data-shop-id="rifle"]');
state = await readState();
assert.equal(state.player.money, 83);
assert.equal(
  state.weapon.inventory.find((item) => item.id === "rifle").reserve,
  40,
);

await page.click('[data-shop-action="weapon"][data-shop-id="shotgun"]');
state = await readState();
assert.equal(state.player.money, 13);
assert.equal(state.weapon.id, "shotgun");
assert.equal(
  state.weapon.inventory.find((item) => item.id === "shotgun").ammo,
  2,
);
assert.equal(
  state.weapon.inventory.find((item) => item.id === "shotgun").reserve,
  8,
);

await page.click('[data-shop-action="ammo"][data-shop-id="shotgun"]');
state = await readState();
assert.equal(state.player.money, 3);
assert.equal(
  state.weapon.inventory.find((item) => item.id === "shotgun").reserve,
  16,
);
await page.screenshot({
  path: path.join(outputDir, "gunsmith-shop.png"),
  fullPage: true,
});

await page.keyboard.press("Escape");
await page.waitForFunction(
  () => getComputedStyle(document.querySelector("#shop-screen")).visibility === "hidden",
);
state = await readState();
assert.equal(state.mode, "playing");
assert.equal(state.weapon.id, "shotgun");
await page.screenshot({
  path: path.join(outputDir, "shotgun-outdoor.png"),
  fullPage: true,
});

await page.keyboard.press("Digit2");
state = await readState();
assert.equal(state.weapon.id, "rifle");
assert.equal(state.weapon.ammo, 10);
assert.equal(state.weapon.reserve, 40);
await page.waitForTimeout(160);
await page.screenshot({
  path: path.join(outputDir, "rifle-outdoor.png"),
  fullPage: true,
});
await page.evaluate(() =>
  window.__dustwaterMissionTest.setWeaponAmmo("rifle", 8, 40),
);
await page.keyboard.press("KeyR");
await advance(1900);
state = await readState();
assert.equal(state.weapon.ammo, 10);
assert.equal(state.weapon.reserve, 38);

await page.evaluate(() => window.__dustwaterMissionTest.startTrainAmbush());
await page.evaluate(() => window.__dustwaterMissionTest.equipWeapon("rifle"));
state = await readState();
const rifleCaptain = state.story.chapterThree.activeRailroadGuards.find(
  (guard) => guard.captain,
);
assert.ok(rifleCaptain);
await page.evaluate(
  (id) => window.__dustwaterMissionTest.aimAtRailroadGuard(id),
  rifleCaptain.id,
);
await page.locator("#game-canvas").click({ position: { x: 720, y: 450 } });
state = await readState();
fs.writeFileSync(
  path.join(outputDir, "rifle-shot-state.json"),
  JSON.stringify(state, null, 2),
);
assert.equal(state.weapon.lastShot.weaponId, "rifle");
assert.equal(state.weapon.lastShot.damage, 2);
assert.ok(state.weapon.lastShot.railroadGuardId);
assert.equal(
  state.story.chapterThree.activeRailroadGuards.some(
    (guard) => guard.id === state.weapon.lastShot.railroadGuardId,
  ),
  false,
);
await page.screenshot({
  path: path.join(outputDir, "rifle-combat.png"),
  fullPage: true,
});

await page.evaluate(() => window.__dustwaterMissionTest.startTrainAmbush());
await page.evaluate(() => window.__dustwaterMissionTest.equipWeapon("shotgun"));
state = await readState();
const shotgunCaptain = state.story.chapterThree.activeRailroadGuards.find(
  (guard) => guard.captain,
);
await page.evaluate(
  (id) => window.__dustwaterMissionTest.aimAtRailroadGuard(id),
  shotgunCaptain.id,
);
const shotsBefore = state.weapon.shots;
await page.locator("#game-canvas").click({ position: { x: 720, y: 450 } });
await page.locator("#game-canvas").click({ position: { x: 720, y: 450 } });
state = await readState();
assert.equal(state.weapon.shots, shotsBefore + 1);
assert.equal(state.weapon.lastShot.weaponId, "shotgun");
assert.equal(state.weapon.lastShot.damage, 3);
assert.ok(state.weapon.lastShot.railroadGuardId);
assert.equal(
  state.story.chapterThree.activeRailroadGuards.some(
    (guard) => guard.id === state.weapon.lastShot.railroadGuardId,
  ),
  false,
);
await page.screenshot({
  path: path.join(outputDir, "shotgun-combat.png"),
  fullPage: true,
});

await page.keyboard.press("Escape");
await page.click("#save-btn");
const savedState = await readState();
const savedInventory = savedState.weapon.inventory;
const savedMoney = savedState.player.money;
await page.reload({ waitUntil: "domcontentloaded" });
await page.click("#continue-btn");
state = await readState();
assert.equal(state.weapon.id, "shotgun");
assert.deepEqual(state.weapon.inventory, savedInventory);
assert.equal(state.player.money, savedMoney);

await page.evaluate(() => {
  const key = "dustwater-crossing-save-v1";
  const legacy = JSON.parse(localStorage.getItem(key));
  delete legacy.game.weapons;
  delete legacy.game.activeWeaponId;
  legacy.game.ammo = 4;
  legacy.game.reserveAmmo = 17;
  localStorage.setItem(key, JSON.stringify(legacy));
});
await page.reload({ waitUntil: "domcontentloaded" });
await page.click("#continue-btn");
state = await readState();
assert.equal(state.weapon.id, "revolver");
assert.equal(state.weapon.ammo, 4);
assert.equal(state.weapon.reserve, 17);
assert.equal(
  state.weapon.inventory.find((item) => item.id === "rifle").owned,
  false,
);
assert.equal(
  state.weapon.inventory.find((item) => item.id === "shotgun").owned,
  false,
);

if (errors.length) {
  fs.writeFileSync(
    path.join(outputDir, "console-errors.json"),
    JSON.stringify(errors, null, 2),
  );
}
assert.deepEqual(errors, []);

fs.writeFileSync(
  path.join(outputDir, "result.json"),
  JSON.stringify(
    {
      status: "passed",
      verified: [
        "shop interaction and insufficient-funds guard",
        "rifle and shotgun purchases",
        "independent ammunition and reload",
        "weapon-specific damage and fire cooldown",
        "save/load inventory persistence",
        "legacy save migration",
        "no console errors",
      ],
    },
    null,
    2,
  ),
);
await browser.close();
console.log("weapon shop focused test passed");
