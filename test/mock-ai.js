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

function answer(system, user) {
  if (/Reply with this JSON only/.test(user)) return { ok: true };
  if (/bibliographic details/.test(user)) {
    return { title: "Daily Reading Time and Exam Scores in Secondary School Students: A Test Study", authors: ["Asha Gurung", "Bikash Thapa", "Clara Meyer"], venue: "Journal of Test Education Research", year: "2025", doc_type: "journal article" };
  }
  if (/study at a glance/.test(user)) {
    const qs = [...user.matchAll(/quote: "([^"]+)", p\.(\d+)/g)];
    const q = (i) => (qs[i] ? { quote: qs[i][1], page: +qs[i][2] } : { quote: "", page: 1 });
    return {
      question: { text: "Is daily reading time linked to exam scores?", ...q(0) },
      method: { text: "A cross-sectional survey of 240 students with 12-week reading diaries.", ...q(4) },
      finding: { text: "Students reading 30+ minutes a day scored 8.5 points higher.", ...q(1) },
      limitation: { text: "Cross-sectional design: shows a link, not a cause.", ...q(2) },
      flow: ["240 students recruited", "12-week reading diaries", "Exam scores collected", "Groups compared with ANOVA"],
    };
  }
  const fig = user.match(/Explain ((Figure|Table) \w+)/);
  if (fig) {
    const ss = sentencesWithPages(docText(user));
    return {
      what_it_shows: fig[2] === "Table" ? "The table lists the number of students, mean exam score and SD for each reading group." : "Bar chart of the mean exam score in each reading-time group: 61.2, 65.4 and 69.7.",
      how_to_read: fig[2] === "Table" ? "Each row is one reading group. n is the number of students." : "Taller bars mean higher mean scores.",
      key_findings: ss.slice(0, 2).map((x) => ({ point: x.s.slice(0, 140), quote: firstWords(x.s, 10), page: x.page })),
      main_message: "More daily reading goes with higher exam scores.",
      injection_warnings: [],
    };
  }
  const title = (user.match(/Section: "([^"]+)"/) || [])[1] || "";
  const ss = sentencesWithPages(docText(user));
  const pts = ss.slice(0, 5).map((x) => ({ point: x.s.length > 160 ? x.s.slice(0, 157) + "…" : x.s, quote: firstWords(x.s, 12), page: x.page }));
  pts.push({ point: "The authors also found that music lessons doubled reading speed.", quote: "music lessons doubled the reading speed of all students", page: 1 });
  const numS = ss.find((x) => /\d/.test(x.s));
  const numbers = numS ? [{ value: numS.s.match(/\d[\d.]*/)[0], meaning: "a number stated in this part", quote: firstWords(numS.s, 12), page: numS.page }] : [];
  const diagram = /method/i.test(title)
    ? { type: "flow", title: "How the study was done", nodes: [{ id: "a", label: "240 students, 4 schools" }, { id: "b", label: "12-week reading diary" }, { id: "c", label: "End-of-term exam scores" }, { id: "d", label: "Compare 3 groups (ANOVA)" }], edges: [{ from: "a", to: "b" }, { from: "b", to: "c" }, { from: "c", to: "d" }] }
    : /discussion/i.test(title)
      ? { type: "compare", title: "What the study can and cannot show", columns: ["Can show", "Cannot show"], rows: [{ aspect: "Design", a: "A link between reading and scores", b: "That reading causes higher scores" }] }
      : { type: "none" };
  return {
    one_line: pts[0] ? pts[0].point : "",
    key_points: pts, numbers,
    terms: [{ term: "cross-sectional", meaning: "data collected at one point in time" }],
    diagram, remember: "Reading time and scores rise together.", injection_warnings: [],
  };
}

http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "authorization, content-type");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  if (req.url === "/v1/models") { res.setHeader("Content-Type", "application/json"); return res.end(JSON.stringify({ data: [{ id: "mock-model" }] })); }
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const j = JSON.parse(body || "{}");
    fs.appendFileSync(LOG, body + "\n");
    const sys = j.messages[0].content;
    const u = j.messages[j.messages.length - 1].content;
    const userText = typeof u === "string" ? u : u.map((p) => p.text || "[image]").join("\n");
    const out = answer(sys, userText);
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ choices: [{ message: { role: "assistant", content: JSON.stringify(out) } }] }));
  });
}).listen(11434, "127.0.0.1", () => console.log("mock AI on 11434"));
