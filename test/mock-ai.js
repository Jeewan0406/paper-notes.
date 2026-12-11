// Stand-in for an OpenAI-compatible AI server, used only for testing the app.
// It builds answers from the document text it receives, plus one made-up point
// per section, so the app's quote check can be tested.
const http = require("http");
const fs = require("fs");
const LOG = __dirname + "/mock-requests.log";
fs.writeFileSync(LOG, "");

function docText(user) {
  const m = user.match(/<document>\n([\s\S]*?)\n<\/document>/);
  return m ? m[1] : "";
}
function sentencesWithPages(text) {
  const out = [];
  let page = 1;
  for (const part of text.split(/(\[\[p\.\d+\]\])/)) {
    const pm = part.match(/^\[\[p\.(\d+)\]\]$/);
    if (pm) { page = +pm[1]; continue; }
    for (const s of part.replace(/\n/g, " ").split(/(?<=[.!?])\s+/)) if (s.split(" ").length >= 8) out.push({ s: s.trim(), page });
  }
  return out;
}
const firstWords = (s, n) => s.split(/\s+/).slice(0, n).join(" ");

function chatExcerpts(user) {
  const m = user.match(/<documents>\n([\s\S]*?)\n<\/documents>/);
  const out = [];
  if (!m) return out;
  let src = 1, page = 1;
  for (const part of m[1].split(/(\[\[source \d+, p\.\d+\]\])/)) {
    const pm = part.match(/^\[\[source (\d+), p\.(\d+)\]\]$/);
    if (pm) { src = +pm[1]; page = +pm[2]; continue; }
    for (const x of part.replace(/\n/g, " ").split(/(?<=[.!?])\s+/)) if (x.split(" ").length >= 8) out.push({ s: x.trim(), src, page });
  }
  return out;
}
const boldOf = (t) => [t.split(/\s+/).slice(0, 3).join(" ")];

