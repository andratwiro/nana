"use strict";
// The icons (docs/pixel.md): every emoji in the app has a 20 x 20 drawing here, and each one on the page is swapped for it. The rest of the app keeps writing plain emoji. A new emoji needs a drawing: node --test says so.
const Icons = (() => {
  const { Layer, C } = typeof module !== "undefined" ? require("./pixel.js") : Pixel;
  const N = 20, L = C.line, W = "#fff", G = "#b9c4cc", BLUE = "#6fb1dc", RED = "#e2493f", OR = "#f08a2c", GR = "#7fae4e", Y = "#ffd35c", YD = "#e0a92e", BR = "#8a5a3b", BRL = "#a9744f";
  const eyes = (l, y = 9, a = 7, b = 12) => { l.r(a, y, 1, 2, L); l.r(b, y, 1, 2, L); };
  const shut = (l, y = 10, a = 5, b = 12) => { l.r(a, y, 3, 1, L); l.r(b, y, 3, 1, L); };
  const baby = (l, c = C.skin) => { l.e(9.5, 10.5, 8, 7.4, c); l.r(3, 6, 14, 10, c); l.r(5, 4, 10, 14, c); l.r(9, 1, 2, 3, C.hair); l.r(7, 3, 5, 1, C.hair); l.r(3, 12, 2, 1, C.blush); l.r(15, 12, 2, 1, C.blush); };
  const rows = (l, x, y, c, ...w) => w.forEach((n, j) => l.r(x - n, y + j, 2 * n, 1, c));  // a shape by its half-widths, top to bottom
  // [what goes under the outline, what goes over it]
  const ART = {
    "🤱": [l => { l.e(8, 6, 5, 5, C.hair); l.e(9.5, 16, 8, 4.4, "#9b7cc0"); l.e(9, 7, 3.4, 3.6, C.skin); l.r(6, 3, 6, 2, C.hair); l.e(12.5, 14, 5, 3, "#a9dbf0"); l.e(7, 13, 2.6, 2.4, C.skin); },
      l => { l.r(7, 7, 2, 1, L); l.r(11, 7, 1, 1, L); l.p(9, 9, RED); l.r(6, 13, 2, 1, L); l.r(11, 14, 5, 1, BLUE); }],
    "🧷": [l => { l.r(1, 4, 18, 6, W); rows(l, 10, 10, W, 8, 7, 5, 4, 4, 4); }, l => { l.r(1, 5, 3, 3, BLUE); l.r(16, 5, 3, 3, BLUE); l.r(4, 4, 12, 1, "#cfe6f4"); l.s(8, 7, [".X.X.", "XXXXX", ".XXX.", "..X.."], { X: C.pink }); }],
    "✍️": [l => { l.r(2, 2, 12, 16, W); for (let i = 0; i < 9; i++) l.r(8 + i, 14 - i, 3, 2, i > 6 ? C.pink : Y); }, l => { l.r(4, 5, 7, 1, G); l.r(4, 8, 6, 1, G); l.r(4, 11, 4, 1, G); l.r(7, 15, 2, 2, L); }],
    "💧": [l => rows(l, 10, 2, "#f3c63f", 1, 1, 2, 2, 3, 4, 5, 6, 6, 7, 7, 7, 6, 5, 3), l => { l.r(6, 10, 1, 4, "#fff3c4"); l.r(7, 9, 1, 1, "#fff3c4"); l.r(9, 15, 4, 1, YD); }],
    "💩": [l => { l.e(10, 4, 2, 2.4, BR); l.e(10, 7.5, 5, 2.6, BR); l.e(9.5, 11.5, 7, 3, BR); l.e(9.5, 15.5, 8.4, 3, BR); }, l => { l.r(6, 6, 4, 1, BRL); l.r(4, 10, 4, 1, BRL); l.r(3, 14, 3, 1, BRL); l.r(6, 11, 2, 3, W); l.r(12, 11, 2, 3, W); l.p(7, 12, L); l.p(12, 12, L); l.r(8, 15, 4, 1, L); l.p(7, 14, L); l.p(12, 14, L); }],
    "🤮": [l => { baby(l, "#cfd98a"); l.r(7, 13, 6, 6, GR); }, l => { l.r(5, 8, 2, 1, L); l.r(6, 9, 2, 1, L); l.r(13, 8, 2, 1, L); l.r(12, 9, 2, 1, L); l.r(7, 12, 6, 1, L); l.r(8, 14, 1, 4, "#a8cf72"); }],
    "🤧": [l => { baby(l); l.e(10, 15, 5.4, 3, W); }, l => { shut(l, 9); l.r(8, 14, 1, 3, G); l.r(12, 14, 1, 2, G); l.r(9, 11, 2, 1, RED); l.r(16, 13, 2, 3, BLUE); l.p(16, 12, BLUE); }],
    "🌡️": [l => { l.r(8, 1, 4, 12, W); l.e(9.5, 15, 3.4, 3.2, RED); }, l => { l.r(9, 5, 2, 9, RED); l.p(8, 14, W); for (const y of [4, 7, 10]) l.r(13, y, 3, 1, L); }],
    "😢": [l => baby(l), l => { l.r(5, 8, 3, 1, L); l.p(8, 9, L); l.r(12, 8, 3, 1, L); l.p(11, 9, L); l.r(5, 10, 2, 5, BLUE); l.r(13, 10, 2, 5, BLUE); l.e(9.5, 14, 2, 2, L); l.r(9, 15, 2, 1, C.pink); }],
    "🛁": [l => { l.r(1, 9, 18, 2, W); rows(l, 10, 11, W, 8, 8, 8, 7, 6); l.r(4, 16, 2, 2, YD); l.r(14, 16, 2, 2, YD); for (const [x, y, r] of [[5, 7, 2.2], [9, 6, 2.6], [13, 7, 2]]) l.e(x, y, r, r, "#d8f0fb"); }, l => { l.r(3, 13, 13, 1, "#dfe7ec"); l.p(4, 6, W); l.p(8, 5, W); l.p(16, 3, BLUE); l.p(3, 2, BLUE); }],
    "💊": [l => { l.r(7, 1, 6, 3, C.hair); l.r(8, 4, 4, 2, "#d99a4e"); l.r(4, 6, 12, 12, "#d99a4e"); }, l => { l.r(4, 9, 12, 6, W); l.e(9.5, 11.5, 1.6, 1.6, YD); for (const [x, y] of [[9, 9], [10, 9], [9, 14], [10, 14], [7, 11], [12, 11], [7, 12], [12, 12]]) l.p(x, y, YD); l.r(5, 7, 1, 1, "#f1c78d"); }],
    "👶": [l => baby(l), l => { eyes(l); l.r(8, 13, 4, 1, L); l.p(7, 12, L); l.p(12, 12, L); }],
    "⚖️": [l => { l.r(1, 5, 18, 3, "#d8f0fb"); l.r(3, 8, 14, 10, BLUE); }, l => { l.e(9.5, 13, 3.4, 3.4, W); l.r(9, 11, 1, 3, RED); l.r(10, 13, 1, 1, RED); l.r(4, 9, 1, 7, "#a9dbf0"); }],
    "📏": [l => l.r(1, 6, 18, 8, Y), l => { for (let i = 0; i < 6; i++) l.r(3 + i * 3, 6, 1, i % 2 ? 3 : 5, L); l.r(1, 13, 18, 1, YD); }],
    "⚠️": [l => rows(l, 10, 2, Y, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8, 8), l => { l.r(9, 7, 2, 5, L); l.r(9, 14, 2, 2, L); }],
    "🌙": [l => { l.e(9, 10, 7.6, 7.6, Y); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((x - 13) ** 2 + (y - 7.5) ** 2 < 42) l.d[y * N + x] = null; }, l => { l.p(4, 12, YD); l.r(6, 14, 2, 1, YD); }],
    "☀️": [l => { l.e(9.5, 9.5, 4.6, 4.6, Y); for (const [x, y, w, h] of [[9, 1, 2, 2], [9, 17, 2, 2], [1, 9, 2, 2], [17, 9, 2, 2], [3, 3, 2, 2], [15, 3, 2, 2], [3, 15, 2, 2], [15, 15, 2, 2]]) l.r(x, y, w, h, YD); }, l => { eyes(l, 8, 8, 11); l.r(9, 11, 2, 1, L); }],
    "📋": [l => { l.r(3, 3, 14, 15, BRL); l.r(7, 1, 6, 4, G); }, l => { l.r(5, 6, 10, 10, W); for (const y of [8, 11, 14]) { l.r(6, y, 1, 1, GR); l.r(8, y, 6, 1, G); } }],
    "🏠": [l => { rows(l, 10, 2, RED, 1, 3, 4, 5, 6, 7, 8, 9); l.r(3, 10, 14, 8, W); }, l => { l.r(8, 12, 4, 6, BRL); l.p(10, 15, Y); l.r(4, 12, 3, 3, BLUE); l.r(13, 12, 3, 3, BLUE); }],
    "📅": [l => { l.r(2, 4, 16, 14, W); l.r(5, 2, 2, 3, G); l.r(13, 2, 2, 3, G); }, l => { l.r(2, 5, 16, 3, RED); for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) l.r(4 + x * 3, 10 + y * 4, 2, 2, x === 2 && y ? RED : G); }],
    "🎲": [l => l.r(2, 2, 16, 16, W), l => { l.r(3, 16, 14, 1, "#dcdcdc"); for (const [x, y] of [[5, 5], [13, 5], [9, 9], [5, 13], [13, 13]]) l.r(x, y, 2, 2, RED); }],
    "🛏️": [l => { l.r(1, 4, 2, 14, BRL); l.r(17, 8, 2, 10, BRL); l.r(3, 11, 14, 4, BLUE); l.r(3, 8, 5, 3, W); }, l => { l.r(8, 11, 1, 4, "#a9dbf0"); l.r(3, 14, 14, 1, "#4f8fba"); }],
    "🚗": [l => { l.r(5, 4, 10, 5, RED); l.r(1, 9, 18, 6, RED); l.e(5, 15, 2.5, 2.5, L); l.e(14, 15, 2.5, 2.5, L); }, l => { l.r(6, 5, 3, 4, "#a9dbf0"); l.r(11, 5, 3, 4, "#a9dbf0"); l.r(17, 10, 2, 2, Y); l.r(5, 15, 1, 1, W); l.r(14, 15, 1, 1, W); }],
    "🌯": [l => { rows(l, 10, 7, C.suit, 5, 6, 6, 6, 6, 5, 5, 4, 4, 3, 2); l.e(9.5, 5, 4.4, 4, C.skin); }, l => { l.r(7, 5, 2, 1, L); l.r(11, 5, 2, 1, L); l.r(9, 7, 2, 1, C.pink); for (let i = 0; i < 6; i++) l.p(6 + i, 10 + i, YD); for (let i = 0; i < 4; i++) l.p(14 - i, 10 + i, YD); }],
    "🚨": [l => { l.e(9.5, 10, 5, 6, RED); l.r(5, 10, 10, 5, RED); l.r(3, 15, 14, 3, G); }, l => { l.r(7, 7, 2, 5, "#ff9a90"); for (const [x, y] of [[1, 5], [2, 6], [18, 5], [17, 6], [0, 10], [19, 10]]) l.p(x, y, OR); }],
    "📞": [l => { l.r(2, 2, 5, 5, GR); l.r(13, 13, 5, 5, GR); for (let i = 0; i < 9; i++) l.r(3 + i, 6 + i, 4, 3, GR); }, l => l.r(3, 3, 1, 3, "#b6d98c")],
    "🌗": [l => l.e(9.5, 9.5, 7.6, 7.6, (x) => x < 10 ? Y : "#39406b"), l => { l.p(13, 6, W); l.p(15, 11, W); l.p(12, 14, W); l.r(5, 8, 1, 3, YD); }],
    "🥱": [l => baby(l), l => { shut(l, 8); l.e(9.5, 13.5, 2.6, 2.6, L); l.r(8, 15, 4, 1, C.pink); }],
    "🍼": [l => { l.r(9, 1, 2, 2, C.shade); l.r(8, 3, 4, 1, C.shade); l.r(6, 4, 8, 3, BLUE); l.r(5, 7, 10, 11, W); }, l => { l.r(6, 11, 8, 6, "#fff0c9"); for (const y of [9, 12, 15]) l.r(12, y, 3, 1, G); }],
    "🔉": [l => { l.r(2, 7, 4, 6, G); rows(l, 9, 0, null); for (let i = 0; i < 5; i++) l.r(6 + i, 6 - i, 1, 8 + 2 * i, G); }, l => { l.r(13, 7, 1, 6, BLUE); l.r(16, 5, 1, 10, BLUE); }],
    "🕒": [l => l.e(9.5, 9.5, 8, 8, W), l => { l.r(9, 4, 1, 6, L); l.r(9, 9, 5, 1, L); for (const [x, y] of [[9, 2], [9, 17], [2, 9], [17, 9]]) l.p(x, y, RED); }],
    "⏱️": [l => { l.e(9.5, 11, 7.4, 7.4, W); l.r(8, 1, 4, 3, G); l.r(15, 3, 2, 2, G); }, l => { l.r(9, 6, 1, 6, RED); l.r(9, 11, 4, 1, L); for (const [x, y] of [[9, 4], [9, 17], [3, 11], [16, 11]]) l.p(x, y, L); }],
    "🔁": [l => { l.r(3, 5, 11, 2, BLUE); l.r(3, 5, 2, 5, BLUE); rows(l, 14, 0, null); for (let i = 0; i < 4; i++) l.r(14 + i, 2 + i, 1, 8 - 2 * i, BLUE); l.r(6, 13, 11, 2, BLUE); l.r(15, 10, 2, 5, BLUE); for (let i = 0; i < 4; i++) l.r(5 - i, 10 + i, 1, 8 - 2 * i, BLUE); }],
    "🎯": [l => l.e(9.5, 9.5, 8, 8, RED), l => { l.e(9.5, 9.5, 5.6, 5.6, W); l.e(9.5, 9.5, 3.4, 3.4, RED); l.r(9, 9, 2, 2, W); }],
    "📊": [l => { l.r(2, 11, 4, 7, GR); l.r(8, 6, 4, 12, BLUE); l.r(14, 2, 4, 16, OR); }],
    "🚩": [l => { l.r(3, 1, 2, 18, BRL); for (let j = 0; j < 9; j++) l.r(5, 2 + j, 12 - Math.abs(j - 4) * 2, 1, RED); }],
    "🌅": [l => { l.r(1, 2, 18, 10, "#ffc79a"); l.r(1, 12, 18, 6, BLUE); }, l => { l.e(9.5, 11, 4.6, 4.6, Y); l.r(1, 12, 18, 6, BLUE); l.r(6, 13, 8, 1, Y); l.r(8, 15, 4, 1, Y); }],
    "🧳": [l => { l.r(7, 2, 6, 3, BR); l.r(2, 5, 16, 12, BRL); }, l => { l.r(9, 3, 2, 2, W); l.r(5, 5, 2, 12, BR); l.r(13, 5, 2, 12, BR); l.r(9, 9, 2, 2, Y); }],
    "📱": [l => l.r(5, 1, 10, 18, "#4a4a55"), l => { l.r(6, 3, 8, 12, "#a9dbf0"); l.r(9, 16, 2, 2, G); l.r(7, 4, 2, 4, W); }],
    "😱": [l => { baby(l, "#dfe3ea"); }, l => { l.r(5, 7, 3, 3, W); l.r(12, 7, 3, 3, W); l.p(6, 8, L); l.p(13, 8, L); l.e(9.5, 14, 2, 3, L); }],
    "😮‍💨": [l => { baby(l); l.e(15, 15, 3.2, 2.4, W); }, l => { shut(l, 9); l.r(10, 13, 2, 2, L); l.r(14, 15, 2, 1, G); }],
    "💛": [l => { l.e(6, 7, 4.4, 4.4, Y); l.e(13, 7, 4.4, 4.4, Y); rows(l, 10, 9, Y, 8, 7, 6, 5, 4, 3, 2, 1); }, l => { l.r(4, 5, 2, 2, W); l.r(9, 14, 2, 1, YD); }],
  };
  const bare = s => s.replace(/\uFE0F/g, "");
  const byEmoji = Object.fromEntries(Object.keys(ART).map(k => [bare(k), ART[k]]));
  const find = () => new RegExp(`(?:${Object.keys(byEmoji).sort((a, b) => b.length - a.length).join("|")})\\uFE0F?`, "gu");
  function draw(emoji) {
    const [under, over] = byEmoji[bare(emoji)], l = new Layer(N, N);
    under(l); l.outline(); over?.(l);
    return l.d;
  }
  return { ART, N, find, bare, draw };
})();
if (typeof module !== "undefined") module.exports = Icons;

