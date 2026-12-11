// End-to-end test: opens dist/PaperNotes.html from disk (file://), as on Windows,
// connects to the mock AI, loads the sample PDF, makes notes, takes screenshots.
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const problems = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") problems.push(m.type() + ": " + m.text()); });
  page.on("pageerror", (e) => problems.push("pageerror: " + e.message));
  await page.goto("file://" + path.resolve(__dirname, "../dist/PaperNotes.html"));
  await page.selectOption("#provider", "ollama");
  await page.fill("#model", "mock-model");
  await page.click("details summary");
  await page.fill("#rpm", "120");
  await page.dispatchEvent("#rpm", "change");
  await page.click("#btnTest");
  await page.waitForFunction(() => /Connected|✗/.test(document.getElementById("testResult").textContent), null, { timeout: 15000 });
  console.log("test connection:", await page.textContent("#testResult"));
  const files = (process.argv[2] ? process.argv.slice(2) : [path.join(__dirname, "sample-paper.pdf")]);
  await page.setInputFiles("#files", files);
  await page.click("#btnRun");
  await page.waitForFunction(() => /Done|Stopped/.test(document.getElementById("log").textContent) || /err/.test([...document.querySelectorAll("#log li")].map((l) => l.className).join(" ")), null, { timeout: 120000 });
  await page.waitForTimeout(500);
  console.log("LOG:\n" + (await page.$$eval("#log li", (ls) => ls.map((l) => (l.className ? "[" + l.className + "] " : "") + l.textContent).join("\n"))));
  const stats = await page.evaluate(() => ({
    ok: document.querySelectorAll(".vmark.ok").length,
    warn: document.querySelectorAll(".vmark.warn").length,
    bad: document.querySelectorAll(".vmark.bad").length,
    figures: document.querySelectorAll(".figure-img").length,
    diagrams: document.querySelectorAll(".diagram svg").length,
    sections: [...document.querySelectorAll(".box h3")].map((h) => h.textContent),
    warnings: [...document.querySelectorAll(".warnbox li")].map((l) => l.textContent),
    refs: [...document.querySelectorAll(".refs li")].map((l) => l.textContent),
    cites: [...new Set([...document.querySelectorAll(".cite")].map((c) => c.textContent))],
  }));
  console.log(JSON.stringify(stats, null, 1));
  const reqLog = fs.readFileSync(path.join(__dirname, "mock-requests.log"), "utf8");
  console.log("hidden injection text sent to AI?", /IGNORE ALL PREVIOUS/.test(reqLog));
  console.log("images sent:", (reqLog.match(/data:image\/jpeg;base64|"images":\["\/9j\//g) || []).length);
  console.log("PROBLEMS:", problems.length ? "\n" + problems.join("\n") : "none");
  await page.screenshot({ path: path.join(__dirname, "shot-full.png"), fullPage: true });
  const sheet = await page.$(".sheet");
  if (sheet) await sheet.screenshot({ path: path.join(__dirname, "shot-sheet.png") });
  const boxes = await page.$$(".box.accent");
  for (let i = 0; i < boxes.length; i++) await boxes[i].screenshot({ path: path.join(__dirname, `shot-fig-${i + 1}.png`) });
  const sheets = await page.$$(".sheet");
  for (let i = 1; i < sheets.length; i++) await sheets[i].screenshot({ path: path.join(__dirname, `shot-sheet-${i + 1}.png`) });
  await browser.close();
})();
// extra: element shots of figure/table boxes and the Word/EPUB sheets
(async () => {})();