function answer(system, user) {
  if (/Reply with this JSON only/.test(user)) return { ok: true };
  if (/New question:/.test(user)) {
    const q = (user.match(/New question: "([^"]*)"/) || [])[1] || "";
    if (/weather|football/i.test(q)) return { answer: [], not_in_documents: "The files do not talk about this.", follow_ups: ["What was the main finding?"] };
    const ex = chatExcerpts(user).slice(0, 2);
    return {
      answer: ex.map((x, i) => ({ point: x.s.length > 170 ? x.s.slice(0, 167) + "…" : x.s, bold: boldOf(x.s), key: i === 0, source: x.src, quote: firstWords(x.s, 12), page: x.page }))
        .concat([{ point: "The study also proved that breakfast causes better marks.", bold: ["breakfast"], key: false, source: 1, quote: "breakfast causes better marks in every school we visited", page: 1 }]),
      not_in_documents: /cost|price/i.test(q) ? "The files do not give the cost." : "",
      follow_ups: ["How big was the sample?", "What are the limits of this study?"],
    };
  }
  if (/bibliographic details/.test(user)) {
    return { title: "Daily Reading Time and Exam Scores in Secondary School Students: A Test Study", authors: ["Asha Gurung", "Bikash Thapa", "Clara Meyer"], venue: "Journal of Test Education Research", year: "2025", doc_type: "journal article" };
  }
  if (/study at a glance/.test(user)) {
    const qs = [...user.matchAll(/quote: "([^"]+)", p\.(\d+)/g)];
    const q = (i) => (qs[i] ? { quote: qs[i][1], page: +qs[i][2] } : { quote: "", page: 1 });
    return {
      question: { text: "Is daily reading time linked to exam scores?", bold: ["daily reading time"], ...q(0) },
      method: { text: "A cross-sectional survey of 240 students with 12-week reading diaries.", ...q(4) },
      finding: { text: "Students reading 30+ minutes a day scored 8.5 points higher.", bold: ["8.5 points higher"], ...q(1) },
      limitation: { text: "Cross-sectional design: shows a link, not a cause.", ...q(2) },
      flow: ["240 students recruited", "12-week reading diaries", "Exam scores collected", "Groups compared with ANOVA"],
    };
  }
  const fig = user.match(/Explain ((Figure|Table) \w+)/);
  if (fig) {
    const ss = sentencesWithPages(docText(user));
    const q = (i) => (ss[i] ? [{ quote: firstWords(ss[i].s, 10), page: ss[i].page }] : []);
    const isT = fig[2] === "Table";
    return {
      what_it_shows: isT ? ["The table lists the number of students, the mean exam score and the SD for each reading group.", "There are three reading groups in the table."] : ["The bar chart shows the mean exam score in each daily reading-time group.", "There are three bars, one for each group."],
      how_to_read: isT ? ["Each row is one reading group.", "The column n is the number of students, and SD shows how spread out the scores are."] : ["Each bar is one reading-time group.", "A taller bar means a higher mean exam score."],
      data: isT
        ? [{ label: "Less than 10 min, students", value: "88", meaning: "This group had 88 students." }, { label: "30 min or more, mean score", value: "69.7", meaning: "This is the highest mean score in the table." }, { label: "30 min or more, SD", value: "8.1", meaning: "The scores in this group were the least spread out." }]
        : [{ label: "Less than 10 min", value: "61.2", meaning: "Students who read the least had the lowest mean score." }, { label: "10 to 29 min", value: "65.4", meaning: "The middle group scored in between." }, { label: "30 min or more", value: "69.7", meaning: "Students who read the most had the highest mean score." }, { label: "A made-up bar", value: "72.0", meaning: "This value is not in the paper, to test the check." }],
      ideas: [
        { idea: "Scores rise with reading time", sentences: ["The mean score rises from 61.2 in the lowest group to 69.7 in the highest group.", "The gap between the middle and lowest group is 65.4 − 61.2 = 4.2 points.", "This shows a steady rise, but it does not prove that reading causes it."], main: 0, key: true, bold: ["69.7"], quotes: q(0).concat(q(1)) },
        { idea: "A wrong sum, to test the check", sentences: ["The gap between the top and middle group is 69.7 − 65.4 = 5.3 points.", "This calculation is wrong on purpose."], main: 0, key: false, bold: [], quotes: q(1) },
      ],
      main_message: "More daily reading goes with higher exam scores.",
      injection_warnings: [],
    };
  }
  const title = (user.match(/Section: "([^"]+)"/) || [])[1] || "";
  const ss = sentencesWithPages(docText(user));
  const ideas = [];
  for (let i = 0; i < Math.min(ss.length, 8); i += 2) {
    const a = ss[i], b = ss[i + 1];
    ideas.push({ idea: firstWords(a.s, 6).replace(/[.,;:]+$/, "").replace(/(\s+(with|of|the|and|a|an|to|in|for|on|by|was|were|is|are))+$/i, ""), sentences: b ? [a.s, b.s] : [a.s, "The text states this point directly."], main: 0, bold: boldOf(a.s).concat(["not in the text"]), key: ideas.length === 1,
      quotes: [{ quote: firstWords(a.s, 12), page: a.page }].concat(b ? [{ quote: firstWords(b.s, 10), page: b.page }] : []) });
  }
  ideas.push({ idea: "Music and reading speed", sentences: ["The authors also found that **music lessons** doubled reading speed.", "This effect was the same in every school."], main: 0, bold: ["music lessons"], key: false, quotes: [{ quote: "music lessons doubled the reading speed of all students", page: 1 }] });
  const numS = ss.find((x) => /\d/.test(x.s));
  const numbers = numS ? [{ value: numS.s.match(/\d[\d.]*/)[0], label: "a number in this part", explanation: ["This number is stated in this part of the document.", "The sentence starts: " + firstWords(numS.s, 8) + "."], quote: firstWords(numS.s, 12), page: numS.page }] : [];
  const DIAGRAMS = [
    [/method/i, { type: "flow", title: "How the study was done", nodes: [{ id: "a", label: "240 students, 4 schools" }, { id: "b", label: "12-week reading diary kept by every student" }, { id: "c", label: "End-of-term exam scores" }, { id: "d", label: "Compare 3 groups (ANOVA)" }, { id: "e", label: "Adjust for parents’ education" }, { id: "f", label: "Report mean differences" }], edges: [{ from: "a", to: "b", label: "recruited into" }, { from: "b", to: "c", label: "then" }, { from: "c", to: "d", label: "analysed with" }, { from: "d", to: "e", label: "then" }, { from: "e", to: "f", label: "gives" }] }],
    [/discussion/i, { type: "compare", title: "What the study can and cannot show", columns: ["Can show", "Cannot show"], rows: [{ aspect: "Design", a: "A link between reading and scores", b: "That reading causes higher scores" }] }],
    [/intro|abstract/i, { type: "hierarchy", title: "What the report contains", nodes: [{ id: "r", label: "Global Reading Outlook" }, { id: "t", label: "Trends" }, { id: "o", label: "Outlook" }, { id: "x", label: "Annexes" }], edges: [{ from: "r", to: "t", label: "contains" }, { from: "r", to: "o", label: "contains" }, { from: "r", to: "x", label: "contains" }] }],
    [/result/i, { type: "cycle", title: "The reading habit loop", nodes: [{ id: "a", label: "More reading" }, { id: "b", label: "Better vocabulary" }, { id: "c", label: "Higher exam scores" }, { id: "d", label: "More confidence" }, { id: "e", label: "Enjoy reading more" }], edges: [{ from: "a", to: "b", label: "builds" }, { from: "b", to: "c", label: "is linked to" }, { from: "c", to: "d", label: "raises" }, { from: "d", to: "e", label: "leads to" }, { from: "e", to: "a", label: "encourages" }] }],
    [/conclusion/i, { type: "hierarchy", title: "Who should act", nodes: [{ id: "a", label: "Daily reading time" }, { id: "b", label: "Schools" }, { id: "c", label: "Parents and carers at home" }, { id: "d", label: "Libraries" }, { id: "e", label: "Reading clubs" }, { id: "f", label: "Short daily reading slots" }], edges: [{ from: "a", to: "b", label: "supported by" }, { from: "a", to: "c", label: "encouraged by" }, { from: "a", to: "d", label: "made easier by" }, { from: "b", to: "e", label: "can run" }, { from: "b", to: "f", label: "can add" }] }],
  ];
  const diagram = (DIAGRAMS.find(([rx]) => rx.test(title)) || [0, { type: "none" }])[1];
  return {
    one_line: ideas[0] ? ideas[0].sentences[0] : "",
    ideas, numbers,
    terms: [{ term: "cross-sectional", meaning: "data collected at one point in time", explained_in_document: false }, { term: "ANOVA", meaning: "a test that compares group averages", explained_in_document: true }],
    diagram, remember: "Reading time and scores rise together.", open_questions: ["Why did the authors choose 30 minutes as the cut-off?"], injection_warnings: [],
  };
}

