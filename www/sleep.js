"use strict";
// Son: what the research says about baby sleep, a timeline of what's coming (from her age), and a rough
// estimate of her nights from the feed log. Reading only: nothing here writes to the log.
// Rules for the content: only what studies support, each point with its source; no "regressions" as fixed events,
// no wake-window numbers, no sleep training before 6 months. Not medical advice.
// An optional data/sleep.json (outside the repo) adds a family's own reading list: see renderSleepOwn.

// ---------- what the research says (folds) ----------
const SLEEP_GUIDE = [
  { t: "🛏️ Son segur, sempre", li: [
    "Sempre panxa amunt, en una superfície ferma i plana, sense res més al bressol: ni coixins, ni protectors, ni peluixos, ni mantes soltes.",
    "A la vostra habitació però no al vostre llit, com a mínim els 6 primers mesos (millor fins a l'any).",
    "Mai adormir-se amb ella al sofà o en una butaca: és el lloc més perillós de tots.",
    "Ni fum a casa ni roba de més: si té el pit o el clatell suats, li sobra roba.",
    "Si s'adorm a la cadireta del cotxe, a la motxilla o al cotxet, passa-la al bressol quan pugueu.",
  ], src: "AAP 2022 (son segur), NHS, Lullaby Trust" },
  { t: "🌗 El dia i la nit s'aprenen", li: [
    "En néixer no té rellotge intern: dorm a estones repartides pel dia i la nit.",
    "El ritme de dia i nit apareix cap a les 8–12 setmanes (melatonina i cortisol comencen a fer cicle).",
    "Hi ajuda: llum i vida normal de dia (sortir a fora), i de nit foscor, veu baixa i menjades curtes i avorrides.",
  ], src: "McGraw 1999, Joseph 2015, Harrison 2004" },
  { t: "🔁 Rutina sí, rellotge rígid no", li: [
    "El que té més suport és una rutina d'anar a dormir: els mateixos passos cada nit (per exemple bany, menjada, cançó, llum apagada).",
    "Com més nits es fa, més bé: s'adormen abans, es desperten menys i dormen més.",
    "Cap estudi ha comparat un horari fix amb un de flexible. Uns mateixos passos en un altre lloc també funcionen (de viatge, a casa dels avis).",
    "Es pot començar quan vulgueu; els estudis la proven a partir dels 3–6 mesos.",
  ], src: "Mindell 2009, Mindell 2015" },
  { t: "😢 El plor de les primeres setmanes", li: [
    "Plorar més cada setmana és normal: el plor fa pic cap a les 5–6 setmanes i es calma cap als 3–4 mesos.",
    "Sol concentrar-se al vespre. No vol dir que no mengi prou ni que ho feu malament.",
    "Embolcallar, soroll suau, bressolar, xumet i posar-la de costat als braços (mai per dormir) ajuden a calmar-la; l'evidència és modesta però no fan mal.",
    "Si us supera, deixeu-la al bressol, sortiu un moment i respireu: mai sacsejar-la.",
    "Al pediatre si el plor és diferent (agut, feble), si té febre, si menja menys o si us preocupa.",
  ], src: "Wolke 2017 (metaanàlisi), NHS" },
  { t: "🌯 Embolcallar", li: [
    "Bé si dorm panxa amunt: una tela fina, fins a les espatlles, i els malucs fluixos (les cames doblegades, mai estirades i estretes).",
    "Res més a sobre: ni manta ni barret. Comproveu el clatell per si té calor.",
    "Es deixa de fer quan comenci a intentar girar-se (sovint entre els 2 i els 4 mesos), o si té febre.",
    "Mai embolcallada al vostre llit.",
  ], src: "Lullaby Trust, AAP" },
  { t: "🔉 Soroll blanc", li: [
    "Pot ajudar, però fluix: per sota de 50 dB (com una dutxa suau), a uns 2 metres i mai dins del bressol.",
    "Un estudi va provar 14 aparells: tots passaven de 50 dB a 30 cm al màxim, i 3 passaven de 85 dB.",
  ], src: "Hugh 2014 (Pediatrics)" },
  { t: "🌙 Les nits llargues arriben, però a ritmes molt diferents", li: [
    "Despertar-se a la nit és normal durant molt de temps, sobretot amb pit.",
    "Als 6 mesos, unes 4 de cada 10 criatures encara no fan 6 hores seguides, i això no afecta ni el seu desenvolupament ni l'estat d'ànim de la mare.",
    "Les mitjanes d'hores de son tenen marges molt amples: una criatura sana pot dormir 3 hores més o menys que una altra.",
  ], src: "Pennestri 2018, Galland 2012" },
  { t: "🎯 Entrenar el son: només més endavant, i si cal", li: [
    "Els mètodes (amb plor graduat o sense, com anar endarrerint l'hora d'anar a dormir) només s'han estudiat a partir dels 6 mesos.",
    "Hi funcionen, i el seguiment a 5 anys no va trobar cap mal en la criatura ni en el vincle.",
    "No són obligatoris: si les nits us van bé, no cal fer res.",
  ], src: "Price 2012, Gradisar 2016" },
  { t: "📊 Apuntar el son?", li: [
    "Les primeres setmanes no cal: el seu son és gairebé aleatori, i els registres dels pares sobreestimen el que dorm.",
    "Les prediccions de les apps de son (\"finestres de vigília\", \"sweet spot\") no s'han provat mai de manera independent: són costums, no recerca.",
    "Si teniu un dubte concret (per exemple a 4–6 mesos, si les nits es compliquen), un diari de 1–2 setmanes amb \"s'adorm\" i \"es desperta\" ja basta.",
    "Aquí sota, l'app estima les seves nits a partir de les menjades, sense apuntar res més.",
  ], src: "Galland 2012, recerca de la família" },
  { t: "🚩 Vigileu en qualsevol curs o llibre", li: [
    "Garanties del tipus \"dormirà tota la nit en X dies\".",
    "\"Regressions\" venudes com a fets mèdics amb data fixa.",
    "Números exactes de finestres de vigília atribuïts a \"la ciència\".",
    "Entrenar el son abans dels 6 mesos.",
    "Horaris de menjades rígids (posen en risc la llet materna).",
  ], src: "" },
  { t: "📞 Quan parlar amb el pediatre", li: [
    "Ronca cada nit, fa pauses en la respiració o respira amb esforç dormint.",
    "Costa molt de despertar-la per menjar, o està molt ensopida desperta.",
    "Un canvi brusc en el son amb febre, dolor o menjant menys.",
    "Quan les nits us estan esgotant: també és un motiu, per a vosaltres.",
  ], src: "NHS, AAP" },
];

