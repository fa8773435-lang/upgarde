(() => {
"use strict";

/* ---------- Konstanta & data ---------- */
const KEY = "upgradediri";
const TM = { focus: 25, break: 5 };
const DEF = [["olahraga","🏃","Berolahraga","20-30 menit"],["tidur","😴","Tidur cukup","7-8 jam"],["skinpagi","🧴","Skincare pagi","Cleanser, pelembap, sunscreen"],["skinmalam","🌙","Skincare malam","Cleanser, serum, pelembap"],["quran","📖","Baca Al-Quran","Satu halaman atau lebih"],["jurnal","🔬","Baca jurnal ilmiah","Satu artikel"],["english","🇬🇧","Belajar Inggris","15 menit"],["speaking","🎤","Latihan public speaking","3-5 menit"],["solving","🧠","Latihan problem solving","Satu sesi coach"],["rambut","💈","Perawatan rambut dan janggut","5 menit"],["postur","🧍","Latihan postur","5 menit"]].map(a => ({ id: a[0], e: a[1], n: a[2], d: a[3] }));
const TOP = ["manfaat tidur terhadap memori","olahraga dan kesehatan mental","kebiasaan kecil dan perubahan perilaku","kecerdasan emosional","teknik belajar bahasa kedua","dampak membaca rutin pada otak","manajemen stres","kesehatan kulit dan tidur","growth mindset","teknik public speaking"];
const SUG = ["Jalan kaki 10 menit setelah makan","Telepon keluarga atau teman","Rapikan meja 5 menit","Ringkas satu buku dalam 5 kalimat","Dengarkan podcast bahasa Inggris","Meditasi napas 5 menit","Sedekah kecil hari ini","Tulis rencana besok sebelum tidur","Hafalkan satu doa pendek","Matikan layar 1 jam sebelum tidur","Masak makanan sehat sendiri","Peregangan 5 menit"];
const WORDS = [["resilient","(adj) tangguh","She stays resilient after failures."],["consistent","(adj) konsisten","Be consistent, not perfect."],["thrive","(v) berkembang","Plants thrive with sunlight."],["mindful","(adj) penuh kesadaran","Eat in a mindful way."],["procrastinate","(v) menunda-nunda","Do not procrastinate on small tasks."],["gratitude","(n) rasa syukur","Write down your gratitude."],["improve","(v) memperbaiki","I want to improve my speaking."],["challenge","(n) tantangan","Every challenge teaches something."],["focus","(v) fokus","Focus on one thing at a time."],["habit","(n) kebiasaan","A good habit starts small."],["discipline","(n) disiplin","Discipline beats motivation."],["curious","(adj) penasaran","Stay curious and keep learning."],["achieve","(v) mencapai","You can achieve small goals daily."],["patience","(n) kesabaran","Patience is a skill you can train."],["confident","(adj) percaya diri","Practice makes you confident."],["priority","(n) prioritas","Health is my first priority."]];
const SPK = ["Ceritakan tujuan hidupmu 5 tahun lagi","Jelaskan manfaat olahraga kepada temanmu","Presentasikan satu buku favoritmu","Yakinkan orang untuk tidur lebih cukup","Perkenalkan dirimu dalam 1 menit (Inggris)","Ceritakan kegagalan yang mengajarimu sesuatu","Jelaskan satu temuan jurnal dengan bahasa awam"];
const QUO = ["Kemajuan kecil setiap hari tetap kemajuan.","Mulai saja dulu, sempurnakan sambil jalan.","Kamu tidak harus hebat untuk mulai, tapi harus mulai untuk jadi hebat.","Istirahat juga bagian dari perjalanan.","Konsisten lebih kuat daripada motivasi sesaat."];
const MOODS = ["😫","😕","😐","🙂","🤩"];
const MOODN = ["Sangat buruk","Kurang baik","Biasa saja","Baik","Luar biasa"];
const EMO = { marah: "Tarik napas 4 detik, buang 6 detik, tunda keputusan 20 menit. Marah sering menandakan ada batas yang terlanggar. Batas apa?", cemas: "Pisahkan hal yang bisa dan tidak bisa kamu kendalikan. Fokus pada yang bisa.", sedih: "Beri ruang untuk perasaanmu, lalu pilih satu langkah kecil. Bercerita ke orang tepercaya sangat membantu.", malu: "Rasa malu bukan bukti kamu kurang. Tanyakan: apa yang bisa dipelajari dari ini?", lelah: "Kecilkan masalah jadi satu langkah 10 menit. Istirahat dulu jika perlu." };

/* ---------- Utilitas ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const key = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parse = k => {
  const p = String(k).split("-").map(Number);
  const d = new Date(p[0], p[1] - 1, p[2]);
  return Number.isNaN(d.getTime()) ? new Date() : d;
};
const shift = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
const today = () => key(new Date());
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const dayIndex = () => { const n = new Date(); return Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5); };
const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const mmss = s => pad(Math.floor(s / 60)) + ":" + pad(s % 60);

let toastT;
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600); }

/* ---------- Notifikasi (lewat Service Worker agar jalan di HP) ---------- */
let swReg = null;
function notify(body) {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const opt = { body: body, icon: "icon-192.png", badge: "icon-192.png", tag: "upgrade-diri" };
    if (swReg && swReg.showNotification) { swReg.showNotification("Tempa", opt).catch(() => {}); return; }
    new Notification("Tempa", opt);
  } catch (e) {}
}
function notifLabel() {
  const b = $("#notifBtn"); if (!b) return;
  if (!("Notification" in window)) { b.textContent = "Tidak didukung"; return; }
  if (Notification.permission === "granted") b.textContent = "🔔 Pengingat aktif (tes)";
  else if (Notification.permission === "denied") b.textContent = "Notifikasi diblokir";
}

/* ---------- State & penyimpanan ---------- */
const base = () => ({ v: 3, days: {}, notes: {}, water: {}, mood: {}, sleep: {}, grat: {}, focus: {}, known: [], refl: [], goals: [], habits: DEF.map(h => ({ ...h })), name: "", theme: "auto", waterGoal: 8, lvl: 1 });
let S = base(), storageOk = true;

function merge(r) {
  const b = base();
  if (!isObj(r)) return b;
  Object.keys(b).forEach(k => {
    if (r[k] !== undefined && r[k] !== null && typeof r[k] === typeof b[k] && Array.isArray(r[k]) === Array.isArray(b[k])) b[k] = r[k];
  });
  if (isObj(r.goal) && !b.goals.length && r.goal.name && r.goal.days && r.goal.start) b.goals = [{ id: "g0", name: String(r.goal.name), days: +r.goal.days, start: String(r.goal.start) }];
  b.habits = b.habits.filter(h => isObj(h) && typeof h.id === "string" && typeof h.n === "string").map(h => ({ id: h.id, e: String(h.e || "⭐"), n: h.n, d: String(h.d || "") }));
  if (!b.habits.length) b.habits = base().habits;
  if (!(r.v >= 3)) { DEF.filter(h => ["rambut", "postur"].includes(h.id) && !b.habits.some(x => x.id === h.id)).forEach(h => b.habits.push({ ...h })); b.v = 3; }
  b.goals = b.goals.filter(g => isObj(g) && typeof g.name === "string" && g.name.trim() && +g.days > 0 && /^\d{4}-\d{2}-\d{2}$/.test(g.start || "")).map(g => ({ id: String(g.id || Math.random()), name: g.name.trim().slice(0, 60), days: clamp(+g.days, 1, 365), start: g.start }));
  b.refl = b.refl.filter(r => isObj(r) && typeof r.d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.d) && typeof r.m === "string").map(r => ({ d: r.d, m: r.m.slice(0, 200), s: String(r.s || "").slice(0, 150) })).slice(0, 100);
  b.known = b.known.filter(w => typeof w === "string").slice(0, WORDS.length);
  b.waterGoal = clamp(Math.round(+b.waterGoal) || 8, 1, 20);
  b.lvl = Math.max(1, +b.lvl || 1);
  if (!["auto", "light", "dark"].includes(b.theme)) b.theme = "auto";
  return b;
}
function load() { try { const r = localStorage.getItem(KEY); if (r) S = merge(JSON.parse(r)); } catch (e) { S = base(); } }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); storageOk = true; }
  catch (e) { if (storageOk) toast("Penyimpanan browser tidak tersedia. Data hilang saat halaman ditutup."); storageOk = false; }
}

