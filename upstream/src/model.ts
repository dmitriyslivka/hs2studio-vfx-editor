export const names =
  "Энергетическая сфера|Пламя|Магический круг|Портал|Электрические дуги|Мягкая аура|Тёмная аура|Светлая аура|Накопление энергии|Вихрь частиц|Пульсирующий знак|Светящиеся руны|Искажение пространства|Дым|Ледяные осколки|Водяная взвесь|Ветер|Земляная пыль|Вспышка|Ударная волна|Взрыв света|Энергетический луч|Шлейф энергии|Рассеивание|Золотая пыль|Светящийся след".split(
    "|",
  );
export const descriptions = [
  "Сфера с орбитами и искрами. Расположите над ладонью, настройте размер ядра.",
  "Столб огня с восходящими углями. Установите у основания факела, измените угол конуса.",
  "Светящийся круг призыва. Разместите у пола, поверните родителя в Studio на 90° по X.",
  "Вращающийся край прохода. Разместите в дверном проёме, подберите радиус кольца.",
  "Рваные электрические следы. Поставьте между источниками заряда и регулируйте шум.",
  "Мягкие восходящие искры. Привяжите к центру персонажа, уменьшите прозрачность.",
  "Фиолетовый дымчатый ореол. Расположите у ног, измените размер дыма.",
  "Тёплые лучистые искры. Расположите под героем, настройте ширину конуса.",
  "Сходящиеся к центру точки. Подстройте отрицательную скорость под время жизни.",
  "Спиральный поток. Измените орбиту во вкладке анимации.",
  "Вращающийся знак. Установите перед камерой, измените скорость вращения.",
  "Голубая печать с частицами. Разместите перед книгой и настройте наклон родителя.",
  "Имитация разлома кольцами без преломления. Совместите с контуром объекта.",
  "Рассеянный дым. Поднимите эмиттер над источником и измените силу Y.",
  "Холодные вытянутые кристаллы. Направьте родителя в сторону удара.",
  "Лёгкая взвесь капель. Настройте гравитацию под высоту источника.",
  "Вытянутые полосы потока. Разместите слева от кадра и подберите скорость.",
  "Пыль у земли. Привяжите к ноге и отрегулируйте ширину конуса.",
  "Короткий импульс. Отключите повтор и запустите с начала перед кадром.",
  "Расширяющаяся волна. Поверните родителя параллельно земле и подберите длительность.",
  "Дым с яркой вспышкой. Установите в точке удара, подберите задержку ореола.",
  "Узкий энергетический луч. Совместите ось с источником и настройте вращение.",
  "Синие хвосты частиц. Включите мировые координаты для движущегося родителя.",
  "Однократный разлёт искр. Меняйте число частиц в выбросе.",
  "Золотистые атмосферные пылинки. Расширьте куб на глубину кадра.",
  "Бирюзовый след. Привяжите к движущемуся предмету, настройте эмиссию на метр.",
];
export const types = [
  "Частицы",
  "Ядро",
  "Орбиты",
  "Свечение",
  "Свет",
  "Кольцо",
  "Шлейф",
  "Дым",
  "Луч",
  "Знак",
];
export const shapes = ["Сфера", "Полусфера", "Конус", "Куб", "Круг", "Линия"];
export const colors =
  "a168ff ff872c 32deff 934dff 589aff 35ffd3 813bd8 ffc95d ff64ba 71fd7c ffb945 55aaff 9d56ff b5c0d3 83eaff 378aff 9bff73 d89045 ffdb86 ff4cad ff7632 ff429a 4aaaff ff4735 ffb64a 36ffdb".split(
    " ",
  );