// ---------- what's coming (age in days; [from, to]) ----------
// Only changes research supports. "why" = why sleep can change then; "do" = what helps.
const SLEEP_STEPS = [
  { at: [0, 42], t: "Son repartit pel dia i la nit", why: "Encara no té rellotge intern. Es desperta per menjar cada 2–3 hores, de dia i de nit, i la meitat del son és son actiu: es mou, fa sorolls i obre els ulls sense estar desperta.", do: "Son segur a cada son. Llum de dia i foscor de nit per anar-li ensenyant la diferència." },
  { at: [14, 84], t: "El plor fa pic (cap a les 6 setmanes)", why: "Plora més cada setmana fins a les 5–6 setmanes, sobretot al vespre, i després baixa fins als 3–4 mesos. Les tardes i els vespres poden ser difícils.", do: "Calmar-la com us funcioni (braços, embolcall, soroll suau). És una fase i passa." },
  { at: [42, 84], t: "El dia i la nit se separen", why: "Cap a les 8–12 setmanes el cos comença a fabricar melatonina de nit. Les nits s'allarguen i els dies es tornen més desperts.", do: "Seguir amb dia lluminós i nit fosca. Una rutina curta d'anar a dormir es pot començar ja." },
  { at: [56, 150], t: "Primeres tirades llargues de nit", why: "Moltes criatures fan una tirada de 4–6 hores a la primera part de la nit entre els 2 i els 4 mesos. Les edats varien molt, i amb pit sovint més tard.", do: "No cal fer res per aconseguir-ho. Si no arriba, és normal." },
  { at: [60, 120], t: "Deixar d'embolcallar", why: "Quan comença a intentar girar-se, embolcallada no podria posar les mans per apartar la cara.", do: "Treure l'embolcall als primers intents de girar-se (o un sac de dormir amb els braços fora)." },
  { at: [90, 150], t: "El son canvia de forma (cap als 4 mesos)", why: "Real i ben estudiat: el son madura i passa a tenir cicles com els d'un adult, amb despertars breus entre cicle i cicle. Si s'adorm sempre de la mateixa manera (al pit, als braços), pot demanar-la a cada despertar. Popularment se'n diu \"regressió dels 4 mesos\", però no és cap retrocés: és un pas endavant.", do: "Paciència unes setmanes. Si les nits es compliquen molt, és el moment de llegir sobre opcions (sense pressa: els mètodes s'estudien des dels 6 mesos)." },
  { at: [120, 210], t: "Es gira tota sola", why: "Practicar habilitats noves (girar-se, i més tard asseure's, gatejar o posar-se dreta) la pot despertar uns dies.", do: "Posar-la sempre panxa amunt. Si es gira tota sola en totes dues direccions, la podeu deixar en la postura que triï." },
  { at: [183, 365], t: "6 mesos: més opcions", why: "Ja pot dormir a la seva habitació (millor si espereu a l'any). És l'edat a partir de la qual s'han estudiat els mètodes per ensenyar-la a dormir, si els necessiteu.", do: "Només si les nits no us funcionen. Si us van bé, no cal canviar res." },
  { at: [240, 330], t: "Angoixa de separació", why: "Cap als 8–10 mesos entén que, si no us veu, és que heu marxat. Pot despertar-se i plorar per buscar-vos, i costar-li més d'adormir-se.", do: "Rutina previsible i comiats tranquils. També passa." },
  { at: [365, 548], t: "De dues migdiades a una", why: "Entre els 12 i els 18 mesos passa de dues migdiades a una. Uns dies o setmanes de transició, cansada al vespre.", do: "Avançar una mica l'hora d'anar a dormir els dies que fa una sola migdiada." },
  { at: [548, 1096], t: "Resistència a anar a dormir i pors", why: "Cap als 2–3 anys apareixen el \"no vull anar a dormir\" i les pors de nit, perquè la imaginació creix. Molts canvis (germà, escola, bressol a llit) es noten en el son.", do: "Rutina igual cada nit, límits tranquils i clars. El bressol pot quedar fins que s'escapi (sovint cap als 2–3 anys)." },
  { at: [1096, 1826], t: "Adeu a la migdiada", why: "Moltes criatures deixen la migdiada entre els 3 i els 5 anys.", do: "Si un dia no la fa, una estona tranquil·la i anar a dormir una mica abans." },
];
// things people expect that the research does not support (shown under the timeline)
const SLEEP_MYTHS = [
  ["\"Regressions\" dels 8, 12 i 18 mesos", "No hi ha estudis que les mostrin com a fets amb data. El que sí que hi ha: fites (moure's, angoixa de separació, migdiades) que poden canviar el son uns dies, cada criatura quan li toca."],
  ["Les dents", "Poden molestar uns pocs dies al voltant de cada dent que surt (Macknin 2000), no setmanes seguides."],
  ["Finestres de vigília exactes", "Són costums de les apps i dels cursos, no recerca. Fixeu-vos en els seus senyals de son."],
];

