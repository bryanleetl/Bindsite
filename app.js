// Bindsite app. Lessons come from data.json (built from content/ by build.mjs). Progress stays on this device.
(function () {
"use strict";
const V = (document.currentScript.src.split("?v=")[1] || "dev");
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $("#app"), nav = $("nav"), dlg = $("#dlg"), R = window.Reminders;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const plain = (h) => { const d = new DOMParser().parseFromString(h, "text/html"); return d.body.textContent; };
const many = (n, w) => n + " " + w + (n === 1 ? "" : "s");
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ic = (d, f) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${f ? "currentColor" : "none"}" stroke="currentColor" stroke-width="${f ? 0 : 2.6}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  x: ic('<path d="M6 6l12 12M18 6L6 18"/>'), back: ic('<path d="M15 5l-7 7 7 7"/>'), go: ic('<path d="M9 5l7 7-7 7"/>'), tick: ic('<path d="M5 13l5 5 9-11"/>'),
  flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff8a1f" d="M12.6 1.5c.8 4.2 6.9 6.6 6.9 13a7.5 7.5 0 0 1-15 0c0-3.3 1.7-5.300 3.200-6.900.300 1.600 1 2.600 2 3.200.200-3.500 1.100-6.700 2.900-9.300z"/><path fill="#ffd24a" d="M12.200 11.500c.400 2 2.900 3 2.900 5.800a3.100 3.100 0 0 1-6.200 0c0-2.600 2.300-3.300 3.300-5.800z"/></svg>',
  star: ic('<path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500-5.900-3.100-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.900z"/>', 1),
  learn: ic('<path d="M12 3l7.800 4.500v9L12 21l-7.800-4.500v-9z"/><path d="M9.500 14.200c1.500 1.300 3.500 1.300 5 0M9.500 10h.01M14.500 10h.01"/>'), review: ic('<path d="M20 11a8 8 0 0 0-14.500-3.500L3.500 10M3.500 4.500V10H9M4 13a8 8 0 0 0 14.500 3.500l2-2.500M20.500 19.500V14H15"/>'),
  words: ic('<path d="M12 6.500C10 4.800 7 4.300 3.500 4.500v14c3.500-.200 6.500.300 8.500 2 2-1.700 5-2.200 8.500-2v-14C17 4.300 14 4.800 12 6.500zM12 6.500v14"/>'), me: ic('<circle cx="12" cy="8" r="4.200"/><path d="M4 20.500c1-4 4-6 8-6s7 2 8 6"/>'), bell: ic('<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.500 2 6.500H4S6 15 6 10zM10 20.500h4"/>'),
};
const ring = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#ffffff40" stroke-width="4.500"/><circle cx="12" cy="12" r="9" fill="none" stroke="#ffc62e" stroke-width="4.500" stroke-linecap="round" stroke-dasharray="${(56.5 * Math.min(1, p)).toFixed(1)} 100" transform="rotate(-90 12 12)" ${p ? "" : 'opacity="0"'}/></svg>`;

// Suggested order: mixes the sections so the week has variety. Any lesson can be opened at any time.
const ROUTE = [["druggability", "🔑"], ["whatisml", "🤖"], ["pipeline", "🛤️"], ["partner", "🤝"], ["dogma", "🧬"], ["affinity", "🧲"], ["neuralnets", "🧠"], ["genetics", "👪"], ["representations", "🔢"], ["pockets", "🕳️"], ["targetid", "🎯"], ["sequences", "🔤"], ["alphafold", "🏆"], ["roadmap", "🗺️"], ["enzymes", "✂️"], ["transformers", "👀"], ["adme", "💊"], ["hts", "🔎"], ["qsar", "📐"], ["gpcr", "📡"], ["dataproblem", "🧹"], ["genomics", "📖"], ["allocation", "⚖️"], ["medchem", "⚗️"], ["diffusion", "🌫️"], ["kinase", "⛽"], ["dmta", "🔁"], ["af2", "🧩"], ["structure", "🔬"], ["gwas", "🗻"], ["targetml", "🏹"], ["stopping", "🛑"], ["modality", "💉"], ["pkpd", "📈"], ["generative", "✨"], ["cofolding", "🪢"], ["neurons", "⚡"], ["tox", "☠️"], ["linking", "🔗"], ["affinitypred", "🤏"], ["proteinlm", "💬"], ["cnsdrugs", "🌀"], ["trials", "🧪"], ["benchmarks", "🏅"], ["compute", "🖥️"], ["channels", "🚪"], ["pain", "🩹"], ["biomarkers", "🩸"], ["isodde", "🔒"], ["reality", "🧾"], ["singlecell", "🫧"], ["partnerships", "💼"], ["nhr", "🎚️"], ["metabolic", "🍩"], ["antibodydesign", "🪝"], ["agents", "🦾"], ["regulatory", "🏛️"], ["signalnoise", "🎲"], ["immune", "🛡️"], ["board", "📊"], ["cardio", "🫀"], ["databases", "🗄️"], ["safety", "🧯"], ["cancer", "🦀"], ["immunoonc", "🥊"], ["competitors", "♟️"], ["clearance", "🚰"]];
const EMOJI = Object.fromEntries(ROUTE), GAPS = [1, 3, 10, 30, 90], KEY = "bindsite_v2", OLD_FACTS = 180;

// ---------- days ----------
const now = () => new Date();
const dstr = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const today = () => dstr(now());
const num = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const add = (s, n) => new Date((num(s) + n) * 864e5).toISOString().slice(0, 10);
const gap = (a, b) => num(b) - num(a);

// ---------- saved progress ----------
let S, D, byId = {}, Q = {}, saveBroken = false, recovered = false;
const isDay = (x) => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(num(x));
const int = (x, lo, hi, or) => (Number.isFinite(+x) && x !== null && x !== "" ? Math.max(lo, Math.min(hi, Math.round(+x))) : or);
// Everything read from storage or a backup file passes through here, so a damaged or tampered file can't break the app.
function clean(o) {
  o = o && typeof o === "object" ? o : {}; const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {}), okKey = (k) => /^[\w .\-+()/']{1,80}$/.test(k) && !["__proto__", "constructor", "prototype"].includes(k);
  const s = { v: 2, xp: int(o.xp, 0, 1e7, 0), goal: [40, 80, 150].includes(o.goal) ? o.goal : 80, days: {}, last: isDay(o.last) ? o.last : "", streak: int(o.streak, 0, 1e4, 0), best: int(o.best, 0, 1e4, 0), ice: int(o.ice, 0, 2, 0), q: {}, done: {}, at: {}, deck: {}, theme: ["auto", "light", "dark"].includes(o.theme) ? o.theme : "auto", size: [1, 1.12, 1.25].includes(o.size) ? o.size : 1, sound: !!o.sound, hi: !!o.hi, hush: isDay(o.hush) ? o.hush : "", heard: isDay(o.heard) ? o.heard : "" };
  for (const [k, v] of Object.entries(obj(o.days))) if (isDay(k)) s.days[k] = int(v, 0, 1e5, 0);
  for (const [k, v] of Object.entries(obj(o.q))) if (okKey(k) && v && isDay(v.d)) s.q[k] = { s: int(v.s, 0, GAPS.length - 1, 0), d: v.d, n: int(v.n, 1, 1e4, 1), w: int(v.w, 0, 1e4, 0) };
  for (const [k, v] of Object.entries(obj(o.done))) if (okKey(k) && v && isDay(v.d)) s.done[k] = { d: v.d, p: int(v.p, 0, 100, 0) };
  for (const [k, v] of Object.entries(obj(o.at))) if (okKey(k) && v) s.at[k] = { i: int(v.i, 0, 200, 0), len: int(v.len, 0, 200, 0), right: int(v.right, 0, 200, 0), seen: int(v.seen, 0, 200, 0), xp: int(v.xp, 0, 1e4, 0), miss: (Array.isArray(v.miss) ? v.miss : []).map((x) => int(x, 0, 200, -1)).filter((x) => x >= 0).slice(0, 50) };
  for (const [k, v] of Object.entries(obj(o.deck))) if (okKey(k) && v && isDay(v.d)) s.deck[k] = { s: int(v.s, 0, GAPS.length - 1, 0), d: v.d };
  return s;
}
function load() {
  let raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { saveBroken = true; }
  if (raw) try { S = clean(JSON.parse(raw)); return; } catch (e) { recovered = true; try { localStorage.setItem(KEY + "_broken", raw); } catch (_) {} }
  S = clean({});
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); saveBroken = false; } catch (e) { saveBroken = true; } }
// A missed day uses up a streak freeze if there is one. Otherwise the streak starts again.
function roll() {
  const t = today(); if (!S.last) return 0; const missed = gap(S.last, t) - 1; if (missed <= 0 || !S.streak) return 0;
  if (missed <= S.ice) { S.ice -= missed; S.last = add(t, -1); save(); return missed; }
  S.streak = 0; save(); return -1;
}
function practised() {
  const t = today(); roll(); if (S.last && gap(S.last, t) <= 0 && S.streak) return false;
  S.streak++; S.last = t; S.best = Math.max(S.best, S.streak); if (S.streak % 7 === 0) S.ice = Math.min(2, S.ice + 1); return true;
}
const gain = (n) => { S.xp += n; const t = today(); S.days[t] = (S.days[t] || 0) + n; };

