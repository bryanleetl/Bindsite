// Bindsite reminder sender (Cloudflare Worker, free plan).
// One small stored record per phone; each wakes itself up at the next reminder time.
import { DurableObject } from "cloudflare:workers";

const APP = "https://bryanleetl.github.io";
const HOME = APP + "/Bindsite/";
const PUSH_HOSTS = [/\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];
const CORS = { "Access-Control-Allow-Origin": APP, "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", "Vary": "Origin" };
const enc = new TextEncoder();
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const EC = { name: "ECDH", namedCurve: "P-256" }, SIG = { name: "ECDSA", namedCurve: "P-256" };

// ---------- time zones ----------
export function localParts(ms, tz) {
  const p = {};
  for (const x of new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms))) p[x.type] = +x.value;
  return p;
}
export function localDay(ms, tz) { const p = localParts(ms, tz); return new Date(Date.UTC(p.year, p.month - 1, p.day)).toISOString().slice(0, 10); }
function toUtc(y, m, d, hh, mm, tz) {
  const want = Date.UTC(y, m, d, hh, mm);
  const off = (t) => { const p = localParts(t, tz); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000; };
  let t = want - off(want);
  return want - off(t);
}
export function nextFire(r, now) {
  if (r.paused || !r.sub || !r.times.length || !r.days.length) return null;
  const p = localParts(now, r.tz); let best = null;
  for (let i = 0; i <= 8; i++) {
    const d = new Date(Date.UTC(p.year, p.month - 1, p.day + i));
    if (!r.days.includes(d.getUTCDay())) continue;
    for (const s of r.times) {
      const [hh, mm] = s.split(":").map(Number);
      const t = toUtc(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), hh, mm, r.tz);
      if (t > now + 5000 && (best === null || t < best)) best = t;
    }
    if (best !== null) break;
  }
  return best;
}

// ---------- message encryption (RFC 8291) ----------
export async function encrypt(sub, text) {
  const ua = unb64(sub.keys.p256dh), auth = unb64(sub.keys.auth);
  const kp = await crypto.subtle.generateKey(EC, true, ["deriveBits"]);
  const pub = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
  const secret = await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", ua, EC, false, []) }, kp.privateKey, 256);
  const hkdf = async (ikm, salt, info, len) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), len * 8));
  const ikm = await hkdf(secret, auth, cat(enc.encode("WebPush: info\0"), ua, pub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(ikm, salt, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const iv = await hkdf(ikm, salt, enc.encode("Content-Encoding: nonce\0"), 12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]), cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), pub, ct);
}

// ---------- wording ----------
export function compose(r, today) {
  const late = localParts(Date.now(), r.tz).hour >= 17, n = r.due | 0, st = r.streak | 0;
  const opts = [];
  if (late && st > 1) opts.push(["Your " + st + "-day streak ends at midnight", "One 5-minute session keeps it going."]);
  else {
    if (n > 4) opts.push([n + " review cards are ready", "They're timed for just before you'd forget them."]);
    if (r.next) opts.push(["Up next: " + r.next, "About 5 minutes. Tap to start."], ["Five minutes of drug discovery?", "Next lesson: " + r.next + "."]);
    if (st > 1) opts.push(["Day " + (st + 1) + " is waiting", r.next ? "Next lesson: " + r.next + "." : "Keep your streak going."]);
  }
  if (!opts.length) opts.push(["Time for a quick Bindsite session", "Five minutes is enough for today."]);
  return opts[Math.floor(Date.parse(today) / 864e5) % opts.length];
}

const clean = (s, n) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").slice(0, n);
function validate(b) {
  const out = {};
  if (b.sub) {
    const u = new URL(b.sub.endpoint);
    if (u.protocol !== "https:" || !PUSH_HOSTS.some((h) => h.test(u.hostname))) throw new Error("unknown push service");
    if (unb64(b.sub.keys.p256dh).length !== 65 || unb64(b.sub.keys.auth).length !== 16) throw new Error("bad keys");
    out.sub = { endpoint: u.href, keys: { p256dh: b.sub.keys.p256dh, auth: b.sub.keys.auth } };
  }
  if (b.tz !== undefined) { new Intl.DateTimeFormat("en", { timeZone: b.tz }); out.tz = b.tz; }
  if (b.times !== undefined) out.times = [...new Set(b.times.filter((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)))].sort().slice(0, 6);
  if (b.days !== undefined) out.days = [...new Set(b.days.filter((d) => Number.isInteger(d) && d >= 0 && d < 7))];
  if (b.paused !== undefined) out.paused = !!b.paused;
  if (b.lastDay !== undefined) out.lastDay = /^\d{4}-\d\d-\d\d$/.test(b.lastDay) ? b.lastDay : "";
  if (b.next !== undefined) out.next = clean(b.next, 80);
  if (b.due !== undefined) out.due = Math.max(0, Math.min(9999, b.due | 0));
  if (b.streak !== undefined) out.streak = Math.max(0, Math.min(99999, b.streak | 0));
  return out;
}