/* ---------- Perhitungan ---------- */
const hids = () => S.habits.map(h => h.id);
const done = k => (Array.isArray(S.days[k]) ? S.days[k] : []).filter(i => hids().includes(i));
const pct = k => S.habits.length ? Math.round(done(k).length / S.habits.length * 100) : 0;
const rawCount = a => Array.isArray(a) ? a.length : 0;
const xp = () => Object.values(S.days).reduce((a, v) => a + rawCount(v) * 10, 0) + Object.values(S.focus).reduce((a, v) => a + (+v || 0) * 5, 0) + Object.keys(S.notes).length * 5 + Object.keys(S.grat).length * 5;
function streak() { let k = today(), n = 0; if (pct(k) < 80) k = shift(k, -1); while (pct(k) >= 80 && n < 3650) { n++; k = shift(k, -1); } return n; }
function bestStreak() {
  const ks = Object.keys(S.days).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
  if (!ks.length) return 0;
  let k = ks[0], c = 0, b = 0, g = 0; const e = today();
  while (k <= e && g++ < 4000) { if (pct(k) >= 80) { c++; b = Math.max(b, c); } else c = 0; k = shift(k, 1); }
  return b;
}

/* ---------- Variabel UI ---------- */
let cur = today(), lastToday = cur, edit = false, arm = null, ft = null;
let wi = dayIndex() % WORDS.length, si = dayIndex() % SUG.length, spi = dayIndex() % SPK.length;

