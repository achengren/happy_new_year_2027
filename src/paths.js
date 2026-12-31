// Positions use the village's XZ plane. Path planning and manual motion share clearance.
export const radius = 20;
export function paths(blocks) {
  const gap = (x, z, b) => Math.hypot(x - b.x, z - b.z) - b.r;
  const clear = (x, z, pad = 0.8) =>
    Math.hypot(x, z) <= radius && blocks.every((b) => gap(x, z, b) >= pad);
  function move(x, z, dx, dz) {
    const n = Math.ceil(Math.hypot(dx, dz) / 0.15);
    for (let i = 0; i < n; i++) {
      let u = x + dx / n,
        v = z + dz / n;
      for (const b of blocks) {
        const d = Math.hypot(u - b.x, v - b.z),
          r = b.r + 0.8;
        if (d < r && d > 0) {
          u = b.x + ((u - b.x) * r) / d;
          v = b.z + ((v - b.z) * r) / d;
        }
      }
      const scale = Math.max(1, Math.hypot(u, v) / radius);
      if (clear(u / scale, v / scale, 0.799)) {
        x = u / scale;
        z = v / scale;
      }
    }
    return { x, z };
  }
  // Segment test against expanded obstacle footprints.
  function visible(a, b, pad = 0.798) {
    const dx = b.x - a.x,
      dz = b.z - a.z;
    return blocks.every((o) => {
      const k = Math.min(
        1,
        Math.max(
          0,
          ((o.x - a.x) * dx + (o.z - a.z) * dz) / (dx * dx + dz * dz || 1),
        ),
      );
      return gap(a.x + k * dx, a.z + k * dz, o) >= pad;
    });
  }
  const grid = [];
  for (let i = -40; i <= 40; i++)
    for (let j = -40; j <= 40; j++)
      if (clear(i / 2, j / 2, 0.85)) grid.push({ x: i / 2, z: j / 2, i, j });
  const nodes = new Map(grid.map((p) => [p.i * 100 + p.j, p]));
  function plan(start, goal) {
    if (clear(goal.x, goal.z) && visible(start, goal)) return [goal];
    const distance = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
    const first = grid
      .filter((p) => distance(p, start) < 2 && visible(start, p))
      .sort((a, b) => distance(a, start) - distance(b, start))[0];
    if (!first) return [];
    const queue = [first],
      parent = new Map([[first, null]]);
    let end = first,
      exact = false;
    for (const p of queue) {
      if (distance(p, goal) < distance(end, goal)) end = p;
      if (distance(p, goal) < 1 && clear(goal.x, goal.z) && visible(p, goal)) {
        exact = true;
        end = p;
        break;
      }
      for (const d of [1, -1, 100, -100, 99, -99, 101, -101]) {
        const q = nodes.get(p.i * 100 + p.j + d);
        if (q && !parent.has(q) && visible(p, q)) {
          parent.set(q, p);
          queue.push(q);
        }
      }
    }
    const route = exact ? [goal] : [];
    for (let p = end; p; p = parent.get(p)) route.unshift(p);
    const result = [];
    let from = start;
    for (let i = 0; i < route.length; ) {
      let j = route.length - 1;
      while (j > i && !visible(from, route[j])) j--;
      from = route[j];
      result.push(from);
      i = j + 1;
    }
    return result;
  }
  return { move, plan };
}
