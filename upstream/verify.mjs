import { build } from "esbuild";
import fs from "node:fs";
import assert from "node:assert/strict";
const result = await build({
  entryPoints: ["src/model.ts"],
  bundle: true,
  write: false,
  format: "esm",
});
const { preset, parse, names, descriptions, lengthOf } = await import(
  "data:text/javascript;base64," +
    Buffer.from(result.outputFiles[0].contents).toString("base64")
);
assert.equal(new Set(names).size, names.length);
assert.equal(names.length, descriptions.length);
assert(names.length >= 20);
const dir = "Studio/Projects";
fs.mkdirSync(dir, { recursive: true });
let guide =
  "# Библиотека Aether\n\nКадры браузерного рендера. Параметры по умолчанию, цвета, кривые и задержки — в соответствующем JSON. В Studio выберите объект, F8 → имя файла → Открыть → Применить.\n\n";
for (const [i, name] of names.entries()) {
  const p = preset(i),
    raw = JSON.stringify(p, null, 2),
    id = String(i + 1).padStart(2, "0");
  assert.deepEqual(parse(raw), p);
  assert(p.layers.length >= 2);
  assert.equal(new Set(p.layers.map((x) => x.name)).size, p.layers.length);
  for (const l of p.layers) {
    assert(l.delay >= 0 && l.duration > 0 && l.rate >= 0 && l.max <= 5000);
    assert.equal(l.curve.length, 5);
  }
  fs.writeFileSync(`${dir}/Aether${id}.json`, raw);
  guide += `## ${id} · ${name}\n\n${descriptions[i]}\n\n${lengthOf(p)} с · ${p.layers[0].loop ? "цикл" : "один раз"} · ${p.layers.map((l) => l.name + " " + l.color).join(", ")}\n\n![Кадр](Frames/${id}.jpg)\n\n`;
}
fs.writeFileSync("Studio/Library.md", guide);
const p = preset(0);
p.layers[0].rate = 190;
p.layers[0].color = "#00ff00";
p.layers.push({ ...p.layers[1], name: "Test" });
assert.deepEqual(parse(JSON.stringify(p)), p);
assert.throws(() => parse("{"));
assert.throws(() => parse(JSON.stringify({ ...p, version: 2 })));
assert.throws(() => parse(JSON.stringify({ ...p, layers: [{}] })));
for (const path of [
  "Studio/Plugin.cs",
  "Studio/Runtime.cs",
  "Studio/Aether.csproj",
  "Studio/Build.ps1",
  "Studio/Unity/Assets/Aether.shader",
  "public/core.jpg",
  "public/library.jpg",
])
  assert(fs.statSync(path).size > 10);
for (const path of ["Studio/Plugin.cs", "Studio/Runtime.cs"]) {
  let s = fs.readFileSync(path, "utf8");
  assert.equal(s.split("{").length, s.split("}").length);
}
console.log(
  "OK:",
  names.length,
  "unique projects, JSON round-trip, invalid data rejection, multilayer edits and source layout. Not a Unity test.",
);