/* ---------- Render ---------- */
function rHead() {
  const h = new Date().getHours(), w = h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
  $("#greet").textContent = w + (S.name ? ", " + S.name : "") + " 👋";
  $("#date").textContent = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const x = xp(), L = Math.floor(x / 100) + 1;
  $("#cStreak").textContent = "🔥 " + streak() + " hari";
  $("#cLvl").textContent = "⭐ Level " + L;
  $("#cXp").textContent = "✨ " + x + " XP";
  $("#lvlbar").style.width = (x % 100) + "%";
  $("#lvlWrap").setAttribute("aria-valuenow", x % 100);
  
}
function rNav() {
  const t = today();
  $("#dlabel").textContent = cur === t ? "Hari ini" : cur === shift(t, -1) ? "Kemarin" : new Date(parse(cur)).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" });
  $("#next").disabled = cur >= t;
}
function rRing() {
  const p = pct(cur), n = S.habits.length, left = n - done(cur).length;
  $("#pct").textContent = p + "%";
  $("#ring").style.setProperty("--p", p);
  $("#ring").setAttribute("aria-label", "Progres " + p + " persen");
  $("#msg").textContent = !n ? "Tambahkan kegiatan dulu" : p === 100 ? "Luar biasa, hari sempurna! 🎉" : p >= 80 ? "Hampir sempurna, keren!" : p >= 40 ? "Lanjut terus, kamu bisa!" : cur === today() ? "Yuk mulai pelan-pelan" : "Hari ini belum lengkap";
  $("#left").textContent = !n ? "" : left > 0 ? "Tinggal " + left + " kegiatan lagi" : "Semua selesai!";
}
function rHabits() {
  const dn = done(cur);
  $("#habits").innerHTML = S.habits.map(h => {
    const on = dn.includes(h.id);
    return `<div class="habit${on ? " done" : ""}"><button type="button" class="hb" data-act="tog" data-id="${esc(h.id)}" aria-pressed="${on}"><span class="e" aria-hidden="true">${esc(h.e)}</span><span class="tx"><b>${esc(h.n)}</b><small>${esc(h.d || "")}</small></span><span class="ck" aria-hidden="true">${on ? "✓" : ""}</span></button>${edit ? `<button type="button" class="alt sm" data-act="del" data-id="${esc(h.id)}">${arm === h.id ? "Yakin?" : "Hapus"}</button>` : ""}</div>`;
  }).join("") || '<p class="sub">Belum ada kegiatan. Tekan Atur lalu tambahkan.</p>';
  $("#hform").hidden = !edit;
  $("#edit").textContent = edit ? "Selesai" : "Atur";
}
function rWater() {
  const n = S.water[cur] || 0, g = S.waterGoal;
  $("#cups").innerHTML = Array.from({ length: Math.max(g, n) }, (_, i) => `<button type="button" class="cup${i < n ? " on" : ""}" data-act="cup" data-i="${i}" aria-label="Gelas ${i + 1}" aria-pressed="${i < n}">🥤</button>`).join("");
  $("#cupsT").textContent = n + " dari " + g + " gelas (" + n * 250 + " ml)" + (n >= g ? " - target tercapai 🎉" : "");
  $("#wgT").textContent = "target " + g;
}
function rMood() {
  $("#moods").innerHTML = MOODS.map((m, i) => `<button type="button" data-act="mood" data-i="${i}" class="${S.mood[cur] === i ? "on" : ""}" aria-label="${MOODN[i]}" aria-pressed="${S.mood[cur] === i}">${m}</button>`).join("");
}
function rSleepT() {
  const v = parseFloat($("#sleep").value);
  $("#sleepT").textContent = v >= 7 && v <= 10 ? "Cukup, bagus!" : v > 10 ? "Lumayan banyak, jaga ritme tidurmu" : v >= 0 ? "Coba tidur lebih awal malam ini" : "";
}
function loadFields() {
  const s = parseFloat(S.sleep[cur]);
  $("#sleep").value = isNaN(s) ? "" : s;
  $("#grat").value = typeof S.grat[cur] === "string" ? S.grat[cur] : "";
  const n = isObj(S.notes[cur]) ? S.notes[cur] : {};
  $("#rtopic").value = n.topic || "";
  $("#rnote").value = n.note || "";
  rSleepT(); rScholar();
}
function rScholar() { $("#scholar").href = "https://scholar.google.com/scholar?q=" + encodeURIComponent($("#rtopic").value.trim() || TOP[dayIndex() % TOP.length]); }
function rLearn() {
  const di = dayIndex();
  $("#quote").textContent = "“" + QUO[di % QUO.length] + "”";
  $("#topic").textContent = TOP[di % TOP.length];
  const w = WORDS[wi];
  $("#w1").textContent = w[0]; $("#w2").textContent = w[1]; $("#w3").textContent = w[2];
  const kn = S.known.includes(w[0]);
  $("#wknow").textContent = kn ? "Hafal ✓ (batalkan)" : "Sudah hafal";
  $("#wcount").textContent = S.known.filter(k => WORDS.some(x => x[0] === k)).length + " dari " + WORDS.length + " kata hafal";
  $("#sugg").innerHTML = [0, 1, 2].map(i => "<li>" + esc(SUG[(si + i) % SUG.length]) + "</li>").join("");
  $("#sp").textContent = SPK[spi];
  $("#gcount").textContent = Object.keys(S.grat).length + " hari bersyukur";
  const ns = Object.keys(S.notes).sort().reverse().slice(0, 5);
  $("#nlist").innerHTML = ns.map(k => { const n = S.notes[k] || {}; const tx = (n.topic ? n.topic + ": " : "") + (n.note || ""); return `<li><b>${esc(parse(k).toLocaleDateString("id-ID", { day: "numeric", month: "short" }))}</b> ${esc(tx.slice(0, 90))}${tx.length > 90 ? "…" : ""}</li>`; }).join("") || '<li class="sub">Belum ada catatan.</li>';
  $("#refl").innerHTML = S.refl.slice(0, 3).map(r => `<li><b>${esc(parse(r.d).toLocaleDateString("id-ID", { day: "numeric", month: "short" }))}</b> ${esc(String(r.m).slice(0, 80))}${r.s ? " → " + esc(String(r.s).slice(0, 60)) : ""}</li>`).join("") || '<li class="sub">Belum ada refleksi.</li>';
}
function rGoals() {
  const t = today();
  $("#gbox").innerHTML = S.goals.map(g => {
    let ok = 0, el = 0;
    for (let i = 0; i < g.days; i++) { const k = shift(g.start, i); if (k <= t) { el++; if (pct(k) >= 80) ok++; } }
    const left = Math.max(g.days - el, 0);
    return `<div class="goal"><b>${esc(g.name)}</b>${ok >= g.days ? " 🎉" : ""}<div class="bar" style="margin:6px 0"><i style="width:${Math.min(ok / g.days * 100, 100)}%"></i></div><span class="sub">${ok} dari ${g.days} hari berhasil, sisa ${left} hari</span> <button class="alt sm" type="button" data-act="gdel" data-id="${esc(g.id)}">Hapus</button></div>`;
  }).join("") || '<span class="sub">Belum ada target.</span>';
}
function rStats() {
  const t = today(), names = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  let w = "", ps = [], sl = [];
  for (let i = 6; i >= 0; i--) {
    const k = shift(t, -i), p = pct(k), s = parseFloat(S.sleep[k]);
    ps.push(p); if (s > 0) sl.push(s);
    w += `<div><span class="col"><i style="height:${Math.max(p, 3)}%" title="${p}%"></i></span>${names[parse(k).getDay()]}<em>${MOODS[S.mood[k]] || "–"}</em></div>`;
  }
  $("#week").innerHTML = w;
  let hm = "";
  for (let i = 34; i >= 0; i--) { const k = shift(t, -i), p = pct(k); hm += `<i class="l${p === 0 ? 0 : p < 40 ? 1 : p < 80 ? 2 : p < 100 ? 3 : 4}${k === t ? " now" : ""}" title="${esc(k)}: ${p}%"></i>`; }
  $("#hm").innerHTML = hm;
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const fm = Object.values(S.focus).reduce((a, v) => a + (+v || 0), 0) * TM.focus;
  $("#sums").innerHTML = [[Math.round(avg(ps)) + "%", "Rata-rata 7 hari"], [sl.length ? avg(sl).toFixed(1) + " jam" : "–", "Rata-rata tidur"], [fm + " mnt", "Total fokus"], [bestStreak() + " hari", "Streak terbaik"]].map(x => `<div><b>${esc(x[0])}</b><span>${x[1]}</span></div>`).join("");
  const st = streak(), nn = Object.keys(S.notes).length, perfect = Object.keys(S.days).some(k => pct(k) === 100), wt = Object.values(S.water).some(v => v >= S.waterGoal);
  const B = [["🔥 Streak 3 hari", st >= 3], ["🔥 Streak 7 hari", st >= 7], ["🏆 Streak 30 hari", st >= 30], ["💯 Hari sempurna", perfect], ["🔬 5 catatan riset", nn >= 5], ["💧 Target air", wt], ["⏱️ 10 sesi fokus", Object.values(S.focus).reduce((a, v) => a + (+v || 0), 0) >= 10], ["🇬🇧 10 kata hafal", S.known.length >= 10], ["⭐ Level 3", xp() >= 200], ["🎯 Target selesai", S.goals.some(g => { let ok = 0; for (let i = 0; i < g.days; i++) if (pct(shift(g.start, i)) >= 80 && shift(g.start, i) <= t) ok++; return ok >= g.days; })]];
  $("#badges").innerHTML = B.map(b => `<span class="badge${b[1] ? " on" : ""}">${b[0]}</span>`).join("");
  rGoals();
}
function remind() {
  const a = $("#alert"), h = new Date().getHours(), left = S.habits.filter(x => !done(today()).includes(x.id));
  if (cur === today() && left.length && h >= 12) { a.hidden = false; a.innerHTML = "⏰ <b>" + left.length + " kegiatan</b> belum selesai hari ini."; }
  else a.hidden = true;
  const nk = "notif-" + today();
  if (left.length && h >= 20 && "Notification" in window && Notification.permission === "granted" && !localStorage.getItem(nk)) {
    try { notify(left.length + " kegiatan belum selesai hari ini."); localStorage.setItem(nk, "1"); } catch (e) {}
  }
}
function rAll() { rHead(); rNav(); rRing(); rHabits(); rWater(); rMood(); rLearn(); rStats(); remind(); }

