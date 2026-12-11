// Builds dist/PaperNotes.html: one self-contained file, no network needed to load it.
// Every script is inline and pinned by a SHA-256 hash in the Content-Security-Policy,
// so no other script (for example one hidden in model output) can run.
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const root = new URL(".", import.meta.url).pathname;
const nm = (p) => join(root, "node_modules", p);
const read = (p) => readFileSync(p, "utf8");

async function bundle(entry) {
  const out = await build({
    entryPoints: [join(root, entry)],
    bundle: true,
    format: "iife",
    minify: true,
    write: false,
    target: ["chrome110", "edge110"],
    logLevel: "error",
    define: { "import.meta.url": '""' },
    platform: "browser",
    external: ["module"],
  });
  return out.outputFiles[0].text;
}

const pdfJs = await bundle("src/pdf-entry.js");
const pdfWorker = await bundle("src/worker-entry.js");
const libs = [
  read(nm("roughjs/bundled/rough.js")),
  read(nm("jszip/dist/jszip.min.js")),
  read(nm("mammoth/mammoth.browser.min.js")),
  pdfJs,
];
const app = read(join(root, "src/app.js"));

// Icons from Lucide (ISC licence), kept as [tag, attributes] lists; the app draws them as inline SVG.
const ICON_NAMES = ["book-open", "compass", "library", "flask-conical", "chart-column", "messages-square", "triangle-alert", "flag", "folder-open", "pin", "notebook-pen", "image", "table", "globe", "message-circle", "target", "circle-help", "search", "chevron-down", "lightbulb", "bot", "cpu", "external-link", "file-text", "hash", "book-a", "quote", "scale", "list-checks", "clipboard-list", "chart-bar",
  "printer", "download", "rotate-ccw", "plug", "settings", "file-up", "wand-sparkles", "square", "activity", "shield-check", "layers", "files", "calculator", "sparkles", "zap", "route", "wind", "brain-circuit", "key-round"];
const icons = {};
for (const n of ICON_NAMES) {
  const svgText = read(nm(`lucide-static/icons/${n}.svg`));
  const nodes = [...svgText.matchAll(/<(path|circle|line|rect|polyline|polygon|ellipse)\s+([^>]*?)\s*\/>/g)].map(([, tag, attrText]) =>
    [tag, Object.fromEntries([...attrText.matchAll(/([a-z][a-z0-9-]*)="([^"]*)"/gi)].filter(([, k]) => /^(d|cx|cy|r|rx|ry|x|y|x1|y1|x2|y2|width|height|points)$/.test(k)).map(([, k, v]) => [k, v]))]);
  if (!nodes.length) throw new Error("missing icon " + n);
  icons[n] = nodes;
}
const iconScript = "window.__PN_ICONS=" + JSON.stringify(icons) + ";";
const css = read(join(root, "src/styles.css"));

const font = (pkg, file) =>
  readFileSync(nm(`@fontsource/${pkg}/files/${file}`)).toString("base64");
const fontFace = (family, pkg, file, weight, range) =>
  `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:swap;` +
  `src:url(data:font/woff2;base64,${font(pkg, file)}) format('woff2');unicode-range:${range};}`;
const LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const DEVA = "U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09";
const fonts = [
  fontFace("Caveat", "caveat", "caveat-latin-400-normal.woff2", 400, LATIN),
  fontFace("Caveat", "caveat", "caveat-latin-700-normal.woff2", 700, LATIN),
  fontFace("Patrick Hand", "patrick-hand", "patrick-hand-latin-400-normal.woff2", 400, LATIN),
  fontFace("Kalam", "kalam", "kalam-latin-400-normal.woff2", 400, LATIN),
  fontFace("Kalam", "kalam", "kalam-latin-700-normal.woff2", 700, LATIN),
  fontFace("Kalam", "kalam", "kalam-devanagari-400-normal.woff2", 400, DEVA),
  fontFace("Kalam", "kalam", "kalam-devanagari-700-normal.woff2", 700, DEVA),
].join("\n");

// Hosts the app may talk to. Nothing else is reachable from the page.
const CONNECT = [
  "https://generativelanguage.googleapis.com",
  "https://openrouter.ai",
  "https://api.groq.com",
  "https://api.mistral.ai",
  "https://api.cerebras.ai",
  "http://127.0.0.1:11434", "http://localhost:11434",
  "http://127.0.0.1:1234", "http://localhost:1234",
  "http://127.0.0.1:8080", "http://localhost:8080",
];

const scripts = [...libs, iconScript, app];
const sha = (s) => "'sha256-" + createHash("sha256").update(s, "utf8").digest("base64") + "'";
const csp = [
  "default-src 'none'",
  "script-src " + scripts.map(sha).join(" "),
  "style-src 'unsafe-inline'",
  "img-src blob: data:",
  "font-src data:",
  "worker-src blob:",
  "connect-src " + CONNECT.join(" "),
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join("; ");

for (const s of [...scripts, pdfWorker]) if (/<\/script/i.test(s)) throw new Error("script contains </script>");

let html = read(join(root, "src/template.html"));
html = html
  .replace("%%CSP%%", () => csp)
  .replace("%%FONTS%%", () => fonts)
  .replace("%%CSS%%", () => css)
  .replace("%%WORKER%%", () => pdfWorker)
  .replace("%%SCRIPTS%%", () => scripts.map((s) => `<script>${s}</script>`).join("\n"));

mkdirSync(join(root, "dist"), { recursive: true });
writeFileSync(join(root, "dist/PaperNotes.html"), html);
copyFileSync(join(root, "src/Start-PaperNotes.cmd"), join(root, "dist/Start-PaperNotes.cmd"));
copyFileSync(join(root, "README.txt"), join(root, "dist/README.txt"));
copyFileSync(join(root, "THIRD-PARTY-LICENSES.txt"), join(root, "dist/THIRD-PARTY-LICENSES.txt"));
console.log("Built dist/PaperNotes.html", (html.length / 1e6).toFixed(2), "MB");
