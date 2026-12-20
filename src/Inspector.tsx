import { objSource, safe } from "./bundle";
import { useState, type ReactNode } from "react";
import {
  Box,
  ChevronDown,
  ChevronRight,
  Dices,
  Diamond,
  Layers,
  Move3d,
  Palette,
  SlidersHorizontal,
  Timer,
  Upload,
  Wind,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { sampleKeys,meshes, shapes, types, type Project, type Layer } from "./model";
import { images } from "./scene";
import { objects, readObj } from "./geometry";
export type Patch = (d: Partial<Layer>) => void;
function Section({
  name,
  icon: Icon,
  children,
  closed = false,
}: {
  name: string;
  icon: LucideIcon;
  children: ReactNode;
  closed?: boolean;
}) {
  const [open, set] = useState(!closed);
  return (
    <section>
      <button className="sectionHead" onClick={() => set(!open)}>
        <Icon />
        {name}
        <i />
        {open ? <ChevronDown /> : <ChevronRight />}
      </button>
      {open && <div className="fields">{children}</div>}
    </section>
  );
}
export function Num({
  n,
  on,
  min = -10000,
  max = 10000,
  int = false,
}: {
  n: number;
  on: (v: number) => void;
  min?: number;
  max?: number;
  int?: boolean;
}) {
  const [raw, set] = useState<string | null>(null);
  return (
    <input
      type="text"
      inputMode="decimal"
      value={raw ?? +n.toFixed(3)}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const s = e.target.value;
        set(s);
        let v = Number(s.replace(",", "."));
        if (s && Number.isFinite(v) && v >= min && v <= max)
          on(int ? Math.round(v) : v);
      }}
      onBlur={() => set(null)}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}
