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
const ringAt = 4.1;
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
function color(name) {
  const shade = palette[name];
  w.fabric.color.set(shade);
  $("style").querySelector("span").style.background = shade;
  $("choice").textContent = name;
  for (const swatch of $("colors").children)
    swatch.setAttribute("aria-pressed", swatch.title === name);
}
for (const [name, shade] of Object.entries(palette)) {
  const swatch = document.createElement("button");
  swatch.style.background = shade;
  swatch.title = name;
  swatch.setAttribute("aria-label", name);
  swatch.onclick = () => {
    color(name);
    pet = t;
    fx.pop(700, 0.2, 960);
    try {
      localStorage.setItem("scarf", name);
    } catch {}
  };
  $("colors").append(swatch);
}
color("Cherry Red");
try {
  const saved = localStorage.getItem("scarf");
  if (Object.hasOwn(palette, saved)) color(saved);
} catch {}
function showMenu(show) {
  $("palette").hidden = !show;
  $("style").setAttribute("aria-expanded", show);
}
$("style").onclick = () => showMenu($("palette").hidden);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") showMenu(false);
});
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("aside")) showMenu(false);
});
function reset(run) {
  playing = run;
  t = 0;
  pet = -5;
  nextShow = 13;
  fx.clear();
  showMenu(false);
  document.body.className = run ? "play" : "";
  $("again").hidden = !run;
  $("wake").hidden = run;
  $("hint").hidden = true;
  if (run) fx.pop(240, 0.3, 920);
}
$("wake").disabled = false;
$("wake").querySelector("span").textContent = "Click to wake up";
$("wake").onclick = () => reset(true);
$("again").onclick = () => reset(false);
$("mute").onclick = () => $("mute").setAttribute("aria-pressed", fx.toggle());
stage.onpointermove = (e) => {
  const x = e.clientX / innerWidth,
    y = e.clientY / innerHeight;
  mouse = x - 0.5;
  stage.style.cursor = w.hit(x, y)
    ? "pointer"
    : playing && t > ringAt
      ? "crosshair"
      : "default";
  if (playing && t > ringAt) fx.trail(x, y);
};
stage.onclick = (e) => {
  const x = e.clientX / innerWidth,
    y = e.clientY / innerHeight;
  if (w.hit(x, y)) {
    if (!playing) reset(true);
    else if (t > 14) {
      pet = t;
      fx.pop();
    }
  } else if (playing && t > ringAt) fx.launch(x, y);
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
  const prev = t;
  t += dt;
  const tick = now / 1000;
  const time = playing ? t : -1;
  const since = time - ringAt;
  const pass = (a) => playing && prev < ringAt + a && t >= ringAt + a;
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
  const walk = smooth((time - 1.32) / 1.95),
    stride = walk * Math.PI * 10;
  const travel = hill(walk),
    reach = smooth((time - 3.32) / 0.49) - smooth((time - 4.16) / 0.44);
  const hop = hill((time - 3.43) / 0.76);
  const shake = since > 0 ? sin(since * 9) * Math.exp(-since * 1.68) : 0;
  const awake = smooth(time / 0.42),
    happy = hill((t - pet) / 0.66);
  const jump =
    0.23 * hill(time / 0.48) +
    0.108 * Math.abs(sin(stride)) +
    0.28 * hop +
    0.23 * happy;
  const scale = 1.13 - 0.16 * walk - 0.24 * returning;
  base.position.y = -2.73;
  sheep.position.set(-1.79 + 3.94 * walk - 2.15 * returning, jump + 0.045, 0);
  sheep.scale.set(
    scale,
    scale * (0.89 + 0.11 * awake + 0.016 * sin(tick * 2.9)),
    scale,
  );
  sheep.rotation.y = 1.09 * travel + 0.14 * reach;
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
    reach * (2.21 - 0.71 * smooth((time - 3.81) / 0.31));
  bell.rotation.z = 0.016 * sin(tick * 2) + 0.52 * shake;
  clapper.rotation.z = -0.71 * shake;
  cord.rotation.z = 0.08 * shake;
  cord.position.x = 3.39 + 1.38 * sin(bell.rotation.z);
  cord.scale.y = 1 + 0.22 * hill((time - 3.81) / 0.57) - 0.1 * reach;
  contact.position.x = sheep.position.x;
  contact.scale.setScalar(scale);
  contact.material.opacity = 0.78 / (1 + jump);
  w.prints.forEach(
    (p, i) => (p.visible = walk > (i + 0.6) / 10 && returning === 0),
  );
  flash.intensity = fx.draw(tick, dt) * 10 + 2 * hill((time - 0.91) / 0.9);
  if (since > 1.83 && since < 4.21) {
    const label = $("ending").querySelector("h1");
    fx.gather(
      (since - 1.83) / 1.66,
      label.getBoundingClientRect(),
      getComputedStyle(label).fontSize,
    );
  }
  w.draw(0.16, 0, pan * 7.35);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
