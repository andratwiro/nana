"use strict";
// Nana: one shared live log. The server decides feeds (start/switch/stop); this page draws and sends.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const MIN = 60000, DAY = 86400000;
const SIDE = { L: "Esquerra", R: "Dreta" }, SIDE1 = { L: "E", R: "D" };
const POS = { normal: "Normal", estirada: "Estirada", rugby: "Rugby" };
const COLORS = [
  { k: "verd fosc", c: "#3f4a1f" }, { k: "verd", c: "#7a8a2a" }, { k: "mostassa", c: "#d6a21e" },
  { k: "marró", c: "#7a4b2a" }, { k: "vermell", c: "#b3261e", warn: true }, { k: "pàl·lida", c: "#e6e1d0", warn: true },
];
const WARN_COLORS = new Set([...COLORS.filter(c => c.warn).map(c => c.k), "blanc / gris"]);
const COLOR_WARN = {  // what to do, shown the moment it's picked
  "pàl·lida": "⚠️ Caca pàl·lida o blanquinosa: truca al pediatre avui. Les primeres setmanes és el signe a vigilar del fetge (atrèsia biliar).",
  "blanc / gris": "⚠️ Caca pàl·lida o blanquinosa: truca al pediatre avui.",
  "vermell": "⚠️ Vermell pot ser sang: comenta-ho avui amb el pediatre.",
};
const TAG = { "vòmit": "🤮 Vòmit", "mocs": "🤧 Mocs", "temperatura": "🌡️ Temperatura", "plor fort": "😢 Plor fort", "bany": "🛁 Bany", "nota": "✍️ Nota" };
const TARGET = { feeds: 8, pees: 6 };  // feeds = a floor for the first weeks, never shown as a goal
const STALE_MIN = 60;

let S = { events: [], version: -1 };
let skew = 0; // server now - local now
const now = () => Date.now() + skew;

