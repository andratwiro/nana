"use strict";
// The festes of the year (docs/pixel.md): what stands in the room, and which clothes come out, on which days. Every year by itself.
// Festes.add(kit => ({ festes, hat, suit, specs })): pixel.js calls it with its drawing kit. A family's own ones: data/festes.js.
// A festa: { id, n, when(year, {birth}) → [first, last] day or null, draw(b, t, {tap, day, left, year, birth, date, night}), wear: {hat: [ids], suit: [ids], specs: [ids]},
//   faces(run) → a name for each different look it has (for the preview), tap: { at(x, y), say, out: [what comes of it] } }. tap in draw = { n: frames since, gift: which out }. The shortest one running is the one you see.
const Festes = (() => {
  const packs = [], day = (y, m, d) => new Date(y, m - 1, d), plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const easter = y => { const a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30,
    l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, m = (a + 11 * h + 22 * l) / 451 | 0, q = h + l - 7 * m + 114; return day(y, q / 31 | 0, q % 31 + 1); };
  // the nth weekday (0 = Sunday) of a month
  const nth = (y, m, wd, n) => plus(day(y, m, 1), (wd - day(y, m, 1).getDay() + 7) % 7 + 7 * (n - 1));
  const fixed = (m1, d1, m2, d2) => y => [day(y, m1, d1), day(y + (m2 < m1 ? 1 : 0), m2, d2)];
  const num = d => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  // every festa running at `ms`, the shortest first
  function on(list, ms, ctx = {}) {
    const date = new Date(ms), today = num(date), Y = date.getFullYear(), out = [];
    for (const f of list) for (const y of [Y - 1, Y]) {
      const w = f.when(y, ctx); if (!w) continue;
      const [a, z] = w.map(num); if (today >= a && today <= z) out.push({ f, len: z - a, day: today - a, left: z - today, year: y, date, ...ctx });
    }
    return out.sort((a, b) => a.len - b.len);
  }
  return { packs, add: fn => packs.push(fn), day, plus, easter, nth, fixed, on };
})();

