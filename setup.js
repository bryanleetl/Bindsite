// Temporary set-up card, shown on the old app until the rebuilt version replaces it.
(function () {
  const R = window.Reminders, box = document.createElement("div"); let msg = "", busy = false;
  const css = document.createElement("style");
  css.textContent = "#rs{position:relative;z-index:40;background:#3a1d6e;color:#fff;padding:calc(env(safe-area-inset-top) + 20px) 20px 22px;font:700 17px/1.45 system-ui,sans-serif}#rs .in{max-width:480px;margin:0 auto}#rs img{width:64px;height:64px;border-radius:15px;display:block;margin-bottom:12px}#rs h2{font:800 24px/1.15 system-ui,sans-serif;margin:0 0 8px;letter-spacing:-.02em;color:#fff}#rs p{margin:0 0 12px;font-weight:500;color:#e6dcf8}#rs ol{margin:0 0 12px;padding-left:22px;font-weight:500;color:#e6dcf8}#rs li{margin-bottom:6px}#rs b{color:#fff}#rs button{display:block;width:100%;min-height:52px;border:0;border-radius:14px;background:#e23d76;color:#fff;font:800 18px system-ui,sans-serif;box-shadow:0 5px 0 #9c1f4d;margin:4px 0 14px}#rs button.alt{background:#ffffff22;box-shadow:0 5px 0 #00000040}#rs button:disabled{opacity:.6}#rs .m{background:#ffffff1f;border-radius:12px;padding:12px 14px;margin:0;color:#fff}";
  document.head.append(css); box.id = "rs"; document.body.prepend(box);
  const esc = (s) => String(s).replace(/[<&]/g, (c) => ({ "<": "&lt;", "&": "&amp;" }[c]));
  function draw() {
    const w = R.where(); let h = '<div class="in"><img src="icons/icon-192.png" alt="Bindsite logo">';
    if (w === "install") h += "<h2>Add Bindsite to your Home Screen</h2><p>Reminders only work from the Home Screen icon.</p><ol><li>Delete the old Bindsite icon if you have one.</li><li>In <b>Safari</b>, tap the <b>Share</b> button. You may need to tap <b>•••</b> first.</li><li>Tap <b>Add to Home Screen</b>. If you see <b>Open as Web App</b>, leave it on. Then tap <b>Add</b>.</li><li>Open Bindsite from the <b>new icon</b>.</li></ol>";
    else if (w === "unsupported") h += "<h2>Open this on your iPhone</h2><p>Go to <b>bryanleetl.github.io/Bindsite</b> in Safari. Reminders need iOS 16.4 or later.</p>";
    else if (w === "blocked") h += "<h2>Notifications are blocked</h2><p>On your iPhone, open <b>Settings</b>, then <b>Notifications</b>, then <b>Bindsite</b>, and switch on <b>Allow Notifications</b>. Then reopen Bindsite.</p>";
    else if (w === "on") h += '<h2>Reminders are on</h2><p>Every day at 8:30am and 8:30pm for now. You\'ll be able to change this in the new version.</p><button class="alt" id="rt">Send another test</button>';
    else h += '<h2>Turn on reminders</h2><p>Tap the button, then tap <b>Allow</b>. A test notification follows.</p><button id="ro">Turn on reminders</button>';
    if (msg) h += '<p class="m" role="status">' + esc(msg) + "</p>";
    box.innerHTML = h + "</div>";
    const o = box.querySelector("#ro"), t = box.querySelector("#rt");
    if (o) { o.disabled = busy; o.onclick = async () => { busy = true; o.disabled = true; const r = await R.enable(); busy = false; if (!r.ok) { msg = r.error || "Something went wrong."; return draw(); } await test(); }; }
    if (t) { t.disabled = busy; t.onclick = test; }
  }
  async function test() {
    busy = true; msg = "Sending a test…"; draw();
    const r = await R.test(); busy = false;
    msg = r.ok ? "Sent. It should arrive within a few seconds. If you don't see a banner, swipe down from the top of the screen to check your notifications." : "The test wasn't accepted: " + (r.error || (r.last && (r.last.status + " " + r.last.reason)) || "unknown problem") + ". Send this message to Claude.";
    draw();
  }
  draw(); R.sync(); document.addEventListener("visibilitychange", () => { if (!document.hidden) draw(); });
})();