// ---------- time helpers ----------
const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const hm = t => new Date(t).toLocaleTimeString("ca-ES", { hour: "2-digit", minute: "2-digit" });
const dur = ms => { const m = Math.max(0, Math.round(ms / MIN)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`; };
const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`; };
const dayName = t => new Date(t).toLocaleDateString("ca-ES", { weekday: "short", day: "numeric", month: "short" });
const ago = t => { const m = Math.round((now() - t) / MIN); return m < 1 ? "ara mateix" : `fa ${dur(m * MIN)}`; };
const toTime = t => { const d = new Date(t); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const fromTime = (v, after) => { if (!v) return null; const [h, m] = v.split(":").map(Number); const d = new Date(after); d.setHours(h, m, 0, 0);
  let t = d.getTime(); if (t < after - 12 * 3600000) t += DAY; else if (t > after + 12 * 3600000) t -= DAY; return t; };
const toLocalInput = t => { const d = new Date(t); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
const fromLocalInput = v => new Date(v).getTime();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- data ----------
const running = () => S.events.find(e => e.kind === "feed" && e.end == null);
const feeds = () => S.events.filter(e => e.kind === "feed");
const inDay = (e, d0) => e.start >= d0 && e.start < d0 + DAY;
function summary(d0) {
  const ev = S.events.filter(e => inDay(e, d0));
  const f = ev.filter(e => e.kind === "feed");
  const d = ev.filter(e => e.kind === "diaper");
  const feedMs = f.filter(e => e.end).map(e => e.end - e.start);
  return {
    ev, feeds: f.length, feedMs: feedMs.reduce((a, b) => a + b, 0), avgMs: feedMs.length ? feedMs.reduce((a, b) => a + b, 0) / feedMs.length : 0,
    pees: d.filter(e => e.data.pee).length, poos: d.filter(e => e.data.poo).length,
    darkPees: d.filter(e => e.data.pee_dark).length, poColors: d.filter(e => e.data.color).map(e => e.data.color),
    vitd: ev.some(e => e.kind === "vitd"), notes: ev.filter(e => e.kind === "note"),
  };
}
function segDur(e) {
  const segs = e.data.segs, end = e.end ?? now();
  return segs.map((s, i) => ({ ...s, ms: (segs[i + 1]?.t ?? end) - s.t }));
}
function nextSide() {
  const last = feeds()[0];
  if (!last) return null;
  return last.data.segs[last.data.segs.length - 1].side === "L" ? "R" : "L";
}

// ---------- age, weight, stages ----------
// The baby's age comes from the birth weight entry (weight with data.birth); every age-dependent rule reads it.
const birth = () => S.events.find(e => e.kind === "weight" && e.data.birth);
const weights = () => S.events.filter(e => e.kind === "weight").sort((a, b) => a.start - b.start);
const ageDays = t => { const b = birth(); return b ? (t - b.start) / DAY : null; };
function ageLabel(d) {
  if (d == null) return "";
  const n = Math.floor(d);
  if (n < 28) return n === 1 ? "1 dia" : `${n} dies`;
  if (n < 91) { const w = Math.floor(n / 7), r = n % 7; return `${w} setmanes${r ? ` i ${r} d` : ""}`; }
  const m = Math.floor(n / 30.4375); return m < 24 ? `${m} mesos` : `${Math.floor(m / 12)} anys`;
}
// back to birth weight = the first later weight at or above it (null = not known yet)
function regainedAt() {
  const b = birth(); if (!b) return null;
  return weights().find(w => !w.data.birth && w.start > b.start && w.data.g >= b.data.g) || null;
}
const kg = g => (g / 1000).toLocaleString("ca-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + " kg";
const heights = () => S.events.filter(e => e.kind === "height").sort((a, b) => a.start - b.start);
const cm = v => v.toLocaleString("ca-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " cm";
// WHO weight-for-age / length-for-age (girls), LMS interpolated by day
function lms(day, T = WHO_WFA_GIRLS) {
  if (day <= 0) return T[0].slice(1);
  for (let i = 1; i < T.length; i++) if (T[i][0] >= day) {
    const [d0, ...a] = T[i - 1], [d1, ...b] = T[i], f = (day - d0) / (d1 - d0);
    return a.map((x, j) => x + (b[j] - x) * f);
  }
  return T[T.length - 1].slice(1);
}
const zOf = (v, day, T) => { const [L, M, Sx] = lms(day, T); return (Math.pow(v / M, L) - 1) / (L * Sx); };
const kgAt = (z, day, T) => { const [L, M, Sx] = lms(day, T); return M * Math.pow(1 + L * Sx * z, 1 / L); };
const pctl = (v, t, T) => { const d = ageDays(t); return d != null && d >= 0 && d <= 730 ? Math.round(cdf(zOf(v, d, T)) * 100) : null; };
function cdf(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }
// the app's review moments: a card on the home screen at each one, until "Fet" on that phone
const REVIEWS = [
  { at: 42, id: "6w", t: "6 setmanes: hora de revisar l'app", li: ["Els bolquers ja poden ser només un recompte.", "El clúster del vespre s'ha calmat?", "Pic de creixement típic cap a les 6 setmanes: uns dies amb més preses és normal."] },
  { at: 61, id: "2m", t: "2 mesos: hora de revisar l'app", li: ["Primeres vacunes (calendari català dels 2 mesos).", "Afegim la son (la tirada llarga de nit)?", "La postura de cada presa ja es pot treure."] },
  { at: 167, id: "5m", t: "5 mesos i mig: hora de revisar l'app", li: ["Primers aliments cap als 6 mesos.", "Comptar preses passa a ser opcional."] },
  { at: 365, id: "12m", t: "1 any: hora de revisar l'app", li: ["S'acaba la vitamina D: treiem el botó?", "Què ha de fer ara aquesta app?"] },
];
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

// ---------- night ----------
// 21-07 h dim amber on black on its own; the moon flips it until the next switch (07:00 or 21:00), then auto again.
const isNightHour = t => { const h = new Date(t).getHours(); return h >= 21 || h < 7; };
function nextSwitch(t) { const d = new Date(t), h = d.getHours(); d.setHours(h >= 7 && h < 21 ? 21 : 7, 0, 0, 0); if (d.getTime() <= t) d.setDate(d.getDate() + 1); return d.getTime(); }
function pin() { try { const p = JSON.parse(store.get("nana-night") || "null"); return p && p.until > Date.now() ? p : null; } catch { return null; } }
function applyNight() {
  const p = pin(), on = p ? p.m === "on" : isNightHour(Date.now());
  document.documentElement.dataset.night = on ? "1" : "";
  $$('meta[name="theme-color"]').forEach(m => { m.dataset.day ??= m.content; m.content = on ? "#000000" : m.dataset.day; });
  const b = $("#nightBtn"); b.textContent = on ? "🌙" : "☀️"; b.classList.toggle("auto", !p);
  window.renderPixel?.();
}
$("#nightBtn").onclick = () => {
  const on = document.documentElement.dataset.night === "1";
  if (pin()) { store.set("nana-night", "null"); applyNight(); return toast("Mode nit automàtic (21–7 h)"); }
  const until = nextSwitch(Date.now());
  store.set("nana-night", JSON.stringify({ m: on ? "off" : "on", until })); applyNight();
  toast(`${on ? "Mode dia" : "Mode nit"} fins a les ${hm(until)}`);
};
setInterval(applyNight, 60000);

// ---------- network ----------
async function api(path, body) {
  try {
    const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
    const j = await r.json();
    if (!r.ok) { toast(j.error || "Error"); return null; }
    take(j); return j;
  } catch { setNet(false); toast("Sense connexió: no s'ha desat"); return null; }
}
async function load() {
  try {
    const r = await fetch("api/state", { cache: "no-store" });
    take(await r.json()); setNet(true);
  } catch { setNet(false); }
}
function take(j) {
  if (!j || !j.events) return;
  skew = j.now - Date.now();
  S = { events: j.events, version: j.version, outfit: j.outfit };
  try { localStorage.setItem("nana-state", JSON.stringify(j)); } catch {}
  render();
}
function setNet(ok) { $("#net").hidden = ok; }
let es = null;
function listen() {
  if (es) es.close();
  try {
    es = new EventSource("api/stream");
    es.onmessage = ev => { if (+ev.data !== S.version) load(); };
    es.onopen = () => { setNet(true); load(); };
    es.onerror = () => { setNet(false); es.close(); es = null; setTimeout(() => { if (!es && !document.hidden) listen(); }, 3000); };
  } catch {}
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) { load(); if (!es) listen(); } });
setInterval(() => { if (!document.hidden) load(); }, 30000);

// ---------- render: now ----------
function render() { renderNow(); if (!$("#hist").hidden) renderHist();
  if (!$("#son").hidden && $("#son .subtabs .on")?.dataset.ssub === "ara") renderSleep(); }
function renderNow() {
  const t = now(), d0 = dayStart(t), s = summary(d0), run = running();
  // glance
  const last = feeds().find(e => e.end);
  const ns = nextSide(), ad = ageDays(t);
  $("#age").textContent = ageLabel(ad);
  $("#lastfeed").innerHTML = run
    ? `<div class="big1"><span>Menjant</span><span class="side">${SIDE[run.data.segs[run.data.segs.length - 1].side]}</span></div><span class="next">des de les ${hm(run.start)}</span>`
    : last ? `<div class="big1"><span>${ago(last.start)}</span>${ns ? `<span class="side">toca ${SIDE[ns]}</span>` : ""}</div><span class="next">última a les ${hm(last.start)} · ${dur(last.end - last.start)}</span>`
    : `Encara cap menjada`;
  // wake-by: only while she's under 3 weeks and not known to be back to birth weight (3 h by day, 4 h by night)
  const wb = $("#wakeby"), showWake = !run && last && ad != null && ad < 21 && !regainedAt();
  wb.hidden = !showWake;
  if (showWake) {
    const due3 = last.start + 3 * 3600000, gap = isNightHour(due3) ? 4 : 3, due = last.start + gap * 3600000;
    wb.classList.toggle("due", t >= due);
    wb.innerHTML = (t < due ? `Si dorm, desperta-la cap a les ${hm(due)}` : `Fa més de ${gap} h: si dorm, desperta-la per menjar`)
      + `<small>Fins que recuperi el pes de naixement. Ja l'ha recuperat? <u>Apunta el pes</u> i això desapareix.</small>`;
  }
  const rv = REVIEWS.filter(r => ad != null && ad >= r.at && !store.get("nana-review-" + r.id)).pop();
  $("#review").hidden = !rv;
  if (rv) {
    $("#review").innerHTML = `<b>📋 ${rv.t}</b><ul>${rv.li.map(x => `<li>${x}</li>`).join("")}</ul><button id="rvDone">Fet</button>`;
    $("#rvDone").onclick = () => { store.set("nana-review-" + rv.id, "1"); renderNow(); };
  }
  const peeT = ad != null && ad < 5 ? Math.max(1, Math.floor(ad) + 1) : TARGET.pees, pooT = ad != null && ad < 42 ? 2 : 0;
  $("#cFeeds").textContent = s.feeds;
  $("#cPees").textContent = s.pees; $("#tPees").textContent = `/${peeT}`; $("#cPees").parentElement.classList.toggle("done", s.pees >= peeT);
  $("#cPoos").textContent = s.poos; $("#tPoos").textContent = pooT ? `/${pooT}` : ""; $("#cPoos").parentElement.classList.toggle("done", !!pooT && s.poos >= pooT);
  const v = $("#vitd"); v.classList.toggle("done", s.vitd); v.textContent = s.vitd ? "Vitamina D ✓ feta" : "Vitamina D · pendent";
  // tiles + the pinned feed bar
  const lastD = S.events.find(e => e.kind === "diaper");
  $("#tFeed").classList.toggle("live", !!run);
  $("#tFeedSub").innerHTML = run ? "menjant ara" : ns ? `següent: <b>${SIDE[ns]}</b>` : "";
  $("#tDiaperSub").textContent = lastD ? `últim ${ago(lastD.start)}` : "";
  const dock = $("#dock");
  if (run && dock.hidden) dock.classList.remove("open");
  dock.hidden = !run; document.body.classList.toggle("has-dock", !!run);
  if (!run && dock.classList.contains("open")) { dock.classList.remove("open"); syncScrim(); }
  if (run) {
    const segs = run.data.segs, cur = segs[segs.length - 1];
    $$("#fSide button").forEach(b => b.classList.toggle("on", b.dataset.side === cur.side));
    $$("#fPos button").forEach(b => b.classList.toggle("on", b.dataset.pos === cur.pos));
    $("#stale").hidden = (t - run.start) < STALE_MIN * MIN;
    tick();
  }
  window.renderPixel?.();
  // today
  const ol = $("#today");
  ol.innerHTML = s.ev.length ? s.ev.map(li).join("") : `<li class="empty">Res encara avui</li>`;
}
function tick() {
  const run = running(); if (!run) return;
  $("#ftimer").textContent = clock(now() - run.start);
  const sd = segDur(run);
  $("#segnow").innerHTML = sd.map(x => `${SIDE1[x.side]} ${POS[x.pos].toLowerCase()} ${Math.round(x.ms / MIN)}'`).join(" → ");
  const cur = sd[sd.length - 1];
  $("#dTimer").textContent = clock(now() - run.start);
  $("#dSeg").textContent = `${SIDE[cur.side]} · ${POS[cur.pos]}`;
}
setInterval(tick, 1000);
setInterval(() => { if (!document.hidden) renderNow(); }, 30000);

function describe(e) {
  if (e.kind === "feed") {
    const sd = segDur(e);
    const w = e.end ? `🤱 Menjada · ${dur(e.end - e.start)}` : `🤱 Menjant…`;
    return { w, d: sd.map(x => `${SIDE1[x.side]} ${POS[x.pos].toLowerCase()} ${Math.round(x.ms / MIN)}'`).join(" → ") + (e.end ? ` · fins ${hm(e.end)}` : "") };
  }
  if (e.kind === "diaper") {
    const x = e.data, parts = [];
    if (x.pee) parts.push(x.pee_dark ? `<span class="flag">💧 Pipí fosc</span>` : "💧 Pipí");
    if (x.poo) {
      const c = COLORS.find(c => c.k === x.color);
      parts.push(c ? `💩 Caca <span class="${c.warn ? "flag" : ""}"><i class="dot" style="background:${c.c}"></i>${c.k}${c.warn ? " ⚠️" : ""}</span>` : "💩 Caca");
    }
    return { w: parts.join(" + "), d: x.note ? esc(x.note) : "" };
  }
  if (e.kind === "note") {
    const x = e.data;
    const tags = x.tags.map(t => TAG[t] || esc(t));
    let w = tags.join(" · ") || "✍️ Nota";
    if (x.temp != null) w += ` <span class="${x.temp >= 38 ? "flag" : ""}">${x.temp.toFixed(1)} °C</span>`;
    return { w, d: x.text ? esc(x.text) : "" };
  }
  if (e.kind === "vitd") return { w: "💊 Vitamina D", d: "" };
  if (e.kind === "weight") return { w: `${e.data.birth ? "👶 Naixement" : "⚖️ Pes"} · ${kg(e.data.g)}`, d: e.data.where ? esc(e.data.where) : "" };
  if (e.kind === "height") return { w: `📏 Talla · ${cm(e.data.cm)}`, d: e.data.where ? esc(e.data.where) : "" };
  return { w: e.kind, d: "" };
}
function li(e) {
  const x = describe(e);
  return `<li data-id="${e.id}"><span class="t">${hm(e.start)}</span><span class="w">${x.w}${x.d ? `<span class="d">${x.d}</span>` : ""}</span></li>`;
}

// ---------- actions: feed ----------
function openDock() { $("#dock").classList.add("open"); syncScrim(); }
function closeDock() { $("#dock").classList.remove("open"); syncScrim(); }
function syncScrim() { $("#scrim").hidden = $("#sheet").hidden && !$("#dock").classList.contains("open"); }
$("#dockMini").onclick = ev => { if (!ev.target.closest("#dStopMini")) openDock(); };
$("#dockClose").onclick = closeDock;
$("#tFeed").onclick = () => { if (running()) return openDock(); feedSheet(); };
function feedSheet() {
  const ns = nextSide();
  let back = 0;
  openSheet(`
    <button class="grip" data-close aria-label="Tanca"></button>
    <h3>🤱 Quin pit?</h3>
    <div class="big2">
      ${["L", "R"].map(k => `<button class="bigbtn ${k === ns ? "next" : ""}" data-start="${k}">${SIDE[k]}${k === ns ? "<small>toca aquest</small>" : ""}</button>`).join("")}
    </div>
    <div class="backrow" id="bk">Ha començat: <button data-back="0" class="on">ara</button><button data-back="5">fa 5'</button><button data-back="10">fa 10'</button><button data-back="15">fa 15'</button></div>`);
  $("#bk").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; back = +b.dataset.back; $$("#bk button").forEach(x => x.classList.toggle("on", x === b)); };
  $$("#sheet [data-start]").forEach(b => b.onclick = async () => {
    const j = await api("api/feed/start", { side: b.dataset.start, pos: "normal", back_min: back });
    closeSheet(); if (j) openDock();  // straight to posture, then it folds into the bar
  });
}
$("#fSide").onclick = ev => { const b = ev.target.closest("button"); if (b) api("api/feed/switch", { side: b.dataset.side }); };
$("#fPos").onclick = ev => { const b = ev.target.closest("button"); if (b) api("api/feed/switch", { pos: b.dataset.pos }); };
async function stopFeed() {
  const run = running(); if (!run) return;
  const j = await api("api/feed/stop", {});
  closeDock();
  if (j) toast(`Menjada desada · ${dur(now() - run.start)}`, "Desfés", () => api(`api/events/${run.id}`, { end: null }), "Edita", () => editEvent(run.id));
}
$("#fStop").onclick = stopFeed;
$("#dStopMini").onclick = stopFeed;
$("#staleFix").onclick = () => { const run = running(); if (run) { closeDock(); editEvent(run.id, true); } };

// ---------- actions: vitamin D ----------
$("#vitd").onclick = async () => {
  const d0 = dayStart(now()), v = S.events.find(e => e.kind === "vitd" && inDay(e, d0));
  if (v) { if (confirm("Desmarcar la vitamina D d'avui?")) api(`api/events/${v.id}`, { delete: true }); return; }
  await api("api/events", { kind: "vitd", day_start: d0 });
  toast("Vitamina D ✓");
};

// ---------- actions: diaper ----------
$("#tDiaper").onclick = () => {
  openSheet(`
    <button class="grip" data-close aria-label="Tanca"></button>
    <h3>🧷 Bolquer</h3>
    <div class="big3">
      <button class="bigbtn" data-diaper="pee"><span class="ic">💧</span>Pipí</button>
      <button class="bigbtn" data-diaper="poo"><span class="ic">💩</span>Caca</button>
      <button class="bigbtn" data-diaper="both"><span class="ic">💧💩</span>Tots dos</button>
    </div>`);
  $$("#sheet [data-diaper]").forEach(b => b.onclick = async () => {
    const k = b.dataset.diaper, data = { pee: k !== "poo", poo: k !== "pee" };
    const j = await api("api/events", { kind: "diaper", data });
    if (j) diaperSheet(j.id, true); else closeSheet();
  });
};
function diaperSheet(id, fresh) {
  const e = S.events.find(x => x.id === id); if (!e) return;
  const x = { ...e.data };
  const draw = () => {
    openSheet(`
      <h3>${fresh ? "Bolquer desat ✓" : "Bolquer"}</h3>
      <div class="row segrow" id="dk">
        <button data-k="pee" class="${x.pee && !x.poo ? "on" : ""}">💧 Pipí</button>
        <button data-k="poo" class="${x.poo && !x.pee ? "on" : ""}">💩 Caca</button>
        <button data-k="both" class="${x.pee && x.poo ? "on" : ""}">Tots dos</button>
      </div>
      ${x.pee ? `<div class="label">Pipí</div><div class="row segrow" id="pd">
        <button data-d="0" class="${!x.pee_dark ? "on" : ""}">Normal</button><button data-d="1" class="${x.pee_dark ? "on" : ""}">Fosc</button></div>` : ""}
      ${x.poo ? `<div class="label">Color de la caca</div><div class="colors" id="pc">${COLORS.map(c =>
        `<button data-c="${c.k}" class="${x.color === c.k ? "on" : ""} ${c.warn ? "warnc" : ""}"><span class="sw" style="background:${c.c}"></span>${c.k}${c.warn ? " ⚠️" : ""}</button>`).join("")}</div>` : ""}
      ${x.poo && COLOR_WARN[x.color] ? `<div class="warnbox">${COLOR_WARN[x.color]}</div>` : ""}
      <div class="label">Nota</div>
      <textarea id="dn" rows="2" placeholder="Opcional">${esc(x.note || "")}</textarea>
      ${fresh ? "" : timeRow(e)}
      <div class="actions">
        <button class="danger" id="del">${fresh ? "Desfés" : "Esborra"}</button>
        <button class="primary" id="ok">Fet</button>
      </div>`);
    $("#dk").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; x.pee = b.dataset.k !== "poo"; x.poo = b.dataset.k !== "pee";
      if (!x.pee) delete x.pee_dark; if (!x.poo) delete x.color; x.note = $("#dn").value; draw(); };
    if ($("#pd")) $("#pd").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; x.pee_dark = b.dataset.d === "1";
      $$("#pd button").forEach(y => y.classList.toggle("on", y === b)); };
    if ($("#pc")) $("#pc").onclick = ev => { const b = ev.target.closest("button"); if (!b) return;
      x.color = x.color === b.dataset.c ? undefined : b.dataset.c; x.note = $("#dn").value; draw(); };
    $("#del").onclick = () => { api(`api/events/${id}`, { delete: true }); closeSheet(); };
    $("#ok").onclick = () => {
      x.note = $("#dn").value; const body = { data: x };
      if (!fresh) Object.assign(body, readTime(e));
      api(`api/events/${id}`, body); closeSheet();
    };
  };
  draw();
}

