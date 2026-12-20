import {fantasy,revise,upgradedIDs} from './fantasy';
import {art} from './art';
import { useState, useRef, useEffect } from "react";
import { Search, Star, Play, Pause, FolderOpen } from "lucide-react";
import {lengthOf,type Project} from './model';
import {createScene} from './scene';
import {legacy} from './revisions';
export const cinema=art.map(revise);
export const library:Project[]=[...legacy,...cinema,...fantasy];
const categories = ["Все", ...new Set(library.map((p) => p.category!))];
function Preview({ project }: { project: Project }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    [run, set] = useState(false),
    running = useRef(run);
  running.current = run;
  useEffect(() => {
    const sc = createScene(
      canvas.current!,
      () => {},
      () => {},
    );
    sc.build(project);
    sc.configure(-1, "select", false, false);
    let id = 0,
      was = performance.now(),
      time = lengthOf(project) * 0.36;
    function tick(now: number) {
      if (running.current)
        time = (time + (now - was) / 1000) % lengthOf(project);
      was = now;
      sc.frame(time);
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      sc.dispose();
    };
  }, [project]);
  return (
    <div className="preview">
      <canvas ref={canvas} />
      <button
        className="glass"
        title={run ? "Пауза превью" : "Пуск превью"}
        onClick={() => set(!run)}
      >
        {run ? <Pause /> : <Play />}
      </button>
    </div>
  );
}
export function LibraryBrowser({ open }: { open: (p: Project) => void }) {
  const [query, search] = useState(""),
    [cat, filter] = useState("Все"),
    [only, fav] = useState(false),
    [selected, select] = useState(121+art.length),
    [stars, update] = useState<number[]>(() =>
      JSON.parse(localStorage.getItem("lb-stars") || "[]"),
    );
  const results = library
    .map((p, i) => ({ p, i })).sort((a,b)=>Number(b.i>=121+art.length)-Number(a.i>=121+art.length)||Number(b.i>=121)-Number(a.i>=121))
    .filter(
      ({ p, i }) =>
        (!only || stars.includes(i)) &&
        (cat === "Все" || p.category === cat) &&
        [p.name, p.category, p.description, ...(p.tags || [])]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  const current = results.find((x) => x.i === selected) ?? results[0],
    p = current?.p;
  function toggle(i: number) {
    const next = stars.includes(i)
      ? stars.filter((x) => x !== i)
      : [...stars, i];
    update(next);
    localStorage.setItem("lb-stars", JSON.stringify(next));
  }
  return (
    <>
      <div className="filters">
        <Search />
        <input
          type="text"
          autoFocus
          placeholder="Поиск по названию, тегу или описанию"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select value={cat} onChange={(e) => filter(e.target.value)}>
          {categories.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <button
          className={only ? "active" : ""}
          onClick={() => fav(!only)}
          title="Избранное"
        >
          <Star fill={only ? "currentColor" : "none"} />
          {stars.length}
        </button>
      </div>
      {p ? (
        <div className="browser">
          <div className="tiles">
            {results.map(({ p, i }) => (
              <div key={i} className={i === current.i ? "picked" : ""}>
                <button
                  title={p.name}
                  onClick={() => select(i)}
                  onDoubleClick={() => open(p)}
                >
                  <i
                    style={{
                      ...(i>=121?{backgroundImage:fantasy.includes(p)?`url(./fx/${fantasy.indexOf(p)}.jpg)`:upgradedIDs.includes(i-121)?`url(./fx/new${i-121}.jpg)`:`url(./frames/${i-121}.jpg)`,backgroundSize:'cover',backgroundPosition:'center'}:{backgroundPosition: `${(i % 11) * 10}% ${Math.floor(i / 11) * 10}%`}),
                    }}
                  />
                  <span>{p.name}</span>
                </button>
                <button
                  aria-label={"Избранное: " + p.name}
                  onClick={() => toggle(i)}
                >
                  <Star fill={stars.includes(i) ? "#ffc353" : "none"} />
                </button>
              </div>
            ))}
          </div>
          <div className="previewPane">
            <Preview project={p} />
            <small>
              {p.category} · {p.layers.length} сл. · {lengthOf(p).toFixed(1)} с
            </small>
            <h3>{p.name}</h3>
            <p>{p.description}</p>
            <button className="primary" onClick={() => open(p)}>
              <FolderOpen />
              Открыть проект
            </button>
            {current.i>=121&&current.i<147&&<a target="_blank" rel="noreferrer" href={`./frames/sheet${current.i-121}.jpg`}>До / после · ракурсы и фазы</a>}
            {p.category === "Рей" && current.i<121 && (
              <a href="./rei.jpg" download>
                Скачать ракурсы Рей
              </a>
            )}
          </div>
        </div>
      ) : (
        <p>Нет подходящих эффектов</p>
      )}
      <div className="catalogFoot">
        <span>
          {results.length} из {library.length}
        </span>
        <a href="./fantasy.html" target="_blank" rel="noreferrer">Fantasy Magic · Кадры</a><a href="./review.html" target="_blank" rel="noreferrer">Галерея 2.2</a>
        <a href="./atlas.jpg" download>
          Контактный лист
        </a>
        <a href="./CATALOG.md" download>
          Каталог LIGHTBOUND
        </a>
      </div>
    </>
  );
}