export default function Inspector({
  p,
  index,
  patch,
  notify,
}: {
  p: Project;
  index: number;
  patch: Patch;
  notify: (s: string) => void;
}) {
  const [tab, set] = useState(0),
    l = p.layers[index];
  if (!l) return <div className="empty">Выберите или добавьте слой</div>;
  const particle = [0, 6, 7, 8, 11].includes(l.kind),
    mesh = l.kind >= 10 || l.shape === 6;
  function range(k: keyof Layer, title: string, min = 0, max = 1, step = 0.01) {
    const n = l[k] as number;
    const on = (x: number) => patch({ [k]: x });
    return (
      <label className="row" key={k}>
        <span>{title}</span>
        <input
          type="range"
          style={{
            background: `linear-gradient(to right,var(--mint) ${(100 * (n - min)) / (max - min)}%,var(--rail) 0)`,
          }}
          min={min}
          max={max}
          step={step}
          value={n}
          onChange={(e) => on(+e.target.value)}
        />
        <Num n={n} min={min} max={max} on={on} int={step === 1} />
      </label>
    );
  }
  function pick(k: keyof Layer, title: string, items: string[]) {
    return (
      <label className="row">
        <span>{title}</span>
        <select
          value={String(l[k])}
          onChange={(e) => patch({ [k]: +e.target.value })}
        >
          {items.map((s, i) => (
            <option key={i} value={i}>
              {s}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function vector(title: string, keys: string) {
    return (
      <label className="row vector">
        <span>{title}</span>
        {keys.split(" ").map((k, j) => (
          <b key={k}>
            <em>{"XYZ"[j]}</em>
            <Num
              n={l[k as keyof Layer] as number}
              on={(v) => patch({ [k]: v })}
            />
          </b>
        ))}
      </label>
    );
  }
  function flag(k: keyof Layer, title: string) {
    return (
      <label className="check">
        {title}
        <input
          type="checkbox"
          checked={!!l[k]}
          onChange={(e) => patch({ [k]: e.target.checked })}
        />
      </label>
    );
  }
  function asset(obj = false) {
    const key = obj ? "meshFile" : "image",
      name = l[key],
      missing = name && !(obj ? objects : images).has(name);
    return (
      <div className="row">
        {obj?<span>Меш</span>:<select aria-label="Карта материала" style={{maxWidth:'46%'}} value={name} onChange={e=>patch({image:e.target.value})}><option value="">Без карты</option>{Array.from(images.keys()).map(k=><option key={k}>{k}</option>)}</select>}
        <label className="upload">
          <Upload />
          {missing ? "⚠ " : ""}
          {name || "Загрузить"}
          <input
            hidden
            type="file"
            accept={obj ? ".obj" : "image/png,image/jpeg"}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                if (f.size > 4194304) throw Error("Файл > 4 МБ");
                safe(f.name);
                if (
                  [
                    "plasma.jpg",
                    "core.jpg",
                    "vortex.jpg",
                    "silk.jpg",
                    "glyph.png",
                  ].includes(f.name)
                )
                  throw Error("Зарезервированное имя");
                if (obj) {
                  const str = await f.text();
                  objects.set(f.name, readObj(str));
                  objSource.set(f.name, str);
                } else {
                  const url = URL.createObjectURL(f),
                    img = new Image();
                  img.src = url;
                  await img.decode();
                  if (Math.max(img.width, img.height) > 4096)
                    throw Error("Максимум 4096 px");
                  images.set(f.name, url);
                }
                patch({ [key]: f.name });
                notify("Для Studio скопируйте файл в Aether/Assets");
              } catch (e) {
                notify(String(e));
              }
            }}
          />
        </label>
        {name && <button onClick={() => patch({ [key]: "" })}>×</button>}
      </div>
    );
  }
  const colors = (
    <div className="row">
      <span>Градиент</span>
      <div
        className="gradient"
        style={{
          position: "relative",
          background: `linear-gradient(90deg,${l.color},${l.middle ? l.middle + " " + l.midAt * 100 + "%," : ""}${l.end})`,
        }}
      >
        {l.middle && (
          <input
            type="color"
            style={{ position: "absolute", left: `${l.midAt * 100}%` }}
            value={l.middle}
            title="Средний цвет"
            onChange={(e) => patch({ middle: e.target.value })}
          />
        )}
        {(["color", "end"] as const).map((k) => (
          <input
            key={k}
            aria-label={k === "color" ? "Начальный цвет" : "Конечный цвет"}
            type="color"
            value={l[k]}
            onChange={(e) => patch({ [k]: e.target.value })}
          />
        ))}
      </div>
    </div>
  );
  const material = (
    <Section name="Материал" icon={Palette}>
      {colors}
      {pick("blend", "Смешивание", ["Additive", "Alpha"])}
      {range("opacity", "Прозрачность")}
      {range("glow", "Свечение", 0, 4)}
      {tab === 1 && (
        <>
          <button onClick={() => patch({ middle: l.middle ? "" : "#ffffff" })}>
            {l.middle ? "Убрать средний цвет" : "+ Средний цвет"}
          </button>
          {l.middle && range("midAt", "Позиция", 0.01, 0.99)}
          {range("fadeIn", "Появление", 0, Math.max(0.001, 1 - l.fadeOut))}
          {range("fadeOut", "Затухание", 0, Math.max(0.001, 1 - l.fadeIn))}
          {l.kind === 10 && (
            <>
              {range("ripple", "Деформация", 0, 1, 0.001)}
              {range("edgeSoft", "Мягкость V", 0, 0.5, 0.001)}
              {flag("frontOnly", "Только лицевая сторона")}
            </>
          )}
          {asset()}
          {pick("texture", "Спрайт", ["Мягкий", "Квадрат"])}
          {range("fresnel", "Fresnel", 0, 5)}
          {range("pulse", "Пульсация")}
          {range("shaderNoise", "Шум UV")}
          {range("scrollX", "Сдвиг U", -2, 2)}
          {range("scrollY", "Сдвиг V", -2, 2)}
          {flag("speedColor", "Цвет по скорости")}
        </>
      )}
    </Section>
  );
  return (
    <>
      <div className="tabs">
        {["Основное", "Материал", "Анимация"].map((n, i) => (
          <button
            key={i}
            onClick={() => set(i)}
            className={tab === i ? "current" : ""}
          >
            {n}
          </button>
        ))}
      </div>
      <fieldset disabled={l.locked} className="scroll" key={index + "-" + tab}>
        {tab === 0 && (
          <>
            <Section name="Трансформация" icon={Move3d}>
              {vector("Позиция", "x y z")}
              {vector("Поворот", "rx ry rz")}
              {vector("Масштаб", "sx sy sz")}
            </Section>
            {mesh && (
              <Section name="Геометрия" icon={Box}>
                {pick("meshType", "Форма", meshes)}
                {l.meshType === 8 ? (
                  asset(true)
                ) : (
                  <>
                    {range("radius", "Радиус", 0.01, 4)}
                    {range("segments", "Сегменты", 8, 192, 1)}
                    {[1, 2, 5, 6, 7, 12].includes(l.meshType) &&
                      range("width", "Толщина", 0.001, 2, 0.001)}
                    {[2, 7, 9, 10, 11, 12].includes(l.meshType) &&
                      range("warp", "Изгиб", 0, 1, 0.001)}
                    {l.meshType > 2 && range("height", "Высота", 0.01, 10)}
                    {[5,12].includes(l.meshType) && range("turns", "Витки", 0.1, 16)}
                    {[6,7].includes(l.meshType) && (
                      <>
                        {vector("Точка A", "ax ay az")}
                        {vector("Точка B", "bx by bz")}
                      </>
                    )}
                  </>
                )}
              </Section>
            )}
            {particle && (
              <Section name="Эмиссия" icon={Wind}>
                {pick("shape", "Источник", shapes)}
                {!mesh && range("radius", "Радиус", 0, 5)}
                {l.shape === 2 && range("angle", "Угол", 0, 90, 1)}
                {range("rate", "Частиц / с", 0, 1000, 1)}
                {range("max", "Лимит", 1, 5000, 1)}
                {range("life", "Жизнь, с", 0.01, 30)}
                {range("speed", "Скорость", -5, 5)}
                {range("spread", "Разброс", 0, 10)}
                {range("size", "Размер", 0.001, 5, 0.001)}
                {l.kind === 11 && vector("Частицы", "px py pz")}
                {flag("trails", "Следы")}
                {flag("stretch", "Растяжение")}
                {flag("collision", "Столкновения")}
                {flag("world", "Мировые координаты")}
              </Section>
            )}
            {!particle && l.kind !== 10 && (
              <Section
                name={l.kind === 4 ? "Свет" : "Параметры"}
                icon={SlidersHorizontal}
              >
                {range("size", l.kind === 4 ? "Дальность" : "Размер", 0.01, 8)}
              </Section>
            )}
            {material}
            <Section name="Слой и связи" icon={Layers}>
              {pick("kind", "Тип слоя", types)}
              {pick("parent", "Родитель", [
                "Нет",
                ...p.layers.slice(0, index).map((l) => l.name),
              ])}
              {particle &&
                !!l.parent &&
                pick("trigger", "Событие", ["Нет", "Рождение", "Смерть"])}
            </Section>
          </>
        )}
        {tab === 1 && material}
        {tab === 2 && (
          <>
            <Section name="Время" icon={Timer}>
              {range("duration", "Длина, с", 0.05, 30)}
              {range("delay", "Задержка", 0, 10)}
              {range("sim", "Темп", 0.01, 5)}
              {flag("loop", "Повтор слоя")}
              <div className="row">
                <span>Seed</span>
                <Num
                  n={l.seed}
                  min={1}
                  max={100000}
                  int
                  on={(seed) => patch({ seed })}
                />
                <button
                  title="Случайный seed"
                  onClick={() =>
                    patch({ seed: 1 + Math.floor(Math.random() * 99999) })
                  }
                >
                  <Dices />
                </button>
              </div>
            </Section>
            <Section name="Движение" icon={Workflow}>
              {range("rotation", "Угол", -360, 360)}
              {range("spin", "Вращение", -360, 360)}
              {range("orbit", "Вихрь", -10, 10)}
              {range("size", "Размер", 0.001, 5, 0.001)}
              {particle && (
                <>
                  {vector("Скорость", "vx vy vz")}
                  {range("gravity", "Гравитация", -2, 2)}
                  {range("force", "Сила Y", -5, 5)}
                  {range("radial", "Радиально", -5, 5)}
                  {range("limit", "Предел", 0, 10)}
                  {range("noise", "Шум", 0, 5)}
                  {range("pull", "Притяжение", -5, 5)}
                  {vector("Цель", "tx ty tz")}
                </>
              )}
            </Section>
            {particle && (
              <Section name="Кривая скорости" icon={Wind}>
                <svg className="curve" viewBox="0 0 200 54">
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    points={[l.speedStart, l.speedMid, l.speedEnd]
                      .map((v, i) => `${100 * i},${52 - 10 * v}`)
                      .join(" ")}
                  />
                </svg>
                {range("speedStart", "Начало ×", 0, 5)}
                {range("speedMid", "50% ×", 0, 5)}
                {range("speedEnd", "Конец ×", 0, 5)}
              </Section>
            )}
            {l.kind===10&&<Section name="Фазы материала" icon={Diamond}>
              {pick('ease','Переход',['Авто','Линейный','Ease In','Ease Out','Ease In Out'])}
              {(['energyCurve','alphaCurve'] as const).map(key=>{
                const values=l[key],ease=l.ease||(l.meshType>=9?4:1);
                return <div className="keyframes" key={key}><div>{key==='energyCurve'?'Интенсивность':'Прозрачность'} ×</div>
                  <svg viewBox="-4 -4 208 58" preserveAspectRatio="none" className="curve" onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={e=>{
                    if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
                    const r=e.currentTarget.getBoundingClientRect(),x=Math.round(((e.clientX-r.x)/r.width*208-4)/50),v=Math.max(0,Math.min(2,(54-(e.clientY-r.y)/r.height*58)/25));
                    patch({[key]:values.map((n,k)=>k===x?+v.toFixed(2):n)})}}>
                    <polyline fill="none" stroke="currentColor" strokeWidth="1.6" points={Array.from({length:81},(_,i)=>`${2.5*i},${50-25*sampleKeys(values,i/80,ease)}`).join(' ')}/>
                    {values.map((v,i)=><circle key={i} r={3} fill="currentColor" cx={50*i} cy={50-v*25}/>)}
                  </svg>
                  <div>{values.map((v,i)=><label key={i}>{25*i}%<Num n={v} min={0} max={2} on={x=>patch({[key]:values.map((y,j)=>j===i?x:y)})}/></label>)}</div>
                </div>
              })}
            </Section>}
            <Section name="Кривая размера" icon={Diamond}>
              {l.kind === 10 && flag("animateSize", "Включить кривую")}
              {flag("speedSize", "Размер по скорости")}
              <svg
                className="curve"
                viewBox="-5 -5 210 60"
                preserveAspectRatio="none"
                onPointerDown={(e) =>
                  e.currentTarget.setPointerCapture(e.pointerId)
                }
                onPointerMove={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const r = e.currentTarget.getBoundingClientRect(),
                    j = Math.round(((e.clientX - r.left) / r.width) * 4),
                    v = Math.min(
                      2,
                      Math.max(
                        0,
                        (54 - (60 * (e.clientY - r.top)) / r.height) / 24,
                      ),
                    );
                  patch({
                    curve: l.curve.map((n, k) => (k === j ? +v.toFixed(2) : n)),
                  });
                }}
              >
                {l.curve.map((n, i) => (
                  <circle
                    key={i}
                    cx={i * 50}
                    cy={49 - n * 24}
                    r={3}
                    fill="currentColor"
                  />
                ))}
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  points={l.curve
                    .map((v, i) => `${50 * i},${49 - v * 24}`)
                    .join(" ")}
                />
              </svg>
              {l.curve.map((v, i) => (
                <label className="row" key={i}>
                  <span>{i * 25}%</span>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.01}
                    value={v}
                    onChange={(e) =>
                      patch({
                        curve: l.curve.map((x, j) =>
                          j === i ? +e.target.value : x,
                        ),
                      })
                    }
                  />
                  {v.toFixed(2)}
                </label>
              ))}
            </Section>
            {particle && (
              <Section name="Выбросы" icon={Wind}>
                {range("burst", "Количество", 0, 2000, 1)}
                {range("interval", "Интервал", 0.01, 10)}
                {range("cycles", "Циклы", 1, 64, 1)}
                {range("probability", "Вероятность")}
                {range("distance", "Частиц / м", 0, 500, 1)}
              </Section>
            )}
          </>
        )}
      </fieldset>
    </>
  );
}