// ---------- actions: notes ----------
$("#tExtra").onclick = () => {
  openSheet(`
    <button class="grip" data-close aria-label="Tanca"></button>
    <h3>✍️ Extra</h3>
    <div class="big3">${Object.entries(TAG).map(([k, v]) => { const [ic, ...w] = v.split(" ");
      return `<button class="bigbtn" data-tag="${k}"><span class="ic">${ic}</span>${w.join(" ")}</button>`; }).join("")}</div>`);
  $$("#sheet [data-tag]").forEach(b => b.onclick = async () => {
    const k = b.dataset.tag;
    if (k === "temperatura" || k === "nota") return noteSheet(null, k);  // these need words or a number first
    const j = await api("api/events", { kind: "note", data: { tags: [k] } });  // one tap = saved; details are optional
    if (j) noteSheet(j.id, null, true); else closeSheet();
  });
};
function noteSheet(id, tag, fresh) {
  const e = id ? S.events.find(x => x.id === id) : null;
  const x = e ? { ...e.data, tags: [...e.data.tags] } : { tags: tag && tag !== "nota" ? [tag] : [] };
  const isTemp = x.tags.includes("temperatura");
  openSheet(`
    <h3>${fresh ? `${x.tags.map(t => TAG[t] || t).join(" · ")} desat ✓` : e ? "Nota" : (TAG[tag] || "Nota")}</h3>
    ${isTemp ? `<div class="row"><input id="nt" type="text" inputmode="decimal" placeholder="°C, p. ex. 37,5" value="${x.temp ?? ""}"></div>` : ""}
    <div class="row"><textarea id="nx" rows="${fresh ? 2 : 3}" placeholder="${x.tags.length ? "Detalls (opcional)" : "Què ha passat?"}">${esc(x.text || "")}</textarea></div>
    ${fresh ? "" : e ? timeRow(e) : `<div class="label">Quan</div><div class="row segrow back" id="nb"><button data-back="0" class="on">ara</button><button data-back="10">fa 10'</button><button data-back="30">fa 30'</button><button data-back="60">fa 1h</button></div>`}
    <div class="actions">
      <button class="danger" id="del">${fresh ? "Desfés" : e ? "Esborra" : "Cancel·la"}</button>
      <button class="primary" id="ok">${fresh ? "Fet" : "Desa"}</button>
    </div>`);
  let back = 0;
  if ($("#nb")) $("#nb").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; back = +b.dataset.back; $$("#nb button").forEach(y => y.classList.toggle("on", y === b)); };
  const focus = $("#nt") || (!x.tags.length && $("#nx")); if (focus) setTimeout(() => focus.focus(), 250);
  $("#del").onclick = () => { if (e) api(`api/events/${id}`, { delete: true }); closeSheet(); };
  $("#ok").onclick = async () => {
    const data = { tags: x.tags, text: $("#nx").value };
    if ($("#nt") && $("#nt").value) data.temp = parseFloat($("#nt").value.replace(",", "."));
    if (!data.tags.length && !data.text.trim()) { closeSheet(); return; }
    if (fresh && !data.text.trim()) { closeSheet(); return; }
    if (e) await api(`api/events/${id}`, { data, ...(fresh ? {} : readTime(e)) });
    else await api("api/events", { kind: "note", data, start: now() - back * MIN });
    closeSheet();
  };
}