// ---------- questions and spaced review ----------
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
function index() {
  D.lessons.forEach((l) => { byId[l.id] = l; l.e = EMOJI[l.id] || "📘"; l.col = D.units.find((u) => u.id === l.u).c; let card = null; l.s.forEach((s, i) => { if (s.k) { s.key = l.id + "." + hash(plain(s.q)); s.l = l; s.i = i; s.ref = card; Q[s.key] = s; } else card = s; }); });
  D.route = ROUTE.map(([id]) => byId[id]).filter(Boolean); D.lessons.forEach((l) => D.route.includes(l) || D.route.push(l));
}
const dueList = (day = today()) => Object.keys(S.q).filter((k) => Q[k] && S.q[k].d <= day);
function grade(key, right, guessed) {
  const t = today(), r = S.q[key], due = !r || r.d <= t; let s = r ? r.s : 0;
  if (!right) s = 0; else if (guessed) s = 0; else if (!r) s = 1; else if (due) s = Math.min(GAPS.length - 1, s + 1); else return;
  S.q[key] = { s, d: add(t, GAPS[s]), n: (r ? r.n : 0) + 1, w: (r ? r.w : 0) + (right ? 0 : 1) };
}
// Up to 12 due questions: most often missed and longest overdue first, then mixed so one lesson never bunches up.
function pickReview(keys, n = 12) {
  const t = today(), pool = shuffle(keys).sort((a, b) => (S.q[b].w - S.q[a].w) * 2 + (gap(S.q[b].d, t) - gap(S.q[a].d, t))).slice(0, n), out = [];
  while (pool.length) { const last = out.length ? Q[out[out.length - 1]].l.id : "", i = pool.findIndex((k) => Q[k].l.id !== last); out.push(pool.splice(Math.max(0, i), 1)[0]); }
  return out;
}
const isDone = (l) => !!S.done[l.id], nextUp = () => byId[Object.keys(S.at).filter((k) => byId[k]).pop()] || D.route.find((l) => !isDone(l));
const unitCount = (u) => { const ls = D.lessons.filter((l) => l.u === u.id); return [ls.filter(isDone).length, ls.length]; };
const weak = () => D.lessons.map((l) => { const r = l.s.filter((s) => s.k && S.q[s.key]).map((s) => S.q[s.key]), n = r.reduce((a, x) => a + x.n, 0), w = r.reduce((a, x) => a + x.w, 0); return { l, n, w, p: n ? w / n : 0 }; }).filter((x) => x.w >= 2 && x.p >= 0.3).sort((a, b) => b.p - a.p).slice(0, 4);

// ---------- reminders ----------
let health = null; // what the reminder sender last told us
function syncReminders() {
  if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
  R.ready.then((r) => r && r.getNotifications && r.getNotifications().then((a) => a.forEach((n) => n.close()))).catch(() => {});
  if (!R.read().on) { health = null; return Promise.resolve(); }
  const n = nextUp(), doneToday = S.last === today();
  return R.sync({ lastDay: S.last, next: n ? plain(n.t) : "", due: dueList(doneToday ? add(today(), 1) : today()).length, streak: S.streak }).then((r) => { const before = JSON.stringify(trouble()); health = r; if (r.ok) { S.heard = today(); save(); } if (JSON.stringify(trouble()) !== before && (view === "learn" || view === "reminders")) draw(true); }).catch(() => {});
}
function trouble() {
  if (!R.read().on) return null; const w = R.where();
  if (w === "blocked") return ["Reminders have stopped", "Notifications are switched off for Bindsite. On your iPhone, open Settings, then Notifications, then Bindsite, and allow them."];
  if (w !== "on") return ["Reminders have stopped", "This phone no longer allows them. Open Reminders and turn them on again."];
  if (health && health.ok && !health.on) return ["Reminders have stopped", "Your phone's link to the reminder service was lost. Open Reminders and turn them on again."];
  if (health && health.offline && navigator.onLine && S.heard && gap(S.heard, today()) >= 2) return ["The reminder service isn't answering", "Bindsite hasn't reached it since " + nice(S.heard) + ". If this message stays for another day, ask Claude to check it."];
  if (health && health.last && health.last.status && (health.last.status < 200 || health.last.status > 299)) return ["The last reminder didn't go through", "Open Reminders and send a test. If it fails, copy the message it shows to Claude."];
  return null;
}

