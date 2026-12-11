// End-to-end test of the reliability fixes in version 2.1, with no real AI and no real internet.
// It starts its own stand-in AI (test/mock-ai.js) on 127.0.0.1:11434, where Ollama would be.
//
// Part A: Automatic mode with a Gemini key.
//   - The first Gemini model answers 404 (model gone): the app must try the next Gemini model.
//   - A per-minute limit (HTTP 429, retry in 2 s): the app must wait and ask Gemini again, NOT drop to the weaker local AI.
//   - A cut-off answer (finish_reason "length"): the app must split that part in two and go on.
//   - A daily limit (HTTP 429, per-day quota): the app must move to Ollama, using Ollama's own interface with an 8192-token memory.
// Part B: Gemini only. Ollama runs but blocks pages opened from a file (as a default install does).
//   - The app must say Ollama blocks it, and point to README.txt.
//   - A Gemini request that never answers must end after the time limit (4 s in this test), with a message that the work is saved.
//   - After closing and reopening the browser, a new run must reuse the saved answers and ask Gemini only for the rest.
//   - Stop must work at once during a long wait for a per-minute limit.
// The 429 bodies below copy the shape of Google API errors (QuotaFailure / RetryInfo). That shape is assumed, not taken
// from a real reply: the app also reads "retry in N s" text and the Retry-After header.
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");