export function layer(
  kind = 0,
  name = types[kind],
  color = "#a068ff",
  extra = {},
) {
  return {
    kind,
    name,
    color,
    end: "#f0ccff",
    visible: true,
    locked: false,
    duration: 5,
    loop: true,
    delay: 0,
    life: 2,
    speed: 1,
    size: 1,
    rotation: 0,
    gravity: 0,
    rate: 80,
    max: 1200,
    burst: 0,
    seed: 42,
    shape: 0,
    radius: 1,
    angle: 25,
    x: 0,
    y: 0,
    z: 0,
    orbit: 0,
    noise: 0,
    spin: 0,
    force: 0,
    opacity: 1,
    glow: 1,
    blend: 0,
    texture: 0,
    curve: [0.2, 1, 1, 0.7, 0],
    world: false,
    sim: 1,
    stretch: false,
    trails: false,
    collision: false,
    distance: 0,
    spread: 0,
    cycles: 1,
    interval: 0.5,
    probability: 1,
    vx: 0,
    vy: 0,
    radial: 0,
    limit: 0,
    speedColor: false,
    speedSize: false,
    ...extra,
  };
}
export type Layer = ReturnType<typeof layer>;
export type Project = { version: number; name: string; layers: Layer[] };
export function preset(i: number): Project {
  const c = "#" + colors[i],
    loop = ![18, 19, 20, 23].includes(i),
    duration = loop ? 5 : i === 18 ? 0.6 : 2;
  const l = (k: number, n: string, o = {}, col = c) =>
    layer(k, n, col, { duration, loop, ...o });
  const kind = [
    1, 0, 5, 5, 6, 0, 7, 0, 0, 0, 9, 9, 5, 7, 0, 0, 6, 7, 3, 5, 7, 8, 6, 0, 0,
    6,
  ][i];
  const layers =
    i === 0
      ? [
          l(1, "Ядро сферы", { rate: 120, speed: 1.5, size: 1.2 }),
          l(
            2,
            "Орбитальные линии",
            { rate: 3, delay: 0.2, orbit: 0.65 },
            "#c681ff",
          ),
          l(
            0,
            "Искры",
            { rate: 175, delay: 0.45, radius: 1.3, size: 0.7 },
            "#ff9adc",
          ),
          l(3, "Мягкое свечение", { opacity: 0.55, size: 1.4 }, "#689cff"),
          l(4, "Точечный свет", { delay: 0.1 }, "#ffba68"),
        ]
      : [
          l(kind, names[i], {
            shape: [1, 5, 6, 7, 13].includes(i)
              ? 2
              : i === 16
                ? 5
                : i === 24
                  ? 3
                  : 0,
            rate: i === 1 ? 200 : 40 + i * 3,
            speed: i === 8 ? -1 : i === 24 ? 0.1 : i === 23 ? 3 : 1,
            radius: i === 24 ? 3 : i === 1 ? 0.3 : 1,
            burst: loop ? 0 : 100,
            size: i === 1 ? 3 : i === 24 ? 0.4 : 1,
            noise: i === 4 ? 3 : i === 1 ? 1 : 0,
            orbit: [9, 12].includes(i) ? 2 : 0,
            spin: i === 10 ? 30 : 0,
            stretch: [14, 16].includes(i),
            rotation: i === 21 ? 30 : 0,
            gravity: i === 15 ? 0.3 : 0,
          }),
          l(
            i === 20 ? 3 : i === 3 || i === 2 ? 2 : 0,
            "Спутники",
            {
              rate: 32,
              size: 0.5,
              speed: 0.6,
              orbit: i % 3,
              seed: i + 3,
              delay: 0.12,
            },
            "#" + colors[(i + 5) % 25],
          ),
          l(3, "Ореол", { opacity: 0.4, size: 0.85 }),
        ];
  const first = layers[0];
  const tuning: Record<number, Partial<Layer>> = {
    1: { end: "#ff2400", life: 1.4, opacity: 0.92 },
    2: { spin: 12 },
    3: { spin: 90, glow: 1.6 },
    4: { rate: 12, life: 0.5, stretch: true, trails: true, shape: 5 },
    5: { radius: 1.6, opacity: 0.6, speed: 0.65 },
    6: { opacity: 0.35, noise: 0.5, blend: 1 },
    7: { stretch: true, angle: 10 },
    8: { radius: 1.9, life: 1.1 },
    9: { radius: 1.3, shape: 4 },
    11: { spin: -15, size: 0.8 },
    13: {
      shape: 2,
      rate: 28,
      noise: 0.6,
      opacity: 0.28,
      blend: 1,
      force: 0.25,
    },
    14: { texture: 1, rotation: 70 },
    16: { radius: 1.8, speed: 2 },
    17: { shape: 2, radius: 1.5, opacity: 0.24, blend: 1, gravity: 0.7 },
    18: { size: 2 },
    19: { curve: [0, 0.4, 0.7, 0.9, 1] },
    20: { opacity: 0.46, noise: 0.6 },
    21: { shape: 5, stretch: true },
    22: { orbit: 0.45, trails: true },
    24: { opacity: 0.7 },
    25: { shape: 5, trails: true, distance: 12, world: true },
  };
  Object.assign(first, tuning[i] || {});
  if ([5, 7, 8, 9, 14, 15, 16, 22, 23, 24, 25].includes(i)) {
    first.size = i === 24 ? 1.3 : 1.85;
    first.rate += 75;
    first.glow = 1.4;
  }
  if (i === 9) {
    first.shape = 0;
    first.orbit = 2.7;
    first.speed = 0.55;
    first.trails = true;
  }
  if (i === 23) {
    first.burst = 220;
    first.speed = 1.4;
  }
  if (i === 22) {
    first.shape = 2;
    first.radius = 0.25;
    first.rotation = 65;
  }
  if (i === 15) {
    first.shape = 1;
    first.gravity = 0.65;
  }
  if (i === 11) {
    first.radius = 0.68;
    first.orbit = 1;
    layers[1].shape = 4;
    layers[1].size = 1.6;
  }
  if (i === 3 || i === 12) {
    layers.push(
      l(0, "Вихрь", {
        rate: 185,
        radius: 1.2,
        speed: -0.3,
        orbit: 1.45,
        trails: true,
        size: 1.35,
      }),
    );
  }
  if (i === 18 || i === 20) {
    layers.push(
      l(0, "Вспышка искр", {
        rate: 90,
        burst: 200,
        speed: 1.75,
        stretch: true,
        size: 1.3,
        end: "#ffd485",
      }),
    );
  }
  for (const a of layers) a.duration = +(duration - a.delay).toFixed(2);
  return { version: 1, name: names[i], layers };
}
export function parse(raw: string): Project {
  const p = JSON.parse(raw);
  if (
    p.version !== 1 ||
    typeof p.name !== "string" ||
    !Array.isArray(p.layers) ||
    p.layers.length > 32
  )
    throw Error("Неверная версия или структура проекта");
  for (const l of p.layers) {
    for (const [k, v] of Object.entries(layer()))
      if (
        typeof l[k] !== typeof v ||
        (typeof v === "number" &&
          (!Number.isFinite(l[k]) || Math.abs(l[k]) > 100000))
      )
        throw Error("Ошибка параметра " + k);
    if (
      !Number.isInteger(l.kind) ||
      !Number.isInteger(l.shape) ||
      l.cycles < 1 ||
      l.cycles > 64 ||
      !Number.isInteger(l.cycles) ||
      l.interval <= 0 ||
      l.burst < 0 ||
      l.delay < 0 ||
      l.sim < 0 ||
      l.radius < 0 ||
      l.size < 0 ||
      !Array.isArray(l.curve) ||
      l.curve.length !== 5 ||
      !l.curve.every(Number.isFinite) ||
      !types[l.kind] ||
      !shapes[l.shape] ||
      l.duration <= 0 ||
      l.life <= 0 ||
      ![l.color, l.end].every((x) => /^#[a-f0-9]{6}$/i.test(x))
    )
      throw Error("Ошибка слоя");
  }
  return p;
}
export const lengthOf = (p: Project) =>
  Math.max(0.1, ...p.layers.map((l) => l.duration + l.delay));