// ---------- small helpers ----------
const say = (t) => { const l = $("#live"); l.textContent = ""; setTimeout(() => (l.textContent = t), 60); };
let toastT; function toast(t) { $(".toast")?.remove(); const d = document.createElement("div"); d.className = "toast"; d.setAttribute("role", "status"); d.textContent = t; document.body.append(d); clearTimeout(toastT); toastT = setTimeout(() => d.remove(), 3800); }
let ac; function sound(ok) { if (!S.sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); (ok ? [523, 784] : [220, 175]).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.11; o.frequency.value = f; o.type = "triangle"; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.2); }); } catch (e) {} }
const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
function confetti() {
  if (still()) return; const c = document.createElement("canvas"); c.id = "fx"; document.body.append(c); const w = (c.width = innerWidth), h = (c.height = innerHeight), x = c.getContext("2d"), cols = ["#ffc62e", "#e23d76", "#11808f", "#6b35c9", "#2f6fde"]; c.style.width = "100%"; c.style.height = "100%";
  const p = Array.from({ length: 90 }, (_, i) => ({ x: w / 2 + (Math.random() - 0.5) * 80, y: h * 0.32, a: (Math.random() - 0.5) * 11, b: -Math.random() * 11 - 3, r: Math.random() * 6, c: cols[i % 5], s: 5 + Math.random() * 7 })), t0 = performance.now();
  (function f(t) { x.clearRect(0, 0, w, h); p.forEach((q) => { q.x += q.a; q.y += q.b; q.b += 0.32; q.a *= 0.99; q.r += 0.12; x.save(); x.translate(q.x, q.y); x.rotate(q.r); x.fillStyle = q.c; x.fillRect(-q.s / 2, -q.s / 3, q.s, q.s * 0.66); x.restore(); }); if (t - t0 < 2400) requestAnimationFrame(f); else c.remove(); })(t0);
}
function look() { const d = S.theme === "dark" || (S.theme === "auto" && matchMedia("(prefers-color-scheme:dark)").matches), r = document.documentElement; r.toggleAttribute("data-dark", d); r.style.setProperty("--size", S.size); $("meta[name=theme-color]").content = d ? "#2a1454" : "#3a1d6e"; }
matchMedia("(prefers-color-scheme:dark)").addEventListener("change", () => S && look());
const rich = (h) => { const d = document.createElement("div"); d.className = "rich"; d.innerHTML = h; $$("[data-fig]", d).forEach((e) => (e.innerHTML = D.figs[e.dataset.fig] || "")); $$(".tw", d).forEach((t) => $$("th", t).length > 2 && t.classList.add("wide")); return d.outerHTML; };
function sheet(html) { hidePop(); dlg.innerHTML = `<div class="sheet stack" tabindex="-1" autofocus><button class="x" data-a="close" aria-label="Close">${I.x}</button>${html}</div>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
const closeSheet = () => dlg.open && dlg.close();
dlg.addEventListener("click", (e) => { if (e.target === dlg) closeSheet(); }); dlg.addEventListener("close", () => hidePop());

// ---------- word pop-ups ----------
let pop = null, popFor = null, pinned = false;
function hidePop() { if (pop) pop.remove(); if (popFor) { popFor.classList.remove("on"); popFor.removeAttribute("aria-describedby"); } pop = popFor = null; pinned = false; }
function showPop(el, pin) {
  const g = D.glossary[el.dataset.k]; if (!g) return; if (popFor === el && pinned && pin) return hidePop(); hidePop();
  pop = document.createElement("div"); pop.id = "pop"; pop.setAttribute("role", "tooltip"); pop.innerHTML = `<b>${g[0]}</b>${g[1]}`; popFor = el; pinned = pin; el.classList.add("on"); el.setAttribute("aria-describedby", "pop");
  if (pin) { if (!S.deck[el.dataset.k]) { S.deck[el.dataset.k] = { s: 0, d: add(today(), 1) }; save(); pop.innerHTML += "<small>Saved to your words</small>"; } say(plain(g[0] + ": " + g[1])); }
  const host = dlg.open ? dlg : document.body; host.append(pop); const r = [...el.getClientRects()][0], w = pop.offsetWidth, h = pop.offsetHeight, below = r.bottom + 8 + h < innerHeight - (session ? 90 : 10), hr = host === dlg ? dlg.getBoundingClientRect() : { left: 0, top: 0 }, sx = host === dlg ? 0 : scrollX, sy = host === dlg ? dlg.scrollTop : scrollY;
  const x = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)), y = below || r.top - h - 8 < 0 ? r.bottom + 8 : r.top - h - 8; pop.style.left = x - hr.left + sx + "px"; pop.style.top = y - hr.top + sy + "px";
}
if (matchMedia("(hover:hover)").matches) { document.addEventListener("mouseover", (e) => { const j = e.target.closest?.(".j"); if (j && !pinned) showPop(j, false); }); document.addEventListener("mouseout", (e) => { if (e.target.closest?.(".j") && !pinned) hidePop(); }); }

// ---------- screens ----------
let view = "learn", session = null, tab = "all", find = "", wordFind = "", flash = null, freshVersion = false, remMsg = "", remBusy = false;
const TABS = [["learn", "Learn"], ["review", "Review"], ["words", "Words"], ["me", "Me"]];
const header = (t, back) => `<header class="top"><div class="wrap">${back ? `<button class="back" data-a="go" data-v="${back}" aria-label="Back">${I.back}</button>` : '<img src="icons/icon-192.png" alt="">'}<h1>${t}</h1>${back ? "" : `<div class="chips"><button class="chip" data-a="streak" aria-label="${many(S.streak, "day")} streak">${I.flame}${S.streak}</button><button class="chip" data-a="goal" aria-label="${S.days[today()] || 0} of ${S.goal} points today">${ring((S.days[today()] || 0) / S.goal)}${S.days[today()] || 0}</button></div>`}</div></header>`;
function draw(keep) {
  hidePop(); $("#fx")?.remove(); const y = scrollY; document.body.classList.toggle("playing", view === "play"); nav.hidden = view === "play";
  if (view !== "play") { const d = dueList().length, cur = view === "reminders" ? "me" : view; nav.innerHTML = `<div>${TABS.map(([v, t]) => `<button data-a="go" data-v="${v}" ${cur === v ? 'aria-current="page"' : ""}>${I[v]}${t}${v === "review" && d ? `<span class="dot" aria-label="${d} due">${d > 99 ? "99+" : d}</span>` : ""}</button>`).join("")}</div>`; }
  app.innerHTML = { learn, review, words, me, reminders, play }[view](); if (view === "learn") watchUnits();
  if (keep) scrollTo(0, y); else scrollTo(0, 0);
}
function go(v, replace) {
  if (freshVersion && v !== "play") { location.hash = "#" + v; return location.reload(); }
  const h = "#" + v; try { if (location.hash !== h) history[replace ? "replaceState" : "pushState"](null, "", h); } catch (e) {} // Safari limits how often this can be called
  view = v; draw();
}
addEventListener("popstate", () => { closeSheet(); const v = location.hash.slice(1); if (view === "play" && session) leave(); view = ["learn", "review", "words", "me", "reminders"].includes(v) ? v : "learn"; draw(); });

function banners() {
  let h = ""; const t = trouble();
  if (saveBroken) h += `<div class="note bad" role="alert"><h3>Your progress isn't being saved</h3><p>This phone is refusing storage. Private browsing or a full phone can cause it. Free some space, then reopen Bindsite.</p></div>`;
  if (recovered) h += `<div class="note bad" role="alert"><h3>Your saved progress was damaged</h3><p>Bindsite had to start fresh. If you have a backup file, you can restore it from the Me tab.</p></div>`;
  if (t) h += `<div class="note bad" role="alert"><h3>${t[0]}</h3><p>${t[1]}</p><button class="btn sm bad" data-a="go" data-v="reminders">Open Reminders</button></div>`;
  else if (!R.read().on && !(S.hush && gap(S.hush, today()) < 7)) h += `<div class="note"><h3>Get a nudge at the times you choose</h3><p>Bindsite can remind you each day, even when it's closed.</p><div class="row"><button class="btn sm" data-a="go" data-v="reminders">Set up reminders</button><button class="link" data-a="hush">Not now</button></div></div>`;
  return h;
}
const nodeHtml = (l, i, next) => { const at = S.at[l.id], dn = isDone(l); return `<button class="node ${dn ? "done" : at ? "half" : ""} ${l === next ? "next" : ""}" style="--u:${l.col};--x:${[0, 12, 20, 12][i % 4]}%" data-a="lesson" data-id="${l.id}"><span class="ball" aria-hidden="true">${l.e}${dn ? `<span class="tick">${I.tick}</span>` : ""}</span><span class="grow"><b>${l.t}</b><small>${l === next ? `<span class="nx">${at ? "Carry on here" : "Up next"}</span>` : at ? "Started" : dn ? "Done, " + S.done[l.id].p + "% right" : l.min + " min"}</small></span></button>`; };
function learn() {
  const n = nextUp(), due = dueList().length, done = D.lessons.filter(isDone).length, at = n && S.at[n.id];
  const main = n ? `<span class="tag">${at ? "In progress" : done ? "Up next" : "Start here"}</span><div class="row"><span class="em" aria-hidden="true">${n.e}</span><div class="grow"><h2>${n.t}</h2><p class="soft small">${n.min} minutes · ${D.units.find((u) => u.id === n.u).t}</p></div></div><button class="btn" data-a="${at ? "resume" : "start"}" data-id="${n.id}">${at ? "Carry on" : "Start lesson"}</button>` : `<div class="row"><span class="em" aria-hidden="true">🏆</span><div class="grow"><h2>Every lesson done</h2><p class="soft">Reviews keep it all fresh from here.</p></div></div>`;
  return header("Bindsite") + `<div class="wrap">${banners()}<section class="card today">${main}${due ? `<button class="btn alt" style="margin-top:14px" data-a="review">Review ${many(due, "question")}</button>` : ""}</section>
  <h2 class="sec">All ${D.lessons.length} lessons</h2><p class="soft">Open any of them, in any order.</p><div class="row" style="margin-top:12px"><input class="search" type="search" id="find" placeholder="Search lessons" aria-label="Search lessons" value="${esc(find)}" autocomplete="off"><button class="btn alt sm" data-a="surprise" style="flex:none">Surprise me</button></div><div id="path">${path(n)}</div></div>`;
}
function path(n = nextUp()) {
  const f = find.trim().toLowerCase();
  if (f) { const hit = D.lessons.filter((l) => (l.text = l.text || plain(l.t + " " + l.why + " " + l.s.map((s) => (s.c || "") + " " + (s.h || "")).join(" ")).toLowerCase()).includes(f)).sort((a, b) => b.t.toLowerCase().includes(f) - a.t.toLowerCase().includes(f)); return `<div class="path" role="status" aria-label="${many(hit.length, "lesson")} found">${hit.map((l) => nodeHtml(l, 0, n)).join("") || '<p class="soft">No lesson mentions that. Try a shorter word.</p>'}</div>`; }
  return `<div class="jump" role="group" aria-label="Jump to a section">${D.units.map((u) => `<button data-a="jump" data-id="${u.id}" style="--u:${u.c}">${u.t}</button>`).join("")}</div>` + D.units.map((u) => { const [a, b] = unitCount(u); return `<section class="unit" id="u-${u.id}" style="--u:${u.c}"><div class="banner"><h2>${u.t}</h2><p>${u.d}</p><div class="bar" role="img" aria-label="${a} of ${b} lessons done"><i style="width:${(100 * a) / b}%"></i></div></div><div class="path">${D.lessons.filter((l) => l.u === u.id).map((l, i) => nodeHtml(l, i, n)).join("")}</div></section>`; }).join("");
}
let obs; function watchUnits() {
  if (obs) obs.disconnect(); const j = $(".jump"); if (!j || !("IntersectionObserver" in window)) return;
  obs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) $$("button", j).forEach((b) => { const on = "u-" + b.dataset.id === e.target.id; b.setAttribute("aria-current", on); if (on) j.scrollTo({ left: b.offsetLeft - 60, behavior: still() ? "auto" : "smooth" }); }); }), { rootMargin: "-90px 0px -75% 0px" }); $$(".unit").forEach((u) => obs.observe(u));
}
function lessonSheet(id) {
  const l = byId[id], qn = l.s.filter((s) => s.k).length, at = S.at[id], dn = S.done[id];
  sheet(`<span class="em" aria-hidden="true">${l.e}</span><div><h2>${l.t}</h2><p class="soft small">${l.min} minutes · ${many(qn, "question")}${dn ? " · last time " + dn.p + "% right" : ""}</p></div><p>${l.why}</p>
  ${at ? `<button class="btn" data-a="resume" data-id="${id}">Carry on</button><button class="btn alt" data-a="start" data-id="${id}">Start again</button>` : `<button class="btn" data-a="start" data-id="${id}">${dn ? "Take it again" : "Start lesson"}</button>`}<button class="btn alt" data-a="quiz" data-id="${id}">Just the questions</button>
  <details class="deep"><summary>Where the facts come from</summary><div class="rich small">${l.src.length ? `<ul>${l.src.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a></li>`).join("")}</ul>` : "<p>This lesson covers core concepts and practical judgement, so it has no single source.</p>"}<p>Last checked ${nice(D.checked)}.</p></div></details>`);
}
const nice = (d) => new Date(num(d) * 864e5).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// ---------- lesson player ----------
function begin(kind, id, resume) {
  closeSheet(); const l = id && byId[id]; let steps;
  if (kind === "lesson") steps = l.s.map((s, i) => ({ s, i })); else if (kind === "quiz") steps = l.s.filter((s) => s.k).map((s) => ({ s, i: s.i })); else steps = id2steps(id);
  session = { kind, l: kind === "review" ? null : l, steps, base: steps.length, i: 0, right: 0, seen: 0, xp: 0, miss: [], a: null };
  if (kind === "lesson") { const at = resume && S.at[id]; if (at && at.len === l.s.length) { Object.assign(session, { i: at.i, right: at.right, seen: at.seen, xp: at.xp }); session.miss = at.miss.filter((i) => l.s[i] && l.s[i].k); session.miss.forEach((i) => steps.push({ s: l.s[i], i, again: true })); } else delete S.at[id]; }
  if (!steps.length) { session = null; return toast("Nothing to practise there yet."); }
  if (session.i >= steps.length) { view = "play"; return end(); }
  setup(); go("play");
}
const id2steps = (keys) => keys.filter((k) => Q[k]).map((k) => ({ s: Q[k], i: Q[k].i }));
// session.i is how far you have got. session.peek is an earlier card being reread.
const cur = () => session.steps[session.peek ?? session.i];
function setup() {
  const c = cur(); session.a = null; if (!c || !c.s.k) return; const s = c.s, n = (x) => shuffle(x.map((_, i) => i));
  session.a = { st: "ask", order: s.k === "one" || s.k === "many" ? n(s.a) : s.k === "match" ? n(s.p) : n(s.o), pick: [], left: 0, guess: false }; if (s.k === "match") session.a.pick = s.p.map(() => null);
  if (s.k === "order") while (session.a.order.every((x, i) => x === i)) session.a.order = n(s.o);
}
function keepPlace() { if (session.kind === "lesson") { const id = session.l.id, i = session.i + (session.a && session.a.st !== "ask" ? 1 : 0); delete S.at[id]; if (i > 0) S.at[id] = { i, len: session.base, right: session.right, seen: session.seen, xp: session.xp, miss: session.miss }; } save(); }
function leave() { if (session && session.st !== "end") { keepPlace(); if (session.seen >= 5 && session.kind !== "lesson") { practised(); save(); } } session = null; syncReminders(); }
const LET = "ABCDEFGH";
function options(s, a) {
  const done = a.st !== "ask", dis = done ? "disabled" : "";
  if (s.k === "one" || s.k === "many") return `<div class="opts" role="${s.k === "one" ? "radiogroup" : "group"}" aria-labelledby="stem">${a.order.map((o, i) => { const [t, ok] = s.a[o], on = a.pick.includes(o), cl = !done ? "" : ok && (on || s.k === "one") ? "r" : on && !ok ? "w" : ok ? "r" : ""; return `<button class="opt ${cl}" role="${s.k === "one" ? "radio" : "checkbox"}" aria-checked="${on}" data-a="pick" data-o="${o}" ${dis}><i>${done && cl ? (cl === "r" ? I.tick : I.x) : LET[i]}</i><span class="grow">${t}${done && s.k === "many" ? `<em>${ok && !on ? "You missed this one. " : ""}${s.a[o][2]}</em>` : ""}</span></button>`; }).join("")}</div>`;
  if (s.k === "match") { const num = (o) => a.pick.indexOf(o); return `<div class="pairs"><div role="group" aria-label="Pick one here">${s.p.map(([l], i) => { const cl = done ? (a.pick[i] === i ? "r" : "w") : i === a.left ? "on" : ""; return `<button class="opt ${cl}" data-a="left" data-o="${i}" aria-pressed="${i === a.left && !done}" ${dis}><i>${i + 1}</i><span class="grow">${l}</span></button>`; }).join("")}</div><div role="group" aria-label="Then its match">${a.order.map((o) => { const by = num(o), cl = done ? (by === o ? "r" : "w") : ""; return `<button class="opt ${cl}" data-a="rightside" data-o="${o}" ${dis} ${by >= 0 ? `aria-label="${esc(plain(s.p[o][1]))}, matched with number ${by + 1}"` : ""}><i>${by >= 0 ? by + 1 : ""}</i><span class="grow">${s.p[o][1]}${done && by !== o ? `<em>Goes with ${o + 1}</em>` : ""}</span></button>`; }).join("")}</div></div>`; }
  return `<div class="opts">${a.order.map((o) => { const p = a.pick.indexOf(o), cl = done ? (p === o ? "r" : "w") : p >= 0 ? "on" : ""; return `<button class="opt ${cl}" data-a="seq" data-o="${o}" aria-pressed="${p >= 0}" ${dis}><i>${p >= 0 ? p + 1 : ""}</i><span class="grow">${s.o[o]}${done && p !== o ? `<em>Should be number ${o + 1}</em>` : ""}</span></button>`; }).join("")}</div>`;
}
const HINT = { one: "", many: "Pick all that apply.", match: "Tap a number on the left, then its match on the right.", order: "Tap them in order, first to last. Tap again to undo." };
const full = (s, a) => (s.k === "one" || s.k === "many" ? a.pick.length > 0 : s.k === "match" ? a.pick.every((x) => x !== null) : a.pick.length === s.o.length);
function play() {
  if (!session) return ""; if (session.st === "end") return finish();
  const c = cur(), s = c.s, a = session.a, l = s.l || session.l, pct = Math.round((100 * session.i) / session.steps.length), col = l.col;
  const bar = `<div class="pbar" style="--u:${col}"><div class="wrap"><button class="x" data-a="quit" aria-label="Leave this session">${I.x}</button><div class="bar" role="progressbar" aria-label="Progress" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.max(4, pct)}%"></i></div></div></div>`;
  if (!s.k) {
    const box = s.m === "key" ? "keycard" : s.m === "fun" ? "funcard" : "", back = prevCard() >= 0;
    return `<div class="play">${bar}<article class="wrap pbody lesson"><div class="crumb"><span aria-hidden="true">${l.e}</span>${l.t}${s.m ? `<span class="tag ${s.m}">${s.m === "key" ? "Key idea" : "Fun fact"}</span>` : ""}</div><div class="${box}"><h2 tabindex="-1" id="stem">${s.c}</h2>${rich(s.h)}</div>${s.d ? `<details class="deep"><summary>${s.d[0]}</summary>${rich(s.d[1])}</details>` : ""}</article><div class="pfoot"><div class="wrap row">${back ? `<button class="btn alt" data-a="prev" aria-label="Previous card">${I.back}</button>` : ""}<button class="btn" data-a="next">Continue</button></div></div></div>`;
  }
  const top = `<div class="crumb"><span aria-hidden="true">${l.e}</span>${l.t}${c.again ? '<span class="tag key">Second try</span>' : ""}</div><h2 class="stem" id="stem" tabindex="-1">${s.q}</h2>${HINT[s.k] ? `<p class="hint">${HINT[s.k]}</p>` : ""}`;
  let foot;
  if (a.st === "ask") foot = `<div class="pfoot"><div class="wrap"><button class="btn" data-a="check" ${full(s, a) ? "" : "disabled"}>Check</button></div></div>`;
  else {
    const ok = a.st === "right", ans = s.k === "one" ? s.a.find((x) => x[1]) : null, mine = s.k === "one" ? s.a[a.pick[0]] : null;
    const text = ok ? (s.k === "one" ? `<p>${bare(ans[2])}</p>` : "") + (s.x ? `<p>${s.x}</p>` : "") : s.k === "one" ? `<p>${mine[2]}</p><p><b>Answer: ${ans[0].replace(/\.$/, "")}.</b> ${bare(ans[2])}</p>${s.x ? `<p>${s.x}</p>` : ""}` : `<p>${s.x || ""}</p>`;
    foot = `<div class="pfoot ${ok ? "ok" : "no"}"><div class="wrap"><div class="fb"><h3>${ok ? I.tick : I.x}${ok ? shout() : "Not quite"}</h3>${text}${!ok && s.ref ? `<button class="link" data-a="reread">Read “${s.ref.c.replace(/<[^>]+>/g, "")}” again</button>` : ""}</div>${ok && !c.again ? `<div class="row"><button class="btn alt" style="flex:1" data-a="guess" aria-pressed="${a.guess}">${a.guess ? "Marked as a guess" : "I guessed"}</button><button class="btn good" style="flex:1.400" data-a="next">Continue</button></div>` : `<button class="btn ${ok ? "good" : "bad"}" data-a="next">Continue</button>`}</div></div>`;
  }
  return `<div class="play">${bar}<article class="wrap pbody">${top}${options(s, a)}</article>${foot}</div>`;
}
// The heading already says it is right, so drop an opening "Right." from the explanation.
const bare = (t) => t.replace(/^(Right|Yes|Correct|Exactly)[.,!:]\s+(\w)/, (_, w, ch) => ch.toUpperCase());
const SH = ["That's right", "Spot on", "Exactly", "You've got it", "Correct"]; const shout = () => SH[(session.right + session.i) % SH.length];
const prevCard = () => { for (let i = (session.peek ?? session.i) - 1; i >= 0; i--) if (!session.steps[i].s.k) return i; return -1; };
function redraw(focus) { const y = scrollY; app.innerHTML = play(); scrollTo(0, y); if (focus) $(focus)?.focus({ preventScroll: true }); }
function check() {
  const c = cur(), s = c.s, a = session.a; if (!full(s, a) || a.st !== "ask") return;
  const ok = s.k === "one" ? !!s.a[a.pick[0]][1] : s.k === "many" ? s.a.every((x, i) => !!x[1] === a.pick.includes(i)) : s.k === "match" ? a.pick.every((x, i) => x === i || s.p[x][1] === s.p[i][1]) : a.pick.every((x, i) => x === i);
  a.st = ok ? "right" : "wrong"; sound(ok);
  if (!c.again) { a.before = S.q[s.key] ? Object.assign({}, S.q[s.key]) : null; grade(s.key, ok, false); session.seen++; if (ok) session.right++; else { session.miss.push(c.i); session.steps.push({ s, i: c.i, again: true }); } }
  const pts = ok ? (c.again || session.kind === "review" ? 5 : 10) : 0; if (pts) { session.xp += pts; gain(pts); } keepPlace(); redraw('.pfoot [data-a="next"]'); say(ok ? "Correct" : "Not quite");
}
function next() {
  if (session.peek !== undefined) { let i = session.peek + 1; while (i < session.i && session.steps[i].s.k) i++; if (i < session.i) session.peek = i; else delete session.peek; return redrawTop(); }
  session.i++; if (session.i >= session.steps.length) return end(); setup(); keepPlace(); redrawTop();
}
function redrawTop() { app.innerHTML = play(); scrollTo(0, 0); $("#stem")?.focus({ preventScroll: true }); }
function prev() { const p = prevCard(); if (p >= 0) { session.peek = p; redrawTop(); } }
function end() {
  const e = session; e.pct = e.seen ? Math.round((100 * e.right) / e.seen) : 100; e.up = false;
  if (e.kind === "lesson" || (e.kind === "quiz" && e.pct >= 80)) { e.first = !S.done[e.l.id]; S.done[e.l.id] = { d: today(), p: e.pct }; delete S.at[e.l.id]; e.xp += 20; gain(20); }
  if (e.kind !== "review" || e.seen >= Math.min(5, e.base)) e.up = practised();
  e.st = "end"; save(); syncReminders(); app.innerHTML = play(); scrollTo(0, 0); $("h1")?.focus({ preventScroll: true }); if (e.pct >= 60) confetti();
}
function finish() {
  const e = session, n = nextUp(), missed = e.seen - e.right, due = dueList().length, short = e.kind === "quiz" && e.pct < 80, goal = S.days[today()] || 0;
  const title = e.kind === "review" ? "Review done" : short ? "Worth reading this one" : D.lessons.every(isDone) && e.first ? "You finished everything!" : "Lesson complete!";
  return `<div class="play" style="--u:${e.l ? e.l.col : "var(--fv)"}"><div class="wrap pbody done"><div class="em" aria-hidden="true">${short ? "📖" : e.kind === "review" ? "💪" : "🎉"}</div><h1 tabindex="-1">${title}</h1>${e.l && !short ? `<div class="keycard win"><span class="tag key">Take this away</span><p style="margin-top:8px">${e.l.win}</p></div>` : ""}${short ? '<p class="soft">Under 80% right, so the lesson isn\'t marked as done yet.</p>' : ""}
  <div class="tiles"><div class="tile"><b>+${e.xp}</b><span>points</span></div><div class="tile"><b>${e.right}/${e.seen}</b><span>right first time</span></div><div class="tile"><b>${S.streak}</b><span>day streak</span></div></div>
  <p>${e.up ? (S.streak % 7 === 0 ? "You earned a streak freeze. It covers a day you miss. " : "Your streak is safe for today. ") : ""}${goal >= S.goal ? "Daily goal reached." : S.goal - goal + " points to today's goal."}</p>${missed ? `<p class="soft" style="margin-top:8px">${missed === 1 ? "The question you missed comes" : "The " + missed + " questions you missed come"} back tomorrow.</p>` : ""}</div>
  <div class="pfoot"><div class="wrap stack">${short ? `<button class="btn" data-a="start" data-id="${e.l.id}">Read the lesson</button>` : due >= 5 && e.kind === "review" ? `<button class="btn" data-a="review">Review ${Math.min(12, due)} more</button>` : n ? `<button class="btn" data-a="${S.at[n.id] ? "resume" : "start"}" data-id="${n.id}">Next: ${n.t}</button>` : ""}<button class="btn alt" data-a="finish">Done for now</button></div></div></div>`;
}