// ---------- editing any entry ----------
$("#today").onclick = ev => { const l = ev.target.closest("li[data-id]"); if (l) editEvent(l.dataset.id); };
$("#days").addEventListener("click", ev => { const l = ev.target.closest("li[data-id]"); if (l) editEvent(l.dataset.id); });
function timeRow(e) {
  return `<div class="label">${e.kind === "feed" ? "Inici" : "Hora"}</div><div class="row"><input id="ts" type="datetime-local" value="${toLocalInput(e.start)}"></div>`;
}
function readTime(e) { const v = $("#ts")?.value; if (!v) return {}; const t = fromLocalInput(v); return t !== e.start ? { start: t } : {}; }
function editEvent(id, stale) {
  const e = S.events.find(x => x.id === id); if (!e) return;
  if (e.kind === "diaper") return diaperSheet(id, false);
  if (e.kind === "note") return noteSheet(id);
  if (e.kind === "weight") return weightSheet(id);
  if (e.kind === "height") return heightSheet(id);
  if (e.kind === "vitd") {
    openSheet(`<h3>💊 Vitamina D</h3>${timeRow(e)}<div class="actions"><button class="danger" id="del">Esborra</button><button class="primary" id="ok">Desa</button></div>`);
    $("#del").onclick = () => { api(`api/events/${id}`, { delete: true }); closeSheet(); };
    $("#ok").onclick = () => { const b = readTime(e); if (b.start) api(`api/events/${id}`, b); closeSheet(); };
    return;
  }
  // feed: every segment's start, side and posture, plus the end
  const segs = e.data.segs.map(s => ({ ...s }));
  const endGuess = e.end ?? (stale ? Math.min(now(), segs[segs.length - 1].t + 30 * MIN) : null);
  const segHtml = () => segs.map((s, i) => `<div class="s" data-i="${i}">
      <input type="time" data-f="t" value="${toTime(s.t)}">
      <select data-f="side">${Object.entries(SIDE).map(([k, v]) => `<option value="${k}" ${s.side === k ? "selected" : ""}>${v}</option>`).join("")}</select>
      <select data-f="pos">${Object.entries(POS).map(([k, v]) => `<option value="${k}" ${s.pos === k ? "selected" : ""}>${v}</option>`).join("")}</select>
      ${i ? `<button data-rm="${i}" aria-label="Treu">✕</button>` : ""}</div>`).join("");
  openSheet(`
    <h3>🤱 Menjada</h3>
    <div class="label">${dayName(e.start)} · trams (inici · pit · postura)</div>
    <div class="segs" id="sg">${segHtml()}</div>
    <div class="label">Final</div>
    <div class="row"><input id="te" type="time" value="${endGuess ? toTime(endGuess) : ""}"></div>
    ${e.end == null && !stale ? `<p class="mute">Deixa el final buit si encara està menjant.</p>` : ""}
    <div class="actions"><button class="danger" id="del">Esborra</button><button class="primary" id="ok">Desa</button></div>`);
  const read = () => $$("#sg .s").forEach(r => { const s = segs[+r.dataset.i], i = +r.dataset.i;
    s.t = fromTime($("[data-f=t]", r).value, i ? segs[i - 1].t : s.t) ?? s.t; s.side = $("[data-f=side]", r).value; s.pos = $("[data-f=pos]", r).value; });
  $("#sg").onclick = ev => { const b = ev.target.closest("[data-rm]"); if (!b) return; read(); segs.splice(+b.dataset.rm, 1); $("#sg").innerHTML = segHtml(); };
  $("#del").onclick = () => { if (confirm("Esborrar aquesta menjada?")) { api(`api/events/${id}`, { delete: true }); closeSheet(); } };
  $("#ok").onclick = async () => {
    read(); segs.sort((a, b) => a.t - b.t);
    const end = fromTime($("#te").value, segs[segs.length - 1].t);
    if (end != null && end < segs[segs.length - 1].t) { toast("El final és abans de l'últim canvi"); return; }
    const j = await api(`api/events/${id}`, { data: { segs }, end });
    if (j) closeSheet();
  };
}

