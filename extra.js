(() => {
"use strict";
const $ = s => document.querySelector(s), KEY = "tempa_extra";
const base = { emo: [], lift: [], money: [], meal: [], start: "", pledge: "" };
let X; try { X = { ...base, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch (e) { X = { ...base }; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(X)); } catch (e) { alert("Penyimpanan penuh atau diblokir."); } };
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const day = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const card = (t, b) => `<div class="card"><h2>${t}</h2>${b}</div>`;
const inp = (id, ph, type = "text") => `<input id="${id}" type="${type}" placeholder="${ph}" aria-label="${ph}" maxlength="200">`;
const btn = (a, t, c = "") => `<button type="button" class="${c}" data-x="${a}">${t}</button>`;

$("#tabs").insertAdjacentHTML("beforeend", '<button role="tab" aria-selected="false" tabindex="-1" data-act="tab" data-p="t5" type="button">Latihan</button>');
$("#t4").insertAdjacentHTML("afterend", '<section class="pane" id="t5" role="tabpanel" hidden>' +
  card("Kendali emosi", inp("e1", "Apa yang terjadi?") + inp("e2", "Apa yang kamu rasakan?") + inp("e3", "Intensitas 1-10", "number") + inp("e4", "Fakta apa, asumsi apa?") + inp("e5", "Respons yang kamu pilih") + inp("e6", "Di mana atau dengan siapa?") + btn("emo", "Simpan") + btn("pause", "Jeda 90 detik", "alt") + '<p id="pz" aria-live="polite"></p><ul id="el"></ul><h2>Peta pemicu</h2><div id="map"></div>') +
  card("Catatan makan", inp("f1", "Apa yang kamu makan?") + btn("meal", "Simpan") + '<ul id="fl"></ul>') +
  card("Catatan latihan fisik", inp("l1", "Gerakan") + inp("l2", "Set x repetisi") + inp("l3", "Beban (kg)", "number") + btn("lift", "Simpan") + '<ul id="ll"></ul>') +
  card("Catatan uang", inp("m1", "Keterangan") + inp("m2", "Jumlah (minus untuk pengeluaran)", "number") + btn("money", "Simpan") + '<p id="ms"></p><ul id="ml"></ul>') +
  card("Rekam latihan bicara", btn("rec", "Mulai rekam") + '<audio id="au" controls hidden></audio>') + '</section>');
$("#t4").insertAdjacentHTML("afterbegin",
  card("Program 90 hari", '<p id="pg"></p><p><b id="task"></b></p>' + btn("start", "Mulai dari hari ini", "alt")) +
  card("Tinjauan 7 hari", '<div id="rv"></div>' + inp("pl", "Satu perbaikan minggu depan") + btn("pledge", "Tetapkan")) +
  card("Pengingat ke HP", '<p class="sub">Satu baris per pengingat: JJ:MM pesan. Maksimal 6, tidak dikirim pukul 22.00-05.00.</p><textarea id="rm" rows="6" aria-label="Daftar pengingat"></textarea><p class="sub">Akhiri baris dengan kode agar berhenti jika sudah dicentang: #olahraga #quran #english #speaking #skinpagi #skinmalam #postur</p>' + inp("code", "Kode akses server (jika ada)", "password") + btn("push", "Simpan dan aktifkan") + btn("off", "Matikan", "alt") + '<p id="ps" role="status"></p>') +
  card("Cadangan data latihan", btn("exp", "Ekspor", "alt") + '<input type="file" id="imp" accept=".json" aria-label="Impor data latihan">'));

const AREAS = { Fisik: ["olahraga", "tidur"], Karakter: ["quran", "jurnal", "english", "speaking", "solving"], Penampilan: ["skinpagi", "skinmalam", "rambut", "postur"] };
function render() {
  const li = (a, f) => a.slice(0, 5).map(x => "<li>" + f(x) + "</li>").join("");
  $("#el").innerHTML = li(X.emo, x => esc(`${x.d}: ${x.a} (${x.b}, ${x.c}/10). Respons: ${x.e}`));
  $("#ll").innerHTML = li(X.lift, x => esc(`${x.d}: ${x.a}, ${x.b}, ${x.c || 0} kg`));
  $("#ml").innerHTML = li(X.money, x => esc(`${x.d}: ${x.a} ${(+x.b).toLocaleString("id-ID")}`));
  $("#ms").textContent = "Saldo tercatat: Rp" + X.money.reduce((s, x) => s + (+x.b || 0), 0).toLocaleString("id-ID");
  const n = X.start ? Math.floor((new Date(day(new Date())) - new Date(X.start)) / 864e5) + 1 : 0;
  $("#pg").textContent = !n ? "Belum dimulai." : n > 90 ? "Program 90 hari selesai." : `Hari ${n} dari 90. Fase ${n <= 30 ? "1: bangun dasar" : n <= 60 ? "2: tambah beban" : "3: pertahankan"}.`;
  let days = {}; try { days = JSON.parse(localStorage.getItem("upgradediri") || "{}").days || {}; } catch (e) {}
  const week = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return day(d); });
  const rows = Object.entries(AREAS).map(([k, ids]) => [k, Math.round(week.reduce((s, d) => s + ids.filter(i => (days[d] || []).includes(i)).length, 0) / (ids.length * 7) * 100)]);
  rows.unshift(["Emosi", Math.round(week.filter(d => X.emo.some(x => x.d === d)).length / 7 * 100)]);
  const low = rows.reduce((a, b) => b[1] < a[1] ? b : a);
  $("#rv").innerHTML = rows.map(([k, p]) => `<p>${k}: ${p}%<span class="bar" style="display:block"><i style="width:${p}%"></i></span></p>`).join("") + `<p><b>Paling perlu dibenahi: ${low[0]}.</b></p>`;
  $("#pl").value = X.pledge;
  $("#fl").innerHTML = li(X.meal || [], x => esc(`${x.d}: ${x.a}`));
  const top = f => Object.entries(X.emo.reduce((o, x) => { const k = (x[f] || "").toLowerCase(); if (k) (o[k] ||= []).push(+x.c || 0); return o; }, {})).sort((a, b) => b[1].length - a[1].length).slice(0, 3)
    .map(([k, v]) => `<li>${esc(k)}: ${v.length} kali, rata-rata ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)}/10</li>`).join("");
  $("#map").innerHTML = "Perasaan<ul>" + top("b") + "</ul>Tempat atau orang<ul>" + top("g") + "</ul>Intensitas 7 hari" + week.slice().reverse().map(d => { const v = X.emo.filter(x => x.d === d), m = v.length ? v.reduce((s, x) => s + (+x.c || 0), 0) / v.length : 0; return `<div class="sub">${d.slice(5)} ${m ? m.toFixed(1) : "-"}<span class="bar" style="display:block"><i style="width:${Math.min(m * 10, 100)}%"></i></span></div>`; }).join("");
  $("#task").textContent = n >= 1 && n <= 90 ? "Latihan hari ini: " + TASKS[Math.ceil(n / 30) - 1][(n - 1) % 7] : "";
}
const DEF = "17:00 Waktunya latihan fisik #olahraga\n05:30 Mulai pagi: perawatan dan rencana hari ini\n12:00 Cek emosi dan minum air\n21:00 Perawatan malam dan tinjau hari ini";
let rec;
const TASKS = [
  ["Jalan cepat 20 menit", "Catat 2 emosi beserta pemicunya", "Rapikan kamar 15 menit", "Bicara 2 menit, rekam", "Tidur sebelum 22.30", "Dengarkan orang tanpa memotong", "Tinjau minggu ini"],
  ["Latihan kekuatan: squat, push-up, plank 3 set", "Jeda 90 detik sebelum membalas hal yang memancing", "Catat semua pengeluaran", "Presentasi 3 menit, rekam", "Siapkan pakaian untuk seminggu", "Mulai satu obrolan yang selama ini ditunda", "Tinjau dan tambah target"],
  ["Latihan kekuatan, tambah 1 set", "Minta masukan jujur dari orang tepercaya", "Selesaikan satu tugas tertunda", "Jelaskan isi satu jurnal dalam 3 menit", "Rawat diri: rambut, kuku, sepatu", "Bantu seseorang tanpa diminta", "Tulis standar yang akan dipertahankan"]];