export class Device extends DurableObject {
  // --- used only by the single "keys" record: the sender's identity, created here and never leaves Cloudflare ---
  async publicKey() {
    let k = await this.ctx.storage.get("vapid");
    if (!k) {
      const kp = await crypto.subtle.generateKey(SIG, true, ["sign", "verify"]);
      k = { pub: b64(await crypto.subtle.exportKey("raw", kp.publicKey)), jwk: await crypto.subtle.exportKey("jwk", kp.privateKey) };
      await this.ctx.storage.put("vapid", k);
    }
    return k.pub;
  }
  async token(aud) {
    const c = await this.ctx.storage.get("jwt:" + aud), now = Math.floor(Date.now() / 1000);
    if (c && c.exp - now > 3600) return c.header;
    const pub = await this.publicKey(), { jwk } = await this.ctx.storage.get("vapid"), exp = now + 12 * 3600;
    const body = b64(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" }))) + "." + b64(enc.encode(JSON.stringify({ aud, exp, sub: HOME })));
    const key = await crypto.subtle.importKey("jwk", jwk, SIG, false, ["sign"]);
    const header = "vapid t=" + body + "." + b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(body))) + ", k=" + pub;
    await this.ctx.storage.put("jwt:" + aud, { exp, header });
    return header;
  }

  // --- one record per phone ---
  async load() { return (await this.ctx.storage.get("r")) || null; }
  async view(r) { return r ? { ok: true, on: !!r.sub, gone: !!r.gone, paused: r.paused, times: r.times, days: r.days, tz: r.tz, next: r.sub ? await this.ctx.storage.getAlarm() : null, last: r.last || null } : { ok: true, on: false, unknown: true }; }
  async sync(b) {
    let patch; try { patch = validate(b); } catch (e) { return { ok: false, error: String(e.message) }; }
    const r = Object.assign({ tz: "UTC", times: ["08:30", "20:30"], days: [0, 1, 2, 3, 4, 5, 6], paused: false, lastDay: "", next: "", due: 0, streak: 0 }, await this.load());
    if (!r.sub && !patch.sub) return { ok: true, on: false, unknown: true };
    Object.assign(r, patch); if (patch.sub) r.gone = false;
    r.tries = 0;
    await this.ctx.storage.put("r", r);
    await this.schedule(r);
    return this.view(r);
  }
  async status() { return this.view(await this.load()); }
  async schedule(r) { const t = nextFire(r, Date.now()); if (t) await this.ctx.storage.setAlarm(t); else await this.ctx.storage.deleteAlarm(); }
  async forget() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); return { ok: true, on: false }; }

  async push(r, title, body, kind) {
    const url = new URL(r.sub.endpoint);
    const text = JSON.stringify({ web_push: 8030, notification: { title, body, navigate: HOME + "?from=reminder", lang: "en", silent: false, ...(kind === "test" ? {} : { app_badge: "1" }) } });
    let status = 0, reason = "";
    try {
      const auth = await this.env.DEVICE.get(this.env.DEVICE.idFromName("keys")).token(url.origin);
      const res = await fetch(r.sub.endpoint, { method: "POST", body: await encrypt(r.sub, text), headers: { Authorization: auth, "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "10800", Urgency: "high", Topic: "bindsite-" + kind } });
      status = res.status; if (!res.ok) reason = clean(await res.text(), 200);
    } catch (e) { reason = clean(e.message, 200); }
    r.last = { at: Date.now(), kind, status, reason, title };
    if (status === 404 || status === 410) { r.gone = true; delete r.sub; }
    await this.ctx.storage.put("r", r);
    return r.last;
  }
  async test() {
    const r = await this.load(); if (!r || !r.sub) return { ok: false, error: "not set up" };
    if (r.last && r.last.kind === "test" && Date.now() - r.last.at < 5000) return { ok: false, error: "wait a few seconds" };
    const last = await this.push(r, "Reminders are working", "This is what a Bindsite reminder looks like.", "test");
    return { ok: last.status >= 200 && last.status < 300, last };
  }
  async alarm() { await this.tick(); }
  async tick() {
    const r = await this.load(); if (!r || !r.sub || r.paused) return;
    const today = localDay(Date.now(), r.tz), retrying = r.tries > 0;
    await this.schedule(r);                       // book the next one first, so one failure can't stop the chain
    if (r.lastDay === today) return;              // already practised today: stay quiet
    const [title, body] = compose(r, today);
    const last = await this.push(r, title, body, "reminder");
    const ok = last.status >= 200 && last.status < 300;
    r.tries = ok || r.gone ? 0 : (retrying ? r.tries : 0) + 1;
    await this.ctx.storage.put("r", r);
    if (r.gone) await this.ctx.storage.deleteAlarm();
    else if (r.tries > 0 && r.tries <= 3) {
      const retry = Date.now() + r.tries * 5 * 60e3, next = await this.ctx.storage.getAlarm();
      if (!next || retry < next) await this.ctx.storage.setAlarm(retry);
    } else if (r.tries > 3) { r.tries = 0; await this.ctx.storage.put("r", r); }
  }
}

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    const path = new URL(req.url).pathname, dev = (n) => env.DEVICE.get(env.DEVICE.idFromName(n));
    try {
      if (path === "/") return json({ ok: true, service: "Bindsite reminders" });
      if (path === "/vapid") return json({ key: await dev("keys").publicKey() });
      if (req.method !== "POST") return json({ ok: false, error: "not found" }, 404);
      const raw = await req.text(); if (raw.length > 6000) return json({ ok: false, error: "too large" }, 413);
      const b = JSON.parse(raw);
      if (!/^[A-Za-z0-9_-]{22,64}$/.test(b.id || "")) return json({ ok: false, error: "bad id" }, 400);
      const d = dev("device:" + b.id);
      if (path === "/sync") return json(await d.sync(b));
      if (path === "/status") return json(await d.status());
      if (path === "/test") return json(await d.test());
      if (path === "/forget") return json(await d.forget());
      return json({ ok: false, error: "not found" }, 404);
    } catch (e) { return json({ ok: false, error: "server error" }, 500); }
  }
};
