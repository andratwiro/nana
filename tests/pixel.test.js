const test = require("node:test"), assert = require("node:assert");
const P = require("../www/pixel.js");
const H = 3600000, at = (d, h, m = 0) => new Date(2026, 5, d, h, m).getTime();
const feed = (s, min = 20) => ({ id: "f" + s, kind: "feed", start: s, end: min == null ? null : s + min * 60000, data: {} });
const nappy = s => ({ id: "d" + s, kind: "diaper", start: s, end: null, data: { pee: true } });

test("the mood follows the log", () => {
  const ev = [feed(at(10, 10)), nappy(at(10, 10))], m = (h, min, night = false, e = ev) => P.mood(e, at(10, h, min), night);
  assert.ok(m(10, 30).happy);
  assert.deepEqual([m(12, 0).hungry, m(12, 40).hungry, m(13, 5).hungry], [0, 1, 2]);
  assert.deepEqual([m(14, 50).smelly, m(15, 5).smelly], [false, true]);
  assert.ok(m(11, 30, true).asleep); assert.ok(!m(13, 5, true).asleep);
  const eating = m(15, 5, false, [feed(at(10, 15), null), ...ev]);
  assert.deepEqual([eating.eating, eating.hungry, eating.smelly], [true, 0, true]);
  assert.deepEqual([P.mood([], at(10, 12), false).hungry, P.mood([], at(10, 12), false).smelly], [0, false]);
});

test("her own rhythm replaces the defaults, within limits", () => {
  const ev = [], slow = [];
  for (let d = 1; d < 10; d++) { for (let h = 7; h < 21; h += 2) ev.push(feed(at(d, h))); slow.push(nappy(at(d, 8)), nappy(at(d, 20))); }
  const r = P.rhythm([...ev, ...slow], at(10, 6));
  assert.deepEqual(r.feed.day, [2, 2]);
  assert.equal(r.diaper.day[1], 9);          // 12 h gaps are unlogged nappies, not a rhythm
  assert.deepEqual(P.rhythm([], at(10, 6)).diaper.night, [5.5, 6.5]);
});

