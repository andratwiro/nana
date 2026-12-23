// node tests/make-icons.js: draws www/icon-*.png from the baby in pixel.js (whole pixels, so every size is sharp)
const zlib = require("node:zlib"), fs = require("node:fs"), path = require("node:path"), P = require("../www/pixel.js");
const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([n, b, c]); };
// n = how many pixels of her, S = the size; whole pixels, and the red runs on to the edge
function png(n, S) {
  const px = P.portrait(n, {}), k = Math.floor(S / n), off = (S - n * k) >> 1, at = v => Math.min(n - 1, Math.max(0, Math.floor((v - off) / k))), raw = Buffer.alloc((S * 3 + 1) * S), full = c => c.length === 4 ? "#" + [...c.slice(1)].map(x => x + x).join("") : c;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) raw.writeUIntBE(parseInt(full(px[at(y) * n + at(x)]).slice(1), 16), y * (S * 3 + 1) + 1 + x * 3, 3);
  const h = Buffer.alloc(13); h.writeUInt32BE(S, 0); h.writeUInt32BE(S, 4); h[8] = 8; h[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", h), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
for (const [name, n, k] of [["icon-180", 36, 180], ["icon-192", 38, 192], ["icon-512", 36, 512], ["icon-mask-640", 42, 640]]) fs.writeFileSync(path.join(__dirname, "../www", name + ".png"), png(n, k));
