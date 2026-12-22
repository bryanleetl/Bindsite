// Bindsite background helper: keeps a full copy of the app for offline use, shows reminders, and opens the app when one is tapped.
// build.mjs fills in the next two lines. Don't edit them by hand.
const V = "d64fbdee";
const FILES = ["app.css","app.js","reminders.js","data.json","manifest.webmanifest","fonts/nunito.woff2","icons/icon-192.png","icons/logo.svg"];
const CACHE = "bindsite-" + V, HOME = new URL("./", self.registration.scope).href;
// Every file must download, and the page must match this version. Otherwise the old copy stays in use and the phone tries again later.
async function install() {
  const c = await caches.open(CACHE), get = async (u) => { const r = await fetch(u + "?v=" + V, { cache: "reload" }); if (!r.ok) throw new Error(u + " " + r.status); return r; };
  const page = await get(HOME); if (!(await page.clone().text()).includes("?v=" + V)) throw new Error("page is from another version");
  await Promise.all(FILES.map(async (f) => c.put(new URL(f, HOME).href, await get(new URL(f, HOME).href))));
  await c.put(HOME, page); await self.skipWaiting();
}
self.addEventListener("install", (e) => e.waitUntil(install()));
self.addEventListener("activate", (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith("bindsite-") && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin || !u.href.startsWith(HOME) || u.pathname.endsWith("/sw.js")) return;
  const key = e.request.mode === "navigate" ? HOME : u.origin + u.pathname;
  e.respondWith(caches.open(CACHE).then((c) => c.match(key)).then((hit) => hit || fetch(e.request)));
});
self.addEventListener("push", (e) => {
  let n = {};
  try { n = e.data.json().notification || {}; } catch (_) {}
  const jobs = [self.registration.showNotification(n.title || "Time for Bindsite", { body: n.body || "Five minutes is enough for today.", icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: "bindsite", renotify: true, data: { url: n.navigate || "./" } })];
  if (n.app_badge && self.navigator.setAppBadge) jobs.push(self.navigator.setAppBadge(+n.app_badge).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((all) => {
    for (const c of all) if (c.url.startsWith(self.registration.scope) && "focus" in c) return c.focus();
    return self.clients.openWindow(url);
  }));
});