test("every piece of the wardrobe draws, and an unknown one falls back", () => {
  for (const [rail, items] of Object.entries(P.RAILS)) for (const id of Object.keys(items))
    for (const o of [{ happy: true }, { eating: true, full: 1 }, { hungry: 2, smelly: true }, { asleep: true }])
      assert.ok(P.draw({ full: 0, hungry: 0, ...o }, 9, false, false, false, { [rail]: id }).every(c => /^#[0-9a-f]{3,6}$/i.test(c)), id);
  assert.deepEqual(P.dressed({ hat: "constructor", suit: "tigre" }), { hat: "gorra", suit: "tigre", specs: "res" });
});

const on = (y, m, d, birth) => P.festa(new Date(y, m - 1, d, 12).getTime(), birth).map(r => r.f.id);
test("the calendar repeats itself every year", () => {
  assert.equal(P.FESTES.length, 16);  // a pack that breaks is skipped: here it must not
  for (let y = 2026; y < 2045; y++) for (const [m, d, id] of [[1, 5, "reis"], [1, 7], [2, 1], [3, 8, "vuitm"], [4, 23, "santjordi"], [6, 23, "santjoan"], [6, 24, "santpere"], [6, 29, "santpere"], [6, 30],
    [8, 1, "estiu"], [9, 25, "misericordia"], [11, 1, "castanyada"], [11, 25, "vintn"], [12, 7], [12, 25, "nadal"], [12, 26, "reis"], [12, 31, "reis"]]) {
    const got = on(y, m, d); if (id) assert.ok(got.includes(id), `${y}-${m}-${d} ${got}`); else if (m !== 2) assert.deepEqual(got, [], `${y}-${m}-${d}`);
  }
  // Easter: 28 March 2027, 16 April 2028, 1 April 2029
  assert.deepEqual([on(2027, 3, 28), on(2028, 4, 16), on(2029, 4, 1), on(2027, 3, 30)], [["pasqua"], ["pasqua"], ["pasqua"], []]);
  assert.deepEqual([on(2027, 2, 3), on(2027, 2, 4), on(2027, 2, 10), on(2027, 2, 11), on(2027, 5, 27)], [[], ["carnaval"], ["carnaval"], [], ["corpus"]]);
  assert.deepEqual([on(2027, 5, 9), on(2027, 5, 16), on(2027, 5, 18), on(2026, 3, 1)], [["trestombs", "trapezi"], ["trapezi"], ["trapezi"], ["trestombs"]]);
  const b = new Date(2025, 9, 28, 4).getTime();  // born on a feast: hers is shorter, so it is the one you see
  assert.deepEqual([on(2026, 10, 27, b), on(2025, 10, 28, b)], [["aniversari", "castanyada"], ["castanyada"]]);
});

test("the preview shows every festa once, the running one first", () => {
  const ids = P.parade(new Date(2026, 11, 30, 12).getTime(), new Date(2026, 5, 10).getTime()).map(r => r.f.id);
  assert.equal(ids[0], "reis"); assert.equal(new Set(ids).size, 16); assert.equal(ids.length, 20);  // four have a second look
});

test("every festa draws, tapped or not, day and night", () => {
  for (const f of P.FESTES) for (const date of [new Date(2027, 5, 28), new Date(2027, 11, 31)]) for (const left of [0, 1, 5]) for (const night of [false, true]) {
    const run = { f, day: 0, left, year: 2027, birth: new Date(2025, 0, 1).getTime(), date };
    for (const tap of [null, ...(f.tap?.out || []).flatMap((_, gift) => [0, 3, 8, 14, 22, 40, 99].map(n => ({ n, gift })))])
      assert.ok(P.draw({ hungry: 0, full: 0 }, 5 + (tap?.n || 0), night, false, false, null, false, run, tap).every(c => /^#[0-9a-f]{3,6}$/i.test(c)), f.id);
  }
  for (const f of P.FESTES) if (f.id !== "vintn") assert.ok(f.wear.suit?.length, `${f.id} has no costume of its own`);
  assert.ok(!P.FESTES.find(f => f.id === "vintn").tap);
  const tio = P.FESTES.find(f => f.id === "nadal").tap; assert.deepEqual([tio.at(12, 38), tio.at(48, 30), tio.at(14, 12)], [true, false, false]);
  for (const f of P.FESTES) if (f.tap) assert.ok(!f.tap.at(48, 25), f.id);  // she herself always opens the wardrobe
});

test("a festa's clothes go back in the box when it ends", () => {
  const run = (y, m, d) => P.festa(new Date(y, m - 1, d, 12).getTime()), oct = run(2027, 10, 30), nov = run(2027, 11, 10);
  for (const [k, r] of Object.entries(P.FESTIVE)) for (const id of r) assert.ok(P.RAILS[k][id], id);
  assert.deepEqual([P.out("suit", "castanyera", oct), P.out("suit", "castanyera", nov), P.out("suit", "tigre", nov)], [true, false, true]);
  const o = { hat: "mocador", suit: "castanyera", specs: "sol", day: { hat: "llac", suit: "dino", specs: "res" } };
  assert.deepEqual(P.worn(o, oct), { hat: "mocador", suit: "castanyera", specs: "sol" });
  assert.deepEqual(P.worn(o, nov), { hat: "llac", suit: "dino", specs: "sol" });
  assert.deepEqual(P.worn({ hat: "mocador", suit: "castanyera", specs: "res" }, nov), { hat: "gorra", suit: "bodi", specs: "res" });
  assert.deepEqual(P.worn({ hat: "__proto__", day: 3 }, nov), { hat: "gorra", suit: "bodi", specs: "res" });
});

test("every scene draws only real colours", () => {
  for (const o of [{ asleep: true }, { eating: true, full: 1, smelly: true }, { hungry: 2, smelly: true }, { happy: true, sun: true }])
    for (const night of [false, true]) for (let t = 0; t < 60; t += 7)
      assert.ok(P.draw({ full: 0, hungry: 0, ...o }, t, night, t % 2 === 0, true).every(c => /^#[0-9a-f]{3,6}$/i.test(c)));
});