Festes.add(kit => {
  const { W, C, Layer, shape, gift, flag, bunting, text, guy, K, RED, REDD, GOLD, WINE, TURQ, NAVY, STAR, curl, temples, skirt, lens } = kit;
  const { day, plus, easter, nth, fixed } = Festes, right = (x, y) => x > 66 && y > 12, left = (x, y) => x < 30 && y > 22;
  const LILA = "#8a4fb0", LILAD = "#5f3280", RAINBOW = ["#e23b3b", "#f08a2c", "#ffd35c", "#3f9f5a", "#2f62b0", LILA], MIX = [RED, C.yellow, "#3f8f5a", "#2f62b0", C.pink];

  // ---------- Nadal: the tree and the tió ----------
  const GIFTS = [
    { n: "un regal!", rows: [".Y.Y.Y.", "..YYY..", "RRRYRRR", "RRRYRRR", "YYYYYYY", "RRRYRRR"], map: { R: "#2f62b0", Y: C.yellow } },
    { n: "torró!", rows: ["TTTTTTTT", "TWTTWTTT", "TTTWTTWT", "TWTTTTTT", "DDDDDDDD"], map: { T: "#efd7a4", W: "#a9744f", D: "#c99b5e" } },
    { n: "una mandarina!", rows: ["...G...", ".OOGOO.", "OOOOOOO", "OLOOOOO", "OOOOOOO", ".OOOOO."], map: { O: "#f08a2c", L: "#ffc27a", G: "#3f8f5a" } },
    { n: "uns mitjons!", rows: ["WW.WW..", "RR.RR..", "RR.RR..", "WW.WW..", "RRRRRR.", "RRRRRRR"], map: { W: "#fff", R: RED } },
    { n: "una ovelleta!", rows: [".WWWW..", "WWWWWKK", "WWWWWKK", "WWWWW..", ".K..K.."], map: { W: "#fff", K: "#5a4a44" } },
    { n: "una ceba! Canta més fort", rows: ["...G...", "...G...", ".PPLPP.", "PPLPLPP", "PPLPLPP", ".PPPPP."], map: { G: "#7fae4e", P: "#c98a5a", L: "#e7b98d" } },
  ];
  const nadal = (b, t, { tap }) => {
    // the tree: three tiers, a star, lights that take turns
    shape(b, l => l.r(82, 40, 4, 4, C.hair)); shape(b, l => l.r(79, 43, 10, 3, RED));
    shape(b, l => { for (const [y, n, w] of [[18, 7, 1], [24, 8, 2], [31, 9, 3]]) for (let j = 0; j < n; j++) { const h = Math.round(w + j * .8); l.r(84 - h, y + j, 2 * h, 1, j === n - 1 ? "#2f6b45" : "#3f8f5a"); } });
    b.s(81, 14, STAR, { X: C.yellow });
    [[83, 21], [86, 23], [81, 27], [85, 28], [88, 30], [79, 36], [83, 34], [87, 35], [90, 38], [81, 38], [85, 38]].forEach(([x, y], i) => {
      const lit = (Math.floor(t / 6) + i) % 3; b.r(x, y, 1, 1, lit ? [C.yellow, "#ff7a6b", "#a9dbf0"][i % 3] : "#2f6b45"); });
    // the tió: a log on two legs under his blanket, looking at her. Tapped, he shakes and out it comes
    const q = new Layer(), n = tap ? tap.n : 99, dx = n < 10 ? (n % 2 ? 1 : -1) : 0;
    shape(q, l => { l.r(17, 42, 2, 4, "#96613f"); l.r(21, 42, 2, 4, "#96613f"); });
    shape(q, l => { l.r(4, 35, 16, 8, "#96613f"); l.r(4, 41, 16, 2, "#7a4b2f"); l.e(20, 38.5, 4, 4.4, "#e3b98a"); });
    shape(q, l => l.r(5, 34, 10, 8, RED));
    for (let x = 5; x < 15; x++) for (let y = 34; y < 42; y++) if (x % 4 === 2 || y % 4 === 0) q.p(x, y, x % 4 === 2 && y % 4 === 0 ? "#fff" : "#f2b9a8");
    shape(q, l => { l.r(17, 33, 7, 2, RED); l.r(16, 31, 6, 2, RED); l.r(14, 31, 3, 3, RED); });
    q.r(17, 34, 7, 1, K);
    q.r(18, 37, 1, 2, C.line); q.r(22, 37, 1, 2, C.line); q.r(20, 38, 1, 2, "#e2493f"); q.p(18, 40, C.line); q.r(19, 41, 3, 1, C.line); q.p(22, 40, C.line);
    q.d.forEach((c, i) => { if (c) b.p(i % W + dx, i / W | 0, c); });
    gift(b, tap, 8, 32, 20, 8, GIFTS);
  };

  // ---------- Reis: the three of them, the camel, her shoes; 31 December, the Home dels Nassos ----------
  const ROYAL = [
    { n: "or!", rows: ["..YYY..", ".YLYYY.", "YYYYYYY", "BBBBBBB", "BBYYYBB", "BBBBBBB"], map: { Y: GOLD, L: "#fff3c4", B: "#8d3b4a" } },
    { n: "encens!", rows: ["..W.W..", "...W...", "..W....", ".GGGGG.", "GGGGGGG", ".GGGGG.", "..GGG.."], map: { W: "#e9e2d0", G: GOLD } },
    { n: "mirra! (I això què és?)", rows: ["..GG..", "..BB..", ".BBBB.", "BBLBBB", "BBBBBB", ".BBBB."], map: { G: GOLD, B: TURQ, L: "#bfeef0" } },
    { n: "carbó dolç!", rows: [".KKKK..", "KKWKKK.", "KKKKKKK", "KWKKWKK", ".KKKKK."], map: { K: "#3a363b", W: "#8d8790" } },
    { n: "un cavallet de cartró!", rows: [".BB....", "BBB...B", "..BRRBB", "..BBBB.", "..B..B.", "RRRRRRR"], map: { B: "#c98a5a", R: RED } },
    { n: "un xumet nou!", rows: ["..YYY..", ".Y...Y.", ".YYYYY.", "PPPPPPP", "..WWW..", "..WWW.."], map: { Y: "#8fc4dd", P: C.pink, W: "#f3e2b0" } },
  ];
  const king = (b, x, top, robe, trim, skin, beard, crown) => {
    shape(b, l => { for (let y = top + 11; y < 45; y++) { const h = Math.round(3 + (y - top - 11) * .13); l.r(x - h, y, 2 * h + 1, 1, robe); } });
    b.r(x, top + 12, 1, 44 - top - 12, trim); for (let y = top + 13; y < 44; y += 4) b.p(x + (y % 8 < 4 ? -2 : 2), y, trim);
    shape(b, l => { l.r(x - 3, top + 4, 7, 6, skin); if (beard) { l.r(x - 3, top + 7, 7, 3, beard); l.r(x - 2, top + 10, 5, 2, beard); } l.r(x - 3, top + 1, 7, 3, crown); for (const a of [-3, 0, 3]) l.p(x + a, top, crown); });
    b.p(x, top + 2, RED); b.p(x - 2, top + 5, C.line); b.p(x + 2, top + 5, C.line); b.r(x - 1, top + 8, 3, 1, beard ? "#a8584a" : C.line);
  };
  const reis = (b, t, { tap, date }) => {
    const nose = date.getMonth() === 11 && date.getDate() === 31, hop = i => tap && tap.n < 12 && (tap.n + i * 2) % 6 < 3 ? 1 : 0, q = Math.floor(t / 5) % 4;
    b.s(79, 6 - (q === 1 ? 1 : 0), ["...X...", ".X.X.X.", "..XXX..", "XXXXXXX", "..XXX..", ".X.X.X.", "...X..."], { X: C.yellow }); for (let i = 0; i < 6; i++) b.p(87 + i, 10 + i * .6, i % 2 === q % 2 ? "#fff3c4" : GOLD);
    king(b, 71, 21 - hop(0), "#2f62b0", GOLD, C.skin, "#f4f0ea", GOLD);
    king(b, 81, 19 - hop(1), "#3f8f5a", "#fff3c4", C.skin, "#9a5a32", GOLD);
    king(b, 91, 21 - hop(2), WINE, GOLD, "#7a4a30", null, GOLD);
    if (nose) {  // as many noses as days left in the year: today, one, and what a nose
      shape(b, l => { l.r(9, 36, 4, 9, NAVY); l.r(14, 36, 4, 9, NAVY); l.r(8, 30, 11, 8, "#5d5a63"); l.e(13, 26, 5, 4.6, C.skin); l.r(7, 21, 13, 2, K); l.r(9, 17, 9, 4, K); });
      shape(b, l => { l.e(20, 27, 4.4, 2.4, C.blush); }); b.p(12, 25, C.line); b.p(16, 25, C.line); b.r(12, 29, 4, 1, C.line); b.r(9, 20, 9, 1, RED);
      shape(b, l => { l.r(22, 45, 11, 1, "#fff"); [5, 4, 2, 1].forEach((k, j) => { for (let i = 0; i < k; i++) l.r(28 - k + i * 2, 43 - j * 2, 2, 2, (i + j) % 2 ? "#b9d66a" : "#8fb545"); }); });  // and the twelve grapes
    } else {
      const c = "#d9a566", d = "#b98246", nod = t % 30 < 15 ? 0 : 1;
      shape(b, l => { for (const x of [4, 8, 16, 20]) l.r(x, 37, 2, 9, d); l.e(13, 34, 10.4, 4.6, c); l.e(9, 29, 3.4, 4, c); l.e(16, 29, 3.4, 4, c); l.r(21, 25 + nod, 3, 9 - nod, c); l.e(25, 25 + nod, 3.6, 2.4, c); l.r(22, 22 + nod, 2, 2, d); });
      b.p(25, 24 + nod, C.line); b.r(27, 26 + nod, 2, 1, C.line);
      shape(b, l => l.r(10, 30, 6, 7, RED)); b.r(10, 32, 6, 1, GOLD); b.r(10, 36, 6, 1, GOLD); b.p(12, 34, GOLD); b.p(14, 34, GOLD);
      shape(b, l => { l.e(29, 44.5, 2, 1.6, RED); l.r(27, 42, 2, 3, RED); }); b.r(27, 42, 2, 1, "#fff"); b.p(27, 41, C.yellow);
    }
    gift(b, tap, 77, 27, -11, 13, ROYAL);
  };

  // ---------- Carnaval ----------
  const carnaval = (b, t, { tap, left: rest }) => {
    bunting(b, t, MIX);
    for (let i = 0; i < 26; i++) { const x = (i * 37 + 11) % W, y = (i * 13 + t * (tap && tap.n < 25 ? 1.6 : .4) * (1 + i % 3 * .4)) % 47; b.p(x + Math.sin((t + i * 5) / 7), y, MIX[i % 5]); }
    // his majesty the Carnestoltes
    const w = t % 12 < 6 ? 0 : 1;
    shape(b, l => { l.r(77, 37, 4, 8, "#2f62b0"); l.r(83, 37, 4, 8, C.yellow); l.e(82, 33, 7, 6.4, (x, y) => (x + y) % 6 < 3 ? RED : C.yellow); l.e(73, 32 - w * 3, 2, 2, "#fff"); l.e(91, 30 + w * 3, 2, 2, "#fff"); });
    shape(b, l => { l.e(82, 22, 6, 5.6, C.skin); for (let i = 0; i < 9; i++) l.e(74 + i * 2, 28, 1.6, 1.4, i % 2 ? "#fff" : C.pink); });
    shape(b, l => { l.r(77, 14, 11, 3, GOLD); for (const x of [77, 82, 87]) l.r(x, 11, 1, 4, GOLD); });
    b.r(77, 20, 11, 3, LILA); b.p(79, 21, "#fff"); b.p(85, 21, "#fff"); b.r(81, 23, 2, 2, RED); b.r(79, 26, 7, 1, C.line); b.p(78, 25, C.line); b.p(86, 25, C.line);
    if (rest === 0) {  // Ash Wednesday: the sardine
      shape(b, l => { l.r(5, 40, 22, 5, "#4a3a3f"); }); shape(b, l => { l.e(15, 38, 8, 2.6, "#9fb6c4"); l.r(22, 36, 3, 5, "#7d98a8"); }); b.p(10, 37, C.line); for (let x = 13; x < 21; x += 3) b.p(x, 38, "#7d98a8");
    } else {
      shape(b, l => { l.e(10, 33, 6, 4.4, "#fff"); }); shape(b, l => { l.e(20, 38, 6, 4.4, "#2c2830"); });
      b.r(7, 32, 2, 1, C.line); b.r(12, 32, 2, 1, C.line); b.p(7, 35, C.line); b.r(8, 36, 5, 1, C.line); b.p(13, 35, C.line);
      b.r(17, 37, 2, 1, "#fff"); b.r(22, 37, 2, 1, "#fff"); b.r(18, 40, 5, 1, "#fff"); b.p(17, 41, "#fff"); b.p(23, 41, "#fff");
    }
  };

  // ---------- Pasqua: the palm until Saturday, the mona from Sunday ----------
  const FIGURES = [
    { n: "un ou de xocolata!", rows: ["..BB..", ".BBBB.", "YYYYYY", "BBBBBB", "BLBBBB", ".BBBB."], map: { B: "#7a4a2a", L: "#b98246", Y: C.yellow } },
    { n: "un pollet!", rows: [".YYY..", "YKYYO.", "YYYY..", "YYYYYY", ".YYYY.", "..O.O."], map: { Y: C.yellow, K: C.line, O: "#f08a2c" } },
    { n: "una ploma!", rows: ["....PP", "...PPP", "..PWP.", ".PWP..", ".WP...", "W....."], map: { P: C.pink, W: "#fff" } },
    { n: "un conill de xocolata!", rows: [".B.B.", ".B.B.", ".BBB.", ".BKB.", "BBBBB", "BBBBB"], map: { B: "#7a4a2a", K: "#fff" } },
  ];
  const pasqua = (b, t, { tap, left: rest }) => {
    if (rest > 1) {
      const sway = Math.sin(t / 9);
      shape(b, l => { for (let y = 10; y < 45; y++) { const x = 82 + sway * (44 - y) * .05; l.r(x, y, 2, 1, "#e6c65a"); if (y < 38 && y % 2) for (const s of [-1, 1]) { const n = 2 + Math.min(6, (y - 8) * .4); for (let k = 0; k < n; k++) l.r(x + s * k + (s > 0 ? 1 : 0), y - k * .8, 1, 2, k > n - 2 ? "#fff0ac" : y % 4 === 1 ? "#d9b544" : "#e6c65a"); } } });
      shape(b, l => { l.e(83, 36, 3, 2, C.pink); l.r(80, 38, 2, 5, C.pink); l.r(85, 38, 2, 4, C.pink); });
      shape(b, l => { for (let i = 0; i < 9; i++) l.e(8 + i * 2, 37 - Math.abs(i - 4) % 3 * 2, 1.8, 2.6, "#8fa86a"); l.r(15, 38, 2, 7, "#7a5a3a"); }); b.r(12, 41, 8, 2, RED);  // the olive branch
      return;
    }
    shape(b, l => { l.r(68, 42, 27, 3, "#e9e2d0"); l.e(81, 38, 11.4, 4.6, "#7a4a2a"); l.r(70, 34, 23, 5, "#7a4a2a"); l.e(81, 34, 11.4, 2.6, "#9a6238"); });
    for (let i = 0; i < 8; i++) b.e(71 + i * 3, 41, 1, 1, i % 2 ? C.yellow : C.pink);
    shape(b, l => l.e(82, 26, 5, 7, "#5f3820")); b.r(77, 25, 11, 2, C.yellow); b.r(78, 28, 9, 1, C.pink); b.r(80, 21, 1, 3, "#a9744f");
    shape(b, l => { l.e(73, 30, 2.6, 2.4, C.yellow); l.e(73, 27, 1.8, 1.7, C.yellow); }); b.p(72, 27, C.line); b.p(71, 28, "#f08a2c");
    const h = t % 20 < 4 ? 1 : 0; shape(b, l => { l.e(14, 40 - h, 5, 4.6, "#fff"); l.e(14, 33 - h, 4, 3.4, "#fff"); l.r(11, 25 - h, 2, 6, "#fff"); l.r(16, 25 - h, 2, 6, "#fff"); });
    b.r(11, 26 - h, 1, 4, C.pink); b.r(16, 26 - h, 1, 4, C.pink); b.p(12, 32 - h, C.line); b.p(16, 32 - h, C.line); b.p(14, 34 - h, C.pink);
    gift(b, tap, 80, 28, -14, 12, FIGURES);
  };

  // ---------- Sant Jordi ----------
  const ROSE = ["..RR...", ".RDRR..", ".RRDR..", "..RR...", "...G...", ".G.G...", "..GG.G.", "...GG..", "...G..."], ROSEMAP = { R: RED, D: REDD, G: "#3f8f5a" };
  const santjordi = (b, t, { tap }) => {
    flag(b, 8, 23, 14, 9, "senyera", t);
    shape(b, l => { l.r(5, 42, 12, 3, "#2f62b0"); l.r(6, 39, 11, 3, WINE); l.r(4, 36, 12, 3, "#3f8f5a"); }); b.r(6, 44, 10, 1, "#fff"); b.r(7, 41, 9, 1, "#fff"); b.r(5, 38, 10, 1, "#fff");
    shape(b, l => l.s(20, 36, ROSE, ROSEMAP));
    const g = "#4f9f57", d = "#37773f", hot = tap && tap.n < 26, y = t % 24 < 12 ? 0 : 1;
    shape(b, l => { l.e(92, 40, 4, 2.4, g); l.e(83, 37, 7.6, 6.4, g); l.r(77, 42, 4, 3, d); l.r(86, 42, 4, 3, d); l.r(77, 25 + y, 5, 12, g); l.e(76, 24 + y, 5.6, 3.8, g); l.e(71, 26 + y, 3, 2.2, g); });
    shape(b, l => { for (let i = 0; i < 6; i++) l.r(85 + i, 24 + i + (t % 12 < 6 ? 0 : 1), 1 + (i < 4 ? 6 - i : 1), 2, "#c9573f"); });
    b.e(83, 38, 4, 4, "#d9e8a6"); b.p(75, 22 + y, "#fff"); b.p(74, 22 + y, C.line); b.p(69, 25 + y, C.line); for (const [a, c] of [[79, 20], [82, 25], [83, 29]]) b.r(a, c + y, 1, 2, C.yellow);
    if (hot) for (let i = 0; i < 9; i++) { const p = (tap.n * 1.3 + i * 3) % 26; b.s(68 - p * .7, 23 + y + Math.sin(i * 2 + tap.n / 3) * (1 + p / 6), ["RR", "RR"], { R: i % 3 ? RED : C.pink }); }  // it breathes petals
    else b.s(66, 26 + y, ["RR", "RD", ".G"], ROSEMAP);
  };

  // ---------- Tres Tombs: the horse, dressed up ----------
  const trestombs = (b, t, { tap }) => {
    const c = "#a8683f", d = "#6b3f28", trot = tap && tap.n < 28 ? tap.n % 4 < 2 ? 1 : 0 : 0, nod = t % 28 < 14 ? 0 : 1;
    bunting(b, t, [RED, C.yellow]);
    shape(b, l => { for (const [x, k] of [[76, trot], [80, 1 - trot], [88, trot], [92, 1 - trot]]) l.r(x, 37, 2, 8 - (tap ? k : 0), d); l.e(85, 33, 10, 5.4, c); for (let i = 0; i < 9; i++) l.r(74 + i * .6, 20 + i + nod, 6, 2, c); l.e(72, 21 + nod, 4.6, 2.8, c); l.r(75, 16 + nod, 2, 3, c); });
    for (let i = 0; i < 6; i++) b.r(79 + i, 19 + i * 2 + nod, 2, 2, d); b.p(73, 20 + nod, C.line); b.p(68, 22 + nod, C.line);
    b.r(69, 19 + nod, 1, 5, RED); b.r(69, 19 + nod, 6, 1, RED); [RED, C.yellow, "#3f8f5a"].forEach((k, i) => b.r(75 + i, 13 + nod, 1, 3, k));
    shape(b, l => l.r(81, 28, 9, 7, WINE)); b.r(81, 33, 9, 1, GOLD); for (let i = 0; i < 9; i += 2) b.p(81 + i, 35, GOLD);
    // the cart, loaded
    shape(b, l => { l.r(2, 33, 23, 5, "#b98246"); l.r(24, 35, 7, 1, "#96613f"); }); b.r(3, 35, 21, 1, "#96613f");
    shape(b, l => { l.e(8, 30, 5, 3, "#e6c65a"); l.e(17, 30, 6, 3.4, "#d9b544"); }); for (const [x, y] of [[6, 29], [10, 30], [15, 29], [19, 31]]) b.p(x, y, "#fff0ac");
    shape(b, l => l.e(13, 40, 5, 5, "#7a4b2f")); b.e(13, 40, 3.2, 3.2, "#dcae86"); b.r(13, 36, 1, 9, "#7a4b2f"); b.r(9, 40, 9, 1, "#7a4b2f"); b.p(13, 40, C.yellow);
  };

  // ---------- Trapezi ----------
  const trapezi = (b, t, { tap }) => {
    for (let x = 0; x < W; x++) { const h = 4 + Math.abs((x % 12) - 6) * -.5 + 2; b.r(x, 0, 1, h, Math.floor(x / 6) % 2 ? "#fff6e0" : RED); }  // the big top's valance
    const a = Math.sin(t / (tap && tap.n < 40 ? 4 : 8)) * .34, X = 82 + Math.sin(a) * 17, Y = 6 + Math.cos(a) * 15;
    for (let i = 0; i < 16; i++) for (const s of [-4, 4]) b.p(82 + s + (X - 82) * i / 16, 6 + (Y - 6) * i / 16, "#8a6a55");
    shape(b, l => { l.r(X - 5, Y, 11, 1, GOLD); l.r(X - 2, Y + 1, 2, 3, C.skin); l.r(X + 1, Y + 1, 2, 3, C.skin); l.r(X - 2, Y + 4, 5, 6, TURQ); l.e(X, Y + 12, 2.6, 2.4, C.skin); l.r(X - 5, Y + 12, 2, 1, C.skin); l.r(X + 4, Y + 12, 2, 1, C.skin); });
    b.r(X - 2, Y + 14, 5, 1, C.hair); b.p(X - 1, Y + 12, C.line); b.p(X + 1, Y + 12, C.line);
    shape(b, l => { l.r(74, 42, 17, 4, "#2f62b0"); }); for (let x = 75; x < 91; x += 4) b.p(x, 44, C.yellow);
    // the seal's ball, and three in the air
    shape(b, l => l.e(14, 39, 6.4, 6.4, (x, y) => Math.floor((x - 7) / 3) % 2 ? RED : C.yellow)); b.r(10, 35, 2, 2, "#fff");
    for (let i = 0; i < 3; i++) { const p = (t / 5 + i * 2.1) % 6.28; shape(b, l => l.e(14 + Math.cos(p) * 8, 27 + Math.sin(p) * 4, 1.3, 1.3, [C.pink, TURQ, C.yellow][i])); }
  };

  // ---------- Corpus: l'Ou com balla ----------
  const corpus = (b, t, { tap }) => {
    const up = (tap && tap.n < 30 ? 5 : 0) + Math.sin(t / 3) * 1.6, y = 20 - up;
    shape(b, l => { l.r(80, 38, 5, 6, "#b9b3a8"); l.e(82, 44, 9, 2, "#a39c90"); l.e(82, 36, 12, 3.4, "#cfc9bd"); }); b.e(82, 35, 10, 1.8, "#8fc4dd");
    for (let k = y + 4; k < 35; k++) b.r(82, k, 1 + (k + t) % 2, 1, (k + t) % 3 ? "#d6eef7" : "#a9dbf0"); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.p(82 + s * (1 + i), y + 4 + i * i * .7 + t % 2, "#d6eef7");
    shape(b, l => l.e(82.5, y, 2.6, 3.4, "#fffaf0"));
    for (let i = 0; i < 9; i++) { const x = 71 + i * 2.8, yy = 38 + (i % 2); b.r(x, yy, 2, 2, [RED, C.pink, "#fff", C.yellow][i % 4]); b.p(x + 1, yy + 2, "#3f8f5a"); }
    for (let x = 2; x < 28; x++) for (let j = 0; j < 7; j++) if (((x - 15) / 13) ** 2 + ((j - 3) / 3.6) ** 2 < 1) { const r = Math.hypot((x - 15) / 1.6, (j - 3) * 1.5); b.p(x, 39 + j, r < 1.7 ? C.yellow : r < 3.2 ? RED : r < 5 ? "#fff" : r < 6.6 ? C.pink : "#3f8f5a"); }  // the carpet of flowers
  };

  // ---------- Sant Joan ----------
  const fire = (b, x, y, s, t) => { for (let i = -s; i <= s; i++) { const h = (s - Math.abs(i)) * 1.9 + 2 + Math.sin(t * .8 + i * 1.7) * 2.4; for (let j = 0; j < h; j++) b.p(x + i, y - j, j > h - 2 ? RED : j > h * .5 || Math.abs(i) > s * .6 ? "#f08a2c" : j > h * .25 ? C.yellow : "#fff3c4"); } };
  const burst = (b, x, y, p, col) => { if (p > 0 && p < 12) for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; for (const k of [0, 1.5]) b.p(x + Math.cos(a) * Math.max(0, p - k), y + Math.sin(a) * Math.max(0, p - k) + p * p * .02, k ? "#fff3c4" : col); } };
  const santjoan = (b, t, { tap }) => {
    bunting(b, t, [C.yellow, "#f08a2c", RED]);
    shape(b, l => { l.r(71, 42, 22, 3, "#7a4b2f"); l.r(74, 39, 16, 3, "#96613f"); }); fire(b, 82, 40, tap && tap.n < 30 ? 10 : 8, t);
    for (let i = 0; i < 6; i++) { const q = (t * .7 + i * 7) % 30; b.p(82 + Math.sin(q / 3 + i) * 6, 28 - q, i % 2 ? C.yellow : "#f08a2c"); }
    shape(b, l => { l.r(2, 43, 26, 2, "#e9e2d0"); l.e(15, 40, 11.4, 2.8, "#d9984a"); }); for (let i = 0; i < 7; i++) b.r(5 + i * 3, 39 + i % 2, 2, 1, [RED, "#3f8f5a", "#fff3c4"][i % 3]);  // the coca
    if (tap) burst(b, 74, 13, tap.n - 4, C.pink), burst(b, 28, 9, tap.n - 10, C.yellow), burst(b, 88, 9, tap.n - 16, "#8fc4dd");
  };

  // ---------- Reus: the Mulassa and the gegants ----------
  const mulassa = (b, x, y, t, dance) => {
    const h = dance ? Math.round(Math.sin(t) * 1.5) : t % 26 < 13 ? 0 : 1, f = "#4a3226";
    shape(b, l => { for (let k = 0; k < 14; k++) { const w = 9 + k * .3; l.r(x - w, y + 6 + k, 2 * w, 1, k > 11 ? GOLD : k % 5 === 0 ? "#c8352f" : WINE); } });  // the skirts that hide who carries it
    shape(b, l => { l.e(x, y + 4, 10, 4.6, f); l.r(x - 11, y - 8 + h, 5, 13, f); l.e(x - 13, y - 9 + h, 4.8, 3.2, f); l.r(x - 11, y - 15 + h, 2, 4, f); l.r(x - 8, y - 15 + h, 2, 4, f); l.r(x + 9, y - 2, 2, 6, K); });
    b.r(x - 17, y - 8 + h, 3, 1, "#fff"); b.p(x - 14, y - 10 + h, "#fff"); b.p(x - 13, y - 10 + h, C.line); b.r(x - 11, y - 11 + h, 5, 1, RED); b.s(x - 8, y - 8 + h, ["Y", "R", "Y", "R", "Y", "R"], { Y: GOLD, R: RED });
    b.r(x - 5, y + 2, 11, 1, GOLD); for (let i = -9; i < 9; i += 4) b.p(x + i, y + 13, GOLD);
  };
  const gegant = (b, x, top, t, robe, trim, feathers, spin) => {
    const s = spin ? Math.round(Math.sin(t / 2) * 1.6) : 0; x += s;
    shape(b, l => { for (let y = top + 9; y < 45; y++) { const h = 3 + (y - top - 9) * .11; l.r(x - Math.round(h), y, Math.round(h) * 2 + 1, 1, (y - top) % 9 === 0 ? trim : robe); } });
    shape(b, l => { l.r(x - 3, top + 3, 7, 7, "#a8623c"); l.r(x - 3, top + 2, 7, 2, trim); feathers.forEach((c, i) => l.r(x - 4 + i * 2, top - 2 - (i === 2 ? 2 : i % 2), 1, 5, c)); });
    b.p(x - 1, top + 5, C.line); b.p(x + 2, top + 5, C.line); b.r(x, top + 8, 2, 1, WINE); b.r(x - 2, top + 11, 5, 1, GOLD); shape(b, l => l.r(x - 4, top + 14, 2, 5, robe)); shape(b, l => l.r(x + 4, top + 14, 2, 5, robe));
  };
  const FEATHERS = [RED, C.yellow, "#3f8f5a", "#2f62b0", "#e9e2d0"];
  const santpere = (b, t, { tap, date }) => {
    const pride = date.getMonth() === 5 && date.getDate() === 28, cols = pride ? RAINBOW : [WINE, "#fff"], n = tap ? tap.n : 99;
    bunting(b, t, cols);
    gegant(b, 73, 14, t, pride ? RAINBOW[0] : TURQ, pride ? C.yellow : GOLD, pride ? RAINBOW.slice(0, 5) : FEATHERS, n < 60); gegant(b, 88, 16, t + 5, pride ? LILA : WINE, pride ? "#3f9f5a" : TURQ, pride ? RAINBOW.slice(1) : FEATHERS, n < 60);
    mulassa(b, 19, 27, t, n < 60);
    // the tronada: the fuse runs the floor, the powder goes off behind it
    for (let x = 2; x < W; x += 4) { const p = n * 2.4 - x; if (p < 0 || n > 60) { b.r(x, 46, 2, 1, "#c98a5a"); continue; } if (p < 34) for (let j = 0; j < 7 - p / 5; j++) b.p(x + (j * 7 + n) % 3 - 1, 46 - j * 1.5, j < 2 ? "#fff" : pride ? RAINBOW[(x >> 2) % 6] : j < 4 ? C.yellow : "#cfc6bd"); }
    if (tap) [[30, 10], [66, 8], [82, 9], [20, 8]].forEach(([x, y], i) => burst(b, x, y, n - 36 - i * 4, cols[i % cols.length]));
  };
  const XUMET = ["..BB..", ".B..B.", ".BBBB.", "PPPPPP", "..WW..", "..WW.."], xumet = (c, d) => ({ B: c, P: d, W: "#f3e2b0" });
  const misericordia = (b, t, { tap }) => {
    const n = tap ? tap.n : 99;
    bunting(b, t, ["#8fc4dd", "#fff", C.pink]);
    mulassa(b, 83, 27, t, n > 14 && n < 50);
    [[74, 30], [79, 33], [84, 34], [89, 33]].forEach(([x, y], i) => b.s(x, y, ["B.B", "BBB", "PPP", ".W."], xumet([C.blue, C.yellow, "#7fae4e", C.pink][i], "#fff")));  // the ones she's been given
    gegant(b, 8, 18, t, TURQ, GOLD, FEATHERS, n < 50); gegant(b, 22, 21, t + 4, WINE, TURQ, FEATHERS, n < 50);
    if (n < 15) { const p = n / 14; shape(b, l => l.s(Math.round(50 + p * 16), Math.round(30 - p * 13 - Math.sin(p * Math.PI) * 10), XUMET, xumet(C.blue, C.pink))); }
  };

  // ---------- Estiu ----------
  const estiu = (b, t, { tap }) => {
    for (let x = 0; x < W; x++) { const w = Math.sin((x + t) / 5) > .2 ? 1 : 0; b.r(x, 33, 1, 4 + w, "#5fb4d6"); b.p(x, 37 + w, "#fff"); b.r(x, 38 + w, 1, 10 - w, (x * 7 + 3) % 11 ? "#efd7a4" : "#d9b97c"); }
    shape(b, l => { l.r(83, 14, 1, 31, "#e9e2d0"); for (let j = 0; j < 8; j++) { const h = 3 + j * 1.5; for (let a = -Math.round(h); a <= h; a++) l.p(83 + a, 12 + j, Math.floor((a / h + 1) * 2.99) % 2 ? "#fff" : RED); } });
    shape(b, l => { l.r(71, 39, 6, 6, "#2f62b0"); }); b.r(71, 40, 6, 1, C.yellow); shape(b, l => l.s(88, 39, ["..Y..", ".YYY.", "YYYYY", "YYYYY", "YYYYY"], { Y: "#d9b97c" }));
    const h = tap && tap.n < 26 ? Math.abs(Math.sin(tap.n / 4)) * 14 : 0; shape(b, l => l.e(15, 39 - h, 5.4, 5.4, (x, y) => [RED, "#fff", "#2f62b0", "#fff", C.yellow][Math.max(0, Math.min(4, Math.floor((x - 10) / 2.2)))]));
    if (t % 120 < 60) { const q = t % 60; b.s(28 + q, 5 + Math.sin(q / 6), q % 8 < 4 ? ["X...X", ".X.X.", "..X.."] : [".....", "XX.XX", "..X.."], { X: "#fff" }); }
  };

  // ---------- Castanyada ----------
  const PANELLET = [
    { n: "un panellet de pinyons!", rows: [".LLL..", "LYLYL.", "YLYLYL", "LYLYL.", ".LLL.."], map: { L: "#f3e2b0", Y: "#d9a35a" } },
    { n: "castanyes calentes!", rows: ["..BB..", ".BBBB.", "BBLBBB", "BBBBBB", ".TTTT."], map: { B: "#7a3f22", L: "#b97a52", T: "#d9b28a" } },
    { n: "un moniato!", rows: ["...PPP.", ".PPPPPP", "PPOOOPP", "PPPPPP.", ".PPP..."], map: { P: "#a8523f", O: "#f0a04b" } },
    { n: "un panellet de coco!", rows: ["..WW..", ".WWWW.", ".WVWW.", "WWWWWW", "WVWWVW"], map: { W: "#fff", V: "#e3d1b2" } },
  ];
  const castanyada = (b, t, { tap }) => {
    for (let i = 0; i < 9; i++) { const q = (t * .35 + i * 11) % 48; b.s((i * 23 + 6) % W + Math.sin(q / 4 + i) * 3, q, ["XX", ".X"], { X: ["#d9762b", "#b5532a", "#e6b03c"][i % 3] }); }
    // the old lady and her pan
    shape(b, l => { for (let y = 29; y < 45; y++) { const h = 5 + (y - 29) * .25; l.r(88 - h, y, 2 * h + 1, 1, y < 35 ? "#6b5a7a" : "#4a3f55"); } l.e(88, 23, 5.6, 5.6, "#8d3b4a"); }); b.e(87, 24, 3.6, 3.4, C.skin);
    b.r(84, 21, 6, 1, "#d9d0c8"); b.p(86, 24, C.line); b.p(89, 24, C.line); b.r(87, 26, 2, 1, C.line); b.r(84, 35, 8, 9, "#e9e2d0"); shape(b, l => l.e(87, 32, 3, 1.6, C.skin));
    shape(b, l => { l.r(70, 40, 10, 5, "#5d5a63"); l.r(68, 37, 14, 2, K); }); for (let i = 0; i < 4; i++) shape(b, l => l.e(70 + i * 3.2, 35 - (tap && tap.n < 14 && (tap.n + i) % 3 === 0 ? 4 : 0), 1.6, 1.5, "#8a4a26")); fire(b, 75, 44, 3, t);
    for (let i = 0; i < 3; i++) { const q = (t / 3 + i * 6) % 18; b.p(74 + i + Math.sin(q / 2), 31 - q, "#e9e2d0"); }
    // a cone of chestnuts, a tray of panellets
    shape(b, l => { l.r(2, 43, 25, 2, "#c9c2b5"); for (const [x, c] of [[4, "#e3c07a"], [9, "#fff"], [14, "#8a4a26"], [19, C.pink], [24, "#e3c07a"]]) l.e(x, 41, 2, 1.8, c); }); for (const x of [3, 5, 23, 25]) b.p(x, 40, "#fff3c4");
    shape(b, l => { for (let j = 0; j < 9; j++) l.r(9 + j * .5, 29 + j, 11 - j, 1, "#d9b28a"); for (const [x, y] of [[11, 27], [14, 26], [17, 27]]) l.e(x, y, 1.8, 1.7, "#7a3f22"); });
    gift(b, tap, 72, 28, -9, 12, PANELLET);
  };

  // ---------- her birthday: a candle a year ----------
  const aniversari = (b, t, { tap, year, birth }) => {
    const n = Math.min(12, year - new Date(birth).getFullYear()), out = tap && tap.n > 6 && tap.n < 40;
    bunting(b, t, MIX);
    shape(b, l => { l.r(69, 43, 26, 2, "#e9e2d0"); l.r(71, 35, 22, 8, C.pink); l.r(74, 28, 16, 7, "#fff6e0"); }); for (let x = 71; x < 93; x++) b.r(x, 35, 1, 1 + (x % 4 < 2 ? 2 : 1), "#fff"); for (let x = 75; x < 90; x += 3) b.p(x, 32, MIX[x % 5]);
    for (let i = 0; i < n; i++) { const x = Math.round(82 + (i - (n - 1) / 2) * Math.min(4, 14 / n)); b.r(x, 24, 1, 4, i % 2 ? "#8fc4dd" : RED); if (!out) b.p(x, 22 + (t + i) % 2, C.yellow), b.p(x, 23, "#f08a2c"); else b.p(x + Math.sin(tap.n / 3), 23 - (tap.n - 6) / 4, "#cfc6bd"); }
    [[7, 26, RED], [15, 23, C.yellow], [23, 27, "#8fc4dd"]].forEach(([x, y, c], i) => { const q = y + Math.sin(t / 8 + i * 2); for (let j = 0; j < 14; j++) b.p(x + (15 - x) * j / 16, q + 5 + j, "#8a6a55"); shape(b, l => l.e(x, q, 3.8, 4.6, c)); b.r(x - 2, q - 2, 1, 2, "#fff"); });
    shape(b, l => l.r(10, 40, 10, 6, "#2f62b0")); b.r(14, 40, 2, 6, C.yellow); b.r(12, 39, 6, 1, C.yellow);
    if (out) for (let i = 0; i < 24; i++) b.p((i * 41 + 7) % W, (i * 17 + tap.n * 1.5) % 46, MIX[i % 5]);
  };

  // ---------- 8M, 25N ----------
  const FIST = [".XX.XX...", ".XX.XX.XX", ".XX.XX.XX", ".XX.XX.XX", ".XXXXXXXX", "X......XX", "XXXXXX.XX", ".XXXXXXX.", "..XXXXX..", "..XXXXX..", "..XXXXX.."];
  const vuitm = (b, t, { tap }) => {
    const y = tap && tap.n < 30 ? (tap.n % 6 < 3 ? -2 : 0) : 0;
    bunting(b, t, [LILA, "#fff", "#c79ae0"]);
    shape(b, l => { l.r(81, 30 + y, 2, 15 - y, "#96613f"); l.r(66, 12 + y, 29, 19, LILA); }); text(b, 68, 15 + y, "8M", "#fff", 2); b.s(84, 15 + y, FIST, { X: "#fff" }); b.r(68, 28 + y, 25, 1, "#c79ae0");
    flag(b, 8, 23, 14, 9, "lila", t);
    shape(b, l => { l.r(8, 38, 4, 4, "#fff"); for (let i = 0; i < 7; i++) l.r(12 + i, 38 - i * .6, 1, 4 + i * 1.2, LILA); l.r(9, 42, 2, 3, K); });
    if (tap && tap.n < 34) for (let k = 0; k < 3; k++) { const r = (tap.n + k * 4) % 12; for (let a = -4; a <= 4; a++) b.p(20 + r * Math.cos(a / 7), 40 + r * Math.sin(a / 7), LILAD); }
  };
  const vintn = (b, t) => {  // quiet: a ribbon, a candle, nothing to tap
    shape(b, l => { for (let i = 0; i < 20; i++) { const w = i < 11 ? Math.sin((i + 1) / 12 * Math.PI) * 4.4 : (i - 11) * .75; for (const s of [-1, 1]) l.r(82 + s * w - 1.5, 14 + i, 4, 1, s > 0 ? LILA : LILAD); } });
    for (const [x, h] of [[8, 5], [15, 9], [22, 6]]) { shape(b, l => l.r(x - 2, 45 - h, 5, h, "#fffaf0")); b.r(x, 44 - h, 1, 1, C.line); const f = (t + x) % 14 < 7 ? 0 : 1; b.s(x - 1, 40 - h, [f ? "..Y" : "Y..", ".Y.", "YWY", ".Y."], { Y: C.yellow, W: "#fff" }); }
  };

  const FESTES = [
    { id: "nadal", n: "Nadal", when: fixed(12, 8, 12, 25), draw: nadal, wear: { hat: ["tio", "nadal"], suit: ["tio"] }, tap: { at: (x, y) => x < 26 && y > 28, say: "Caga, tió!", out: GIFTS.map(g => `Caga tió… ${g.n}`) } },
    { id: "reis", n: "Reis", when: fixed(12, 26, 1, 6), draw: reis, faces: r => r.date.getDate() === 31 ? "31" : "", wear: { hat: ["estrella", "corona"], suit: ["estrella", "reina"] }, tap: { at: right, say: "Ja venen els Reis!", out: ROYAL.map(g => `Els Reis porten… ${g.n}`) } },
    { id: "carnaval", n: "Carnaval", when: y => [plus(easter(y), -52), plus(easter(y), -46)], draw: carnaval, faces: r => r.left ? "" : "cendra", wear: { hat: ["pallasso"], suit: ["arlequi"], specs: ["antifac"] },
      tap: { at: right, say: "Visca el Carnaval!", out: ["El Carnestoltes mana: avui no es dorm", "El Carnestoltes mana: tothom amb disfressa", "El Carnestoltes mana: coca de llardons per a tothom"] } },
    { id: "vuitm", n: "8 de Març", when: fixed(3, 5, 3, 8), draw: vuitm, wear: { hat: ["bruixa", "lila"], suit: ["bruixa"] }, tap: { at: (x, y) => left(x, y) || right(x, y), say: "Ni una passa enrere!", out: ["Juntes som més fortes!", "Serem el que vulguem ser!", "Avui i cada dia!"] } },
    { id: "pasqua", n: "Pasqua", when: y => [plus(easter(y), -7), plus(easter(y), 1)], draw: pasqua, faces: r => r.left < 2 ? "mona" : "", wear: { hat: ["pollet"], suit: ["pollet"] },
      tap: { at: right, only: r => r.left < 2, say: "La mona!", out: FIGURES.map(g => `A la mona hi ha… ${g.n}`) } },
    { id: "santjordi", n: "Sant Jordi", when: fixed(4, 20, 4, 23), draw: santjordi, wear: { hat: ["barretina", "elm"], suit: ["cavallera"] }, tap: { at: right, say: "El drac obre la boca…", out: ["…i li surten roses!", "…i demana un conte!", "…i fa un rotet!"] } },
    // the day moves: write it here when it's known ({ year: day }); a year without one takes the first Sunday of March
    { id: "trestombs", n: "Tres Tombs", when: y => { const d = { 2027: day(2027, 5, 9) }[y] || nth(y, 3, 0, 1); return [plus(d, -6), d]; }, draw: trestombs, wear: { hat: ["traginer"], suit: ["traginera"] }, tap: { at: right, say: "Arri, arri!", out: ["Tatanet!", "Un tomb!", "Dos tombs!", "Tres tombs!"] } },
    // the third weekend of May, more or less: some days either side
    { id: "trapezi", n: "Trapezi", when: y => [plus(nth(y, 5, 0, 3), -8), plus(nth(y, 5, 0, 3), 2)], draw: trapezi, wear: { hat: ["plomall", "pallasso"], suit: ["trapezista"], specs: ["nas"] }, tap: { at: right, say: "Més difícil encara!", out: ["Hop!", "Tatxan!", "Aplaudiments!"] } },
    { id: "corpus", n: "Corpus", when: y => [plus(easter(y), 60), plus(easter(y), 63)], draw: corpus, wear: { hat: ["ou", "flors"], suit: ["ou"] }, tap: { at: right, say: "L'ou com balla!", out: ["I no es trenca!", "Amunt!", "Quin equilibri!"] } },
    { id: "santjoan", n: "Sant Joan", when: fixed(6, 21, 6, 23), draw: santjoan, wear: { hat: ["flama", "flors"], suit: ["flama"] }, tap: { at: right, say: "La nit més curta…", out: ["…i la que menys dorm!", "…amb coca de cireres!", "…salta la foguera!"] } },
    { id: "santpere", n: "Sant Pere", when: fixed(6, 24, 6, 29), draw: santpere, faces: r => r.date.getDate() === 28 ? "orgull" : "", wear: { hat: ["plomes"], suit: ["geganta"] }, tap: { at: (x, y) => left(x, y) || right(x, y), slow: 4200, say: "La Tronada!", out: ["Visca Sant Pere!", "Visca la Festa Major!", "Visca Reus!"] } },
    { id: "estiu", n: "Estiu", when: fixed(7, 1, 8, 31), draw: estiu, wear: { hat: ["palla"], suit: ["banyador"] }, tap: { at: left, say: "Pilota!", out: ["A l'aigua!", "Crema solar!", "Un gelat?"] } },
    { id: "misericordia", n: "Misericòrdia", when: fixed(9, 12, 9, 25), draw: misericordia, wear: { hat: ["mulassa"], suit: ["mulassa"] }, tap: { at: right, say: "Un xumet per a la Mulassa!", out: ["Diu la Mulassa: gràcies, maca!", "La Mulassa balla!", "Diu la Mulassa: segur? Encara ets petita!"] } },
    { id: "castanyada", n: "Castanyada", when: fixed(10, 25, 11, 1), draw: castanyada, wear: { hat: ["mocador"], suit: ["castanyera"] }, tap: { at: right, say: "Castanyes calentones!", out: PANELLET.map(g => `La castanyera et dona… ${g.n}`) } },
    { id: "aniversari", n: "Aniversari", when: (y, { birth }) => { if (!birth) return null; const d = new Date(birth); return y > d.getFullYear() ? [plus(day(y, d.getMonth() + 1, d.getDate()), -3), day(y, d.getMonth() + 1, d.getDate())] : null; },
      draw: aniversari, wear: { hat: ["espelma", "festa"], suit: ["pastis"] }, tap: { at: right, say: "Bufa les espelmes!", out: ["Per molts anys!", "Que en facis molts més!", "Demana un desig!"] } },
    { id: "vintn", n: "25 de Novembre", when: fixed(11, 24, 11, 25), draw: vintn, wear: { hat: ["lila"] } },
  ];

  // ---------- clothes that only come out on their days ----------
  const bandana = (c, d) => (l, x, y) => { temples(l, x, y); l.e(x, y - 9, 11.6, 5, c); l.r(x - 11, y - 7, 23, 3, d); l.r(x + 10, y - 6, 4, 2, c); l.r(x + 12, y - 4, 3, 3, c); for (const [a, b] of [[-6, -11], [0, -12], [6, -10]]) l.p(x + a, y + b, "#fff"); };
  // a hood: colour c wherever inside(a, y) is true around her face, which stays open
  const hood = (l, x, y, c, inside) => { for (let b = y - 21; b < y + 18; b++) for (let a = x - 22; a <= x + 22; a++) if (inside(a - x, b - y) && ((a - x) / 10.4) ** 2 + ((b - y - 3) / 7.4) ** 2 > 1) l.p(a, b, typeof c === "function" ? c(a - x, b - y) : c); };
  // five points, R out and r in
  const star5 = (R, r) => (a, b) => { const k = Math.PI / 5, q = Math.abs(((Math.atan2(a, -b) + 2 * Math.PI + k) % (2 * k)) - k), d = Math.hypot(a, b), X = d * Math.cos(q), Y = d * Math.sin(q), rx = r * Math.cos(k), ry = r * Math.sin(k); return X * ry + Y * (R - rx) <= R * ry; };
  const hat = {
    estrella: { n: "Estrella d'Orient", on(l, x, y) { hood(l, x, y, (a, b) => Math.hypot(a, b) > 15.5 ? "#fff3c4" : (a + b) % 7 === 0 ? "#fff3c4" : C.yellow, (a, b) => b < 11 && (star5(21, 11)(a, b) && b < 6 || (a / 12.6) ** 2 + ((b - 1) / 11.4) ** 2 < 1)); } },
    bruixa: { n: "Barret de bruixa", on(l, x, y) { temples(l, x, y); for (let j = 0; j < 12; j++) l.r(x - Math.round((12 - j) * .72) + (j > 8 ? j - 8 : 0), y - 8 - j, Math.round((12 - j) * .72) * 2 + 1, 1, j < 2 ? GOLD : LILAD); l.e(x, y - 7, 16, 1.9, LILAD); l.r(x - 1, y - 10, 4, 3, "#fff3c4"); } },
    plomall: { n: "Plomall", on(l, x, y) { temples(l, x, y); curl(l, x, y + 1); l.r(x - 11, y - 8, 23, 3, TURQ); for (let a = -10; a <= 10; a += 4) l.p(x + a, y - 7, "#fff"); l.e(x + 2, y - 14, 2.6, 5, C.pink); l.e(x + 5, y - 17, 2.6, 2.4, C.pink); l.r(x + 1, y - 17, 1, 8, "#c95468"); l.e(x + 1, y - 8, 2, 2, GOLD); } },
    ou: { n: "Closca", on(l, x, y) { hood(l, x, y, "#fffaf0", (a, b) => (a / 13) ** 2 + ((b + 4) / 13.4) ** 2 <= 1 && b < -3 + [0, 2, 4, 2][Math.abs(a) % 4]); for (const [a, b, c] of [[-6, -10, "#8fc4dd"], [2, -13, C.pink], [6, -9, "#8fc4dd"], [-1, -8, C.yellow]]) l.r(x + a, y + b, 2, 2, c); } },
    flama: { n: "Flama", on(l, x, y) { for (let a = -11; a <= 11; a++) { const h = 6 + [5, 1, 3, 8, 4, 1, 6, 11, 6, 2, 7, 13, 8, 3, 6, 10, 5, 1, 4, 7, 3, 1, 4][a + 11] * (1 - Math.abs(a) / 20), top = Math.round(y - 4 - h); for (let b = top; b < y - 4 + Math.abs(a) * .25; b++) l.p(x + a, b, b < top + 2 ? RED : b < y - 8 ? "#f08a2c" : C.yellow); } } },
    mulassa: { n: "Mulassa", on(l, x, y) { const f = "#4a3226"; for (const s of [-1, 1]) { l.e(x + s * 7, y - 14, 2.6, 5.6, f); l.e(x + s * 7, y - 14, 1, 3.6, "#c98a7a"); } hood(l, x, y, f, (a, b) => (a / 12.8) ** 2 + ((b + 1) / 11.4) ** 2 <= 1 && b < 6); l.r(x - 11, y - 6, 23, 2, RED); for (let a = -10; a <= 10; a += 4) l.p(x + a, y - 5, GOLD); l.e(x, y - 11, 3, 3, K); l.r(x - 1, y - 9, 3, 4, K); } },
    espelma: { n: "Espelma", on(l, x, y) { curl(l, x, y + 1); l.e(x, y - 8, 9, 3.4, "#fff"); for (const a of [-8, -4, 3, 7]) l.r(x + a, y - 6, 2, 3, "#fff"); l.r(x - 1, y - 16, 3, 7, RED); l.r(x - 1, y - 14, 3, 1, "#fff"); l.r(x - 1, y - 11, 3, 1, "#fff"); l.r(x - 1, y - 19, 3, 2, "#f08a2c"); l.p(x, y - 20, C.yellow); l.p(x, y - 18, "#fff3c4"); } },
    tio: { n: "Tió", on(l, x, y) { hood(l, x, y, (a, b) => (a / 11.6) ** 2 + ((b - 2) / 9) ** 2 < 1 ? "#e3b98a" : "#96613f", (a, b) => (a / 13.6) ** 2 + ((b - 1) / 11.4) ** 2 <= 1); l.e(x, y - 10, 11, 5, RED); l.e(x - 5, y - 14, 6, 3.6, RED); l.e(x - 11, y - 11, 3.4, 4, RED); l.r(x - 9, y - 11, 5, 1, REDD); l.r(x - 11, y - 7, 23, 3, K); } },
    corona: { n: "Corona", on(l, x, y) { temples(l, x, y); l.r(x - 9, y - 11, 19, 6, GOLD); for (const a of [-9, -5, 0, 4, 9]) l.r(x + a, y - 15 + Math.abs(a) % 2, 1 + (a === 0 ? 1 : 0), 5, GOLD); l.r(x - 9, y - 6, 19, 2, "#fff"); for (const [a, c] of [[-6, RED], [-1, "#2f62b0"], [4, RED], [8, "#3f8f5a"]]) l.r(x + a, y - 9, 2, 2, c); for (let a = -8; a < 10; a += 4) l.p(x + a, y - 5, K); } },
    pallasso: { n: "Pallasso", on(l, x, y) { for (const s of [-1, 1]) { l.e(x + s * 12, y - 4, 4, 4.4, "#f08a2c"); l.e(x + s * 13, y, 2.6, 2.6, "#f08a2c"); } for (let j = 0; j < 9; j++) l.r(x - Math.round((9 - j) * .7), y - 9 - j, Math.round((9 - j) * .7) * 2 + 1, 1, j % 4 < 2 ? "#2f62b0" : C.yellow); l.e(x, y - 18, 1.6, 1.6, RED); } },
    lila: { n: "Mocador lila", on: bandana(LILA, LILAD) },
    pollet: { n: "Pollet", on(l, x, y) { l.e(x, y - 8, 12, 6, C.yellow); l.r(x - 12, y - 6, 2, 5, C.yellow); l.r(x + 11, y - 6, 2, 5, C.yellow); l.s(x - 2, y - 17, ["..Y..", "Y.Y.Y", ".YYY.", "..Y.."], { Y: C.yellow }); l.p(x - 4, y - 10, K); l.p(x + 4, y - 10, K); l.r(x - 1, y - 9, 3, 2, "#f08a2c"); } },
    elm: { n: "Elm", on(l, x, y) { l.e(x, y - 8, 12.6, 6, "#b9c2cc"); l.r(x - 13, y - 6, 3, 9, "#b9c2cc"); l.r(x + 11, y - 6, 3, 9, "#b9c2cc"); l.r(x - 12, y - 6, 25, 1, "#8590a0"); l.r(x, y - 13, 1, 7, "#8590a0"); l.r(x + 1, y - 17, 6, 3, RED); l.r(x + 5, y - 15, 5, 3, RED); l.r(x, y - 16, 2, 3, REDD); } },
    traginer: { n: "Traginer", on(l, x, y) { temples(l, x, y); l.r(x - 8, y - 14, 17, 7, K); l.r(x - 8, y - 9, 17, 2, RED); l.r(x - 14, y - 7, 29, 2, K); } },
    flors: { n: "Corona de flors", on(l, x, y) { curl(l, x, y + 1); [RED, "#fff", C.pink, C.yellow, "#fff", RED, C.pink].forEach((c, i) => { const a = x - 11 + i * 3.7, b = y - 7 - Math.sin((i + .5) / 7 * Math.PI) * 4; l.e(a, b, 2.2, 2, c); l.p(a, b, c === C.yellow ? RED : C.yellow); }); } },
    palla: { n: "Barret de palla", on(l, x, y) { temples(l, x, y); l.e(x, y - 11, 8.6, 5, "#e6c65a"); l.r(x - 8, y - 9, 17, 2, "#2f62b0"); l.e(x, y - 6, 16, 1.8, "#e6c65a"); for (let a = -12; a < 13; a += 4) l.p(x + a, y - 6, "#c9a23f"); } },
    festa: { n: "Festa", on(l, x, y) { curl(l, x, y); for (let j = 0; j < 10; j++) l.r(x - Math.round((10 - j) * .6), y - 9 - j, Math.round((10 - j) * .6) * 2 + 1, 1, MIX[j % 5]); l.e(x, y - 19, 1.6, 1.6, "#fff"); } },
  };
  const suit = {
    estrella: { n: "Estrella d'Orient", hat: "estrella", arm: C.yellow, foot: GOLD, back(b, x, w) {  // the tail she draws across the sky
      shape(b, l => { for (let i = 0; i < 20; i++) for (let j = 0; j < 7 - i * .26; j++) l.p(x - w + 2 - i, 34 + j + i * .28 + Math.sin(i / 3) * 1.4, [C.yellow, "#fff3c4", GOLD][Math.floor(j / 2.4) % 3]); }); },
      on(l, x, w) { l.e(x, 36, w, 6.4, C.yellow); for (const [a, c] of [[-5, 34], [4, 33], [-2, 38], [6, 37], [1, 35]]) { l.p(x + a, c, "#fff"); l.p(x + a + 1, c, "#fff3c4"); } } },
    bruixa: { n: "Bruixa lila", hat: "bruixa", arm: LILA, foot: K, long: true, back(b, x, w) {
      shape(b, l => { l.r(x + w + 7, 18, 1, 20, "#96613f"); for (let j = 0; j < 7; j++) l.r(x + w + 6 - (j >> 1), 38 + j, 3 + (j >> 1) * 2, 1, j ? "#e6c65a" : RED); }); },
      on(l, x, w) { l.e(x, 35, w, 5.6, LILA); skirt(l, x, w, 37, (a, y) => y > 42 && (a + 30) % 3 ? "#c79ae0" : LILA); l.r(x - w, 36, 2 * w + 1, 2, LILAD); l.r(x - 1, 36, 3, 2, GOLD); } },
    pollet: { n: "Pollet a l'ou", hat: "pollet", arm: C.yellow, foot: "#f08a2c", on(l, x, w) { l.e(x, 35, w, 5.6, C.yellow); for (let a = -w - 1; a <= w + 1; a++) { const t = 35 + [0, 1, 2, 1][Math.abs(Math.round(a)) % 4]; for (let y = t; y < 44; y++) if ((a / (w + 1.6)) ** 2 + ((y - 36) / 7.6) ** 2 <= 1) l.p(x + a, y, (a * 3 + y * 5 + 60) % 13 === 0 ? "#8fc4dd" : "#fffaf0"); } } },
    traginera: { n: "Traginera", hat: "traginer", arm: "#fff", foot: "#c9a27a", on(l, x, w) { l.e(x, 36, w, 6.4, "#6b5a4a"); l.r(x - w + 1, 31, 2 * w - 1, 6, K); l.r(x - 2, 31, 5, 6, "#fff"); l.r(x - w, 37, 2 * w + 1, 3, RED); l.r(x - w, 38, 2 * w + 1, 1, REDD); l.p(x - 4, 34, GOLD); l.p(x + 4, 34, GOLD); l.r(x - 1, 32, 3, 1, RED); } },
    trapezista: { n: "Trapezista", hat: "plomall", arm: C.skin, foot: "#fff", on(l, x, w) { l.e(x, 36, w, 6.4, (a, y) => (a + y * 2) % 5 === 0 ? "#fff" : (a + y) % 4 === 0 ? "#7fdbe0" : TURQ); l.r(x - 3, 31, 7, 2, C.skin); l.r(x - w, 38, 2 * w + 1, 1, GOLD); for (let a = -w; a <= w; a += 2) l.r(x + a, 39, 1, 2, C.pink); } },
    ou: { n: "Ou com balla", hat: "ou", arm: "#fffaf0", foot: "#8fc4dd", back(b, x) { shape(b, l => l.e(x, 44, 15, 2.4, "#8fc4dd")); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.r(x + s * (12 + i), 43 - [4, 7, 8, 6, 2][i], 1, 2, "#d6eef7"); },
      on(l, x, w) { l.e(x, 36, w + .6, 7, "#fffaf0"); [RED, C.pink, C.yellow, "#fff", RED, C.pink, C.yellow].forEach((c, i) => { l.r(x - 9 + i * 3, 37 + (i % 2), 2, 2, c); l.p(x - 8 + i * 3, 39 + (i % 2), "#3f8f5a"); }); } },
    flama: { n: "Flama", hat: "flama", arm: "#f08a2c", foot: RED, on(l, x, w) { l.e(x, 36, w, 6.4, RED); for (let a = -w; a <= w; a++) { const h = 9 - Math.abs(a) * .7 + Math.sin(a * 1.9) * 1.6; for (let y = Math.round(42 - h); y < 42; y++) l.p(x + a, y, y > 41 - h * .5 ? C.yellow : "#f08a2c"); } } },
    mulassa: { n: "Mulassa", hat: "mulassa", arm: "#4a3226", foot: K, long: true, on(l, x, w) { l.e(x, 34, w, 4.8, "#4a3226"); l.r(x - w, 36, 2 * w + 1, 1, GOLD); skirt(l, x, w, 37, (a, y) => y === 43 ? GOLD : y === 40 ? "#c8352f" : y === 41 && (a + 30) % 4 === 0 ? GOLD : WINE); l.s(x - 2, 31, ["B...B", ".B.B.", "PPPPP", "..W.."], { B: C.blue, P: C.pink, W: "#f3e2b0" }); } },
    pastis: { n: "Pastís", hat: "espelma", arm: C.pink, foot: "#fff", long: true, on(l, x, w) { l.r(x - w, 31, 2 * w + 1, 6, "#fff6e0"); l.r(x - w - 2, 37, 2 * w + 5, 7, C.pink); for (let a = -w - 2; a <= w + 2; a++) l.r(x + a, 37, 1, 1 + ((a + 40) % 4 < 2 ? 2 : 1), "#fff"); for (let a = -6; a <= 6; a += 3) l.p(x + a, 34, MIX[(a + 6) / 3 % 5]); for (let a = -8; a <= 8; a += 4) l.r(x + a, 41, 1, 1, RED); } },
    tio: { n: "Tió", hat: "tio", arm: "#96613f", foot: "#7a4b2f", on(l, x, w) { l.e(x, 36, w + .6, 6.8, (a, y) => { const p = (a - x + 40) % 4 === 0, q = y % 4 === 0; return p && q ? "#fff" : p || q ? "#f2b9a8" : RED; }); } },
    reina: { n: "Reina d'Orient", hat: "corona", arm: WINE, foot: "#fff", long: true, on(l, x, w) { l.e(x, 35, w, 5.6, WINE); skirt(l, x, w, 36, (a, y) => Math.abs(a) < 2 || y > 41 ? (a * 3 + y) % 5 ? "#fff" : K : WINE); l.e(x, 32, w - 1, 1.8, "#fff"); for (let a = -6; a < 7; a += 3) l.p(x + a, 32, K); l.r(x - 1, 34, 3, 2, GOLD); } },
    arlequi: { n: "Arlequí", arm: C.yellow, foot: RED, on(l, x, w) { l.e(x, 36, w, 6.4, (a, y) => [RED, C.yellow, "#3f8f5a", "#2f62b0"][(Math.floor((a - x + y + 60) / 4) + 2 * Math.floor((a - x - y + 100) / 4)) % 4]); for (let i = -3; i <= 3; i++) l.e(x + i * 2.4, 32, 1.4, 1.5, i % 2 ? "#fff" : C.pink); } },
    cavallera: { n: "Cavallera", hat: "elm", arm: "#b9c2cc", foot: "#8590a0", on(l, x, w) { l.e(x, 36, w, 6.4, "#fff"); l.r(x - 1, 31, 3, 12, RED); l.r(x - w, 35, 2 * w + 1, 3, RED); } },
    banyador: { n: "Banyador", arm: C.skin, foot: C.skin, on(l, x, w) { l.e(x, 36, w, 6.4, C.skin); l.e(x, 38, w - .5, 4.6, (a, y) => y % 3 ? "#fff" : C.pink); l.r(x - 4, 32, 2, 4, C.pink); l.r(x + 3, 32, 2, 4, C.pink); } },
  };
  const specs = {
    antifac: { n: "Antifaç", on: (b, x, y) => lens(b, x, y - 1, ["YXXXXX.......XXXXXY", ".XXXXXXX...XXXXXXX.", ".XX...XXXXXXX...XX.", ".XX...XXXXXXX...XX.", ".XX...XX...XX...XX.", "..XXXXX.....XXXXX.."], { X: LILA, Y: GOLD }) },
    nas: { n: "Nas de pallasso", on: (b, x, y) => { b.e(x, y + 5, 2.2, 2, RED); b.p(x - 1, y + 4, "#ffb3ab"); } },
  };
  return { festes: FESTES, hat, suit, specs };
});
if (typeof module !== "undefined") module.exports = Festes;
