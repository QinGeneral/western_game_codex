import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";

const url = process.argv[2] ?? "http://127.0.0.1:5173/";
const outputDir = "output/web-game-optimization";
fs.mkdirSync(outputDir, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader"],
});
const context = await browser.newContext({
  viewport: { width: 900, height: 640 },
  deviceScaleFactor: 2,
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(String(error)));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});

const gameState = async () =>
  JSON.parse(await page.evaluate(() => window.render_game_to_text()));

try {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.removeItem("dustwater-crossing-settings-v1"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("#start-btn").click();
  await page.keyboard.press("Escape");

  await page.locator("#quality-select").selectOption("performance");
  let state = await gameState();
  assert.equal(state.performance.graphicsMode, "performance");
  assert.equal(state.performance.effectiveQuality, "performance");
  assert.equal(state.performance.pixelRatio, 1);
  assert.equal(state.performance.shadows, false);
  assert.equal(state.performance.effectDensity, 0.5);

  await page.locator("#quality-select").selectOption("quality");
  state = await gameState();
  assert.equal(state.performance.effectiveQuality, "quality");
  assert.equal(state.performance.pixelRatio, 1.75);
  assert.equal(state.performance.shadows, true);

  await page.locator("#sensitivity-input").fill("1.6");
  await page.locator("#volume-input").fill("0.35");
  state = await gameState();
  assert.equal(state.performance.mouseSensitivity, 1.6);
  assert.equal(state.performance.masterVolume, 0.35);
  assert.equal(state.audio.volume, 0.35);

  await page.screenshot({
    path: `${outputDir}/settings-pause.png`,
    fullPage: true,
  });

  await page.reload({ waitUntil: "domcontentloaded" });
  state = await gameState();
  assert.equal(state.performance.graphicsMode, "quality");
  assert.equal(state.performance.mouseSensitivity, 1.6);
  assert.equal(state.performance.masterVolume, 0.35);
  assert.equal(await page.locator("#sensitivity-value").textContent(), "160%");
  assert.equal(await page.locator("#volume-value").textContent(), "35%");

  await page.locator("#start-btn").click();
  await page.evaluate(() => {
    const canvas = document.querySelector("#game-canvas");
    canvas.dispatchEvent(
      new MouseEvent("mousedown", { button: 2, bubbles: true }),
    );
    const movement = new MouseEvent("mousemove", { bubbles: true });
    Object.defineProperties(movement, {
      movementX: { value: 10 },
      movementY: { value: -10 },
    });
    window.dispatchEvent(movement);
  });
  await page.waitForTimeout(50);
  state = await gameState();
  assert.equal(state.camera.aiming, true);
  assert.ok(Math.abs(state.camera.yaw + 0.038) < 0.003);
  assert.ok(Math.abs(state.camera.aimElevationDegrees - 2.3) < 0.2);
  assert.deepEqual(errors, []);

  console.log(
    JSON.stringify(
      {
        passed: true,
        graphics: state.performance,
        audioVolume: state.audio.volume,
        consoleErrors: errors,
        screenshot: `${outputDir}/settings-pause.png`,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
