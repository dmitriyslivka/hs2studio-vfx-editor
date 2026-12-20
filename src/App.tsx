import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowDownToLine,
  Box,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDashed,
  CircleDot,
  Clipboard,
  Copy,
  Ellipsis,
  Eye,
  EyeOff,
  FileJson,
  FilePlus2,
  FolderOpen,
  Focus,
  Grid2X2,
  Grid3x3,
  GripVertical,
  Hand,
  Layers3,
  Library,
  Lightbulb,
  Lock,
  LockOpen,
  Maximize,
  Minimize,
  MousePointer2,
  Move,
  Orbit,
  Pause,
  Pencil,
  Play,
  Plus,
  Redo2,
  Repeat2,
  Rotate3D,
  Save,
  Scaling,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
  Globe,
  Clock3,
  Settings2,
  Wind,
  Download,
  type LucideIcon,
} from "lucide-react";
import { Vector3 } from "three";
import { createScene, type Tool } from "./scene";
import Inspector from "./Inspector";
import {
  example,
  layer,
  lengthOf,
  names,
  parse,
  preset,
  project,
  types,
  type Layer,
  type Project,
} from "./model";
const key = "aether-2:",
  draft = key + "draft",
  saved = key + "saved:";
function boot() {
  try {
    return parse(localStorage.getItem(draft) ?? "");
  } catch {
    return example();
  }
}
function icon(l: Layer) {
  return l.kind === 10
    ? l.meshType === 1
      ? Orbit
      : l.meshType === 0
        ? CircleDashed
        : Box
    : l.kind === 4
      ? Lightbulb
      : l.kind === 11
        ? Box
        : l.kind === 7
          ? Wind
          : l.kind === 0
            ? Sparkles
            : CircleDot;
}
function Button({
  title,
  action,
  active,
  icon: Icon,
  children,
  disabled,
  cls = "",
}: {
  title: string;
  action: () => void;
  active?: boolean;
  icon: LucideIcon;
  children?: ReactNode;
  disabled?: boolean;
  cls?: string;
}) {
  return (
    <button
      title={title}
      aria-label={title}
      disabled={disabled}
      className={cls + (active ? " active" : "")}
      onClick={action}
    >
      <Icon />
      {children}
    </button>
  );
}
const views = ["Перспектива", "Спереди", "Сверху", "Сбоку"],
  tools: [Tool, LucideIcon, string][] = [
    ["select", MousePointer2, "Выбор"],
    ["translate", Move, "Перемещение"],
    ["rotate", Rotate3D, "Вращение"],
    ["scale", Scaling, "Масштаб"],
    ["pan", Hand, "Панорама"],
  ];
