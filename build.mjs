// Turns content/*.txt into data.json and checks every quiz question for giveaways.
import fs from "fs";
import { createHash } from "crypto";
const UNITS = [
  ["mol", "Targets and molecules", "What makes a protein worth drugging, and how molecules grip it", "#d62f69"],
  ["sys", "The body's systems", "How drugs act on nerves, heart, immunity, cancer and metabolism", "#11808f"],
  ["pipe", "The discovery pipeline", "From an idea on paper to an approved medicine", "#b85a08"],
  ["bio", "Bioinformatics", "Reading sequences, genomes, single cells and the key databases", "#15804a"],
  ["ai", "AI essentials", "What machine learning can and can't do for drug discovery", "#5b3fd6"],
  ["model", "Inside the models", "Transformers, diffusion, AlphaFold, affinity, antibodies and agents", "#2f6fde"],
  ["lead", "Running an AI research team", "Roadmaps, compute, people, partners, boards and safety", "#b0318f"],
];
const errs = [], warn = [];
const esc = (s) => s.replace(/&(?!#?\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const glossary = {}, order = [];
for (const line of fs.readFileSync("content/glossary.txt", "utf8").split("\n")) { if (!line.trim() || line[0] === "#") continue; const i = line.indexOf("="); const k = line.slice(0, i).trim(), v = line.slice(i + 1).trim(); if (glossary[k.toLowerCase()]) errs.push("duplicate glossary term: " + k); glossary[k.toLowerCase()] = [k, v]; }
const used = new Set();
function inline(s, where) {
  return esc(s).replace(/\{([^{}|]+)(?:\|([^{}]+))?\}/g, (_, k, d) => { const g = glossary[k.trim().toLowerCase()]; if (!g) { errs.push(`${where}: no glossary entry for "${k}"`); return d || k; } used.add(k.trim().toLowerCase()); return `<span class="j" role="button" tabindex="0" data-k="${esc(k.trim().toLowerCase())}">${d || k}</span>`; })
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[\s(“])_(.+?)_(?=[\s).,;:?!”]|$)/g, "$1<i>$2</i>").replace(/~(\w+)~/g, "<sub>$1</sub>").replace(/\^(\S+?)\^/g, "<sup>$1</sup>");
}
const figs = (await import("./content/figures.mjs")).default, figUsed = new Set();
function block(lines, where) {
  let out = "", i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    const f = l.match(/^\[\[(F_\w+)\]\]$/); if (f) { if (!figs[f[1]]) errs.push(`${where}: missing figure ${f[1]}`); figUsed.add(f[1]); out += `<div data-fig="${f[1]}"></div>`; i++; continue; }
    if (/^- /.test(l)) { out += "<ul>"; while (i < lines.length && /^- /.test(lines[i])) out += `<li>${inline(lines[i++].slice(2), where)}</li>`; out += "</ul>"; continue; }
    if (/^\d\. /.test(l)) { out += "<ol>"; while (i < lines.length && /^\d\. /.test(lines[i])) out += `<li>${inline(lines[i++].slice(3), where)}</li>`; out += "</ol>"; continue; }
    if (/^\|/.test(l)) { const rows = []; while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++].replace(/^\||\|\s*$/g, "").split(" | ").map((c) => inline(c.trim(), where))); const [h, ...b] = rows; b.forEach((r) => r.length !== h.length && errs.push(`${where}: table row has ${r.length} cells, header has ${h.length}`)); out += `<div class="tw"><table><thead><tr>${h.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${b.map((r) => `<tr>${r.map((c, j) => `<td data-l="${h[j].replace(/<[^>]+>/g, "")}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`; continue; }
    if (/^= /.test(l)) { out += `<div class="eq">${inline(l.slice(2), where)}</div>`; i++; continue; }
    out += `<p>${inline(l, where)}</p>`; i++;
  }
  return out;
}
const plain = (s) => s.replace(/<[^>]+>/g, "").replace(/&\w+;/g, "x");
const lessons = []; const ids = new Set();
for (const [u] of UNITS) {
  const p = `content/${u}.txt`; if (!fs.existsSync(p)) { warn.push("no file for " + u); continue; }
  let L = null, cur = null; const flush = () => { if (!cur) return; const w = `${L.id}/${cur.kind === "q" ? "q:" + cur.stem.slice(0, 40) : cur.t}`; if (cur.kind === "c") { const main = cur.lines.filter((x) => !x.startsWith(">")), deep = cur.lines.filter((x) => x.startsWith(">")).map((x) => x.replace(/^> ?/, "")); const s = { c: inline(cur.t, w), h: block(main, w) }; if (cur.m) s.m = cur.m; if (deep.length) s.d = [inline(deep[0], w), block(deep.slice(1), w)]; const words = plain(s.h).split(/\s+/).length; if (words > 135) warn.push(`${w}: long card (${words} words)`); L.s.push(s); } else L.s.push(question(cur, w)); cur = null; };
  for (const raw of fs.readFileSync(p, "utf8").split("\n")) {
    const l = raw.trimEnd(); let m;
    if (l.startsWith("//")) continue;
    if ((m = l.match(/^@ (\S+) \| (.+?) \| (\d+)$/))) { flush(); L = { id: m[1], u, t: esc(m[2]), min: +m[3], s: [], src: [] }; if (ids.has(L.id)) errs.push("duplicate lesson " + L.id); ids.add(L.id); lessons.push(L); }
    else if (!L) { if (l) errs.push(p + ": text before first lesson: " + l); }
    else if ((m = l.match(/^why: (.+)/))) L.why = inline(m[1], L.id);
    else if ((m = l.match(/^win: (.+)/))) { flush(); L.win = inline(m[1], L.id); }
    else if ((m = l.match(/^src: (.+?) \| (https?:\S+)$/))) { flush(); L.src.push([esc(m[1]), m[2]]); }
    else if ((m = l.match(/^#([!?]?) (.+)/))) { flush(); cur = { kind: "c", t: m[2], m: m[1] === "!" ? "key" : m[1] === "?" ? "fun" : "", lines: [] }; }
    else if ((m = l.match(/^\?([1n=>]) (.+)/))) { flush(); cur = { kind: "q", type: m[1], stem: m[2], lines: [], ex: "" }; }
    else if (cur && cur.kind === "q" && l.startsWith("! ")) cur.ex = l.slice(2);
    else if (cur) { if (l || cur.kind === "c") cur.lines.push(l); }
    else if (l) errs.push(`${L.id}: stray line: ${l}`);
  }
  flush();
}
function question(q, w) {
  const o = { q: inline(q.stem, w), k: { 1: "one", n: "many", "=": "match", ">": "order" }[q.type] }; if (q.ex) o.x = inline(q.ex, w);
  if (q.type === "1" || q.type === "n") {
    o.a = q.lines.map((l) => { const m = l.match(/^([+-]) (.+?)(?: \| (.+))?$/); if (!m) { errs.push(`${w}: bad option "${l}"`); return ["", 0, ""]; } if (!m[3]) errs.push(`${w}: option has no feedback: "${m[2].slice(0, 40)}"`); return [inline(m[2], w), m[1] === "+" ? 1 : 0, inline(m[3] || "", w)]; });
    const right = o.a.filter((x) => x[1]).length;
    if (q.type === "1" && (right !== 1 || o.a.length < 4)) errs.push(`${w}: needs 4 options with exactly 1 right (has ${o.a.length}/${right})`);
    if (q.type === "n" && (right < 1 || right === o.a.length || o.a.length < 4)) errs.push(`${w}: pick-all needs 4+ options, some right and some wrong`);
  } else if (q.type === "=") { o.p = q.lines.map((l) => { const i = l.indexOf(" = "); if (i < 0) errs.push(`${w}: bad pair ${l}`); return [inline(l.slice(0, i), w), inline(l.slice(i + 3), w)]; }); if (o.p.length < 3) errs.push(`${w}: match needs 3+ pairs`); if (!q.ex) errs.push(`${w}: match needs an explanation`); }
  else { o.o = q.lines.map((l) => inline(l, w)); if (o.o.length < 3) errs.push(`${w}: order needs 3+ items`); if (!q.ex) errs.push(`${w}: order needs an explanation`); }
  return o;
}
// ---------- giveaway checks ----------
const ones = [], many = []; for (const L of lessons) for (const s of L.s) { if (s.k === "one") ones.push([L, s]); if (s.k === "many") many.push([L, s]); }
const len = (x) => plain(x[0]).length; let longest = 0, shortest = 0, rank = [0, 0, 0, 0];
const ABS = /\b(always|never|only|all|none|every|entirely|completely|impossible|guarantees?|cannot)\b/i, HEDGE = /\b(may|might|can|often|usually|tends?|likely|some|partly|roughly|could)\b/i; const cue = { absR: 0, absW: 0, hedR: 0, hedW: 0, r: 0, w: 0 };
for (const [L, s] of ones) {
  const n = s.a.map(len), r = s.a.findIndex((x) => x[1]), mx = Math.max(...n), mn = Math.min(...n);
  if (mx / mn > 1.5 && mx - mn > 16) errs.push(`${L.id}: option lengths too uneven (${n.join("/")}, right is #${r + 1}): ${plain(s.q).slice(0, 60)}`);
  longest += n[r] === mx ? 1 / n.filter((x) => x === mx).length : 0; shortest += n[r] === mn ? 1 / n.filter((x) => x === mn).length : 0; rank[Math.min(3, [...n].sort((a, b) => b - a).indexOf(n[r]))]++;
  s.a.forEach((x) => { const t = plain(x[0]); if (x[1]) { cue.r++; cue.absR += ABS.test(t); cue.hedR += HEDGE.test(t); } else { cue.w++; cue.absW += ABS.test(t); cue.hedW += HEDGE.test(t); } });
}
const pct = (a, b) => Math.round((100 * a) / Math.max(1, b)) + "%", N = ones.length;
const qs = lessons.flatMap((l) => l.s.filter((s) => s.k));
console.log(`${lessons.length} lessons, ${qs.length} questions (${N} pick-one, ${many.length} pick-all, ${qs.filter((q) => q.k === "match").length} match, ${qs.filter((q) => q.k === "order").length} order), ${Object.keys(glossary).length} glossary terms`);
if (N) console.log(`Always picking the longest option scores ${pct(longest, N)}, the shortest ${pct(shortest, N)} (guessing is 25%). Length rank of right answers: ${rank.join("/")}. Absolute words: right ${pct(cue.absR, cue.r)} vs wrong ${pct(cue.absW, cue.w)}. Hedging words: right ${pct(cue.hedR, cue.r)} vs wrong ${pct(cue.hedW, cue.w)}.`);
for (const L of lessons) { const c = L.s.filter((s) => s.k).length; if (c < 5) warn.push(`${L.id}: only ${c} questions`); if (!L.win || !L.why) errs.push(`${L.id}: missing why/win`); if (!L.src.length) warn.push(`${L.id}: no sources`); }
const unusedFig = Object.keys(figs).filter((f) => !figUsed.has(f)), unused = Object.keys(glossary).filter((k) => !used.has(k));
if (process.argv.includes("-v")) { console.log("unused figures:", unusedFig.join(" ")); console.log("unused terms:", unused.join("; ")); }
warn.forEach((w) => console.log("note:", w));
if (errs.length) { console.log("\nPROBLEMS\n" + errs.join("\n")); if (!process.argv.includes("--draft")) process.exit(1); }
const g = {}; for (const k in glossary) if (used.has(k)) g[k] = glossary[k].map(esc);
const f = {}; for (const k of figUsed) f[k] = figs[k];
fs.writeFileSync("data.json", JSON.stringify({ checked: "2026-12-22", units: UNITS.map(([id, t, d, c]) => ({ id, t, d, c })), lessons, glossary: g, figs: f }));
console.log("data.json", Math.round(fs.statSync("data.json").size / 1024) + " KB");
// ---------- version stamp ----------
// One version number covers every file, so a phone never mixes old and new parts of the app.
const files = ["index.html", "app.css", "app.js", "reminders.js", "data.json", "manifest.webmanifest", "fonts/nunito.woff2", "icons/icon-192.png", "icons/logo.svg"], h = createHash("sha256");
const strip = (t) => t.replace(/\?v=\w+"/g, '?v=0"').replace(/const V = "\w*"/, 'const V = "0"');
for (const n of [...files, "sw.js"]) h.update(/\.(html|js)$/.test(n) ? strip(fs.readFileSync(n, "utf8")) : fs.readFileSync(n));
const V = h.digest("hex").slice(0, 8);
fs.writeFileSync("index.html", fs.readFileSync("index.html", "utf8").replace(/\?v=\w+"/g, `?v=${V}"`));
fs.writeFileSync("sw.js", fs.readFileSync("sw.js", "utf8").replace(/const V = "\w*"/, `const V = "${V}"`).replace(/const FILES = \[.*?\]/, `const FILES = ${JSON.stringify(files.filter((n) => n !== "index.html"))}`));
console.log("version", V);
