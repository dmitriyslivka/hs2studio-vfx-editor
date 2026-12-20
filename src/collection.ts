import { layer, project, type Layer, type Project } from "./model";
export const collection: Project[] = [];
let category = "",
  base = "",
  tip = "";
const theme = (name: string, c: string, e: string) => {
  category = name;
  base = c;
  tip = e;
};
function fx(
  name: string,
  description: string,
  time: number,
  ...layers: Layer[]
) {
  const p = project(name, layers);
  p.category = category;
  p.description = description;
  p.author = "LIGHTBOUND";
  p.tags = [category, ...new Set(layers.map((l) => l.name))];
  layers.forEach((l, i) => {
    for (const k of Object.keys(l))
      if (Object.is(Reflect.get(l, k), -0)) Reflect.set(l, k, 0);
    l.seed = 101 + collection.length * 53 + i * 157;
    l.duration = +(time - l.delay).toFixed(3);
    if (l.fadeIn + l.fadeOut > 1) throw Error(name);
  });
  collection.push(p);
}
type D = Partial<Layer>;
const many = (n: number, f: (i: number) => Layer) =>
  Array.from({ length: n }, (_, i) => f(i));
const mesh = (name: string, meshType: number, d: D) =>
  layer(10, name, base, {
    meshType,
    end: tip,
    segments: 112,
    opacity: 0.78,
    ...d,
  });
const band = (radius: number, rx: number, orbit: number, d: D = {}) =>
  mesh("Вихрь", 2, {
    radius,
    rx,
    orbit,
    width: radius * 0.57,
    image: "silk.jpg",
    edgeSoft: 0.08,
    warp: 0.15,
    shaderNoise: 0.11,
    ...d,
  });
const seal = (radius: number, rx: number, orbit: number, d: D = {}) =>
  band(radius, rx, orbit, {
    name: "Кольцо рун",
    image: "glyph.png",
    width: 0.21,
    warp: 0,
    shaderNoise: 0,
    ...d,
  });
const ring = (radius: number, rx: number, orbit: number, d: D = {}) =>
  mesh("Орбита", 1, { radius, rx, orbit, width: 0.009, segments: 144, ...d });
const shell = (radius: number, d: D = {}) =>
  mesh("Оболочка", 0, {
    radius,
    opacity: 0.105,
    fresnel: 4,
    pulse: 0.14,
    segments: 48,
    ...d,
  });
const coil = (
  radius: number,
  height: number,
  turns: number,
  orbit: number,
  d: D = {},
) =>
  mesh("Спираль", 5, {
    radius,
    height,
    turns,
    orbit,
    width: 0.013,
    segments: 176,
    ...d,
  });
const thread = (
  height: number,
  ax: number,
  bx: number,
  orbit: number,
  d: D = {},
) => mesh("Световая нить", 7, { height, ax, bx, orbit, width: 0.009, ...d });
const bolt = (height: number, rz: number, d: D = {}) =>
  thread(height, 0.3, -0.3, 0.8, {
    name: "Разряд",
    warp: 0.087,
    width: 0.019,
    pulse: 0.49,
    glow: 1.24,
    rz,
    ...d,
  });
const dust = (rate: number, radius: number, speed: number, d: D = {}) =>
  layer(0, "Частицы", base, {
    end: tip,
    rate,
    radius,
    speed,
    max: Math.min(
      5000,
      Math.ceil(rate * (d.life ?? 2.8) + (d.burst ?? 0) * (d.cycles ?? 1) + 4),
    ),
    life: 2.8,
    size: 0.73,
    opacity: 0.82,
    spread: 0.16,
    ...d,
  });
const mist = (radius: number, vy: number, d: D = {}) => ({
  ...dust(39, radius, 0.11, {
    name: "Дымка",
    vy,
    size: 2.5,
    opacity: 0.14,
    noise: 0.24,
    ...d,
  }),
  kind: 7,
});
const shards = (rate: number, radius: number, speed: number, d: D = {}) => ({
  ...dust(rate, radius, speed, {
    name: "Осколки",
    opacity: 0.41,
    size: 0.064,
    py: 2.7,
    meshType: 4,
    segments: 8,
    spin: 42,
    ...d,
  }),
  kind: 11,
});
const halo = (size: number, d: D = {}) =>
  layer(3, "Свечение", base, {
    end: tip,
    size,
    opacity: 0.47,
    pulse: 0.09,
    ...d,
  });
const light = (size: number, d: D = {}) =>
  layer(4, "Свет", base, { size, end: tip, opacity: 0.84, ...d });
