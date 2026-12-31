import { closet } from "./closet.js";
import { world } from "./world.js";
import { effects } from "./effects.js";
const $ = (id) => document.getElementById(id);
const stage = $("stage"),
  fx = effects($("sky"), $("snow"));
let w;
try {
  w = world(stage);
} catch (err) {
  $("wake").textContent = "Enable WebGL and reload to meet the sheep.";
  throw err;
}
const {
  sheep,
  head,
  tail,
  eyes,
  ears,
  legs,
  base,
  arm,
  cord,
  bell,
  clapper,
  contact,
  flash,
} = w;
const sin = Math.sin,
  clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const hill = (x) => (x <= 0 || x >= 1 ? 0 : sin(Math.PI * x));
let t = 0,
  last = performance.now(),
  playing = false,
  pet = -5,
  mouse = 0,
  nextShow = 13;
// Automatic walking and manual controls share one position and gait.
const keys = new Set();
const view = { yaw: 0, pitch: 0, zoom: 1 };
const goal = { ...view };
let drag = null,
  suppress = false;
function home() {
  goal.yaw = Math.round(view.yaw / (Math.PI * 2)) * Math.PI * 2;
  goal.pitch = 0;
  goal.zoom = 1;
  drag = null;
  $("home").hidden = true;
  document.body.classList.remove("orbit");
}
$("home").onclick = home;
window.addEventListener("keydown", (e) => {
  if (e.code === "KeyR" && !e.ctrlKey && !e.metaKey) home();
});
function orbit() {
  $("home").hidden = false;
  document.body.classList.add("orbit");
  if (playing && ringAt === Infinity && target !== dock) resume = t + 4;
}
stage.onpointerdown = (e) => {
  if (e.button !== 0 || !free()) return;
  suppress = false;
  stage.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, ...goal };
};
stage.onpointerup = stage.onpointercancel = () => {
  drag = null;
  stage.style.cursor = "grab";
};
stage.addEventListener(
  "wheel",
  (e) => {
    if (e.ctrlKey || !free()) return;
    e.preventDefault();
    goal.zoom = Math.max(
      0.63,
      Math.min(1.35, goal.zoom * Math.exp(e.deltaY * 0.001)),
    );
    orbit();
  },
  { passive: false },
);