/* ---------- Simpan isian (debounce) ---------- */
function saveFields() {
  clearTimeout(ft); ft = null;
  const k = cur, sl = parseFloat($("#sleep").value);
  if (sl >= 0 && sl <= 24) S.sleep[k] = sl; else delete S.sleep[k];
  const g = $("#grat").value.trim(); if (g) S.grat[k] = g; else delete S.grat[k];
  const tp = $("#rtopic").value.trim(), nt = $("#rnote").value.trim();
  if (tp || nt) S.notes[k] = { topic: tp, note: nt }; else delete S.notes[k];
  save();
}
function setDay(k) {
  if (ft) saveFields();
  cur = clamp2(k); arm = null; loadFields(); rAll();
}
const clamp2 = k => (k > today() ? today() : k);

/* ---------- Timer fokus ---------- */
let mode = "focus", left = TM.focus * 60, endAt = 0, iv = null;
function drawT() {
  $("#tm").textContent = mmss(left);
  $("#tgo").textContent = iv ? "Jeda" : left < TM[mode] * 60 ? "Lanjut" : "Mulai";
  $("#mfocus").classList.toggle("on", mode === "focus");
  $("#mbreak").classList.toggle("on", mode === "break");
  document.title = iv ? mmss(left) + " - Tempa" : "Tempa";
  const n = +S.focus[today()] || 0;
  $("#tinfo").textContent = n + " sesi fokus selesai hari ini" + (mode === "focus" ? ". Fokus lalu istirahat 5 menit." : ". Waktunya istirahat.");
}
function beep() {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = new C(), o = c.createOscillator(), g = c.createGain();
    o.connect(g); g.connect(c.destination); o.frequency.value = 660; g.gain.value = .15;
    o.start(); o.stop(c.currentTime + .4); o.onended = () => c.close();
  } catch (e) {}
}
function pauseT() {
  if (iv) {
    // Simpan sisa waktu sebelum menghentikan interval agar tombol Jeda benar-benar menjeda.
    left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    clearInterval(iv);
    iv = null;
  }
}
function finishT() {
  pauseT(); beep();
  if (mode === "focus") { S.focus[today()] = (+S.focus[today()] || 0) + 1; save(); toast("Sesi fokus selesai! Istirahat dulu 🎉"); }
  else toast("Istirahat selesai. Siap fokus lagi?");
  notify(mode === "focus" ? "Sesi fokus selesai." : "Istirahat selesai.");
  mode = mode === "focus" ? "break" : "focus"; left = TM[mode] * 60; drawT(); rHead(); rStats();
}
function tick() { left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000)); drawT(); if (left <= 0) finishT(); }
function toggleT() {
  if (iv) {
    pauseT();
    drawT();
    return;
  }
  if (left <= 0) left = TM[mode] * 60;
  endAt = Date.now() + left * 1000;
  iv = setInterval(tick, 250);
  drawT();
}
function setMode(m) { pauseT(); mode = m; left = TM[m] * 60; drawT(); }

