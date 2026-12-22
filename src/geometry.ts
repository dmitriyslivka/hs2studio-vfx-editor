import * as T from "three";
import type { Layer } from "./model";
export const objects = new Map<string, T.BufferGeometry>();
export function readObj(text: string) {
  if (text.length > 2097152) throw Error("OBJ > 2 МБ");
  const positions: number[] = [],
    faces: number[] = [];
  for (const line of text.split("\n")) {
    const [key, ...values] = line.trim().split(/\s+/);
    if (key === "v") {
      const v = values.slice(0, 3).map(Number);
      if (
        v.length !== 3 ||
        v.some((x) => !Number.isFinite(x) || Math.abs(x) >= 10000)
      )
        throw Error("Координаты OBJ");
      positions.push(...v);
    }
    if (key === "f")
      for (let j = 2; j < values.length; j++)
        for (const k of [0, j - 1, j]) {
          const id = Number(values[k].split("/")[0]) - 1;
          if (!Number.isInteger(id) || id < 0 || id >= positions.length / 3)
            throw Error("Индекс OBJ");
          faces.push(id);
        }
    if (positions.length > 96000 || faces.length > 180000)
      throw Error("Превышен лимит OBJ");
  }
  if (!faces.length) throw Error("Нет граней OBJ");
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  const uv: number[] = [];
  for (let i = 0; i < positions.length; i += 3)
    uv.push(positions[i], positions[i + 1]);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  return g;
}
export function geometry(l: Layer, width = l.width) {
  const { meshType: k, segments: n, radius: r, height: h } = l;
  if(k>=9){
    const p:number[]=[], uv:number[]=[], indices:number[]=[], rows=k===11?3:32;
    const {sin,cos,PI}=Math;
    const count=k===11?6:n;
    for(let i=0;i<=count;i++)for(let j=0;j<=rows;j++){
      const u=i/count, v=j/rows, a=u*2*PI, t=v*2-1, x=u*2-1, phase=l.seed%31;
      if(k===9){
        const d=r*v, depth=-h*Math.pow(1-v,3)+l.warp*v*(sin(5*a+v*9)+0.4*sin(11*a+phase));
        p.push(d*cos(a),d*sin(a),depth);uv.push(.5+.5*v*cos(a),.5+.5*v*sin(a));
      } else {
        if(k===10)p.push(r*x+l.warp*sin(v*6+phase)*.4,h*t*.5,l.warp*(sin(u*8+v*3)+.3*sin(u*19-phase)));
        if(k===11){const d=r*[.55,1,.73,0][j]*(1+.15*sin(a*2+phase));p.push(d*cos(a)+v*v*l.warp,h*([0,.25,.75+.06*sin(a+phase),1][j]-.5),d*sin(a));}
        if(k===12){const b=a*l.turns,d=r*(.23+.77*u)+width*t*sin(PI*u)+l.warp*sin(3*b+phase);p.push(d*cos(b),h*(u-.5)+width*t*cos(b),d*sin(b));}
        uv.push(u,v);
      }
      const f=p.length/3-1;if(i*j)indices.push(f-rows-2,f-1,f,f-rows-2,f,f-rows-1);
    }
    let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
    if (k === 10) {
      const front = g.attributes.position,
        frontCount = front.count,
        depth = Math.max(0.012, Math.min(0.045, Math.abs(width) * 0.3)),
        positions = Array.from(front.array as ArrayLike<number>),
        texcoords = Array.from(g.attributes.uv.array as ArrayLike<number>),
        solidIndices = indices.slice();
      for (let i = 0; i < frontCount; i++) {
        positions.push(front.getX(i), front.getY(i), front.getZ(i) - depth);
        texcoords.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i));
      }
      for (let i = 0; i < indices.length; i += 3)
        solidIndices.push(indices[i + 2] + frontCount, indices[i + 1] + frontCount, indices[i] + frontCount);
      const edge: number[] = [];
      for (let i = 0; i <= count; i++) edge.push(i * (rows + 1));
      for (let j = 1; j <= rows; j++) edge.push(count * (rows + 1) + j);
      for (let i = count - 1; i >= 0; i--) edge.push(i * (rows + 1) + rows);
      for (let j = rows - 1; j > 0; j--) edge.push(j);
      for (let i = 0; i < edge.length; i++) {
        const a = edge[i], b = edge[(i + 1) % edge.length];
        solidIndices.push(a, b + frontCount, b, a, a + frontCount, b + frontCount);
      }
      g.dispose();
      g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(texcoords, 2));
      g.setIndex(solidIndices);
    }
    if(k===11)g=g.toNonIndexed();g.computeVertexNormals();
    if(k<=10)g.userData.sheet=[r,k===9?r:h/2];return g;
  }
  if (k === 8)
    return objects.get(l.meshFile)?.clone() ?? new T.BufferGeometry();
  if (k === 0) {
    const g = new T.SphereGeometry(r, n, Math.floor(n / 2));
    if (l.image === "plasma.jpg") {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++)
        g.attributes.uv.setXY(
          i,
          0.5 + (p.getX(i) * 0.44) / r,
          0.5 + (p.getY(i) * 0.44) / r,
        );
    }
    return g;
  }
  if (k === 1) return new T.TorusGeometry(r, width, 8, n).rotateX(Math.PI / 2);
  if (k === 2 && (l.image || l.warp || l.edgeSoft || l.ripple)) {
    const p = [],
      uv = [],
      indices = [],
      rows = 20;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= rows; j++) {
        const u = i / n,
          v = j / rows,
          a = u * 2 * Math.PI,
          d = r + (1 - 2 * v) * width;
        p.push(
          d * Math.sin(a),
          l.warp * Math.sin(3 * a + v * 5) * Math.sin(v * Math.PI),
          d * Math.cos(a),
        );
        uv.push(u, v);
        const f = p.length / 3 - 1;
        if (i * j)
          indices.push(f - rows - 2, f - 1, f, f - rows - 2, f, f - rows - 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    g.userData.polar = true;
    return g;
  }
  if (k === 2)
    return new T.RingGeometry(Math.max(0, r - width), r + width, n).rotateX(
      -Math.PI / 2,
    );
  if (k === 3 || k === 4)
    return new T.CylinderGeometry(k === 4 ? 0 : r, r, h, n);
  const V = T.Vector3;
  const curve =
    k === 5
      ? new T.CatmullRomCurve3(
          Array.from({ length: n + 1 }, (_, i) => {
            const a = (i / n) * l.turns * 2 * Math.PI;
            return new V(r * Math.cos(a), h * (i / n - 0.5), r * Math.sin(a));
          }),
        )
      : new T.CubicBezierCurve3(
          new V(0, -h / 2, 0),
          new V(l.ax, l.ay, l.az),
          new V(l.bx, l.by, l.bz),
          new V(0, h / 2, 0),
        );
  if (k === 7 && l.warp) {
    const path = new T.CatmullRomCurve3(
      Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n,
          a = 71 * u + l.seed;
        return curve
          .getPoint(u)
          .addScaledVector(
            new V(Math.sin(a * 3) + Math.sin(a * 0.7), 0, Math.sin(a * 1.3)),
            l.warp * Math.sin(u * Math.PI),
          );
      }),
    );
    return new T.TubeGeometry(path, n, width, 6);
  }
  if (k !== 6) return new T.TubeGeometry(curve, n, width, 8);
  const p: number[] = [],
    uv: number[] = [],
    f: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      tangent = curve.getTangent(t),
      v = tangent
        .clone()
        .cross(Math.abs(tangent.y) > 0.999 ? new V(0, 0, 1) : new V(0, 1, 0))
        .normalize();
    for (const j of [-1, 1]) {
      p.push(
        ...curve
          .getPoint(t)
          .addScaledVector(v, j * width)
          .toArray(),
      );
      uv.push(t, (j + 1) / 2);
    }
    const a = 2 * i;
    if (i) f.push(a - 2, a - 1, a, a, a - 1, a + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(f);
  g.computeVertexNormals();
  return g;
}
