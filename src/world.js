import { knit } from "./scarf.js";
import { outfits } from "./wardrobe.js";
import { village } from "./village.js";
import * as T from "../assets/three/three.module.min.js";
const pi = Math.PI;
export function world(canvas) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32.8, innerWidth / innerHeight, 0.1, 110);
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const ballGeo = new T.SphereGeometry(1, 32, 22),
    mats = new Map();
  function put(parent, obj, x = 0, y = 0, z = 0) {
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  function mat(color) {
    if (typeof color === "object") return color;
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.79 }));
    return mats.get(color);
  }
  function group(parent, ...pos) {
    return put(parent, new T.Group(), ...pos);
  }
  function mesh(parent, geo, color, ...pos) {
    return put(parent, new T.Mesh(geo, mat(color)), ...pos);
  }
  function ball(parent, c, x, y, z, a, b = a, d = a) {
    const obj = mesh(parent, ballGeo, c, x, y, z);
    obj.scale.set(a, b, d);
    return obj;
  }
  function line(parent, c, r, points) {
    const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    return mesh(parent, new T.TubeGeometry(path, 24, r, 10), c);
  }
  const gold = new T.MeshStandardMaterial({
    color: 0xffb941,
    metalness: 0.36,
    roughness: 0.32,
    emissive: 0x693000,
  });
  const glow = new T.MeshBasicMaterial({ color: 0xffeb9d });
  const white = 0xfff7e6,
    skin = 0xffcb9f,
    dark = 0x301927,
    red = 0xde1033;
  scene.add(new T.HemisphereLight(0xfff6f5, 0x9393eb, 1.35));
  put(scene, new T.DirectionalLight(0xffe1b1, 2), -4, 7, 4);
  put(scene, new T.DirectionalLight(0xa1bbff, 2.8), 4, 3, -4);
  const skyLight = put(scene, new T.DirectionalLight(0xffdda8, 0), 0, 6, -3);
  const flash = put(scene, new T.PointLight(0xffbd72, 0), 0, 3, 3);
  function paint(n, draw) {
    let c = document.createElement("canvas");
    c.width = c.height = n;
    draw(c.getContext("2d"), n);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }
  const blur = paint(256, (g) => {
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "#09072a");
    grad.addColorStop(0.65, "#100d39aa");
    grad.addColorStop(1, "#10103700");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
  });
  function shadow(parent, w, h, y) {
    const obj = mesh(
      parent,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: blur,
        transparent: true,
        depthWrite: false,
      }),
      0,
      y,
      0,
    );
    obj.rotation.x = -pi / 2;
    return obj;
  }
  const base = group(scene, 0, -2.22),
    sheep = group(base);
  const contact = shadow(base, 4, 3, 0.04);
  contact.geometry.dispose();
  contact.geometry = new T.PlaneGeometry(4, 3, 14, 10);
  const arm = group(sheep, 0.91, 0.91, 0.72);
  ball(arm, white, 0.24, 0, 0, 0.44, 0.277, 0.274);
  const grip = group(arm, 0.56, 0, 0.17);
  ball(grip, 0x633849, 0, 0, 0, 0.234, 0.225, 0.247);
  // An ornament on the front of the snow-covered tree.
  const tree = group(base, 5.24, 0, -0.38);
  tree.scale.set(1, 0.77, 1);
  shadow(tree, 5.4, 4, 0.02).material.opacity = 0.6;
  mesh(tree, new T.CylinderGeometry(0.23, 0.32, 1.5, 20), 0x773329, 0, 0.75);
  ball(tree, white, 0, 0.06, 0, 1.04, 0.26, 0.83);
  for (let tier = 0; tier < 4; tier++) {
    const y = 0.72 + tier * 1.1,
      r = 1.93 - tier * 0.37;
    const layer = group(tree, 0, y);
    const skirt = (color, dy, size) => {
      const points = [
        [0, 0],
        [0.93, 0.02],
        [1, 0.12],
        [0.95, 0.22],
        [0.7, 0.52],
        [0.44, 0.98],
        [0, 1.91],
      ];
      const geo = new T.LatheGeometry(
        points.map(([x, h]) => new T.Vector2(x * r * size, h)),
        72,
      );
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const a = Math.atan2(pos.getX(i), pos.getZ(i));
        pos.setY(
          i,
          pos.getY(i) +
            0.09 *
              Math.sin(7 * a + tier) *
              Math.hypot(pos.getX(i), pos.getZ(i)),
        );
      }
      geo.computeVertexNormals();
      mesh(layer, geo, color, 0, dy);
    };
    skirt(0x0b4b56, 0, 1);
    skirt(0xb6cffa, 0.25, 0.91);
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20 - 0.5) * pi,
        b = Math.cos(a);
      ball(
        layer,
        glow,
        Math.sin(a) * r,
        0.13 + 0.09 * r * Math.sin(7 * a + tier),
        b * r,
        0.044,
      );
      if (i % 4 === 2)
        ball(
          layer,
          i % 8 === 2 ? red : gold,
          0.88 * r * Math.sin(a),
          0.46,
          0.88 * r * b,
          0.116,
        );
    }
  }
  const ornament = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = pi / 2 + (i * pi) / 5,
      r = i % 2 ? 0.17 : 0.39;
    ornament[i ? "lineTo" : "moveTo"](r * Math.cos(a), r * Math.sin(a));
  }
  ornament.closePath();
  mesh(
    tree,
    new T.ExtrudeGeometry(ornament, {
      depth: 0.1,
      bevelSize: 0.02,
      bevelThickness: 0.025,
    }),
    glow,
    0,
    6.19,
  );
  // Project pointer rays onto the moonlit snow below the character.
  const {
    ground,
    height,
    blocks,
    glow: light,
  } = village({
    scene,
    base,
    mesh,
    ball,
    group,
    paint,
    shadow,
  });
  light(tree, 0, 6.19, 0.18, 1.5);
  for (const child of tree.children)
    for (const dot of child.children) {
      if (dot.material === glow && dot.position.z > 0)
        light(
          child,
          dot.position.x,
          dot.position.y,
          dot.position.z + 0.06,
          0.25,
        );
    }
  const marker = mesh(
    base,
    new T.RingGeometry(0.26, 0.31, 40),
    new T.MeshBasicMaterial({ color: 0xffeba9, transparent: true }),
  );
  marker.rotation.x = -pi / 2;
  marker.visible = false;
  line(base, red, 0.039, [
    [5.23, 4.55, -0.18],
    [4.88, 4.22, 0.45],
    [4.16, 4.37, 1.13],
  ]);
  const bell = group(base, 4.16, 4.37, 1.13);
  bell.scale.setScalar(0.37);
  mesh(bell, new T.TorusGeometry(0.32, 0.058, 10, 36), gold, 0, -0.21);
  for (const side of [-1, 1])
    ball(bell, red, side * 0.35, -0.22, 0.21, 0.4, 0.21, 0.16).rotation.z =
      side * 0.4;
  ball(bell, red, 0, -0.22, 0.32, 0.18);
  const profile = [
    [1.13, -2.66],
    [1.19, -2.61],
    [1.18, -2.54],
    [1.02, -2.41],
    [0.91, -2.21],
    [0.82, -1.91],
    [0.76, -1.23],
    [0.73, -1.01],
    [0.64, -0.8],
    [0.44, -0.61],
    [0.18, -0.54],
    [0, -0.54],
  ];
  const brass = new T.MeshStandardMaterial({
    color: 0xffad32,
    roughness: 0.29,
    metalness: 0.34,
    emissive: 0x452000,
    side: T.DoubleSide,
  });
  mesh(
    bell,
    new T.LatheGeometry(
      profile.map((v) => new T.Vector2(...v)),
      96,
    ),
    brass,
  );
  mesh(bell, new T.CircleGeometry(1.135, 80), 0x592120, 0, -2.65).rotation.x =
    pi / 2;
  for (const [r, y, b] of [
    [1.15, -2.62, 0.075],
    [1.02, -2.4, 0.04],
    [0.9, -2.18, 0.027],
    [0.76, -1.14, 0.035],
    [0.735, -1.01, 0.027],
    [0.2, -0.52, 0.06],
  ]) {
    mesh(bell, new T.TorusGeometry(r, b, 12, 100), gold, 0, y).rotation.x =
      pi / 2;
  }
  for (let i = 0; i < 16; i++)
    ball(
      bell,
      glow,
      0.94 * Math.cos((i * pi) / 8),
      -2.29,
      0.94 * Math.sin((i * pi) / 8),
      0.033,
    );
  for (let i = 0; i < 3; i++) {
    const star = group(bell, (i - 1) * 0.47, -1.67, i === 1 ? 0.8 : 0.65);
    star.rotation.y = (i - 1) * 0.65;
    for (let j = 0; j < 4; j++)
      ball(star, glow, 0, 0, 0, 0.03, i === 1 ? 0.31 : 0.14, 0.03).rotation.z =
        (j * pi) / 4;
  }
  const clapper = group(bell, 0, -1.5);
  ball(clapper, 0x782810, 0, -0.76, 0, 0.076, 0.82, 0.076);
  ball(clapper, gold, 0, -1.5, 0, 0.26);
  const wool = group(sheep, 0, 0.96),
    head = group(sheep, 0, 1.95, 0.32);
  ball(wool, white, 0, 0, 0, 1.19, 0.93, 0.96);
  for (let i = 0; i < 16; i++) {
    const a = (i * pi) / 8;
    ball(
      wool,
      white,
      1.02 * Math.cos(a),
      0.54 * Math.sin(a),
      0.21,
      0.36,
      0.36,
      0.59,
    );
  }
  const ears = [],
    eyes = [],
    legs = [];
  for (let s of [-1, 1]) {
    const leg = group(sheep, s * 0.61, 0.54, 0.45);
    legs.push(leg);
    ball(leg, skin, 0, -0.11, 0, 0.21, 0.35, 0.2);
    ball(leg, 0x573343, 0, -0.32, 0.11, 0.23, 0.2, 0.25);
    if (s < 0) ball(wool, white, s * 0.95, -0.15, 0.63, 0.33, 0.45, 0.31);
    if (s < 0) ball(wool, 0x623744, s * 0.95, -0.37, 0.77, 0.22, 0.24, 0.22);
    const ear = group(head, s * 0.95, 0.27);
    ears.push(ear);
    ball(ear, skin, s * 0.34, 0, 0, 0.53, 0.245, 0.22);
    ball(ear, 0xf6918a, s * 0.4, -0.01, 0.118, 0.36, 0.15, 0.11);
  }
  // Wool follows the curvature of the nape, including the reverse camera view.
  for (let row = 0; row < 5; row++) {
    const elevation = -0.57 + row * 0.45,
      cols = [7, 9, 8, 6, 4][row];
    for (let j = 0; j < cols; j++) {
      const a = ((j + 0.5 + 0.11 * (row % 2)) / cols - 0.5) * 3.05;
      ball(
        head,
        white,
        1.06 * Math.cos(elevation) * Math.sin(a),
        0.23 + 0.855 * Math.sin(elevation),
        -0.07 - 0.81 * Math.cos(elevation) * Math.cos(a),
        0.322,
        0.305,
        0.304,
      );
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.31;
    ball(
      wool,
      white,
      0.98 * Math.sin(a),
      -0.16,
      -0.78 * Math.cos(a),
      0.32,
      0.37,
      0.34,
    );
  }
  ball(wool, white, 0, -0.14, -1.145, 0.292, 0.28, 0.256);
  ball(head, white, 0, 0.24, -0.07, 1.31, 1.08, 1);
  ball(head, skin, 0, 0.06, 0.39, 1.04, 0.915, 0.77);
  for (let i = 0; i < 13; i++) {
    const a = (i * pi) / 12;
    ball(
      head,
      white,
      1.06 * Math.cos(a),
      0.24 + 0.81 * Math.sin(a),
      0.41,
      0.33,
      0.35,
      0.39,
    );
  }
  for (let i = -2; i <= 2; i++)
    ball(
      head,
      white,
      i * 0.346,
      0.904 - 0.059 * i * i,
      0.78,
      0.34,
      0.33 + (i % 2) * 0.04,
      0.31,
    );
  for (let s of [-1, 1]) {
    const x = s * 0.446;
    const eye = group(head, x, 0.056, 1.092),
      open = group(eye);
    ball(open, dark, 0, 0, 0, 0.094, 0.146, 0.062);
    ball(open, white, -0.027, 0.056, 0.052, 0.029);
    const lid = line(eye, dark, 0.031, [
      [-0.15, 0.025, s * 0.055],
      [0, -0.05, 0.029],
      [0.15, 0.025, -s * 0.073],
    ]);
    eyes.push({ lid, open });
    ball(
      head,
      0xff9086,
      s * 0.637,
      -0.156,
      0.958,
      0.168,
      0.084,
      0.055,
    ).rotation.y = s * 0.52;
    line(head, 0x623343, 0.018, [
      [0, -0.195, 1.14],
      [s * 0.078, -0.26, 1.12],
      [s * 0.16, -0.207, 1.112],
    ]);
  }
  ball(head, 0x562831, 0, -0.151, 1.142, 0.094, 0.061, 0.042);
  const scarf = group(sheep, 0, 1.23, 0.08);
  ball(scarf, red, 0, 0, 0, 1.29, 0.34, 1.08);
  ball(scarf, red, 0.93, 0, 0.62, 0.305, 0.284, 0.294);
  ball(scarf, red, 0, 0.132, 0, 1.245, 0.269, 1.06).rotation.z = 0.052;
  ball(scarf, gold, 0, -0.2, 1.09, 0.172);
  ball(scarf, dark, 0, -0.26, 1.24, 0.039);
  scarf.scale.x = -1;
  const fabric = mat(red).clone();
  scarf.traverse((o) => {
    if (o.material === mat(red)) o.material = fabric;
  });
  const prints = [];
  for (let i = 0; i < 10; i++) {
    const track = shadow(base, 0.26, 0.37, 0.02);
    track.position.set(-1.61 + i * 0.345, 0.02, i % 2 ? 0.49 : -0.33);
    track.material.opacity = 0.34;
    prints.push(track);
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  resize();
  addEventListener("resize", resize);
  const ray = new T.Raycaster();
  function hit(x, y) {
    ray.setFromCamera({ x: x * 2 - 1, y: 1 - 2 * y }, camera);
    return ray.intersectObject(sheep).some((h) => {
      for (let node = h.object; node; node = node.parent)
        if (!node.visible) return false;
      return true;
    });
  }
  const powder = group(base);
  for (let i = 0; i < 36; i++)
    ball(powder, white, 0, 0, 0, 0.026 + (i % 5) * 0.013);
  const normal = new T.Vector3(),
    axis = new T.Vector3(0, 0, 1);
  function align(obj, x, z) {
    const d = 0.14;
    obj.position.set(x, height(x, z) + 0.038, z);
    if (obj === contact) {
      obj.rotation.set(-Math.PI / 2, 0, 0);
      const coords = obj.geometry.attributes.position;
      const scale = obj.scale.x;
      for (let i = 0; i < coords.count; i++) {
        const dy =
          height(x + coords.getX(i) * scale, z - coords.getY(i) * scale) -
          height(x, z);
        coords.setZ(i, dy / scale);
      }
      coords.needsUpdate = true;
      return;
    }
    normal
      .set(
        height(x - d, z) - height(x + d, z),
        d * 2,
        height(x, z - d) - height(x, z + d),
      )
      .normalize();
    obj.quaternion.setFromUnitVectors(axis, normal);
  }
  const look = new T.Vector3(),
    eye = new T.Vector3(),
    point = new T.Vector3();
  return {
    ringPosition() {
      clapper.getWorldPosition(point).project(camera);
      return [(point.x + 1) / 2, (1 - point.y) / 2];
    },
    sheep,
    head,
    cloth: knit(scarf, fabric, ball, paint),
    ears,
    eyes,
    legs,
    base,
    arm,
    bell,
    clapper,
    contact,
    prints,
    blocks,
    height,
    align,
    powder(age) {
      powder.visible = age > 0 && age < 1.8;
      if (!powder.visible) return;
      powder.children.forEach((p, i) => {
        const t = age - (i % 6) * 0.032;
        p.visible = t >= 0;
        p.position.set(
          4.18 + Math.sin(2.4 * i) * (0.3 + t * 1.46) - t,
          3.64 + (i % 4) * 0.16 + t * 1.55 - 4 * t * t,
          1.16 + Math.cos(2.4 * i) * (0.16 + t),
        );
      });
    },
    dress: outfits({
      head,
      group,
      mesh,
      ball,
      line,
      paint,
      fabric,
      gold,
      white,
    }),
    tree,
    skyLight,
    flash,
    hit,
    marker,
    groundAt(x, y) {
      ray.setFromCamera({ x: x * 2 - 1, y: 1 - 2 * y }, camera);
      if (ray.intersectObject(bell).length) return "bell";
      return ray.intersectObject(ground)[0]?.point;
    },
    draw(view, follow, pan, preview = false) {
      const { yaw, pitch, zoom } = view;
      const x = sheep.position.x,
        z = sheep.position.z;
      const weight = follow;
      const focusY =
        height(x, z) -
        1.19 +
        Math.max(0, sheep.position.y - height(x, z) - 0.22) * 0.56;
      const radius = 12.4 * zoom;
      let angle = 0.29 + pitch;
      // Sweep the boom above nearby roofs and trees. Pull in over steep slopes.
      const sx = Math.sin(yaw),
        sz = Math.cos(yaw);
      if (weight > 0) {
        for (const b of blocks) {
          const along = (b.x - x) * sx + (b.z - z) * sz;
          const side = Math.abs((b.x - x) * sz - (b.z - z) * sx);
          const r = b.r + 0.21;
          if (along <= 0 || along > radius + r || side >= r) continue;
          const edge = along - Math.sqrt(r * r - side * side);
          if (edge > radius * Math.cos(angle)) continue;
          const top = b.h - 2.73 - focusY + 0.24;
          angle = Math.max(angle, Math.atan2(top, Math.max(0.2, edge)));
        }
      }
      angle = Math.min(1.32, angle);
      view.boom = Math.max(angle, (view.boom || angle) * 0.92 + angle * 0.08);
      angle = view.boom;
      look.set(0, pan, -0.12).lerp(point.set(x, focusY, z), weight);
      eye
        .set(0, 1.14, 17)
        .lerp(
          point.set(
            x + sx * radius * Math.cos(angle),
            focusY + radius * Math.sin(angle),
            z + sz * radius * Math.cos(angle),
          ),
          weight,
        );
      camera.position.copy(eye);
      camera.lookAt(look);
      if (preview) {
        const offset = -Math.min(1.6, innerWidth / innerHeight);
        camera.position.set(offset, 0.54, 10.6);
        camera.lookAt(offset, -0.54, 0);
      }
      renderer.render(scene, camera);
    },
  };
}