/* ---------- Napas ---------- */
const PH = [["Tarik napas", 4, 1.3], ["Tahan", 4, 1.3], ["Hembuskan", 6, 1]];
let bi = null;
function stopBreath() { if (bi) { clearInterval(bi); bi = null; } const el = $("#br"); el.style.transform = ""; el.textContent = "Siap?"; $("#brgo").textContent = "Mulai napas 4-4-6"; }
function startBreath() {
  let p = 0, c = 0; const el = $("#br");
  const step = () => { el.textContent = PH[p][0]; el.style.transform = "scale(" + PH[p][2] + ")"; };
  step(); $("#brgo").textContent = "Berhenti";
  bi = setInterval(() => { c++; if (c >= PH[p][1]) { c = 0; p = (p + 1) % 3; step(); } }, 1000);
}

/* ---------- Tab ---------- */
function tab(p) {
  $$("#tabs button").forEach(b => { const on = b.dataset.p === p; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
  $$(".pane").forEach(x => { x.hidden = x.id !== p; });
  if (p !== "t3") stopBreath();
  if (p === "t4") { $("#uname").value = S.name || ""; rStats(); }
}

/* ---------- Data ---------- */
function exportData() {
  try {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "upgrade-diri-" + today() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("Data diekspor");
  } catch (e) { toast("Ekspor gagal di browser ini"); }
}
function importData(file) {
  if (!file) return;
  if (file.size > 5e6) { toast("File terlalu besar"); return; }
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result);
      if (!isObj(j) || !isObj(j.days)) throw new Error("format");
      S = merge(j); save(); applyTheme(); cur = today(); loadFields(); rAll(); toast("Data berhasil diimpor");
    } catch (e) { toast("File tidak valid. Pakai file hasil ekspor aplikasi ini."); }
  };
  r.onerror = () => toast("File tidak bisa dibaca");
  r.readAsText(file);
}
let resetT;
function resetAll() {
  const b = $("#reset");
  if (!b.dataset.s) { b.dataset.s = "1"; b.textContent = "Yakin? Klik lagi untuk hapus"; resetT = setTimeout(() => { delete b.dataset.s; b.textContent = "Hapus semua data"; }, 4000); return; }
  clearTimeout(resetT); delete b.dataset.s; b.textContent = "Hapus semua data";
  S = base(); save(); applyTheme(); cur = today(); loadFields(); $("#uname").value = ""; cclear(); rAll(); toast("Semua data dihapus");
}
function applyTheme() {
  const r = document.documentElement;
  if (S.theme === "auto") delete r.dataset.theme; else r.dataset.theme = S.theme;
  $("#theme").textContent = S.theme === "dark" ? "🌙" : S.theme === "light" ? "☀️" : "🌓";
  $("#theme").setAttribute("aria-label", "Tema: " + (S.theme === "auto" ? "otomatis" : S.theme === "dark" ? "gelap" : "terang"));
}

