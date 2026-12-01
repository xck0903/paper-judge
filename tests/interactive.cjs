const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { pathToFileURL } = require("node:url");
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "science-qa-"));
  for (const name of ["Paper-Loupe", "Strata-Stage"])
    fs.copyFileSync(
      path.resolve(process.argv[2] || "demos", name + ".html"),
      path.join(dir, name + ".html"),
    );
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: process.argv.includes("--no-gpu")
      ? ["--disable-webgl"]
      : ["--enable-unsafe-swiftshader"],
  });
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      offline: true,
      reducedMotion: "reduce",
    });
    const errors = [],
      network = [];
    ctx.on("page", (p) => p.on("pageerror", (e) => errors.push(String(e))));
    ctx.on("request", (r) => {
      if (/^https?:/.test(r.url())) network.push(r.url());
    });
    const p = await ctx.newPage();
    await p.goto(pathToFileURL(path.join(dir, "Paper-Loupe.html")).href);
    const chapters = p.locator("article.chapter");
    assert.equal(await chapters.count(), 4);
    let count = 0;
    for (const chapter of await chapters.all()) {
      const buttons = chapter.locator(".notes .pick button");
      for (const [index, b] of (await buttons.all()).entries()) {
        await b.click();
        assert.equal(
          await chapter
            .locator(".region.active")
            .first()
            .getAttribute("data-index"),
          String(index),
        );
        const link = chapter.locator(".notes .links button").first();
        await link.click();
        await p.locator("dialog[open] img").evaluate((i) => i.decode());
        assert((await p.locator("dialog small").textContent()).includes("页"));
        await p.keyboard.press("Escape");
        count++;
      }
    }
    assert.equal(count, 20);
    await chapters.nth(0).locator(".region").last().click();
    assert.match(
      await chapters.nth(0).locator(".notes h3").textContent(),
      /^E/,
    );
    await p.getByText("EELS · 移到片中心", { exact: true }).click();
    await p.getByRole("button", { name: "展开层片" }).click();
    assert.equal(await p.locator(".layers.spread").count(), 1);
    await p.setViewportSize({ width: 390, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.goto(pathToFileURL(path.join(dir, "Strata-Stage.html")).href);
    await p.waitForFunction(
      () => document.querySelector("#sceneSelect")?.options.length === 7,
    );
    const popup = ctx.waitForEvent("page");
    await p.click("#project");
    const screen = await popup;
    await screen.waitForFunction(() =>
      document.querySelector("#tlCnt")?.textContent.includes("/"),
    );
    async function sample(frac) {
      await p.locator("#sceneRange").evaluate((e, v) => {
        e.value = v;
        e.dispatchEvent(new Event("input"));
      }, frac);
      await p.waitForTimeout(440);
      return screen.locator("#ov").evaluate((c) => {
        let g = c.getContext("2d"),
          result = [];
        const { data } = g.getImageData(0, 0, c.width, c.height);
        for (let y = Math.floor(c.height * 0.27); y < c.height * 0.77; y += 4) {
          for (let x = Math.floor(c.width * 0.45); x < c.width * 0.91; x += 4) {
            const k = (x + y * c.width) * 4;
            result.push((data[k] + data[k + 1] + data[k + 2]) / 3);
          }
        }
        return result;
      });
    }
    for (let n = 0; n < 7; n++) {
      await p.selectOption("#sceneSelect", String(n));
      await p.waitForTimeout(250);
      const a = await sample(n === 4 ? 560 : 65),
        b = await sample(930);
      let changed = 0;
      for (let j = 0; j < a.length; j++)
        if (Math.abs(a[j] - b[j]) >= 7) changed++;
      assert(
        changed > 12,
        "Visual did not advance in scene " + n + " (" + changed + ")",
      );
      console.log("Scene", n + 1, "changed audience picture samples", changed);
      if (process.env.QA_SHOTS)
        await screen.screenshot({
          path: path.join(process.env.QA_SHOTS, "case-" + n + ".png"),
        });
    }
    await p.locator("#play").click();
    await p.waitForFunction(() =>
      document.querySelector("#play").textContent.includes("回到"),
    );
    await screen.close();
    await p.setViewportSize({ width: 390, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(network, []);
    console.log(
      "PASS: 20 panel links, original drawings, seven audience-side transitions, file-only/offline, narrow viewport.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