// ---------- review, words ----------
function review() {
  const due = dueList(), all = Object.keys(S.q).filter((k) => Q[k]), t = today(), w = weak(), soon = [1, 2, 3, 4, 5, 6, 7].map((d) => all.filter((k) => S.q[k].d === add(t, d)).length), nextIn = soon.findIndex((x) => x);
  const main = !all.length ? '<h2>Nothing to review yet</h2><p class="soft">Finish a lesson first. Its questions then come back just before you\'d forget them.</p><button class="btn" style="margin-top:14px" data-a="go" data-v="learn">Pick a lesson</button>' : due.length ? `<h2>${many(due.length, "question")} due</h2><p class="soft">Mixed from the lessons you've done, up to 12 at a time.</p><button class="btn" style="margin-top:14px" data-a="review">Start review</button>` : `<h2>All caught up</h2><p class="soft">${nextIn >= 0 ? (nextIn ? `The next ones are due in ${nextIn + 1} days.` : `${many(soon[0], "question")} due tomorrow.`) : "Nothing is due this week."}</p><button class="btn alt" style="margin-top:14px" data-a="extra">Practise anyway</button>`;
  return header("Review") + `<div class="wrap"><section class="card today">${main}</section>${w.length ? `<h2 class="sec">Worth another look</h2><div class="list">${w.map((x) => `<button class="item" data-a="lesson" data-id="${x.l.id}"><span aria-hidden="true">${x.l.e}</span><span class="grow">${x.l.t}<small>${x.w} of ${x.n} answers missed</small></span>${I.go}</button>`).join("")}</div>` : ""}
  ${all.length ? `<h2 class="sec">How well it's sticking</h2><div class="list">${[["New or shaky", 0, 0], ["Settling in", 1, 2], ["Solid", 3, 4]].map(([l, a, b]) => { const n = all.filter((k) => S.q[k].s >= a && S.q[k].s <= b).length; return `<div class="item col"><div class="row"><span class="grow">${l}</span><span>${n}</span></div><div class="bar" style="--u:${a === 0 ? "var(--fp)" : a === 1 ? "#ffc62e" : "#15804a"}"><i style="width:${(100 * n) / all.length}%"></i></div></div>`; }).join("")}</div>` : ""}<p class="soft small" style="margin:18px 4px">Get a question right and it waits longer each time: 3 days, then 10, 30 and 90. Miss it, or say you guessed, and it's back tomorrow.</p></div>`;
}
const deckKeys = () => Object.keys(S.deck).filter((k) => D.glossary[k]), deckDue = () => deckKeys().filter((k) => S.deck[k].d <= today());
function words() {
  if (flash) { const k = flash.list[flash.i], g = D.glossary[k]; return header("Flashcards", "words") + `<div class="wrap"><p class="soft" style="margin:16px 0 12px">Card ${flash.i + 1} of ${flash.list.length}</p><button class="card flash" data-a="flip" aria-expanded="${flash.open}"><h2>${g[0]}</h2>${flash.open ? `<p>${g[1]}</p>` : '<p class="soft">Say what it means, then tap to check</p>'}</button>${flash.open ? `<div class="row" style="margin-top:18px"><button class="btn alt" data-a="card" data-ok="0">Not yet</button><button class="btn good" data-a="card" data-ok="1">Knew it</button></div>` : ""}</div>`; }
  const mine = deckKeys(), due = deckDue();
  return header("Words") + `<div class="wrap"><section class="card today">${mine.length ? `<h2>${many(mine.length, "word")} saved</h2><p class="soft">${due.length ? due.length + " ready to practise." : "None due today."}</p><button class="btn" style="margin-top:14px" data-a="flash">${due.length ? "Practise " + many(Math.min(15, due.length), "word") : "Practise anyway"}</button>` : '<h2>Your own word list</h2><p class="soft">Tap an underlined word in a lesson and it\'s saved here to practise. You can also star words below.</p>'}</section>
  <div class="row" style="margin:22px 0 0"><div class="seg grow"><button data-a="tab" data-v="all" aria-pressed="${tab === "all"}" class="grow">All ${Object.keys(D.glossary).length}</button><button data-a="tab" data-v="mine" aria-pressed="${tab === "mine"}" class="grow">Saved ${mine.length}</button></div></div><input class="search" style="margin-top:12px" type="search" id="wordfind" placeholder="Search words" aria-label="Search words" value="${esc(wordFind)}" autocomplete="off"><ul class="words" id="wordlist">${wordList()}</ul></div>`;
}
function wordList() { const f = wordFind.trim().toLowerCase(); const ks = (tab === "mine" ? deckKeys() : Object.keys(D.glossary)).filter((k) => !f || k.includes(f) || D.glossary[k][1].toLowerCase().includes(f)).sort((a, b) => (f ? b.startsWith(f) - a.startsWith(f) : 0) || a.localeCompare(b)); return ks.map((k) => `<li><div class="grow"><b>${D.glossary[k][0]}</b>${D.glossary[k][1]}</div><button class="star" data-a="star" data-k="${esc(k)}" aria-pressed="${!!S.deck[k]}" aria-label="Save ${D.glossary[k][0]}">${I.star}</button></li>`).join("") || `<li class="soft">${tab === "mine" && !f ? "No saved words yet." : "No match. Try a shorter word."}</li>`; }

// ---------- me ----------
const seg = (a, cur, opts) => `<div class="seg">${opts.map(([v, t]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join("")}</div>`;
function me() {
  const t = today(), done = D.lessons.filter(isDone).length, wk = [6, 5, 4, 3, 2, 1, 0].map((n) => add(t, -n)), mx = Math.max(S.goal, ...wk.map((d) => S.days[d] || 0)), r = R.read(), age = gap(D.checked, t);
  return header("Me") + `<div class="wrap">${age > OLD_FACTS ? `<div class="note"><h3>Some facts may be out of date</h3><p>They were last checked ${nice(D.checked)}. AI and drug approvals move fast, so ask Claude to refresh Bindsite.</p></div>` : ""}
  <div class="tiles"><div class="tile"><b>${S.streak}</b><span>day streak</span></div><div class="tile"><b>${done}/${D.lessons.length}</b><span>lessons</span></div><div class="tile"><b>${S.xp.toLocaleString("en-GB")}</b><span>points</span></div></div>
  <section class="card"><h2>This week</h2><div class="week">${wk.map((d) => { const x = S.days[d] || 0; return `<div><i class="${x >= S.goal ? "goal" : x ? "hit" : ""}" style="height:${Math.max(8, (78 * x) / mx)}px" role="img" aria-label="${x} points"></i>${"SMTWTFS"[new Date(num(d) * 864e5).getUTCDay()]}</div>`; }).join("")}</div><p class="soft small" style="margin-top:12px">Yellow days reached your goal. Best streak: ${many(S.best, "day")}. Streak freezes ready: ${S.ice}.</p></section>
  <h2 class="sec">Sections</h2><div class="list">${D.units.map((u) => { const [a, b] = unitCount(u); return `<div class="item col"><div class="row"><span class="grow">${u.t}</span><span class="soft">${a}/${b}</span></div><div class="bar" style="--u:${u.c}"><i style="width:${(100 * a) / b}%"></i></div></div>`; }).join("")}</div>
  <h2 class="sec">Settings</h2><div class="list"><button class="item" data-a="go" data-v="reminders">${I.bell}<span class="grow">Reminders<small>${r.on ? (trouble() ? "Not working, tap to fix" : r.paused ? "Paused" : r.times.map(clock).join(", ")) : "Off"}</small></span>${I.go}</button>
  <div class="item col"><span>Daily goal</span>${seg("setgoal", S.goal, [[40, "Easy 40"], [80, "Steady 80"], [150, "Keen 150"]])}</div><div class="item col"><span>Appearance</span>${seg("settheme", S.theme, [["auto", "Match phone"], ["light", "Light"], ["dark", "Dark"]])}</div><div class="item col"><span>Text size</span>${seg("setsize", S.size, [[1, "Normal"], [1.12, "Large"], [1.25, "Largest"]])}</div>
  <button class="item" role="switch" aria-checked="${S.sound}" data-a="sound"><span class="grow">Sounds</span><span class="sw"></span></button></div>
  <h2 class="sec">Your progress</h2><div class="list"><button class="item" data-a="backup"><span class="grow">Save a backup<small>Progress lives only on this phone. Deleting the icon deletes it.</small></span>${I.go}</button><button class="item" data-a="restore"><span class="grow">Restore a backup</span>${I.go}</button><button class="item" data-a="wipe"><span class="grow">Start over</span>${I.go}</button></div><input type="file" id="file" accept=".json,application/json" hidden>
  <p class="soft small" style="margin:20px 4px">Facts last checked ${nice(D.checked)}. Each lesson lists its sources. For learning only, not medical advice.<br>Version ${V}</p></div>`;
}
const clock = (t) => { const [h, m] = t.split(":").map(Number); return (h % 12 || 12) + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? "am" : "pm"); };
const ago = (ms) => new Date(ms).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
// The service wakes at every set time and stays quiet on days you've practised, so work out the next one that will really arrive.
function nextTime(r) { const d = new Date(); for (let i = S.last === today() ? 1 : 0; i < 9; i++) for (const t of [...r.times].sort()) { const [h, m] = t.split(":").map(Number), x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, h, m); if (x > d && r.days.includes(x.getDay())) return +x; } return 0; }
function reminders() {
  const w = R.where(), r = R.read(), t = trouble(), h = health || {}; let b;
  if (w === "install") b = '<section class="card today"><h2>Add Bindsite to your Home Screen</h2><p class="soft">iPhone reminders only work from the Home Screen icon.</p><ol class="steps"><li>In <b>Safari</b>, tap <b>Share</b>. You may need to tap <b>•••</b> first.</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open Bindsite from the new icon and come back to this screen.</li></ol></section>';
  else if (w === "unsupported") b = '<section class="card today"><h2>Reminders aren\'t available here</h2><p class="soft">Open Bindsite from its Home Screen icon on an iPhone with iOS 16.4 or later, or use Chrome, Edge or Safari on a computer.</p></section>';
  else if (w === "blocked") b = '<section class="card today"><h2>Notifications are blocked</h2><p class="soft">Bindsite can\'t switch this back on for you.</p><ol class="steps"><li>Open your phone\'s <b>Settings</b>.</li><li>Tap <b>Notifications</b>, then <b>Bindsite</b>.</li><li>Switch on <b>Allow Notifications</b>, then reopen Bindsite.</li></ol></section>';
  else if (w === "ready" || (t && h.ok && !h.on)) b = `<section class="card today"><h2>Turn on reminders</h2><p class="soft">Tap the button, then <b>Allow</b>. A test arrives a few seconds later.</p><button class="btn" style="margin-top:14px" data-a="ron" ${remBusy ? "disabled" : ""}>Turn on reminders</button></section>`;
  else b = `${t ? `<div class="note bad"><h3>${t[0]}</h3><p>${t[1]}</p></div>` : ""}<section class="card today"><h2>${r.paused ? "Reminders are paused" : "Reminders are on"}</h2><p class="soft">${r.paused ? "Nothing will be sent until you switch them back on." : h.next ? "Next one: " + ago(nextTime(r) || h.next) + "." + (S.last === today() ? " You've practised today, so today's are skipped." : "") : h.offline ? "Can't check the reminder service right now. You may be offline." : "Skipped on days you've already practised."}</p>${h.last ? `<p class="soft small" style="margin-top:6px">Last sent ${ago(h.last.at)}: ${h.last.status >= 200 && h.last.status < 300 ? "accepted" : "failed (" + esc(h.last.status + " " + (h.last.reason || "")) + ")"}.</p>` : ""}<button class="btn alt" style="margin-top:14px" data-a="rtest" ${remBusy ? "disabled" : ""}>Send a test now</button></section>`;
  const times = w === "install" || w === "unsupported" || w === "blocked" ? "" : `<h2 class="sec">Times</h2><div class="list">${r.times.map((x, i) => `<div class="time"><input type="time" value="${esc(x)}" data-time="${i}" aria-label="Reminder ${i + 1}">${r.times.length > 1 ? `<button class="x" data-a="rdel" data-i="${i}" aria-label="Remove ${clock(x)}">${I.x}</button>` : ""}</div>`).join("")}</div>${r.times.length < 6 ? '<button class="btn alt" style="margin-top:12px" data-a="radd">Add a time</button>' : '<p class="soft small" style="margin-top:10px">Six times is the most you can set.</p>'}
  <h2 class="sec">Days</h2><div class="days" role="group" aria-label="Days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button data-a="rday" data-d="${d}" aria-pressed="${r.days.includes(d)}" aria-label="${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d]}">${"SMTWTFS"[d]}</button>`).join("")}</div>${r.on ? `<div class="list" style="margin-top:22px"><button class="item" role="switch" aria-checked="${r.paused}" data-a="rpause"><span class="grow">Pause for now<small>Your times are kept.</small></span><span class="sw"></span></button><button class="item" data-a="roff"><span class="grow">Turn off reminders<small>Removes this phone from the reminder service.</small></span></button></div>` : ""}<p class="soft small" style="margin:18px 4px">Times follow your phone's time zone. If you've already practised that day, the reminder is skipped. The reminder service keeps your phone's notification address, time zone, chosen times, last practice day, streak, number of reviews due and next lesson title. It never gets your name.</p>`;
  return header("Reminders", "me") + `<div class="wrap">${b}${remMsg ? `<div class="note" role="status"><p>${esc(remMsg)}</p></div>` : ""}${times}</div>`;
}
const picking = () => document.activeElement && document.activeElement.dataset.time !== undefined;
let pushT, pushNow = null; function setRem(patch, now, quiet) { R.set(patch); if (!quiet) draw(true); clearTimeout(pushT); pushNow = null; if (!R.read().on) return; const send = async () => { clearTimeout(pushT); pushNow = null; const out = await R.sync({}); health = out.offline ? Object.assign({}, health, { offline: true }) : out; if (!out.ok) remMsg = "Saved on this phone, but the reminder service couldn't be reached. Bindsite tries again next time you open it."; else remMsg = ""; if (view === "reminders" && !picking()) draw(true); }; pushNow = send; pushT = setTimeout(send, now ? 0 : 900); }
// An iPhone time wheel fires a change for every turn, so a time is saved once, when the wheel closes.
function commitTime(el) { const i = +el.dataset.time, v = el.value, t = [...R.read().times], old = t[i]; if (v === old) return; if (!/^\d\d:\d\d$/.test(v)) { el.value = old; return; } if (t.includes(v)) { el.value = old; return toast("You already have a reminder at " + clock(v) + "."); } t[i] = v; setRem({ times: t }, false, true); }
async function remTest() { remBusy = true; remMsg = "Sending a test…"; draw(true); const r = await R.test(); remBusy = false; remMsg = r.ok ? "Sent. It should arrive within a few seconds. If you don't see it, swipe down from the top of the screen to check your notifications." : "The test failed: " + (r.error || (r.last && r.last.status + " " + r.last.reason) || "unknown problem") + ". Copy this message to Claude."; if (r.last) health = Object.assign({}, health, { last: r.last }); if (view === "reminders") draw(true); }

// ---------- taps ----------
const A = {
  go: (e) => { flash = null; remMsg = ""; if (e.v === "words" && view === "words") return draw(); if (e.v === "reminders") R.set({ times: [...R.read().times].sort() }); go(e.v); if (e.v === "reminders" && R.read().on) R.status().then((s) => { health = s.offline ? Object.assign({}, health, { offline: true }) : s; if (view === "reminders") draw(true); }); },
  close: closeSheet, lesson: (e) => lessonSheet(e.id), start: (e) => begin("lesson", e.id), resume: (e) => begin("lesson", e.id, true), quiz: (e) => begin("quiz", e.id),
  review: () => begin("review", pickReview(dueList())), extra: () => begin("review", pickReview(Object.keys(S.q).filter((k) => Q[k]), 10)),
  surprise: () => { const p = D.lessons.filter((l) => !isDone(l)), a = p.length ? p : D.lessons; lessonSheet(a[Math.floor(Math.random() * a.length)].id); },
  jump: (e) => $("#u-" + e.id).scrollIntoView({ behavior: still() ? "auto" : "smooth" }), hush: () => { S.hush = today(); save(); draw(true); },
  streak: () => sheet(`<span class="em" aria-hidden="true">🔥</span><h2>${S.streak ? many(S.streak, "day") + " in a row" : "Start a streak today"}</h2><p>Finish any lesson or review to count the day.</p><p class="soft">Every 7 days you earn a streak freeze, which covers a day you miss. You have ${S.ice} of 2.</p>`),
  goal: () => sheet(`<h2>${S.days[today()] || 0} of ${S.goal} points today</h2><p>A right answer is 10 points, or 5 in a review. Finishing a lesson adds 20.</p><p class="soft">You can change your daily goal in the Me tab.</p>`),
  pick: (e) => { const a = session.a, o = +e.o; if (a.st !== "ask") return; if (cur().s.k === "one") a.pick = [o]; else a.pick = a.pick.includes(o) ? a.pick.filter((x) => x !== o) : [...a.pick, o]; redraw(`[data-a="pick"][data-o="${o}"]`); },
  left: (e) => { session.a.left = +e.o; redraw(`[data-a="left"][data-o="${e.o}"]`); },
  rightside: (e) => { const a = session.a, o = +e.o, was = a.pick.indexOf(o); if (was >= 0) a.pick[was] = null; if (was !== a.left) { a.pick[a.left] = o; const n = a.pick.findIndex((x) => x === null); if (n >= 0) a.left = n; } redraw(`[data-a="rightside"][data-o="${o}"]`); },
  seq: (e) => { const a = session.a, o = +e.o; a.pick = a.pick.includes(o) ? a.pick.filter((x) => x !== o) : [...a.pick, o]; redraw(`[data-a="seq"][data-o="${o}"]`); },
  check, next, prev, guess: () => { const a = session.a, k = cur().s.key; a.guess = !a.guess; if (a.before) S.q[k] = Object.assign({}, a.before); else delete S.q[k]; grade(k, true, a.guess); save(); redraw('[data-a="guess"]'); },
  reread: () => { const r = cur().s.ref; sheet(`<h2>${r.c}</h2>${rich(r.h)}<button class="btn" data-a="close">Back to the question</button>`); },
  quit: () => { if (session.kind === "lesson" && session.i > 0) toast("Your place is saved."); leave(); if (history.length > 1 && location.hash === "#play") history.back(); else go("learn", true); },
  finish: () => { const v = session.kind === "review" ? "review" : "learn"; session = null; go(v, true); },
  flash: () => { const due = deckDue(); flash = { list: shuffle(due.length ? due : deckKeys()).slice(0, 15), i: 0, open: false }; draw(); }, flip: () => { flash.open = !flash.open; draw(true); },
  card: (e) => { const k = flash.list[flash.i], d = S.deck[k], ok = e.ok === "1"; if (d) { if (!ok) d.s = 0; else if (d.d <= today()) d.s = Math.min(GAPS.length - 1, d.s + 1); d.d = add(today(), GAPS[d.s]); } gain(ok ? 2 : 1); save(); flash.i++; flash.open = false; if (flash.i >= flash.list.length) { const n = flash.list.length; flash = null; draw(); toast(many(n, "card") + " done. Nice work."); } else draw(); },
  tab: (e) => { tab = e.v; draw(true); }, star: (e, el) => { if (S.deck[e.k]) delete S.deck[e.k]; else S.deck[e.k] = { s: 0, d: today() }; save(); el.setAttribute("aria-pressed", !!S.deck[e.k]); toast(S.deck[e.k] ? "Saved to your words" : "Removed from your words"); },
  setgoal: (e) => { S.goal = +e.v; save(); draw(true); }, settheme: (e) => { S.theme = e.v; save(); look(); draw(true); }, setsize: (e) => { S.size = +e.v; save(); look(); draw(true); }, sound: () => { S.sound = !S.sound; save(); draw(true); sound(true); },
  backup: async () => { const name = "bindsite-backup-" + today() + ".json", f = new File([JSON.stringify(S)], name, { type: "application/json" }); try { if (R.ios && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return toast("Backup ready. Choose Save to Files to keep it."); } } catch (e) { if (e.name === "AbortError") return; } const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("Backup saved to your downloads."); },
  restore: () => $("#file").click(),
  wipe: () => sheet('<h2>Start over?</h2><p>This deletes your points, streak, finished lessons and saved words from this phone. It can\'t be undone. Your reminders stay as they are.</p><button class="btn bad" data-a="wipeyes">Delete my progress</button><button class="btn alt" data-a="close">Keep it</button>'),
  wipeyes: () => { S = clean({ theme: S.theme, size: S.size, sound: S.sound, goal: S.goal, hi: true }); recovered = false; save(); closeSheet(); go("learn"); toast("Progress cleared."); },
  ron: async () => { const p = R.enable(); remBusy = true; draw(true); const r = await p; remBusy = false; if (!r.ok) { remMsg = r.denied ? "Notifications weren't allowed. Reopen Bindsite and try again, or allow them in your phone's Settings." : r.error || "Something went wrong."; return draw(true); } health = r; await remTest(); syncReminders(); },
  rtest: remTest, radd: () => { const t = R.read().times, c = ["12:30", "18:00", "07:30", "21:30", "15:00", "10:00", "08:30", "20:30"].find((x) => !t.includes(x)); setRem({ times: [...t, c].sort() }, true); }, rdel: (e) => setRem({ times: R.read().times.filter((_, i) => i !== +e.i) }, true),
  rday: (e) => { const d = +e.d, c = R.read().days, n = c.includes(d) ? c.filter((x) => x !== d) : [...c, d].sort(); if (!n.length) return toast("Keep at least one day, or use Pause."); setRem({ days: n }); }, rpause: () => setRem({ paused: !R.read().paused }, true),
  roff: async () => { remBusy = true; await R.off(); remBusy = false; health = null; remMsg = "Reminders are off."; draw(); },
};
document.addEventListener("click", (e) => { const j = e.target.closest(".j"); if (j) { e.preventDefault(); return showPop(j, true); } if (pop && !e.target.closest("#pop")) hidePop(); const b = e.target.closest("[data-a]"); if (b && !b.disabled) A[b.dataset.a](b.dataset, b); });
document.addEventListener("input", (e) => { if (e.target.id === "find") { find = e.target.value; $("#path").innerHTML = path(); watchUnits(); } else if (e.target.id === "wordfind") { wordFind = e.target.value; $("#wordlist").innerHTML = wordList(); } });
document.addEventListener("change", async (e) => {
  if (e.target.id === "file" && e.target.files[0]) { const f = e.target.files[0]; e.target.value = ""; try { if (f.size > 2e6) throw 0; const o = JSON.parse(await f.text()); if (!o || o.v !== 2 || typeof o.q !== "object") throw 0; pendingRestore = clean(o); sheet(`<h2>Restore this backup?</h2><p>It holds ${many(Object.keys(pendingRestore.done).length, "finished lesson")} and ${pendingRestore.xp.toLocaleString("en-GB")} points. It replaces what's on this phone now.</p><button class="btn" data-a="restoreyes">Restore it</button><button class="btn alt" data-a="close">Cancel</button>`); } catch (_) { toast("That isn't a Bindsite backup file. Nothing was changed."); } }
});
let pendingRestore = null; A.restoreyes = () => { S = pendingRestore; recovered = false; roll(); save(); look(); closeSheet(); go("learn"); toast("Backup restored."); };
document.addEventListener("focusout", (e) => { if (e.target.dataset.time !== undefined) commitTime(e.target); });
document.addEventListener("keydown", (e) => {
  const j = e.target.closest?.(".j"); if (j && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); return showPop(j, true); }
  if (e.key === "Escape" && pop) { hidePop(); return e.preventDefault(); } if (view !== "play" || !session || dlg.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (session.a && session.a.st === "ask" && /^[1-9]$/.test(e.key)) { const b = $$(".opts .opt")[+e.key - 1]; if (b) b.click(); } else if (e.key === "Enter" && !e.target.closest("button,summary,a")) { const b = $('.pfoot [data-a="check"]:not(:disabled), .pfoot [data-a="next"], .pfoot [data-a="start"], .pfoot [data-a="resume"]'); if (b) { e.preventDefault(); b.click(); } }
});

// ---------- opening the app ----------
let openedOn = "";
function wake() { const t = today(); if (openedOn && openedOn !== t) { roll(); if (view !== "play") draw(true); } openedOn = t; syncReminders(); if (R) R.ready.then((r) => r && r.update && r.update().catch(() => {})); }
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (picking()) commitTime(document.activeElement); if (pushNow) pushNow(); // a change made just before closing the app still gets sent
    if (session && session.st !== "end") keepPlace(); } else if (D) wake(); });