// ---------- weight ----------
function weightSheet(id) {
  const e = id ? S.events.find(x => x.id === id) : null, b = birth();
  const isBirth = e ? !!e.data.birth : !b;
  openSheet(`
    <h3>${e ? "⚖️ Pes" : "⚖️ Nou pes"}</h3>
    <div class="label">Pes (grams)</div>
    <div class="row"><input id="wg" type="text" inputmode="numeric" placeholder="p. ex. 3450" value="${e ? e.data.g : ""}"></div>
    <div class="label">Quan</div>
    <div class="row"><input id="wd" type="datetime-local" value="${toLocalInput(e ? e.start : now())}"></div>
    <div class="label">On (opcional)</div>
    <div class="row"><input id="ww" type="text" placeholder="CAP, hospital, casa…" value="${esc(e?.data.where || "")}"></div>
    ${!b || isBirth ? `<label class="chk"><input id="wb" type="checkbox" ${isBirth ? "checked" : ""}> És el pes de naixement (l'hora d'aquest marca la seva edat)</label>` : ""}
    <div class="actions">
      <button class="danger" id="del">${e ? "Esborra" : "Cancel·la"}</button>
      <button class="primary" id="ok">Desa</button>
    </div>`);
  if (!e) setTimeout(() => $("#wg").focus(), 250);
  $("#del").onclick = () => { if (e && confirm("Esborrar aquest pes?")) api(`api/events/${id}`, { delete: true }); closeSheet(); };
  $("#ok").onclick = async () => {
    const g = parseInt(($("#wg").value || "").replace(/[^0-9]/g, ""), 10);
    if (!(g >= 1000 && g <= 25000)) { toast("Escriu el pes en grams, p. ex. 3450"); return; }
    const data = { g, birth: !!$("#wb")?.checked, where: $("#ww").value.trim() }, start = fromLocalInput($("#wd").value);
    const j = e ? await api(`api/events/${id}`, { data, start }) : await api("api/events", { kind: "weight", data, start });
    if (j) closeSheet();
  };
}
function weightCard() {
  const ws = weights(), b = birth();
  if (!ws.length) return `<div class="card"><h2>Pes</h2><p class="mute">Encara cap pes. Comença pel de naixement (amb l'hora): així l'app sap la seva edat.</p><button class="addw" id="addW">＋ Afegeix un pes</button></div>`;
  const lastW = ws[ws.length - 1], prev = ws[ws.length - 2], ad = b ? (lastW.start - b.start) / DAY : null;
  const lines = [];
  if (b && lastW !== b) {
    const diff = lastW.data.g - b.data.g;
    lines.push(`${diff >= 0 ? "+" : "−"}${Math.abs(diff)} g respecte al naixement (${diff >= 0 ? "+" : "−"}${Math.abs(diff / b.data.g * 100).toFixed(1)} %)`);
  }
  if (prev) { const days = (lastW.start - prev.start) / DAY;
    if (days >= 0.5) lines.push(`${Math.round((lastW.data.g - prev.data.g) / days)} g/dia des del ${dayName(prev.start)}`); }
  const rg = regainedAt();
  if (rg) lines.push(`✓ Ha recuperat el pes de naixement (${ageLabel((rg.start - b.start) / DAY)})`);
  const pw = pctl(lastW.data.g / 1000, lastW.start);
  if (pw != null) lines.push(`percentil ≈ ${pw} (OMS, nenes)`);
  return `<div class="card"><h2>Pes</h2>
    <div class="wt"><b>${kg(lastW.data.g)}</b><span class="mute">${dayName(lastW.start)}${ad != null ? ` · ${ageLabel(ad)}` : ""}</span></div>
    ${lines.map(l => `<div class="mute">${l}</div>`).join("")}
    ${b ? growthChart(ws.map(w => [(w.start - b.start) / DAY, w.data.g / 1000]), WHO_WFA_GIRLS, { step: .5, dp: 1, base: b.data.g / 1000 }) : `<p class="mute">Afegeix el pes de naixement per veure la corba.</p>`}
    <ul class="wlist">${[...ws].reverse().map(w => `<li data-w="${w.id}"><span>${w.data.birth ? "👶 " : ""}${kg(w.data.g)}</span><span>${dayName(w.start)}${b && w !== b ? ` · ${ageLabel((w.start - b.start) / DAY)}` : ""}${w.data.where ? ` · ${esc(w.data.where)}` : ""}</span></li>`).join("")}</ul>
    <button class="addw" id="addW">＋ Afegeix un pes</button></div>`;
}
// a measure over age on the WHO curves (P3–P97 band, P15/P85, median); pts = [[age days, value]]
function growthChart(pts, T, o) {
  const kgAt_ = (z, d) => kgAt(z, d, T);
  const W = 340, H = 180, l = 30, r = 6, top = 8, bot = 20;
  const maxD = Math.min(730, Math.max(28, Math.ceil((pts[pts.length - 1][0] + 14) / 7) * 7));
  const step = maxD <= 120 ? 1 : 7, ds = []; for (let d = 0; d <= maxD; d += step) ds.push(d);
  const lo = Math.min(kgAt_(-1.881, 0), ...pts.map(p => p[1])) - o.step / 5, hi = Math.max(kgAt_(1.881, maxD), ...pts.map(p => p[1])) + o.step / 5;
  const x = d => l + d / maxD * (W - l - r), y = v => top + (hi - v) / (hi - lo) * (H - top - bot);
  const line = z => ds.map((d, i) => `${i ? "L" : "M"}${x(d).toFixed(1)},${y(kgAt_(z, d)).toFixed(1)}`).join("");
  const band = line(-1.881) + ds.slice().reverse().map(d => `L${x(d).toFixed(1)},${y(kgAt_(1.881, d)).toFixed(1)}`).join("") + "Z";
  let g = `<path class="band" d="${band}"/><path class="pc" d="${line(-1.036)}"/><path class="pc" d="${line(1.036)}"/><path class="p50" d="${line(0)}"/>`;
  if (o.base != null) g += `<line x1="${l}" x2="${W - r}" y1="${y(o.base)}" y2="${y(o.base)}" stroke="var(--accent)" stroke-dasharray="3 3" opacity=".6"/>`;
  for (let v = Math.ceil(lo / o.step) * o.step; v <= hi; v += o.step) g += `<text x="2" y="${y(v) + 3}">${v.toFixed(o.dp)}</text>`;
  const tick = maxD <= 42 ? 7 : maxD <= 182 ? 28 : 91;
  for (let d = 0; d <= maxD; d += tick) g += `<text x="${x(d)}" y="${H - 5}" text-anchor="middle">${d < 91 ? (d / 7) + "s" : Math.round(d / 30.4) + "m"}</text>`;
  g += `<path class="wl" d="${pts.map((p, i) => `${i ? "L" : "M"}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join("")}"/>`;
  g += pts.map(p => `<circle class="pt" cx="${x(p[0]).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="3.5"/>`).join("");
  return `<div class="chart" style="padding:8px 0 0;box-shadow:none"><svg viewBox="0 0 ${W} ${H}" role="img">${g}</svg>
    <div class="legend"><span><i style="background:var(--soft)"></i>OMS P3–P97</span><span><i style="background:var(--mute)"></i>mitjana</span><span><i style="background:var(--accent)"></i>${esc(document.title)}</span></div></div>`;
}