const rise = { animateSize: true, curve: [0.01, 0.65, 1, 1, 1], fadeOut: 0.22 };
const fall = {
  animateSize: true,
  curve: [1, 1, 0.87, 0.4, 0.02],
  fadeIn: 0.1,
  fadeOut: 0.2,
};
const wave = {
  animateSize: true,
  curve: [0.03, 0.47, 0.76, 0.92, 1],
  fadeIn: 0.07,
  fadeOut: 0.55,
};
theme("Порталы", "#ae71ff", "#7840ff");
fx(
  "Астральный портал",
  "Вращающийся переход. Установите в центре проёма.",
  6,
  band(1.54, 83, 0.32, {
    name: "Кромка портала",
    color: "#cda1ff",
    middle: "#f1d9ff",
    end: "#c297ff",
    width: 1.42,
    segments: 192,
    opacity: 0.89,
    glow: 1.06,
    warp: 0.3,
    shaderNoise: 0.36,
  }),
  band(1.52, 76, -0.18, {
    delay: 0.18,
    name: "Вихрь энергии",
    ripple: 0.028,
    image: "vortex.jpg",
    color: "#c782ff",
    width: 1.47,
    opacity: 0.92,
    glow: 1.23,
    warp: 0.46,
    shaderNoise: 0.64,
  }),
  ring(1.52, 83, 0.36, {
    name: "Световой контур",
    width: 0.012,
    color: "#fff2ff",
    end: "#f6acff",
    opacity: 0.98,
  }),
  dust(620, 1.44, 0.27, {
    name: "Звёздная пыль",
    shape: 4,
    orbit: -0.63,
    rx: -7,
    size: 0.73,
    color: "#ad67ff",
    end: "#9e6bff",
    life: 3.6,
    noise: 0.28,
  }),
  dust(173, 1.45, 0.72, {
    name: "Искры",
    shape: 4,
    orbit: 0.28,
    rx: -7,
    life: 1.7,
    delay: 0.54,
    size: 1.14,
    color: "#ffcbff",
    end: "#ed83ff",
    spread: 0.86,
  }),
  dust(255, 2.83, 0.09, {
    name: "Астральная взвесь",
    size: 0.48,
    life: 4,
    color: "#739cff",
    end: "#db8aff",
    sx: 1.4,
    opacity: 0.8,
  }),
  halo(3.8, { name: "Внутреннее сияние", color: "#8c38ff", opacity: 0.38 }),
);
theme("Рей", "#a4cfff", "#f9ffff");
fx(
  "Silver Equilibrium Aura",
  "Тонкая серебряная защита. Привяжите к груди Рей.",
  9,
  shell(0.72, { ripple: 0.036, sy: 1.95 }),
  halo(1.55, { sy: 1.8 }),
  ...many(2, (i) =>
    coil(0.78, 2.65, 1.2, (i ? 1 : -1) * 0.34, { width: 0.006, ry: i * 180 }),
  ),
  dust(72, 0.86, 0.03, { sy: 1.65, vy: 0.16 }),
  ring(0.96, 21, 0.19, { rz: 18 }),
  light(0.75, { pulse: 0.14 }),
);
fx(
  "Astral Veil",
  "Струящаяся полупрозрачная вуаль за спиной.",
  11,
  ...many(5, (i) =>
    thread(3, 1.9, -1.5, 0.12, {
      meshType: 6,
      width: 0.19,
      ry: i * 16,
      x: (i - 2) * 0.22,
      opacity: 0.16,
      az: 0.5,
      bz: 0.8,
    }),
  ),
  mist(0.91, 0.18),
  dust(37, 0.88, 0.12, { vy: 0.19 }),
);
fx(
  "Frostlight Halo",
  "Корона холода над головой.",
  8,
  seal(0.75, 16, 0.21),
  ring(0.98, 16, -0.27),
  ...many(12, (i) =>
    mesh("Луч короны", 4, {
      radius: 0.028,
      height: i % 2 ? 0.3 : 0.55,
      x: 0.86 * Math.cos((i * Math.PI) / 6),
      z: 0.86 * Math.sin((i * Math.PI) / 6),
      segments: 8,
      pulse: 0.26,
    }),
  ),
  dust(26, 0.75, 0.15),
);
fx(
  "Ancient Seal",
  "Печать Хранителя за спиной.",
  12,
  seal(1.66, 78, 0.18),
  seal(1.13, 78, -0.26, { width: 0.13 }),
  ...many(3, (i) =>
    ring(0.98, 78, 0.21, {
      segments: 8,
      ry: 0,
      rz: 0,
      sz: 0.43,
      rotation: 0,
      orbit: 0.22 + i * 0.22,
    }),
  ),
  shell(0.24),
  dust(58, 1.57, -0.08, { shape: 4 }),
);
fx(
  "Silver Spatial Rift",
  "Узкая серебряная прорезь в выбранной точке.",
  7,
  band(1.43, 88, 0.22, { sx: 0.33, warp: 0.38 }),
  bolt(3, 0, { pulse: 0.14, width: 0.007 }),
  dust(96, 0.72, -0.16, { sx: 0.47, sy: 2.55 }),
  halo(2, { opacity: 0.2 }),
);
fx(
  "Spirit Projection",
  "Проявление духовной формы перед Рей.",
  6,
  shell(0.29, { y: 1.14, ...rise }),
  shell(0.53, { sy: 1.46, y: 0.18, ...rise }),
  mesh("Мантия", 4, {
    radius: 0.79,
    height: 2.37,
    y: -0.43,
    opacity: 0.13,
    ...rise,
  }),
  ...many(2, (i) =>
    thread(1.47, i ? 1 : -1, 0, 0.09, {
      x: i ? 0.51 : -0.51,
      az: 0.2,
      bz: 0.2,
      width: 0.053,
      opacity: 0.3,
    }),
  ),
  ...many(4, (i) =>
    coil(0.57 + i * 0.083, 2.78, 1.27, 0.24, {
      ry: 90 * i,
      width: 0.004,
      opacity: 0.4,
      fadeIn: 0.38,
    }),
  ),
  halo(1.4, { y: 0.31, opacity: 0.37 }),
  dust(130, 0.64, 0.01, { sy: 2.3, vy: 0.33 }),
  band(0.91, 0, 0.44, { y: -1.52 }),
);
fx(
  "Ethereal Threads",
  "Серебряные нити между ладонями. Поверните вдоль оси X.",
  8,
  ...many(7, (i) =>
    thread(3.2, 1.2, -0.84, 0.35, {
      rz: 90,
      ry: 0,
      orbit: 0.18 + i * 0.08,
      width: 0.004 + i * 0.001,
      az: i * 0.32 - 1,
      bz: 1 - i * 0.32,
    }),
  ),
  dust(45, 1.54, 0.03, { shape: 5 }),
  halo(0.55, { x: 1.6 }),
  halo(0.55, { x: -1.6 }),
);
fx(
  "Silent Resonance",
  "Спокойные пульсации у основания персонажа.",
  10,
  ...many(4, (i) =>
    band(0.65 + i * 0.32, 0, 0.09 + i * 0.04, {
      y: -0.32 + i * 0.2,
      width: 0.32,
      pulse: 0.44,
      opacity: 0.41,
      warp: 0.05,
      delay: i * 0.44,
    }),
  ),
  dust(32, 1.3, 0.04, { vy: 0.11 }),
  light(0.55),
);
fx(
  "Equilibrium Pulse",
  "Расходящийся импульс от ладони.",
  3.6,
  shell(1.62, { ...wave }),
  ...many(3, (i) =>
    ring(2.32, 60 * i, 0.13, { ...wave, delay: i * 0.17, width: 0.018 }),
  ),
  halo(2, { ...fall }),
  dust(0, 0.11, 1.13, {
    burst: 280,
    speedStart: 1.8,
    speedMid: 0.78,
    speedEnd: 0.19,
    life: 2.1,
    spread: 0.7,
    stretch: true,
  }),
);
fx(
  "Dimensional Fracture",
  "Паутина разрывов в точке удара.",
  4,
  ...many(8, (i) => {
    const a = i * 0.785;
    return bolt(1.45 + (i % 3) * 0.24, i * 45, {
      x: -0.81 * Math.sin(a) || 0,
      y: 0.81 * Math.cos(a),
      az: 0.2,
      bz: -0.2,
      width: 0.006,
      pulse: 0.17,
      delay: i * 0.05,
      warp: 0.049,
      fadeOut: 0.3,
    });
  }),
  shards(19, 0.44, 0.67, { py: 1.7 }),
  halo(1.22),
);
theme("Энергия", "#3feaff", "#aa64ff");
fx(
  "Магнитная сфера",
  "Сбор заряда над ладонью.",
  5,
  shell(0.71, { image: "plasma.jpg", opacity: 0.95, spin: 12 }),
  ...many(3, (i) =>
    ring(1.37 + i * 0.25, 18 + i * 39, 0.62, { rz: i * 29, spin: 12 }),
  ),
  dust(330, 2.42, -0.52),
  light(0.8),
);
fx(
  "Спираль сбора",
  "Две встречные спирали подают свет к центру.",
  6,
  ...many(2, (i) => coil(0.79, 3, 3, i ? 1 : -1, { rz: 90, ry: i * 90 })),
  dust(160, 1.66, -0.34, { pull: 1.6, orbit: 1 }),
  halo(1.36),
);
fx(
  "Сердце эфира",
  "Пульсация внутри замкнутой капсулы.",
  4,
  shell(0.48, { opacity: 0.42, pulse: 0.55 }),
  shell(1.25, { sy: 1.21 }),
  ring(0.91, 62, 1, { spin: 41 }),
  mist(0.51, 0.05),
  light(1.2, { pulse: 0.83 }),
);
fx(
  "Волны силы",
  "Каскад расходящихся кругов на полу.",
  3,
  ...many(4, (i) =>
    band(2, 0, 0.5, { ...wave, delay: i * 0.36, width: 0.39, warp: 0.07 }),
  ),
  dust(130, 0.21, 0.94, { shape: 4, rx: 90 }),
);
fx(
  "Косы потока",
  "Переплетение энергии вдоль позвоночника.",
  7,
  ...many(3, (i) =>
    coil(0.55, 3.7, 1.6, 0.74, { ry: i * 120, width: 0.027, rz: 14 }),
  ),
  dust(55, 0.63, 0.14, { sy: 2.6, vy: 0.4 }),
  mist(0.39, 0.63),
);
fx(
  "Блуждающие огни",
  "Подвесьте рой светящихся спутников.",
  10,
  ...many(6, (i) =>
    shell(0.14 + i * 0.035, {
      x: 1.44 * Math.cos(i),
      y: Math.sin(i * 4),
      z: Math.sin(i),
      pulse: 0.48,
      opacity: 0.31,
      delay: 0.19 * i,
    }),
  ),
  dust(78, 1.64, 0.07, { orbit: 0.4 }),
  ring(1.7, 26, 0.6, { width: 0.004 }),
);
fx(
  "Мост силы",
  "Расположите концы луча на руках.",
  4,
  thread(4, 0, 0, 0, { rz: 90, az: 0, bz: 0, width: 0.03 }),
  coil(0.25, 4, 5, 1.6, { rz: 90 }),
  halo(0.93, { x: -2 }),
  dust(96, 0.13, 0.04, { vx: 1.55, x: -2, life: 2.56, stretch: true }),
  shell(0.31, { x: 2, opacity: 0.34 }),
);
fx(
  "Распад кокона",
  "Исчезновение барьера и выброс обломков.",
  3,
  shell(1.47, { ...fall }),
  shards(37, 1.38, 0.73, { delay: 0.45, meshType: 6, width: 0.3, size: 0.22 }),
  dust(196, 1.45, 0.54, { noise: 0.7 }),
  band(1.55, 60, -0.8, { ...fall }),
);
theme("Молнии", "#50aaff", "#e7eaff");
fx(
  "Ветви грозы",
  "Ветвистый удар сверху в отмеченную точку.",
  2.1,
  bolt(4, 0),
  ...many(5, (i) =>
    bolt(1.6, i % 2 ? 36 : -38, {
      x: i % 2 ? 0.5 : -0.51,
      y: i * 0.38 - 1.12,
      az: 0.12,
      bz: -0.12,
      width: 0.007,
      delay: 0.11 * i,
    }),
  ),
  halo(1.6, { y: -1.92 }),
  dust(128, 0.11, 0.71, { y: -1.92, shape: 1 }),
);
fx(
  "Контакт",
  "Короткая искра между электродами.",
  0.83,
  bolt(1.83, 90, { ...fall }),
  halo(0.84, { x: 0.94 }),
  halo(0.84, { x: -0.94 }),
  dust(0, 0.24, 1.3, { burst: 69, life: 0.65, stretch: true }),
);
fx(
  "Грозовая корона",
  "Игольчатые всполохи над головой.",
  3,
  ring(1, 0, 0.5),
  ...many(9, (i) =>
    bolt(0.83, 0, {
      x: Math.sin(i * 0.698),
      z: Math.cos(i * 0.698),
      y: 0.41,
      az: 0.12,
      bz: 0,
      delay: 0.06 * i,
      width: 0.008,
    }),
  ),
  mist(0.8, 0.22),
);
fx(
  "Провода сна",
  "Тонкие мерцающие токи вдоль стены.",
  5,
  ...many(4, (i) =>
    bolt(3.5, 90, {
      y: i * 0.34 - 0.5,
      warp: 0.032,
      width: 0.006,
      orbit: i * 0.27,
    }),
  ),
  dust(91, 1.67, 0.08, { shape: 5, vx: 0.38 }),
);
fx(
  "Поле Теслы",
  "Электрическая клетка вокруг объекта.",
  4,
  shell(1.34),
  ...many(5, (i) =>
    bolt(2.47, 0, { ax: 1.7, bx: 1.7, ry: i * 72, az: 0, bz: 0, orbit: 1.2 }),
  ),
  light(0.59),
);
fx(
  "Рельс",
  "Быстрый плазменный взрыв вдоль улицы.",
  2.5,
  bolt(4.6, 90, { az: 0, bz: 0, width: 0.038 }),
  dust(220, 0.32, 0.15, { vx: 3, x: -2, life: 1.55, trails: true }),
  coil(0.38, 4.6, 6, 2.26, { rz: 90 }),
);
fx(
  "Узлы цепи",
  "Переброс тока между тремя точками.",
  3,
  ...many(3, (i) => halo(0.83, { x: i * 1.35 - 1.35, pulse: 0.73 })),
  bolt(1.36, 90, { x: -0.68 }),
  bolt(1.36, 90, { x: 0.68, delay: 0.37 }),
  dust(41, 1.32, 0.16, { shape: 5, vy: 0.32 }),
);
fx(
  "Остаточный заряд",
  "Стекание тока в землю.",
  2.6,
  bolt(2.4, 12, { ...fall }),
  band(1.76, 0, 1, { y: -1.2, ...fall }),
  dust(128, 0.8, -0.15, { vy: -0.66, life: 1.2, noise: 0.8 }),
);
theme("Лёд", "#68dfff", "#dbf7ff");
const ice = (height: number, rz: number, d: D = {}) =>
  mesh("Кристалл", 4, {
    height,
    rz,
    segments: 8,
    opacity: 0.24,
    radius: 0.28,
    fresnel: 3.2,
    ...d,
  });