/* ---------- Coach ---------- */
function cclear() { ["q1", "q3", "q4", "q5"].forEach(i => { $("#" + i).value = ""; }); $("#emo").value = ""; $("#coachout").hidden = true; }
function coach() {
  const m = $("#q1").value.trim(), e = $("#emo").value, f = $("#q3").value.trim(), o = $("#q4").value.split("\n").filter(x => x.trim()).length, st = $("#q5").value.trim();
  let r = "<b>Umpan balik:</b><ul>";
  r += m ? "<li>Masalah sudah dirumuskan. Pastikan faktual, bukan penilaian.</li>" : "<li>Tulis masalah dalam 1-2 kalimat faktual dulu.</li>";
  r += e && EMO[e] ? "<li>" + esc(EMO[e]) + "</li>" : "<li>Sebutkan emosimu; menamai perasaan menurunkan intensitasnya.</li>";
  r += f ? "<li>Bagus, kamu sudah memisahkan fakta dan asumsi. Uji tiap asumsi: apa buktinya?</li>" : "<li>Pisahkan fakta (bisa dibuktikan) dari asumsi (dugaan) supaya pikiran lebih jernih.</li>";
  r += o >= 3 ? "<li>Ada " + o + " opsi. Bandingkan manfaat, risiko, dan nilai yang kamu pegang.</li>" : "<li>Coba tulis minimal 3 opsi supaya tidak terjebak ya atau tidak.</li>";
  r += st ? "<li>Langkah pertama jelas. Lakukan hari ini, evaluasi besok.</li>" : "<li>Tentukan langkah pertama yang bisa selesai dalam 10 menit.</li>";
  const out = $("#coachout"); out.innerHTML = r + "</ul>"; out.hidden = false;
  if (m) { S.refl.unshift({ d: today(), m: m.slice(0, 200), s: st.slice(0, 150) }); S.refl = S.refl.slice(0, 20); save(); rLearn(); }
}

