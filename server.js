const express = require("express"), webpush = require("web-push"), fs = require("fs"), path = require("path");
const DIR = process.env.DATA_DIR || __dirname, FILE = path.join(DIR, "data.json");
const crypto = require("crypto"), { DatabaseSync } = require("node:sqlite");
fs.mkdirSync(DIR, { recursive: true });
const sql = new DatabaseSync(path.join(DIR, "tempa.db"));
sql.exec("CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT); CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, salt TEXT, hash TEXT, token TEXT, data TEXT, rev INTEGER DEFAULT 0); CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, name TEXT, at INTEGER)");
const row = sql.prepare("SELECT v FROM kv WHERE k='push'").get();
const db = row ? JSON.parse(row.v) : fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE)) : { subs: {}, snooze: [] };
db.keys ||= webpush.generateVAPIDKeys();
const save = () => sql.prepare("INSERT OR REPLACE INTO kv VALUES('push', ?)").run(JSON.stringify(db));
save();
webpush.setVapidDetails(process.env.CONTACT || "mailto:admin@example.com", db.keys.publicKey, db.keys.privateKey);
const HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const send = (s, text) => webpush.sendNotification(s.sub, text, { TTL: 3600 }).catch(e => { if ([404, 410].includes(e.statusCode)) { delete db.subs[s.sub.endpoint]; save(); } else console.error("push", e.statusCode || e.message); });
const app = express();
app.use("/api/sync", express.json({ limit: "2mb" }));
app.use(express.json({ limit: "30kb" }));
const sha = t => crypto.createHash("sha256").update(t).digest("hex");
const tries = {}, used = {};
const count = (o, k, max, ms) => { const x = o[k] && Date.now() - o[k].t < ms ? o[k] : (o[k] = { n: 0, t: Date.now() }); return ++x.n <= max; };
app.post("/api/login", (q, r) => {
  const { name, pass, code, register } = q.body || {};
  if (!/^[a-z0-9_]{3,30}$/.test(name || "") || typeof pass !== "string" || pass.length < 8 || pass.length > 100) return r.status(400).json({ error: "Nama 3-30 huruf kecil atau angka, sandi minimal 8 karakter." });
  if (!count(tries, name, 8, 9e5)) return r.status(429).json({ error: "Terlalu banyak percobaan. Coba 15 menit lagi." });
  let u = sql.prepare("SELECT * FROM users WHERE name=?").get(name);
  if (register) {
    if (process.env.ANTHROPIC_API_KEY && !process.env.ACCESS_CODE) return r.status(403).json({ error: "Server: isi ACCESS_CODE dulu." });
    if (process.env.ACCESS_CODE && code !== process.env.ACCESS_CODE) return r.status(403).json({ error: "Kode akses salah." });
    if (u) return r.status(409).json({ error: "Nama sudah dipakai." });
    const salt = crypto.randomBytes(16).toString("hex");
    u = { name, salt, hash: crypto.scryptSync(pass, salt, 32).toString("hex") };
    sql.prepare("INSERT INTO users(name,salt,hash) VALUES(?,?,?)").run(name, salt, u.hash);
  } else if (!u || !crypto.timingSafeEqual(crypto.scryptSync(pass, u.salt, 32), Buffer.from(u.hash, "hex"))) return r.status(401).json({ error: "Nama atau sandi salah." });
  const token = crypto.randomBytes(32).toString("hex");
  sql.prepare("INSERT INTO sessions VALUES(?,?,?)").run(sha(token), name, Date.now());
  sql.prepare("DELETE FROM sessions WHERE name=? AND hash NOT IN (SELECT hash FROM sessions WHERE name=? ORDER BY at DESC, rowid DESC LIMIT 5)").run(name, name);
  r.json({ token });
});
const auth = (q, r, next) => { q.user = sql.prepare("SELECT u.* FROM users u JOIN sessions s ON s.name=u.name WHERE s.hash=?").get(sha(String(q.headers.authorization || ""))); q.user ? next() : r.status(401).json({ error: "Masuk dulu di tab Progres." }); };
app.post("/api/logout", (q, r) => { sql.prepare("DELETE FROM sessions WHERE hash=?").run(sha(String(q.headers.authorization || ""))); r.json({ ok: true }); });
app.get("/api/sync", auth, (q, r) => r.json({ rev: q.user.rev, data: JSON.parse(q.user.data || "null") }));
app.post("/api/sync", auth, (q, r) => {
  const { rev, data, force } = q.body || {};
  if (!data || typeof data.main !== "string") return r.status(400).json({ error: "Data tidak valid." });
  if (!force && rev !== q.user.rev) return r.status(409).json({ error: "Data di server lebih baru." });
  sql.prepare("UPDATE users SET data=?, rev=? WHERE name=?").run(JSON.stringify(data), q.user.rev + 1, q.user.name);
  r.json({ rev: q.user.rev + 1 });
});
const SYS = { coach: "Kamu coach pengembangan diri berbahasa Indonesia untuk orang dewasa. Singkat, jujur, satu pertanyaan per balasan, akhiri dengan langkah kecil bila sudah jelas. Bukan psikolog atau dokter. Jika ada tanda bahaya pada diri atau orang lain, hentikan coaching, minta hubungi 119 atau IGD dan orang tepercaya sekarang.", sim: "Kamu berperan sebagai lawan bicara dalam latihan obrolan sulit, berbahasa Indonesia. Pesan pertama pengguna menjelaskan situasinya. Balas sebagai tokoh itu, realistis dan singkat, tanpa menghina. Jika pengguna menulis SELESAI, keluar dari peran dan beri umpan balik. Jika ada tanda bahaya nyata, keluar dari peran dan minta hubungi 119 atau IGD dan orang tepercaya." };
app.post("/api/coach", auth, async (q, r) => {
  const { mode, messages } = q.body || {};
  if (!process.env.ANTHROPIC_API_KEY) return r.status(503).json({ error: "Coach AI belum diaktifkan di server." });
  if (!SYS[mode] || !Array.isArray(messages) || !messages.length) return r.status(400).json({ error: "Pesan tidak valid." });
  if (!count(used, q.user.name, 50, 864e5)) return r.status(429).json({ error: "Batas 50 pesan per hari tercapai." });
  try {
    let m = messages.slice(-19).map(x => ({ role: x.role === "assistant" ? "assistant" : "user", content: String(x.content).slice(0, 2000) }));
    while (m[0].role !== "user") m = m.slice(1);
    const res = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", signal: AbortSignal.timeout(30000), headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" }, body: JSON.stringify({ model: process.env.AI_MODEL || "claude-haiku-5-5", max_tokens: 600, system: SYS[mode], messages: m }) });
    if (!res.ok) throw new Error("API " + res.status);
    r.json({ text: (await res.json()).content.map(c => c.text || "").join("") });
  } catch (e) { console.error(e.message); r.status(502).json({ error: "Coach AI sedang tidak bisa dihubungi." }); }
});
app.use(express.static(path.join(__dirname, "public")));
app.get("/api/key", (q, r) => r.json({ key: db.keys.publicKey }));
app.post("/api/subscribe", (q, r) => {
  const { sub, reminders, tz, code } = q.body || {};
  if (process.env.ACCESS_CODE && code !== process.env.ACCESS_CODE) return r.status(403).json({ ok: false });
  try {
    const u = new URL(sub.endpoint);
    if (u.protocol !== "https:" || !HOSTS.test(u.hostname) || !sub.keys.auth || !sub.keys.p256dh) throw 0;
    new Intl.DateTimeFormat("en", { timeZone: tz });
    if (!db.subs[sub.endpoint] && Object.keys(db.subs).length >= 50) throw 0;
    const prev = db.subs[sub.endpoint] || {};
    db.subs[sub.endpoint] = { sub, tz, sent: prev.sent || {}, done: prev.done, reminders: reminders.slice(0, 6).map(x => ({ time: String(x.time), text: String(x.text).slice(0, 120) })) };
  } catch (e) { return r.status(400).json({ ok: false }); }
  save(); send(db.subs[sub.endpoint], "Pengingat Tempa sudah aktif."); r.json({ ok: true });
});
app.post("/api/done", (q, r) => {
  const { endpoint, date, done } = q.body || {}, s = db.subs[endpoint];
  if (!s || !Array.isArray(done)) return r.status(400).json({ ok: false });
  s.done = { date: String(date).replace(/-/g, ""), ids: done.slice(0, 40).map(String) }; save(); r.json({ ok: true });
});
app.post("/api/unsubscribe", (q, r) => { delete db.subs[q.body.endpoint]; save(); r.json({ ok: true }); });
app.post("/api/snooze", (q, r) => {
  const { endpoint, text } = q.body || {};
  if (!db.subs[endpoint] || db.snooze.length >= 100) return r.status(400).json({ ok: false });
  db.snooze.push({ endpoint, text: String(text).slice(0, 120), at: Date.now() + 9e5 }); save(); r.json({ ok: true });
});
setInterval(() => {
  for (const s of Object.values(db.subs)) {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: s.tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const now = p.hour + ":" + p.minute, date = p.year + p.month + p.day;
    if (now >= "22:00" || now < "05:00") continue;
    s.reminders.forEach((m, i) => { const id = m.time + m.text;
      if (m.time === now && s.sent[id] !== date) { s.sent[id] = date; save();
      const tag = (m.text.match(/#(\w+)/) || [])[1];
      if (!(tag && s.done && s.done.date === date && s.done.ids.includes(tag))) send(s, m.text.replace(/\s*#\w+/, "")); } });
  }
  const due = db.snooze.filter(x => x.at <= Date.now());
  if (due.length) { db.snooze = db.snooze.filter(x => !due.includes(x)); due.forEach(x => db.subs[x.endpoint] && send(db.subs[x.endpoint], x.text)); save(); }
}, 20000);
app.use((e, q, r, n) => { console.error(e.message); r.status(e.status || 500).json({ error: "Terjadi kesalahan di server." }); });
app.listen(process.env.PORT || 3000, () => console.log("Tempa jalan di http://localhost:" + (process.env.PORT || 3000)));
