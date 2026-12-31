import * as T from "../assets/three/three.module.min.js";

// All distances are in the same world units as the sheep. Keep the clearing flat.
export function village({ scene, base, mesh, ball, group, paint, shadow }) {
  scene.fog = new T.Fog(0x383f95, 19, 64);
  const rand = T.MathUtils.seededRandom;
  rand(2027);
  const terrain = new T.PlaneGeometry(112, 112, 128, 144);
  terrain.rotateX(-Math.PI / 2);

  const blocks = [{ x: 5.24, z: -0.38, r: 1.68, h: 5 }];
  const pos = terrain.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    const d = T.MathUtils.smoothstep(Math.abs(z), 4, 14);
    pos.setY(
      i,
      d *
        (0.9 +
          Math.sin(x * 0.37 + z * 0.21) * 0.65 +
          Math.cos(z * 0.73) * 0.33) +
        T.MathUtils.smoothstep(Math.abs(x), 7, 15) * 0.8,
    );
  }
  // Match the exact triangle split in PlaneGeometry, including sloping terrain.
  function height(x, z) {
    const u = ((x + 56) * 128) / 112,
      v = ((z + 56) * 144) / 112;
    const i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j,
      k = j * 129 + i;
    if (a + b <= 1)
      return (
        pos.getY(k) * (1 - a - b) + pos.getY(k + 1) * a + pos.getY(k + 129) * b
      );
    return (
      pos.getY(k + 130) * (a + b - 1) +
      pos.getY(k + 1) * (1 - b) +
      pos.getY(k + 129) * (1 - a)
    );
  }
  terrain.computeVertexNormals();
  const ground = mesh(
    base,
    terrain,
    new T.ShaderMaterial({
      vertexShader: `
      varying vec3 p;
      varying float fog;
      void main(){
        p=position;
        vec4 v=modelViewMatrix*vec4(position,1.);
        fog=smoothstep(21.,55.,-v.z);
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader: `
      varying vec3 p;
      varying float fog;
      void main(){
        float k=exp(-dot(p.xz,p.xz)*.014);
        float glint=fract(sin(dot(floor(p.xz*160.),vec2(83.31,35.74)))*3481.);
        vec3 c=mix(vec3(.043,.075,.325),vec3(.204,.312,.89),k);
        c+=.025*glint+vec3(.05,.065,.09)*p.y;
        c+=vec3(.31,.09,.035)*exp(-.21*pow(length(p.xz-vec2(-6.,-4.)),2.));
        gl_FragColor=vec4(mix(c,vec3(.065,.07,.32),fog),1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  const halo = paint(128, (g) => {
    const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, "#ffcc63");
    glow.addColorStop(0.27, "#ffae4f6a");
    glow.addColorStop(1, "#fa743000");
    g.fillStyle = glow;
    g.fillRect(0, 0, 128, 128);
  });
  const soft = new T.SpriteMaterial({
    map: halo,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  function glow(parent, x, y, z, size) {
    const lamp = new T.Sprite(soft);
    lamp.position.set(x, y, z);
    lamp.scale.set(size, size, 1);
    parent.add(lamp);
  }
  const cube = new T.BoxGeometry(1, 1, 1);
  const box = (p, c, x, y, z, w, h, l) => {
    const m = mesh(p, cube, c, x, y, z);
    m.scale.set(w, h, l);
    return m;
  };
  const warm = new T.MeshBasicMaterial({ color: 0xffcf69 }),
    snow = 0xabbffb;
  const roofColor = 0x552a48,
    wood = 0x542941;
  function cabin(x, y, z, scale, turn) {
    y = height(x, z);
    blocks.push({ x, z, r: 1.99 * scale, h: y + 4.25 * scale, house: true });
    const house = group(base, x, y, z);
    house.rotation.y = turn;
    box(house, wood, 0, -0.42, 0, 3.08, 1, 2.45);
    // Give the back facades a lit door and windows for the return walk.
    box(house, wood, 0, 1, -1.22, 0.91, 2, 0.1);
    box(house, warm, 0, 1.51, -1.28, 0.55, 0.45, 0.04);
    for (const side of [-1, 1])
      box(house, warm, side, 1.25, -1.2, 0.48, 0.64, 0.08);
    glow(house, 0, 1.51, -1.35, 1.65);
    house.scale.setScalar(scale);
    shadow(house, 6, 5, 0.04).material.opacity = 0.7;
    box(house, 0xad5443, 0, 1.08, 0, 3, 2.32, 2.36);
    const gable = new T.Shape();
    gable.moveTo(-1.5, 2.2);
    gable.lineTo(0, 3.76);
    gable.lineTo(1.5, 2.2);
    mesh(
      house,
      new T.ExtrudeGeometry(gable, { depth: 2.36, bevelEnabled: false }),
      0x974640,
      0,
      0,
      -1.18,
    );
    for (const side of [-1, 1]) {
      for (const [off, c] of [
        [0, roofColor],
        [0.2, snow],
      ]) {
        box(house, c, side * 0.89, 2.91 + off, 0, 2.68, 0.22, 3.14).rotation.z =
          -side * 0.81;
      }
      for (let i = 0; i < 11; i++) {
        ball(
          house,
          snow,
          side * (0.04 + 0.17 * i),
          4 - 0.175 * i,
          1.52,
          0.195,
          0.16 + rand() * 0.08,
          0.176,
        );
        if (i % 2 === 1)
          ball(
            house,
            warm,
            side * (0.04 + 0.17 * i),
            3.65 - 0.175 * i,
            1.59,
            0.046,
          );
      }
      box(house, wood, 1.4 * side, 1.15, 1.2, 0.13, 2.2, 0.12);
      box(house, snow, side * 1.81, 2.17, 0, 0.23, 0.24, 3.2);
      box(house, warm, side * 1.51, 1.25, 0, 0.04, 0.96, 0.84);
      box(house, wood, side * 1.56, 1.26, 0, 0.04, 0.065, 0.88);
      box(house, wood, side * 1.56, 1.26, 0, 0.04, 1, 0.05);
      glow(house, side * 1.59, 1.3, 0, 2.7);
      ball(house, snow, side, 0, 1.34, 0.93, 0.25, 0.46);
    }
    box(house, wood, 0, 2.19, 1.19, 3, 0.13, 0.14);
    box(house, 0x803950, 0.94, 3.5, -0.44, 0.47, 1.68, 0.5);
    box(house, snow, 0.94, 4.34, -0.44, 0.63, 0.21, 0.65);
    for (const [x, y, r] of [
      [0, 2.8, 0.5],
      [-0.72, 1.24, 0.86],
      [0.72, 1.24, 0.86],
    ]) {
      const win = group(house, x, y, 1.24);
      box(win, wood, 0, 0, 0, r + 0.18, r + 0.21, 0.09);
      box(win, warm, 0, 0, 0.06, r, r + 0.06, 0.05);
      box(win, wood, 0, 0, 0.1, 0.065, r + 0.12, 0.05);
      box(win, wood, 0, 0, 0.1, r, 0.06, 0.05);
      ball(win, snow, 0, -r * 0.56, 0.11, r * 0.67, 0.09, 0.19);
      glow(win, 0, 0, 0.2, r * 2.6);
    }
  }
  cabin(-8.35, 0.05, -5.7, 0.93, 0.46);
  cabin(10.4, 0.3, -8.4, 0.87, -0.47);
  cabin(-6.55, 0.7, -12.7, 0.64, 0.26);
  cabin(5.45, 0.72, -14, 0.63, -0.32);
  cabin(-13, 1, -16, 1.2, 0.12);
  cabin(15, 1, -18, 1.22, -0.27);
  const matrix = new T.Matrix4();
  function batch(geo, color, items) {
    const obj = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({ color, roughness: 1 }),
      items.length,
    );
    items.forEach(([x, y, z, s, h], i) =>
      obj.setMatrixAt(i, matrix.makeScale(s, h, s).setPosition(x, y, z)),
    );
    base.add(obj);
  }
  // Small pools of amber light connect the path to the windows.
  for (const [x, z] of [
    [-5.85, -2.8],
    [-4.87, -5.2],
    [3.7, -6.8],
  ]) {
    blocks.push({ x, z, r: 0.18, h: height(x, z) + 2 });
    const lamp = group(base, x, height(x, z), z);
    box(lamp, wood, 0, 0.74, 0, 0.105, 1.5, 0.105);
    box(lamp, warm, 0, 1.55, 0, 0.29, 0.42, 0.29);
    for (const y of [1.32, 1.8]) box(lamp, wood, 0, y, 0, 0.42, 0.08, 0.42);
    ball(lamp, snow, 0, 1.89, 0, 0.31, 0.16, 0.31);
    glow(lamp, 0, 1.55, 0.23, 1.65);
    const spill = mesh(
      lamp,
      new T.PlaneGeometry(2.9, 2.6),
      new T.MeshBasicMaterial({
        map: halo,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
      0,
      0.04,
      0,
    );
    const n = new T.Vector3(
      height(x - 0.1, z) - height(x + 0.1, z),
      0.2,
      height(x, z - 0.1) - height(x, z + 0.1),
    ).normalize();
    spill.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
  }
  const leaves = [],
    caps = [],
    trunks = [],
    drifts = [];
  function pine(x, y, z, h) {
    y = height(x, z);
    if (Math.hypot(x, z) < 32) blocks.push({ x, z, r: h * 0.206, h: y + h });
    trunks.push([x, y + h * 0.19, z, h * 0.04, h * 0.39]);
    for (let i = 0; i < 4; i++) {
      const r = h * (0.245 - i * 0.038),
        cy = y + h * (0.33 + i * 0.16);
      leaves.push([x, cy, z, r, h * 0.39]);
      caps.push([x, cy + h * 0.045, z, r * 0.94, h * 0.4]);
      for (let j = 0; j < 9; j++) {
        const a = (j * 2 * Math.PI) / 9;
        drifts.push([
          x + r * 0.74 * Math.cos(a),
          cy - h * (0.11 + rand() * 0.034),
          z + r * 0.74 * Math.sin(a),
          r * 0.29,
          h * 0.04,
        ]);
      }
    }
  }
  for (let i = 0; i < 180; i++)
    pine(rand() * 84 - 42, 0, -19 - rand() * 21, 1.7 + rand() * 2.35);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++)
      pine(s * (9 + rand() * 9), 0.24, -8 - rand() * 10, 3 + rand() * 3);
    pine(s * 6.4, 0, -9, 3.35);
    pine(s * 9.95, 0, -2.4, 7.5);
    pine(s * 8.2, 0, 0.3, 4.45);
    pine(s * 7.6, 0, 2.72, 3.2);
  }
  // Finish the far side of the clearing for the reverse view.
  for (let i = 0; i < 100; i++) {
    const angle = i * 2.39996,
      d = 21 + rand() * 18;
    if (Math.cos(angle) > -0.58)
      pine(d * Math.sin(angle), 0, d * Math.cos(angle), 3 + rand() * 5);
  }
  for (const side of [-1, 1]) {
    pine(side * 6.9, 0, 10.7, 5);
    pine(side * 8.4, 0, 13, 4.45);
    pine(side * 12.3, 0.8, 7.5, 6.1);
    cabin(side * 6, 0.8, 16, 0.98, Math.PI + side * 0.39);
    cabin(side * 14, 1, 4, 0.89, -side * 1.39);
  }
  cabin(-1, 0.5, 19, 0.72, Math.PI - 0.1);
  const cone = new T.ConeGeometry(1, 1, 14);
  batch(cone, 0x103453, leaves);
  batch(cone, 0x889add, caps);
  batch(new T.CylinderGeometry(1, 1, 1, 8), wood, trunks);
  batch(new T.SphereGeometry(1, 9, 6), 0x899cdc, drifts);
  const ridge = [];
  for (let i = 0; i < 29; i++)
    ridge.push([
      -56 + 4 * i,
      0,
      -44 - rand() * 10,
      8 + rand() * 8,
      5 + rand() * 4.7,
    ]);
  batch(new T.ConeGeometry(1, 1, 7), 0x879ade, ridge);
  return { ground, glow, height, blocks };
}
