import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import validator from "gltf-validator";
import { chromium } from "playwright";
import { roster } from "./roster.mjs";

const home = new URL(process.argv[2] || "http://localhost:4173/");
for (const file of ["arena.glb", "effects.glb"]) {
  const glb = readFileSync(`dist/assets/${file}`);
  assert.equal(glb.readUInt32LE(0), 0x46546c67, `${file}: missing glTF magic header`);
  assert.equal(glb.readUInt32LE(8), glb.byteLength, `${file}: truncated GLB`);
  console.log(`${file}: present and valid (${(glb.byteLength / 1048576).toFixed(2)} MiB)`);
}
const names = Object.values(roster).map(({ name }) => name);
for (const name of names) {
  const glb = readFileSync(`dist/fighters/${name.toLowerCase()}.glb`);
  const doc = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  const seen = new Set();
  for (const node of doc.nodes) {
    assert.ok(!seen.has(node.name), `${name}: duplicate node name ${node.name}`);
    seen.add(node.name);
  }
  const { issues, info } = await validator.validateBytes(glb);
  assert.equal(issues.numErrors, 0, `${name}: ${JSON.stringify(issues.messages.slice(0, 3))}`);
  assert.equal(issues.numWarnings, 0);
  assert.equal(info.animationCount, 29);
  console.log(`${name}: valid GLB, ${info.animationCount} clips`);
}

const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const errors = [];
function observe(page) {
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`${r.status()}: ${r.url()}`);
  });
}
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 580 } });
  observe(page);
  const get = (sel) => page.locator(sel);
  const key = (code) => page.keyboard.press(code);
  const scene = (id) => get(`#game[data-scene="${id}"]`).waitFor();
  await page.goto(home.href);
  await get('#game[data-ready="true"]').waitFor();
  assert.deepEqual(await get(".choice span").allTextContents(), names);
  await get('[data-mode="arcade"]').click();
  assert.equal(await get("#lineup").textContent(), "Three rivals");
  await key("Escape");
  await get('[data-mode="versus"]').click();
  const turnBox = await get("#turn span").boundingBox();
  const soundBox = await get("#sound").boundingBox();
  if (turnBox && soundBox) {
    assert.ok(turnBox.x + turnBox.width <= soundBox.x, "Rotate hint overlaps the mute button");
  }
  for (const [slot, fighter] of Object.entries(roster)) {
    await get(`[data-id="${slot}"]`).click();
    assert.equal(await get("#name").textContent(), fighter.name);
    assert.equal(await get("#move-preview").textContent(), fighter.move);
    await key("4");
    assert.ok((await get("#style").textContent()).startsWith(fighter.form));
    await key("4");
  }
  await key("e");
  assert.ok(await get('[data-id="ion"]').isDisabled());
  await get('[data-id="vale"]').click();
  await key("Enter");
  await scene("fight");
  assert.deepEqual(await get(".meters h3").allTextContents(), ["IchigoP1", "NarutoCPU"]);
  await key("Escape");
  await get("#how").click();
  assert.ok((await get("#move-list").textContent()).includes("Flash Step"));
  await key("Escape");
  await get("#midfight [data-home]").click();
  await scene("title");
  await page.goto(new URL("combos.html", home).href);
  await scene("select");
  await get('#game[data-ready="true"]').waitFor();
  await get("#start").click();
  await get("#lesson").waitFor();
  await page.keyboard.down("q");
  await page.waitForFunction(
    () => Number(document.querySelector("#hud-right .hp").getAttribute("aria-valuenow")) < 100,
  );
  await page.keyboard.up("q");
  await page.close();
  console.log("Arcade, selectable models, transformations, rival, HUD, controls and combo damage passed.");

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  observe(mobile);
  await mobile.goto(home.href);
  await mobile.locator('#game[data-ready="true"]').waitFor();
  await mobile.locator('[data-mode="training"]').tap();
  await mobile.locator('[data-id="kira"]').tap();
  await mobile.locator("#start").tap();
  await mobile.locator("#touch .strike").waitFor();
  assert.equal(await mobile.locator("#hud-left h3").textContent(), "LuffyP1");
  await mobile.locator("#pause").tap();
  await mobile.locator("#change").tap();
  await mobile.locator("#select").waitFor();
  assert.deepEqual(errors, []);
  console.log("Mobile touch controls, pause and return to fighter select passed.");
} finally {
  await browser.close();
}
