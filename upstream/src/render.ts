import type { Project } from "./model";
const core = new Image();
core.src = "./core.jpg";
const cache = new Map<string, HTMLCanvasElement>();
function sprite(col: string) {
  let tile = cache.get(col);
  if (!tile) {
    tile = document.createElement("canvas");
    tile.width = tile.height = 128;
    const ctx = tile.getContext("2d", { willReadFrequently: true })!,
      g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, col);
    g.addColorStop(0.38, col + "55");
    g.addColorStop(1, col + "00");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    if (cache.size > 64) cache.clear();
    cache.set(col, tile);
  }
  return tile;
}
function ramp(a: string, b: string) {
  return Array.from(
    { length: 16 },
    (_, i) =>
      "#" +
      [1, 3, 5]
        .map((j) =>
          Math.round(
            parseInt(a.slice(j, j + 2), 16) * (1 - i / 15) +
              (parseInt(b.slice(j, j + 2), 16) * i) / 15,
          )
            .toString(16)
            .padStart(2, "0"),
        )
        .join(""),
  );
}
const tau = Math.PI * 2,
  rand = (i: number) => {
    const x = Math.sin(i * 78.233 + 1) * 43758.545;
    return x - Math.floor(x);
  };
export function draw(
  el: HTMLCanvasElement,
  p: Project,
  time: number,
  zoom: number,
  grid: boolean,
  quality: number,
) {
  const d = Math.min(devicePixelRatio, quality),
    w = el.clientWidth,
    h = el.clientHeight,
    W = w / 2,
    H = h * 0.48,
    r = Math.min(h * 0.252, w * 0.225) * zoom;
  if (!w || !h) return 0;
  if (el.width !== Math.round(w * d) || el.height !== Math.round(h * d)) {
    el.width = Math.round(w * d);
    el.height = Math.round(h * d);
  }
  const c = el.getContext("2d", { willReadFrequently: true })!;
  c.setTransform(d, 0, 0, d, 0, 0);
  c.fillStyle = "#090911";
  c.fillRect(0, 0, w, h);
  function halo(
    x: number,
    y: number,
    s: number,
    col: string,
    a: number,
    ratio = 1,
  ) {
    const old = c.globalAlpha;
    c.globalAlpha *= Math.min(1, a);
    c.drawImage(sprite(col), x - s, y - s * ratio, 2 * s, 2 * s * ratio);
    c.globalAlpha = old;
  }
  halo(W, H, r * 2.8, "#331564", 0.52);
  if (grid) {
    c.save();
    c.translate(W, h * 0.49);
    const g = c.createLinearGradient(0, 0, 0, h * 0.51);
    g.addColorStop(0, "#9168da00");
    g.addColorStop(0.42, "#9168da3a");
    g.addColorStop(1, "#835fb822");
    c.strokeStyle = g;
    c.lineWidth = 0.8;
    c.beginPath();
    for (let i = -35; i <= 35; i++) {
      c.moveTo(i * 9, 0);
      c.lineTo(i * 109, h * 0.51);
    }
    for (let y = 0; y < h * 0.51; y = y * 1.17 + 5) {
      c.moveTo(-W, y);
      c.lineTo(W, y);
    }
    c.stroke();
    c.restore();
  }
  let count = 0;
  for (const l of [...p.layers].reverse()) {
    let t = (time - l.delay) * l.sim;
    if (!l.visible || t < 0 || (!l.loop && t > l.duration)) continue;
    t %= l.duration;
    const k = l.kind,
      col = l.color,
      s = r * l.size,
      a = l.opacity * Math.min(1, l.glow),
      phase = (t * tau) / l.duration,
      alpha = l.loop ? 1 : Math.sin(phase / 2);
    c.save();
    c.translate(W + r * l.x, H - r * l.y);
    c.scale(Math.exp(-l.z * 0.12), Math.exp(-l.z * 0.12));
    c.rotate(((l.rotation + l.spin * t) * Math.PI) / 180);
    c.globalCompositeOperation = l.blend ? "source-over" : "lighter";
    c.globalAlpha = a * alpha;
    if (k === 1) {
      const size = s * 2.42 * (1 + 0.026 * Math.sin(phase * 2));
      if (core.naturalWidth) {
        c.save();
        c.rotate(0.06 * Math.sin(t * l.speed));
        if (col !== "#a168ff") {
          const rgb = col
              .slice(1)
              .match(/../g)!
              .map((a) => parseInt(a, 16)),
            [x, y, z] = rgb;
          c.filter = `hue-rotate(${(Math.atan2(Math.sqrt(3) * (y - z), 2 * x - y - z) * 180) / Math.PI + 96}deg) saturate(${(Math.max(...rgb) - Math.min(...rgb)) / 145}) brightness(${Math.max(...rgb) / 255})`;
        }
        c.drawImage(core, -size / 2, -size / 2, size, size);
        c.restore();
      }
      halo(0, 0, s * 0.35, col, 0.52);
    }
    if (k === 3 || k === 4) {
      halo(
        0,
        k === 4 ? r * 1.18 : 0,
        s * (k === 4 ? 1.34 : 1.55),
        k === 4 && col === "#ffba68" ? "#8645ff" : col,
        0.54 + 0.16 * Math.sin(phase * 2),
        k === 4 ? 0.14 : 1,
      );
      count++;
    }
    if ([2, 5, 9].includes(k)) {
      c.shadowColor = col;
      c.shadowBlur = 7;
      c.strokeStyle = col;
      for (let j = 0; j < (k === 2 ? 3 : 2); j++) {
        c.beginPath();
        const R =
          s *
          l.radius *
          (k === 2
            ? 1.21 + j * 0.08
            : (l.loop ? 1 : phase / tau) * (1 - j * 0.13));
        c.ellipse(
          0,
          0,
          Math.abs(R),
          Math.abs(R) * (k === 2 ? 0.28 + 0.16 * Math.sin(phase + j) : 1),
          k === 2 ? j * 1.7 + t * l.orbit : 0,
          0,
          tau,
        );
        c.lineWidth = k === 2 ? 0.72 : 2;
        c.globalAlpha = a * alpha * (k === 2 ? 0.55 : 0.92);
        c.stroke();
        count++;
      }
      if (k === 9 || (k === 5 && l.spin === 12)) {
        c.beginPath();
        for (let j = 0; j <= 5; j++)
          c.lineTo(
            s * Math.cos((j * 2 * tau) / 5),
            s * Math.sin((j * 2 * tau) / 5),
          );
        c.stroke();
      }
    }
    if (k === 6 && l.noise > 1) {
      c.strokeStyle = col;
      c.lineWidth = 2;
      c.shadowColor = col;
      c.shadowBlur = 10;
      for (let j = 0; j < 3; j++) {
        c.beginPath();
        for (let b = 0; b <= 24; b++)
          c.lineTo(
            (b - 12) * s * 0.12,
            Math.sin((b * Math.PI) / 24) *
              s *
              (rand(b + Math.floor(t * 14) * 36 + j * 27) - 0.5) *
              l.noise *
              0.3,
          );
        c.stroke();
      }
      c.shadowBlur = 0;
    }
    if (k === 8) {
      halo(0, 0, s * 2, col, 1, 0.06);
      halo(0, 0, s * 2, "#ffffff", 1, 0.01);
    }
    if ([0, 1, 6, 7].includes(k)) {
      const bursts = [];
      for (let j = 0; j < l.cycles; j++) {
        const age = (t - j * l.interval) / l.life;
        if (age >= 0 && age < 1 && rand(j + l.seed) < l.probability)
          bursts.push(age);
      }
      const total = bursts.length * l.burst,
        palette = ramp(col, l.end),
        n = Math.min(quality * 800, l.max, Math.floor(l.rate * l.life) + total);
      count += n;
      for (let i = 0; i < n; i++) {
        let id = i + l.seed * 13,
          b = rand(id),
          u =
            i < total
              ? bursts[Math.floor(i / l.burst)]
              : (t / l.life + rand(id + 678)) % 1;
        if (u >= 1) continue;
        let angle = b * tau + l.orbit * (t + u),
          vel = l.speed + l.radial + (rand(id + 16) - 0.5) * l.spread,
          rad =
            Math.sqrt(rand(id + 45)) * l.radius +
            u *
              (l.limit ? Math.min(l.limit, Math.max(-l.limit, vel)) : vel) *
              0.95,
          x = Math.cos(angle) * rad,
          y = Math.sin(angle) * rad;
        if (l.shape === 1) y = -Math.abs(y);
        if (l.shape === 2) {
          x = (b - 0.5) * (l.radius + (u * l.angle) / 40);
          y = 0.88 - u * l.speed * 2;
        }
        if (l.shape === 3 || l.shape === 5) {
          x = (b - 0.5) * 2 * l.radius + u * l.speed;
          y = l.shape === 3 ? (rand(id + 41) - 0.5) * l.radius * 2 : 0;
        }
        if (l.shape === 4) {
          x = l.radius * Math.cos(angle);
          y = l.radius * Math.sin(angle);
        }
        x += l.vx * u;
        y -= l.vy * u;
        x += Math.sin(t * 4 + id) * 0.07 * l.noise;
        y += (l.gravity - l.force) * u * u;
        if (l.collision) y = Math.min(1, y);
        const v = Math.floor(u * 4),
          sz =
            (l.curve[v] + (l.curve[v + 1] - l.curve[v]) * (u * 4 - v)) *
            l.size *
            (0.35 + rand(id + 117) * 1.5) *
            Math.max(0.8, r / 140),
          clr = palette[Math.floor(15 * u)];
        c.globalAlpha = Math.min(
          1,
          a *
            alpha *
            Math.max(1, l.glow) *
            Math.sin(u * Math.PI) *
            (0.35 + 0.65 * rand(id + 93)),
        );
        x *= r;
        y *= r;
        if (k === 7 || (l.shape === 2 && l.size > 2)) {
          halo(x, y, sz * (k === 7 ? 34 : 7), clr, k === 7 ? 0.24 : 0.52);
          continue;
        }
        if (l.trails || k === 6 || l.stretch) {
          c.strokeStyle = clr;
          c.lineWidth = sz;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(
            x - Math.cos(angle) * sz * 14,
            y - Math.sin(angle) * sz * 14,
          );
          c.stroke();
        }
        if (sz > 1.25) halo(x, y, sz * 5, clr, 0.45);
        c.fillStyle = clr;
        if (l.texture === 1) c.fillRect(x - sz, y - sz, sz * 2, sz * 2);
        else {
          c.beginPath();
          c.arc(x, y, Math.max(0.1, sz), 0, tau);
          c.fill();
        }
      }
    }
    c.restore();
  }
  return count;
}
