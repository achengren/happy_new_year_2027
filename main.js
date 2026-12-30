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
  ears,
  eyes,
  legs,
  base,
  rope,
  hand,
  clock,
  shade,
  contact,
  buddy,
  flash,
} = w;
const pi = Math.PI,
  sin = Math.sin,
  clamp = (x) => Math.min(1, Math.max(0, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
let mode = "sleep",
  t = 0,
  last = performance.now(),
  reaction = -10,
  boost = -9,
  action = 0,
  mx = 0,
  my = 0,
  drag = null,
  vy = 0,
  height = 0,
  offset = 0,
  luck = 0,
  until = 0,
  quiet = 0;
let count = 0;
const fortunes = [
  "Unexpected good things ahead.",
  "More snacks, less stress.",
  "Many excellent naps await.",
  "A little extra luck on Tuesdays.",
  "Good food. Good sleep. Good vibes.",
  "Your next big leap will land just right.",
  "I hope this made you smile.",
];
function say(text) {
  if ($("saying").textContent !== text) $("saying").textContent = text;
}
function start() {
  mode = "story";
  t = 0;
  document.body.className = "play";
  fx.clear();
  $("wake").hidden = true;
  $("again").hidden = false;
  $("lucky").hidden = $("hint").hidden = $("fortune").hidden = true;
  drag = null;
  offset = height = vy = 0;
  boost = reaction = -10;
  count = quiet = 0;
  say("");
  fx.pop(260, 0.32, 1050);
}
$("wake").disabled = false;
$("wake").querySelector("span").textContent = "Click to wake up";
$("wake").onclick = start;
$("again").onclick = () => {
  start();
  mode = "sleep";
  document.body.className = "";
  $("wake").hidden = false;
  $("again").hidden = true;
  $("numbers").textContent = "";
};
$("mute").onclick = () => $("mute").setAttribute("aria-pressed", fx.toggle());
$("lucky").onclick = () => {
  $("fortune").querySelector("p").textContent =
    fortunes[luck++ % fortunes.length];
  $("fortune").hidden = false;
  until = t + 3;
  fx.pop(1250, 0.42, 880);
};
const coords = (e) => [e.clientX / innerWidth, e.clientY / innerHeight];
stage.onpointermove = (e) => {
  const [x, y] = coords(e);
  mx = x - 0.5;
  my = y - 0.5;
  if (mode === "final") fx.trail(x, y);
  if (drag) {
    if (Math.hypot(x - drag.x, y - drag.y) > 0.012) drag.moved = true;
    if (drag.moved) {
      offset = Math.max(
        -wLimit(),
        Math.min(
          wLimit(),
          drag.ox + ((x - drag.x) * 10 * innerWidth) / innerHeight,
        ),
      );
      height = Math.max(0, Math.min(5, drag.oy + (drag.y - y) * 10));
      vy = 0;
    }
  }
  stage.style.cursor = drag
    ? "grabbing"
    : w.hit(x, y)
      ? "grab"
      : mode === "final"
        ? "crosshair"
        : "pointer";
};
function wLimit() {
  return (innerWidth / innerHeight) * 5 - 1.7;
}
stage.onpointerdown = (e) => {
  if (e.button !== 0) return;
  const [x, y] = coords(e);
  if (mode === "sleep") {
    start();
    return;
  }
  if (mode === "story") {
    boost = t;
    fx.pop(400, 0.2, 970);
    if (t > 11) fx.launch(x, y, 0.78);
    return;
  }
  $("fortune").hidden = true;
  stage.setPointerCapture(e.pointerId);
  drag = { x, y, ox: offset, oy: height, at: t, animal: w.hit(x, y) };
  if (!drag.animal) {
    drag = null;
    stage.dataset.at = t;
  }
};
stage.onpointerup = (e) => {
  if (mode !== "final") return;
  const [x, y] = coords(e);
  if (drag) {
    if (!drag.moved) {
      action = count++ % 5;
      reaction = t;
      vy = action === 2 ? 6 : 3;
      fx.pop(350 + action * 100, 0.25, 850);
    }
    drag = null;
  } else if (stage.dataset.at) {
    fx.launch(x, y, 0.88 + Math.min(1, t - Number(stage.dataset.at)));
    delete stage.dataset.at;
  }
};
stage.onpointercancel = () => {
  drag = null;
  delete stage.dataset.at;
};
function frame(now) {
  const dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  if (document.hidden) {
    requestAnimationFrame(frame);
    return;
  }
  const prev = t;
  t += dt;
  const sleep = mode === "sleep",
    story = mode === "story",
    final = mode === "final";
  const cross = (a) => story && prev < a && t >= a;
  const rise = story ? smooth((t - 9.95) / 1.1) : final ? 1 : 0;
  const far = story ? smooth((t - 10) / 1.3) - smooth((t - 14) / 2) : 0;
  const bounce = (age, len) => sin(pi * clamp(age / len));
  const leap = story
    ? bounce(t - 4.8, 1.03) * 1.22 +
      bounce(t - 6.9, 1.12) * 1.55 +
      9 * clamp((t - 9) / 1.54) ** 1.5
    : 0;
  const startle = story ? bounce(t, 0.81) : 0;
  const help = bounce(t - boost, 0.6);
  const drop = story ? 1 - smooth((t - 15.6) / 1.1) : 0;
  let jump = startle * 0.88 + leap + help * 0.65;
  if (story && t > 10.54) jump = drop * 9 + 0.54 * bounce(t - 16.7, 0.53);
  let msg = "";
  if (story) {
    if (t < 1.65) msg = "Oops.";
    else if (t < 3.3) msg = "Wait… already?!";
    else if (t < 4.6) msg = "Click to jump!";
    else if (t > 17.1 && t < 19.2) msg = "Ta-da!";
    for (const a of [4.8, 6.9, 9]) if (cross(a)) fx.pop(290, 0.42, 830);
    for (const [a, x, y] of [
      [10.6, 0.18, 0.33],
      [11.2, 0.81, 0.25],
      [11.84, 0.5, 0.28],
      [13.3, 0.22, 0.22],
      [14.2, 0.76, 0.42],
      [15, 0.87, 0.19],
      [16, 0.12, 0.4],
      [17.2, 0.69, 0.22],
      [18.1, 0.27, 0.33],
    ])
      if (cross(a)) fx.launch(x, y);
    if (cross(13.38)) document.body.classList.add("final");
    if (t >= 19.35) {
      mode = "final";
      $("lucky").hidden = $("hint").hidden = false;
    }
  }
  if (final) {
    if (!drag) {
      height += vy * dt - 8 * dt * dt;
      vy -= 16 * dt;
      if (height < 0) {
        height = 0;
        if (vy < -2.5) {
          fx.pop(195, 0.21, 75);
          vy *= -0.36;
        } else vy = 0;
      }
      offset *= Math.exp(-dt * 2.6);
    }
    jump = height;
    if (drag?.moved) msg = "Put me down!";
    else if (t - reaction < 1.25)
      msg = [
        "Baa!",
        "That tickles!",
        "Hey!",
        "Excuse me?!",
        "Okay, one more time.",
      ][action];
    if (t > until) $("fortune").hidden = true;
    if (t >= quiet) {
      quiet = t + 4.3;
      fx.launch(
        Math.random() > 0.5 ? 0.8 : 0.18,
        0.17 + Math.random() * 0.25,
        0.7,
      );
    }
  }
  say(msg);
  const digit =
    story && t >= 4.6 && t < 10.3 ? (t < 6.7 ? "3" : t < 8.8 ? "2" : "1") : "";
  if ($("numbers").textContent !== digit) $("numbers").textContent = digit;
  const breathe = sin(now * 0.0026),
    doze = sleep ? 1 : story ? 1 - smooth(t / 0.26) : 0;
  const bob = final ? bounce(t - reaction, 1) : 0;
  const squash = story
    ? 0.19 *
      (bounce(t - 4.47, 0.33) +
        bounce(t - 6.57, 0.33) +
        bounce(t - 8.42, 0.58) +
        bounce(t - 16.66, 0.23))
    : 0;
  const scale = 1 - 0.35 * rise;
  base.position.y = -2.22 - 0.41 * rise;
  sheep.position.set(
    offset + (story ? 0.65 * sin(t * 5) * bounce(t - 1.8, 2.4) : 0),
    0.08 + jump,
    0,
  );
  sheep.scale.set(
    scale * (1 + squash * 0.66),
    scale * (1 - 0.12 * doze + 0.018 * breathe - squash),
    scale,
  );
  sheep.rotation.z = story
    ? -0.18 * startle + pi * 2 * smooth((t - 15.65) / 1.02)
    : 0.14 * bob * sin(t * 13);
  head.position.y = 2.02 - 0.24 * doze + 0.047 * breathe;
  head.rotation.set(
    -0.21 + 0.08 * doze + 0.16 * my,
    0.55 * mx + 0.21 * sin(t * 6) * bounce(t - 1.7, 2) * Number(story),
    -0.16 * doze + 0.045 * sin(t * 2) + bob * 0.26,
  );
  tail.rotation.z = 0.26 * sin(t * 4) + 0.34 * jump - 0.55 * doze;
  for (let i = 0; i < 2; i++) {
    const side = i * 2 - 1;
    ears[i].rotation.z =
      side *
      (-0.32 + 0.12 * sin(t * 4) + 0.34 * startle + 0.38 * bob * sin(t * 24));
    legs[i].rotation.x =
      0.28 + doze + 0.46 * sin(t * 19 + i * pi) * Math.min(1, jump);
    const closed = sleep || t % 3.56 < 0.115 || bob > 0.52;
    eyes[i].lid.visible = closed;
    eyes[i].open.visible = !closed;
  }
  clock.scale.setScalar(Math.max(0.001, 1 - rise));
  clock.visible = rise < 1;
  hand.rotation.y = sleep ? t * 0.25 : t * 3;
  rope.visible = story && t > 4.15 && t < 10.1;
  hand.visible = !rope.visible;
  rope.rotation.x = ((t - 5.315) * pi * 2) / 2.1;
  contact.position.x = offset;
  contact.scale.setScalar(scale);
  contact.material.opacity = 0.84 / (1 + jump);
  shade.material.opacity = 0.89 * (1 - rise);
  buddy.scale.setScalar(final ? smooth((t - 32) / 4) : 0);
  flash.intensity = fx.draw(now / 1000, dt) * 12;
  if (story && t > 12 && t < 14.6) {
    const label = $("ending").querySelector("h1");
    fx.gather(
      (t - 12) / 1.8,
      label.getBoundingClientRect(),
      getComputedStyle(label).fontSize,
    );
  }
  w.draw(
    0.33 + 0.12 * bounce(t - 2, 6) * Number(story) - 0.14 * rise,
    0.5 * mx + 2.9 * sin(t * 0.65) * Number(story) * (1 - rise),
  );
  stage.style.transform = "translateY(" + far * 10 + "%)";
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
