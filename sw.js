// Bindsite background helper: shows reminders and opens the app when one is tapped.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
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
