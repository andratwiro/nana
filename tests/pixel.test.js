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

test("the tió gives every present, and only where he stands", () => {
  if (!P.TIO) return;  // out of season
  P.TIO.gifts.forEach((_, gift) => { for (let n = 0; n < 30; n += 3)
    assert.ok(P.draw({ hungry: 0, full: 0 }, 5, false, false, false, null, false, { n, gift }).every(c => /^#[0-9a-f]{3,6}$/i.test(c))); });
  assert.deepEqual([P.TIO.at(12, 38), P.TIO.at(48, 30), P.TIO.at(14, 12)], [true, false, false]);
});

test("every scene draws only real colours", () => {
  for (const o of [{ asleep: true }, { eating: true, full: 1, smelly: true }, { hungry: 2, smelly: true }, { happy: true, sun: true }])
    for (const night of [false, true]) for (let t = 0; t < 60; t += 7)
      assert.ok(P.draw({ full: 0, hungry: 0, ...o }, t, night, t % 2 === 0, true).every(c => /^#[0-9a-f]{3,6}$/i.test(c)));
});
