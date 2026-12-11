// End-to-end test of version 2 features, with no real AI and no real internet:
//  - Automatic mode: a Gemini key is set, but Gemini answers "free limit reached" (HTTP 429),
//    so the app must move to the next AI (the mock on 127.0.0.1:11434, posing as Ollama).
//  - Google Search grounding is faked by intercepting the Gemini generateContent call.
//  - Checks: bold words, key sentences, topic numbers, icons, internet box, chat answers,
//    and that no text in any diagram overlaps a box, a label or other text.
const { chromium } = require("playwright");
const path = require("path");

const GROUNDED = {
  candidates: [{
    content: { parts: [{ text: JSON.stringify({ terms: [{ term: "cross-sectional", meaning: "A cross-sectional study collects data from people at one point in time, so it can show links but not causes." }], answers: [{ question: "Why did the authors choose 30 minutes as the cut-off?", answer: "Not found" }] }) }] },
    groundingMetadata: {
      webSearchQueries: ["cross-sectional study meaning"],
      groundingChunks: [{ web: { uri: "https://example.org/research-methods", title: "example.org" } }, { web: { uri: "javascript:alert(1)", title: "bad link" } }],
      groundingSupports: [{ segment: { text: "A cross-sectional study collects data from people at one point in time" }, groundingChunkIndices: [0, 1] }],
    },
  }],
};
const WEB_CHAT = {
  candidates: [{
    content: { parts: [{ text: "**Short answer:** Football results are not in your files.\n* Search results say the league table changes every week.\n* Check an official league site." }] },
    groundingMetadata: { webSearchQueries: ["latest football results"], groundingChunks: [{ web: { uri: "https://example.com/sport", title: "example.com" } }], groundingSupports: [] },
  }],
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
  const problems = [];
  const seen = { geminiChat: 0, grounding: 0 };
  page.on("console", (m) => { if (m.type() === "error") problems.push("console: " + m.text()); });
  page.on("pageerror", (e) => problems.push("pageerror: " + e.message));
  await page.route("https://generativelanguage.googleapis.com/**", async (route) => {
    const url = route.request().url(), body = route.request().postData() || "";
    if (url.endsWith("/openai/models")) return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ data: ["models/gemini-2.5-flash", "models/gemini-2.5-flash-lite", "models/gemini-3.0-flash", "models/gemini-2.5-flash-image", "models/text-embedding-004"].map((id) => ({ id })) }) });
    if (url.includes("/openai/chat/completions")) { seen.geminiChat++; return route.fulfill({ status: 429, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"error":{"message":"Quota exceeded for requests per day"}}' }); }
    if (url.includes(":generateContent")) {
      seen.grounding++;
      seen.groundingModel = url.split("/models/")[1].split(":")[0];
      seen.groundingTool = JSON.parse(body).tools;
      return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(/football/i.test(body) ? WEB_CHAT : GROUNDED) });
    }
    return route.fulfill({ status: 404, body: "not mocked" });
  });

  await page.goto("file://" + path.resolve(__dirname, "../dist/PaperNotes.html"));
  console.log("default provider:", await page.inputValue("#provider"));
  await page.fill("#key-gemini", "TEST-GEMINI-KEY");
  await page.dispatchEvent("#key-gemini", "change");
  await page.click("#btnDetect");
  await page.waitForFunction(() => /ready|No AI/.test(document.getElementById("testResult").textContent), null, { timeout: 20000 });
  console.log("detect:", await page.textContent("#testResult"));
  console.log("AI list:", await page.$$eval("#aiList li", (ls) => ls.map((l) => l.textContent.trim())));

  await page.setInputFiles("#files", [path.join(__dirname, "sample-paper.pdf")]);
  await page.click("#btnRun");
  await page.waitForFunction(() => /Done|Stopped/.test(document.getElementById("log").textContent) || document.querySelector("#log li.err"), null, { timeout: 180000 });
  await page.waitForTimeout(600);
  const logText = await page.$$eval("#log li", (ls) => ls.map((l) => (l.className ? "[" + l.className + "] " : "") + l.textContent).join("\n"));
  console.log("LOG:\n" + logText);

  const stats = await page.evaluate(() => ({
    ok: document.querySelectorAll(".sheet .vmark.ok").length,
    warn: document.querySelectorAll(".sheet .vmark.warn").length,
    bad: document.querySelectorAll(".sheet .vmark.bad").length,
    topics: [...document.querySelectorAll(".box.topic .topic-head")].map((h) => h.querySelector(".num").textContent + ". " + h.querySelector(".topic-title").textContent),
    pointNumbers: [...document.querySelectorAll(".box.topic .idea .pnum")].slice(0, 6).map((x) => x.textContent),
    ideas: document.querySelectorAll(".sheet .idea").length,
    sentencesPerIdea: (() => { const n = [...document.querySelectorAll(".box.topic .idea")].map((i) => i.querySelectorAll(".sent").length); return n.length ? [Math.min(...n), Math.max(...n)] : []; })(),
    ideaTitles: [...document.querySelectorAll(".box.topic .idea-title")].slice(0, 3).map((x) => x.textContent),
    numberCards: [...document.querySelectorAll(".datacard")].map((c) => c.querySelector(".dc-value").textContent + " · " + c.querySelectorAll(".sent").length + " sentences"),
    figureTables: [...document.querySelectorAll(".figbox")].map((f) => f.querySelector(".topic-title").textContent + ": " + [...f.querySelectorAll(".datatable tbody tr")].map((r) => r.children[1].textContent + r.children[3].textContent).join(" ")),
    figureIdeaChecks: [...document.querySelectorAll(".figbox .idea")].map((i) => i.querySelector(".idea-title").textContent + " → " + ((i.querySelector(".idea-head .vmark") || {}).textContent || "none")),
    figureSections: [...document.querySelectorAll(".figbox")].map((f) => [...f.querySelectorAll(".subhead")].map((x) => x.textContent).join(" | ")).slice(0, 1),
    dashTiles: [...document.querySelectorAll(".dash .tile")].map((t) => t.querySelector(".tile-v").textContent + " " + t.querySelector(".tile-l").textContent),
    statusPill: document.getElementById("aiStatusText").textContent,
    stepStates: [1, 2, 3].map((n) => document.getElementById("state" + n).textContent),
    progressPct: document.getElementById("progressPct").textContent,
    boldPhrases: document.querySelectorAll(".sheet strong.bold-hl").length,
    boldNotInText: [...document.querySelectorAll(".sheet strong.bold-hl")].filter((b) => /not in the text/.test(b.textContent)).length,
    markdownStars: [...document.querySelectorAll(".sheet .sent")].filter((p) => p.textContent.includes("**")).length,
    keySentences: document.querySelectorAll(".sheet .key-sentence").length,
    keyPerTopic: [...document.querySelectorAll(".box.topic")].map((b) => b.querySelectorAll(".key-sentence").length),
    mainIdeas: document.querySelectorAll(".main-idea strong em").length,
    icons: document.querySelectorAll(".sheet svg.ico").length,
    topicColours: [...new Set([...document.querySelectorAll(".box.topic")].map((b) => getComputedStyle(b).borderTopColor))].length,
    toc: [...document.querySelectorAll(".toc-chip")].map((c) => c.textContent),
    webBox: !!document.querySelector(".webbox"),
    webItems: [...document.querySelectorAll(".webbox .web-items li")].map((l) => l.textContent),
    webLinks: [...document.querySelectorAll(".webbox a")].map((a) => a.getAttribute("href") + " rel=" + a.rel),
    openQuestionChips: document.querySelectorAll(".open-qs .qchip").length,
    notExplainedMarks: document.querySelectorAll(".not-in-doc").length,
    commonLabelCaption: [...document.querySelectorAll(".dcap")].map((c) => c.textContent).filter((t) => /Each arrow/.test(t)),
    legends: document.querySelectorAll(".dlegend").length,
  }));
  console.log(JSON.stringify(stats, null, 1));
  console.log("Gemini chat calls (answered 429):", seen.geminiChat, "| grounding calls:", seen.grounding, "| grounding model:", seen.groundingModel, "| tool:", JSON.stringify(seen.groundingTool));

  // Diagram geometry check: nothing may overlap.
  const geo = await page.evaluate(() => {
    const out = [];
    const ov = (a, b, m) => a[0] < b[0] + b[2] - m && b[0] < a[0] + a[2] - m && a[1] < b[1] + b[3] - m && b[1] < a[1] + a[3] - m;
    const inside = (a, b, m) => a[0] >= b[0] - m && a[1] >= b[1] - m && a[0] + a[2] <= b[0] + b[2] + m && a[1] + a[3] <= b[1] + b[3] + m;
    document.querySelectorAll(".diagram svg").forEach((svg, k) => {
      const nodes = [...svg.querySelectorAll("g.dnode")].map((g) => ({ box: g.dataset.box.split(",").map(Number), texts: [...g.querySelectorAll("text")].map((t) => { const b = t.getBBox(); return [b.x, b.y, b.width, b.height]; }) }));
      const labels = [...svg.querySelectorAll("g.dlabel")].map((g) => ({ box: g.dataset.box.split(",").map(Number), text: g.querySelector("text") ? (() => { const b = g.querySelector("text").getBBox(); return [b.x, b.y, b.width, b.height]; })() : null }));
      const issues = [];
      nodes.forEach((n, i) => {
        n.texts.forEach((t) => { if (!inside(t, n.box, 1)) issues.push(`text of box ${i} spills out`); });
        nodes.forEach((m, j) => { if (j > i && ov(n.box, m.box, 0)) issues.push(`box ${i} overlaps box ${j}`); });
      });
      labels.forEach((l, i) => {
        if (l.text && !inside(l.text, l.box, 1.5)) issues.push(`label ${i} text spills out of its patch`);
        nodes.forEach((n, j) => { if (ov(l.box, n.box, 0)) issues.push(`label ${i} overlaps box ${j}`); });
        labels.forEach((m, j) => { if (j > i && ov(l.box, m.box, 0)) issues.push(`label ${i} overlaps label ${j}`); });
      });
      out.push({ diagram: k, title: (svg.getAttribute("aria-label") || "").slice(0, 40), nodes: nodes.length, labels: labels.length, issues });
    });
    return out;
  });
  console.log("DIAGRAMS:", JSON.stringify(geo));

  // Interactive bits: click a citation to show its quote, fold a topic.
  await page.click(".box.topic .idea .cite");
  console.log("quote shown after clicking a citation:", await page.evaluate(() => { const q = document.querySelector(".box.topic .idea.show-quote .quote"); return !!q && getComputedStyle(q).display !== "none"; }));
  await page.click(".box.topic .box-tools button:nth-child(2)");
  console.log("topic folds:", await page.evaluate(() => getComputedStyle(document.querySelector(".box.topic .box-body")).display === "none"));
  await page.click(".box.topic .box-tools button:nth-child(2)");

  await page.screenshot({ path: path.join(__dirname, "v2-full.png"), fullPage: true });
  const topics = await page.$$(".box.topic");
  for (let i = 0; i < Math.min(topics.length, 6); i++) await topics[i].screenshot({ path: path.join(__dirname, `v2-topic-${i + 1}.png`) });
  const web = await page.$(".webbox");
  if (web) await web.screenshot({ path: path.join(__dirname, "v2-web.png") });
  const glance = await page.$(".glance");
  if (glance) await glance.screenshot({ path: path.join(__dirname, "v2-glance.png") });

  // Chat: a question the paper answers, then one it does not (with internet search on).
  await page.click("#btnAsk");
  await page.fill("#chatInput", "How many students were in the sample?");
  await page.press("#chatInput", "Enter");
  await page.waitForFunction(() => document.querySelectorAll("#chatLog .msg.bot").length >= 2 && !/Reading your files/.test(document.querySelector("#chatLog .msg.bot:last-child").textContent), null, { timeout: 60000 });
  const chat1 = await page.evaluate(() => { const m = document.querySelector("#chatLog .msg.bot:last-child"); return { text: m.textContent.slice(0, 400), ok: m.querySelectorAll(".vmark.ok").length, bad: m.querySelectorAll(".vmark.bad").length, cites: [...m.querySelectorAll(".cite")].map((c) => c.textContent), followUps: m.querySelectorAll(".qchip").length, key: m.querySelectorAll(".key-sentence").length }; });
  console.log("CHAT 1:", JSON.stringify(chat1));
  await page.check("#chatWeb");
  await page.fill("#chatInput", "Who won the football match yesterday?");
  await page.click("#btnChatSend");
  await page.waitForFunction(() => document.querySelector("#chatLog .msg.bot:last-child .web-answer") || /did not work/.test(document.querySelector("#chatLog .msg.bot:last-child").textContent), null, { timeout: 60000 });
  const chat2 = await page.evaluate(() => { const m = document.querySelector("#chatLog .msg.bot:last-child"); return { missing: (m.querySelector(".missing") || {}).textContent, web: (m.querySelector(".web-answer") || {}).textContent, links: [...m.querySelectorAll("a")].map((a) => a.href) }; });
  console.log("CHAT 2:", JSON.stringify(chat2));
  await page.screenshot({ path: path.join(__dirname, "v2-chat.png") });
  const panel = await page.$("#chatPanel");
  await panel.screenshot({ path: path.join(__dirname, "v2-chat-panel.png") });

  console.log("PROBLEMS:", problems.length ? "\n" + problems.join("\n") : "none");
  await browser.close();
})();
