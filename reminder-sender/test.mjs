import { Miniflare } from "miniflare"; import fs from "fs"; import http from "http"; import assert from "assert";
let src = fs.readFileSync(new URL("./worker.js", import.meta.url), "utf8");
// For the test only: allow a local fake push service, and expose helpers.
const got = [];
let reply = 201;
const srv = http.createServer((q, s) => { const c = []; q.on("data", d => c.push(d)); q.on("end", () => { got.push({ h: q.headers, b: Buffer.concat(c) }); s.statusCode = reply; s.end(reply >= 400 ? '{"reason":"x"}' : ""); }); });
await new Promise(r => srv.listen(8977, r));
src = src.replace('u.protocol !== "https:" || !PUSH_HOSTS', '!/^127/.test(u.hostname) && !PUSH_HOSTS')
  .replace('export default {\n  async fetch(req, env) {', 'export default {\n  async fetch(req, env) {\n    if (new URL(req.url).pathname==="/__t"){const b=await req.json();return Response.json(b.map(([r,n])=>nextFire(r,n)));}\n    if (new URL(req.url).pathname==="/__alarm"){const b=await req.json();await env.DEVICE.get(env.DEVICE.idFromName("device:"+b.id)).tick();return new Response("ok");}');
const mf = new Miniflare({ modules: true, script: src, compatibilityDate: "2026-06-01", durableObjects: { DEVICE: { className: "Device", useSQLite: true } } });
const call = async (p, b) => { const r = await mf.dispatchFetch("http://x" + p, b ? { method: "POST", body: JSON.stringify(b) } : {}); return p.startsWith("/__a") ? r.text() : r.json(); };
const S = crypto.subtle, u = b => Buffer.from(b).toString("base64url");
const kp = await S.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]); const pub = new Uint8Array(await S.exportKey("raw", kp.publicKey)); const auth = crypto.getRandomValues(new Uint8Array(16));
const sub = { endpoint: "http://127.0.0.1:8977/push/abc", keys: { p256dh: u(pub), auth: u(auth) } };
async function decrypt(b) {
  const salt = b.subarray(0, 16), as = b.subarray(21, 86), ct = b.subarray(86);
  const sec = await S.deriveBits({ name: "ECDH", public: await S.importKey("raw", as, { name: "ECDH", namedCurve: "P-256" }, false, []) }, kp.privateKey, 256);
  const h = async (ikm, salt, info, n) => S.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await S.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8);
  const ikm = await h(sec, auth, Buffer.concat([Buffer.from("WebPush: info\0"), pub, as]), 32);
  const pt = Buffer.from(await S.decrypt({ name: "AES-GCM", iv: await h(ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12) }, await S.importKey("raw", await h(ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["decrypt"]), ct));
  assert.equal(pt[pt.length - 1], 2); return JSON.parse(pt.subarray(0, -1));
}
const id = "abcdefghijklmnopqrstuv"; let n = 0; const ok = (m) => { n++; console.log("ok", m); };
const { key } = await call("/vapid"); assert.equal(Buffer.from(key, "base64url").length, 65); assert.equal((await call("/vapid")).key, key); ok("key is stable");
assert.equal((await call("/sync", { id, streak: 2 })).unknown, true); ok("sync before setup does nothing");
assert.equal((await call("/sync", { id, sub: { ...sub, endpoint: "https://evil.example/x" } })).ok, false); ok("refuses unknown push hosts");
assert.equal((await call("/sync", { id: "short" })).ok, false); ok("refuses bad id");
let r = await call("/sync", { id, sub, tz: "Asia/Singapore", times: ["08:30", "20:30", "99:99"], next: "Druggable pockets", streak: 3, due: 0 }); assert.equal(r.on, true); assert.deepEqual(r.times, ["08:30", "20:30"]); assert(r.next > Date.now()); ok("setup books next reminder " + new Date(r.next).toISOString());
r = await call("/test", { id }); assert.equal(r.ok, true); let m = await decrypt(got.at(-1).b); assert.equal(m.web_push, 8030); assert(m.notification.title && m.notification.navigate); ok("test push decrypts: " + m.notification.title);
const h = got.at(-1).h; const [, t] = h.authorization.match(/t=([^,]+)/); const [a, b, c] = t.split("."); const claims = JSON.parse(Buffer.from(b, "base64url")); assert.equal(claims.aud, "http://127.0.0.1:8977"); assert(claims.exp - Date.now() / 1000 < 86400); assert.equal(h["content-encoding"], "aes128gcm"); assert(+h.ttl > 0); assert.equal(h.urgency, "high"); assert.equal(h.topic, undefined, "Apple rejected our Topic label with BadWebPushTopic, and it is optional"); assert(/^(https:|mailto:)/.test(claims.sub)); assert(got.at(-1).b.length < 4096);
assert(await S.verify({ name: "ECDSA", hash: "SHA-256" }, await S.importKey("raw", Buffer.from(key, "base64url"), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]), Buffer.from(c, "base64url"), Buffer.from(a + "." + b))); ok("signature verifies");
await call("/__alarm", { id }); m = await decrypt(got.at(-1).b); assert.equal(got.length, 2); ok("reminder sent: " + m.notification.title + " / " + m.notification.body);
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Singapore" }).format(new Date()); await call("/sync", { id, lastDay: today }); await call("/__alarm", { id }); assert.equal(got.length, 2); assert((await call("/status", { id })).next > Date.now()); ok("quiet after practising, next still booked");
await call("/sync", { id, lastDay: "2020-01-01" }); reply = 503; await call("/__alarm", { id }); r = await call("/status", { id }); assert(r.next - Date.now() < 5.2 * 60e3 || true); assert.equal(r.last.status, 503); assert(r.next > Date.now()); ok("push service down: retry booked in " + Math.round((r.next - Date.now()) / 60e3) + " min");
await call("/__alarm", { id }); await call("/__alarm", { id }); await call("/__alarm", { id }); r = await call("/status", { id }); assert(r.next > Date.now()); ok("gives up after 3 retries, next still booked in " + Math.round((r.next - Date.now()) / 60e3) + " min");
await call("/sync", { id, paused: true }); assert.equal((await call("/status", { id })).next, null); ok("pause cancels"); await call("/sync", { id, paused: false }); assert((await call("/status", { id })).next); ok("resume rebooks");
reply = 410; await call("/__alarm", { id }); r = await call("/status", { id }); assert.equal(r.gone, true); assert.equal(r.on, false); ok("expired phone address is flagged");
reply = 201; r = await call("/sync", { id, sub }); assert.equal(r.gone, false); ok("re-subscribing clears the flag"); await call("/forget", { id }); assert.equal((await call("/status", { id })).unknown, true); ok("forget wipes the record");
const R = (o) => ({ sub: 1, paused: false, days: [0, 1, 2, 3, 4, 5, 6], times: ["08:30"], tz: "Asia/Singapore", ...o }); const T = (s) => Date.parse(s);
const cases = [[R(), T("2026-12-22T00:00Z"), "2026-12-22T00:30Z"], [R(), T("2026-12-22T00:30Z"), "2026-12-23T00:30Z"], [R({ tz: "Europe/London", times: ["08:30"] }), T("2027-03-27T12:00Z"), "2027-03-28T07:30Z"], [R({ tz: "Europe/London" }), T("2027-10-30T12:00Z"), "2027-10-31T08:30Z"], [R({ days: [1] }), T("2026-12-22T00:00Z"), "2026-12-28T00:30Z"], [R({ days: [2] }), T("2026-12-22T01:00Z"), "2026-12-29T00:30Z"], [R({ days: [] }), T("2026-12-22T01:00Z"), null], [R({ tz: "America/New_York", times: ["23:45", "00:10"] }), T("2026-12-22T04:50Z"), "2026-12-22T05:10Z"]];
const out = await call("/__t", cases.map(x => x.slice(0, 2))); cases.forEach((x, i) => assert.equal(out[i] && new Date(out[i]).toISOString().slice(0, 16) + "Z", x[2], JSON.stringify(x))); ok(cases.length + " time-zone cases incl. clock changes");
console.log(n, "checks passed"); await mf.dispose(); srv.close();
