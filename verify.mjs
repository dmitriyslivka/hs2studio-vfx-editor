import { build } from "esbuild";
import { readFileSync as read, writeFileSync as write } from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
execFileSync(
  process.execPath,
  ["node_modules/typescript/bin/tsc", "--noEmit"],
  { stdio: "inherit" },
);
const result = await build({
  stdin: {
    contents: `export * from './src/model';export * from './src/geometry'`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "esm",
});
const { sampleKeys,travel, geometry, example, layer, parse, readObj, preset } =
  await import(
    "data:text/javascript;base64," +
      Buffer.from(result.outputFiles[0].contents).toString("base64")
  );
for (let i = 0; i < 26; i++) {
  const original = JSON.parse(
    read(
      `Studio/Projects/Aether${String(i + 1).padStart(2, "0")}.json`,
      "utf8",
    ),
  );
  const v = parse(JSON.stringify(original));
  assert.equal(v.version, 2);
  original.layers.forEach((l, j) => {
    for (const [k, x] of Object.entries(l)) assert.deepEqual(v.layers[j][k], x);
  });
  assert.deepEqual(parse(JSON.stringify(v)), v);
  assert.deepEqual(parse(JSON.stringify(preset(i))), preset(i));
}
for (let i = 0; i < 5; i++) {
  const f = `Studio/Projects/Volume0${i + 1}.json`,
    p = example(i);
  assert.deepEqual(parse(JSON.stringify(p)), p);
  if (process.argv.includes("--create-examples"))
    write(f, JSON.stringify(p, null, 2), { flag: "wx" });
  assert.deepEqual(parse(read(f, "utf8")), p);
}
for (const d of [
  { parent: 1 },
  { segments: 4096 },
  { kind: -1 },
  { meshType: 13 },
  { ease:5 }, { alphaCurve:[1] },{energyCurve:[1,1,3,1,1]},
  { meshType: -1 },
  { rate: 1001 },
  { middle: "#zzzzzz" },
  { midAt: 1 },
  { fadeIn: 0.8, fadeOut: 0.5 },
  { speedEnd: -1 },
  { speedMid: 5.01 },
  { max: 8000 },
  { duration: 0 },
  { color: "???" },
  { curve: [1, 2, 3, 4, 10] },
])
  assert.throws(() =>
    parse(JSON.stringify({ ...example(), layers: [{ ...layer(), ...d }] })),
  );
for (const x of [
  "{",
  "{}",
  JSON.stringify({ ...example(), version: 3 }),
  JSON.stringify({ ...example(), layers: Array(33).fill(layer()) }),
])
  assert.throws(() => parse(x));
for (let k = 0; k <= 12; k++) {
  if(k===8)continue;
  parse(JSON.stringify({...example(),layers:[layer(10,"test","#ffffff",{meshType:k})]}));
  const g = geometry({ ...layer(), meshType: k });
  assert((g.index?.count ?? g.attributes.position.count) >= 6);
  assert(g.attributes.position.count < 65535);
  if(g.index)assert(g.index.array.every((x) => x < g.attributes.position.count));
  else assert.equal(k,11);
  assert(g.attributes.position.array.every(Number.isFinite));
  g.computeBoundingBox();
  assert(g.boundingBox.max.x > g.boundingBox.min.x);
  g.dispose();
}
assert.equal(readObj("v 0 0 0\nv 1 0 0\nv 1 1 1\nf 1 2 3").index.count, 3);
assert.throws(() => readObj("v 0 0 0\nf 1 2 3"));
const src = read("Studio/Runtime.cs", "utf8")
  .split("public class Layer")[1]
  .split("[Serializable]")[0];
const fields = {};
for (const [, type, decl] of src.matchAll(
  /public\s+(float\[\]|int|float|string|bool)\s+([^;]+);/g,
))
  for (const field of type === "float[]" ? [decl.split("=")[0].trim()] : decl.split(","))
    fields[field.split("=")[0].trim()] = {
      int: "number",
      float: "number",
      bool: "boolean",
      string: "string",
      "float[]": "object",
    }[type];
assert.deepEqual(
  fields,
  Object.fromEntries(Object.entries(layer()).map(([k, v]) => [k, typeof v])),
);
for(const [ease,value] of [[1,.5],[2,.25],[3,.75],[4,.5]])assert.equal(sampleKeys([0,1,0,1,0],.125,ease),value);

const ramp = { ...layer(), life: 2, speedStart: 0, speedMid: 1, speedEnd: 2 };
assert.equal(travel(ramp, 0), 0);
assert.equal(travel(ramp, 1), 0.5);
assert.equal(travel(ramp, 2), 2);
const old = JSON.parse(read("Studio/Projects/Volume01.json", "utf8"));
const migrated = parse(JSON.stringify(old));
assert.equal(migrated.layers[0].speedEnd, 1);
assert.equal(migrated.layers[0].midAt, 0.5);
assert.deepEqual(migrated.layers[0].alphaCurve,[1,1,1,1,1]);
assert.equal(parse(JSON.stringify({ ...old, quality: 3 })).quality, 3);
assert.throws(() => parse(JSON.stringify({ ...old, quality: 4 })));
for (const meshType of [2, 7]) {
  const desc = { ...layer(), meshType, warp: 0.35, seed: 723 };
  const g = geometry(desc),
    h = geometry(desc);
  assert.deepEqual(g.attributes.position.array, h.attributes.position.array);
  assert(g.attributes.position.array.every(Number.isFinite));
  g.dispose();
  h.dispose();
}
execFileSync(process.execPath, ["library.mjs"], { stdio: "inherit" });
console.log(
  "OK: TypeScript; 26 v1 migrations; 5 v2 round trips; validation; geometry + OBJ; TS/C# Layer names and primitive types.",
);
if (process.platform === "win32" && process.env.HS2_GAME)
  execFileSync(
    "powershell.exe",
    ["-NoProfile", "-File", "Studio/Build.ps1", "-Game", process.env.HS2_GAME],
    { stdio: "inherit" },
  );
else console.log("SKIP: C# needs Windows and HS2_GAME");
