const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

async function checkReader(page) {
  let panelCount = 0;
  for (const chapter of await page.locator("article.chapter").all()) {
    for (const panel of await chapter.locator(".pick button").all()) {
      await panel.click();
      assert(await chapter.locator(".region.active").count() > 0);
      for (const link of await chapter.locator(".links button").all()) {
        await link.click();
        await page.locator("dialog[open] .peer-content img").evaluate(img => img.decode());
        assert.equal(await page.locator("dialog[open] .compare-pane").count(), 2);
        await page.keyboard.press("Escape");
        assert.equal(await panel.getAttribute("aria-pressed"), "true");
      }
      panelCount++;
    }
  }
  assert.equal(panelCount, 20);
  const fourth = page.locator("#c4");
  const panelC = fourth.getByRole("button", { name: "C", exact: true });
  await panelC.click();
  await panelC.press("ArrowRight");
  assert.equal(await fourth.locator(".pick button[aria-pressed=true]").innerText(), "D");
  await fourth.locator(".teaching button").first().click();
  const widget = page.locator("[data-widget=eels]");
  const spectrum = widget.locator(".pm-signal");
  await widget.locator("[data-cell='0,3']").click();
  const edge = await spectrum.getAttribute("d");
  await widget.locator("[data-cell='4,4']").click();
  assert.notEqual(await spectrum.getAttribute("d"), edge);
  await widget.getByRole("button", { name: "扣背景积分", exact: true }).click();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".pm-score").count(), 6);
}

async function checkStage(page, expectedTypes, theme) {
  await page.waitForSelector("#sceneJump");
  const context = page.context();
  const popup = context.waitForEvent("page");
  await page.click("#project");
  const screen = await popup;
  await screen.waitForSelector(".plate");
  assert.equal(await screen.locator(".stage-dock").count(), 0);
  assert.equal(await screen.locator("html").getAttribute("data-theme"), theme);
  const progress = page.locator("#sceneProgress");
  for (const [index, kind] of expectedTypes.entries()) {
    await page.click("#sceneJump");
    await page.click("#jumpScene" + index);
    const scene = screen.locator(`.plate[data-index="${index}"][data-type="${kind}"]`);
    await scene.waitFor();
    await progress.press("Home");
    if (["hero", "closing"].includes(kind)) continue;
    const shortDelay = () => page.waitForTimeout(kind === "video" ? 350 : 100);
    await shortDelay();
    const before = await scene.innerHTML();
    await progress.press("End");
    await shortDelay();
    assert.notEqual(await scene.innerHTML(), before, kind + " updates the audience view");
  }
  await page.click("#themePreview");
  await page.click("#preview-swiss");
  await screen.waitForFunction(() => document.documentElement.dataset.theme === "swiss");
  await screen.close();
}

async function checkNarrow(page) {
  await page.setViewportSize({ width: 390, height: 844 });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.setViewportSize({ width: 1440, height: 900 });
}

(async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "paper-loupe-stage-"));
  const demos = process.argv[2] || path.join(__dirname, "..", "demos");
  const file = name => path.join(temp, name + ".html");
  let browser;
  try {
    for (const name of ["Paper-Loupe", "Strata-Stage", "Strata-Stage-Editorial"]) {
      fs.copyFileSync(path.join(demos, name + ".html"), file(name));
    }
    browser = await chromium.launch({
      executablePath: process.env.CHROME_PATH || undefined,
      args: process.argv.includes("--no-gpu") ? ["--disable-webgl"] : ["--enable-unsafe-swiftshader"],
    });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
      offline: true,
    });
    const errors = [], requests = [];
    context.on("page", page => page.on("pageerror", error => errors.push(String(error))));
    context.on("request", request => {
      if (/^https?:/.test(request.url())) requests.push(request.url());
    });
    const page = await context.newPage();
    await page.goto(pathToFileURL(file("Paper-Loupe")).href);
    await checkReader(page);
    await checkNarrow(page);
    await page.goto(pathToFileURL(file("Strata-Stage")).href);
    await checkStage(page, ["hero", "metric", "benchmark", "flow", "focus", "focus", "curve",
      "stack", "compare", "video", "closing"], "keynote");
    await checkNarrow(page);
    await page.goto(pathToFileURL(file("Strata-Stage-Editorial")).href);
    await checkStage(page, ["benchmark"], "editorial");
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
    console.log("Passed offline reader, 20 panels, companion comparisons, and both stage demos.");
  } finally {
    await browser?.close();
    fs.rmSync(temp, { recursive: true, force: true });
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
