import * as T from "../assets/three/three.module.min.js";

// Everything is attached to the same animated head and scarf as the base outfit.
export function outfits({
  head,
  group,
  mesh,
  ball,
  line,
  paint,
  fabric,
  gold,
  white,
}) {
  const hats = [null, group(head), group(head), group(head)];
  const [, knit, beret, antlers] = hats;
  const trim = fabric.clone();
  const hoop = (p, c, r, width, ...at) =>
    mesh(p, new T.TorusGeometry(r, width, 12, 52), c, ...at);
  knit.position.set(-0.08, 1.09, -0.03);
  knit.rotation.z = 0.16;
  ball(knit, trim, 0, 0.17, 0, 1.01, 0.74, 0.91);
  for (let i = 0; i < 38; i++) {
    const a = (i * Math.PI) / 19;
    ball(
      knit,
      white,
      1.01 * Math.cos(a),
      0.03,
      0.94 * Math.sin(a),
      0.14,
      0.18,
      0.121,
    );
  }
  ball(knit, white, 0, 0.99, 0, 0.245);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    ball(
      knit,
      white,
      0.18 * Math.cos(a),
      0.99 + 0.11 * Math.sin(2 * a),
      0.18 * Math.sin(a),
      0.121,
    );
  }
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.36;
    const stitch = ball(
      knit,
      white,
      0.92 * Math.sin(a),
      0.43,
      0.855 * Math.cos(a),
      0.045,
      0.082,
      0.04,
    );
    stitch.rotation.z = i % 2 ? 0.52 : -0.52;
  }
  beret.position.set(0.18, 1.14, -0.04);
  beret.rotation.z = -0.23;
  ball(beret, trim, 0.08, 0.16, 0, 1.13, 0.374, 0.97);
  ball(beret, trim, 0, 0.49, 0, 0.066, 0.14, 0.063);
  hoop(beret, 0x592844, 0.88, 0.078, 0, 0.036, 0).rotation.x = Math.PI / 2;
  for (let j = 0; j < 6; j++)
    ball(
      beret,
      white,
      -0.35 + 0.112 * Math.cos((j * Math.PI) / 3),
      0.15 + 0.112 * Math.sin((j * Math.PI) / 3),
      0.91,
      0.084,
    );
  ball(beret, gold, -0.35, 0.15, 0.99, 0.074);
  for (const d of [-1, 1]) {
    const timber = 0x995232;
    const tip = (x, y) => ball(antlers, timber, d * x, y, 0, 0.085);
    line(antlers, timber, 0.087, [
      [0.72 * d, 0.83, 0],
      [0.96 * d, 1.25, 0],
      [1.25 * d, 1.54, 0],
      [1.29 * d, 1.86, 0],
    ]);
    tip(1.29, 1.86);
    for (const [x, y, u, v] of [
      [1, 1.3, 0.94, 1.62],
      [1.22, 1.52, 1.57, 1.64],
    ]) {
      line(antlers, timber, 0.082, [
        [d * x, y, 0],
        [d * u, v, 0],
      ]);
      tip(u, v);
    }
    for (let j = 0; j < 2; j++)
      ball(
        antlers,
        0x247057,
        d * (0.82 + j * 0.3),
        1.15,
        0.12,
        0.216,
        0.1,
        0.074,
      ).rotation.z = d * (j ? 0.41 : -0.46);
    ball(antlers, 0xe82841, d * 0.95, 1.12, 0.21, 0.117);
    ball(antlers, gold, d * 1.11, 1.1, 0.2, 0.09);
  }
  const frames = [null, group(head), group(head)];
  for (const [pair, c] of [
    [frames[1], gold],
    [frames[2], 0x342039],
  ]) {
    const wire = pair === frames[1] ? 0.024 : 0.044;
    line(pair, c, wire, [
      [-0.176, 0.094, 1.22],
      [0, 0.15, 1.25],
      [0.176, 0.094, 1.22],
    ]);
    for (const d of [-1, 1]) {
      hoop(pair, c, 0.278, wire, d * 0.452, 0.053, 1.21).rotation.y = d * 0.12;
      line(pair, c, wire, [
        [d * 0.73, 0.07, 1.18],
        [d * 0.89, 0.14, 0.88],
        [d * 1.1, 0.17, 0.56],
      ]);
    }
  }
  const patternMap = paint(512, () => {});
  return ({ hat, glasses, pattern }, shade) => {
    for (const [i, h] of hats.entries()) if (h) h.visible = hat === i;
    for (const [i, f] of frames.entries()) if (f) f.visible = glasses === i;
    trim.color.set(shade);
    if (!pattern) {
      fabric.map = null;
      fabric.color.set(shade);
    } else {
      const g = patternMap.image.getContext("2d");
      g.fillStyle = shade;
      g.fillRect(0, 0, 512, 512);
      g.fillStyle = "#fff3d3";
      if (pattern === 1) {
        for (let i = 0; i < 12; i++) g.fillRect((i * 512) / 12, 0, 14, 512);
      } else {
        for (let i = 0; i < 16; i++)
          for (let j = 0; j < 9; j++) {
            g.beginPath();
            g.arc(
              (i + 0.25 + 0.5 * (j % 2)) * 32,
              32 + j * 56,
              7,
              0,
              Math.PI * 2,
            );
            g.fill();
          }
      }
      fabric.map = patternMap;
      fabric.color.set(0xffffff);
      patternMap.needsUpdate = true;
    }
    fabric.needsUpdate = true;
  };
}
