import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { images } from "./scene";
import { objects, readObj } from "./geometry";
import { parse, type Project } from "./model";
export const objSource = new Map<string, string>();
const builtins = new Set(images.keys());
export function safe(name: string) {
  if (!/^[^\\/:*?"<>|\x00-\x1f]{1,120}\.(png|jpe?g|obj)$/i.test(name))
    throw Error("Недопустимое имя: " + name);
  return name;
}
function resources(p: Project) {
  return [
    ...new Set(p.layers.flatMap((l) => [l.image, l.meshFile]).filter(Boolean)),
  ].map(safe);
}
export async function pack(p: Project, canvas: HTMLCanvasElement) {
  const deps = resources(p),
    files: Record<string, Uint8Array> = {};
  files["UserProjects/Effect.json"] = strToU8(
    JSON.stringify(parse(JSON.stringify(p)), null, 2),
  );
  files["manifest.json"] = strToU8(
    JSON.stringify(
      {
        name: p.name,
        description: p.description,
        author: p.author,
        format: p.version,
        dependencies: [
          "HS2_Aether.dll",
          "BepInEx 5",
          "HS2API",
          "HS2_ExtensibleSaveFormat",
          "aetherfx (UV, Fresnel)",
          ...deps,
        ],
      },
      null,
      2,
    ),
  );
  files["preview.png"] = new Uint8Array(
    await (await fetch(canvas.toDataURL())).arrayBuffer(),
  );
  let total = 0;
  for (const name of deps) {
    const url = images.get(name);
    const data = objSource.has(name)
      ? strToU8(objSource.get(name)!)
      : url
        ? new Uint8Array(await (await fetch(url)).arrayBuffer())
        : null;
    if (!data || !data.length) throw Error("Нет ресурса: " + name);
    total += data.length;
    if (total > 24 * 1024 * 1024) throw Error("Ресурсы > 24 МБ");
    files["Assets/" + name] = data;
  }
  const a = document.createElement("a");
  a.download = p.name + ".zip";
  a.href = URL.createObjectURL(
    new Blob([new Uint8Array(zipSync(files))], { type: "application/zip" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export async function unpack(file: File) {
  if (file.size > 32 * 1024 * 1024) throw Error("Архив > 32 МБ");
  let size = 0;
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (f) => {
      if (
        !/^Assets\/[^/]+$/.test(f.name) &&
        f.name !== "UserProjects/Effect.json"
      )
        return false;
      size += f.originalSize;
      if (size > 26 * 1024 * 1024 || f.originalSize > 4194304)
        throw Error("Слишком большой пакет");
      return true;
    },
  });
  const raw = files["UserProjects/Effect.json"];
  if (!raw) throw Error("Нет UserProjects/Effect.json");
  const p = parse(strFromU8(raw));
  for (const name of resources(p)) {
    const data = files["Assets/" + name];
    if (!data) throw Error("Нет файла " + name);
    if (builtins.has(name)) continue;
    if (/\.obj$/i.test(name)) {
      const str = strFromU8(data);
      objects.set(name, readObj(str));
      objSource.set(name, str);
    } else {
      const img = new Image(),
        url = URL.createObjectURL(new Blob([new Uint8Array(data)]));
      img.src = url;
      await img.decode();
      if (Math.max(img.width, img.height) > 4096) {
        URL.revokeObjectURL(url);
        throw Error("Изображение > 4096 px");
      }
      images.set(name, url);
    }
  }
  return p;
}
export function estimate(p: Project) {
  const layers = p.layers.filter((l) => l.visible),
    lights = layers.filter((l) => l.kind === 4).length,
    meshes = layers.filter((l) => l.kind >= 10).length,
    budget = [2000, 6000, 12000, 24000][p.quality],
    particles = layers.reduce(
      (n, l) =>
        n +
        ([0, 6, 7, 8, 11].includes(l.kind)
          ? l.max
          : [4, 10].includes(l.kind)
            ? 0
            : 1),
      0,
    );
  return { lights, meshes, budget, particles };
}
