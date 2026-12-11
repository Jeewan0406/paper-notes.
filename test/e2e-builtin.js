// Checks the "AI built into this browser" path with a stand-in LanguageModel (the real one needs a strong PC).
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
(async () => {
  const browser = await chromium.launch();
  const real = await (await browser.newPage()).evaluate(async () => typeof LanguageModel === "undefined" ? "no LanguageModel" : await LanguageModel.availability({ expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] }).catch((e) => "error " + e.message));
  console.log("real built-in AI in this test browser:", real);
  const page = await browser.newPage();
  const problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  await page.addInitScript(() => {
    const calls = (window.__lmCalls = []);
    self.LanguageModel = {
      availability: async () => "available",
      create: async (opts) => ({
        prompt: async (msgs) => {
          const user = msgs.map((m) => m.content).join("\n");
          calls.push({ system: opts.initialPrompts[0].content.slice(0, 60), userLen: user.length });
          if (/Reply with this JSON only/.test(user)) return '{"ok": true}';
          if (/bibliographic/.test(user)) return '{"title":"Reading test note","authors":["A. Writer"],"venue":"","year":"2024","doc_type":"other"}';
          const doc = (user.match(/<document>\n([\s\S]*?)\n<\/document>/) || [])[1] || "";
          const sents = doc.replace(/\[\[p\.\d+\]\]/g, "").split(/(?<=\.)\s+/).filter((s) => s.split(" ").length > 6);
          if (/study at a glance/.test(user)) return '{"question":{"text":"What is the note about?","quote":"","page":1},"method":{"text":"Not stated in the notes","quote":"","page":1},"finding":{"text":"Not stated in the notes","quote":"","page":1},"limitation":{"text":"Not stated in the notes","quote":"","page":1},"flow":[]}';
          return "```json\n" + JSON.stringify({ one_line: sents[0] || "", ideas: sents.slice(0, 3).map((s, i) => ({ idea: s.split(" ").slice(0, 4).join(" "), sentences: [s, sents[i + 3] || "The text says this directly."], main: 0, bold: [s.split(" ").slice(0, 2).join(" ")], key: i === 0, quotes: [{ quote: s.split(" ").slice(0, 10).join(" "), page: 1 }] })), numbers: [], terms: [], diagram: { type: "none" }, remember: "", open_questions: [], injection_warnings: [] }) + "\n```";
        },
        destroy() {},
      }),
    };
  });
  await page.goto("file://" + path.resolve(__dirname, "../dist/PaperNotes.html"));
  await page.selectOption("#provider", "builtin");
  await page.click("#btnTest");
  await page.waitForFunction(() => /Connected|✗/.test(document.getElementById("testResult").textContent), null, { timeout: 15000 });
  console.log("test connection:", await page.textContent("#testResult"));
  const txt = path.join(__dirname, "builtin-note.txt");
  fs.writeFileSync(txt, "Reading test note\n\nDaily reading for twenty minutes was linked to better spelling in the class survey. The survey asked sixty pupils to keep a diary for four weeks. Pupils who read more also said they enjoyed school more, but the survey cannot show cause.\n");
  await page.setInputFiles("#files", [txt]);
  await page.click("#btnRun");
  await page.waitForFunction(() => /Done|Stopped/.test(document.getElementById("log").textContent) || document.querySelector("#log li.err"), null, { timeout: 60000 });
  console.log("log:", await page.$$eval("#log li", (ls) => ls.map((l) => l.textContent.replace(/^\S+ \S+\s+/, "")).join(" | ")));
  console.log("points ok:", await page.$$eval(".sheet .vmark.ok", (x) => x.length), "| key sentences:", await page.$$eval(".sheet .key-sentence", (x) => x.length), "| prompts sent to browser AI:", await page.evaluate(() => window.__lmCalls.length));
  console.log("PROBLEMS:", problems.length ? problems.join("\n") : "none");
  fs.unlinkSync(txt);
  await browser.close();
})();
