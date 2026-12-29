const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const I = require("../www/icons.js");
test("every icon draws, inside its square", () => {
  for (const k of Object.keys(I.ART)) {
    const d = I.draw(k);
    assert.equal(d.length, 400, k); assert.ok(d.filter(Boolean).length > 60, k);
    assert.ok(d.every(c => c === null || /^#[0-9a-f]{3,6}$/i.test(c)), k);
  }
});
test("every emoji the app writes has a drawing", () => {
  for (const f of ["index.html", "app.js", "sleep.js", "festes.js", "pixel.js"]) {
    const left = fs.readFileSync(path.join(__dirname, "../www", f), "utf8").replace(I.find(), "").match(/\p{Extended_Pictographic}/gu);
    assert.equal(left, null, `${f}: ${left}`);
  }
});