const LOG = path.join(__dirname, "mock-requests.log");
const APP = "file://" + path.resolve(__dirname, "../dist/PaperNotes.html");
const json = (status, obj) => ({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(obj) });
const quota429 = (quotaId, retry) => json(429, [{ error: { code: 429, status: "RESOURCE_EXHAUSTED", message: "You exceeded your current quota, please check your plan and billing details." + (retry ? ` Please retry in ${retry}.` : ""),
  details: [{ "@type": "type.googleapis.com/google.rpc.QuotaFailure", violations: [{ quotaMetric: "generativelanguage.googleapis.com/generate_content_free_tier_requests", quotaId }] },
    ...(retry ? [{ "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: retry }] : [])] } }]);
const PER_MINUTE = "GenerateRequestsPerMinutePerProjectPerModel-FreeTier";
const PER_DAY = "GenerateRequestsPerDayPerProjectPerModel-FreeTier";

async function startMock(strict) {
  const p = spawn(process.execPath, [path.join(__dirname, "mock-ai.js")], { env: { ...process.env, MOCK_STRICT_CORS: strict ? "1" : "" }, stdio: ["ignore", "pipe", "inherit"] });
  await new Promise((r) => p.stdout.once("data", r));
  return p;
}
async function forward(body) {
  const r = await fetch("http://127.0.0.1:11434/v1/chat/completions", { method: "POST", headers: { "content-type": "application/json" }, body });
  return { status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: await r.text() };
}
const logOf = (page) => page.$$eval("#log li", (ls) => ls.map((l) => (l.className ? "[" + l.className + "] " : "") + l.textContent.replace(/^\S+ (AM|PM)\s+/, "")));
const waitEnd = (page, ms) => page.waitForFunction(() => /Done\.|Stopped/.test(document.getElementById("log").textContent) || document.querySelector("#log li.err"), null, { timeout: ms });
async function setGeminiKey(page) {
  await page.fill("#key-gemini", "TEST-GEMINI-KEY");
  await page.dispatchEvent("#key-gemini", "change");
  if (await page.isChecked("#useWeb")) await page.click("label.switch .track"); // the switch, as a person clicks it
}

const LONG_TXT = path.join(os.tmpdir(), "pn-long-section.md");
fs.writeFileSync(LONG_TXT, "# Reading clubs in rural schools\n\n# Background\n\n" + Array.from({ length: 34 }, (_, i) =>
  `In school number ${i + 1} the reading club met ${2 + (i % 3)} times a week, and the teachers wrote down how many pupils came to each meeting.`).join(" ") +
  " ZEBRA MARKER sentence that the stand-in uses to cut the first answer short, as a real AI does when a request is too long for it.\n\n# Results\n\nClubs that met three times a week kept more of their pupils until the end of the school year, but the schools were not chosen at random.\n");
const checks = [];
const check = (name, ok, extra) => { checks.push((ok ? "PASS " : "FAIL ") + name + (extra ? "  (" + extra + ")" : "")); };

(async () => {
  // ------------------------------------------------------------------ Part A
  let mock = await startMock(false);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const events = [];
  let ok25 = 0, cutDone = false;
  await page.route("https://generativelanguage.googleapis.com/**", async (route) => {
    const url = route.request().url(), body = route.request().postData() || "";
    if (url.endsWith("/openai/models")) return route.fulfill(json(200, { data: ["models/gemini-9.9-flash", "models/gemini-2.5-flash", "models/text-embedding-004"].map((id) => ({ id })) }));
    const model = JSON.parse(body).model;
    if (model === "gemini-9.9-flash") { events.push("9.9:404"); return route.fulfill(json(404, { error: { code: 404, message: "models/gemini-9.9-flash is not found for API version v1beta", status: "NOT_FOUND" } })); }
    if (events.filter((e) => e === "2.5:429-minute").length === 0 && ok25 === 1) { events.push("2.5:429-minute"); return route.fulfill(quota429(PER_MINUTE, "2s")); }
    if (ok25 >= 5) { events.push("2.5:429-day"); return route.fulfill(quota429(PER_DAY)); }
    if (!cutDone && body.includes("ZEBRA MARKER") && body.includes("CORE IDEAS")) {
      cutDone = true; events.push("2.5:cut-off");
      return route.fulfill(json(200, { choices: [{ message: { role: "assistant", content: '{"one_line": "In school' }, finish_reason: "length" }] }));
    }
    ok25++; events.push("2.5:ok");
    return route.fulfill(await forward(body));
  });
  await page.goto(APP);
  await setGeminiKey(page);
  await page.setInputFiles("#files", [LONG_TXT, path.join(__dirname, "sample-paper.pdf")]);
  fs.writeFileSync(LOG, "");
  const t0 = Date.now();
  await page.click("#btnRun");
  await waitEnd(page, 240000);
  const logA = await logOf(page);
  const nativeA = fs.readFileSync(LOG, "utf8").split("\n").filter((l) => l.startsWith("NATIVE "));
  const opts = nativeA.length ? JSON.parse(nativeA[0].slice(7)) : {};
  console.log("PART A log:\n  " + logA.join("\n  "));
  console.log("PART A Gemini events:", events.join(", "));
  check("gone model replaced by the next one", events[0] === "9.9:404" && logA.some((l) => /cannot be used with this key\. Trying gemini-2\.5-flash/.test(l)));
  const iMin = events.indexOf("2.5:429-minute");
  check("per-minute limit: waited, then asked Gemini again", iMin > 0 && events[iMin + 1] && events[iMin + 1].startsWith("2.5:") && logA.some((l) => /Waiting 3 s, then trying again/.test(l)));
  check("cut-off answer: part split and done", cutDone && logA.some((l) => /split in [2-4]\./.test(l)));
  check("daily limit: moved to Ollama", events[events.length - 1] === "2.5:429-day" && logA.some((l) => /free daily limit is used up\. Moving to Ollama/.test(l)));
  check("Ollama used through its own interface with 8192 tokens", nativeA.length > 0 && opts.options && opts.options.num_ctx === 8192 && opts.format === "json" && opts.stream === false, nativeA.length + " requests");
  check("run finished", logA.some((l) => /^Done\./.test(l)), Math.round((Date.now() - t0) / 1000) + " s");
  const pointsA = await page.$$eval(".sheet .vmark.ok", (x) => x.length);
  check("notes on screen", pointsA > 10, pointsA + " checked points");
  await browser.close();
  mock.kill();

  // ------------------------------------------------------------------ Part B
  mock = await startMock(true);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "pn-profile-"));
  const noBrowserAi = () => { Object.defineProperty(self, "LanguageModel", { value: undefined, configurable: true }); self.__PN_TIMEOUTS = { online: 4000 }; };
  let calls = 0, mode = "hang-4th", hangAt = 0;
  const geminiRoute = async (route) => {
    const url = route.request().url(), body = route.request().postData() || "";
    if (url.endsWith("/openai/models")) return route.fulfill(json(200, { data: [{ id: "models/gemini-2.5-flash" }] }));
    calls++;
    if (mode === "hang-4th" && calls === 4) { hangAt = Date.now(); await new Promise((r) => setTimeout(r, 9000)); return route.fulfill(await forward(body)).catch(() => {}); }
    if (mode === "slow-limit") return route.fulfill(quota429(PER_MINUTE, "60s"));
    return route.fulfill(await forward(body));
  };
  let ctx = await chromium.launchPersistentContext(profile, { viewport: { width: 1400, height: 900 } });
  await ctx.addInitScript(noBrowserAi);
  await ctx.route("https://generativelanguage.googleapis.com/**", geminiRoute);
  let pg = ctx.pages()[0] || (await ctx.newPage());
  let alertText = "";
  pg.on("dialog", (d) => { alertText = d.message(); d.accept(); });
  await pg.goto(APP);
  await setGeminiKey(pg);
  await pg.click("#btnDetect");
  await pg.waitForFunction(() => /ready|No AI/.test(document.getElementById("testResult").textContent), null, { timeout: 20000 });
  const aiList = await pg.$$eval("#aiList li", (ls) => ls.map((l) => l.textContent.trim()));
  const detectLog = await logOf(pg);
  check("Ollama that blocks the app is reported", detectLog.some((l) => /Ollama is running on this PC, but it does not let this app connect/.test(l)), aiList.join(" | "));
  await pg.setInputFiles("#files", [path.join(__dirname, "sample-paper.pdf")]);
  const t1 = Date.now();
  await pg.click("#btnRun");
  await waitEnd(pg, 60000);
  const secs = (Date.now() - hangAt) / 1000;
  await pg.waitForTimeout(300);
  const logB1 = await logOf(pg);
  console.log("PART B run 1 log:\n  " + logB1.join("\n  "));
  console.log("PART B alert:", JSON.stringify(alertText));
  check("hung request ends after the time limit", /gave no answer within 4 seconds/.test(alertText) && hangAt && secs < 6, secs.toFixed(1) + " s after the request started, whole run " + ((Date.now() - t1) / 1000).toFixed(0) + " s");
  check("message says the work is saved", /goes on from where it stopped/.test(alertText));
  await ctx.close();

  // Close and reopen the browser (same data folder, as the Windows launcher does), then run again.
  calls = 0; mode = "answer-all";
  ctx = await chromium.launchPersistentContext(profile, { viewport: { width: 1400, height: 900 } });
  await ctx.addInitScript(noBrowserAi);
  await ctx.route("https://generativelanguage.googleapis.com/**", geminiRoute);
  pg = ctx.pages()[0] || (await ctx.newPage());
  pg.on("dialog", (d) => d.accept());
  await pg.goto(APP);
  await setGeminiKey(pg);
  await pg.setInputFiles("#files", [path.join(__dirname, "sample-paper.pdf")]);
  await pg.click("#btnRun");
  await waitEnd(pg, 60000);
  const logB2 = await logOf(pg);
  const reused = +((logB2.find((l) => /answer\(s\) were reused/.test(l)) || "").match(/^\d+/) || [0])[0];
  console.log("PART B run 2 log:\n  " + logB2.join("\n  "));
  check("after restart, saved answers are reused", reused === 3 && logB2.some((l) => /^Done\./.test(l)), `${reused} reused, ${calls} new Gemini calls`);

  // Stop during a 60 s wait for a per-minute limit.
  mode = "slow-limit";
  const note = path.join(os.tmpdir(), "pn-stop-test.txt");
  fs.writeFileSync(note, "Stop test\n\nA short note about a reading survey with sixty pupils who kept diaries for four weeks in two schools.\n");
  await pg.click("#btnClear");
  await pg.setInputFiles("#files", [note]);
  await pg.click("#btnRun");
  await pg.waitForFunction(() => /Waiting \d+ s/.test(document.getElementById("log").textContent), null, { timeout: 30000 });
  const t2 = Date.now();
  await pg.click("#btnStop");
  await pg.waitForFunction(() => /Stopped/.test(document.getElementById("log").textContent), null, { timeout: 20000 });
  check("Stop works during a long wait", Date.now() - t2 < 3000, (Date.now() - t2) + " ms");
  await ctx.close();
  mock.kill();
  fs.rmSync(profile, { recursive: true, force: true });
  fs.unlinkSync(note);
  fs.unlinkSync(LONG_TXT);

  console.log("\nRESULTS\n" + checks.join("\n"));
  process.exit(checks.some((c) => c.startsWith("FAIL")) ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
