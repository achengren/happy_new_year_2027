import { dock, fireworks, greeting, show } from "../stories/winter.js";
import { paths } from "./paths.js";
import { controls } from "./explore.js";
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
  cloth,
  eyes,
  ears,
  legs,
  base,
  arm,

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
  reaction = -1,
  queuedPet = false,
  mouse = 0,
  nextShow = show.end + 4;
// Automatic walking and manual controls share one position and gait.
const keys = new Set();
const view = { yaw: 0, pitch: 0, zoom: 1 };
const goal = { ...view };
let followBlend = 0;
let drag = null,
  suppress = false;
function home() {
  orbiting = false;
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
  orbiting = true;
  $("home").hidden = false;
  document.body.classList.add("orbit");
  if (playing && ringAt === Infinity && target !== dock) resume = t + 4;
}
stage.onpointerdown = (e) => {
  if (input.locked() || e.button !== 0 || !free()) return;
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
$("ending").querySelector("p").textContent = greeting;
const routes = paths(w.blocks);
let ringAt, px, pz, target, resume, stride, travel, facing, foot, steps;
let waypoints = [],
  going = false,
  air = 0,
  velocity = 0,
  landing = -2,
  manual = false,
  orbiting = false;
const input = controls({
  $,
  stage,
  w,
  view,
  goal,
  free,
  home,
  openCloset: () => showMenu(true),
  goBell,
  position: () => ({ x: px, z: pz, playing }),
});
function free() {
  return (
    !fitting &&
    !$("map").open &&
    (!playing || ringAt === Infinity || t - ringAt > show.end)
  );
}
function stop() {
  target = null;
  waypoints = [];
  going = false;
  w.marker.visible = false;
}
function steer() {
  queuedPet = false;
  if (!playing) reset(true);
  document.body.classList.remove("final");
  stop();
  manual = true;
  resume = t + 4;
}
function walkTo(p) {
  waypoints = routes.plan({ x: px, z: pz }, p);
  target = waypoints.shift();
  const end = waypoints.at(-1) || target;
  going = p === dock && end === dock;
  if (end && !going) {
    w.align(w.marker, end.x, end.z);
    w.marker.visible = true;
  }
}
function goBell() {
  if (!free()) return;
  queuedPet = false;
  if (!playing) reset(true);
  stop();
  manual = false;
  keys.clear();
  ringAt = Infinity;
  nextShow = show.end + 4;
  document.body.classList.remove("final", "return");
  walkTo(dock);
}
window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || !free()) return;
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat && air === 0) {
      steer();
      velocity = 6.85;
      fx.pop(265, 0.21, 740);
    }
  } else if (directions[e.code]) {
    e.preventDefault();
    steer();
    keys.add(e.code);
  } else if (e.key === "Shift") keys.add(e.code);
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => keys.clear());
function navigate(dt) {
  if (!playing || !free()) return;
  if (air > 0 || velocity > 0) {
    air += velocity * dt - 8 * dt * dt;
    velocity -= 16 * dt;
    if (air <= 0) {
      air = velocity = 0;
      landing = t;
      fx.pop(155, 0.16, 75);
    }
  }
  let dx = 0,
    dz = 0;
  for (const code of keys)
    if (directions[code]) {
      dx += directions[code][0];
      dz += directions[code][1];
    }
  const controlled = dx !== 0 || dz !== 0;
  if (controlled) {
    resume = t + 4;
    const c = Math.cos(view.yaw),
      s = sin(view.yaw);
    [dx, dz] = [dx * c + dz * s, dz * c - dx * s];
  } else {
    if (!target && t >= resume && ringAt === Infinity && air === 0)
      walkTo(dock);
    if (target) {
      dx = target.x - px;
      dz = target.z - pz;
    }
  }
  const distance = Math.hypot(dx, dz);
  let moved = 0;
  if (distance > 0.025) {
    const run = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const speed = run ? 7.5 : going ? 3.1 : 4.2;
    const step = Math.min(distance, dt * speed);
    const dest = routes.move(
      px,
      pz,
      (dx * step) / distance,
      (dz * step) / distance,
    );
    moved = Math.hypot(dest.x - px, dest.z - pz);
    if (moved > 0.0001) facing = Math.atan2(dest.x - px, dest.z - pz);
    px = dest.x;
    pz = dest.z;
    stride += moved * (run ? 4.3 : 5.7);
    foot += moved;
    if (foot > 0.5 && air === 0) {
      const stamp = w.prints[steps++ % w.prints.length],
        side = steps % 2 ? 0.22 : -0.22;
      const x = px + Math.cos(facing) * side,
        z = pz - sin(facing) * side;
      w.align(stamp, x, z);
      stamp.visible = true;
      stamp.userData.time = t;
      foot = 0;
    }
  } else if (target && air === 0) {
    target = waypoints.shift();
    if (!target) {
      if (going) {
        input.release();
        home();
        keys.clear();
        manual = false;
        orbiting = false;
        document.body.classList.add("cinema");
        ringAt = t + 1.48;
      } else resume = t + 4;
      stop();
    }
  }
  travel += (Number(moved > 0.0001) - travel) * Math.min(1, dt * 12);
  if (!controlled && !target && !manual) facing = 0;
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
  if (show) input.release();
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
  input.release();
  home();
  stop();
  followBlend = 0;
  manual = orbiting = false;
  air = velocity = 0;
  landing = -2;
  view.boom = 0;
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
  reaction = -1;
  queuedPet = false;
  nextShow = show.end + 4;
  fx.clear();
  showMenu(false);
  document.body.className = run ? "play" : "";
  $("again").hidden = !run;
  $("mode").hidden = $("atlas").hidden = $("keys").hidden = !run;
  $("mode").textContent = "Explore";
  $("wake").hidden = run;
  $("hint").hidden = false;
  $("hint").textContent =
    "WASD to walk   |   Drag to orbit   |   Scroll to zoom";
  if (run) fx.pop(240, 0.3, 920);
}
reset(false);
$("wake").disabled = false;
$("wake").querySelector("span").textContent = "Click to wake up";
function wake() {
  reset(true);
  input.lock();
}
$("wake").onclick = wake;
$("again").onclick = () => reset(false);
$("mute").onclick = () => $("mute").setAttribute("aria-pressed", fx.toggle());
stage.onpointermove = (e) => {
  if (input.locked()) return;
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
// Keep a single follow-up tap so fast clicks don't restart a pose mid-air.
const reactions = ["bounce", "ears", "wave", "nod", "skip"];
function petSheep() {
  if (t - pet < 1.05) {
    queuedPet = true;
    return;
  }
  queuedPet = false;
  reaction = (reaction + 1) % reactions.length;
  pet = t;
  stop();
  manual = true;
  facing = view.yaw;
  resume = t + 4;
  fx.pop([540, 810, 680, 440, 740][reaction], .14, 350);
}
stage.onclick = (e) => {
  if (fitting) return;
  if (input.locked()) {
    if (free() && playing) petSheep();
    else if (t > ringAt) fx.launch(0.5, 0.35);
    return;
  }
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
    goBell();
    return;
  }
  if (w.hit(x, y)) {
    if (!playing) wake();
    else petSheep();
  } else if (point && Math.hypot(point.x, point.z) < 21) {
    steer();
    walkTo(point);
  } else if (t > ringAt) fx.launch(x, y);
};
function frame(now) {
  const dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  if (document.hidden) {
    requestAnimationFrame(frame);
    return;
  }
  if ($("map").open) {
    keys.clear();
    requestAnimationFrame(frame);
    return;
  }
  if (fitting) {
    preview(sheep, head, contact, now * 0.001);
    fx.draw(now * 0.001, dt);
    w.align(contact, 0, 0);
    cloth(dt, 0, 0, 0, now * 0.001);
    w.draw(view, 0, 0, true);
    requestAnimationFrame(frame);
    return;
  }
  const prev = t;
  t += dt;
  const tick = now / 1000;
  const time = playing ? t : -1;
  if (queuedPet && free() && t - pet >= 1.05) petSheep();
  navigate(dt);
  const since = time - ringAt;
  if (Number.isFinite(ringAt) && since <= show.end) {
    travel *= Math.exp(-dt * 12);
    facing = 0;
  }
  if (since > 3 && since < 7) {
    px = pz = 0;
    stride = 0;
  }
  if (since > -0.95 && since < show.end) $("hint").hidden = true;
  const pass = (a) => playing && prev < ringAt + a && t >= ringAt + a;
  if (pass(show.end)) document.body.classList.remove("cinema");
  if (playing) {
    const near = Math.hypot(px - dock.x, pz - dock.z) < 3;
    const text = input.locked() ? "Tab / Esc   Free look" : "Tab   Explore";
    if ($("keys").textContent !== text) $("keys").textContent = text;
    const hint = going
      ? "Following the bell…"
      : near
        ? "E   Ring the bell"
        : "WASD  Walk    ·    Shift  Run    ·    Space  Jump    ·    C  Dress up    ·    M  Map";
    const label = hint + (input.locked() ? "    ·    Click to pet" : "    ·    Click the sheep");
    if ($("hint").textContent !== label) $("hint").textContent = label;
  }
  if (pass(0)) fx.ring(...w.ringPosition());
  for (const [a, ...shell] of fireworks) if (pass(a)) fx.launch(...shell);
  if (pass(show.reveal)) document.body.classList.add("final");
  if (pass(show.descend)) document.body.classList.add("return");
  if (since > show.end) $("hint").hidden = false;
  if (since > nextShow) {
    nextShow += 3.4;
    fx.launch(Math.random() < 0.5 ? 0.18 : 0.8, 0.16 + Math.random() * 0.26);
  }
  const returning = smooth((since - show.descend) / (show.end - show.descend));
  const pan = smooth((since - 0.1) / 2.1) - returning;
  document.body.style.setProperty("--lift", pan * 35 + "vh");
  // Back up, gather, make contact at the apex, land, then sit down.
  const reach = hill((since + 1.42) / 2.6);
  const retreat = smooth((since + 1.21) / 0.5) - smooth((since + 0.52) / 0.48);
  const lunge = smooth((since + 0.53) / 0.53) - smooth(since / 0.59);
  const hop = Math.max(0, 1 - (since / 0.405) ** 2);
  const sit = smooth((since - 0.39) / 0.23) - smooth((since - 1.11) / 0.42);
  const age = t - pet, action = reactions[reaction];
  const pose = hill(age / 1.05);
  const bounce = action === "bounce" ? hill((age - .12) / .55) : 0;
  const wiggle = action === "ears" ? pose * sin(age * 15) : 0;
  const wave = action === "wave" ? pose : 0;
  const nod = action === "nod" ? hill(age / .48) + .78 * hill((age - .5) / .52) : 0;
  const skip = action === "skip" ? hill(age / .43) + 1.35 * hill((age - .46) / .52) : 0;
  const squash =
    .09 * nod +
    0.14 * hill((since + 0.71) / 0.31) +
    0.16 * hill((since - 0.36) / 0.28) +
    0.12 * hill((t - landing) / 0.26) +
    0.17 * sit;
  w.powder(since);
  const shake = since > 0 ? sin(since * 9) * Math.exp(-since * 1.68) : 0;
  const awake = smooth(time / 0.42),
    happy = bounce + .55 * wave - .45 * skip;
  const jump =
    0.23 * hill(time / 0.48) +
    0.11 * travel * Math.abs(sin(stride)) +
    air +
    0.72 * hop +
    .46 * bounce + .34 * skip;
  const scale = 1.13 - 0.28 * smooth(time / 1.48);
  base.position.y = -2.73;
  const x = px - 0.44 * retreat + 0.81 * lunge - 0.18 * sit;
  const z = pz + 0.11 * retreat;
  const floor = w.height(x, z);
  sheep.position.set(x, floor + jump + 0.045, z);
  sheep.scale.set(
    scale,
    scale * (0.89 - squash + 0.11 * awake + 0.016 * sin(tick * 2.9)),
    scale,
  );
  const turn = facing + 1.04 * reach - sheep.rotation.y;
  sheep.rotation.y +=
    Math.atan2(sin(turn), Math.cos(turn)) * Math.min(1, dt * 11);
  sheep.rotation.z = 0.04 * sin(stride) * travel - 0.055 * reach + 0.09 * happy;
  head.scale.y = 1 - 0.13 * hill((since + 0.07) / 0.22);
  head.rotation.set(
    -0.08 -
      0.18 * awake -
      0.14 * reach +
      0.37 * lunge -
      0.19 * hill(since / 1.65) + .57 * nod,
    0.22 * mouse * (1 - awake + returning) -
      0.64 * hill((time - 0.27) / 0.71) +
      0.65 * hill((time - 0.9) / 0.91) +
      0.51 * reach + .42 * wiggle,
    -0.14 * (1 - awake) +
      0.045 * sin(tick * 2) +
      0.21 * happy + .16 * wiggle +
      0.13 * hill((time - 0.88) / 0.6),
  );
  head.position.y = 1.82 + 0.2 * awake + 0.033 * sin(tick * 2.9);
  cloth(
    dt,
    travel * (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 1.6 : 1),
    sin(turn) * 5,
    velocity - (hop ? 8 * since : 0),
    tick,
  );
  for (let i = 0; i < 2; i++) {
    ears[i].rotation.z =
      (i * 2 - 1) *
      (-0.34 +
        0.065 * sin(tick * 3) +
        0.25 * jump + .48 * wiggle + .17 * nod +
        0.13 * travel * sin(stride * 2));
    legs[i].rotation.x =
      0.16 +
      sit +
      0.85 * (1 - awake) +
      .42 * skip * (i * 2 - 1) +
      0.81 * travel * sin(stride + i * Math.PI);
    const closed = time < 0.11 || tick % 3.7 < 0.1 || bounce > .7 || nod > .65 || (i === 1 && wave > .73);
    eyes[i].lid.visible = closed;
    eyes[i].open.visible = !closed;
  }
  arm.rotation.z =
    wave * (1.68 + .39 * sin(age * 20)) - 1.34 + 0.26 * travel * sin(stride) + 0.45 * hop + 0.24 * sit;
  bell.rotation.z = 0.016 * sin(tick * 2) + 0.91 * shake;
  clapper.rotation.z = -0.78 * shake;
  contact.scale.setScalar(scale);
  w.align(contact, x, z);
  contact.material.opacity = 0.78 / (1 + jump);
  for (const stamp of w.prints)
    if (stamp.visible) {
      stamp.material.opacity = 0.36 * clamp((stamp.userData.time + 4 - t) / 2);
      stamp.visible = stamp.material.opacity > 0;
    }
  const brightness = fx.draw(tick, dt);
  w.skyLight.color.set(fx.tint());
  w.skyLight.intensity = brightness * 1.6;
  flash.intensity = brightness * 10 + 2 * hill((time - 0.91) / 0.9);
  if (since > show.gather && since < show.reveal + 1) {
    const label = $("ending").querySelector("h1");
    fx.gather(
      (since - show.gather) / 1.66,
      label.getBoundingClientRect(),
      getComputedStyle(label).fontSize,
    );
  }
  const damping = 1 - Math.exp(-dt * 11);
  for (const key of Object.keys(view))
    view[key] += (goal[key] - view[key]) * damping;
  const follow = playing
    ? (1 - smooth((since + 1.45) / 0.74)) * (manual ? 1 : awake)
    : Number(orbiting);
  followBlend +=
    (Math.max(
      follow,
      returning * Number(manual || orbiting || input.locked()),
    ) -
      followBlend) *
    damping;
  w.draw(view, followBlend, pan * 7.35);
  if (!window.villageReady) window.villageReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