fx(
  "Ледяной сад",
  "Рост веера кристаллов из земли.",
  5,
  ...many(7, (i) =>
    ice(3 - Math.abs(i - 3) * 0.44, (i - 3) * 15, {
      x: (3 - i) * 0.41,
      z: Math.cos(i) * 0.49,
      y: -Math.abs(i - 3) * 0.24,
      ...rise,
      delay: i * 0.21,
    }),
  ),
  dust(93, 1.35, 0.04, { vy: 0.23 }),
  band(1.33, 0, 0.17, { y: -1.19 }),
);
fx(
  "Холодное дыхание",
  "Конденсат перед лицом на морозе.",
  4,
  mist(0.17, 0.16, { vx: 0.68, noise: 0.51 }),
  mist(0.31, -0.14, { vx: 0.42, size: 3.5, opacity: 0.09 }),
  dust(13, 0.24, 0.08, { vx: 0.51, vy: -0.11 }),
);
fx(
  "Орбита льда",
  "Осколки, вращающиеся вокруг цели.",
  6,
  shards(46, 1.26, 0.04, { orbit: 1.46, shape: 4, rx: 22, py: 3.6 }),
  ring(1.28, 68, 0.87),
  dust(99, 1.3, 0.05, { shape: 4, orbit: 0.8 }),
);
fx(
  "Узор инея",
  "Шесть ветвей инея на стекле.",
  5,
  ...many(6, (i) =>
    bolt(1.56, i * 60, {
      x: -0.76 * Math.sin(i * 1.047) || 0,
      y: 0.76 * Math.cos(i * 1.047),
      orbit: 0,
      az: 0,
      bz: 0,
      warp: 0.038,
      ...rise,
    }),
  ),
  shards(41, 0.48, 0.24, { meshType: 3, pz: 0.19 }),
  halo(1.4),
);
fx(
  "Полярные кольца",
  "Слоистые ледяные диски у ног.",
  7,
  ...many(3, (i) =>
    ring(1.64 - i * 0.34, 0, 0.31, {
      y: i * 0.43 - 0.48,
      width: 0.048,
      segments: 12,
      opacity: 0.42,
    }),
  ),
  mist(1.21, 0.08),
  shards(14, 1.1, -0.1),
);
fx(
  "Буран",
  "Порыв снежной крупы справа.",
  5,
  shards(88, 1.53, 0.08, { vx: -1.6, x: 1.84, rotation: 90, size: 0.047 }),
  dust(274, 1.77, 0.12, { vx: -1.66, x: 1.92, stretch: true }),
  mist(0.94, 0.12, { vx: -1.17, x: 1.72 }),
);
fx(
  "Алмазная вспышка",
  "Вспышка с расходящимися ледяными иглами.",
  1.8,
  shards(0, 0.32, 1.54, { burst: 98, life: 1.7, py: 4.5 }),
  halo(3.2, { ...fall }),
  ring(2.1, 75, 1, { ...wave }),
);
fx(
  "Хрупкая башня",
  "Разрушение замороженной колонны.",
  3.4,
  ice(3.3, 0, { radius: 0.76, ...fall }),
  shards(70, 0.88, 0.24, { sy: 1.8, gravity: 0.14, delay: 0.42 }),
  mist(0.95, -0.42),
  dust(61, 0.42, 0.5, { gravity: 0.16 }),
);
theme("Огонь", "#ff8029", "#ef2639");
const flame = (radius: number, vy: number, d: D = {}) =>
  mist(radius, vy, {
    name: "Пламя",
    color: "#fff380",
    middle: "#ff700d",
    end: "#ee172a",
    size: 2.64,
    rate: 118,
    life: 1.62,
    opacity: 0.22,
    noise: 0.51,
    y: -1.1,
    curve: [0.4, 1, 0.71, 0.34, 0],
    max: 230,
    ...d,
  });
