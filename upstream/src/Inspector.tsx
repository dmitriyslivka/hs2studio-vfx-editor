import {
  ChevronDown,
  SlidersHorizontal,
  RotateCcw,
  Ellipsis,
  LockKeyhole,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { layer, shapes, type Layer } from "./model";
export default function Inspector({
  l,
  update,
  menu,
}: {
  l: Layer;
  update: (v: Partial<Layer>) => void;
  menu: (e: React.MouseEvent) => void;
}) {
  const [tab, T] = useState(0),
    [closed, C] = useState<string[]>(["Повторные выбросы"]);
  const section = (name: string, content: ReactNode) => (
    <section>
      <button
        className="section"
        onClick={() =>
          C(
            closed.includes(name)
              ? closed.filter((x) => x !== name)
              : [...closed, name],
          )
        }
      >
        <ChevronDown className={closed.includes(name) ? "fold" : ""} />
        {name}
      </button>
      {!closed.includes(name) && <div className="fields">{content}</div>}
    </section>
  );
  const set = (k: keyof Layer, v: unknown) => update({ [k]: v });
  function row(
    k: keyof Layer,
    label: string,
    min = 0,
    max = 10,
    step = 0.1,
    unit = "",
    options?: string[],
  ) {
    const value = l[k],
      n = Number(value);
    return (
      <div
        className="field"
        title={k + " · двойной щелчок по названию — сброс"}
      >
        <span onDoubleClick={() => set(k, layer(l.kind)[k])}>{label}</span>
        {typeof value === "boolean" ? (
          <button
            role="switch"
            aria-checked={value}
            className={"toggle " + (value ? "yes" : "")}
            onClick={() => set(k, !value)}
          />
        ) : options ? (
          <select value={n} onChange={(e) => set(k, +e.target.value)}>
            {options.map((x, i) => (
              <option key={x} value={i}>
                {x}
              </option>
            ))}
          </select>
        ) : (
          <>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={n}
              style={{
                background: `linear-gradient(90deg,var(--purple) ${((n - min) * 100) / (max - min)}%,#393945 0)`,
              }}
              onChange={(e) => set(k, +e.target.value)}
            />
            <label className="num">
              <input
                type="number"
                min={min}
                max={max}
                step={step}
                value={n}
                onChange={(e) =>
                  set(k, Math.min(max, Math.max(min, +e.target.value)))
                }
              />
              {unit}
            </label>
          </>
        )}
      </div>
    );
  }
  const gradient = l && (
    <>
      <div
        className="gradient"
        style={{ background: `linear-gradient(90deg,${l.color},${l.end})` }}
      >
        {(["color", "end"] as const).map((k) => (
          <label key={k} style={{ background: l[k] }} title="Изменить цвет">
            <input
              type="color"
              value={l[k]}
              onChange={(e) => set(k, e.target.value)}
            />
          </label>
        ))}
      </div>
      {row("opacity", "Прозрачность", 0, 1, 0.01)}
      {row("glow", "Свечение", 0, 2)}
    </>
  );
  return (
    <aside className="right">
      <div className="heading">
        <SlidersHorizontal />
        Инспектор
        <i />
        {l && (
          <>
            <button
              title="Сбросить настройки слоя"
              onClick={() => update(layer(l.kind, l.name))}
            >
              <RotateCcw />
            </button>
            <button title="Действия со слоем" onClick={menu}>
              <Ellipsis />
            </button>
          </>
        )}
      </div>
      <nav>
        {["Частицы", "Материал", "Анимация"].map((x, i) => (
          <button
            key={x}
            className={tab === i ? "active" : ""}
            onClick={() => T(i)}
          >
            {x}
          </button>
        ))}
      </nav>
      {!l ? (
        <p>Добавьте или выберите слой</p>
      ) : l.locked ? (
        <p>
          <LockKeyhole /> Слой заблокирован
        </p>
      ) : (
        <div className="scroll" key={tab}>
          {tab === 0 ? (
            <>
              {section(
                "Основные",
                <>
                  {row("duration", "Длительность", 0.1, 15, 0.1, "с")}
                  {row("loop", "Зациклить")}
                  {row("delay", "Задержка", 0, 5, 0.05, "с")}
                  {row("life", "Время жизни", 0.1, 6, 0.1, "с")}
                  {row("speed", "Скорость", -3, 8)}
                  {row("size", "Размер", 0.05, 3, 0.05)}
                  {row("rotation", "Вращение", 0, 360, 1, "°")}
                  {row("gravity", "Гравитация", -2, 2, 0.05)}
                </>,
              )}
              {section(
                "Эмиссия",
                <>
                  {row("rate", "Частиц / сек", 0, 400, 1)}
                  {row("burst", "Выброс", 0, 500, 1)}
                  {row("max", "Лимит частиц", 1, 5000, 1)}
                  {row("distance", "На метр · HS2", 0, 50, 1)}
                </>,
              )}
              {section("Цвет за время жизни", gradient)}
              {section(
                "Повторные выбросы",
                <>
                  {row("cycles", "Циклы", 1, 64, 1)}
                  {row("interval", "Интервал", 0.05, 5, 0.05, "с")}
                  {row("probability", "Вероятность", 0, 1, 0.01)}
                </>,
              )}
              {section(
                "Форма",
                <>
                  {row("shape", "Форма", 0, 0, 1, "", shapes)}
                  {row("radius", "Радиус", 0.01, 4, 0.01)}
                  {row("angle", "Угол", 0, 90, 1, "°")}
                </>,
              )}
              {section(
                "Система",
                <>
                  {row("seed", "Зерно", 1, 1000, 1)}
                  {row("speedColor", "Цвет по скорости · HS2")}
                  {row("speedSize", "Размер по скорости · HS2")}
                  {row("world", "Мировые координаты · HS2")}
                  {row("collision", "Столкновения")}
                  {row("stretch", "Растяжение")}
                  {row("trails", "Шлейфы")}
                </>,
              )}
            </>
          ) : tab === 1 ? (
            <>
              {section(
                "Материал",
                <>
                  {row("blend", "Смешивание", 0, 1, 1, "", [
                    "Additive",
                    "Alpha",
                  ])}
                  {row("texture", "Текстура частиц", 0, 1, 1, "", [
                    "Мягкий круг",
                    "Квадрат",
                  ])}
                  {row("stretch", "Растяжение")}
                  {row("trails", "Шлейфы")}
                </>,
              )}
              {section("Цвет за время жизни", gradient)}
              <p>
                Нажмите на маркеры градиента, чтобы изменить цвет начала и конца
                жизни частиц.
              </p>
            </>
          ) : (
            <>
              {section(
                "Трансформация",
                <>
                  {row("x", "Позиция X", -4, 4, 0.01)}
                  {row("y", "Позиция Y", -4, 4, 0.01)}
                  {row("z", "Позиция Z", -4, 4, 0.01)}
                  {row("rotation", "Вращение", 0, 360, 1, "°")}
                </>,
              )}
              {section(
                "Движение",
                <>
                  {row("sim", "Темп", 0.1, 3)}
                  {row("vx", "Скорость X", -5, 5)}
                  {row("vy", "Скорость Y", -5, 5)}
                  {row("limit", "Предел", 0, 10)}
                  {row("radial", "Радиальная", -5, 5)}
                  {row("orbit", "Орбита", -4, 4)}
                  {row("force", "Сила Y", -3, 3)}
                  {row("spin", "Вращение / с", -180, 180, 1)}
                  {row("noise", "Шум", 0, 4)}
                  {row("spread", "Разброс скорости", 0, 5)}
                </>,
              )}
              {section(
                "Размер за время жизни",
                <svg
                  className="curve"
                  viewBox="-4 -4 208 108"
                  onPointerDown={(e) =>
                    e.currentTarget.setPointerCapture(e.pointerId)
                  }
                  onPointerMove={(e) => {
                    if (!e.buttons) return;
                    const b = e.currentTarget.getBoundingClientRect(),
                      a = [...l.curve];
                    a[Math.round((4 * (e.clientX - b.x)) / b.width)] = Math.max(
                      0,
                      Math.min(1, 1 - (e.clientY - b.y) / b.height),
                    );
                    update({ curve: a });
                  }}
                >
                  <polyline
                    points={l.curve
                      .map((n, i) => `${i * 50},${100 - 100 * n}`)
                      .join(" ")}
                    fill="none"
                    stroke="#a180ff"
                    strokeWidth="2"
                  />
                  {l.curve.map((n, i) => (
                    <circle
                      key={i}
                      cx={i * 50}
                      cy={100 - 100 * n}
                      r={4}
                      fill="white"
                    />
                  ))}
                </svg>,
              )}
            </>
          )}
        </div>
      )}
    </aside>
  );
}