// ---------- height (talla) ----------
function heightSheet(id) {
  const e = id ? S.events.find(x => x.id === id) : null;
  openSheet(`
    <h3>${e ? "📏 Talla" : "📏 Nova talla"}</h3>
    <div class="label">Talla (cm)</div>
    <div class="row"><input id="hc" type="text" inputmode="decimal" placeholder="p. ex. 52,5" value="${e ? String(e.data.cm).replace(".", ",") : ""}"></div>
    <div class="label">Quan</div>
    <div class="row"><input id="hd" type="datetime-local" value="${toLocalInput(e ? e.start : now())}"></div>
    <div class="label">On (opcional)</div>
    <div class="row"><input id="hw" type="text" placeholder="CAP, hospital, casa…" value="${esc(e?.data.where || "")}"></div>
    <div class="actions">
      <button class="danger" id="del">${e ? "Esborra" : "Cancel·la"}</button>
      <button class="primary" id="ok">Desa</button>
    </div>`);
  if (!e) setTimeout(() => $("#hc").focus(), 250);
  $("#del").onclick = () => { if (e && confirm("Esborrar aquesta talla?")) api(`api/events/${id}`, { delete: true }); closeSheet(); };
  $("#ok").onclick = async () => {
    const v = parseFloat(($("#hc").value || "").replace(",", ".").replace(/[^0-9.]/g, ""));
    if (!(v >= 30 && v <= 130)) { toast("Escriu la talla en cm, p. ex. 52,5"); return; }
    const data = { cm: Math.round(v * 10) / 10, where: $("#hw").value.trim() }, start = fromLocalInput($("#hd").value);
    const j = e ? await api(`api/events/${id}`, { data, start }) : await api("api/events", { kind: "height", data, start });
    if (j) closeSheet();
  };
}
function heightCard() {
  const hs = heights(), b = birth();
  if (!hs.length) return `<div class="card"><h2>Talla</h2><p class="mute">Encara cap talla. Apunta la del CAP o l'hospital.</p><button class="addw" id="addH">＋ Afegeix una talla</button></div>`;
  const last = hs[hs.length - 1], prev = hs[hs.length - 2], ad = ageDays(last.start), lines = [];
  if (prev) { const d = last.data.cm - prev.data.cm; lines.push(`${d >= 0 ? "+" : "−"}${cm(Math.abs(d))} des del ${dayName(prev.start)}`); }
  const p = pctl(last.data.cm, last.start, WHO_LFA_GIRLS);
  if (p != null) lines.push(`percentil ≈ ${p} (OMS, nenes)`);
  const pts = b ? hs.map(h => [(h.start - b.start) / DAY, h.data.cm]).filter(x => x[0] >= 0) : [];
  return `<div class="card"><h2>Talla</h2>
    <div class="wt"><b>${cm(last.data.cm)}</b><span class="mute">${dayName(last.start)}${ad != null ? ` · ${ageLabel(ad)}` : ""}</span></div>
    ${lines.map(l => `<div class="mute">${l}</div>`).join("")}
    ${pts.length ? growthChart(pts, WHO_LFA_GIRLS, { step: 2, dp: 0 }) : ""}
    <ul class="wlist">${[...hs].reverse().map(h => `<li data-h="${h.id}"><span>${cm(h.data.cm)}</span><span>${dayName(h.start)}${b ? ` · ${ageLabel((h.start - b.start) / DAY)}` : ""}${h.data.where ? ` · ${esc(h.data.where)}` : ""}</span></li>`).join("")}</ul>
    <button class="addw" id="addH">＋ Afegeix una talla</button></div>`;
}

