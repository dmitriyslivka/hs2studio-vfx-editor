import {displace} from './motion';
import { travel,sampleKeys,lengthOf } from "./model";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { geometry } from "./geometry";
import type { Layer, Project } from "./model";
import { software } from "./software";
export type Tool = "select" | "translate" | "rotate" | "scale" | "pan";
export const images = new Map<string, string>([
  ...["silver-seal","corona","rain","woven","accretion"].map(n=>[n+".jpg","./"+n+".jpg"] as [string,string]),
  ["cinder.png","./cinder.png"],
  ["smog.png","./smog.png"],
  ["tongue.png","./tongue.png"],
  ["flake.png","./flake.png"],
  ["caustic.png","./caustic.png"],
  ["fissures.png","./fissures.png"],
  ["astral.jpg","./astral.jpg"],
  ["flame.jpg","./flame.jpg"],
  ["frost.jpg","./frost.jpg"],
  ["arc.jpg","./arc.jpg"],
  ["spirit.jpg","./spirit.jpg"],
  ["aqua.jpg","./aqua.jpg"],
  ["seal.jpg","./seal.jpg"],
  ["plasma2.jpg","./plasma2.jpg"],
  ["rift.jpg","./rift.jpg"],
  ["mist.jpg","./mist.jpg"],
  ["plasma.jpg", "./plasma.jpg"],
  ["vortex.jpg", "./vortex.jpg"],
  ["glyph.png", "./glyph.png"],
  ["silk.jpg", "./silk.jpg"],
  ["core.jpg", "./core.jpg"],
]);
const rad = Math.PI / 180,
  tau = Math.PI * 2,
  vec = T.Vector3;
