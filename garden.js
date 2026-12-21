const $ = (s) => document.querySelector(s);
export function garden(stage, move) {
  const dialog = $("#ambience"),
    season = $("#season"),
    eco = $("#eco"),
    cinema = $("#cinema");
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const pond = lake($("#pond"));
  let visible = false;
  function refresh() {
    pond(visible && !document.hidden && !eco.checked && !reduced.matches);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe($("#pond"));
  document.addEventListener("visibilitychange", refresh);
  reduced.addEventListener("change", refresh);
  $("#mood").onclick = () => dialog.showModal();
  try {
    const saved = localStorage.getItem("gallery-season");
    if (["night", "dawn", "zen"].includes(saved)) season.value = saved;
    eco.checked = localStorage.getItem("gallery-eco") === "true";
  } catch {}
  function set() {
    document.body.dataset.season = season.value;
    document.body.classList.toggle("saving", eco.checked);
    refresh();
    window.dispatchEvent(new Event("museum-light"));
  }
  season.onchange = eco.onchange = () => {
    set();
    try {
      localStorage.setItem("gallery-season", season.value);
      localStorage.setItem("gallery-eco", eco.checked);
    } catch {}
  };
  set();
  cinema.hidden = !document.fullscreenEnabled;
  cinema.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      dialog.close();
    } catch {
      cinema.textContent = "Fullscreen unavailable";
    }
  };
  document.addEventListener(
    "fullscreenchange",
    () =>
      (cinema.textContent = document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen"),
  );
  let origin = null;
  stage.addEventListener("pointerdown", (e) => {
    if (
      e.pointerType === "mouse" &&
      e.button === 0 &&
      !e.target.closest("a,nav,#finale,button:not(#labelCard)")
    )
      origin = [e.clientX, e.clientY, e.pointerId];
  });
  stage.addEventListener("dragstart", (e) => {
    if (origin) e.preventDefault();
  });
  stage.addEventListener("pointermove", (e) => {
    if (origin && e.buttons === 1 && Math.abs(e.clientX - origin[0]) > 10)
      stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointercancel", () => (origin = null));
  stage.addEventListener("pointerup", (e) => {
    if (!origin) return;
    const dx = e.clientX - origin[0],
      dy = e.clientY - origin[1];
    origin = null;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.3)) move(dx < 0 ? 1 : -1);
  });
}
// Draw only the shallow foreground strip below the mountains.
function lake(canvas) {
  const c = canvas.getContext("2d");
  let timer;
  const heights = (x) => 88 + 0.00054 * (x - 470) ** 2;
  function line(color, width, ...points) {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = width;
    for (const [x, y] of points) c.lineTo(x, y);
    c.stroke();
  }
  function fish(x, y, a, t, size) {
    c.save();
    c.translate(x, y);
    c.scale(size, size * 0.65);
    c.rotate(a);
    const wave = Math.sin(t * 4);
    for (const side of [-1, 1]) {
      line("#ffdbb690", 4, [3, 0], [-6, side * 10]);
      line("#ffe3cebf", 3, [-11, 0], [-23, side * 5 + wave * 4]);
    }
    for (let j = 0; j < 22; j++) {
      c.beginPath();
      c.fillStyle = j < 3 || (j > 9 && j < 16) ? "#de541e" : "#ffeace";
      c.arc(9 - j, wave * j * j * 0.007, Math.max(1, 5 - j * 0.18), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  function paint(t) {
    c.clearRect(0, 0, 720, 210);
    for (let i = 0; i < 86; i++) {
      const x = ((i * 311) % 720) + Math.sin(t + i) * 8,
        y = 65 + ((i * 83) % 145);
      line(i % 2 ? "#fadaba4d" : "#11090359", 1 + (i % 3), [x, y], [x + 10 + (i % 42), y]);
    }
    for (let i = 0; i < 4; i++) {
      const u = t * 0.26 + i * 1.63;
      fish(
        411 + 202 * Math.cos(u),
        149 + 35 * Math.sin(u + i * 0.14),
        Math.atan2(0.34 * Math.cos(u + i * 0.14), -Math.sin(u)),
        t + i,
        0.84 + i * 0.09,
      );
    }
    for (let x = 240; x <= 709; x += 7) {
      const y = heights(x),
        z = heights(x + 7);
      line("#281410", 11, [x, y], [x + 7, z]);
      line("#c27844", 2, [x, y - 5], [x + 7, z - 5]);
      line("#842d1a", 5, [x, y - 29], [x + 7, z - 29]);
      line("#f1ad68", 1, [x, y - 32], [x + 7, z - 32]);
      if ((x - 240) % 42 === 0) {
        line("#441b12", 6, [x, y], [x, y - 35]);
        line("#dda460", 3, [x - 4, y - 36], [x + 4, y - 36]);
        if (x === 324 || x === 618) line("#27120d", 9, [x, y], [x, 156]);
      }
    }
  }
  paint(0);
  return (run) => {
    clearInterval(timer);
    if (run) timer = setInterval(() => paint(performance.now() / 1000), 50);
  };
}