const directions = {
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
};
const dock = { x: 2.9, z: 0.22 };
let ringAt, px, pz, target, resume, stride, travel, facing, foot, steps;
function free() {
  return !fitting && (!playing || ringAt === Infinity || t - ringAt > 9.9);
}
function limit(x, z) {
  const edge = (innerWidth / innerHeight) * 5 - 1.35;
  return {
    x: Math.max(-Math.min(6, edge), Math.min(edge, 3.05, x)),
    z: Math.max(-2.6, Math.min(3.75, z)),
  };
}
function steer() {
  if (!playing) reset(true);
  target = null;
  resume = t + 4;
  w.marker.visible = false;
}
window.addEventListener("keydown", (e) => {
  if (!directions[e.code] || e.metaKey || e.ctrlKey || e.altKey || !free())
    return;
  e.preventDefault();
  steer();
  keys.add(e.code);
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => keys.clear());
function navigate(dt) {
  if (!playing || !free()) return;
  let dx = 0,
    dz = 0;
  if (keys.size) {
    for (const key of keys) {
      dx += directions[key][0];
      dz += directions[key][1];
    }
    resume = t + 4;
    const c = Math.cos(view.yaw),
      s = sin(view.yaw);
    const dest = limit(px + dx * c + dz * s, pz + dz * c - dx * s);
    dx = dest.x - px;
    dz = dest.z - pz;
  } else {
    if (!target && t >= resume && ringAt === Infinity) target = dock;
    if (target) {
      dx = target.x - px;
      dz = target.z - pz;
    }
  }
  const distance = Math.hypot(dx, dz),
    moving = distance > 0.015;
  if (moving) {
    const step = Math.min(distance, dt * (target === dock ? 2.55 : 3.8));
    px += (dx * step) / distance;
    pz += (dz * step) / distance;
    facing = Math.atan2(dx, dz);
    stride += step * 6.7;
    foot += step;
    if (foot > 0.46) {
      const stamp = w.prints[steps++ % w.prints.length],
        side = steps % 2 ? 0.24 : -0.24;
      stamp.position.set(
        px + Math.cos(facing) * side,
        0.023,
        pz - sin(facing) * side,
      );
      stamp.visible = true;
      stamp.userData.time = t;
      foot = 0;
    }
  } else if (target) {
    if (target === dock) {
      home();
      ringAt = t + 1.02;
    } else resume = t + 4;
    target = null;
    w.marker.visible = false;
  }
  travel += (Number(moving) - travel) * Math.min(1, dt * 12);
  if (!moving) facing = 0;
}
const palette = {
  "Cherry Red": "#d91e38",
  Strawberry: "#f49db5",
  Tangerine: "#f28c48",
  Buttercup: "#f5ce72",
  Mint: "#62d7b2",
  "Sky Blue": "#69b0ff",
  Lavender: "#ab8cee",
  "Oat Milk": "#e8d2ae",
};
const preview = closet($, palette, w, fx);
let fitting = false;
function showMenu(show) {
  if (show === fitting) return;
  if (show && !free()) return;
  fitting = show;
  keys.clear();
  document.body.classList.toggle("fitting", show);
  $("palette").hidden = !show;
  $("style").setAttribute("aria-expanded", show);
  if (show) $("close").focus({ preventScroll: true });
  else {
    sheep.rotation.y = facing;
    if (playing && ringAt === Infinity && !target) resume = t + 4;
    $("style").focus({ preventScroll: true });
  }
}
$("style").onclick = () => showMenu(true);
$("close").onclick = $("done").onclick = () => showMenu(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") showMenu(false);
});
function reset(run) {
  if (!run) home();
  playing = run;
  px = -1.79;
  pz = 0;
  resume = 1.34;
  ringAt = Infinity;
  target = null;
  foot = steps = travel = facing = stride = 0;
  keys.clear();
  sheep.rotation.y = 0;
  w.marker.visible = false;
  for (const print of w.prints) print.visible = false;
  t = 0;
  pet = -5;
  nextShow = 13;
  fx.clear();
  showMenu(false);
  document.body.className = run ? "play" : "";
  $("again").hidden = !run;
  $("wake").hidden = run;
  $("hint").hidden = false;
  $("hint").textContent =
    "WASD to walk   |   Drag to orbit   |   Scroll to zoom";
  if (run) fx.pop(240, 0.3, 920);
}
reset(false);
$("wake").disabled = false;
$("wake").querySelector("span").textContent = "Click to wake up";
$("wake").onclick = () => reset(true);
$("again").onclick = () => reset(false);
$("mute").onclick = () => $("mute").setAttribute("aria-pressed", fx.toggle());
stage.onpointermove = (e) => {
  const x = e.clientX / innerWidth,
    y = e.clientY / innerHeight;
  if (drag && free()) {
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (suppress || Math.hypot(dx, dy) > 5) {
      suppress = true;
      orbit();
      goal.yaw = drag.yaw - (dx * 2 * Math.PI) / innerWidth;
      goal.pitch = Math.min(
        0.7,
        Math.max(0, drag.pitch + (dy * 2) / innerHeight),
      );
      stage.style.cursor = "grabbing";
    }
    return;
  }
  mouse = x - 0.5;
  stage.style.cursor =
    free() && (w.hit(x, y) || w.groundAt(x, y))
      ? "pointer"
      : t > ringAt
        ? "crosshair"
        : "grab";
  if (playing && t > ringAt && y < 0.68) fx.trail(x, y);
};
stage.onclick = (e) => {
  if (fitting) return;
  if (suppress) {
    suppress = false;
    return;
  }
  const x = e.clientX / innerWidth,
    y = e.clientY / innerHeight;
  const point = w.groundAt(x, y);
  if (!free()) {
    if (t > ringAt) fx.launch(x, y);
    return;
  }
  if (point === "bell") {
    steer();
    target = dock;
    ringAt = Infinity;
    nextShow = 13;
    document.body.className = "play";
    $("hint").hidden = true;
    return;
  }
  if (w.hit(x, y) && (!playing || y < 0.7)) {
    if (!playing) reset(true);
    else {
      pet = t;
      fx.pop();
    }
  } else if (
    point &&
    (y > 0.66 || (point.z >= -3 && point.z < 4.6 && Math.abs(point.x) < 7))
  ) {
    steer();
    target = limit(point.x, point.z);
    w.marker.position.set(target.x, 0.05, target.z);
    w.marker.visible = true;
  } else if (t > ringAt) fx.launch(x, y);
};
const fireworks = [
  [0.08, 0.71, 0.32],
  [0.63, 0.23, 0.29],
  [1.04, 0.81, 0.19],
  [1.5, 0.5, 0.35],
  [2.12, 0.15, 0.4],
  [2.75, 0.75, 0.49],
  [3.4, 0.2, 0.21],
  [4.1, 0.87, 0.36],
  [4.55, 0.68, 0.19],
  [5.3, 0.31, 0.49],
  [6.05, 0.15, 0.22],
  [6.7, 0.8, 0.36],
  [7.4, 0.23, 0.27],
];
function frame(now) {
  const dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  if (document.hidden) {
    requestAnimationFrame(frame);
    return;
  }
  if (fitting) {
    preview(sheep, head, contact, now * 0.001);
    fx.draw(now * 0.001, dt);
    w.draw(view, 0, 0, true);
    requestAnimationFrame(frame);
    return;
  }
  const prev = t;
  t += dt;
  const tick = now / 1000;
  const time = playing ? t : -1;
  navigate(dt);
  const since = time - ringAt;
  if (Number.isFinite(ringAt) && since <= 9.9) {
    travel *= Math.exp(-dt * 12);
    if (since <= 9.9) facing = 0;
  }
  if (since > 3 && since < 7) {
    px = pz = 0;
    stride = 0;
  }
  if (since > -0.95 && since < 9.8) $("hint").hidden = true;
  const pass = (a) => playing && prev < ringAt + a && t >= ringAt + a;
  if (pass(9.8))
    $("hint").textContent =
      "Click the snow to walk  |  Click the sky for fireworks";

  if (pass(0)) fx.ring();
  for (const [a, x, y] of fireworks) if (pass(a)) fx.launch(x, y, 1.1);
  if (pass(3.25)) document.body.classList.add("final");
  if (pass(7.6)) document.body.classList.add("return");
  if (since > 9.8) $("hint").hidden = false;
  if (since > nextShow) {
    nextShow += 3.4;
    fx.launch(Math.random() < 0.5 ? 0.18 : 0.8, 0.16 + Math.random() * 0.26);
  }
  const returning = smooth((since - 7.6) / 2.4);
  const pan = smooth((since - 0.1) / 2.1) - returning;
  document.body.style.setProperty("--lift", pan * 35 + "vh");
  const reach = smooth((since + 0.78) / 0.49) - smooth((since - 0.06) / 0.44);
  const hop = hill((since + 0.67) / 0.76);
  const shake = since > 0 ? sin(since * 9) * Math.exp(-since * 1.68) : 0;
  const awake = smooth(time / 0.42),
    happy = hill((t - pet) / 0.66);
  const jump =
    0.23 * hill(time / 0.48) +
    0.11 * travel * Math.abs(sin(stride)) +
    0.28 * hop +
    0.23 * happy;
  const scale =
    1.13 - 0.18 * smooth(time / 1.48) - 0.17 * returning + 0.009 * pz;
  base.position.y = -2.73;
  sheep.position.set(px, jump + 0.045, pz);
  sheep.scale.set(
    scale,
    scale * (0.89 + 0.11 * awake + 0.016 * sin(tick * 2.9)),
    scale,
  );
  const turn = facing + 0.12 * reach - sheep.rotation.y;
  sheep.rotation.y +=
    Math.atan2(sin(turn), Math.cos(turn)) * Math.min(1, dt * 11);
  sheep.rotation.z = 0.04 * sin(stride) * travel - 0.055 * reach + 0.09 * happy;
  head.rotation.set(
    -0.08 - 0.18 * awake - 0.27 * reach - 0.19 * hill(since / 1.65),
    0.22 * mouse * (1 - awake + returning) -
      0.64 * hill((time - 0.27) / 0.71) +
      0.65 * hill((time - 0.9) / 0.91) +
      0.51 * reach,
    -0.14 * (1 - awake) +
      0.045 * sin(tick * 2) +
      0.21 * happy +
      0.13 * hill((time - 0.88) / 0.6),
  );
  head.position.y = 1.82 + 0.2 * awake + 0.033 * sin(tick * 2.9);
  tail.rotation.z =
    -0.71 + 0.14 * sin(tick * 3) + travel * (0.55 + 0.2 * sin(stride));
  for (let i = 0; i < 2; i++) {
    ears[i].rotation.z =
      (i * 2 - 1) *
      (-0.34 +
        0.065 * sin(tick * 3) +
        0.25 * jump +
        0.13 * travel * sin(stride * 2));
    legs[i].rotation.x =
      0.16 + 0.85 * (1 - awake) + 0.81 * travel * sin(stride + i * Math.PI);
    const closed = time < 0.11 || tick % 3.7 < 0.1 || happy > 0.7;
    eyes[i].lid.visible = closed;
    eyes[i].open.visible = !closed;
  }
  arm.rotation.z =
    -1.34 +
    0.22 * travel * sin(stride) +
    reach * (2.21 - 0.71 * smooth((since + 0.29) / 0.31));
  bell.rotation.z = 0.016 * sin(tick * 2) + 0.52 * shake;
  clapper.rotation.z = -0.71 * shake;
  cord.rotation.z = 0.08 * shake;
  cord.position.x = 4.17 + 1.12 * sin(bell.rotation.z);
  cord.scale.y = 1 + 0.31 * hill((since + 0.29) / 0.57) - 0.26 * reach;
  contact.position.set(px, 0.04, pz);
  contact.scale.setScalar(scale);
  contact.material.opacity = 0.78 / (1 + jump);
  for (const stamp of w.prints)
    if (stamp.visible) {
      stamp.material.opacity = 0.36 * clamp((stamp.userData.time + 4 - t) / 2);
      stamp.visible = stamp.material.opacity > 0;
    }
  flash.intensity = fx.draw(tick, dt) * 10 + 2 * hill((time - 0.91) / 0.9);
  if (since > 1.83 && since < 4.21) {
    const label = $("ending").querySelector("h1");
    fx.gather(
      (since - 1.83) / 1.66,
      label.getBoundingClientRect(),
      getComputedStyle(label).fontSize,
    );
  }
  const damping = 1 - Math.exp(-dt * 11);
  for (const key of Object.keys(view))
    view[key] += (goal[key] - view[key]) * damping;
  w.draw(view, (px + 1.79) * awake * (1 - pan), pan * 7.35);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