fx(
  "Живой огонь",
  "Языки пламени у основания костра.",
  4,
  flame(0.48, 1.21),
  flame(0.24, 1.74, { size: 1.87, noise: 0.77 }),
  dust(88, 0.49, 0.27, { vy: 1.41, y: -1.21, gravity: 0.028 }),
  light(1.4, { pulse: 0.31 }),
);
fx(
  "Факельный дым",
  "Установите на верхушке факела.",
  5,
  flame(0.14, 0.77, { y: -0.72, size: 1.84 }),
  mist(0.33, 0.52, {
    color: "#958199",
    end: "#423846",
    y: 0.32,
    blend: 1,
    opacity: 0.2,
  }),
  dust(39, 0.24, 0.11, { y: -0.41, vy: 0.87, noise: 0.82 }),
  light(0.84),
);
fx(
  "Огненный вихрь",
  "Столб пламени с вращающимися искрами.",
  4,
  coil(0.68, 3.25, 2.6, 2.4, { width: 0.028 }),
  flame(0.49, 1.52, { sy: 1.18 }),
  band(1.06, 0, 1.72, { y: -1.28 }),
  dust(272, 0.53, 0.42, { vy: 1.36, y: -1.42, noise: 0.82, stretch: true }),
);
fx(
  "Угли",
  "Остывающие угольки на ветру.",
  8,
  shards(25, 1.86, 0.04, {
    vy: 0.32,
    meshType: 3,
    py: 0.73,
    size: 0.034,
    color: "#ffe090",
  }),
  dust(134, 2, 0.04, { vy: 0.24, noise: 0.62 }),
  mist(1.11, 0.13, { y: -1.42, opacity: 0.07 }),
);
fx(
  "Огненная стена",
  "Линия возгорания на поверхности.",
  6,
  ...many(5, (i) =>
    flame(0.27, 0.81 + (i % 2) * 0.53, {
      x: i * 0.74 - 1.48,
      delay: i * 0.26,
      noise: 0.34,
    }),
  ),
  dust(150, 1.9, 0.19, { shape: 5, vy: 1.26, y: -1.11 }),
);
fx(
  "Мираж жара",
  "Марево над раскалённым предметом.",
  6,
  band(1.31, 16, 0.26, { warp: 0.42, opacity: 0.39 }),
  shell(0.96, { sy: 1.24 }),
  mist(0.86, 0.35, { opacity: 0.09 }),
  light(0.86, { pulse: 0.31 }),
);
fx(
  "Последний фитиль",
  "Короткий факел уступает место дыму.",
  3,
  flame(0.22, 0.84, { fadeOut: 0.85, y: -0.46, life: 1.2 }),
  mist(0.18, 0.52, {
    delay: 1.24,
    color: "#b7a596",
    end: "#645575",
    opacity: 0.14,
  }),
  halo(0.81, { ...fall }),
);
fx(
  "Воспламенение",
  "Взрыв при попадании с горячим фронтом.",
  1.6,
  flame(0.42, 0.16, { speed: 1.32, y: 0, life: 1.35, burst: 131, rate: 0 }),
  dust(0, 0.1, 2.1, {
    burst: 292,
    speedStart: 1.4,
    speedMid: 0.76,
    speedEnd: 0.14,
    life: 1.41,
    stretch: true,
  }),
  band(1.95, 52, 1.3, { ...wave }),
  light(1.71, { pulse: 0.48 }),
);
theme("Вода", "#1b9bff", "#88fffa");
const drops = (rate: number, r: number, v: number, d: D = {}) =>
  shards(rate, r, v, {
    name: "Капли",
    meshType: 0,
    size: 0.037,
    opacity: 0.36,
    py: 1.53,
    spin: 0,
    ...d,
  });