async function sync() {
  try {
    const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (!s) return;
    const d = day(new Date()); await api("done", { endpoint: s.endpoint, date: d, done: (JSON.parse(localStorage.getItem("upgradediri") || "{}").days || {})[d] || [] });
  } catch (e) {}
}
document.addEventListener("click", e => { if (e.target.closest('[data-act="tog"]')) setTimeout(sync, 300); });
const b64 = s => Uint8Array.from(atob((s + "=".repeat((4 - s.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
async function api(path, body) {
  const r = await fetch("api/" + path, body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("Server menolak (" + r.status + ")");
  return r.json();
}
const act = {
  emo() { const v = i => $("#e" + i).value.trim(); if (!v(1) || !v(2)) return; X.emo.unshift({ d: day(new Date()), a: v(1), b: v(2), c: v(3) && Math.min(10, Math.max(1, +v(3))), f: v(4), e: v(5), g: v(6) }); [1, 2, 3, 4, 5, 6].forEach(i => $("#e" + i).value = ""); },
  meal() { if (!$("#f1").value) return; (X.meal ||= []).unshift({ d: day(new Date()), a: $("#f1").value }); $("#f1").value = ""; },
  lift() { if (!$("#l1").value) return; X.lift.unshift({ d: day(new Date()), a: $("#l1").value, b: $("#l2").value, c: $("#l3").value }); $("#l1").value = ""; },
  money() { if (!$("#m1").value || !$("#m2").value) return; X.money.unshift({ d: day(new Date()), a: $("#m1").value, b: +$("#m2").value }); $("#m1").value = $("#m2").value = ""; },
  start() { if (!X.start || confirm("Ulangi program dari awal?")) X.start = day(new Date()); },
  pledge() { X.pledge = $("#pl").value; },
  pause(b) { let s = 90; b.disabled = true; $("#pz").textContent = "Tarik dan hembuskan pelan. 90 detik"; const t = setInterval(() => { $("#pz").textContent = s ? `Tarik dan hembuskan pelan. ${s--} detik` : "Selesai. Pilih responsmu."; if ($("#pz").textContent[0] === "S") { clearInterval(t); b.disabled = false; } }, 1000); },
  async rec(b) {
    if (rec && rec.state === "recording") { rec.stop(); b.textContent = "Mulai rekam"; return; }
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true }), parts = [];
      rec = new MediaRecorder(st); rec.ondataavailable = e => parts.push(e.data);
      rec.onstop = () => { st.getTracks().forEach(t => t.stop()); $("#au").src = URL.createObjectURL(new Blob(parts, { type: rec.mimeType })); $("#au").hidden = false; };
      rec.start(); b.textContent = "Berhenti";
    } catch (e) { b.textContent = "Mikrofon tidak bisa dipakai"; }
  },
  async push() {
    const out = $("#ps");
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("Browser ini belum mendukung push. Di iPhone, tambahkan dulu ke Layar Utama.");
      const reminders = $("#rm").value.split("\n").map(l => l.match(/^\s*([01]\d|2[0-3]):([0-5]\d)\s+(.+)$/)).filter(Boolean).slice(0, 6).map(m => ({ time: m[1] + ":" + m[2], text: m[3] }));
      if (!reminders.length) throw new Error("Isi minimal satu baris, contoh: 07:00 Olahraga");
      if (await Notification.requestPermission() !== "granted") throw new Error("Izin notifikasi ditolak.");
      const reg = await navigator.serviceWorker.ready, { key } = await api("key");
      const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
      await api("subscribe", { sub, reminders, code: $("#code").value, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
      localStorage.setItem("tempa_rm", $("#rm").value);
      await sync();
      out.textContent = "Aktif. Notifikasi tes sedang dikirim.";
    } catch (e) { out.textContent = /permission|push service|Registration/i.test(e.message) ? "Pengingat gagal diaktifkan. Cek izin notifikasi di pengaturan browser, lalu coba lagi." : e.message; }
  },
  async off() {
    try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) { await api("unsubscribe", { endpoint: s.endpoint }); await s.unsubscribe(); } $("#ps").textContent = "Pengingat dimatikan."; }
    catch (e) { $("#ps").textContent = e.message; }
  },
  exp() { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(X)], { type: "application/json" })); a.download = "tempa-latihan.json"; a.click(); }
};
document.addEventListener("click", async e => {
  if (e.target.id === "reset" && e.target.dataset.s) { localStorage.removeItem(KEY); X = { ...base }; act.off(); render(); }
  if (e.target.closest('[data-p="t4"]')) render();
  const b = e.target.closest("[data-x]"); if (!b) return;
  await act[b.dataset.x](b);
  if (!["pause", "rec", "push", "off", "exp"].includes(b.dataset.x)) { save(); render(); }
}, true);
$("#imp").addEventListener("change", async e => {
  try { const j = JSON.parse(await e.target.files[0].text()); if (!["emo", "lift", "money"].every(k => Array.isArray(j[k]))) throw 0; X = { ...base, ...j }; save(); render(); }
  catch (err) { alert("File tidak valid."); }
});
$("#rm").value = localStorage.getItem("tempa_rm") || DEF;
render();
})();