/* ---------- Aksi klik ---------- */
const A = {
  theme() { S.theme = S.theme === "auto" ? "light" : S.theme === "light" ? "dark" : "auto"; save(); applyTheme(); },
  day(b) { setDay(shift(cur, +b.dataset.d)); },
  today() { setDay(today()); },
  tab(b) { tab(b.dataset.p); },
  notif() {
    if (!("Notification" in window)) { $("#notifBtn").textContent = "Tidak didukung"; return; }
    try {
      const p = Notification.requestPermission();
      Promise.resolve(p).then(r => {
        if (r === "granted") { $("#notifBtn").textContent = "🔔 Pengingat aktif (tes)"; notify("Notifikasi berhasil diaktifkan 🎉"); }
        else $("#notifBtn").textContent = "Notifikasi ditolak";
      }).catch(() => { $("#notifBtn").textContent = "Notifikasi tidak tersedia"; });
    } catch (e) { $("#notifBtn").textContent = "Tidak didukung"; }
  },
  tog(b) {
    const id = b.dataset.id, a = done(cur), i = a.indexOf(id);
    if (i >= 0) a.splice(i, 1); else a.push(id);
    S.days[cur] = a; save(); rAll();
    if (i < 0 && pct(cur) === 100) toast("Hari sempurna! 🎉");
  },
  edit() { edit = !edit; arm = null; rHabits(); },
  addh() {
    const n = $("#hname").value.trim(), e = $("#hemo").value.trim() || "⭐";
    if (!n) { toast("Isi nama kegiatan dulu"); $("#hname").focus(); return; }
    if (S.habits.length >= 20) { toast("Maksimal 20 kegiatan"); return; }
    S.habits.push({ id: "c" + Date.now().toString(36) + Math.floor(Math.random() * 99), e, n, d: "Kegiatan kustom" });
    $("#hname").value = ""; save(); rAll(); toast("Kegiatan ditambahkan");
  },
  del(b) {
    const id = b.dataset.id;
    if (arm !== id) { arm = id; rHabits(); return; }
    S.habits = S.habits.filter(h => h.id !== id); arm = null; save(); rAll(); toast("Kegiatan dihapus");
  },
  cup(b) { const i = +b.dataset.i + 1, was = S.water[cur] || 0; S.water[cur] = was === i ? i - 1 : i; save(); rWater(); if (S.water[cur] === S.waterGoal && was < S.waterGoal) toast("Target minum tercapai 💧"); rStats(); },
  wg(b) { S.waterGoal = clamp(S.waterGoal + +b.dataset.d, 1, 20); save(); rWater(); },
  mood(b) { const i = +b.dataset.i; if (S.mood[cur] === i) delete S.mood[cur]; else S.mood[cur] = i; save(); rMood(); rStats(); },
  fsave() { saveFields(); rAll(); toast("Tersimpan ✓"); },
  usetopic() { $("#rtopic").value = TOP[dayIndex() % TOP.length]; rScholar(); saveFields(); },
  wnext() { wi = (wi + 1) % WORDS.length; rLearn(); },
  wknow() { const w = WORDS[wi][0], i = S.known.indexOf(w); if (i >= 0) S.known.splice(i, 1); else S.known.push(w); save(); rLearn(); rStats(); },
  more() { si = (si + 3) % SUG.length; rLearn(); },
  spn() { spi = (spi + 1) % SPK.length; rLearn(); },
  tgo() { toggleT(); },
  trs() { pauseT(); left = TM[mode] * 60; drawT(); },
  mode(b) { setMode(b.dataset.m); },
  coach, cclear,
  breath() { bi ? stopBreath() : startBreath(); },
  gset() {
    const n = $("#gname").value.trim(), d = parseInt($("#gdays").value, 10);
    if (!n || !(d >= 1 && d <= 365)) { toast("Isi nama target dan jumlah hari (1-365)"); return; }
    if (S.goals.length >= 10) { toast("Maksimal 10 target"); return; }
    S.goals.push({ id: "g" + Date.now().toString(36), name: n, days: d, start: today() });
    $("#gname").value = ""; $("#gdays").value = ""; save(); rStats(); toast("Target dimulai");
  },
  gdel(b) { S.goals = S.goals.filter(g => g.id !== b.dataset.id); save(); rStats(); },
  usave() { S.name = $("#uname").value.trim().slice(0, 30); save(); rHead(); toast("Nama disimpan"); },
  export: exportData,
  import() { $("#file").click(); },
  reset: resetAll
};

