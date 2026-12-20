import * as T from "three";
export function software(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!,
    v = new T.Vector3(),
    m = new T.Matrix4(),
    tmp = new T.Matrix4(),
    c = new T.Color();
  let scale = 1;
  const project = (x: number, y: number, z: number) => {
    v.set(x, y, z).applyMatrix4(m);
    return [
      ((1 + v.x) * canvas.width) / 2,
      ((1 - v.y) * canvas.height) / 2,
      v.z,
    ];
  };
  function halo(x: number, y: number, r: number, color: string) {
    if (!Number.isFinite(x + y + r) || r <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.22, color + "60");
    g.addColorStop(0.56, color + "16");
    g.addColorStop(1, color + "00");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return {
    setPixelRatio(d: number) {
      scale = d;
    },
    setSize(w: number, h: number, _style: boolean) {
      canvas.width = w * scale;
      canvas.height = h * scale;
    },
    dispose() {},
    render(scene: T.Scene, camera: T.PerspectiveCamera) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      const pv = new T.Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      );
      scene.traverseVisible((o) => {
        m.multiplyMatrices(pv, o.matrixWorld);
        const [x, y] = project(0, 0, 0),
          unit =
            ((canvas.height * camera.projectionMatrix.elements[5]) /
              (2 * camera.position.distanceTo(o.getWorldPosition(v)))) *
            o.getWorldScale(new T.Vector3()).x;
        if (o instanceof T.GridHelper) {
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = 0.36;
          ctx.strokeStyle = "#384858";
          ctx.lineWidth = scale;
          ctx.beginPath();
          for (let i = -32; i <= 32; i++)
            for (let j = -32; j <= 32; j++)
              for (const axis of [0, 1]) {
                const a = project(i * 0.625, 0, j * 0.625),
                  b = project((i + axis) * 0.625, 0, (j + 1 - axis) * 0.625);
                if (a[2] < 1 && b[2] < 1) {
                  ctx.moveTo(a[0], a[1]);
                  ctx.lineTo(b[0], b[1]);
                }
              }
          ctx.stroke();
          return;
        }
        if (!(
          o instanceof T.Mesh ||
          o instanceof T.Sprite ||
          o instanceof T.Points
        ))
          return;
        const mat = o.material,
          color = "#" + mat.color.getHexString();
        ctx.globalCompositeOperation =
          mat.blending === T.AdditiveBlending ? "lighter" : "source-over";
        ctx.globalAlpha = Math.min(1, Math.max(0, mat.opacity));
        if (o instanceof T.Sprite) {
          halo(x, y, unit * 0.5, color);
          return;
        }
        const g = o.geometry,
          p = g.attributes.position;
        if (!p) return;
        if (o instanceof T.Points) {
          for (let j = 0; j < g.drawRange.count; j++) {
            const [a, b, z] = project(p.getX(j), p.getY(j), p.getZ(j));
            if (z >= 1) continue;
            c.fromBufferAttribute(g.attributes.color, j);
            const k = Math.max(c.r, c.g, c.b);
            halo(
              a,
              b,
              unit * mat.size * (0.11 + 0.16 * Math.min(3, k)),
              "#" + c.getHexString(),
            );
          }
          return;
        }
        if (g.type === "SphereGeometry" && !(o instanceof T.InstancedMesh)) {
          const r = unit * g.parameters.radius;
          if (mat.map?.image?.width) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(-o.rotation.z);
            ctx.drawImage(
              mat.map.image,
              -r * 1.125,
              -r * 1.125,
              r * 2.25,
              r * 2.25,
            );
            ctx.restore();
          } else halo(x, y, r, color);
          return;
        }
        if (g.type === "TorusGeometry" && !(o instanceof T.InstancedMesh)) {
          ctx.beginPath();
          for (let j = 0; j <= 160; j++) {
            const a = (j * Math.PI) / 80,
              r = g.parameters.radius,
              [u, w] = project(r * Math.cos(a), 0, r * Math.sin(a));
            ctx.lineTo(u, w);
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(0.6, unit * 2 * g.parameters.tube);
          ctx.stroke();
          return;
        }
        ctx.fillStyle = color;
        for (let i = 0; i < (o instanceof T.InstancedMesh ? o.count : 1); i++) {
          if (o instanceof T.InstancedMesh) {
            o.getMatrixAt(i, tmp);
            m.multiplyMatrices(pv, o.matrixWorld).multiply(tmp);
          }
          ctx.beginPath();
          for (let j = 0; j < (g.index?.count ?? p.count); j++) {
            const k = g.index?.getX(j) ?? j,
              [a, b] = project(p.getX(k), p.getY(k), p.getZ(k));
            if (j % 3 === 0) ctx.moveTo(a, b);
            else ctx.lineTo(a, b);
          }
          ctx.fill();
        }
      });
    },
  };
}
