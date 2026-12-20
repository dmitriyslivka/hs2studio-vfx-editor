import { useState, useRef, useEffect, type ReactNode } from "react";
import {
  Box,
  ChevronDown,
  FolderOpen,
  Undo2,
  Redo2,
  Pencil,
  Save,
  Download,
  CircleHelp,
  Layers3,
  Plus,
  Eye,
  EyeOff,
  LockKeyhole,
  LockKeyholeOpen,
  Library,
  Search,
  MousePointer2,
  Move,
  RotateCw,
  Scaling,
  Grid2x2,
  Maximize,
  Minimize,
  Repeat2,
  SkipBack,
  SkipForward,
  Pause,
  Play,
  Orbit,
  Sparkles,
  Sun,
  Lightbulb,
  Atom,
  Wind,
  CircleDot,
  Cloud,
  Zap,
  Star,
  X,
  Check,
  FilePlus,
  FileJson,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  ClipboardPaste,
  Settings2,
  Activity,
  Clock3,
  ImageDown,
  ChevronRight,
  RefreshCcw,
} from "lucide-react";
import Inspector from "./Inspector";
import {
  descriptions,
  names,
  types,
  layer,
  lengthOf,
  preset,
  parse,
  type Layer,
  type Project,
} from "./model";
import { draw } from "./render";
const icons = [
  Sparkles,
  Atom,
  Orbit,
  Sun,
  Lightbulb,
  CircleDot,
  Wind,
  Cloud,
  Zap,
  Star,
];
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
function download(url: string, name: string) {
  let a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}
