import {capture} from './capture';
import {fantasy} from './fantasy';
import {original} from './art';
import {Before,Shelf,Quick,laneColors} from './Workspace';
import {Columns2} from 'lucide-react';
import './studio.css';
import { LibraryBrowser } from "./Library";
import { pack, unpack, estimate } from "./bundle";
import {
  PersonStanding,
  Contrast,
  StepBack,
  StepForward,
  Waves,
  Eclipse,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowDownToLine,
  Box,
  Camera,
  Check,
  ChevronDown,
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
  layer,
  lengthOf,
  parse,
  project,
  types,
  type Layer,
  type Project,
} from "./model";
const key = "aether-2:",
  draft = key + "draft",
  templates=key+"templates:", saved = key + "saved:";
function boot() {
  try {
    return parse(localStorage.getItem(draft) ?? "");
  } catch {
    return fantasy[0];
  }
}
function icon(l: Layer) {
  return l.kind === 10
    ? l.meshType === 2
      ? l.image === "silk.jpg"
        ? Eclipse
        : Waves
      : l.meshType === 1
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
const views = ["Перспектива", "Спереди", "Сверху", "Сбоку", "Три четверти", "Сзади"],
  tools: [Tool, LucideIcon, string][] = [
    ["select", MousePointer2, "Выбор"],
    ["translate", Move, "Перемещение"],
    ["rotate", Rotate3D, "Вращение"],
    ["scale", Scaling, "Масштаб"],
    ["pan", Hand, "Панорама"],
  ];
export default function App() {
  const [p, setP] = useState(boot),
    [compare,compareWith]=useState(false),[detail,details]=useState(false),
    [bg, background] = useState(0),
    [figure, mannequin] = useState(false),
    [solo, isolate] = useState(false),
    [group, store] = useState<Layer[]>([]),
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
    [time, setTime] = useState(p.still?p.frameTime??0:2.4),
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
  const cost = estimate(p);
  const l = p.layers[idx],
    duration = lengthOf(p),
    dialog = ["library", "saved", "templates", "template", "new", "settings", "rename", "add"].includes(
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
    setMobile("inspector");details(true);
  }
  function duplicate() {
    if (l) append({ ...l, name: l.name + " · копия", locked: false });
  }
  function subtree() {
    const map = new Map<number, number>(),
      layers: Layer[] = [];
    p.layers.forEach((v, i) => {
      if (i === idx || map.has(v.parent)) {
        map.set(i + 1, layers.length + 1);
        layers.push({
          ...v,
          parent: map.get(v.parent) ?? 0,
          trigger: i === idx ? 0 : v.trigger,
        });
      }
    });
    return layers;
  }
  function copyGroup(){const layers=subtree();store(layers);
    setM("");
    notify("Скопировано слоёв: " + layers.length);
  }
  function pasteGroup(){insert(group)}
  function insert(layers:Layer[]) {
    commit(
      {
        ...p,
        layers: [
          ...p.layers,
          ...layers.map((v) => ({
            ...v,
            parent: v.parent ? v.parent + p.layers.length : 0,
          })),
        ],
      },
      p.layers.length,
    );
  }
  function load(v: Project) {
    isolate(false);details(false);compareWith(false);
    commit({...v,baked:undefined}, 0);
    play(false);
    setTime(v.still?v.frameTime??0:Math.min(2.4, lengthOf(v) * 0.48));
    setMobile("scene");
    chooseView(views[0]);
    restoreCamera(v);
    setTool("select");
  }
  function restoreCamera(v:Project){
    const a=v.cameraPose;
    if(a)scene.current?.follow({eye:new Vector3().fromArray(a),center:new Vector3().fromArray(a,3)});
  }
  const snapshot=(studio=false)=>{
    const cam=scene.current?.pose();
    const v={...p,cameraPose:cam?[...cam.eye.toArray(),...cam.center.toArray()]:p.cameraPose,still:!playing,frameTime:time,baked:undefined as string[]|undefined};
    if(studio&&!playing&&scene.current&&solo===false){scene.current.frame(time);v.baked=scene.current.bake()}
    return v;
  };
  function save() {
    try {
      parse(JSON.stringify(p));
      localStorage.setItem(saved + p.name, JSON.stringify(snapshot()));
      localStorage.setItem(draft, JSON.stringify(snapshot()));
      notify("Сохранено в «Мои проекты»");
    } catch (e) {
      notify(String(e));
    }
    setM("");
  }
  const exporting=useRef(false);
  async function renderFrames(n:number){
    setM('');if(exporting.current||!scene.current)return;
    exporting.current=true;play(false);
    try{await capture(p,scene.current,time,solo?idx:-1,n,notify)}catch(e){notify(String(e))}finally{exporting.current=false}
  }
  function exportFile(png = false) {
    try {
      const a = document.createElement("a");
      a.download = p.name + (png ? ".png" : ".json");
      a.href = png
        ? canvas.current!.toDataURL()
        : URL.createObjectURL(
            new Blob([JSON.stringify(parse(JSON.stringify(snapshot(true))), null, 2)], {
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
    if (!playing && time >= duration && speed>0) setTime(0);
    if(!playing && time<=0 && speed<0)setTime(duration);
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
    restoreCamera(p);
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
        if(t<0){if(state.repeat)t+=state.duration;else {t=0;play(false)}}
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
    scene.current?.backdrop(bg, figure);
  }, [bg, figure]);
  const isolated = solo ? idx : -1;
  useEffect(() => {
    try {
      scene.current?.build(p, isolated);
      localStorage.setItem(draft, JSON.stringify(snapshot()));
    } catch (e) {
      notify(String(e));
    }
    setTime((v) => Math.min(v, lengthOf(p)));
  }, [p, isolated]);
  useEffect(() => {
    scene.current?.configure(l?.locked ? -1 : idx, tool, grid, local);
  }, [idx, p, tool, grid, local, l, isolated]);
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
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        seek(time + (e.key === "ArrowLeft" ? -1 : 1) / 30);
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
  const layerActions = (
    <div className="popup">
      {act("Дублировать", Copy, duplicate)}
      {act(solo ? "Показать все слои" : "Изолировать слой", Eye, () => {
        isolate(!solo);
        setM("");
      })}
      {act("Копировать группу", Layers3, copyGroup)}
      {act("Дублировать группу", Copy,()=>insert(subtree()))}
      {act("Сохранить как шаблон", Save,()=>setM('template'))}
      {group.length > 0 && act("Вставить группу", Clipboard, pasteGroup)}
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
            cls="step"
            title="Кадр назад"
            icon={StepBack}
            action={() => seek(time - 1 / 30)}
          />
          <Button
            icon={playing ? Pause : Play}
            cls="play"
            title={playing ? "Пауза" : "Пуск"}
            action={toggle}
          />
          <Button
            cls="step"
            title="Кадр вперёд"
            icon={StepForward}
            action={() => seek(time + 1 / 30)}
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
            {[-1,-0.5,0.25, 0.5, 1, 1.5, 2].map((x) => (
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
                  onClick={() => {setI(i);details(true)}}
                  className={idx === i ? "focus" : ""}
                >
                  <I style={{ color: laneColors[i%5] }} />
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
                    color: laneColors[i%5],
                    opacity: v.visible ? 1 : 0.2,
                  }}
                >
                  <b />
                  {v.animateSize &&
                    v.curve
                      .slice(1, -1)
                      .map((value, j) => (
                        <b key={j} title={"Размер: " + value} />
                      ))}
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
            <defs>
              <linearGradient id="brand" x2="1" y2="1">
                <stop stopColor="#dac3ff" />
                <stop offset="1" stopColor="#7947ff" />
              </linearGradient>
            </defs>
            <path fill="url(#brand)" d="M18 0 36 32H28L18 13 8 32H0Z" />
            <path fill="#c6a7ff" d="M18 19 24 30 18 27 12 30Z" />
          </svg>
          Aether <strong>VFX</strong><small>2.3</small>
        </div>
        <div className="anchor">
          <button className="projectBtn" onClick={() => popup("project")}>
            <FolderOpen />
            Проект
            <ChevronDown />
          </button>
          {menu === "project" && (
            <div className="popup">
              {act("Создать копию", Copy, () =>
                commit({ ...p, name: p.name + " — копия" }),
              )}
              {!!group.length && act("Вставить группу", Layers3, pasteGroup)}
              {act("Шаблоны групп",Layers3,()=>setM('templates'))}
              {act("Новый проект", FilePlus2, () => setM("new"))}
              {act("Мои проекты", FolderOpen, () => setM("saved"))}
              {act("Импорт JSON / ZIP", Upload, () => {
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
          accept=".json,.zip"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f)
              try {
                load(
                  /\.zip$/i.test(f.name)
                    ? await unpack(f)
                    : parse(await f.text()),
                );
              } catch (e) {
                notify(String(e));
              }
          }}
        />
        <Button
          title="Библиотека"
          cls="libraryBtn"
          icon={Library}
          action={() => setM("library")}
        >
          <span>Каталог</span>
        </Button>
        <div className="separator" />
        <button className="title" onClick={() => setM("rename")}>
          <Sparkles/>{p.name}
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
              <div className="warning">
                Studio · {Math.min(cost.budget, cost.particles)} частиц ·{" "}
                {cost.meshes} меш-сл. · {cost.lights} ист. света
                <br />
                {cost.particles > cost.budget || cost.lights > 3
                  ? "⚠ Превышен бюджет: часть слоёв будет ограничена. "
                  : ""}
                {!playing&&`Постановочный кадр ${time.toFixed(2)} с · нужен плагин 2.3. `}{p.fields?.length?'Поля в Unity — только запечённые точки локального кадра. ':''}{solo&&'При изоляции координаты не запекаются. '}Частицы, свет и события могут отличаться. {p.layers.some(l=>l.meshType>=9)&&"Для новых форм нужен плагин 2.3. "}{" "}
                {p.layers.some(
                  (l) =>
                    l.ripple ||
                    l.edgeSoft ||
                    l.frontOnly ||
                    l.shaderNoise ||
                    l.fresnel ||
                    l.scrollX ||
                    l.scrollY,
                )
                  ? "Для UV, граней, деформации и Fresnel нужен aetherfx. "
                  : ""}
                {p.layers.some((l) => l.image || l.meshFile)
                  ? "JSON не содержит ресурсы. Для переноса выберите ZIP."
                  : ""}
                {(solo || figure) &&
                  " Вспомогательные режимы не входят в проект."}
              </div>
              {act("Пакет · ZIP", Download, () => {
                setM("");
                pack(snapshot(true), canvas.current!).catch((e) => notify(String(e)));
              })}
              {act("Studio · JSON", FileJson, () => exportFile())}
              {act("Снимок PNG", Camera, () => exportFile(true))}
              {act("Свечение · PNG с альфой",Camera,()=>renderFrames(1))}
              {act("Свечение · 48 PNG в ZIP",Download,()=>renderFrames(48))}
              <a href="./Studio-Control.zip" download><Download/>Контрольные кадры HS2</a>
              <a href="./fantasy.html" target="_blank" rel="noreferrer"><Library/>Галерея Fantasy Magic</a>
              <a href="./Aether-source.zip" download>
                <Download />
                Исходники + Studio
              </a>
            </div>
          )}
        </div>
      </header>
      <nav>
        {["Библиотека", "Сцена", "Инспектор"].map((v, i) => (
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
        <Shelf expanded={menu==='library'} current={p} expand={()=>setM('library')} load={load}/>
      </aside>
      <div className={"viewport" +(compare&&original(p)?" comparing":"") + (bg === 2 ? " checker" : "")}>
        {compare&&original(p)&&<><Before source={scene.current} project={p} time={time} grid={grid} view={view} bg={bg} figure={figure}/><b className="after">2.2 · После</b></>}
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
          {original(p)&&<Button title="Сравнить с 2.1" icon={Columns2} active={compare} action={()=>compareWith(!compare)}/>}
          <Button title="Снимок PNG" icon={Camera} action={()=>exportFile(true)}/>
          <Button
            icon={Contrast}
            title={"Фон: " + ["тёмный", "светлый", "шахматный"][bg]}
            active={!!bg}
            action={() => background((bg + 1) % 3)}
          />
          <Button
            icon={PersonStanding}
            title="Манекен · 1,8 м"
            active={figure}
            action={() => mannequin(!figure)}
          />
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
          {playing?`${stats.fps} FPS`:'Пауза'}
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
        <div className="modes"><button className={!detail?'on':''} onClick={()=>details(false)}>Эффект</button><button disabled={!l} className={detail?'on':''} onClick={()=>details(true)}>Слой</button></div>
        {!detail&&<div className="whole scroll"><Quick p={p} seek={seek} time={time} update={(v,k)=>commit(v,idx,k)}/>
        <div className="panelTitle">
          <Layers3 />
          Слои
          {solo && (
            <button className="active" onClick={() => isolate(false)}>
              Соло ×
            </button>
          )}
          <span className="badge">{p.layers.length}</span>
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
                onClick={() => {setI(i);details(true)}}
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
                <I style={{ color: laneColors[i%5] }} />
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
</div>}
        {detail&&l && (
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
        {detail&&<Inspector p={p} index={idx} patch={patch} notify={notify} />}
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
        HS2 Studio NEO V2 <div className="separator" /> Aether VFX 2.3
      </footer>
      {dialog && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setM("");
          }}
        >
          <div className={menu === "library" ? "modal catalog" : "modal"}>
            <div className="panelTitle">
              {
                (
                  {
                    new: "Новый проект",
                    rename: "Имя проекта",
                    saved: "Мои проекты",templates:'Вставить группу',template:'Сохранить группу', 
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
              {menu==='template'&&l&&<form onSubmit={e=>{e.preventDefault();const text=String(new FormData(e.currentTarget).get('label')||'').trim();if(!text||localStorage.getItem(templates+text))return notify('Выберите свободное имя');try{const data=project(text,subtree());parse(JSON.stringify(data));localStorage.setItem(templates+text,JSON.stringify(data));setM('');notify('Шаблон сохранён')}catch(e){notify(String(e))}}}>
               <label>Имя шаблона<input required autoFocus name="label" defaultValue={l.name} maxLength={80}/></label><p>Группа включает дочерние слои. Пользовательские файлы сохраняйте отдельно в ZIP.</p><button className="primary">Сохранить</button></form>}
              {menu==='templates'&&<>{!Object.keys(localStorage).some(k=>k.startsWith(templates))&&<p>Для создания шаблона откройте меню слоя → Сохранить как шаблон.</p>}{Object.keys(localStorage).filter(k=>k.startsWith(templates)).map(k=><div key={k} className="row">{act(k.slice(templates.length),Layers3,()=>{try{insert(parse(localStorage.getItem(k)!).layers)}catch(e){notify(String(e))}})}<Button title="Удалить шаблон" icon={Trash2} action={()=>{localStorage.removeItem(k);setM('')}}/></div>)}</>}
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
              {menu === "library" && <LibraryBrowser open={load} />}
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
                        Качество · меши и частицы
                        <select name="quality" defaultValue={p.quality}>
                          {[2000, 6000, 12000, 24000].map((v, i) => (
                            <option key={v} value={i}>
                              {["Preview", "Standard", "High", "Cinematic"][i]} ·{" "}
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