fx(
  "Водная спираль",
  "Восходящая струя с каплями.",
  5,
  coil(0.76, 3, 2.33, 0.93, { width: 0.079, opacity: 0.31 }),
  coil(0.86, 3, 2.32, 0.93),
  drops(114, 0.81, 0.08, { vy: 0.74, y: -1.52 }),
  mist(0.61, 0.25),
);
fx(
  "Фонтан",
  "Дуги брызг над источником.",
  4,
  drops(92, 0.29, 2.6, { shape: 2, angle: 19, gravity: 0.34, y: -1 }),
  dust(165, 0.28, 3.15, { shape: 2, gravity: 0.32, y: -1 }),
  ring(1.67, 0, 0.84, { y: -1.1, ...wave }),
);
fx(
  "Завеса дождя",
  "Мокрая граница в дверном проёме.",
  6,
  drops(167, 1.74, 0.08, { shape: 5, y: 1.82, vy: -1.53, py: 2.57 }),
  dust(260, 1.74, 0.03, { shape: 5, y: 1.84, vy: -1.91, stretch: true }),
  mist(1.56, 0.13, { sy: 0.21, y: -1.52 }),
);
fx(
  "Круги на воде",
  "Капля падает в центр расходящихся волн.",
  3,
  drops(1, 0.03, 0, { gravity: 0.22, y: 1, life: 1.01, size: 0.29 }),
  ...many(3, (i) =>
    ring(2, 0, 0, {
      ...wave,
      delay: 0.92 + i * 0.38,
      opacity: 0.59,
      width: 0.017,
    }),
  ),
  halo(0.71, { delay: 0.96 }),
);
fx(
  "Ртутный шар",
  "Плавающая жидкость над ладонью.",
  7,
  shell(1.18, { ripple: 0.085, fresnel: 5 }),
  band(1.13, 38, 0.63, { warp: 0.52 }),
  drops(53, 1.32, 0.02, { orbit: 0.53, py: 1 }),
  ring(1.21, 62, 0.31, { spin: 16 }),
);
fx(
  "Всплеск",
  "Взрыв капель из лужи.",
  2,
  drops(0, 0.51, 2.04, { burst: 186, gravity: 0.29, shape: 1 }),
  band(1.73, 5, -0.61, { ...wave }),
  mist(0.73, 0.27, { life: 0.95 }),
);
fx(
  "Река в небе",
  "Широкие волнообразные ленты над сценой.",
  9,
  ...many(4, (i) =>
    thread(4, 2, -2, 0.32, {
      meshType: 6,
      rz: 90,
      width: 0.24,
      opacity: 0.21,
      y: i * 0.12,
      az: i * 0.4,
      bz: -1.4,
    }),
  ),
  drops(48, 1.69, 0.04, { shape: 5, vy: -0.31 }),
);
fx(
  "Омут",
  "Воронка с погружением в глубину.",
  4,
  ...many(4, (i) =>
    band(1.73 - i * 0.34, 8, -1 - i * 0.12, {
      y: 0.69 - i * 0.42,
      warp: 0.11,
      opacity: 0.57,
    }),
  ),
  dust(123, 1.63, -0.34, { vy: -0.31, y: 0.53 }),
);
theme("Порталы", "#9663ff", "#ea83ff");
fx(
  "Врата глубин",
  "Горизонтальный проход на полу.",
  6,
  band(1.62, 0, 0.85),
  seal(1.94, 0, -0.23),
  mist(1.18, 0.42),
  dust(188, 1.62, 0.04, { shape: 4, rx: 90, vz: -0.56 }),
);
fx(
  "Око разлома",
  "Вертикальный овальный переход между мирами.",
  8,
  band(1.76, 86, -0.42, { sx: 0.54, warp: 0.66 }),
  ring(1.73, 86, 0.4, { sx: 0.55 }),
  shell(0.71, { sy: 2.12 }),
  dust(162, 1.62, -0.24, { sx: 0.54, shape: 4 }),
);
fx(
  "Открытие врат",
  "Последовательное развёртывание проёма.",
  4,
  band(1.5, 78, 0.67, { ...rise }),
  seal(1.96, 78, -0.44, { ...rise, delay: 0.55 }),
  dust(328, 1.72, 0.32, { shape: 4, delay: 0.92, noise: 0.68 }),
  light(1.42, { delay: 0.48 }),
);
fx(
  "Нестабильный туннель",
  "Дрожащая граница с электрическими пробоями.",
  3,
  band(1.42, 71, 1.61, { warp: 0.85, ripple: 0.1, pulse: 0.54 }),
  bolt(2.75, 36),
  bolt(2.91, -61),
  shards(32, 1.61, 0.41, { meshType: 6, width: 0.22 }),
);
fx(
  "Коридор миров",
  "Кольца в глубину прохода.",
  9,
  ...many(6, (i) =>
    ring(1.17 + i * 0.093, 90, 0.18, {
      z: 1.52 - i * 0.82,
      ry: i * 4,
      width: 0.012 + i * 0.003,
    }),
  ),
  dust(205, 1.55, 0.02, { shape: 4, vz: 1.6, z: -2 }),
  band(1.17, 90, -0.27, { z: -2.65 }),
);
fx(
  "Складки пространства",
  "Смещённые плоскости при переходе.",
  7,
  ...many(4, (i) =>
    seal(1.37, 45 + i * 24, 0.37 - i * 0.18, {
      x: i * 0.31 - 0.46,
      warp: 0.29,
      width: 0.43,
    }),
  ),
  mist(0.85, 0.07),
  halo(2.42),
);
fx(
  "Коллапс",
  "Закрытие прохода с втягиванием материи.",
  3.1,
  band(1.88, 84, -1.21, { ...fall }),
  ring(1.71, 84, 1, { ...fall, spin: 37 }),
  dust(362, 2.16, -0.82, {
    speedStart: 0.13,
    speedMid: 1.26,
    speedEnd: 1.71,
    orbit: 1.4,
    pull: 0.44,
  }),
  halo(1.62, { delay: 2.24, ...fall }),
);
theme("Руны", "#ffb441", "#fff4a3");
fx(
  "Круг призыва",
  "Ярусы древних письмен под заклинателем.",
  9,
  seal(1.83, 12, 0.21),
  seal(1.27, 12, -0.31, { y: 0.24 }),
  seal(0.72, 12, 0.42, { y: 0.47, width: 0.14 }),
  dust(152, 1.72, 0.03, { vy: 0.46 }),
  light(0.92),
);
fx(
  "Солнечная печать",
  "Вращающийся знак за головой.",
  8,
  seal(1.57, 76, 0.54, { width: 0.34 }),
  ring(1.21, 76, -0.24, { segments: 8 }),
  ...many(4, (i) =>
    ring(0.83, 76, 0.16 + i * 0.16, { sz: 0.29, width: 0.008 }),
  ),
  halo(1.42),
);
fx(
  "Парящие письмена",
  "Малые знаки вокруг алтаря.",
  10,
  ...many(5, (i) =>
    seal(0.43, 66, 0.25 + i * 0.08, {
      width: 0.16,
      x: 1.43 * Math.sin(i * 1.257),
      z: Math.cos(i * 1.257),
      y: Math.sin(i * 3.83),
    }),
  ),
  dust(42, 1.73, 0.12, { vy: 0.06 }),
);
fx(
  "Лунный договор",
  "Холодная печать на стене.",
  12,
  seal(1.43, 90, -0.13, { color: "#c8eaff", end: "#eeeaff" }),
  ring(1.72, 90, 0.17, { color: "#b6cdff", end: "#ffffff" }),
  shell(0.63, { color: "#cceaff", end: "#dceeff" }),
  dust(46, 0.81, 0.19, { color: "#ffffff", vy: 0.16 }),
);
fx(
  "Знак пробуждения",
  "Раскрытие знака над книгой.",
  4,
  seal(1.43, 60, 0.64, { ...rise }),
  ...many(3, (i) =>
    ring(1.17, 60, 0.21 + i * 0.44, {
      ...rise,
      delay: i * 0.27,
      segments: 8,
      sz: 0.6,
    }),
  ),
  bolt(1.63, 0, { warp: 0, width: 0.01, delay: 0.91 }),
);
fx(
  "Свиток",
  "Несколько рядов золотых символов на колонне.",
  8,
  ...many(5, (i) =>
    seal(1.16, 0, 0.31 - i * 0.13, {
      y: i * 0.47 - 0.94,
      warp: 0.36,
      width: 0.12,
    }),
  ),
  dust(63, 1.14, 0.01, { vy: 0.34 }),
);
fx(
  "Решётка храма",
  "Геометрическая клетка для пленения цели.",
  6,
  ...many(6, (i) => ring(1.58, 90, i * 0.12, { ry: i * 30, segments: 8 })),
  seal(1.61, 0, 0.42),
  halo(0.91),
);
fx(
  "Забытая клятва",
  "Рассыпание письмен пеплом.",
  3,
  seal(1.41, 71, 0.57, { ...fall, width: 0.42 }),
  shards(76, 1.48, 0.28, {
    meshType: 3,
    shape: 4,
    vy: -0.42,
    py: 0.54,
    size: 0.043,
  }),
  mist(1.06, -0.23),
);
theme("Духи", "#bcb8ff", "#e1fdff");
fx(
  "Серебряное пламя",
  "Мягкий подсвеченный контур фигуры.",
  8,
  shell(0.81, { sy: 1.74, opacity: 0.07 }),
  mist(0.63, 0.32, { sy: 1.81 }),
  dust(106, 0.87, 0.06, { sy: 1.63, vy: 0.27 }),
  ring(0.92, 0, 0.36, { y: -1.27 }),
);
fx(
  "Полярное сияние",
  "Световой занавес за героем.",
  12,
  ...many(7, (i) =>
    thread(3, 0.67, -0.77, 0.14, {
      x: i * 0.51 - 1.53,
      meshType: 6,
      width: 0.33,
      opacity: 0.16,
      az: i * 0.25,
      bz: -0.61,
      color: "#62ffd8",
    }),
  ),
  mist(1.3, 0.27),
);
fx(
  "Призрак",
  "Появление призрака из тумана.",
  6,
  shell(0.42, { y: 0.95, ...rise }),
  shell(0.62, { sy: 1.54, y: -0.32, ...rise }),
  mist(0.63, 0.44, { y: -1.23 }),
  coil(0.74, 2.46, 1.73, 0.36, { ...rise, width: 0.004 }),
);
fx(
  "Хвост кометы",
  "Призрачный след движущегося объекта.",
  4,
  halo(0.97, { x: 1.24 }),
  mist(0.27, 0.11, { x: 1.24, vx: -0.96 }),
  dust(112, 0.24, 0.09, { x: 1.24, vx: -1.22, trails: true, noise: 0.41 }),
  thread(3, 0.36, -0.51, 0.54, { rz: 90 }),
);
fx(
  "Туманный дух",
  "Низкая полупрозрачная дымка вокруг ног.",
  9,
  mist(1.4, 0.17, { sy: 0.51 }),
  band(1.25, 9, 0.18, { warp: 0.45, opacity: 0.24 }),
  mist(0.52, 0.37, { color: "#86baff" }),
);
fx(
  "Серебряный рой",
  "Редкие частицы медленно взлетают над сценой.",
  11,
  dust(97, 2.11, 0.01, { vy: 0.19, life: 5 }),
  shards(12, 1.84, 0.05, { size: 0.033, py: 1.27, vy: 0.23 }),
  halo(2.74, { opacity: 0.21 }),
);
fx(
  "Внутренний свет",
  "Мягкое сердцебиение в груди.",
  4,
  halo(2.42, { pulse: 0.43 }),
  shell(0.51, { pulse: 0.72, opacity: 0.18 }),
  ...many(2, (i) => ring(0.82, 45 + i * 90, 0.21, { spin: 18, width: 0.005 })),
  light(0.61, { pulse: 0.67 }),
);
fx(
  "Смена формы",
  "Смена плотной оболочки на облако света.",
  5,
  shell(0.85, { sy: 1.77, ...fall }),
  dust(255, 0.74, 0.16, { sy: 1.86, delay: 1.13, vy: 0.19 }),
  coil(0.95, 3, 2.5, -0.64, { ...rise, delay: 0.69 }),
  mist(0.68, 0.37, { delay: 1.86 }),
);
theme("Природа", "#b2d4ff", "#f8f9ff");
fx(
  "Низкий туман",
  "Слои тумана в переулке.",
  12,
  mist(1.87, 0.01, { sy: 0.27, vx: 0.21, life: 5, opacity: 0.067, size: 4 }),
  mist(1.51, 0.09, { sy: 0.38, vx: -0.19, z: 1.27 }),
  mist(1.76, 0.08, { sy: 0.25, z: -1.31 }),
);
fx(
  "Облака",
  "Разновысотные облака над горизонтом.",
  14,
  ...many(4, (i) =>
    mist(0.84, 0.06, {
      size: 4.1,
      opacity: 0.08,
      x: i * 0.84 - 1.34,
      y: Math.sin(i * 2.54) * 0.61,
      z: Math.cos(i),
      vx: 0.14,
    }),
  ),
);
fx(
  "Пыль в луче",
  "Полоса света сквозь окно.",
  9,
  mesh("Луч", 4, {
    height: 4.6,
    radius: 0.77,
    rz: -26,
    opacity: 0.065,
    color: "#ffdf88",
  }),
  dust(173, 0.57, 0.02, { sy: 3.66, rz: -26, vy: -0.1, color: "#fff49e" }),
  mist(0.33, -0.16, { rz: -26, sy: 3.2, opacity: 0.06 }),
);
fx(
  "Светлячки",
  "Тёплые огоньки над травой.",
  10,
  dust(19, 2.1, 0.04, {
    color: "#ebff34",
    end: "#ffc428",
    size: 2.2,
    noise: 0.71,
    life: 4,
  }),
  dust(27, 1.71, 0.01, { color: "#8aff80", vy: 0.13, pulse: 0.62 }),
  mist(1.74, 0.04, { sy: 0.28, opacity: 0.05, y: -1.13 }),
);
fx(
  "Листопад",
  "Ветер с осенними листьями.",
  7,
  shards(31, 2, 0.03, {
    meshType: 6,
    width: 0.49,
    ay: 0,
    by: 0,
    py: 1.18,
    color: "#ffb53f",
    end: "#c33716",
    vy: -0.72,
    y: 1.24,
    vx: 0.31,
    noise: 0.85,
    spin: 114,
  }),
  dust(59, 1.87, 0.04, { vy: -0.32, color: "#ffa729" }),
);
fx(
  "Тихий снег",
  "Снег за окном в несколько планов.",
  9,
  dust(253, 2.33, 0.07, { shape: 3, vy: -0.72, y: 1.15, life: 4, noise: 0.33 }),
  dust(33, 1.91, 0.08, { size: 1.47, z: 1.16, vy: -0.93, y: 1.72 }),
  mist(1.8, -0.11, { opacity: 0.05 }),
);
fx(
  "Сквозняк",
  "Порыв воздуха в коридоре.",
  5,
  ...many(3, (i) =>
    thread(4.3, 1, -1, 0.64, {
      rz: 90,
      y: i * 0.37 - 0.43,
      width: 0.005,
      opacity: 0.44,
    }),
  ),
  dust(84, 1.2, 0.18, { x: -2, vx: 1.55, trails: true, noise: 0.34 }),
);
fx(
  "Городская взвесь",
  "Пыль вдоль дороги.",
  8,
  mist(1.71, 0.04, { vx: 0.38, sy: 0.52, color: "#d9b180", opacity: 0.08 }),
  dust(115, 1.86, 0.01, { vx: 0.34, noise: 0.34, color: "#cba381" }),
  dust(31, 1.2, 0.02, { vx: 0.64, z: 1.57, size: 1.2 }),
);
theme("Свет", "#ffdb99", "#fff6f2");
fx(
  "Световое облако",
  "Рассеянная подсветка фона.",
  9,
  halo(3.54),
  mist(1.27, 0.05, { size: 4, noise: 0.13 }),
  light(1.63),
  dust(52, 1.38, 0.07),
);
fx(
  "Лучи рассвета",
  "Несколько наклонных лучей сверху.",
  8,
  ...many(4, (i) =>
    mesh("Столб света", 3, {
      height: 5,
      radius: 0.08 + i * 0.072,
      x: i * 0.67 - 1.31,
      rz: 32,
      opacity: 0.067,
      pulse: 0.18,
    }),
  ),
  dust(75, 1.83, 0.07, { vy: -0.19 }),
);
fx(
  "Софит",
  "Конус света с видимым пятном на полу.",
  6,
  mesh("Конус", 4, { height: 3.64, radius: 1.17, opacity: 0.09 }),
  band(0.73, 0, 0.09, { y: -1.79, warp: 0 }),
  halo(0.9, { y: 1.76 }),
  light(1.16, { y: 0.45 }),
);
fx(
  "Блики оптики",
  "Горизонтальные световые полосы возле лампы.",
  5,
  ...many(4, (i) =>
    thread(4.66 - i * 0.51, 0, 0, 0, {
      az: 0,
      bz: 0,
      rz: 90,
      y: i * 0.043,
      width: 0.009,
      opacity: 0.41,
    }),
  ),
  halo(1.67),
  shell(0.23, { x: 1.24 }),
);
fx(
  "Мигание лампы",
  "Нестабильный источник в городе.",
  2.2,
  light(1.73, { pulse: 0.9 }),
  halo(1.91, { pulse: 0.84 }),
  shell(0.34, { pulse: 0.77 }),
  dust(42, 0.23, 0.34, { gravity: 0.18, life: 0.81 }),
);
fx(
  "Золотая дорожка",
  "Длинный след из пылинок в глубину кадра.",
  10,
  dust(215, 0.67, 0.06, { sz: 4.6, vz: 0.41, vy: 0.12 }),
  mist(0.64, 0.07, { sz: 3.32, opacity: 0.08 }),
  halo(0.86, { z: -2.17 }),
);
fx(
  "Рассветный ореол",
  "Световой круг расширяется от источника.",
  3,
  band(1.76, 78, 0.23, { ...wave, warp: 0 }),
  ring(2.33, 78, 0.35, { ...wave, delay: 0.49 }),
  halo(2.85, { pulse: 0.32 }),
  light(1.26),
);
fx(
  "Послесвечение",
  "Затухание света после исчезновения объекта.",
  4,
  halo(3.37, { ...fall }),
  shell(0.87, { ...fall }),
  dust(0, 0.64, 0.21, { burst: 148, life: 3.83, curve: [1, 1, 0.55, 0.14, 0] }),
  mist(0.52, 0.21, { opacity: 0.09, life: 2.1 }),
);
