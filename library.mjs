import { build } from "esbuild";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = await build({
  stdin: {
    contents: `export * from './src/collection';export * from './src/model';export * from './src/geometry'`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "esm",
});
const { collection, parse, geometry } = await import(
  "data:text/javascript;base64," +
    Buffer.from(out.outputFiles[0].contents).toString("base64")
);
assert.equal(collection.length, 90);
assert.equal(collection.filter((p) => p.category === "Рей").length, 10);
const generated = process.argv.includes("--write");
let list = "# LIGHTBOUND · каталог\n";
let cat = "";
const ids = new Set();
for (const [i, p] of collection.entries()) {
  const file = "Studio/Projects/LB" + String(i + 1).padStart(3, "0") + ".json";
  assert(!ids.has(p.name));
  ids.add(p.name);
  assert(p.layers.length >= 2);
  const raw = JSON.stringify(p, null, 2);
  assert.deepEqual(parse(raw), p);
  for (const l of p.layers) {
    if (l.image) assert(fs.existsSync("public/" + l.image));
    if (l.kind >= 10) {
      const g = geometry(l);
      assert(g.attributes.position.array.every(Number.isFinite));
      assert(g.index.array.every((x) => x < g.attributes.position.count));
      g.dispose();
    }
  }
  if (generated) fs.writeFileSync(file, raw);
  assert.deepEqual(parse(fs.readFileSync(file, "utf8")), p);
  if (cat !== p.category) {
    cat = p.category;
    list += "\n## " + cat + "\n\n";
  }
  list += `- [${p.name}](${file}) — ${p.description}\n`;
}
if (generated) {
  fs.writeFileSync("CATALOG.md", list);
  fs.writeFileSync("public/CATALOG.md", list);
}
console.log("Verified", ids.size, "LIGHTBOUND projects");