/* ---------- Event ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]");
  if (!b || b.disabled) return;
  const f = A[b.dataset.act];
  if (f) { try { f(b); } catch (err) { console.error(err); toast("Terjadi kesalahan kecil, coba lagi"); } }
});
document.addEventListener("input", e => {
  const id = e.target.id;
  if (id === "sleep") rSleepT();
  if (id === "rtopic") rScholar();
  if (["sleep", "grat", "rtopic", "rnote"].includes(id)) { clearTimeout(ft); ft = setTimeout(saveFields, 500); }
});
$("#file").addEventListener("change", e => { importData(e.target.files[0]); e.target.value = ""; });
$("#hname").addEventListener("keydown", e => { if (e.key === "Enter") A.addh(); });
$("#tabs").addEventListener("keydown", e => {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const bs = $$("#tabs button"), i = bs.findIndex(b => b.getAttribute("aria-selected") === "true");
  const n = bs[(i + (e.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length];
  tab(n.dataset.p); n.focus();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { if (ft) saveFields(); return; }
  if (iv) tick();
  const t = today();
  if (t !== lastToday) { if (cur === lastToday) cur = t; lastToday = t; loadFields(); }
  rAll();
});
window.addEventListener("pagehide", () => { if (ft) saveFields(); });
setInterval(() => { if (!document.hidden) { remind(); rHead(); } }, 60000);

/* ---------- Mulai ---------- */
load(); applyTheme(); loadFields(); drawT(); rAll(); tab("t1");
$("#uname").value = S.name || "";
notifLabel();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").then(r => { swReg = r; }).catch(() => {});
    navigator.serviceWorker.ready.then(r => { swReg = r; }).catch(() => {});
  });
}
})();