function App() {
  const [p, P] = useState<Project>(() => {
      try {
        return parse(localStorage.draft!);
      } catch {
        return preset(0);
      }
    }),
    [sel, S] = useState(0),
    [playing, play] = useState(true),
    [repeat, R] = useState(true),
    [speed, V] = useState(1),
    [zoom, Z] = useState(1),
    [grid, G] = useState(true),
    [quality, Q] = useState(2),
    [tool, T] = useState(0),
    [full, F] = useState(false),
    [search, H] = useState(false),
    [query, U] = useState(""),
    [fold, D] = useState(false),
    [modal, M] = useState(""),
    [text, A] = useState(""),
    [notice, N] = useState(""),
    [popup, B] = useState({ name: "", x: 0, y: 0, index: 0 }),
    [wide, L] = useState(false);
  const past = useRef<Project[]>([]),
    future = useRef<Project[]>([]),
    clip = useRef<Layer | null>(null),
    clock = useRef(1.6),
    canvas = useRef<HTMLCanvasElement>(null),
    head = useRef<HTMLDivElement>(null),
    readout = useRef<HTMLSpanElement>(null),
    stats = useRef<HTMLSpanElement>(null),
    file = useRef<HTMLInputElement>(null),
    timer = useRef(0),
    drag = useRef<{ x: number; y: number; l: Layer } | null>(null),
    moving = useRef(-1),
    group = useRef(false),
    gesturing = useRef(false);
  const layers = p.layers,
    l = layers[sel],
    len = lengthOf(p),
    close = () => B({ ...popup, name: "" }),
    toast = (s: string) => {
      N(s);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => N(""), 2200);
    };
  function commit(next: Project, s = sel) {
    if (!group.current) {
      past.current.push(p);
      if (past.current.length > 80) past.current.shift();
    }
    if (gesturing.current) group.current = true;
    future.current = [];
    P(next);
    S(clamp(s, 0, Math.max(0, next.layers.length - 1)));
  }
  function history(redo = false) {
    const src = redo ? future : past,
      dst = redo ? past : future,
      v = src.current.pop();
    if (v) {
      dst.current.push(p);
      P(v);
      S(Math.max(0, Math.min(sel, v.layers.length - 1)));
    }
  }
  function load(v: Project) {
    commit(v, 0);
    clock.current = Math.min(lengthOf(v) * 0.35, 1.6);
    play(true);
    R(v.layers.some((x) => x.loop) || !v.layers.length);
    M("");
    D(false);
  }
  function update(data: Partial<Layer>, i = sel) {
    if (
      !layers[i] ||
      (layers[i].locked &&
        data.locked === undefined &&
        data.visible === undefined)
    )
      return;
    commit({
      ...p,
      layers: layers.map((a, b) => (b === i ? { ...a, ...data } : a)),
    });
  }
  function add(v: Layer) {
    if (layers.length >= 32) return toast("Не более 32 слоёв");
    commit({ ...p, layers: [...layers, v] }, layers.length);
    D(false);
    play(true);
  }
  function remove(i = sel) {
    if (layers[i] && !layers[i].locked)
      commit({ ...p, layers: layers.filter((_, j) => i !== j) }, i);
  }
  function move(i: number, j: number) {
    if (i < 0 || j < 0 || j >= layers.length || i === j) return;
    const arr = [...layers];
    arr.splice(j, 0, ...arr.splice(i, 1));
    commit({ ...p, layers: arr }, j);
  }
  function dialog(name: string, value = "") {
    M(name);
    A(value);
  }
  function save() {
    try {
      localStorage.setItem("Aether:" + p.name, JSON.stringify(p));
      toast("Проект сохранён в браузере");
    } catch {
      toast("Не удалось сохранить проект");
    }
  }
  function exportJSON() {
    download(
      "data:application/json;charset=utf-8," +
        encodeURIComponent(JSON.stringify(p, null, 2)),
      p.name + ".json",
    );
  }
  function menu(name: string, e: React.MouseEvent, index = sel) {
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    B({
      name,
      index,
      x: clamp(
        e.type === "contextmenu" ? e.clientX : r.left,
        5,
        innerWidth - 244,
      ),
      y: Math.max(
        6,
        Math.min(
          e.type === "contextmenu" ? e.clientY : r.bottom + 5,
          innerHeight - (name === "add" ? 405 : 340),
        ),
      ),
    });
  }
  function toggle() {
    if (clock.current >= len) clock.current = 0;
    play(!playing);
  }
  useEffect(() => {
    try {
      localStorage.draft = JSON.stringify(p);
    } catch {}
  }, [p]);
  useEffect(() => {
    let last = performance.now(),
      start = last,
      frames = 0,
      id = 0;
    let previous = "";
    function tick(now: number) {
      let t = clock.current;
      if (playing) t += Math.min(0.3, (now - last) / 1000) * speed;
      last = now;
      if (t >= len) {
        if (playing && repeat) t %= len;
        else {
          t = len;
          if (playing) play(false);
        }
      }
      clock.current = t;
      const surface = canvas.current!;
      const frameKey = `${t} ${surface.clientWidth} ${surface.clientHeight}`;
      if (!playing && frameKey === previous && now - start < 1500) {
        id = requestAnimationFrame(tick);
        return;
      }
      previous = frameKey;
      const count = draw(surface, p, t, zoom, grid, quality);
      if (head.current) head.current.style.left = `${(100 * t) / len}%`;
      if (readout.current) readout.current.textContent = t.toFixed(2);
      frames++;
      if (now - start > 500 && stats.current) {
        stats.current.textContent = `${Math.round((frames * 1000) / (now - start))} FPS     •     ${count} частиц`;
        start = now;
        frames = 0;
      }
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [p, playing, speed, zoom, grid, quality, repeat, len]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        close();
        M("");
        F(false);
        return;
      }
      if (
        modal ||
        /INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName)
      )
        return;
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && ["KeyS", "KeyZ", "KeyY", "KeyD", "KeyO"].includes(e.code)) {
        e.preventDefault();
        if (e.code === "KeyS") save();
        else if (e.code === "KeyO") file.current?.click();
        else if (e.code === "KeyD") {
          if (l) add({ ...l, name: l.name + " 2" });
        } else history(e.shiftKey || e.code === "KeyY");
      } else if (e.code === "Space") {
        e.preventDefault();
        toggle();
      } else if (e.code === "Delete") remove();
      else if (e.code === "Home") clock.current = 0;
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function btn(
    icon: ReactNode,
    title: string,
    action: (e: React.MouseEvent<HTMLButtonElement>) => void,
    cls = "",
    disabled = false,
  ) {
    return (
      <button
        title={title}
        aria-label={title}
        onClick={action}
        className={cls}
        disabled={disabled}
      >
        {icon}
      </button>
    );
  }
  const item = (
      icon: ReactNode,
      title: string,
      fn: () => void,
      disabled = false,
    ) => (
      <button
        disabled={disabled}
        key={title}
        onClick={() => {
          close();
          fn();
        }}
      >
        {icon}
        {title}
      </button>
    ),
    a = layers[popup.index],
    i = popup.index;
  const library = names
    .map((name, j) => ({ name, j }))
    .filter((x) => x.name.toLowerCase().includes(query.toLowerCase()))
    .map(({ name, j }) => (
      <button
        key={j}
        className={"tile " + (p.name === name ? "chosen" : "")}
        title={name + " · " + lengthOf(preset(j)) + " с · " + descriptions[j]}
        onClick={() => load(preset(j))}
      >
        <div
          style={{
            backgroundPosition: `${(j % 5) * 25}% ${Math.floor((j % 25) / 5) * 25}%`,
            filter: j === 25 ? "hue-rotate(90deg)" : "",
          }}
        />
        {name}
      </button>
    ));
  return (
    <main
      className={full ? "full" : ""}
      onPointerDown={(e) => {
        if (!(e.target as HTMLElement).closest(".popup")) close();
        group.current = false;
        gesturing.current = !!(e.target as HTMLElement).closest(
          "input[type=range],.curve,canvas",
        );
      }}
      onPointerUp={() => {
        group.current = false;
        gesturing.current = false;
      }}
    >
      <header>
        <strong>
          <svg viewBox="0 0 36 36" width="34" height="34">
            <path fill="#9669ff" d="M18 1 35 31 25 26 18 13 10 27 1 31Z" />
            <path fill="#c4adff" d="M18 18 24 29 18 34 12 29Z" />
          </svg>
          Aether <b>VFX</b>
        </strong>
        <button onClick={(e) => menu("file", e)}>
          Проект <ChevronDown />
        </button>
        <em />
        {btn(
          <Undo2 />,
          "Отменить · Ctrl+Z",
          () => history(),
          "muted",
          !past.current.length,
        )}
        {btn(
          <Redo2 />,
          "Повторить · Ctrl+Y",
          () => history(true),
          "muted",
          !future.current.length,
        )}
        <button
          className="project"
          onClick={() => dialog("Название проекта", p.name)}
        >
          {p.name}
          <Pencil />
        </button>
        {btn(<CircleHelp />, "Справка и установка", () => M("Справка"), "help")}
        <em />
        {btn(
          <>
            <Save />
            Сохранить
          </>,
          "Сохранить в браузере · Ctrl+S",
          save,
          "outline",
        )}
        {btn(
          <>
            <Download />
            Экспорт
            <ChevronDown />
          </>,
          "Экспорт",
          (e) => menu("export", e),
          "primary",
        )}
      </header>
      <aside className="left">
        <div className="heading">
          <Layers3 />
          Слои <small>{layers.length}</small>
          <i />
          {btn(<Plus />, "Новый слой", (e) => menu("add", e))}
        </div>
        <div className="tree scroll">
          <button className="root" onClick={() => D(!fold)}>
            {fold ? <ChevronRight /> : <ChevronDown />}
            <Box />
            <b>{p.name}</b>
          </button>
          {!fold &&
            layers.map((v, j) => {
              const Icon = icons[v.kind];
              return (
                <div
                  key={j}
                  draggable
                  onDragStart={() => (moving.current = j)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => move(moving.current, j)}
                  className={
                    "layer " +
                    (sel === j ? "selected " : "") +
                    (v.visible ? "" : "hiddenLayer")
                  }
                  onClick={() => S(j)}
                  onDoubleClick={() => {
                    S(j);
                    dialog("Название слоя", v.name);
                  }}
                  onContextMenu={(e) => {
                    S(j);
                    menu("layer", e, j);
                  }}
                >
                  <Icon color={v.color} />
                  <span>{v.name}</span>
                  {btn(v.visible ? <Eye /> : <EyeOff />, "Видимость", (e) => {
                    e.stopPropagation();
                    update({ visible: !v.visible }, j);
                  })}
                  {btn(
                    v.locked ? <LockKeyhole /> : <LockKeyholeOpen />,
                    "Блокировка",
                    (e) => {
                      e.stopPropagation();
                      update({ locked: !v.locked }, j);
                    },
                  )}
                </div>
              );
            })}
          <button className="add" onClick={(e) => menu("add", e)}>
            <Plus />
            Добавить слой
          </button>
        </div>
        <div className="heading presets">
          <Library />
          Пресеты
          <i />
          {btn(<Search />, "Поиск", () => {
            H(!search);
            U("");
          })}
          {btn(<Maximize />, "Вся библиотека", () => M("Библиотека пресетов"))}
        </div>
        {search && (
          <input
            className="search"
            placeholder="Поиск пресета"
            value={query}
            autoFocus
            onChange={(e) => U(e.target.value)}
          />
        )}
        <div className="tiles scroll">
          {library.length ? library : <p>Ничего не найдено</p>}
        </div>
      </aside>
      <article>
        <div className="stage">
          <canvas
            ref={canvas}
            style={{ cursor: ["default", "move", "grab", "nwse-resize"][tool] }}
            onWheel={(e) => Z(clamp(zoom - e.deltaY * 0.001, 0.3, 3))}
            onPointerDown={(e) => {
              if (l && tool) {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { x: e.clientX, y: e.clientY, l };
              }
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerMove={(e) => {
              const g = drag.current;
              if (!g || !e.buttons) return;
              const x = e.clientX - g.x,
                y = e.clientY - g.y,
                r =
                  Math.min(
                    e.currentTarget.clientHeight * 0.252,
                    e.currentTarget.clientWidth * 0.225,
                  ) * zoom;
              update(
                tool === 1
                  ? {
                      x: +clamp(g.l.x + x / r, -4, 4).toFixed(2),
                      y: +clamp(g.l.y - y / r, -4, 4).toFixed(2),
                    }
                  : tool === 2
                    ? { rotation: Math.round(g.l.rotation + x + 720) % 360 }
                    : {
                        size: +clamp(g.l.size + (x - y) / 120, 0.05, 3).toFixed(
                          2,
                        ),
                      },
              );
            }}
          />
          <div className="bar tools">
            {[MousePointer2, Move, RotateCw, Scaling].map((Icon, j) => (
              <button
                key={j}
                className={tool === j ? "on" : ""}
                title={
                  ["Указатель", "Перемещение", "Поворот", "Масштаб слоя"][j]
                }
                onClick={() => T(j)}
              >
                <Icon />
              </button>
            ))}
          </div>
          <div className="bar view">
            {btn(<Grid2x2 />, "Сетка", () => G(!grid), grid ? "tint" : "")}
            {btn(<Settings2 />, "Качество предпросмотра", (e) =>
              menu("quality", e),
            )}
            {btn(
              full ? <Minimize /> : <Maximize />,
              "Во весь экран · Esc",
              () => F(!full),
            )}
          </div>
          <svg className="axis" viewBox="0 0 76 76">
            {[
              ["#58d69c", 34, 14, "Y"],
              ["#fa6576", 63, 51, "X"],
              ["#608afa", 13, 59, "Z"],
            ].map(([color, x, y, label]) => (
              <g key={label} fill={String(color)}>
                <line
                  x1="34"
                  y1="43"
                  x2={x}
                  y2={y}
                  stroke={String(color)}
                  strokeWidth="2"
                />
                <circle cx={x} cy={y} r="8" />
                <text
                  x={x}
                  y={+y + 3.5}
                  fontSize="10"
                  fontWeight="bold"
                  fill="#131421"
                  textAnchor="middle"
                >
                  {label}
                </text>
              </g>
            ))}
            <circle cx="34" cy="43" r="4" fill="white" />
          </svg>
          <button className="bar zoom" onClick={(e) => menu("zoom", e)}>
            {Math.round(zoom * 100)}% <ChevronDown />
          </button>
          {!layers.length && (
            <button className="empty primary" onClick={(e) => menu("add", e)}>
              <Plus />
              Добавить первый слой
            </button>
          )}
        </div>
        <div className={"timeline " + (wide ? "tall" : "")}>
          <div className="transport">
            <button title="Размер таймлайна" onClick={() => L(!wide)}>
              <Clock3 />
              Таймлайн
            </button>
            <div>
              {btn(<SkipBack />, "В начало", () => (clock.current = 0))}
              {btn(
                playing ? (
                  <Pause fill="currentColor" />
                ) : (
                  <Play fill="currentColor" />
                ),
                "Пуск / Пауза · Пробел",
                toggle,
                "primary play",
              )}
              {btn(<SkipForward />, "В конец", () => {
                play(false);
                clock.current = len;
              })}
              {btn(
                <Repeat2 />,
                "Повтор",
                () => R(!repeat),
                repeat ? "tint" : "",
              )}
              <button onClick={(e) => menu("speed", e)}>
                {speed}× <ChevronDown />
              </button>
            </div>
            <div className="time">
              <span ref={readout} /> / {len.toFixed(2)} с
            </div>
          </div>
          <div className="tracks scroll">
            <div className="labels">
              <div />
              {layers.map((v, j) => (
                <button key={j} onClick={() => S(j)}>
                  <u style={{ background: v.color }} />
                  {v.name}
                </button>
              ))}
            </div>
            <div
              className="lanes"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                clock.current =
                  clamp(
                    (e.clientX - e.currentTarget.getBoundingClientRect().left) /
                      e.currentTarget.clientWidth,
                    0,
                    1,
                  ) * len;
                play(false);
              }}
              onPointerMove={(e) => {
                if (e.buttons)
                  clock.current =
                    clamp(
                      (e.clientX -
                        e.currentTarget.getBoundingClientRect().left) /
                        e.currentTarget.clientWidth,
                      0,
                      1,
                    ) * len;
              }}
            >
              <div className="ticks">
                {Array.from({ length: 6 }, (_, j) => (
                  <span key={j}>{+((j * len) / 5).toFixed(2)}с</span>
                ))}
              </div>
              {layers.map((v, j) => (
                <div className="lane" key={j} onClick={() => S(j)}>
                  <div
                    style={{
                      marginLeft: (v.delay / len) * 100 + "%",
                      width: (v.duration / len) * 100 + "%",
                      background: v.color + (v.visible ? "66" : "17"),
                      borderColor: v.color + "ba",
                    }}
                  />
                </div>
              ))}
              <div ref={head} className="head" />
            </div>
          </div>
        </div>
      </article>
      <Inspector l={l} update={update} menu={(e) => menu("layer", e)} />
      <footer>
        <u />
        Веб-превью
        <em />
        <span>HS2 Studio NEO V2</span>
        <i />
        {layers.reduce((s, a) => s + a.rate * a.life, 0) > 4000 && (
          <strong>Высокая нагрузка</strong>
        )}
        <Activity />
        <span ref={stats} />
        <em />
        Aether VFX 1.0
      </footer>
      {popup.name && (
        <div className="popup" style={{ left: popup.x, top: popup.y }}>
          {popup.name === "file" ? (
            <>
              {item(<FilePlus />, "Новый проект", () =>
                dialog("Новый проект", "Новый эффект"),
              )}
              {item(<FolderOpen />, "Открыть файл", () =>
                file.current?.click(),
              )}
              {item(<Library />, "Мои проекты", () => M("Мои проекты"))}
              {item(<Save />, "Сохранить", save)}
              {item(<Pencil />, "Переименовать", () =>
                dialog("Название проекта", p.name),
              )}
              {item(<CircleHelp />, "Справка", () => M("Справка"))}
            </>
          ) : popup.name === "export" ? (
            <>
              {item(<FileJson />, "Проект HS2 · JSON", exportJSON)}
              {item(<ImageDown />, "Кадр · PNG", () =>
                download(canvas.current!.toDataURL(), p.name + ".png"),
              )}
              {item(<Download />, "Исходники и сборка", () =>
                download("./Aether.zip", "Aether.zip"),
              )}
            </>
          ) : popup.name === "add" ? (
            types.map((n, j) => {
              const Icon = icons[j];
              return item(<Icon />, n, () => add(layer(j)));
            })
          ) : popup.name === "layer" && a ? (
            <>
              {item(
                <Pencil />,
                "Переименовать",
                () => dialog("Название слоя", a.name),
                a.locked,
              )}
              {item(<Copy />, "Дублировать", () =>
                add({ ...a, name: a.name + " 2" }),
              )}
              {item(<Settings2 />, "Копировать настройки", () => {
                clip.current = a;
                toast("Настройки скопированы");
              })}
              {item(
                <ClipboardPaste />,
                "Вставить настройки",
                () =>
                  update({ ...clip.current!, name: a.name, locked: false }, i),
                !clip.current || a.locked,
              )}
              {item(<ArrowUp />, "Выше", () => move(i, i - 1), !i)}
              {item(
                <ArrowDown />,
                "Ниже",
                () => move(i, i + 1),
                i === layers.length - 1,
              )}
              {item(
                <RefreshCcw />,
                "Синхронизировать",
                () => update({ delay: 0, duration: len }),
                a.locked,
              )}
              {item(<Trash2 />, "Удалить", () => remove(i), a.locked)}
            </>
          ) : popup.name === "quality" ? (
            [1, 2].map((q) =>
              item(
                q === quality ? <Check /> : null,
                q === 1 ? "Экономный" : "Высокий",
                () => Q(q),
              ),
            )
          ) : (
            (popup.name === "zoom"
              ? [0.5, 0.75, 1, 1.25, 1.5, 2]
              : [0.25, 0.5, 1, 1.5, 2]
            ).map((n) =>
              item(null, popup.name === "zoom" ? `${n * 100}%` : n + "×", () =>
                popup.name === "zoom" ? Z(n) : V(n),
              ),
            )
          )}
        </div>
      )}
      <input
        type="file"
        hidden
        accept=".json"
        ref={file}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f)
            try {
              load(parse(await f.text()));
            } catch {
              toast("Не удалось открыть JSON версии 1");
            }
        }}
      />
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) M("");
          }}
        >
          <div className={"dialog " + (modal.startsWith("Биб") ? "big" : "")}>
            <div className="heading">
              {modal}
              <i />
              {btn(<X />, "Закрыть", () => M(""))}
            </div>
            {modal === "Справка" ? (
              <>
                <p>
                  Создайте проект в меню «Проект» или откройте пресет. Правый
                  клик по слою — действия. Выберите инструмент слева вверху и
                  тяните на холсте. Колесо — масштаб, пробел — пауза, Home — в
                  начало, Ctrl+Z / Y — история.
                </p>
                <p>
                  Сохранение работает в этом браузере. Для переноса используйте
                  «Экспорт → Проект HS2». Превью — стилизация, не Unity. Для
                  Studio требуется локальная сборка экспериментального плагина.
                  Инструкция и тесты — в архиве.
                </p>
                <a href="./Aether.zip" download>
                  Скачать проект, плагин в исходниках и руководство
                </a>
              </>
            ) : modal === "Мои проекты" ? (
              <div className="saved">
                {Object.keys(localStorage)
                  .filter((k) => k.startsWith("Aether:"))
                  .map((k) => (
                    <button
                      key={k}
                      onClick={() => load(parse(localStorage[k]))}
                    >
                      <Box />
                      {k.slice(7)}
                    </button>
                  ))}
                <p>Здесь отображаются сохранения этого браузера.</p>
              </div>
            ) : modal.startsWith("Биб") ? (
              <div className="tiles">{library}</div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!text.trim()) return;
                  if (modal === "Новый проект")
                    load({ version: 1, name: text, layers: [] });
                  else if (modal === "Название слоя") update({ name: text });
                  else commit({ ...p, name: text });
                  M("");
                }}
              >
                <input
                  autoFocus
                  onFocus={(e) => e.target.select()}
                  value={text}
                  onChange={(e) => A(e.target.value)}
                  maxLength={60}
                />
                <button className="primary">Готово</button>
              </form>
            )}
          </div>
        </div>
      )}
      {notice && <div className="toast">{notice}</div>}
    </main>
  );
}
export default App;
