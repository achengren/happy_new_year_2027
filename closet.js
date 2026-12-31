export function closet($, palette, w, fx) {
  const defaults = { name: "Cherry Red", hat: 0, glasses: 0, pattern: 0 };
  let outfit = { ...defaults };
  const titles = {
    hat: ["None", "Pom-pom", "Beret", "Antlers"],
    glasses: ["None", "Gold", "Ink"],
    pattern: ["Solid", "Stripes", "Dots"],
  };
  const blank = '<circle cx="20" cy="15" r="10"/><path d="M13 22l14-14"/>';
  const icon = (shape) =>
    '<svg viewBox="0 0 40 30" aria-hidden="true">' + shape + "</svg>";
  const icons = {
    hat: [
      blank,
      '<path fill="var(--wool)" d="M7 23Q8 6 20 6T33 23Z"/><rect fill="#fff9e7" x="5" y="20" width="30" height="6" rx="3"/><circle fill="#fff9e7" cx="20" cy="5" r="4"/>',
      '<path d="M20 10V5"/><ellipse fill="var(--wool)" cx="20" cy="16" rx="16" ry="9" transform="rotate(12 20 16)"/><circle cx="13" cy="16" r="4" fill="#fff6cf"/>',
      '<path stroke-width="3" stroke="#9d512f" d="M15 24L8 9V4M4 10l6 3m3 5 2-8M25 24l7-15V4m4 6-6 3m-3 5-2-8"/><circle cx="14" cy="23" r="4" fill="#d42a45"/><circle cx="26" cy="23" r="4" fill="#d42a45"/>',
    ],
  };
  function paint() {
    w.dress(outfit, palette[outfit.name]);
    document
      .querySelector("aside")
      .style.setProperty("--wool", palette[outfit.name]);
    $("choice").textContent = outfit.name;
    $("hatName").textContent = titles.hat[outfit.hat];
    for (const b of $("palette").querySelectorAll("[data-key]"))
      b.setAttribute(
        "aria-pressed",
        String(outfit[b.dataset.key]) === b.dataset.value,
      );
    try {
      localStorage.setItem("winterLook", JSON.stringify(outfit));
    } catch {}
  }
  let spinStart = -10,
    bobStart = -10;
  const now = () => performance.now() * 0.001;
  function change(spin = false) {
    paint();
    fx.pop(570, 0.2, 970);
    bobStart = now();
    if (spin) spinStart = now();
  }
  function add(id, key, value, name, html) {
    const b = document.createElement("button");
    b.dataset.key = key;
    b.dataset.value = value;
    b.title = name;
    b.setAttribute("aria-label", key + " " + name);
    b.innerHTML = html;
    b.onclick = () => {
      outfit[key] = value;
      change();
    };
    $(id).append(b);
    return b;
  }
  for (const [key, options] of Object.entries(titles)) {
    options.forEach((title, i) =>
      add(key, key, i, title, key === "hat" ? icon(icons.hat[i]) : title),
    );
  }
  for (const [name, shade] of Object.entries(palette))
    add("colors", "name", name, name, "").style.background = shade;
  $("mix").onclick = () => {
    const pick = (n) => Math.floor(Math.random() * n);
    const names = Object.keys(palette).filter((n) => n !== outfit.name);
    outfit = {
      name: names[pick(names.length)],
      hat: 1 + pick(3),
      glasses: pick(3),
      pattern: pick(3),
    };
    change(true);
  };
  $("spin").onclick = () => {
    spinStart = now();
  };
  $("undo").onclick = () => {
    outfit = { ...defaults };
    change();
  };
  try {
    const saved = JSON.parse(localStorage.getItem("winterLook") || "null");
    const name = saved?.name || localStorage.getItem("scarf");
    if (Object.hasOwn(palette, name)) outfit.name = name;
    for (const [key, options] of Object.entries(titles))
      if (Number.isInteger(saved?.[key]) && options[saved[key]])
        outfit[key] = saved[key];
  } catch {}
  paint();
  return (sheep, head, contact, tick) => {
    const u = Math.min(1, (now() - spinStart) / 1.48);
    const bob = Math.sin(Math.min(1, (now() - bobStart) / 0.46) * Math.PI);
    sheep.rotation.set(
      0,
      u * u * (3 - 2 * u) * 2 * Math.PI,
      0.035 * Math.sin(tick * 3),
    );
    sheep.position.set(0, 0.04 + 0.15 * bob, 0);
    sheep.scale.set(1, 1 + 0.015 * Math.sin(tick * 3), 1);
    head.rotation.set(-0.16, 0.12 * Math.sin(tick * 1.5), 0.04 + 0.1 * bob);
    head.position.y = 2.02;
    contact.position.set(0, 0.04, 0);
    contact.rotation.set(-Math.PI / 2, 0, 0);
    head.scale.y = 1;
    contact.scale.setScalar(1);
    for (const eye of w.eyes) {
      eye.lid.visible = tick % 3.5 < 0.115;
      eye.open.visible = !eye.lid.visible;
    }
    w.arm.rotation.z = -1.32 + 0.22 * bob;
    w.legs.forEach((leg) => (leg.rotation.x = 0.16));
  };
}