// ---------- tap the name / avatar: her measures at a glance ----------
function measuresSheet() {
  const w = weights().pop(), h = heights().pop();
  const row = (ic, label, val, e, T, v) => {
    const p = e ? pctl(v, e.start, T) : null;
    return `<div class="meas"><span class="ic">${ic}</span><div><small>${label}</small><b>${e ? val : "–"}</b>
      <span class="mute">${e ? `${dayName(e.start)}${p != null ? ` · percentil ≈ ${p}` : ""}` : "encara cap"}</span></div></div>`;
  };
  openSheet(`
    <h3>${esc(document.title)}${ageLabel(ageDays(now())) ? ` <span class="mute">· ${ageLabel(ageDays(now()))}</span>` : ""}</h3>
    ${row("⚖️", "Pes", w && kg(w.data.g), w, WHO_WFA_GIRLS, w && w.data.g / 1000)}
    ${row("📏", "Talla", h && cm(h.data.cm), h, WHO_LFA_GIRLS, h && h.data.cm)}
    <div class="actions">
      <button class="primary" id="mW">＋ Pes</button>
      <button class="primary" id="mH">＋ Talla</button>
    </div>
    <button class="addw" id="mAll">Corbes i historial a Pediatre</button>
    ${skinRow()}`);
  $("#skin").onclick = skinClick;
  $("#mW").onclick = () => weightSheet(null);
  $("#mH").onclick = () => heightSheet(null);
  $("#mAll").onclick = () => { closeSheet();
    $(".tabs [data-tab='hist']").click(); $("#hist .subtabs [data-sub='ped']").click(); };
}
$(".top h1").onclick = measuresSheet;

$("#wakeby").onclick = () => weightSheet(null);
$("#ped").addEventListener("click", ev => {
  if (ev.target.closest("#addW")) return weightSheet(null);
  if (ev.target.closest("#addH")) return heightSheet(null);
  const w = ev.target.closest("[data-w]"); if (w) return weightSheet(w.dataset.w);
  const h = ev.target.closest("[data-h]"); if (h) heightSheet(h.dataset.h);
});

// ---------- sheet + toast ----------
function openSheet(html) { $("#dock").classList.remove("open"); $("#sheet").innerHTML = html; $("#sheet").hidden = false; syncScrim();
  const g = $("#sheet [data-close]"); if (g) g.onclick = closeSheet; }
function closeSheet() { $("#sheet").hidden = true; $("#sheet").innerHTML = ""; syncScrim(); }
$("#scrim").onclick = () => { closeSheet(); closeDock(); };
let toastT;
function toast(msg, act, fn, act2, fn2) {
  const t = $("#toast"); t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button data-a="1">${esc(act)}</button>` : ""}${act2 ? `<button data-a="2">${esc(act2)}</button>` : ""}`; t.hidden = false;
  if (act) $("[data-a='1']", t).onclick = () => { t.hidden = true; fn(); };
  if (act2) $("[data-a='2']", t).onclick = () => { t.hidden = true; fn2(); };
  clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, act ? 5000 : 2200);
}

// ---------- tabs ----------
$(".tabs").onclick = ev => { const b = ev.target.closest("button"); if (!b) return;
  $$(".tabs button").forEach(x => x.classList.toggle("on", x === b));
  $$("main.tab").forEach(m => m.hidden = m.id !== b.dataset.tab);
  if (b.dataset.tab === "hist") renderHist(); if (b.dataset.tab === "son") renderSleep(); window.scrollTo(0, 0); };
$("#hist .subtabs").onclick = ev => { const b = ev.target.closest("button"); if (!b) return;
  $$("#hist .subtabs button").forEach(x => x.classList.toggle("on", x === b));
  $$(".sub").forEach(s => s.hidden = s.id !== b.dataset.sub); renderHist(); };

