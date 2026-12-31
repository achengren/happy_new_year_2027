import * as T from "../assets/three/three.module.min.js";

// Two independent strands, simulated in scarf space so they also work in the closet.
export function knit(scarf, fabric, ball, paint) {
  const plush = paint(128, (g) => {
    g.fillStyle = "#666";
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "#bbb";
    g.lineWidth = 3;
    for (let x = 0; x < 128; x += 8)
      for (let y = -4; y < 128; y += 8) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 4, y + 6);
        g.lineTo(x + 8, y);
        g.stroke();
      }
  });
  fabric.bumpMap = plush;
  fabric.bumpScale = 0.012;
  function strand(length, width, z, side) {
    const n = 15,
      step = length / n;
    const pts = Array.from(
      { length: n + 1 },
      (_, i) => new T.Vector3(0.95 + i * step * 0.8, -i * step * 0.6, z),
    );
    const old = pts.map((v) => v.clone()),
      delta = new T.Vector3(),
      next = new T.Vector3();
    const geo = new T.PlaneGeometry(1, 1, 4, n),
      pos = geo.attributes.position,
      uv = geo.attributes.uv;
    const ribbon = new T.Mesh(geo, fabric);
    ribbon.frustumCulled = false;
    scarf.add(ribbon);
    const ends = Array.from({ length: 5 }, () =>
      ball(scarf, fabric, 0, 0, 0, 0.021, 0.092, 0.021),
    );
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= 4; i++)
        uv.setXY(j * 5 + i, (j / n) * 0.32, i * 0.12);
    function stepOnce(wind, turn, vy, time) {
      for (let i = 1; i <= n; i++) {
        const p = pts[i],
          a = i / n;
        next.copy(p);
        p.addScaledVector(delta.subVectors(p, old[i]), 0.936);
        old[i].copy(next);
        p.x +=
          0.0018 + (1 - a) ** 6 * 0.055 + Math.sin(time * 3 + a * 6) * 0.001;
        p.y -= 0.0055 + vy * 0.0007;
        p.z +=
          (-wind * 0.012 + turn * 0.002) * a +
          0.0006 * Math.sin(time * 4 - 5 * a);
        p.z += (z - p.z) * 0.002;
        p.x = Math.max(p.x, 1.11 - 0.23 * (1 - a) ** 6 + side * 0.07);
        p.y = Math.max(-1.08, p.y);
      }
      for (let pass = 0; pass < 7; pass++)
        for (let i = 1; i <= n; i++) {
          delta.subVectors(pts[i], pts[i - 1]);
          delta.multiplyScalar(
            (1 - step / (delta.length() || 1)) * (i === 1 ? 1 : 0.5),
          );
          pts[i].sub(delta);
          if (i !== 1) pts[i - 1].add(delta);
        }
    }
    return (count, ...args) => {
      for (let k = 0; k < count; k++) stepOnce(...args);
      for (let j = 0; j <= n; j++) {
        const p = pts[j];
        delta
          .subVectors(pts[Math.min(n, j + 1)], pts[Math.max(0, j - 1)])
          .normalize();
        const theta = Math.atan2(delta.y, delta.x);
        for (let i = 0; i <= 4; i++) {
          const u = ((i - 2) * width) / 4;
          const x = p.x - u * Math.sin(theta),
            y = p.y + u * Math.cos(theta),
            depth = p.z + u * 0.32 + 0.035 * Math.cos(i * 0.8);
          pos.setXYZ(j * 5 + i, x, y, depth);
          if (j === n) {
            const tassel = ends[i];
            tassel.position.set(
              x + 0.07 * delta.x,
              y + 0.07 * delta.y,
              depth + 0.07 * delta.z,
            );
            tassel.rotation.z = theta - Math.PI / 2;
          }
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    };
  }
  fabric.side = T.DoubleSide;
  const strips = [strand(1.19, 0.34, 0.54, 1), strand(1.59, 0.39, 0.77, 0)];
  let clock = 0;
  return (dt, ...args) => {
    clock += dt * 100;
    const count = Math.floor(clock);
    clock -= count;
    for (const update of strips) update(count, ...args);
  };
}