const cards = ["Портал", "Огненный вихрь", "Кристаллы", "Печать"];
export default function App() {
  const [p, setP] = useState(boot),
    [idx, setI] = useState(0),
    [menu, setM] = useState(""),
    [tool, setTool] = useState<Tool>("select"),
    [grid, toggleGrid] = useState(true),
    [full, toggleFull] = useState(false),
    [local, toggleLocal] = useState(false),
    [view, setView] = useState(views[0]),
    [msg, message] = useState(""),
    [playing, play] = useState(false),
    [repeat, loop] = useState(true),
    [speed, tempo] = useState(1),
    [time, setTime] = useState(2.4),
    [zoom, setZoom] = useState(1),
    [stats, setStats] = useState({ fps: 0, count: 0 }),
    [gpu, setGpu] = useState(true),
    [clip, copy] = useState<Layer>(),
    [mobile, setMobile] = useState("scene");
  const canvas = useRef<HTMLCanvasElement>(null),
    scene = useRef<ReturnType<typeof createScene> | null>(null),
    undo = useRef<Project[]>([]),
    redo = useRef<Project[]>([]),
    drag = useRef(0),
    timer = useRef(0),
    axis = useRef<SVGSVGElement>(null),
    input = useRef<HTMLInputElement>(null),
    last = useRef({ key: "", time: 0 }),
    name = useRef<HTMLInputElement>(null);
  const l = p.layers[idx],
    duration = lengthOf(p),
    dialog = ["library", "saved", "new", "settings", "rename", "add"].includes(
      menu,
    );
  const live = useRef({ time, playing, speed, repeat, duration, patch });
  live.current = { time, playing, speed, repeat, duration, patch };
  function notify(s: string) {
    message(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => message(""), 3500);
  }
  function commit(next: Project, i = idx, k = "") {
    if (next.layers.length > 32) return notify("Не более 32 слоёв");
    const at = performance.now();
    if (!k || last.current.key !== k || at - last.current.time > 500) {
      undo.current.push(p);
      if (undo.current.length > 80) undo.current.shift();
    }
    last.current = { key: k, time: at };
    redo.current = [];
    setP(next);
    setI(Math.max(0, Math.min(i, next.layers.length - 1)));
    setM("");
  }
  function history(back = true) {
    const a = back ? undo : redo,
      b = back ? redo : undo,
      v = a.current.pop();
    if (v) {
      last.current.key = "";
      b.current.push(p);
      setP(v);
      setI(Math.max(0, Math.min(idx, v.layers.length - 1)));
    }
    setM("");
  }
  function patch(d: Partial<Layer>, i = idx) {
    const old = p.layers[i];
    if (
      !old ||
      (old.locked && d.locked === undefined && d.visible === undefined)
    )
      return;
    if (d.parent === 0) d.trigger = 0;
    commit(
      { ...p, layers: p.layers.map((v, j) => (i === j ? { ...v, ...d } : v)) },
      idx,
      i + Object.keys(d).join(),
    );
  }
  function remove() {
    if (!l || l.locked) return;
    const layers = p.layers
      .filter((_, i) => i !== idx)
      .map((v) =>
        v.parent === idx + 1
          ? { ...v, parent: 0, trigger: 0 }
          : v.parent > idx + 1
            ? { ...v, parent: v.parent - 1 }
            : v,
      );
    commit({ ...p, layers });
  }
  function move(to: number) {
    const layers = p.layers.slice();
    layers.splice(to, 0, ...layers.splice(drag.current, 1));
    const next = layers.map((v) =>
      v.parent
        ? { ...v, parent: layers.indexOf(p.layers[v.parent - 1]) + 1 }
        : v,
    );
    if (next.some((v, i) => v.parent > i))
      return notify("Родитель должен быть выше дочернего слоя");
    commit({ ...p, layers: next }, to);
  }
  function append(v: Layer) {
    commit({ ...p, layers: [...p.layers, v] }, p.layers.length);
    setMobile("inspector");
  }
  function duplicate() {
    if (l) append({ ...l, name: l.name + " · копия", locked: false });
  }
  function load(v: Project) {
    commit(v, 0);
    play(false);
    setTime(Math.min(2.4, lengthOf(v) * 0.48));
    setMobile("scene");
    chooseView(views[0]);
    setTool("select");
  }
  function save() {
    try {
      parse(JSON.stringify(p));
      localStorage.setItem(saved + p.name, JSON.stringify(p));
      notify("Сохранено в «Мои проекты»");
    } catch (e) {
      notify(String(e));
    }
    setM("");
  }
  function exportFile(png = false) {
    try {
      const a = document.createElement("a");
      a.download = p.name + (png ? ".png" : ".json");
      a.href = png
        ? canvas.current!.toDataURL()
        : URL.createObjectURL(
            new Blob([JSON.stringify(parse(JSON.stringify(p)), null, 2)], {
              type: "application/json",
            }),
          );
      a.click();
      if (!png) setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) {
      notify(String(e));
    }
    setM("");
  }
  function seek(t: number) {
    play(false);
    setTime(Math.max(0, Math.min(duration, t)));
  }
  function toggle() {
    if (!playing && time >= duration) setTime(0);
    play(!playing);
  }
  function chooseView(s: string) {
    setView(s);
    scene.current?.view(s);
    setM("");
  }
  function popup(s: string) {
    setM(menu === s ? "" : s);
  }
  useEffect(() => {
    const sc = createScene(canvas.current!, setI, (d) => live.current.patch(d));
    scene.current = sc;
    setGpu(sc.webgl);
    let id = 0,
      frames = 0,
      was = performance.now(),
      then = was;
    function tick(now: number) {
      const state = live.current;
      let t = state.time;
      if (state.playing) {
        t += Math.min(0.1, (now - then) / 1000) * state.speed;
        if (t >= state.duration) {
          if (state.repeat) t %= state.duration;
          else {
            t = state.duration;
            play(false);
          }
        }
        setTime(t);
      }
      then = now;
      const { q, count } = sc.frame(t);
      const inv = q.clone().invert();
      [
        new Vector3(1, 0, 0),
        new Vector3(0, 1, 0),
        new Vector3(-0.62, 0, 1),
      ].forEach((v, i) => {
        const g = axis.current?.children[i];
        if (!g) return;
        v.applyQuaternion(inv);
        const x = 39 + v.x * 27,
          y = 38 - v.y * 27;
        g.children[0].setAttribute("x2", String(x));
        g.children[0].setAttribute("y2", String(y));
        g.children[1].setAttribute("transform", `translate(${x},${y})`);
      });
      frames++;
      if (now - was > 600) {
        setStats({ count, fps: Math.round((frames * 1000) / (now - was)) });
        was = now;
        frames = 0;
      }
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      sc.dispose();
    };
  }, []);
  useEffect(() => {
    try {
      scene.current?.build(p);
      localStorage.setItem(draft, JSON.stringify(p));
    } catch (e) {
      notify(String(e));
    }
    setTime((v) => Math.min(v, lengthOf(p)));
  }, [p]);
  useEffect(() => {
    scene.current?.configure(l?.locked ? -1 : idx, tool, grid, local);
  }, [idx, p, tool, grid, local, l]);
  useEffect(() => {
    function keypress(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setM("");
        toggleFull(false);
      }
      if ((e.target as HTMLElement).matches("input,select,textarea") || dialog)
        return;
      if (e.ctrlKey || e.metaKey) {
        const fn = (
          {
            z: () => history(!e.shiftKey),
            y: () => history(false),
            d: duplicate,
            s: save,
            o: () => input.current?.click(),
          } as Record<string, () => void>
        )[e.key.toLowerCase()];
        if (fn) {
          e.preventDefault();
          fn();
        }
      } else if (e.code === "Space") {
        e.preventDefault();
        toggle();
      } else if (e.key === "Delete") remove();
      else if (e.key === "Home") seek(0);
    }
    window.addEventListener("keydown", keypress);
    return () => window.removeEventListener("keydown", keypress);
  });
  const act = (title: string, I: LucideIcon, fn: () => void) => (
    <Button title={title} icon={I} action={fn}>
      {title}
    </Button>
  );
  const gallery = (
    <div className="gallery">
      {cards.map((v, i) => (
        <button
          key={v}
          style={{
            backgroundPosition: `${(i % 2) * 100}% ${Math.floor(i / 2) * 100}%`,
          }}
          onClick={() => load(example(i + 1))}
        >
          <span>{v}</span>
        </button>
      ))}
    </div>
  );
  const layerActions = (
    <div className="popup">
      {act("Дублировать", Copy, duplicate)}
      {act("Копировать параметры", Clipboard, () => {
        copy(l);
        setM("");
      })}
      {clip &&
        !l?.locked &&
        act("Вставить параметры", Clipboard, () =>
          patch({ ...clip, name: l.name, parent: l.parent, locked: false }),
        )}
      {act("Удалить слой", Trash2, remove)}
    </div>
  );
  const timeline = (
    <div className="timeline">
      <div className="transport">
        <div className="timelineTitle">
          <Clock3 />
          Таймлайн
        </div>
        <div className="transportCenter">
          <Button icon={SkipBack} title="В начало" action={() => seek(0)} />
          <Button
            icon={playing ? Pause : Play}
            cls="play"
            title={playing ? "Пауза" : "Пуск"}
            action={toggle}
          />
          <Button icon={Square} title="Стоп" action={() => seek(0)} />
          <Button
            icon={SkipForward}
            title="В конец"
            action={() => seek(duration)}
          />
          <Button
            icon={Repeat2}
            title="Повтор"
            active={repeat}
            action={() => loop(!repeat)}
          />
          <div className="time">
            <strong>{time.toFixed(2)}</strong> / {duration.toFixed(2)} с
          </div>
          <select value={speed} onChange={(e) => tempo(+e.target.value)}>
            {[0.25, 0.5, 1, 1.5, 2].map((x) => (
              <option key={x} value={x}>
                {x}×
              </option>
            ))}
          </select>
        </div>
        <div className="zoom">
          <Button
            title="Уменьшить шкалу"
            icon={ZoomOut}
            action={() => setZoom(Math.max(1, zoom - 0.5))}
          />
          <input
            aria-label="Масштаб шкалы"
            type="range"
            min={1}
            max={4}
            step={0.5}
            value={zoom}
            onChange={(e) => setZoom(+e.target.value)}
          />
          <Button
            title="Увеличить шкалу"
            icon={ZoomIn}
            action={() => setZoom(Math.min(4, zoom + 0.5))}
          />
        </div>
      </div>
      <div className="trackscroll">
        <div
          className="tracks"
          style={{ width: `calc(${zoom * 100}% - ${zoom - 1} * var(--left))` }}
        >
          <div className="labels">
            <div className="rulerName">
              Слои <span>{p.layers.length}</span>
            </div>
            {p.layers.map((v, i) => {
              const I = icon(v);
              return (
                <button
                  key={i}
                  onClick={() => setI(i)}
                  className={idx === i ? "focus" : ""}
                >
                  <I style={{ color: v.color }} />
                  {v.name}
                </button>
              );
            })}
          </div>
          <div
            className="bars"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const r = e.currentTarget.getBoundingClientRect();
              seek(((e.clientX - r.left) / r.width) * duration);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                const r = e.currentTarget.getBoundingClientRect();
                seek(((e.clientX - r.left) / r.width) * duration);
              }
            }}
          >
            <div className="ruler">
              {Array.from({ length: 11 }, (_, i) => (
                <span key={i}>{+((duration * i) / 10).toFixed(2)}с</span>
              ))}
            </div>
            {p.layers.map((v, i) => (
              <div key={i} className="lane" onPointerDown={() => setI(i)}>
                <div
                  style={{
                    marginLeft: `${(100 * v.delay) / duration}%`,
                    width: `${(100 * v.duration) / duration}%`,
                    color: v.color,
                    opacity: v.visible ? 1 : 0.2,
                  }}
                >
                  <b />
                  <b />
                </div>
              </div>
            ))}
            <div
              className="needle"
              style={{ left: `${(100 * time) / duration}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
  return (
    <main
      className={(full ? "full " : "") + mobile}
      onPointerDown={(e) => {
        if (
          menu &&
          !dialog &&
          !(e.target as HTMLElement).closest(".anchor,.popup")
        )
          setM("");
      }}
    >
      <header>
        <div className="brand">
          <svg viewBox="0 0 36 34">
            <path
              fill="#57edd1"
              d="M18 1 1 32h7L18 13l6 11h-9l-3 6h15l1 2h7z"
            />
            <path fill="#1a9a98" d="M15 24h9l3 6H12z" />
          </svg>
          Aether <strong>VFX</strong>
        </div>
        <div className="anchor">
          <button className="projectBtn" onClick={() => popup("project")}>
            <FolderOpen />
            Проект
            <ChevronDown />
          </button>
          {menu === "project" && (
            <div className="popup">
              {act("Новый проект", FilePlus2, () => setM("new"))}
              {act("Мои проекты", FolderOpen, () => setM("saved"))}
              {act("Импорт JSON", Upload, () => {
                input.current?.click();
                setM("");
              })}
              {act("Библиотека", Library, () => setM("library"))}
              {act("Настройки", Settings2, () => setM("settings"))}
            </div>
          )}
        </div>
        <input
          ref={input}
          hidden
          type="file"
          accept=".json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f)
              try {
                load(parse(await f.text()));
              } catch (e) {
                notify(String(e));
              }
          }}
        />
        <div className="separator" />
        <button className="title" onClick={() => setM("rename")}>
          {p.name}
          <Pencil />
        </button>
        <div className="spacer" />
        <div className="history">
          <Button
            title="Отменить (Ctrl+Z)"
            icon={Undo2}
            disabled={!undo.current.length}
            action={() => history()}
          />
          <Button
            title="Повторить (Ctrl+Y)"
            icon={Redo2}
            disabled={!redo.current.length}
            action={() => history(false)}
          />
        </div>
        <div className="separator" />
        <Button cls="save" title="Сохранить" icon={Save} action={save}>
          <span>Сохранить</span>
        </Button>
        <div className="anchor">
          <Button
            cls="primary"
            title="Экспорт"
            icon={ArrowDownToLine}
            action={() => popup("export")}
          >
            Экспорт
            <ChevronDown />
          </Button>
          {menu === "export" && (
            <div className="popup right">
              {act("Studio · JSON", FileJson, () => exportFile())}
              {act("Снимок PNG", Camera, () => exportFile(true))}
              <a href="./Aether-source.zip" download>
                <Download />
                Исходники + Studio
              </a>
            </div>
          )}
        </div>
      </header>
      <nav>
        {["Слои", "Сцена", "Инспектор"].map((v, i) => (
          <button
            key={v}
            className={
              mobile === ["layers", "scene", "inspector"][i] ? "active" : ""
            }
            onClick={() => setMobile(["layers", "scene", "inspector"][i])}
          >
            {v}
          </button>
        ))}
      </nav>
      <aside className="left">
        <div className="panelTitle">
          <Layers3 />
          Слои<span className="badge">{p.layers.length}</span>
          <div className="spacer" />
          <Button
            icon={Plus}
            title="Добавить слой"
            cls="add"
            action={() => setM("add")}
          />
        </div>
        <div className="layerList">
          {p.layers.map((v, i) => {
            const I = icon(v);
            return (
              <div
                draggable
                onDragStart={() => (drag.current = i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => move(i)}
                className={
                  "layer " +
                  (i === idx ? "chosen " : "") +
                  (!v.visible ? "hiddenLayer" : "")
                }
                key={i}
                onClick={() => setI(i)}
                onDoubleClick={() => {
                  setMobile("inspector");
                  name.current?.select();
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setI(i);
                  setM("context");
                }}
              >
                <GripVertical />
                <I style={{ color: v.color }} />
                <span title={v.name}>
                  {v.parent ? "↳ " : ""}
                  {v.name}
                </span>
                <Button
                  title={v.visible ? "Скрыть" : "Показать"}
                  icon={v.visible ? Eye : EyeOff}
                  action={() => patch({ visible: !v.visible }, i)}
                />
                <Button
                  title={v.locked ? "Разблокировать" : "Блокировать"}
                  icon={v.locked ? Lock : LockOpen}
                  active={v.locked}
                  action={() => patch({ locked: !v.locked }, i)}
                />
                {menu === "context" && idx === i && layerActions}
              </div>
            );
          })}
          {!l && (
            <button className="empty" onClick={() => setM("add")}>
              <Plus />
              Добавить слой
            </button>
          )}
        </div>
        <div className="presets">
          <div className="panelTitle">
            <Grid2X2 />
            Пресеты
            <div className="spacer" />
            <button onClick={() => setM("library")}>
              Все <ChevronRight />
            </button>
          </div>
          {gallery}
        </div>
      </aside>
      <div className="viewport">
        <canvas ref={canvas} />
        <div className="topLeft anchor">
          <button className="glass" onClick={() => popup("views")}>
            <Box />
            {view}
            <ChevronDown />
          </button>
          {menu === "views" && (
            <div className="popup">
              {views.map((v) =>
                act(v, view === v ? Check : Box, () => chooseView(v)),
              )}
            </div>
          )}
        </div>
        <div className="topRight glass">
          <Button
            title="Сетка"
            active={grid}
            icon={Grid3x3}
            action={() => toggleGrid(!grid)}
          />
          <Button
            title="Сбросить камеру"
            icon={Focus}
            action={() => chooseView(views[0])}
          />
          <Button
            title="Развернуть (Esc)"
            icon={full ? Minimize : Maximize}
            action={() => toggleFull(!full)}
          />
        </div>
        <div className="toolbox glass">
          {tools.map(([v, I, t]) => (
            <Button
              key={v}
              title={t}
              icon={I}
              active={tool === v}
              disabled={!gpu && !["select", "pan"].includes(v)}
              action={() => setTool(v)}
            />
          ))}
          <hr />
          <Button
            title={local ? "Локальные оси" : "Мировые оси"}
            icon={Globe}
            active={local}
            action={() => toggleLocal(!local)}
          />
        </div>
        <svg className="axes" ref={axis} viewBox="0 0 80 80">
          {["#ff697b", "#6dd99a", "#609aff"].map((color, i) => (
            <g key={color} onClick={() => chooseView(views[[3, 2, 1][i]])}>
              <line x1="39" y1="38" stroke={color} strokeWidth={2} />
              <g>
                <circle r={9} fill={color} />
                <text y="3.5" textAnchor="middle">
                  {"XYZ"[i]}
                </text>
              </g>
            </g>
          ))}
          <circle cx="39" cy="38" r="4" fill="#ced6e4" />
        </svg>
        <div className="sceneInfo">
          <span>
            <b /> {gpu ? "3D" : "CPU"}{" "}
          </span>
          {stats.fps} FPS
        </div>
        <div className="sceneCount">
          <Sparkles />
          {stats.count.toLocaleString("ru")} частиц
        </div>
      </div>
      <aside className="rightPanel">
        <div className="panelTitle">
          <SlidersHorizontal />
          Инспектор
          <div className="spacer" />
          <Button
            icon={Settings2}
            title="Настройки проекта"
            action={() => setM("settings")}
          />
        </div>
        {l && (
          <div className="selection">
            <div style={{ color: l.color, backgroundColor: l.color + "18" }}>
              {(() => {
                const I = icon(l);
                return <I />;
              })()}
            </div>
            <div className="layerName">
              <input
                aria-label="Название слоя"
                ref={name}
                value={l.name}
                disabled={l.locked}
                onChange={(e) => patch({ name: e.target.value })}
              />
              <small>{types[l.kind]}</small>
            </div>
            <Button title="Дублировать" icon={Copy} action={duplicate} />
            <Button
              title="Удалить"
              icon={Trash2}
              disabled={l.locked}
              action={remove}
            />
            <div className="anchor">
              <Button
                title="Действия"
                icon={Ellipsis}
                action={() => popup("actions")}
              />
              {menu === "actions" && layerActions}
            </div>
          </div>
        )}
        <Inspector p={p} index={idx} patch={patch} notify={notify} />
      </aside>
      {timeline}
      <footer>
        <span>
          <b />
          Готово
        </span>
        <div className="separator" /> {p.layers.length} слоёв
        <div className="separator" />
        <Activity /> {stats.count.toLocaleString("ru")} частиц
        <div className="spacer" />
        HS2 Studio NEO V2 <div className="separator" /> Aether VFX 2.0
      </footer>
      {dialog && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setM("");
          }}
        >
          <div className="modal">
            <div className="panelTitle">
              {
                (
                  {
                    new: "Новый проект",
                    rename: "Имя проекта",
                    saved: "Мои проекты",
                    library: "Библиотека пресетов",
                    settings: "Настройки проекта",
                    add: "Добавить слой",
                  } as Record<string, string>
                )[menu]
              }
              <div className="spacer" />
              <Button title="Закрыть" action={() => setM("")} icon={X} />
            </div>
            <div className="modalBody">
              {menu === "add" && (
                <div className="choices">
                  {[10, 11, 0, 4, 1, 2, 3, 5, 6, 7, 8, 9].map((k) => {
                    const v = layer(
                      k,
                      types[k],
                      "#4cebd6",
                      k === 11 ? { size: 0.08, segments: 12 } : {},
                    );
                    return (
                      <Button
                        key={k}
                        icon={icon(v)}
                        title={types[k]}
                        action={() => append(v)}
                      >
                        {types[k]}
                      </Button>
                    );
                  })}
                </div>
              )}
              {menu === "library" && (
                <>
                  {gallery}
                  <div className="choices">
                    {act("Эфирное ядро", Orbit, () => load(example()))}
                    {names.map((n, i) => (
                      <Button
                        key={i}
                        icon={Sparkles}
                        title={n}
                        action={() => load(preset(i))}
                      >
                        {n}
                      </Button>
                    ))}
                  </div>
                </>
              )}
              {menu === "saved" && (
                <>
                  {!Object.keys(localStorage).some((k) =>
                    k.startsWith(saved),
                  ) && <p>Здесь появятся сохранённые проекты.</p>}
                  {Object.keys(localStorage)
                    .filter((k) => k.startsWith(saved))
                    .map((k) => (
                      <div className="row" key={k}>
                        {act(k.slice(saved.length), FolderOpen, () =>
                          load(parse(localStorage.getItem(k)!)),
                        )}
                        <div className="spacer" />
                        <Button
                          title="Удалить сохранение"
                          icon={Trash2}
                          action={() => {
                            localStorage.removeItem(k);
                            setM("");
                          }}
                        />
                      </div>
                    ))}
                </>
              )}
              {["new", "rename", "settings"].includes(menu) && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = new FormData(e.currentTarget),
                      n = String(data.get("name")).trim();
                    if (!n) return;
                    if (menu === "new") load(project(n));
                    else
                      commit({
                        ...p,
                        name: n,
                        quality: Number(data.get("quality") ?? p.quality),
                        author: String(data.get("author") ?? p.author),
                      });
                  }}
                >
                  <label>
                    Название
                    <input
                      name="name"
                      autoFocus
                      required
                      maxLength={80}
                      defaultValue={menu === "new" ? "Новый эффект" : p.name}
                    />
                  </label>
                  {menu === "settings" && (
                    <>
                      <label>
                        Автор
                        <input name="author" defaultValue={p.author} />
                      </label>
                      <label>
                        Лимит частиц
                        <select name="quality" defaultValue={p.quality}>
                          {[2000, 6000, 12000].map((v, i) => (
                            <option key={v} value={i}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </label>
                    </>
                  )}
                  <button className="primary">
                    {menu === "new" ? "Создать" : "Применить"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
      {msg && <div className="toast">{msg}</div>}
    </main>
  );
}
