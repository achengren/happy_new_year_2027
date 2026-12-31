import { fireworkAudio } from "./firework-audio.js";
const random = Math.random,
  tau = Math.PI * 2;
export function effects(sky, snow) {
  const g = sky.getContext("2d"),
    s = snow.getContext("2d");
  let W,
    H,
    stars = [],
    flakes = [],
    dust = [],
    rockets = [],
    lights = [],
    glyph = [],
    flash = 0;
  function resize() {
    W = sky.width = snow.width = innerWidth;
    H = sky.height = snow.height = innerHeight;
    flakes = Array.from({ length: 170 }, () => [
      random() * W,
      random() * H,
      0.4 + random() ** 3 * 2.3,
    ]);
    stars = Array.from({ length: 50 }, () => [
      random() * W,
      random() * H * 0.58,
      random() * 5 + 1,
    ]);
  }
  resize();
  addEventListener("resize", resize);
  const sounds = fireworkAudio();
  let tint = "#ffcc88";
  let ac,
    on = true;
  function pop(freq = 600, len = 0.15, end = 180) {
    if (!on || !window.AudioContext) return;
    ac ??= new AudioContext();
    sounds.init(ac);
    if (ac.state === "suspended") ac.resume();
    const osc = ac.createOscillator(),
      gain = ac.createGain(),
      t = ac.currentTime;
    osc.connect(gain).connect(ac.destination);
    osc.frequency.value = freq;
    osc.frequency.exponentialRampToValueAtTime(end, t + len);
    gain.gain.setValueAtTime(0.065, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.start();
    osc.stop(t + len);
  }
  function burst({ x, y, r, hue, type }) {
    tint = 'hsl(' + hue + ',100%,78%)';
    lights.push({ x, y, age: 0, r, tint });
    const willow = type === "willow";
    const count = Math.round((willow ? 126 : 154) * r);
    const colors = [tint, 'hsl(' + hue + ',100%,55%)', '#fff5ce'];
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996 + random() * .025;
      const radius = i % 4 ? .87 + .13 * random() : .22 + .57 * random();
      const speed = H * r * (willow ? .29 : .46) * radius;
      dust.push({
        x, y, vx: speed * Math.cos(angle), vy: speed * Math.sin(angle),
        age: 0, life: willow ? 2.8 + random() * 1.9 : 1.25 + random() * 1.15,
        c: colors[i % 7 === 0 ? 2 : i % 2], type, phase: random() * tau,
        split: type === "split" && i % 15 === 1 ? .48 + random() * .25 : 0,
      });
    }
    flash = 1;
    if (on) sounds.burst(x / W, r, type);
  }
  function launch(x, y, r = 1, hue = [38, 330, 199, 274][Math.floor(random()*4)], type = "glitter") {
    if (rockets.length >= 8 || dust.length > 3200) return;
    rockets.push({ x: x * W, y: y * H, age: 0, r, hue, type });
    if (on && ac) sounds.lift(x);
  }
  function trail(x, y) {
    if (dust.length < 2000)
      dust.push({
        x: x * W,
        y: y * H,
        vx: 40 * (random() - 0.5),
        vy: 30 * random(),
        age: 0,
        life: 0.55,
        c: "#ffe095",
      });
  }
  function draw(t, dt) {
    g.clearRect(0, 0, W, H);
    s.clearRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    g.fillStyle = "#ffe396";
    for (const [x, y, r] of stars) {
      g.globalAlpha = 0.5 + 0.48 * Math.sin(t * 2 + x);
      g.beginPath();
      for (let j = 0; j < 8; j++) {
        const size = j % 2 ? r * 0.23 : r;
        g.lineTo(
          x + Math.cos((j * tau) / 8) * size,
          y + Math.sin((j * tau) / 8) * size * 1.38,
        );
      }
      g.fill();
    }
    g.globalAlpha = 1;
    s.fillStyle = "#fff";
    for (const a of flakes) {
      a[1] = (a[1] + dt * (10 + 15 * a[2])) % H;
      s.globalAlpha = (0.24 + 0.14 * a[2]) * (1 - Math.min(.75, dust.length / 450));
      s.beginPath();
      s.arc(a[0] + 18 * Math.sin(t * 0.6 + a[1] * 0.005), a[1], a[2], 0, tau);
      s.fill();
    }
    rockets = rockets.filter((p) => {
      p.age += dt * 1.62;
      const y = p.y + (H * 0.78 - p.y) * (1 - p.age) ** 2;
      const grad = g.createLinearGradient(0, y, 0, y + 100);
      grad.addColorStop(0, "#fff6ac");
      grad.addColorStop(1, "#ffc55900");
      g.fillStyle = grad;
      g.fillRect(p.x, y, 2, 100);
      g.beginPath();
      g.arc(p.x + 1, y, 3, 0, tau);
      g.fill();
      if (p.age >= 1) burst(p);
      return p.age < 1;
    });
    lights = lights.filter((p) => {
      p.age += dt;
      const grad = g.createRadialGradient(
        p.x,
        p.y,
        0,
        p.x,
        p.y,
        H * 0.52 * p.r,
      );
      grad.addColorStop(0, "#fffbea");
      grad.addColorStop(.22, p.tint);
      grad.addColorStop(1, "#ff8a8900");
      g.fillStyle = grad;
      g.globalAlpha = 0.62 * Math.exp(-p.age * 4.3);
      g.fillRect(0, 0, W, H);
      return p.age < 1;
    });
    const children = [];
    g.lineCap = "round";
    for (const p of dust) {
      p.age += dt;
      if (p.age >= p.life) continue;
      const willow = p.type === "willow";
      const drag = willow ? 1.08 : 1.85;
      const f = Math.exp(-dt * drag);
      const gravity = H * (willow ? .115 : .14);
      p.x += p.vx * (1 - f) / drag;
      p.y += p.vy * (1 - f) / drag;
      p.vx *= f;
      p.vy = p.vy * f + dt * gravity;
      if (p.split && p.age >= p.split) {
        p.split = 0;
        for (let i = 0; i < 14; i++) {
          const a = i * tau / 14 + p.phase, v = H * (.08 + random() * .1);
          children.push({ x:p.x, y:p.y, age:0, life:.45 + random() * .55,
            vx:p.vx * .35 + v * Math.cos(a), vy:p.vy * .35 + v * Math.sin(a),
            c:i % 2 ? p.c : "#fff6c9", type:"spark", phase:a });
        }
      }
      const fade = Math.min(1, (1 - p.age / p.life) * 1.65);
      const twinkle = p.type === "glitter" || willow || p.type === "spark";
      const alpha = fade * (twinkle ? .62 + .38 * Math.sin(p.age * 23 + p.phase) : .9);
      g.strokeStyle = g.fillStyle = p.c;
      const tail = Math.min(p.age, willow ? .72 : p.type ? .24 : .055);
      const steps = willow ? 5 : 2;
      let x = p.x, y = p.y;
      // Reconstruct the curved trail backwards from velocity and drag.
      for (let j = 1; j <= steps; j++) {
        const back = j * tail / steps, d = Math.expm1(drag * back) / drag;
        g.globalAlpha = alpha * (1 - (j - .5) / steps);
        g.lineWidth = willow ? 1.65 : 1.35;
        g.beginPath();
        g.moveTo(x, y);
        x = p.x - p.vx * d;
        y = p.y - p.vy * d + gravity * (d - back) / drag;
        g.lineTo(x, y);
        g.stroke();
        if (willow && random() < .6) g.fillRect(x + random()*3, y, 2, 2);
      }
      g.globalAlpha = alpha * .21;
      g.fillRect(p.x - 3, p.y - 3, 7, 7);
      g.globalAlpha = alpha;
      g.fillStyle = twinkle && alpha < .8 ? p.c : "#fff9e4";
      g.fillRect(p.x - 1, p.y - 1, 2.4, 2.4);
      if (twinkle && alpha > .97) {
        g.fillRect(p.x - 4, p.y, 9, 1);
        g.fillRect(p.x, p.y - 5, 1, 11);
      }
    }
    dust = dust.filter(p => p.age < p.life).concat(children);
    g.globalAlpha = 1;
    flash *= Math.exp(-dt * 6);
    return flash;
  }
  function gather(progress, box, font) {
    if (progress <= 0 || progress >= 1.25) {
      glyph = [];
      return;
    }
    if (!glyph.length) {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const a = c.getContext("2d");
      a.font = font + " Story";
      a.fillStyle = "white";
      a.textAlign = "center";
      a.textBaseline = "middle";
      a.fillText("2027", W / 2, box.y + box.height * 0.48);
      const data = a.getImageData(0, 0, W, H).data;
      for (let y = 0; y < H; y += 3)
        for (let x = 0; x < W; x += 3)
          if (data[(y * W + x) * 4 + 3])
            glyph.push([x, y, random() - 0.5, random() - 0.5]);
    }
    const k = Math.max(0, 1 - progress) ** 2;
    g.globalAlpha = Math.min(1, (1.25 - progress) * 4);
    g.fillStyle = "#ffd27c";
    for (const [x, y, u, v] of glyph)
      g.fillRect(x + W * u * k, y + H * v * k, 2, 2);
    g.globalAlpha = 1;
  }
  return {
    tint: () => tint,
    ring(x, y) {
      tint = "#ffcc88";
      if (on && window.AudioContext) ac ??= new AudioContext();
      flash = 1;
      for (let i = 0; i < 70; i++)
        dust.push({
          x: W * x,
          y: H * y,
          vx: random() * 400 - 200,
          vy: -random() * 400,
          age: 0,
          life: 0.45 + random(),
          c: "#ffe69e",
        });
      if (!on || !ac) return;
      sounds.init(ac);
      const t = ac.currentTime;
      for (const [hz, level, life] of [
        [320, 0.11, 3],
        [640, 0.065, 2.8],
        [763, 0.044, 1.9],
        [1283, 0.026, 1.5],
        [1758, 0.017, 0.86],
        [2410, 0.01, 0.4],
      ]) {
        const osc = ac.createOscillator(),
          gain = ac.createGain();
        osc.frequency.value = hz * 2.5;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(level * 0.5, t + 0.009);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + life * 0.62);
        osc.connect(gain).connect(ac.destination);
        osc.start(t);
        osc.stop(t + life * 0.62);
        const echo = ac.createOscillator(),
          fade = ac.createGain();
        echo.frequency.value = hz * 2.51;
        fade.gain.setValueAtTime(level * 0.21, t + 0.16);
        fade.gain.exponentialRampToValueAtTime(0.0001, t + 0.16 + life * 0.42);
        echo.connect(fade).connect(ac.destination);
        echo.start(t + 0.16);
        echo.stop(t + 0.16 + life * 0.42);
      }
    },
    draw,
    pop,
    launch,
    gather,
    trail,
    toggle() {
      on = !on;
      if (on) pop();
      else sounds.clear();
      return on;
    },
    clear() {
      sounds.clear();
      flash = 0;
      rockets = [];
      dust = [];
      lights = [];
      glyph = [];
    },
  };
}
