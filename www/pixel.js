"use strict";
// The baby (docs/pixel.md): a small animated scene on Ara that acts out the log. It only reads S.events, never writes.
// Top half = the rules (pure, tests/pixel.test.js); bottom half = the drawing.
const Pixel = (() => {
  const H1 = 3600000, D1 = 24 * H1;
  const USUAL = { feed: { day: [2.5, 3], night: [2.5, 3] }, diaper: { day: [4, 5], night: [5.5, 6.5] } };  // hours: [median, p75]
  const LIMIT = { feed: [1.5, 5], diaper: [3, 9] };
  const part = t => { const h = new Date(t).getHours(); return h >= 21 || h < 7 ? "night" : "day"; };

  // Her usual gaps over the last 10 days, by the part of the day the gap starts in.
  function rhythm(events, now) {
    const out = {};
    for (const kind of ["feed", "diaper"]) {
      const ts = events.filter(e => e.kind === kind && e.start > now - 10 * D1 && e.start <= now).map(e => e.start).sort((a, b) => a - b);
      const gaps = { day: [], night: [] };
      ts.slice(1).forEach((t, i) => gaps[part(ts[i])].push((t - ts[i]) / H1));
      out[kind] = {};
      for (const p of ["day", "night"]) {
        const g = gaps[p].sort((a, b) => a - b), [lo, hi] = LIMIT[kind];
        out[kind][p] = g.length < 8 ? USUAL[kind][p]
          : [.5, .75].map(q => Math.min(hi, Math.max(lo, g[Math.floor(q * (g.length - 1))])));
      }
    }
    return out;
  }

  // {eating, hungry: 0|1|2, smelly, asleep, happy, full: 0..1, sun}
  function mood(events, now, night) {
    const r = rhythm(events, now), latest = k => events.filter(e => e.kind === k && e.start <= now).reduce((a, e) => !a || e.start > a.start ? e : a, null);
    const run = events.find(e => e.kind === "feed" && e.end == null), feed = latest("feed"), nappy = latest("diaper");
    const since = e => (now - e.start) / H1;
    const eating = !!run;
    const [mid, late] = feed ? r.feed[part(feed.start)] : [0, 0];
    const hungry = eating || !feed ? 0 : since(feed) >= late ? 2 : since(feed) >= mid ? 1 : 0;
    const smelly = !!nappy && since(nappy) >= r.diaper[part(nappy.start)][1];
    const d0 = new Date(now).setHours(0, 0, 0, 0);
    return {
      eating, hungry, smelly, asleep: night && !eating && !hungry && !smelly,
      happy: !eating && !hungry && !smelly && !!feed && now - feed.end < 45 * 60000,
      full: eating ? Math.min(1, (now - run.start) / (20 * 60000)) : feed ? Math.max(0, 1 - since(feed) / late) : 0,
      sun: events.some(e => e.kind === "vitd" && e.start >= d0 && e.start <= now),
    };
  }

  function words(m) {
    if (m.asleep) return "Dorm";
    const w = [m.eating && "menja", m.hungry === 2 ? "té gana" : m.hungry && "comença a tenir gana", m.smelly && "potser toca canviar el bolquer"].filter(Boolean);
    return w.length ? w.join(" i ").replace(/^./, c => c.toUpperCase()) : "Està bé";
  }

  // ---------- drawing: 96 x 48 pixels ----------
  const W = 96, H = 48, CX = 48;
  const C = { line: "#3b2620", skin: "#f6c7a4", shade: "#e5a580", blush: "#ee8f80", hair: "#4a2f25", suit: "#fbf1dc", suitd: "#e3d1b2",
    nappy: "#ffffff", dirty: "#d3cf8c", milk: "#fffdf5", blue: "#8fc4dd", green: "#7fae4e", yellow: "#ffd35c", pink: "#ef7f8e", z: "#cfd8ff" };
  const HEART = [".X.X.", "XXXXX", "XXXXX", ".XXX.", "..X.."], ZED = ["XXXX", "..X.", ".X..", "XXXX"], SPARK = ["..X..", "..X..", "XX.XX", "..X..", "..X.."];
  const BOTTLE = ["...n...", "..nnn..", ".bbbbb.", ".wmmmw.", ".wmmmw.", ".wmmmw.", ".wwwww."];

  class Layer {
    constructor(w = W, h = H) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
    p(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
    r(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c); }
    e(cx, cy, rx, ry, c) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.02) this.p(x, y, typeof c === "function" ? c(x, y) : c);
    }
    s(x, y, rows, map) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (map[ch]) this.p(x + i, y + j, map[ch]); })); }
    outline() {
      const W = this.w, H = this.h, o = this.d.slice(), at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && o[y * W + x];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
        if (!o[y * W + x] && (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1))) this.d[y * W + x] = C.line;
      return this;
    }
    onto(b) { this.d.forEach((c, i) => { if (c) b.d[i] = c; }); }
  }
  const shape = (b, fn) => { const l = new Layer(); fn(l); l.outline().onto(b); };

  // ---------- the wardrobe: x, y = the middle of her head; w = half the width of her body ----------
  const K = "#2b2523", OR = "#f08a2c", NAVY = "#2f3a78", RED = "#d3302b", REDD = "#a8231f", TURQ = "#1f9ba3", GOLD = "#e9bd4c", WINE = "#a51f3d";
  const STAR = ["..X..", "XXXXX", ".XXX.", "XX.XX"];
  const tiger = x => (a, b) => (Math.abs(a - x) + (b % 4 < 2 ? 0 : 1)) % 4 === 2 ? K : OR;
  const curl = (l, x, y) => { l.e(x, y - 9, 7, 2.2, C.hair); l.r(x + 1, y - 13, 2, 2, C.hair); l.r(x - 1, y - 12, 2, 2, C.hair); };
  const temples = (l, x, y) => { l.r(x - 11, y - 4, 2, 5, C.hair); l.r(x + 10, y - 4, 2, 5, C.hair); };
  const HATS = {
    gorra: { n: "Camarada", on(l, x, y) {
      temples(l, x, y); l.e(x, y - 11, 13, 6, "#76533f"); l.e(x - 4, y - 14, 6, 1.8, "#93694f"); l.r(x - 11, y - 9, 23, 5, "#553a2d");
      for (let j = 0; j < 3; j++) l.r(x - 11 + j, y - 5 + j, 23 - 2 * j, 1, "#3f2a22");
      l.s(x - 2, y - 11, STAR, { X: "#e8392f" }); } },
    res: { n: "Cabellets", on: curl },
    ovella: { n: "Ovella", on(l, x, y) {
      for (const s of [-1, 1]) { l.e(x + s * 14, y - 3, 3, 2, "#5a4a44"); l.e(x + s * 11, y - 4, 2.6, 3, "#fff"); }
      for (const [a, b, r] of [[-9, -8, 3.6], [-4, -11, 4], [2, -12, 4], [7, -10, 4], [10, -7, 3], [-1, -8, 3.4], [4, -8, 3]]) l.e(x + a, y + b, r, r, "#fff");
      for (const [a, b] of [[-8, -8], [-7, -7], [-2, -11], [-1, -10], [4, -12], [5, -11], [8, -8], [1, -7]]) l.p(x + a, y + b, "#d9d0c8"); } },
    tigre: { n: "Tigre", on(l, x, y) {
      for (const s of [-1, 1]) { l.e(x + s * 8, y - 12, 3.4, 3.4, OR); l.e(x + s * 8, y - 12, 1.5, 1.5, C.pink); }
      l.e(x, y - 7, 12.6, 6, OR); l.r(x - 12, y - 4, 2, 5, OR); l.r(x + 11, y - 4, 2, 5, OR);
      l.r(x, y - 13, 1, 6, K); l.r(x - 4, y - 12, 1, 4, K); l.r(x + 4, y - 12, 1, 4, K);
      for (const s of [-1, 1]) { l.r(x + s * 11 - 1, y - 7, 3, 1, K); l.r(x + s * 11 - 1, y - 5, 3, 1, K); } } },
    astronauta: { n: "Astronauta", on: curl, over(b, x, y) {
      for (let q = 0; q < 360; q += 2) { const a = q * Math.PI / 180; b.p(x + Math.cos(a) * 16.4, y + Math.sin(a) * 15.2 - 1, C.line); b.p(x + Math.cos(a) * 15.4, y + Math.sin(a) * 14.2 - 1, "#dfeaf5"); }
      b.r(x - 11, y - 9, 1, 4, "#fff"); b.r(x - 10, y - 11, 2, 2, "#fff"); b.p(x - 11, y - 3, "#fff");
      b.r(x + 16, y - 1, 3, 5, "#e8392f"); b.r(x - 18, y - 1, 3, 5, "#e8392f"); } },
    barretina: { n: "Barretina", on(l, x, y) {
      temples(l, x, y); l.e(x, y - 10, 11.6, 5.4, RED); l.e(x + 6, y - 13, 7, 3.6, RED); l.e(x + 12, y - 9, 3.4, 5, RED);
      l.r(x + 5, y - 11, 5, 1, REDD); l.r(x + 9, y - 10, 1, 3, REDD); l.r(x - 11, y - 7, 23, 3, K); } },
    nadal: { n: "Nadal", on(l, x, y) {
      temples(l, x, y); l.e(x, y - 10, 11, 5, RED); l.e(x - 4, y - 13, 6, 4.4, RED); l.e(x - 11, y - 12, 4, 3, RED);
      l.r(x - 9, y - 10, 5, 1, REDD); l.r(x - 12, y - 7, 25, 3, "#fff"); l.e(x - 15, y - 9, 2.4, 2.4, "#fff"); } },
    llac: { n: "Llaç", on(l, x, y) {
      curl(l, x, y); for (const s of [-1, 1]) { l.e(x + 6 + s * 4, y - 10, 2.8, 3, C.pink); l.p(x + 6 + s * 4, y - 10, "#c95468"); } l.r(x + 5, y - 11, 3, 3, "#c95468"); } },
    mocador: { n: "Mocador", on(l, x, y) {
      l.e(x, y - 7, 12.8, 7, "#c8743a"); for (const s of [-1, 1]) { l.r(s < 0 ? x - 13 : x + 11, y - 5, 3, 12, "#c8743a"); l.r(s < 0 ? x - 11 : x + 9, y + 6, 3, 3, "#c8743a"); }
      l.r(x - 9, y - 4, 19, 5, C.skin); l.r(x - 10, y - 5, 21, 1, "#a2572a");
      for (const s of [-1, 1]) { l.r(s < 0 ? x - 9 : x + 1, y - 4, 9, 1, C.hair); l.r(s < 0 ? x - 9 : x + 4, y - 3, 6, 1, C.hair); l.r(s < 0 ? x - 9 : x + 7, y - 2, 3, 1, C.hair); }
      for (const [a, b] of [[-8, -9], [-3, -11], [2, -9], [7, -11], [-5, -7], [5, -13], [-12, -1], [12, 1], [-12, 4], [12, 5]]) l.p(x + a, y + b, "#ffe3b0"); } },
    plomes: { n: "Plomes", on(l, x, y) {
      const hues = [RED, "#f2b632", "#3f8f5a", "#2f62b0", "#e9e2d0"];
      for (let i = -4; i <= 4; i++) {  // nine feathers, fanned out: a coloured vane, a paler tip, the background between them
        const h = 10 - Math.abs(i) * .7, c = hues[(i + 4) % 4];
        for (let j = 0; j < h; j++) { const a = Math.round(x + i * 2.6 + i * j * .16), tip = j > h - 3; l.r(a, y - 9 - j, j < 3 || j > h - 1.5 ? 1 : 2, 1, tip ? hues[4] : c); }
      }
      l.r(x - 12, y - 4, 3, 9, C.hair); l.r(x + 10, y - 4, 3, 9, C.hair); l.r(x - 11, y - 6, 23, 2, C.hair);
      l.r(x - 11, y - 9, 23, 3, TURQ); for (let a = -10; a <= 10; a++) l.p(x + a, y - 8 + [1, 0, -1, 0][Math.abs(a) % 4], GOLD); } },
  };
  // a long skirt to the floor: from the waist down, a little wider every row
  const skirt = (l, x, w, top, c) => { for (let y = top; y < 44; y++) { const h = Math.round(w + (y - top) * .6); for (let a = -h; a <= h; a++) l.p(x + a, y, c(a, y)); } };
  const SUITS = {
    bodi: { n: "Bodi", arm: C.suit, foot: C.suitd, on(l, x, w, m) { l.e(x, 36, w, 6.4, C.suit); l.e(x, 39.5, w - 1.5, 3.2, m.smelly ? C.dirty : C.nappy); } },
    tigre: { n: "Falda tigre", arm: K, foot: C.skin, on(l, x, w) {
      l.e(x, 35, w, 5.4, K); for (let j = 0; j < 5; j++) for (let a = Math.round(x - w - j); a <= x + w + j; a++) l.p(a, 36 + j, j ? tiger(x)(a, 36 + j) : C.yellow); } },
    espai: { n: "Pijama espacial", arm: NAVY, foot: NAVY, on(l, x, w) {
      l.e(x, 36, w, 6.4, NAVY); l.e(x, 36, 2, 2, "#f2a25c"); l.r(x - 4, 36, 9, 1, "#ffe2a8");
      for (const [a, b, c] of [[-6, 34, "#fff"], [6, 33, C.yellow], [-5, 38, C.yellow], [5, 39, "#fff"], [-3, 32, "#fff"], [7, 36, "#fff"]]) l.p(x + a, b, c); } },
    ovella: { n: "Ovelleta", arm: "#fff", foot: "#5a4a44", fluffy: true, on(l, x, w) {
      l.e(x, 36, w, 6, "#fff"); for (let q = 0; q < 10; q++) { const a = q * Math.PI / 5; l.e(x + Math.cos(a) * w, 36 + Math.sin(a) * 4.8, 2.5, 2.3, "#fff"); }
      for (const [a, b] of [[-6, 34], [-5, 35], [-1, 37], [0, 38], [4, 34], [5, 35], [-5, 39], [7, 38], [1, 33]]) l.p(x + a, b, "#d4c9c0"); } },
    dino: { n: "Dinosaure", arm: "#6fae5a", foot: "#5b9548", back(b, x, w) {
      shape(b, l => { l.e(x + w + 3, 40, 5, 2.4, "#6fae5a"); l.e(x + w + 7, 38, 2, 2, "#6fae5a"); l.p(x + w + 2, 37, C.yellow); l.p(x + w + 5, 36, C.yellow); }); },
      on(l, x, w) { l.e(x, 36, w, 6.4, "#6fae5a"); l.e(x, 37, 5, 5, "#d9e8a6"); l.r(x - 4, 35, 9, 1, "#b9cf86"); l.r(x - 4, 38, 9, 1, "#b9cf86"); } },
    mariner: { n: "Mariner", arm: "#fff", foot: NAVY, on: (l, x, w) => l.e(x, 36, w, 6.4, (a, b) => b % 3 === 0 ? "#3f62b5" : "#fff") },
    // a costume with its own headwear (hat: put on with it)
    castanyera: { n: "Castanyera", hat: "mocador", arm: "#8d3b4a", foot: "#c9a27a", long: true, back(b, x, w) {
      const s = x + w + 10;  // her stove, with chestnuts on top and the fire inside
      shape(b, l => { l.r(s - 4, 36, 9, 8, "#5d5a63"); l.r(s - 5, 35, 11, 2, "#7b7882"); for (const [a, c] of [[-3, 33], [0, 32], [3, 33]]) l.e(s + a, c, 1.6, 1.5, "#8a4a26"); });
      b.r(s - 2, 39, 5, 3, "#f08a2c"); b.r(s - 1, 40, 3, 2, C.yellow); for (const a of [-3, 0, 3]) b.p(s + a, 32, "#d9a06a"); },
      on(l, x, w) { l.e(x, 35, w, 5.6, "#8d3b4a"); skirt(l, x, w, 37, () => "#6b4a3a"); l.r(x - 5, 37, 11, 6, "#fff"); l.r(x - 5, 42, 11, 1, "#d9d0c8");
        for (let j = 0; j < 4; j++) { l.p(x - 4 + j, 33 + j, "#c97a86"); l.p(x + 4 - j, 33 + j, "#c97a86"); } l.r(x - 1, 36, 3, 2, GOLD); } },
    geganta: { n: "Geganta de Reus", hat: "plomes", arm: WINE, foot: "#fff", long: true, on(l, x, w) {
      l.e(x, 35, w, 5.6, WINE); l.r(x - 3, 32, 7, 1, GOLD);
      skirt(l, x, w, 36, (a, y) => y < 38 ? [RED, "#f2b632", "#2f62b0", "#3f8f5a", "#e9e2d0"][Math.abs(a * 2 + y) % 5]
        : y === 39 ? GOLD : y < 41 ? WINE : y === 42 + [1, 0, -1, 0][Math.abs(a) % 4] ? GOLD : TURQ); } },
  };
  const lens = (b, x, y, rows, map) => b.s(x - 9, y + 1, rows, map);
  const SPECS = {
    res: { n: "Res" },
    sol: { n: "De sol", on: (b, x, y) => lens(b, x, y, ["XXXXXXXXXXXXXXXXXXX", ".XWWXXXX...XWWXXXX.", ".XWXXXXX...XWXXXXX.", ".XXXXXXX...XXXXXXX.", "..XXXXX.....XXXXX.."], { X: "#1d1a1c", W: "#6d7890" }) },
    cors: { n: "Cors", on: (b, x, y) => lens(b, x, y, [".XXX.XXX...XXX.XXX.", ".XWXXXXXXXXXWXXXXX.", ".XXXXXXX...XXXXXXX.", "..XXXXX.....XXXXX..", "...XXX.......XXX...", "....X.........X...."], { X: "#e2385c", W: "#ffc0cd" }) },
    rodones: { n: "Rodones", on: (b, x, y) => lens(b, x, y - 1, ["..XXXXX.....XXXXX..", ".X.....X...X.....X.", "X.......XXX.......X", ".X.....X...X.....X.", ".X.....X...X.....X.", ".X.....X...X.....X.", "..XXXXX.....XXXXX.."], { X: "#b5852a" }) },
  };
  const RAILS = { hat: HATS, suit: SUITS, specs: SPECS }, FIRST = { hat: "gorra", suit: "bodi", specs: "res" };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const dressed = o => Object.fromEntries(Object.entries(RAILS).map(([k, r]) => [k, has(r, o?.[k]) ? o[k] : FIRST[k]]));

  // ---------- the festes (festes.js, and the family's own data/festes.js): scenes, and clothes that only come out on their days ----------
  const FONT = Object.fromEntries("A.X.X.XXXXX.XX.X|BXX.X.XXX.X.XXX.|C.XXX..X..X...XX|DXX.X.XX.XX.XXX.|EXXXX..XX.X..XXX|FXXXX..XX.X..X..|G.XXX..X.XX.X.XX|HX.XX.XXXXX.XX.X|IXXX.X..X..X.XXX|J..X..X..XX.X.X.|LX..X..X..X..XXX|MX.XXXXXXXX.XX.X|NXX.X.XX.XX.XX.X|O.X.X.XX.XX.X.X.|PXX.X.XXX.X..X..|Q.X.X.XX.X.X...X|RXX.X.XXX.X.XX.X|S.XXX...X...XXX.|TXXX.X..X..X..X.|UX.XX.XX.XX.XXXX|VX.XX.XX.XX.X.X.|XX.XX.X.X.X.XX.X|ZXXX..X.X.X..XXX|0XXXX.XX.XX.XXXX|1.X.XX..X..X.XXX|2XX...X.X.X..XXX|3XX...X.X...XXX.|4X.XX.XXXX..X..X|5XXXX..XX...XXX.|6.XXX..XXXX.XXXX|7XXX..X.X..X..X.|8XXXX.XXXXX.XXXX|9XXXX.XXXX..XXX.|-......XXX......|!.X..X..X.....X.|Í.X.....X..X..X.|".split("|").filter(Boolean).map(r => [r[0], r.slice(1).match(/.../g)]));
  const text = (b, x, y, words, c, k = 1) => { for (const ch of words) { FONT[ch]?.forEach((row, j) => [...row].forEach((v, i) => { if (v === "X") b.r(x + i * k, y + j * k, k, k, c); })); x += 4 * k; } };
  const YE = "#f7cf3a", BL = "#2f62b0";
  // w x h, hung from (x, y); wave = t moves its free end
  const flag = (b, x, y, w, h, kind, wave) => {
    const f = new Layer();
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
      const q = Math.min(j, h - 1 - j) * 1.25, tri = i < q + 1.5, k = Math.floor(j * 9 / h);
      const bars = k % 2 ? RED : YE;
      f.p(x + i, y + j + (wave == null ? 0 : Math.round(Math.sin((i + wave / 2) / 4) * i / w)), kind === "lila" ? "#8a4fb0" : kind === "roja" ? RED : kind === "republica" ? [RED, YE, "#6f3f8f"][Math.floor(j * 3 / h)]
        : kind === "vermella" && tri ? YE : kind === "blava" && tri ? BL : bars);
    }
    f.outline().onto(b);
    if (kind === "vermella" || kind === "blava") { const c = kind === "blava" ? "#fff" : RED, m = Math.floor(h / 2); if (h > 12) b.s(x + 1, y + m - 2, STAR, { X: c }); else b.s(x, y + m - 1, [".X.", "XXX", "X.X"], { X: c }); }
  };
  const bunting = (b, t, cols, draw) => { for (let x = 0; x < W; x++) b.p(x, 1 + Math.sin(x % 32 / 32 * Math.PI) * 2, "#8a6a55");
    for (let i = 0, x = 1; x < W; x += 5, i++) { const y = 2 + Math.round(Math.sin(x % 32 / 32 * Math.PI) * 2), c = cols[i % cols.length], s = (t + i * 3) % 20 < 3 ? 1 : 0; if (draw) draw(x, y, i); else { b.r(x, y, 4, 2, c); b.r(x + 1 + s, y + 2, 2, 1, c); } } };
  // a small person, feet on y: about 7 x 17
  const guy = (b, x, y, { skin = C.skin, hair = C.hair, top = RED, legs = NAVY, sash, up }) => {
    shape(b, l => { l.r(x - 2, y - 4, 2, 5, legs); l.r(x + 1, y - 4, 2, 5, legs); l.r(x - 2, y - 10, 5, 6, top); if (sash) l.r(x - 2, y - 6, 5, 2, sash); l.r(x - 4, y - (up ? 14 : 10), 2, 5, top); l.r(x + 3, y - (up ? 14 : 10), 2, 5, top); l.r(x - 2, y - 15, 5, 5, skin); l.r(x - 2, y - 16, 5, 2, hair); });
    b.p(x - 1, y - 13, C.line); b.p(x + 1, y - 13, C.line);
  };
  // what comes out when you tap: flies from (x, y) by (dx, dy), and stays
  const gift = (b, tap, x, y, dx, dy, list) => { if (!tap || tap.n < 7) return; const p = Math.min(1, (tap.n - 7) / 9), g = list[tap.gift % list.length];
    shape(b, l => l.s(Math.round(x + p * dx), Math.round(y + p * dy - Math.sin(p * Math.PI) * 16), g.rows, g.map)); };
  const kit = { W, H, CX, C, Layer, shape, text, flag, bunting, guy, gift, K, OR, NAVY, RED, REDD, TURQ, GOLD, WINE, STAR, curl, temples, skirt, lens };
  const F = typeof Festes !== "undefined" ? Festes : require("./festes.js"), FESTES = [];
  // one broken pack (a family's own file) never takes the baby with it
  for (const make of F.packs) try { const p = make(kit); FESTES.push(...p.festes || []); for (const k of Object.keys(RAILS)) for (const [id, x] of Object.entries(p[k] || {})) if (!has(RAILS[k], id)) RAILS[k][id] = x; } catch (e) { console.error("festes", e); }
  const festa = (now, birth) => F.on(FESTES, now, { birth });  // running now, the one to draw first
  // every scene there is, from `now` on, each on a day it really comes (for the wardrobe's preview): a year, then what only comes some years
  function parade(now, birth) {
    const seen = new Set(), all = [], d = new Date(now);
    for (let i = 0; i < 366 * 5; i++) for (const r of festa(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, 12).getTime(), birth)) {
      const k = r.f.id + (r.f.faces?.(r) || ""); if (!seen.has(k)) { seen.add(k); all.push(r); }
    }
    return all;
  }
  const FESTIVE = Object.fromEntries(Object.keys(RAILS).map(k => [k, new Set(FESTES.flatMap(f => f.wear?.[k] || []))]));
  const out = (k, id, on) => !FESTIVE[k].has(id) || on.some(r => r.f.wear?.[k]?.includes(id));  // is this piece out of the box today?
  // her everyday clothes under a stored outfit: the last everyday piece picked on each rail
  const daily = o => Object.fromEntries(Object.entries(RAILS).map(([k, r]) => [k, [o?.[k], o?.day?.[k]].find(id => typeof id === "string" && has(r, id) && !FESTIVE[k].has(id)) || FIRST[k]]));
  // what she wears today: a festa's piece goes back in the box when the festa ends
  const worn = (o, on) => { const d = daily(o), w = dressed(o); return Object.fromEntries(Object.keys(RAILS).map(k => [k, has(RAILS[k], o?.[k]) && out(k, w[k], on) ? w[k] : d[k]])); };
  const darker = c => { const h = c.length === 4 ? [...c.slice(1)].map(x => x + x).join("") : c.slice(1); return "#" + h.match(/../g).map(x => Math.round(parseInt(x, 16) * .6).toString(16).padStart(2, "0")).join(""); };

  // The wall above her: three paintings, today's feeds, pees and poos, with a dot per nappy of the day's target.
  const TOP = 15, PAINT = [3, 34, 65];
  const DIGIT = [".XX.X..XX..XX..XX..XX..X.XX.", ".X..XX...X...X...X...X..XXX.", ".XX.X..X...X..X..X..X...XXXX", "XXX....X...X.XX....X...XXXX.", "X..XX..XX..XXXXX...X...X...X",
    "XXXXX...X...XXX....X...XXXX.", ".XX.X...X...XXX.X..XX..X.XX.", "XXXX...X...X..X...X..X...X..", ".XX.X..XX..X.XX.X..XX..X.XX.", ".XX.X..XX..X.XXX...X...X.XX."].map(d => d.match(/..../g));
  const MINI = [[["...n...", "..nnn..", ".bbbbb.", ".wwwww.", ".wmmmw.", ".wmmmw.", ".wwwww."], { n: C.shade, b: "#4f8fbf", w: "#7d9aa8", m: C.milk }],
    [["...X...", "..XXX..", "..XXX..", ".XXXXX.", ".XLXXX.", ".XXXXX.", "..XXX.."], { X: "#dba21f", L: "#fff3c4" }],
    [["...X...", "..XXX..", "..XXX..", ".XXXXX.", ".XWXWX.", "XXXXXXX", "XXXXXXX"], { X: "#8a5a3b", W: "#fff" }]];
  // sky = real night: walls and floor go almost black, only she and the numbers are lit (nobody wants a lamp at 3 am)
  function wall(counts, dim, sky) {
    const b = new Layer(W, TOP);
    b.r(0, 0, W, TOP, sky ? "#050505" : dim ? "#39406b" : "#f7dcc3");
    for (const [y, x0] of [[5, 4], [12, 10]]) for (let x = x0; x < W; x += 12) b.p(x, y, sky ? "#1c1c1c" : dim ? "#4a5282" : "#efc9a9");
    PAINT.forEach((x, i) => {
      const [n, target] = counts[i] || [0, 0], done = target > 0 && n >= target;
      const l = new Layer(W, TOP); l.r(x + 1, 1, 26, 13, sky ? "#4a3222" : "#a9744f"); l.outline().onto(b);
      b.r(x + 2, 2, 24, 11, sky ? "#050505" : dim ? "#2a2028" : "#fffdf5");
      b.s(x + 4, target ? 3 : 4, ...MINI[i]);
      const ink = done ? (dim ? "#8fd6a3" : "#2f7d4b") : dim ? "#ffe2bd" : C.line, s = String(Math.min(n, 99));
      [...s].forEach((c, k) => b.s(x + 14 + k * 5, target ? 3 : 4, DIGIT[c], { X: ink }));
      for (let k = 0; k < Math.min(target, 6); k++) b.p(x + 14 + k * 2, 11, k < n ? ink : dim ? "#5a4a55" : "#dcc7b4");
    });
    return b.d;
  }
  // the whole picture: the wall with the paintings, then the room. dim = the evening room (night, or the phone's dark theme)
  const scene = (counts, m, t, night, dim, ...rest) => wall(counts, dim, night).concat(draw({ ...m, dim }, t, night, ...rest));

  function room(b, m, sky) {
    const night = sky || m.dim, tone = (n, dim, day) => sky ? n : m.dim ? dim : day;
    b.r(0, 0, W, 33, tone("#050505", "#39406b", "#f7dcc3"));
    for (let y = 4, k = 0; y < 32; y += 7, k++) for (let x = 4 + (k % 2) * 6; x < W; x += 12) b.p(x, y, tone("#1c1c1c", "#4a5282", "#efc9a9"));
    b.r(0, 32, W, 1, tone("#2c2c2c", "#2a2f52", "#c99b78")); b.r(0, 33, W, 15, tone("#121212", "#2f3459", "#dcae86"));
    for (const y of [37, 42, 47]) b.r(0, y, W, 1, tone("#0a0a0a", "#282c4d", "#cb9a72"));
    b.r(6, 5, 18, 16, night ? "#23274a" : "#ffffff"); b.r(8, 7, 14, 12, sky ? "#141837" : "#a9dbf0");
    if (sky) { b.e(17, 11, 2.6, 2.6, C.yellow); b.e(18.4, 10.2, 2.2, 2.2, "#141837"); b.p(10, 16, "#fff"); b.p(11, 9, "#fff"); }
    else if (m.sun) { b.e(18, 11, 2.3, 2.3, C.yellow); for (const [x, y] of [[18, 7], [18, 15], [14, 11], [21, 14], [15, 8], [15, 14]]) b.p(x, y, C.yellow); }
    else { b.e(17, 12, 3, 2, "#fff"); b.e(14, 13, 2.2, 1.4, "#fff"); b.r(12, 13, 9, 2, "#fff"); }
    b.r(8, 13, 14, 1, night ? "#23274a" : "#ffffff"); b.r(12, 7, 1, 12, night ? "#23274a" : "#ffffff");
    b.e(CX, 43, 27, 4.4, tone("#241c20", "#7a4660", "#e88e86")); b.e(CX, 43, 24, 3.1, tone("#30252a", "#8d5570", "#f3aaa0"));
  }

  function face(b, x, y, m, t, giggle) {
    const ey = y + 3, shut = m.asleep || m.eating, glad = giggle || m.happy, my = ey + 4;
    for (const s of [-1, 1]) {
      const a = x + s * 5;
      b.e(x + s * 8, ey + 3, 1.5, 1, C.blush);
      if (shut) { b.r(a - 1, ey + 1, 3, 1, C.line); b.p(a - 2, ey, C.line); b.p(a + 2, ey, C.line); }
      else if (glad) { b.r(a - 1, ey - 1, 3, 1, C.line); b.p(a - 2, ey, C.line); b.p(a + 2, ey, C.line); }
      else if (t % 34 < 2) b.r(a - 1, ey, 3, 1, C.line);
      else { b.r(s < 0 ? a : a - 1, ey - 1, 2, 3, C.line); b.p(s < 0 ? a : a - 1, ey - 1, "#fff"); }
    }
    if (m.eating) return;
    if (giggle) { b.r(x - 2, my - 1, 5, 1, C.line); b.r(x - 1, my, 3, 1, C.pink); b.p(x - 2, my, C.line); b.p(x + 2, my, C.line); b.r(x - 1, my + 1, 3, 1, C.line); }
    else if (m.asleep) b.r(x, my, t % 24 < 12 ? 1 : 2, 1, C.line);
    else if (m.smelly && !m.hungry) for (let i = -2; i < 3; i++) b.p(x + i, my - (i % 2 ? 1 : 0), C.line);
    else if (!m.hungry) { b.p(x - 2, my - 1, C.line); b.r(x - 1, my, 3, 1, C.line); b.p(x + 2, my - 1, C.line); }
  }

  function draw(m, t, night, giggle, spark, outfit, bare, run, tap) {  // bare = only her, no room; run = the festa running (festa()[0]); tap = it was tapped
    const o = dressed(outfit), hat = HATS[o.hat], suit = SUITS[o.suit];
    const b = new Layer(), lively = giggle || m.happy;
    if (!bare) { room(b, m, night); if (run) { const l = new Layer(); run.f.draw(l, t, { ...run, tap: tap && tap.n >= 0 ? tap : null, night }); if (night) l.d = l.d.map(c => c && darker(c)); l.onto(b); } }
    const y = 21 + (lively ? (t % 8 < 4 ? 0 : 1) : (t % 24 < 12 ? 0 : 1)), k = lively ? (t % 8 < 4 ? 1 : -1) : 0, x = CX, belly = 8 + m.full * 2;
    suit.back?.(b, x, belly);
    // arms (behind), body, feet, head: each with its own outline so the parts read at this size
    if (!m.eating) for (const s of [-1, 1]) if (!(s > 0 && m.hungry)) shape(b, l => l.e(x + s * (belly + 1.5), 35 - (k * s > 0 ? 3 : 0), suit.fluffy ? 2.9 : 2.3, suit.fluffy ? 2.8 : 2.3, suit.arm));
    shape(b, l => suit.on(l, x, belly, m));
    for (const s of [-1, 1]) shape(b, l => suit.long ? l.r(x + s * 5 - 1, 44 - (k * s < 0 ? 1 : 0), 3, 2, suit.foot) : l.e(x + s * 6, 42 - (k * s < 0 ? 2 : 0), 2.8, 2, suit.foot));
    shape(b, l => {
      l.e(x - 5, y + 4, 8.2, 6.6, C.skin); l.e(x + 5, y + 4, 8.2, 6.6, C.shade); l.e(x + 4, y + 3.4, 7.8, 6.2, C.skin); l.e(x, y, 12, 10.6, C.skin);
      hat.on(l, x, y);
    });
    face(b, x, y, m, t, giggle);
    SPECS[o.specs].on?.(b, x, y);
    hat.over?.(b, x, y);
    if (m.eating) {
      shape(b, l => { l.r(x - 2, y + 9, 5, 2, C.blue); l.r(x - 3, y + 11, 7, 8, C.milk); l.r(x + 2, y + 12, 1, 6, "#d5e3e8"); });
      b.r(x - 1, y + 7, 3, 1, C.shade);
      for (const s of [-1, 1]) shape(b, l => l.e(x + s * 5, y + 14 + (t % 10 < 5 ? 0 : 1), 2, 2, C.skin));
    }
    if (m.hungry && !giggle) shape(b, l => { l.e(x + 5, y + 11, 2.4, 2.4, suit.arm); l.e(x + 3, y + 8 + (t % 6 < 3 ? 0 : 1), 1.9, 1.7, C.skin); });
    if (m.hungry === 2) {
      shape(b, l => l.e(80, 12, 9, 8, "#fff")); shape(b, l => l.r(69, 19, 2, 2, "#fff")); b.p(65, 23, C.line);
      b.s(77, 8 + (t % 10 < 5 ? 0 : 1), BOTTLE, { n: C.shade, b: C.blue, w: "#7d9aa8", m: C.milk });
    }
    if (m.smelly) {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) b.p(23 + i * 4 + Math.sin((j + t / 2 + i * 2) * .9), 33 - j - (i % 2) * 3, C.green);
      const fx = 28 + Math.round(Math.cos(t / 6) * 4), fy = 20 + Math.round(Math.sin(t / 4) * 3);
      b.r(fx, fy, 2, 2, C.line); b.p(fx + (t % 2 ? -1 : 2), fy - 1, "#fff");
    }
    if (m.asleep) for (let i = 0; i < 3; i++) { const q = (t / 3 + i * 8) % 24; b.s(66 + q * .7, 17 - q * .8, ZED, { X: C.z }); }
    if (m.eating || giggle) for (let i = 0; i < 2; i++) { const q = (t / 2 + i * 11) % 22; if (q < 18) b.s((i ? 66 : 25) + Math.sin(q / 3), 20 - q, HEART, { X: C.pink }); }
    if (spark) [[30, 28], [66, 25], [34, 8], [64, 6]].forEach(([a, c], i) => { if ((t + i * 3) % 8 < 5) b.s(a - 2, c - 2, SPARK, { X: C.yellow }); });
    return b.d;
  }

  // her portrait on red, n x n pixels: the avatar and the app icon
  function portrait(n, outfit) {
    const d = draw({ hungry: 0, full: .3 }, 5, false, false, false, outfit, true), x0 = CX - n / 2, y0 = 19 - n / 2, out = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const a = Math.floor(x + x0), c = y + y0;
      out.push((c >= 0 && c < H && d[c * W + a]) || ((x + y) % 8 === 0 && y % 2 === 0 ? "#d5473f" : "#c8352f"));
    }
    return out;
  }

  return { FESTES, FESTIVE, festa, parade, worn, daily, out, TOP, scene, portrait, rhythm, mood, words, draw, dressed, RAILS, W, H, Layer, C };
})();
if (typeof module !== "undefined") module.exports = Pixel;