// MOCK_STRICT_CORS=1 copies what a default Ollama install does with a page opened from a file
// (browser Origin "null"): it answers 403 and sends no cross-origin headers.
const STRICT = process.env.MOCK_STRICT_CORS === "1";
http.createServer((req, res) => {
  if (STRICT && req.headers.origin === "null") { res.writeHead(403); return res.end(); }
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "authorization, content-type");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  if (req.method === "GET" && req.url === "/") { return res.end("Ollama is running"); }
  if (req.url === "/v1/models") { res.setHeader("Content-Type", "application/json"); return res.end(JSON.stringify({ data: [{ id: "mock-model" }] })); }
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const j = JSON.parse(body || "{}");
    const native = req.url === "/api/chat";
    fs.appendFileSync(LOG, (native ? "NATIVE " : "") + body + "\n");
    const sys = j.messages[0].content;
    const u = j.messages[j.messages.length - 1].content;
    const userText = typeof u === "string" ? u : u.map((p) => p.text || "[image]").join("\n");
    const out = answer(sys, userText);
    res.setHeader("Content-Type", "application/json");
    if (native) return res.end(JSON.stringify({ model: j.model, message: { role: "assistant", content: JSON.stringify(out) }, done: true, done_reason: "stop" }));
    res.end(JSON.stringify({ choices: [{ message: { role: "assistant", content: JSON.stringify(out) }, finish_reason: "stop" }] }));
  });
}).listen(+(process.env.MOCK_PORT || 11434), "127.0.0.1", () => console.log("mock AI on " + (process.env.MOCK_PORT || 11434) + (STRICT ? " (strict cross-origin rules, like a default Ollama)" : "")));