const SLEEP_AHEAD = 90;  // days ahead shown in full; later steps are one line

// ---------- her nights, estimated from the feed log ----------
// For each night (21:00 to 07:00) the longest time between the end of one feed and the start of the next that began
// in that night. Gaps over 9 h are left out (most likely a feed nobody logged). It's an estimate, not her sleep.
const NIGHT0 = 21, NIGHT1 = 7, MAXGAP = 9 * 3600000;
function nightStretches(n) {
  const fs = feeds().filter(e => e.end).sort((a, b) => a.start - b.start), out = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(now()); d.setHours(NIGHT1, 0, 0, 0); if (d.getTime() > now()) d.setDate(d.getDate() - 1);
    d.setDate(d.getDate() - i);
    const t1 = d.getTime(), t0 = new Date(t1).setHours(NIGHT0 - 24, 0, 0, 0);
    let best = 0, nFeeds = 0;
    for (let j = 0; j < fs.length; j++) {
      const s = fs[j].start;
      if (s >= t0 && s < t1) nFeeds++;
      const nx = fs[j + 1]; if (!nx) continue;
      const gap = nx.start - fs[j].end;
      if (fs[j].end >= t0 && fs[j].end < t1 && gap > 0 && gap <= MAXGAP) best = Math.max(best, gap);
    }
    out.push({ night: t0, longest: best, feeds: nFeeds });
  }
  return out.reverse();  // oldest first
}
const median = a => { const s = a.filter(x => x > 0).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const dec = v => v.toLocaleString("ca-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const hours = ms => (ms / 3600000).toLocaleString("ca-ES", { maximumFractionDigits: 1 }) + " h";

function sleepNights() {
  const ns = nightStretches(14), have = ns.filter(n => n.longest > 0);
  if (have.length < 3) return `<div class="card"><h2>Les seves nits</h2><p class="mute">Quan hi hagi unes quantes nits de menjades apuntades, aquí sortirà la seva tirada més llarga de cada nit (una estimació a partir de les menjades).</p></div>`;
  const last = ns.slice(-7), prev = ns.slice(0, 7);
  const mL = median(last.map(n => n.longest)), mP = median(prev.map(n => n.longest));
  const fL = last.filter(n => n.longest).map(n => n.feeds), fP = prev.filter(n => n.longest).map(n => n.feeds);
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  let trend = "";
  if (mP && prev.filter(n => n.longest).length >= 3) {
    const diff = mL - mP;
    trend = Math.abs(diff) < 30 * MIN ? "Semblant a la setmana anterior."
      : diff > 0 ? `${hours(diff)} més que la setmana anterior: les nits s'allarguen.`
      : `${hours(-diff)} menys que la setmana anterior. Passa sovint (pics de creixement, un refredat, una mala setmana) i no vol dir res tot sol.`;
  }
  const W = 340, H = 130, pad = 22, bw = (W - pad) / ns.length, maxH = Math.max(6, ...ns.map(n => n.longest / 3600000)) * 1.15;
  const y = h => H - 16 - (h / maxH) * (H - 26);
  let g = "";
  for (let h = 2; h < maxH; h += 2) g += `<line x1="${pad}" x2="${W}" y1="${y(h)}" y2="${y(h)}" stroke="var(--line)"/><text x="2" y="${y(h) + 3}">${h}h</text>`;
  ns.forEach((n, i) => {
    const x = pad + i * bw, hh = n.longest / 3600000;
    if (hh) g += `<rect x="${x + 2}" y="${y(hh)}" width="${bw - 4}" height="${y(0) - y(hh)}" rx="3" fill="${i >= ns.length - 7 ? "var(--accent)" : "var(--soft)"}"/>`;
    if (i % 2 === ns.length % 2 || ns.length <= 7) g += `<text x="${x + bw / 2}" y="${H - 3}" text-anchor="middle">${new Date(n.night).getDate()}</text>`;
  });
  return `<div class="card"><h2>Les seves nits <small class="est">estimació</small></h2>
    <div class="wt"><b>${hours(mL)}</b><span class="mute">tirada més llarga d'una nit normal, últims 7 dies</span></div>
    ${trend ? `<div class="mute">${trend}</div>` : ""}
    ${fL.length ? `<div class="mute">${dec(avg(fL))} menjades per nit${fP.length ? ` (abans ${dec(avg(fP))})` : ""}</div>` : ""}
    <div class="chart" style="padding:8px 0 0;box-shadow:none"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tirada més llarga de cada nit">${g}</svg></div>
    <p class="fine">Temps entre una menjada i la següent, de 21 a 7 h. No és el que dorm: pot estar desperta sense menjar, i si s'oblida d'apuntar una menjada surt una tirada falsa (més de 9 h no es compta).</p></div>`;
}

// ---------- the timeline ----------
function sleepTimeline() {
  const ad = ageDays(now());
  if (ad == null) return `<div class="card"><h2>Què ve ara</h2><p class="mute">Apunta el pes de naixement (amb l'hora) i aquí sortirà on és ara i què ve després.</p></div>
    <div class="card"><ol class="steps">${SLEEP_STEPS.map(s => stepLi(s, "later")).join("")}</ol></div>`;
  const nowS = SLEEP_STEPS.filter(s => s.at[0] <= ad && ad < s.at[1]);
  const soon = SLEEP_STEPS.filter(s => s.at[0] > ad && s.at[0] <= ad + SLEEP_AHEAD);
  const later = SLEEP_STEPS.filter(s => s.at[0] > ad + SLEEP_AHEAD);
  const past = SLEEP_STEPS.filter(s => s.at[1] <= ad);
  return `<div class="card"><h2>Ara · ${esc(ageLabel(ad))}</h2>
      <ol class="steps">${nowS.map(s => stepLi(s, "now")).join("") || `<li class="mute">Cap canvi especial ara mateix.</li>`}</ol></div>
    ${soon.length ? `<div class="card"><h2>Els propers 3 mesos</h2><ol class="steps">${soon.map(s => stepLi(s, "soon", ad)).join("")}</ol></div>` : ""}
    ${later.length ? `<div class="card"><h2>Més endavant</h2><ol class="steps">${later.map(s => stepLi(s, "later")).join("")}</ol></div>` : ""}
    ${past.length ? `<details class="fold"><summary>Ja passat (${past.length})</summary><ol class="steps">${past.map(s => stepLi(s, "past")).join("")}</ol></details>` : ""}
    <details class="fold"><summary>El que no està demostrat</summary><ul class="myths">${SLEEP_MYTHS.map(([t, d]) => `<li><b>${t}</b>${d}</li>`).join("")}</ul></details>`;
}
function ageRange([a, b]) {
  const f = d => d < 84 ? `${Math.round(d / 7)} setm.` : d < 730 ? `${Math.round(d / 30.4)} m` : `${Math.round(d / 365)} anys`;
  return a === 0 ? `fins a ${f(b)}` : `${f(a)} – ${f(b)}`;
}
function stepLi(s, k, ad) {
  if (k === "later") return `<li class="later"><span class="when">${ageRange(s.at)}</span><b>${s.t}</b></li>`;
  const left = k === "soon" ? s.at[0] - ad : 0;
  const when = k !== "soon" ? ageRange(s.at) : left < 14 ? `d'aquí a ${Math.max(1, Math.round(left))} dies` : `d'aquí a ${Math.round(left / 7)} setmanes`;
  return `<li class="${k}"><span class="when">${when}</span><b>${s.t}</b>
    <p>${s.why}</p><p class="do">${s.do}</p></li>`;
}

// ---------- the family's own reading list (optional data/sleep.json, never in the repo) ----------
let OWN_SLEEP = null;
async function loadOwnSleep() {
  try { const r = await fetch("api/sleep", { cache: "no-store" }); OWN_SLEEP = r.ok ? await r.json() : {}; } catch { OWN_SLEEP ??= {}; }
}
const safeUrl = u => typeof u === "string" && /^https:\/\/[^\s"'<>]+$/.test(u) ? u : null;
const link = (u, txt) => { const s = safeUrl(u); return s ? `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${esc(txt || s.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""))}</a>` : ""; };
function renderSleepOwn() {
  const o = OWN_SLEEP;
  if (!o || !Array.isArray(o.courses) || !o.courses.length) return "";
  const tags = a => Array.isArray(a) ? a.map(x => `<span class="tag">${esc(x)}</span>`).join("") : "";
  return `<div class="card"><h2>${esc(o.title || "Cursos i llibres")}</h2>
    ${o.pick ? `<p class="pick">${esc(o.pick)}</p>` : ""}
    ${o.note ? `<p class="mute">${esc(o.note)}</p>` : ""}
    <ol class="courses">${o.courses.map(c => `<li><details class="fold in"><summary><span><b>${esc(c.name || "")}</b><span class="mute">${esc(c.meta || "")}</span></span></summary>
      <p>${esc(c.why || "")}</p><div class="tags">${tags(c.tags)}</div>${link(c.url, c.url_text)}</details></li>`).join("")}</ol>
    ${Array.isArray(o.extras) && o.extras.length ? `<details class="fold in"><summary>Extres gratuïts</summary><ul class="myths">${o.extras.map(x => `<li><b>${esc(x.name || "")}</b>${esc(x.text || "")} ${link(x.url, x.url_text)}</li>`).join("")}</ul></details>` : ""}
    ${Array.isArray(o.skip) && o.skip.length ? `<details class="fold in"><summary>Coneguts, però no a la llista</summary><ul class="myths">${o.skip.map(x => `<li><b>${esc(x.name || "")}</b>${esc(x.text || "")}</li>`).join("")}</ul></details>` : ""}
    ${o.updated ? `<p class="fine">Actualitzat ${esc(o.updated)}${o.by ? ` · ${esc(o.by)}` : ""}</p>` : ""}</div>`;
}

// ---------- the tab ----------
const sleepOpen = new Set(JSON.parse(store.get("nana-sleep-open") || "[]"));
function renderSleep() {
  const sub = $("#son .subtabs .on")?.dataset.ssub || "ara";
  const box = $("#sonBody");
  if (sub === "ara") {
    box.innerHTML = sleepTimeline();
    $("#sonBody .card").insertAdjacentHTML("afterend", sleepNights());  // her nights right under "Ara"
  }
  else if (sub === "saber") box.innerHTML = `<div class="card"><h2>Què diu la recerca</h2>${SLEEP_GUIDE.map((g, i) => `<details class="fold in" data-g="${i}" ${sleepOpen.has(i) ? "open" : ""}><summary>${g.t}</summary>
      <ul>${g.li.map(x => `<li>${x}</li>`).join("")}</ul>${g.src ? `<p class="fine">Fonts: ${g.src}</p>` : ""}</details>`).join("")}
      <p class="fine">No és consell mèdic. Davant de qualsevol dubte, el pediatre.</p></div>`;
  else {
    if (OWN_SLEEP == null) { box.innerHTML = `<p class="mute">Carregant…</p>`; loadOwnSleep().then(renderSleep); return; }
    box.innerHTML = renderSleepOwn() || `<div class="card"><h2>Cursos i llibres</h2><p class="mute">Encara cap llista. Es pot posar a <code>data/sleep.json</code> (mira el README).</p></div>`;
  }
  $$("#sonBody details[data-g]").forEach(d => d.ontoggle = () => {
    d.open ? sleepOpen.add(+d.dataset.g) : sleepOpen.delete(+d.dataset.g); store.set("nana-sleep-open", JSON.stringify([...sleepOpen])); });
}
$("#son .subtabs").onclick = ev => { const b = ev.target.closest("button"); if (!b) return;
  $$("#son .subtabs button").forEach(x => x.classList.toggle("on", x === b)); store.set("nana-sleep-sub", b.dataset.ssub); renderSleep(); };
{ const s = store.get("nana-sleep-sub"); if (s) $$("#son .subtabs button").forEach(x => x.classList.toggle("on", x.dataset.ssub === s)); }