// ---------- on the page ----------
if (typeof document !== "undefined") {
  const cv = $("#pixelCv");
  const still = matchMedia("(prefers-reduced-motion: reduce)"), dark = matchMedia("(prefers-color-scheme: dark)");
  let t = 3, giggle = 0, spark = 0, seen = null, timer = 0, m = null, tap = null, runs = [], show = null, counts = [];  // show = the festa being previewed: {run, i, all}, this phone only
  cv.width = Pixel.W; cv.height = Pixel.H + Pixel.TOP;
  const isNight = () => document.documentElement.dataset.night === "1";
  const festes = () => runs = Pixel.festa(now(), birth()?.start);
  let raw = S.outfit, outfit = Pixel.worn(raw, festes()), saving = 0;  // shared by every phone; while a pick is on its way, the pick wins
  // x0, y0 = the corner of the scene this canvas shows (the wardrobe's thumbnails are crops of it)
  const put = (canvas, d, x0 = 0, y0 = 0) => {
    const g = canvas.getContext("2d");
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) { g.fillStyle = d[(y + y0) * Pixel.W + x + x0]; g.fillRect(x, y, 1, 1); }
  };
  const paint = () => { if (m) put(cv, Pixel.scene(counts, m, t, isNight(), isNight() || dark.matches, giggle > 0, spark > 0, outfit, false, show ? show.run : runs[0], tap)); };
  const face = $("#face");
  const portrait = () => { if (face) { const g = face.getContext("2d"); Pixel.portrait(32, outfit).forEach((c, i) => { g.fillStyle = c; g.fillRect(i % 32, i / 32 | 0, 1, 1); }); } };
  const laugh = () => { giggle = 16; paint(); if (still.matches) setTimeout(() => { giggle = 0; paint(); }, 1500); };
  const step = () => {
    if (document.hidden || $("#ara").hidden) return;
    t++; if (tap) tap.n++; if (giggle) giggle--; if (spark) spark--;
    paint();
  };
  // called by renderNow (every change, and every 30 s)
  window.renderPixel = today => {
    if (today) counts = today;
    const was = runs[0]?.f; if (festes()[0]?.f !== was && !show) tap = null;
    if (!saving) raw = S.outfit;
    const theirs = Pixel.worn(raw, runs);
    if (JSON.stringify(theirs) !== JSON.stringify(outfit)) { outfit = theirs; thumbs(); portrait(); }
    clearInterval(timer);
    const cheer = S.events.filter(e => e.kind === "diaper" || e.kind === "vitd");
    if (seen && S.version >= 0 && cheer.some(e => !seen.has(e.id) && now() - e.start < 600000)) { spark = 32; if (still.matches) setTimeout(() => { spark = 0; paint(); }, 4000); }
    if (S.version >= 0) seen = new Set(cheer.map(e => e.id));
    m = Pixel.mood(S.events, now(), isNight());
    cv.setAttribute("aria-label", `${Pixel.words(m)}. ${runs[0] ? `${runs[0].f.n}. ` : ""}Avui: ${counts.map(([n, of], i) => `${n}${of ? ` de ${of}` : ""} ${["menjades", "pipís", "caques"][i]}`).join(", ")}. Toca-la per obrir l'armari`);
    paint();
    if (!still.matches) timer = setInterval(step, 120);
  };

  // ---------- tap her: a giggle and the wardrobe ----------
  const RAIL = { hat: ["Barrets", 30, 0], suit: ["Roba", 30, 16], specs: ["Ulleres", 30, 6] };
  const calm = { hungry: 0, full: .3 };
  const thumbs = () => $$("#wardrobe [data-rail]").forEach(b => {
    const k = b.dataset.rail, mine = outfit[k] === b.dataset.item;
    b.classList.toggle("on", mine); b.setAttribute("aria-pressed", mine);
    put($("canvas", b), Pixel.draw(calm, 5, false, false, false, { ...outfit, [k]: b.dataset.item }), RAIL[k][1], RAIL[k][2]);
  });
  const wear = async o => {
    outfit = Pixel.dressed({ ...outfit, ...o }); raw = { ...outfit, day: Pixel.daily({ ...outfit, day: Pixel.daily(raw) }) }; thumbs(); portrait(); laugh();
    saving++; try { await api("api/outfit", raw); } finally { saving--; }
    window.renderPixel();  // not saved (offline): back to what she really wears
  };
  const play = f => {  // the same thing never comes twice in a row
    const all = f.tap.out; let gift = Math.floor(Math.random() * (all.length - (tap ? 1 : 0))); if (tap && gift >= tap.gift) gift++;
    tap = { n: still.matches ? 99 : 0, gift }; paint();
    const mine = tap; toast(f.tap.say); setTimeout(() => { if (tap === mine) toast(all[gift]); }, still.matches ? 600 : f.tap.slow || 2000);
  };
  // the dots at the bottom of the wardrobe: a look at the next festa, until the wardrobe closes. Nothing is saved
  const peek = () => {
    const all = show?.all || Pixel.parade(now(), birth()?.start), i = show ? (show.i + 1) % all.length : +(all[0]?.f === runs[0]?.f && all.length > 1), run = all[i]; if (!run) return;
    show = { all, i, run }; const t = run.f.tap;
    tap = t && (!t.only || t.only(run)) ? { n: still.matches ? 99 : -12, gift: Math.floor(Math.random() * t.out.length) } : null;  // a moment as it is, then what it does
    $("#peek").textContent = `${run.f.n} · ${run.date.toLocaleDateString("ca-ES", { day: "numeric", month: "short", year: "numeric" })}`; paint();
  };
  new MutationObserver(() => { if (show && $("#sheet").hidden) { show = tap = null; paint(); } }).observe($("#sheet"), { attributes: true, attributeFilter: ["hidden"] });
  // today's rail: the everyday pieces, and a festa's first while it lasts
  const rail = k => Object.entries(Pixel.RAILS[k]).filter(([id]) => Pixel.out(k, id, runs)).sort(([a], [b]) => Pixel.FESTIVE[k].has(b) - Pixel.FESTIVE[k].has(a));
  cv.onclick = ev => {
    const x = ev.offsetX / cv.clientWidth * Pixel.W, y = ev.offsetY / cv.clientHeight * cv.height - Pixel.TOP;
    if (y < 0) return $(".tabs [data-tab='hist']").click();  // the paintings: day by day
    const f = !show && runs[0]?.f; if (f?.tap?.at(x, y) && (!f.tap.only || f.tap.only(runs[0]))) return play(f);
    laugh(); window.scrollTo(0, 0);
    openSheet(`<div id="wardrobe"><div class="wardhead"><h3>Armari</h3><button id="dice">🎲 Sorpresa</button></div>
      ${Object.keys(Pixel.RAILS).map(k => `<div class="label">${RAIL[k][0]}</div><div class="rail">${rail(k).map(([id, x]) =>
        `<button data-rail="${k}" data-item="${id}"><canvas width="37" height="32"></canvas><small>${x.n}</small></button>`).join("")}</div>`).join("")}<button id="peek" aria-label="Mira les altres festes">· · ·</button></div>`);
    thumbs();
    $$("#wardrobe .rail").forEach(r => { const b = $(".on", r); r.scrollLeft = b.offsetLeft - r.offsetLeft - (r.clientWidth - b.offsetWidth) / 2; });
    $("#wardrobe").onclick = ev => {
      const b = ev.target.closest("[data-rail]"); if (b) {
        const own = b.dataset.rail === "suit" && Pixel.RAILS.suit[b.dataset.item].hat;
        return wear({ [b.dataset.rail]: b.dataset.item, ...(own ? { hat: own } : {}) });
      }
      if (ev.target.closest("#peek")) return peek();
      if (ev.target.closest("#dice")) wear(Object.fromEntries(Object.keys(Pixel.RAILS).map(k => {
        const other = rail(k).map(([id]) => id).filter(x => x !== outfit[k]); return [k, other[Math.floor(Math.random() * other.length)]]; })));
    };
  };

  portrait(); window.renderPixel();
}
