import { radius } from "./paths.js";

export function controls({
  $,
  stage,
  w,
  view,
  goal,
  free,
  home,
  openCloset,
  goBell,
  position,
}) {
  const chart = $("chart").getContext("2d"),
    map = $("map");
  let requestPending = false;
  function locked() {
    return document.pointerLockElement === stage;
  }
  function release() {
    requestPending = false;
    if (locked()) document.exitPointerLock();
  }
  function changed() {
    if (locked() && !requestPending) {
      release();
      return;
    }
    document.body.classList.toggle("exploring", locked());
    $("mode").textContent = locked() ? "Free look" : "Explore";
    if (!locked()) requestPending = false;
  }
  function lock() {
    if (locked() || !stage.requestPointerLock) return;
    requestPending = true;
    try {
      stage.requestPointerLock()?.catch(() => {
        requestPending = false;
      });
    } catch {
      requestPending = false;
    }
  }
  document.addEventListener("pointerlockchange", changed);
  document.addEventListener("pointerlockerror", () => {
    requestPending = false;
  });
  document.addEventListener("mousemove", (e) => {
    if (!locked() || !free()) return;
    goal.yaw -= e.movementX * 0.0033;
    goal.pitch = Math.max(
      -0.24,
      Math.min(0.86, goal.pitch + e.movementY * 0.0028),
    );
  });
  function toggle() {
    if (locked()) release();
    else lock();
  }
  $("mode").onclick = toggle;
  function showMap() {
    if (map.open) {
      map.close();
      return;
    }
    if (!free()) return;
    release();
    map.showModal();
    const ctx = chart;
    ctx.fillStyle = "#e4edfb";
    ctx.fillRect(0, 0, 640, 640);
    ctx.save();
    ctx.translate(320, 320);
    function dot(x, z, r, c) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x * 14, z * 14, r, 0, Math.PI * 2);
      ctx.fill();
    }
    dot(0, 0, 14 * radius, "#c0d6f2");
    ctx.save();
    ctx.clip();
    for (const b of w.blocks) {
      if (b.house) {
        ctx.fillStyle = "#a3484a";
        ctx.fillRect(b.x * 14 - 13, b.z * 14 - 13, 26, 26);
        ctx.fillStyle = "#ffe7ac";
        ctx.fillRect(b.x * 14 - 6, b.z * 14 - 6, 12, 12);
      } else dot(b.x, b.z, b.r * 14, "#568995");
    }
    dot(4.16, 1.13, 12, "#ed3347");
    const { x, z } = position();
    dot(x, z, 14, "#293452");
    dot(x, z, 10, "#ffce46");
    ctx.translate(x * 14, z * 14);
    ctx.rotate(-view.yaw);
    ctx.fillStyle = "#27304c";
    ctx.beginPath();
    ctx.moveTo(0, -29);
    ctx.lineTo(-8, -17);
    ctx.lineTo(8, -17);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#263759";
    ctx.font = "bold 23px Round";
    ctx.textAlign = "center";
    ctx.fillText("N", 0, -289);
    ctx.fillText("Bell Square", 0, -42);
    ctx.restore();
  }
  $("atlas").onclick = showMap;
  $("closeMap").onclick = () => map.close();
  $("goBell").onclick = () => {
    map.close();
    goBell();
  };
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    if (e.code === "KeyM" && map.open) {
      map.close();
      return;
    }
    if (!free() || !position().playing) return;
    if (e.code === "Tab") {
      e.preventDefault();
      toggle();
    }
    if (e.code === "KeyC") {
      release();
      openCloset();
    }
    if (e.code === "KeyM") showMap();
    if (e.code === "KeyE") goBell();
  });
  return { locked, release, lock };
}