addEventListener("storage", (e) => { if (e.key === KEY && !session && D) { load(); look(); draw(true); } });
if ("serviceWorker" in navigator) { let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener("controllerchange", () => { freshVersion = had; had = true; }); }
addEventListener("error", (e) => { if (!D || !e.message) return; try { localStorage.setItem("bindsite_lasterror", new Date().toISOString() + " " + e.message); } catch (_) {} });
async function boot() {
  load(); look();
  try { const r = await fetch("data.json?v=" + V); if (!r.ok) throw 0; D = await r.json(); } catch (e) { $(".boot").innerHTML = '<img src="icons/icon-192.png" alt=""><h1>Bindsite needs a connection the first time</h1><p class="soft">After that, your lessons work offline too.</p><button class="btn" id="retry" style="max-width:260px">Try again</button>'; $("#retry").onclick = () => location.reload(); return; }
  index(); const used = roll(), v = location.hash.slice(1); view = ["learn", "review", "words", "me", "reminders"].includes(v) ? v : "learn"; if (location.search) history.replaceState(null, "", location.pathname + "#" + view); else history.replaceState(null, "", "#" + view);
  draw(); wake(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (used > 0) toast(used === 1 ? "A streak freeze covered yesterday." : "Streak freezes covered the days you missed.");
  if (!S.hi) { S.hi = true; save(); if (!recovered) sheet(`<img src="icons/icon-192.png" alt="" width="84" height="84" style="border-radius:20px"><h2>Welcome to the new Bindsite</h2><p>${D.lessons.length} short lessons, from how drugs grip proteins to running an AI research team.</p><ul class="steps"><li>Open any lesson, in any order.</li><li>Tap <span class="j" role="button" tabindex="0" data-k="druggable">underlined words</span> for a quick meaning.</li><li>Questions come back just before you'd forget them.</li></ul><button class="btn" data-a="close">Let's go</button>`); }
}
boot();
})();