function gradient(ring = false) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!,
    g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [t, a] of ring
    ? [
        [0, 0],
        [0.8, 0],
        [0.85, 1],
        [0.9, 0],
        [1, 0],
      ]
    : [
        [0, 1],
        [0.09, 0.8],
        [0.25, 0.36],
        [0.55, 0.1],
        [1, 0],
      ])
    g.addColorStop(t, `rgba(255,255,255,${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
function random(seed: number) {
  let s = seed || 1;
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
}
const add = T.AdditiveBlending;
function curve(l:Layer,u:number){return sampleKeys(l.curve,u,l.ease||(l.meshType>=9?4:1))}
export function createScene(
  canvas: HTMLCanvasElement,
  select: (i: number) => void,
  edit: (d: Partial<Layer>) => void,
) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.025, 150),
    context = canvas.getContext("webgl2", {
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    }),
    renderer = context
      ? new T.WebGLRenderer({
          canvas,
          context,
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: true,
        })
      : software(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  camera.position.set(0, 1.78, 7.2);
  scene.background = new T.Color("#080912");
  const figure = new T.Group();
  scene.add(figure);
  figure.visible = false;
  const mannequin = new T.MeshBasicMaterial({
    color: 0x8a91ab,
    transparent: true,
    opacity: 0.48,
  });
  for (const [x, y, w, h, a] of [
    [0, 0.8, 0.19, 0.235, 0],
    [0, 0.17, 0.31, 0.48, 0],
    [-0.4, 0.16, 0.082, 0.47, -0.21],
    [0.4, 0.16, 0.082, 0.47, 0.21],
    [-0.15, -0.68, 0.125, 0.54, -0.05],
    [0.15, -0.68, 0.125, 0.54, 0.05],
  ]) {
    const part = new T.Mesh(new T.SphereGeometry(1, 20, 14), mannequin);
    part.position.set(x, y, 0);
    part.rotation.z = a;
    part.scale.set(w, h, w * 0.79);
    figure.add(part);
  }
  figure.scale.setScalar(0.8);
  figure.position.y = -0.64;
  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = 0.24;
  controls.maxDistance = 62;
  controls.update();
  controls.saveState();
  const gizmo = new TransformControls(camera, canvas);
  gizmo.setSize(0.75);
  if (context) scene.add(gizmo.getHelper());
  gizmo.addEventListener(
    "dragging-changed",
    (e) => (controls.enabled = !e.value),
  );
  gizmo.addEventListener("mouseUp", () => {
    const o = gizmo.object;
    if (o) {
      const { position: p, rotation: r, scale: s } = o;
      edit({
        x: p.x,
        y: p.y,
        z: p.z,
        rx: r.x / rad,
        ry: r.y / rad,
        rz: r.z / rad,
        sx: s.x,
        sy: s.y,
        sz: s.z,
      });
    }
  });
  const floor = new T.GridHelper(40, 64, 0x385364, 0x364857);
  const vertices: number[] = [],
    colors: number[] = [];
  for (let i = -32; i <= 32; i++)
    for (let j = -32; j < 32; j++) {
      const x = i * 0.625,
        z = j * 0.625;
      vertices.push(x, 0, z, x, 0, z + 0.625, z, 0, x, z + 0.625, 0, x);
      const c = new T.Color(i === 0 ? 0x514377 : 0x383657);
      for (let k = 0; k < 4; k++) colors.push(...c.toArray());
    }
  floor.geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(vertices, 3),
  );
  floor.geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  floor.rotation.y = 0.21;
  floor.position.y = -1.62;
  floor.material.transparent = true;
  floor.material.opacity = 0.37;
  floor.material.depthWrite = false;
  floor.renderOrder=-1000;
  scene.add(floor);
  let dirty = true,
    previous = -1;
  function invalidate() {
    dirty = true;
  }
  controls.addEventListener("change", invalidate);
  gizmo.addEventListener("change", invalidate);
  const root = new T.Group();
  scene.add(root);
  let groups: T.Group[] = [],
    ticks: ((time: number) => void)[] = [],
    tool: Tool = "select",
    count = 0;
  const glow = gradient(),
    ring = gradient(true),
    textures = new Map<string, T.Texture>();
  const pending=new Map<string,Promise<boolean>>();
  function texture(name: string) {
    const url = images.get(name);
    if (!url) return null;
    if (!textures.has(url)) {
      let done!:(ok:boolean)=>void;
      pending.set(url,new Promise<boolean>(r=>done=r));
      const t = new T.TextureLoader().load(url,()=>{invalidate();done(true)},undefined,()=>done(false));
      t.colorSpace = T.SRGBColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      textures.set(url, t);
    }
    return textures.get(url)!;
  }
  const samples=new Map<number,()=>string>();
  function clean() {
    samples.clear();
    gizmo.detach();
    root.traverse((o) => {
      if (
        o instanceof T.Mesh ||
        o instanceof T.Points ||
        o instanceof T.Line ||
        o instanceof T.Sprite
      ) {
        if (!(o instanceof T.Sprite)) o.geometry.dispose();
        o.material.dispose();
        if (o instanceof T.InstancedMesh) o.dispose();
      }
    });
    root.clear();
    ticks = [];
    groups = [];
  }
  function build(p: Project, solo = -1) {
    invalidate();
    clean();
    renderer.setPixelRatio(Math.min([.75,1,2,2][p.quality],window.devicePixelRatio*(p.quality===3?1.5:1)));
    if(canvas.clientWidth&&canvas.clientHeight)renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    const duration=lengthOf(p),loop=p.layers.some(l=>l.loop);
    ticks.push(t=>{
      const u=loop?(t%duration)/duration:Math.min(1,t/duration),x=u*16,i=Math.min(15,Math.floor(x)),w=x-i;
      const keys=p.envelope;
      root.scale.setScalar(keys?keys[i]+(keys[i+1]-keys[i])*w*w*(3-2*w):1);
      root.position.fromArray(p.destination||[0,0,0]).multiplyScalar(u*u*(3-2*u));
    });
    let budget = [2000, 6000, 12000, 24000][p.quality];
    let lights = 0;
    p.layers.forEach((l, id) => {
      const node = new T.Group(),
        body = new T.Group();
      node.add(body);
      body.visible = solo < 0 || solo === id;
      groups.push(node);
      (l.parent ? groups[l.parent - 1] : root).add(node);
      node.position.set(l.x, l.y, l.z);
      node.rotation.set(l.rx * rad, l.ry * rad, l.rz * rad, "YXZ");
      node.scale.set(l.sx, l.sy, l.sz);
      node.userData.id = id;
      if (l.kind === 4 && ++lights > 3) return;
      const mid = l.middle ? new T.Color(l.middle) : null;
      function tint(c: T.Color, u: number) {
        return !mid
          ? c.copy(start).lerp(end, u)
          : u < l.midAt
            ? c.copy(start).lerp(mid, u / l.midAt)
            : c.copy(mid).lerp(end, (u - l.midAt) / (1 - l.midAt));
      }
      function fade(u: number) {
        return Math.min(
          1,
          l.fadeIn ? u / l.fadeIn : 1,
          l.fadeOut ? (1 - u) / l.fadeOut : 1,
        );
      }
      const start = new T.Color(l.color),
        end = new T.Color(l.end),
        blend = l.blend ? T.NormalBlending : add,
        map = texture(l.image),
        params = {
          transparent: true,
          blending: blend,
          depthWrite: false,
          fog: false,
        };
      function halo(
        size: number,
        color: T.Color,
        alpha: number,
        tex: T.Texture | null = glow,
      ) {
        const m = new T.SpriteMaterial({
          ...params,
          map: tex,
          color,
          opacity: alpha,
        });
        const o = new T.Sprite(m);
        o.scale.setScalar(size);
        body.add(o);
        return o;
      }
      const work: ((t: number, u: number, alpha: number) => void)[] = [];
      ticks.push((time) => {
        const t = time * l.sim - l.delay;
        node.visible =
          l.visible &&
          t >= 0 &&
          (l.loop ||
            t < l.duration + ([0, 6, 7, 8, 11].includes(l.kind) ? l.life : 0));
        if (!node.visible || !body.visible) return;
        const u = l.loop
          ? (t % l.duration) / l.duration
          : Math.min(1, Math.max(0, t / l.duration));
        for (const fn of work)
          fn(
            t,
            u,
            ([10, 4, 1, 2, 3, 5, 9].includes(l.kind) ? fade(u) : 1) *
              l.opacity *
              l.glow *
              (1 + l.pulse * Math.sin(t * 5)),
          );
      });
      if (l.kind === 10) {
        const material = new T.MeshBasicMaterial({
          ...params,
          map,
          color: start,
          side:
            l.frontOnly || (map && l.meshType === 0)
              ? T.FrontSide
              : T.DoubleSide,
        });
        material.forceSinglePass = true;
        const detail=l.meshType>=9 ? {...l,segments:Math.max(12,Math.min(192,Math.round(l.segments*[.38,.7,1,1.6][p.quality])))}:l;
        const o = new T.Mesh(geometry(detail), material);
        if (l.meshType === 0 && l.blend && !l.image) {
          material.depthWrite = true;
          o.renderOrder = -50;
        }
        body.add(o);
        const shared = { value: 0 };
        const surface=l.meshType===10 ? 'diffuseColor.a*=.3+.7*smoothstep(.02,.38,abs(normalize(edgeNormal).z));' :
          l.meshType===11 ? `vec3 face=normalize(edgeNormal);float gloss=pow(abs(dot(face,normalize(vec3(.35,.8,.6)))),6.);outgoingLight+=vec3(.28,.6,1.)*gloss;diffuseColor.a*=.78+1.75*gloss;` :
          l.image==='caustic.png' ? `vec3 waterN=normalize(edgeNormal+vec3(sin(pos.y*26.+clock),cos(pos.x*34.-clock*3.),0.)*.22);float shine=pow(abs(dot(waterN,normalize(vec3(.18,.64,.75)))),12.);outgoingLight+=vec3(.3,.74,1.)*shine;diffuseColor.a*=1.62+1.6*shine;`:'';
        material.onBeforeCompile = (s) => {
          s.uniforms.clock = shared;
          s.fragmentShader =
            "uniform float clock;\n" +
            s.fragmentShader
              .replace(
                "#include <map_fragment>",
                `#ifdef USE_MAP\nvec2 pos=vMapUv+clock*vec2(${l.scrollX.toFixed(5)},${l.scrollY.toFixed(5)});pos+=${(l.shaderNoise * 0.025).toFixed(6)}*sin(pos.yx*27.+clock*2.);${l.meshType===9?`vec2 d=pos-.5;float r=length(d);float w=.055*sin(24.*r-clock*1.6)+.023*sin(45.*r+clock);pos=.5+mat2(cos(w),sin(w),-sin(w),cos(w))*d;`:''}vec4 sampleColor=texture2D(map,pos); diffuseColor*=sampleColor;\n#endif`,
              )
              .replace(
                "#include <opaque_fragment>",
                 `${surface}${map&&[10,12].includes(l.meshType)?'diffuseColor.a*=smoothstep(0.,.085,min(vMapUv.x,1.-vMapUv.x));':''}if(${[10,12].includes(l.meshType) ? l.edgeSoft.toFixed(5) : '0.'}>0.)diffuseColor.a*=smoothstep(0.,${Math.max(0.0001, l.edgeSoft).toFixed(5)},min(edgeV,1.-edgeV));outgoingLight*=1.+${l.fresnel.toFixed(5)}*pow(1.-abs(normalize(vNormal).z),3.);\n#include <opaque_fragment>`,
              );
          s.vertexShader =
            "uniform float clock;\n" +
            "varying vec3 edgeNormal;varying float edgeV;\n" +
            s.vertexShader.replace(
              "#include <begin_vertex>",
              `#include <begin_vertex>\nedgeV=uv.y;edgeNormal=normalMatrix*normal;transformed*=1.+${l.ripple.toFixed(5)}*sin(dot(position,vec3(3.,5.,2.))+clock*2.);`,
            );
          s.fragmentShader =
            "varying vec3 edgeNormal;varying float edgeV;\n" +
            s.fragmentShader.replace(
              "normalize(vNormal).z",
              "normalize(edgeNormal).z",
            );
        };
        material.customProgramCacheKey = () =>
          [
            surface,l.meshType, l.image, l.frontOnly, l.shaderNoise,
            l.scrollX,
            l.scrollY,
            l.edgeSoft,
            l.ripple,
            l.fresnel,
          ].join(":");
        if (l.meshType === 0 && l.blend === 0) {
          const h = halo(6 * l.radius, start, 0.21);
          work.push((_, __, a) => (h.material.opacity = 0.21 * a));
        }
        if (l.meshType === 1 && l.blend === 0) {
          for (const [w, a] of [
            [2.5, 0.19],
            [6, 0.068],
            [13, 0.024],
          ]) {
            const m = new T.MeshBasicMaterial({
              ...params,
              color: start,
              opacity: a,
            });
            body.add(
              new T.Mesh(
                geometry(l, l.width + Math.min(l.width, 0.009) * (w - 1)),
                m,
              ),
            );
            work.push((_, __, v) => (m.opacity = v * a));
          }
          const rnd = random(l.seed + id);
          for (let j = 0; j < 53; j++) {
            const a = rnd() * tau,
              r = l.radius + Math.pow(rnd(), 4) * 0.14,
              s = j < 5 ? 0.29 : 0.025 + rnd() * 0.1;
            const h = halo(s, start, 0.9);
            work.push((t, _, v) => {
              h.position.set(
                Math.cos(a + t * 0.34) * r,
                0,
                Math.sin(a + t * 0.34) * r,
              );
              h.material.opacity = v * (0.6 + 0.4 * Math.cos(5 * t + a * 24));
            });
          }
        }
        work.push((t, u, a) => {
          shared.value = t;
          body.rotation.set(0, l.orbit * t, (l.rotation + t * l.spin) * rad);
          body.scale.setScalar(l.size * (l.animateSize ? curve(l, u) : 1));
          tint(material.color, u);
          if (map && l.meshType === 0)
            material.color.lerp(new T.Color(0xffffff), 0.44);
          const interpolation=l.ease||(l.meshType>=9?4:1);
          material.opacity = a*sampleKeys(l.energyCurve,u,interpolation)*sampleKeys(l.alphaCurve,u,interpolation);
        });
      } else if (l.kind === 4) {
        const light = new T.PointLight(start, l.glow, l.size * 4);
        body.add(light);
        const h = halo(6 * l.size, start, 0.14);
        work.push((t, _, a) => {
          light.intensity = Math.min(a, 8);
          h.material.opacity = 0.14 * a * (1 + 0.2 * Math.sin(5 * t));
        });
      } else if ([1, 2, 3, 5, 9].includes(l.kind)) {
        const h = halo(
          2.4 * l.size,
          start,
          l.opacity,
          map ??
            (l.kind === 1
              ? texture("core.jpg")
              : [2, 5, 9].includes(l.kind)
                ? ring
                : glow),
        );
        work.push((t, u, a) => {
          h.material.rotation = (l.rotation + t * l.spin) * rad + t * l.orbit;
          h.material.opacity = a;
          tint(h.material.color, u);
          h.scale.setScalar(2.4 * l.size * (l.loop && !l.animateSize ? 1 : curve(l, u)));
        });
      } else {
        const geo = l.kind === 11 || l.shape === 6 ? geometry(l) : null,
          vertices = geo?.attributes.position;
        let n = Math.max(
          0,
          Math.min(
            budget,
            l.max,
            Math.ceil(l.rate * l.life) + l.burst * l.cycles,
            l.kind === 11 ? Math.floor(200000 / (vertices?.count || 1)) : 5000,
          ),
        );
        budget -= n;
        const inst =
          l.kind === 11
            ? new T.InstancedMesh(
                geo!,
                new T.MeshBasicMaterial({ ...params, map, side: T.DoubleSide }),
                n,
              )
            : null;
        const g = new T.BufferGeometry(),
          pos = new T.BufferAttribute(new Float32Array(n * 3), 3),
          col = new T.BufferAttribute(new Float32Array(n * 3), 3);
        g.setAttribute("position", pos);
        g.setAttribute("color", col);
        const points = new T.Points(
          g,
          new T.PointsMaterial({
            ...params,
            vertexColors: true,
            map: map ?? glow,
            size: l.size * (l.kind === 7 ? 0.7 : 0.185),
          }),
        );
        const output = inst ?? points, fields=p.fields;
        body.add(output);
        output.frustumCulled = false;
        const trail =
          (l.trails || l.kind === 6 || l.stretch || l.kind === 8) && !inst
            ? new T.LineSegments(
                new T.BufferGeometry(),
                new T.LineBasicMaterial({ ...params, vertexColors: true }),
              )
            : null;
        const trailPos = new T.BufferAttribute(
            new Float32Array(trail ? n * 6 : 0),
            3,
          ),
          trailColor = new T.BufferAttribute(
            new Float32Array(trail ? n * 6 : 0),
            3,
          );
        if (trail) {
          trail.geometry.setAttribute("position", trailPos);
          trail.geometry.setAttribute("color", trailColor);
          trail.frustumCulled = false;
          body.add(trail);
        }
        if(p.fields?.length&&p.guides&&context)for(const f of p.fields){if(!f.enabled)continue;
          const region=new T.Mesh(new T.SphereGeometry(f.radius,16,10),new T.MeshBasicMaterial({color:0x69f7e7,wireframe:true,transparent:true,opacity:.14,depthWrite:false}));
          region.position.set(f.x,f.y,f.z);body.add(region);
          const dir=new vec(f.dx,f.dy,f.dz);if(dir.lengthSq()<.0001)dir.y=1;
          const arrow=new T.ArrowHelper(dir.normalize(),region.position,f.radius,0x55ffcf);arrow.line.geometry=arrow.line.geometry.clone();arrow.cone.geometry=arrow.cone.geometry.clone();body.add(arrow)
        }
        if(!inst&&!l.world)samples.set(id,()=>{
          if(!node.visible||!body.visible)return '';
          const bytes=new Uint8Array(Math.min(n,g.drawRange.count)*8),view=new DataView(bytes.buffer);
          for(let j=0;j<bytes.length/8;j++){
            for(let h=0;h<3;h++)view.setInt16(8*j+2*h,Math.max(-32768,Math.min(32767,Math.round(pos.array[3*j+h]*512))),true);
            view.setUint16(8*j+6,Math.min(65535,Math.round(Math.max(col.getX(j),col.getY(j),col.getZ(j))*8192)),true);
          }return btoa(String.fromCharCode(...bytes));
        });
        const prior = new vec();
        const rnd = random(l.seed),
          dummy = new T.Object3D(),
          v = new vec(),
          c = new T.Color(),
          target = new vec(l.tx, l.ty, l.tz),
          axis = new vec(0, 0, 1);
        const data = Array.from({ length: n }, (_, j) => {
          const a = rnd() * tau,
            b = rnd() * 2 - 1,
            h = Math.sqrt(1 - b * b),
            d = new vec(h * Math.cos(a), b, h * Math.sin(a));
          if (l.shape === 1) d.y = Math.abs(b);
          if (l.shape === 2)
            d.set(
              Math.cos(a) * Math.sin(rad * l.angle),
              Math.cos(rad * l.angle),
              Math.sin(a) * Math.sin(rad * l.angle),
            );
          if (l.shape === 4) d.set(Math.cos(a), Math.sin(a), 0);
          const p = d
            .clone()
            .multiplyScalar(l.radius * (l.shape === 4 ? 1 : Math.cbrt(rnd())));
          if (l.shape === 3)
            p.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(
              l.radius,
            );
          if (l.shape === 2) p.y = 0;
          if (l.shape === 5) p.set(l.radius * (rnd() * 2 - 1), 0, 0);
          if (l.shape === 6 && vertices)
            p.fromBufferAttribute(vertices, Math.floor(rnd() * vertices.count));
          const burst = j < l.burst * l.cycles;
          return {
            p,
            d: d
              .multiplyScalar(l.speed + l.radial + (rnd() - 0.5) * l.spread)
              .add(new vec(l.vx, l.vy, l.vz)),
            phase: burst
              ? Math.floor(j / l.burst) * l.interval
              : (j - l.burst * l.cycles) / Math.max(1, l.rate),
            burst,
            skip: burst && rnd() > l.probability,
            k: rnd(),
          };
        });
        work.push((t, _, a) => {
          let visible = 0;
          for (const { p, d, phase, burst, skip, k } of data) {
            if (skip || t < phase) continue;
            const period = burst ? l.duration : l.life,
              age = (t - phase) % period;
            if (
              age >= l.life ||
              (!l.loop &&
                (t - age >= l.duration || (burst && t - phase >= period)))
            )
              continue;
            const u = age / l.life,
              w = curve(l, u);
            v.copy(p)
              .addScaledVector(d, travel(l, age))
              .applyAxisAngle(axis, l.orbit * age);
            v.y += (l.force - 9.81 * l.gravity) * age * age * 0.5;
            v.x += l.noise * Math.sin(k * 100 + age * 6) * age * 0.1;
            if (l.pull) v.lerp(target, Math.min(1, l.pull * age * age * 0.2));
            if(fields?.length)displace(v,fields,age,u);
            tint(c, u).multiplyScalar(fade(u) * w * (0.45 + k * k * 4.5));
            if (trail) {
              const dt = Math.min(age, l.kind === 8 ? 0.85 : 0.28);
              prior
                .copy(p)
                .addScaledVector(d, travel(l, age - dt))
                .applyAxisAngle(axis, l.orbit * (age - dt));
              prior.y += (l.force - 9.81 * l.gravity) * (age - dt) ** 2 * 0.5;
              prior.x += l.noise*Math.sin(k*100+(age-dt)*6)*(age-dt)*.1;
              if(l.pull)prior.lerp(target,Math.min(1,l.pull*(age-dt)**2*.2));
              if(fields?.length)displace(prior,fields,age-dt,(age-dt)/l.life);
              const j = visible * 2;
              trailPos.setXYZ(j, v.x, v.y, v.z);
              trailColor.setXYZ(j, c.r, c.g, c.b);
              trailPos.setXYZ(j + 1, prior.x, prior.y, prior.z);
              trailColor.setXYZ(j + 1, 0, 0, 0);
            }
            if (inst) {
              dummy.position.copy(v);
              dummy.rotation.z = rad * (l.rotation + l.spin * age);
              dummy.scale.set(l.px, l.py, l.pz).multiplyScalar(w * l.size);
              dummy.updateMatrix();
              inst.setMatrixAt(visible, dummy.matrix);
              inst.setColorAt(visible, c);
            } else {
              pos.setXYZ(visible, v.x, v.y, v.z);
              col.setXYZ(visible, c.r, c.g, c.b);
            }
            visible++;
          }
          if (trail) {
            trail.geometry.setDrawRange(0, visible * 2);
            trailPos.needsUpdate = trailColor.needsUpdate = true;
            trail.material.opacity = a * 0.7;
          }
          count += visible;
          output.material.opacity = a * (l.kind === 0 ? 1.55 : 1);
          if (inst) {
            inst.count = visible;
            inst.instanceMatrix.needsUpdate = true;
            if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
          } else {
            pos.needsUpdate = col.needsUpdate = true;
            g.setDrawRange(0, visible);
          }
        });
      }
    });
  }
  let pointer = [0, 0];
  canvas.onpointerdown = (e) => (pointer = [e.clientX, e.clientY]);
  canvas.onpointerup = (e) => {
    if (
      tool !== "select" ||
      Math.hypot(e.clientX - pointer[0], e.clientY - pointer[1]) > 4
    )
      return;
    const r = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.params.Points.threshold = 0.025;
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      ),
      camera,
    );
    for (const hit of ray.intersectObject(root, true)) {
      let o: T.Object3D | null = hit.object;
      if (o instanceof T.Sprite && o.scale.x > 4) continue;
      while (o && o.userData.id == null) o = o.parent;
      if (o?.visible && o.children.some((c) => c.visible)) {
        select(o.userData.id);
        break;
      }
    }
  };
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w && h) {
      invalidate();
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov =
        (2 *
          Math.atan(Math.tan(21 * rad) * Math.max(1, 1.04 / camera.aspect))) /
        rad;
      camera.updateProjectionMatrix();
    }
  });
  resize.observe(canvas);
  return {
    bake(){return groups.map((_,i)=>samples.get(i)?.()??'')},
    pose(){return {eye:camera.position,center:controls.target}},
    follow(pose:{eye:T.Vector3,center:T.Vector3}){
      if(!pose.eye.equals(camera.position)||!pose.center.equals(controls.target)){
        camera.position.copy(pose.eye);controls.target.copy(pose.center);camera.lookAt(pose.center);invalidate();
      }
    },
    async ready(){for(const [url,result] of pending)if(!await result)throw Error('Не удалось загрузить '+url)},
    backdrop(mode: number, person: boolean) {
      scene.background =
        mode === 2 ? null : mode===3?new T.Color(0):new T.Color(mode ? "#b5bac8" : "#080912");
      figure.visible = person;
      invalidate();
    },
    build,
    webgl: !!context,
    view(direction: string) {
      controls.reset();
      if (direction === "Спереди") camera.position.set(0, 0, 7.4);
      if (direction === "Сверху") camera.position.set(0, 7.4, 0.001);
      if (direction === "Сбоку") camera.position.set(7.4, 0, 0);
      if(direction==='Сзади')camera.position.set(0,0,-7.4);
      if(direction==='Три четверти')camera.position.set(5,1.5,5.2);
      controls.update();invalidate();
    },
    configure(id: number, mode: Tool, grid: boolean, local: boolean) {
      invalidate();
      floor.visible = grid;
      tool = mode;
      controls.mouseButtons.LEFT =
        mode === "pan" ? T.MOUSE.PAN : T.MOUSE.ROTATE;
      gizmo.detach();
      if (context && groups[id] && mode !== "select" && mode !== "pan") {
        gizmo.setSpace(local ? "local" : "world");
        gizmo.setMode(mode);
        gizmo.attach(groups[id]);
      }
    },
    frame(time: number) {
      if (!dirty && time === previous) return { count, q: camera.quaternion };
      dirty = false;
      previous = time;
      count = 0;
      for (const fn of ticks) fn(time);
      renderer.render(scene, camera);
      return { count, q: camera.quaternion };
    },
    dispose() {
      resize.disconnect();
      clean();
      figure.children.forEach((m) => (m as T.Mesh).geometry.dispose());
      mannequin.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      glow.dispose();
      ring.dispose();
      textures.forEach((t) => t.dispose());
      controls.dispose();
      gizmo.dispose();
      renderer.dispose();
    },
  };
}
