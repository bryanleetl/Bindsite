// Bindsite reminders, phone side. Talks to the small sender on Cloudflare.
(function () {
  "use strict";
  const API = window.BINDSITE_API || "https://reminders.bindsite.workers.dev";
  const KEY = "bindsite_reminders";
  const DEFAULTS = { times: ["08:30", "20:30"], days: [0, 1, 2, 3, 4, 5, 6], paused: false, on: false };
  const read = () => { try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { return Object.assign({}, DEFAULTS); } };
  const write = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} return s; };
  const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { return "UTC"; } };
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  let reg = null;
  const ready = "serviceWorker" in navigator ? navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then((r) => (reg = r)).catch(() => null) : Promise.resolve(null);

  async function api(path, body) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
    try {
      const res = await fetch(API + path, body ? { method: "POST", body: JSON.stringify(body), signal: ctl.signal, keepalive: true } : { signal: ctl.signal });
      return await res.json();
    } catch (e) { return { ok: false, offline: true, error: "Couldn't reach the reminder service. Check your connection and try again." }; }
    finally { clearTimeout(t); }
  }
  function id() { const s = read(); if (!s.id) { s.id = b64(crypto.getRandomValues(new Uint8Array(24))); write(s); } return s.id; }

  // What can this device do right now?
  function where() {
    if (ios && !installed()) return "install";
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
    if (Notification.permission === "denied") return "blocked";
    if (Notification.permission === "granted" && read().on) return "on";
    return "ready";
  }
  async function subscribe() {
    const r = reg || (await ready); if (!r) throw new Error("The app's background helper didn't start. Close the app fully and reopen it.");
    const k = await api("/vapid"); if (!k.key) throw new Error(k.error || "The reminder service didn't answer.");
    let sub = await r.pushManager.getSubscription();
    if (sub && sub.options && sub.options.applicationServerKey && b64(sub.options.applicationServerKey) !== k.key) { await sub.unsubscribe(); sub = null; }
    if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64(k.key) });
    return sub.toJSON();
  }
  // Must be called straight from a tap, or the iPhone won't show its permission box.
  async function enable() {
    const p = await Notification.requestPermission();
    if (p !== "granted") return { ok: false, denied: true, error: "Notifications weren't allowed." };
    try {
      const sub = await subscribe(), s = read();
      const out = await api("/sync", { id: id(), sub, tz: tz(), times: s.times, days: s.days, paused: false });
      if (out.ok && out.on) write(Object.assign(read(), { on: true, paused: false }));
      return out.ok ? out : { ok: false, error: out.error };
    } catch (e) { return { ok: false, error: e.message }; }
  }
  // Runs on every app open: follows your time zone, and quietly repairs a lost connection.
  const set = (patch) => { const s = read(); for (const k of ["times", "days", "paused"]) if (k in patch) s[k] = patch[k]; return write(s); };
  async function sync(patch) {
    if (patch) set(patch);
    const s = read(); if (!s.on) return { ok: true, on: false };
    if (where() !== "on") return { ok: false, blocked: true, error: "Notifications are switched off for Bindsite in your phone's settings." };
    const body = Object.assign({ id: id(), tz: tz(), times: s.times, days: s.days, paused: s.paused }, patch || {});
    let out = await api("/sync", body);
    if (out.ok && !out.on) { try { out = await api("/sync", Object.assign(body, { sub: await subscribe() })); } catch (e) { out = { ok: false, error: e.message }; } }
    return out;
  }
  const test = () => api("/test", { id: id() });
  const status = () => api("/status", { id: id() });
  async function off() { const s = read(); await api("/forget", { id: id() }); try { const r = await ready, sub = r && (await r.pushManager.getSubscription()); if (sub) await sub.unsubscribe(); } catch (e) {} write(Object.assign(s, { on: false })); return { ok: true }; }
  window.Reminders = { read, set, where, enable, sync, test, status, off, ready, ios, installed };
})();