// ---------- on the page: swap the emoji for the drawings ----------
if (typeof document !== "undefined") {
  const url = {}, re = Icons.find();
  const src = e => url[Icons.bare(e)] ??= (() => {
    const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = Icons.N;
    Icons.draw(e).forEach((p, i) => { if (p) { g.fillStyle = p; g.fillRect(i % Icons.N, i / Icons.N | 0, 1, 1); } });
    return c.toDataURL();
  })();
  const swapText = n => {
    const s = n.data, found = [...s.matchAll(re)];  // never re.test(): it moves where matchAll starts, and an emoji left behind loops the observer
    if (!found.length || !n.parentNode || n.parentNode.closest?.("textarea, script, style, option")) return;
    const f = document.createDocumentFragment(); let at = 0;
    for (const m of found) {
      f.append(s.slice(at, m.index)); at = m.index + m[0].length;
      const i = new Image(); i.className = "pxi"; i.alt = m[0]; i.draggable = false; i.src = src(m[0]); f.append(i);
    }
    f.append(s.slice(at));
    if (!getComputedStyle(n.parentNode).display.includes("flex")) return n.replaceWith(f);
    const one = document.createElement("span"); one.className = "pxt"; one.append(f); n.replaceWith(one);  // a flex row: icon + words stay one item
  };
  const swap = root => {
    if (root.nodeType === 3) return swapText(root);
    if (root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), all = []; while (w.nextNode()) all.push(w.currentNode);
    all.forEach(swapText);
  };
  // runs before the next paint, so an emoji never flashes
  const eye = new MutationObserver(ms => ms.forEach(m => m.type === "characterData" ? swap(m.target) : m.addedNodes.forEach(swap)));
  swap(document.body); eye.observe(document.body, { childList: true, subtree: true, characterData: true });
}
