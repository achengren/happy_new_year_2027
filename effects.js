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
  let ac,
    on = true;
  function pop(freq = 600, len = 0.15, end = 180) {
    if (!on || !window.AudioContext) return;
    ac ??= new AudioContext();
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
  function burst(x, y, r = 1) {
    lights.push({ x, y, age: 0, r });
    const hue = [36, 325, 207, 165, 267, 10][Math.floor(random() * 6)];
    for (let i = 0; i < 140 * r; i++) {
      const angle = i * 2.39996,
        v = H * r * (i % 5 === 0 ? 0.37 : 0.32 * Math.sqrt(random()));
      dust.push({
        x,
        y,
        vx: v * Math.cos(angle),
        vy: v * Math.sin(angle),
        age: 0,
        life: 1 + random() * 1.7,
        c:
          "hsl(" +
          (i % 6 ? hue + random() * 22 : 45) +
          " 100% " +
          (67 + random() * 30) +
          "%)",
      });
    }
    flash = 1;
    pop(132, 0.64, 25);
  }
  function launch(x, y, r = 1) {
    rockets.push({ x: x * W, y: y * H, age: 0, r });
    pop(330, 0.36, 1000);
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
      s.globalAlpha = 0.24 + 0.14 * a[2];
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
      if (p.age >= 1) burst(p.x, p.y, p.r);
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
        H * 0.32 * p.r,
      );
      grad.addColorStop(0, "#ffd4a4");
      grad.addColorStop(1, "#ff8a8900");
      g.fillStyle = grad;
      g.globalAlpha = 0.64 * Math.exp(-p.age * 5);
      g.fillRect(0, 0, W, H);
      return p.age < 1;
    });
    g.lineWidth = 1.6;
    dust = dust.filter((p) => {
      p.age += dt;
      const f = Math.exp(-dt * 1.95);
      g.globalAlpha =
        Math.max(0, 1 - p.age / p.life) * (0.65 + 0.35 * random());
      g.strokeStyle = g.fillStyle = p.c;
      g.beginPath();
      g.moveTo(p.x - p.vx * 0.053, p.y - p.vy * 0.053);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= f;
      p.vy = p.vy * f + dt * H * 0.12;
      g.lineTo(p.x, p.y);
      g.stroke();
      g.fillRect(p.x, p.y, 2.3, 2.3);
      g.globalAlpha *= 0.18;
      g.fillRect(p.x - 2, p.y - 2, 6, 6);
      return p.age < p.life;
    });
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
    ring() {
      if (on && window.AudioContext) ac ??= new AudioContext();
      flash = 1;
      for (let i = 0; i < 70; i++)
        dust.push({
          x: W / 2 + 0.339 * H,
          y: H * 0.51,
          vx: random() * 400 - 200,
          vy: -random() * 400,
          age: 0,
          life: 0.45 + random(),
          c: "#ffe69e",
        });
      if (!on || !ac) return;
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
      return on;
    },
    clear() {
      rockets = [];
      dust = [];
      lights = [];
      glyph = [];
    },
  };
}
