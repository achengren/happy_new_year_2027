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
  hammer,bell,tower,clapper,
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
  queued=0, strikes=0, swing=-10, impact=-10, finish=Infinity,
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
  swing=impact=reaction=-10;finish=Infinity;queued=strikes=0;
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
    if(strikes+queued<3)queued++
    else if(t>finish+.65)fx.launch(x,y,.8)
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
  const bounce=(age,len)=>sin(pi*clamp(age/len))
  if(story&&queued>0&&t-swing>.9&&t>.32){queued--;strikes++;swing=t}
  if(story&&prev<swing+.32&&t>=swing+.32){
    impact=t
    fx.ring()
    if(strikes===3)finish=t
  }
  const elapsed=t-finish
  const rise=smooth((elapsed-.6)/1.35)
  const startle=story?bounce(t,.6):0
  const age=t-swing
  const strike=smooth((age-.12)/.2)-smooth((age-.32)/.35)
  const recoil=t-impact
  const wave=sin(10*recoil)*Math.exp(-2.45*recoil)
  let jump=.23*startle+.46*bounce(elapsed-.83,.97)
  let msg=""
  if(story){
    if(strikes===0)msg="Click to ring the bell!"
    else if(strikes<3&&age>1.45)msg=strikes===1?"Two more!":"One more!"
    else if(elapsed>4&&elapsed<5.3)msg="Ta-da!"
    for(const [a,x,y] of [[.52,.2,.28],[.93,.82,.25],[1.26,.5,.25],[2.45,.13,.36],[2.91,.78,.4],[3.56,.87,.18],[4.26,.25,.25],[5,.69,.22]]){
      if(prev<finish+a&&t>=finish+a)fx.launch(x,y)
    }
    if(elapsed>3.28)document.body.classList.add("final")
    if(elapsed>5.45){
      mode="final"
      $("lucky").hidden=$("hint").hidden=false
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
  const digit=story&&recoil<1.22&&impact>=0?String(4-strikes+(age<.32?1:0)):""
  if ($("numbers").textContent !== digit) $("numbers").textContent = digit;
  const breathe = sin(now * 0.0026),
    doze = sleep ? 1 : story ? 1 - smooth(t / 0.26) : 0;
  const bob = final ? bounce(t - reaction, 1) : 0;
  const squash=.09*bounce(age,.29)
  const scale=1-.35*rise
  base.position.y=-2.5-.13*rise
  sheep.position.set(offset+(-1.95+.21*strike)*(1-rise),.04+jump,0)
  sheep.scale.set(
    scale * (1 + squash * 0.66),
    scale * (1 - 0.12 * doze + 0.018 * breathe - squash),
    scale,
  );
  sheep.rotation.z=story?-.105*strike+.05*wave:.14*bob*sin(t*13)
  head.position.y = 2.02 - 0.24 * doze + 0.047 * breathe;
  head.rotation.set(
    -0.21 + 0.08 * doze + 0.16 * my,
    0.35*mx+.44*(1-doze)*(1-rise),
    -0.16 * doze + 0.045 * sin(t * 2) + bob * 0.26,
  );
  tail.rotation.z = -.83+.17*sin(t*4)+.5*rise;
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
  tower.scale.setScalar(Math.max(.001,1-rise))
  tower.visible=rise<1
  bell.rotation.z=.32*wave+.012*sin(t*1.7)
  clapper.rotation.z=-.7*wave
  hammer.visible=story&&elapsed<1.4
  hammer.scale.setScalar((.1+.9*smooth(t/.22))*(1-smooth((elapsed-.53)/.75)))
  hammer.position.z=1-.43*strike
  hammer.rotation.z=.97+.21*bounce(age,.16)-.408*strike+.034*sin(t*4)
  contact.position.x=sheep.position.x
  contact.scale.setScalar(scale);
  contact.material.opacity = 0.84 / (1 + jump);

  buddy.scale.setScalar(final ? smooth((elapsed-16)/4) : 0);
  flash.intensity = fx.draw(now / 1000, dt) * 12;
  if (story&&elapsed>1.78&&elapsed<4.2) {
    const label = $("ending").querySelector("h1");
    fx.gather(
      (elapsed-1.78)/1.8,
      label.getBoundingClientRect(),
      getComputedStyle(label).fontSize,
    );
  }
  w.draw(.16+.03*rise,.5*mx)
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
