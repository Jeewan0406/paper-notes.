// Checks: saved HTML notes contain no script and open cleanly; API key lock/unlock works.
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ acceptDownloads: true });
  const page = await ctx.newPage();
  const problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto("file://" + path.resolve(__dirname, "../dist/PaperNotes.html"));
  // key lock / unlock
  await page.fill("#apiKey", "TEST-KEY-123");
  await page.click("details summary");
  await page.check("#rememberKey");
  await page.fill("#keyPass", "correct horse 42");
  page.on("dialog", (d) => d.accept());
  await page.click("#btnSaveKey");
  await page.waitForTimeout(1500);
  const stored = await page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith("pn-key-locked")).map(([, v]) => v)[0] || "");
  console.log("stored key is encrypted:", stored.length > 0 && !stored.includes("TEST-KEY-123"));
  await page.fill("#apiKey", "");
  await page.dispatchEvent("#apiKey", "input");
  await page.fill("#unlockPass", "correct horse 42");
  await page.click("#btnUnlock");
  await page.waitForTimeout(1500);
  console.log("unlock gives key back:", (await page.inputValue("#apiKey")) === "TEST-KEY-123");
  // make notes with the mock, then save HTML
  await page.selectOption("#provider", "ollama");
  await page.fill("#model", "mock-model");
  await page.fill("#rpm", "120"); await page.dispatchEvent("#rpm", "change");
  await page.setInputFiles("#files", [path.join(__dirname, "sample-paper.pdf")]);
  await page.click("#btnRun");
  await page.waitForFunction(() => /Done/.test(document.getElementById("log").textContent), null, { timeout: 120000 });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#btnSaveHtml")]);
  const out = path.join(__dirname, "exported-notes.html");
  await dl.saveAs(out);
  const html = fs.readFileSync(out, "utf8");
  console.log("exported size KB:", Math.round(html.length / 1024), "| has <script:", /<script/i.test(html), "| has CSP:", html.includes("default-src 'none'"));
  const p2 = await ctx.newPage();
  const errs = [];
  p2.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p2.goto("file://" + out);
  await p2.waitForTimeout(800);
  console.log("exported page sheets:", await p2.$$eval(".sheet", (s) => s.length), "| console errors:", errs.length ? errs : "none");
  await p2.pdf({ path: path.join(__dirname, "exported-notes.pdf"), format: "A4", printBackground: true });
  console.log("print-to-PDF ok, pageerrors:", problems.length ? problems : "none");
  await browser.close();
})();