// ---------- history ----------
const openDays = new Set();
function allDays(n) {
  const out = [], first = S.events.length ? dayStart(S.events[S.events.length - 1].start) : dayStart(now());
  for (let d = dayStart(now()), i = 0; d >= first && (!n || i < n); d = dayStart(d - DAY / 2), i++) out.push(d);
  return out;
}
function renderHist() {
  const sub = $$(".sub").find(s => !s.hidden)?.id;
  if (sub === "days") renderDays(); else if (sub === "charts") renderCharts(); else if (sub === "ped") renderPed();
}
function renderDays() {
  $("#days").innerHTML = allDays().map(d => {
    const s = summary(d), open = openDays.has(d);
    return `<div class="day"><button data-day="${d}"><div class="dh"><span>${dayName(d)}</span><span class="mute">${open ? "▲" : "▼"}</span></div>
      <div class="ds">${s.feeds} menjades${s.feedMs ? ` (${dur(s.feedMs)})` : ""} · ${s.pees} pipís · ${s.poos} caques · Vit D <span class="${s.vitd ? "ok" : "no"}">${s.vitd ? "✓" : "✗"}</span></div></button>
      ${open ? `<ol class="timeline">${s.ev.map(li).join("") || `<li class="empty">Res</li>`}</ol>` : ""}</div>`;
  }).join("");
  $$("#days [data-day]").forEach(b => b.onclick = () => { const d = +b.dataset.day; openDays.has(d) ? openDays.delete(d) : openDays.add(d); renderDays(); });
}
function bars(days, series, opts) {
  const W = 340, H = 140, pad = 18, n = days.length, bw = (W - pad) / n;
  const max = Math.max(opts.min || 1, opts.target || 0, ...days.map((d, i) => series.reduce((a, s) => a + s.v[i], 0))) * 1.1;
  const y = v => H - 16 - (v / max) * (H - 26);
  let g = "";
  days.forEach((d, i) => {
    let base = 0;
    series.forEach(s => { const v = s.v[i]; if (!v) return;
      g += `<rect x="${pad + i * bw + 2}" y="${y(base + v)}" width="${bw - 4}" height="${y(base) - y(base + v)}" rx="3" fill="${s.c}"/>`; base += v; });
    if (opts.labels) g += `<text x="${pad + i * bw + bw / 2}" y="${y(base) - 3}" text-anchor="middle">${opts.fmt ? opts.fmt(base) : base || ""}</text>`;
    if (i % 2 === 0 || n <= 7) g += `<text x="${pad + i * bw + bw / 2}" y="${H - 3}" text-anchor="middle">${new Date(d).getDate()}</text>`;
  });
  if (opts.target) g += `<line x1="${pad}" x2="${W}" y1="${y(opts.target)}" y2="${y(opts.target)}" stroke="var(--accent)" stroke-dasharray="4 3"/>
    <text x="2" y="${y(opts.target) + 3}">${opts.target}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`;
}
function renderCharts() {
  const days = allDays(14).reverse(), sums = days.map(summary);
  $("#charts").innerHTML = `
    <div class="chart"><h4>Menjades per dia</h4>${bars(days, [{ v: sums.map(s => s.feeds), c: "var(--accent)" }], { labels: true })}</div>
    <div class="chart"><h4>Durada mitjana <small>minuts per menjada</small></h4>${bars(days, [{ v: sums.map(s => Math.round(s.avgMs / MIN)), c: "#c9a27e" }], { min: 30, labels: true })}</div>
    <div class="chart"><h4>Bolquers per dia <small>objectiu 6 pipís</small></h4>${bars(days, [{ v: sums.map(s => s.pees), c: "var(--pee)" }, { v: sums.map(s => s.poos), c: "var(--poo)" }], { target: TARGET.pees, labels: true })}
      <div class="legend"><span><i style="background:var(--pee)"></i>pipís</span><span><i style="background:var(--poo)"></i>caques</span></div></div>`;
}
function longestGap(d0) {
  const fs = feeds().filter(e => e.start < d0 + DAY && e.start >= d0 - DAY).map(e => e.start).sort((a, b) => a - b);
  let g = 0; for (let i = 1; i < fs.length; i++) if (fs[i] >= d0) g = Math.max(g, fs[i] - fs[i - 1]);
  return g;
}
function renderPed() {
  const days = allDays(7), t0 = days[days.length - 1];
  const short = d => new Date(d).toLocaleDateString("ca-ES", { weekday: "short", day: "numeric" }).replace(",", "");
  const rows = days.map(d => { const s = summary(d); return `<tr><td>${short(d)}</td>
    <td class="${s.feeds < TARGET.feeds && d !== dayStart(now()) ? "no" : ""}">${s.feeds}</td><td>${s.avgMs ? Math.round(s.avgMs / MIN) + "'" : "–"}</td>
    <td>${longestGap(d) ? dur(longestGap(d)) : "–"}</td>
    <td class="${s.pees < TARGET.pees && d !== dayStart(now()) ? "no" : ""}">${s.pees}${s.darkPees ? ` <span class="flag">(${s.darkPees} fosc)</span>` : ""}</td>
    <td>${s.poos}</td><td class="${s.vitd ? "" : "no"}">${s.vitd ? "✓" : "✗"}</td></tr>`; }).join("");
  const flags = [];
  S.events.filter(e => e.start >= t0).forEach(e => {
    if (e.kind === "diaper" && WARN_COLORS.has(e.data.color)) flags.push([e.start, `💩 Caca ${e.data.color} ⚠️${e.data.note ? ` · ${esc(e.data.note)}` : ""}`]);
    if (e.kind === "diaper" && e.data.pee_dark) flags.push([e.start, `💧 Pipí fosc${e.data.note ? ` · ${esc(e.data.note)}` : ""}`]);
    if (e.kind === "note" && (e.data.temp != null || e.data.tags.some(t => t === "vòmit" || t === "mocs" || t === "plor fort") || e.data.text))
      flags.push([e.start, `${describe(e).w}${e.data.text ? ` · ${esc(e.data.text)}` : ""}`]);
  });
  const all = days.map(summary), totF = all.reduce((a, s) => a + s.feeds, 0), totFm = all.reduce((a, s) => a + s.feedMs, 0);
  const colors = {}; all.forEach(s => s.poColors.forEach(c => colors[c] = (colors[c] || 0) + 1));
  $("#ped").innerHTML = weightCard() + heightCard() + `
    <div class="card"><h2>Últims 7 dies</h2>
      <p>${totF} menjades (${(totF / days.length).toFixed(1)}/dia), mitjana ${totF ? Math.round(totFm / totF / MIN) : 0} min ·
      ${all.reduce((a, s) => a + s.pees, 0)} pipís · ${all.reduce((a, s) => a + s.poos, 0)} caques${Object.keys(colors).length ? ` (${Object.entries(colors).map(([k, v]) => `${k} ${v}`).join(", ")})` : ""} ·
      Vit D ${all.filter(s => s.vitd).length}/${days.length} dies</p>
      <table class="ped"><tr><th>Dia</th><th>Menj.</th><th>Mitj.</th><th>Màx. pausa</th><th>Pipís</th><th>Caques</th><th>Vit D</th></tr>${rows}</table>
    </div>
    <div class="card"><h2>Per comentar</h2>
      ${flags.length ? `<ul class="flags">${flags.sort((a, b) => b[0] - a[0]).map(([t, w]) => `<li><span class="when">${dayName(t)} · ${hm(t)}</span>${w}</li>`).join("")}</ul>`
        : `<p class="mute">Res destacable aquesta setmana.</p>`}
    </div>`;
}

// ---------- start ----------
applyNight();
// home-screen shortcuts (Android long-press on the icon): ?do=feed starts on the next side, ?do=stop stops
const DO = new URLSearchParams(location.search).get("do");
if (DO) history.replaceState(null, "", location.pathname);
async function doShortcut() {
  await load();
  if (DO === "feed") {
    if (running()) return openDock();
    const j = await api("api/feed/start", { side: "next", pos: "normal" });
    const r = running();
    if (j && r) toast(`Menjada començada · ${SIDE[r.data.segs[0].side]}`, "Desfés", () => api(`api/events/${r.id}`, { delete: true }), "Canvia", () => api("api/feed/switch", { side: r.data.segs[0].side === "L" ? "R" : "L" }));
  }
  if (DO === "stop") { if (running()) stopFeed(); else toast("No hi ha cap menjada en marxa"); }
}
if (DO) doShortcut();
try { const c = JSON.parse(localStorage.getItem("nana-state") || "null"); if (c) { S = { events: c.events, version: -1, outfit: c.outfit }; render(); } } catch {}
load(); listen();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
