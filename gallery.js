import { record } from "./metrics.js";
import { visit, steps } from "./visit.js";
import { loadContent, studyPath } from "./published.js";
import { populate } from "./profile.js";
let renderScene;
import "./contact.js";
import { navigation } from "./navigation.js";
navigation();
const params = new URLSearchParams(location.search);
const recruiterStart = params.get("view") === "recruiter";
function supportsScene() {
  return (
    navigator.onLine &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !navigator.connection?.saveData &&
    !["slow-2g", "2g"].includes(navigator.connection?.effectiveType) &&
    !params.has("lite") &&
    (params.has("full") ||
      ((navigator.deviceMemory || 8) > 2 && (navigator.hardwareConcurrency || 4) > 2))
  );
}
// Start fetching the renderer alongside the published content.
const fetchScene = () => import("./scene.js").catch(() => null);
const preloadScene = !recruiterStart && supportsScene() ? fetchScene() : null;
const data = await loadContent();
const { projects } = data;
populate(data);

const $ = (selector) => document.querySelector(selector);
const hall = $(".hall"),
  stage = $(".stage"),
  dialog = $("#project");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const portrait = matchMedia(
  "(max-width:720px) and (min-height:561px), (max-width:720px) and (orientation:portrait)",
);
const count = projects.length;
$("#endResume").href = data.profile.resume;
$("#signoff").textContent = data.profile.name + " · " + data.profile.availability;
$("#replay").onclick = () => {
  if (!reduced.matches) stage.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 950 });
};
dialog.addEventListener("close", () => $("#previewClip").replaceChildren());
const number = (value) => String(value).padStart(2, "0");
const clamp = (value) => Math.max(0, Math.min(value, 1));
const ease = (x) => x * x * (3 - 2 * x);
const mix = (a, b, t) => a + (b - a) * t;

function artwork(project) {
  const art = document.createElement("span");
  art.className = project.cover === "/assets/vibin.webp" ? "art vibin" : "art";
  const img = new Image();
  img.onload = () => img.classList.add("loaded");
  img.decoding = "async";
  img.onerror = () => {
    img.hidden = true;
    art.classList.add("unavailable");
    art.append(document.createTextNode(project.name));
  };
  if (
    import.meta.env.PROD &&
    /^\/assets\/(vibin|guard|study|studio|search)\.webp$/.test(project.cover)
  ) {
    img.sizes = "(max-width:720px) 60vw, 38vw";
    img.srcset =
      project.cover.replace(".webp", "-small.webp") + " 492w, " + project.cover + " 828w";
  }
  img.src = project.cover;
  img.alt = "";
  img.draggable = false;
  art.append(img);
  return art;
}

let metadata;
let selected = 0;
function showDetail(index) {
  selected = (index + count) % count;
  const project = projects[selected];
  record("project-" + project.id);
  $("#detailArt").replaceChildren(artwork(project));
  $("#projectState").textContent = project.category + " / " + project.status;
  $("#problem").textContent = project.problem;
  $("#solution").textContent = project.solution;
  const demo = $("#demo");
  demo.hidden = !project.demo;
  if (project.demo) demo.href = project.demo;
  const screen = $("#screen");
  screen.hidden = !project.screenshot;
  if (project.screenshot) {
    const img = new Image();
    img.src = project.screenshot;
    img.alt = project.name + " homepage";
    screen.replaceChildren(img);
  } else screen.replaceChildren();
  const info = $("#repository");
  info.textContent = "";
  metadata ??= fetch("/api/repos")
    .then((r) => r.json())
    .catch(() => []);
  metadata.then((repos) => {
    if (project !== projects[selected] || !Array.isArray(repos)) return;
    const repo = repos.find((r) => r.name === project.repo);
    if (repo?.pushed_at)
      info.textContent =
        "GitHub · " +
        (repo.language || "Source") +
        " · Updated " +
        new Date(repo.pushed_at).toLocaleDateString("en-GB");
  });
  $("#caseLink").href = studyPath(project.id);
  $("#detailTitle").textContent = project.name;
  $("#description").textContent = project.description;
  $("#tech").replaceChildren(
    ...project.tech.split("·").map((name) => {
      const chip = document.createElement("span");
      chip.textContent = name.trim();
      chip.dataset.mark =
        {
          React: "⚛",
          JavaScript: "JS",
          TypeScript: "TS",
          Python: "Py",
          HTML: "<>",
          CSS: "#",
          Firebase: "F",
          Vite: "V",
        }[chip.textContent] || chip.textContent.slice(0, 2);
      return chip;
    }),
  );
  const clips = $("#previewClip");
  clips.replaceChildren();
  const url =
    project.video ||
    (project.id === "studio" && project.screenshot === "/assets/studio-screen.webp"
      ? "/assets/studio.mp4"
      : "");
  if (url) {
    const clip = document.createElement("video");
    clip.muted = true;
    clip.playsInline = true;
    clip.controls = true;
    clip.preload = "none";
    clip.poster = project.screenshot || project.cover;
    clip.src = url;
    clip.setAttribute("aria-label", project.name + " demo");
    clips.append(clip);
  }
  $("#source").href = "https://github.com/sudo-charan/" + project.repo;
  if (!dialog.open) dialog.showModal();
  if (!reduced.matches)
    $("#detailArt").animate(
      [
        { opacity: 0.3, transform: "scale(.97)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: 390, easing: "ease-out" },
    );
  dialog.scrollTop = 0;
}
$("#project .close").onclick = () => dialog.close();
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  )
    dialog.close();
});
document.querySelectorAll("[data-move]").forEach((button) => {
  button.onclick = () => showDetail(selected + Number(button.dataset.move));
});

// The title and caption follow the projected edges in both renderers.
const plate = $("#labelCard");
function positionPlate(left, top, right, bottom) {
  plate.style.transform = "translate3d(" + left + "px," + top + "px,0)";
  plate.style.width = Math.max(0, right - left) + "px";
  plate.style.height = Math.max(0, bottom - top) + "px";
}
let plateIndex = -1;
function describe(index) {
  if (index === plateIndex && plate.dataset.layout === String(portrait.matches)) return;
  plate.dataset.layout = String(portrait.matches);
  plateIndex = index;
  const project = projects[index];
  plate.querySelector("strong").textContent = project.name;
  const summary = project.description.split(/(?<=[.!?])\s+/)[0];
  plate.querySelector("span").textContent =
    summary.length > 88 && !portrait.matches ? project.category + " / " + project.tech : summary;
  plate.setAttribute("aria-label", "Open " + project.name);
}
const frames = projects.map((project, i) => {
  const stop = document.createElement("div");
  stop.id = "frame-" + project.id;
  stop.style.position = "absolute";
  hall.prepend(stop);
  const tick = document.createElement("a");

  tick.title = project.name;
  tick.href = "#" + stop.id;
  tick.setAttribute("aria-label", project.name);
  const name = document.createElement("span");
  name.textContent = project.name;
  tick.append(name);
  $(".rail").append(tick);

  const tile = document.createElement("button");
  tile.className = "tile";
  tile.dataset.cursor = "Open";
  tile.append(artwork(project));
  tile.querySelector("img").loading = "lazy";
  const label = document.createElement("span");
  label.className = "row";
  const category = document.createElement("small");
  category.textContent = project.category;
  label.append(name.cloneNode(true), category);
  const info = document.createElement("span");
  info.className = "peek";
  info.textContent = project.tech;
  tile.querySelector(".art").append(info);
  if (project.screenshot) {
    const preview = new Image();
    preview.alt = "";
    preview.className = "projectShot";
    preview.loading = "lazy";
    preview.src = project.screenshot;
    preview.onerror = () => preview.remove();
    tile.querySelector(".art").append(preview);
  }
  tile.append(label);
  $(".grid").append(tile);

  const frame = document.createElement("button");
  frame.className = "frame";
  frame.dataset.cursor = "Open";
  frame.setAttribute("aria-label", "Open " + project.name);
  frame.tabIndex = -1;
  const exhibit = project.screenshot ? { ...project, cover: project.screenshot } : project;
  frame.append(artwork(exhibit));
  const reflection = artwork(exhibit);
  reflection.classList.add("reflection");
  $(".frames").append(reflection, frame);
  tile.onclick = frame.onclick = () => showDetail(i);
  return { frame, reflection, stop, tick };
});

let step,
  width,
  height,
  active = -1,
  scheduled = false;
const intro = $(".intro"),
  caption = $(".caption"),
  explore = $(".explore");
function layout() {
  width = stage.clientWidth;
  height = stage.clientHeight;
  step = reduced.matches ? 0 : Math.round(height * (portrait.matches ? 0.68 : 0.8));
  hall.style.height = height + step * (count + 1) + "px";
  frames.forEach(({ stop }, i) => (stop.style.top = step * (i + 1) + "px"));
  render();
}

// Project hanging canvases along the hall. Each scroll stop brings one to eye level.
function render() {
  scheduled = false;
  const mobile = portrait.matches;
  const progress = step ? Math.min(count, Math.max(0, scrollY / step)) : 0;
  const focus = ease(clamp(progress));
  const roomHeight = height * (mobile ? 0.7 : 1);
  const maxWidth = Math.min(width * (mobile ? 0.78 : 0.45), height * (mobile ? 0.54 : 0.79));
  const opening = mobile
    ? [
        [0.625, 0.49, 0.66],
        [0.216, 0.55, 0.3],
        [0.4, 0.59, 0.18],
      ]
    : [
        [0.794, 0.34, 0.288],
        [0.51, 0.39, 0.166],
        [0.638, 0.425, 0.12],
      ];
  const fade = clamp(1 - progress * 1.75);
  intro.style.opacity = fade;
  intro.inert = fade < 0.4;
  $(".shadow").style.opacity = mobile ? 1 : fade;
  $(".print").style.transform = "scale(" + (1 + progress * 0.095) + ")";
  $(".room").style.opacity = 1 - 0.3 * focus;
  const ending = step ? clamp(scrollY / step - count) : 0;
  const finale = $("#finale");
  stage.exitProgress = ending;
  $("#skipHall").hidden = progress < 0.65 || ending > 0.45;
  $(".rail").inert = ending >= 0.5;
  finale.hidden = !ending;
  finale.inert = ending < 0.5;
  finale.style.opacity = ease(ending);
  finale.style.setProperty("--rise", (1 - ease(ending)) * 48 + "px");
  const current = Math.round(progress) - 1;
  const introFrame = current < 0;
  describe(Math.max(0, current));
  caption.hidden = introFrame || ending >= 0.5;
  plate.hidden = ending >= 0.5 || (introFrame && (mobile || width < 850 || height < 520));
  plate.classList.toggle("opening", introFrame);
  const opacity = 1 - ease(clamp(2 * Math.abs(progress - Math.round(progress))));
  plate.style.opacity = opacity;
  plate.inert = opacity < 0.35 || !!ending;
  stage.classList.toggle("viewing", !introFrame && ending < 0.5);
  if (current !== active || !step) {
    active = current;

    explore.hidden = active >= 0;
    frames.forEach(({ tick }, i) => {
      if (i === active) tick.setAttribute("aria-current", "true");
      else tick.removeAttribute("aria-current");
    });
    if (active >= 0) {
      $("#counter").textContent = number(active + 1) + " / " + number(count);
      $("#inspect").textContent = projects[active].name;
    }
  }
  if (renderScene && stage.classList.contains("immersive") && !reduced.matches) {
    if (ending < 1 && !document.hidden) renderScene(progress, mobile);
    return;
  }
  frames.forEach(({ frame, reflection }, i) => {
    const distance = i + 1 - progress;
    const hidden = distance <= -0.94 || distance > 3.6;
    frame.hidden = reflection.hidden = hidden;
    if (hidden) return;
    const side = i % 2 ? -1 : 1;
    const start = opening[i] || [0.54, 0.5, 0.08];
    const depth = Math.max(0, distance);
    const retreat = clamp(-distance);
    const scale = 1 / (1 + depth * 1.57);
    const w = mix(
      Math.min(start[2] * width, roomHeight * 1.03),
      maxWidth * scale * (1 + retreat * 1.2),
      focus,
    );
    const shift = Math.sin((Math.min(1, depth) * Math.PI) / 2) * scale;
    const x =
      width *
      mix(start[0], 0.5 + side * ((mobile ? shift * 0.89 : 0.22 * scale) + retreat * 1.25), focus);
    const y =
      roomHeight *
      mix(start[1], (mobile ? 0.53 : 0.45) + 0.04 * depth * scale - 0.07 * retreat, focus);
    if (i === plateIndex) positionPlate(x - w / 2, y - w * 0.28125, x + w / 2, y + w * 0.28125);
    const angle = mix(-side * 8, -side * 18 * clamp(depth + retreat), focus);
    const light = mix(i === 0 ? 1 : i === 1 ? 0.68 : 0.45, 1 - 0.64 * clamp(depth), focus);
    const opacity = clamp((3.6 - distance) * 2) * clamp(1 - retreat * 1.4);
    const transform =
      "translate(-50%,-50%) perspective(" + width * 1.05 + "px) rotateY(" + angle + "deg)";
    Object.assign(frame.style, {
      width: w + "px",
      left: x + "px",
      top: y + "px",
      height: w * 0.5625 + "px",
      transform,
      opacity,
      zIndex: 10 - i,
      filter:
        "blur(" +
        (depth > 0 ? Math.min(depth, 1) * focus * 1.6 : 0) +
        "px) brightness(" +
        light * ({ soft: 0.75, bright: 1.2 }[data.gallery?.light] || 1) +
        ") grayscale(" +
        clamp(depth - 1 + focus) +
        ")",
      pointerEvents: opacity > 0.6 ? "auto" : "none",
    });
    frame.style.setProperty("--lines", i === 0 && progress < 1 ? 0.08 : clamp(depth));
    Object.assign(reflection.style, {
      width: w + "px",
      left: x + "px",
      top: roomHeight * 1.34 - y + "px",
      transform: transform + " scaleY(-1)",
      opacity: opacity * light * 0.24,
    });
  });
}
function move(delta) {
  if (!step) return;
  const next = Math.round(scrollY / step) + delta;
  if (next > count + 1) $("#work").scrollIntoView();
  else window.scrollTo(0, Math.max(0, next) * step);
}
explore.onclick = () => move(1);
plate.onclick = () => {
  if (renderScene && stage.classList.contains("immersive") && !reduced.matches)
    renderScene.inspect(plateIndex);
  else showDetail(plateIndex);
};
$("#inspect").onclick = () => showDetail(active);
document.querySelectorAll("[data-step]").forEach((button) => {
  button.onclick = () => move(Number(button.dataset.step));
});
document.addEventListener("keydown", (event) => {
  if (
    event.target.matches("input,textarea,select") ||
    document.querySelector("dialog:not(#project)[open]") ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey
  )
    return;
  const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
  if (
    !dialog.open &&
    step &&
    scrollY <= step * (count + 1) &&
    ["PageDown", "PageUp"].includes(event.key) &&
    !document.querySelector("dialog[open]") &&
    !document.body.classList.contains("recruiter")
  ) {
    event.preventDefault();
    move(event.key === "PageDown" ? 1 : -1);
    return;
  }
  if (!delta) return;
  if (document.body.classList.contains("recruiter") && !dialog.open) return;
  if (dialog.open) showDetail(selected + delta);
  else if (scrollY <= step * (count + 1) && step) move(delta);
});
window.addEventListener(
  "scroll",
  () => {
    if (!scheduled && scrollY < hall.offsetHeight + height) {
      scheduled = true;
      requestAnimationFrame(render);
    }
  },
  { passive: true },
);
// Only settle after user scrolling. Anchor navigation and the guided tour stay independent.
let settle,
  origin = 0,
  manual = false;
function arm() {
  if (!manual) origin = scrollY;
  manual = true;
  clearTimeout(settle);
}
addEventListener("wheel", arm, { passive: true });
addEventListener("touchmove", arm, { passive: true });
for (const type of ["keydown", "pointerdown", "hashchange"])
  addEventListener(type, () => {
    manual = false;
    clearTimeout(settle);
  });
addEventListener(
  "scroll",
  () => {
    if (!manual) return;
    clearTimeout(settle);
    settle = setTimeout(() => {
      manual = false;
      if (
        !step ||
        document.querySelector("dialog[open]") ||
        document.body.classList.contains("recruiter") ||
        scrollY > step * (count + 1)
      )
        return;
      const distance = scrollY - origin;
      if (Math.abs(distance) < 12) return;
      const nearest = Math.round(scrollY / step);
      const from = Math.round(origin / step);
      const next = nearest === from ? nearest + Math.sign(distance) : nearest;
      const target = Math.max(0, Math.min(count + 1, next)) * step;
      if (Math.abs(target - scrollY) > 2) scrollTo({ top: target, behavior: "smooth" });
    }, 180);
  },
  { passive: true },
);
window.addEventListener("resize", layout);
reduced.addEventListener("change", layout);
layout();

const curtain = $("#loading");
function reveal() {
  if (curtain.inert) return;
  curtain.inert = true;
  curtain.classList.add("ready");
  setTimeout(() => curtain.remove(), 500);
}
async function initScene() {
  const meter = curtain.querySelector("progress");
  if (!supportsScene()) {
    reveal();
    return;
  }
  const deadline = setTimeout(reveal, 4200);
  // Let visitors navigate immediately while the scene finishes in the background.
  const skip = new AbortController();
  window.addEventListener("scroll", reveal, { once: true, passive: true, signal: skip.signal });
  try {
    const renderer = await (preloadScene || fetchScene());
    if (!renderer) return;
    const draw = await renderer.createScene(
      stage,
      projects,
      showDetail,
      (value) => {
        meter.value = value;
      },
      data.gallery,
      positionPlate,
    );
    if (!draw) return;
    renderScene = draw;
    stage.classList.add("immersive");
    render();
    if (curtain.inert && !reduced.matches)
      stage.querySelector(".webgl").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320 });
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  } catch {
    stage.classList.remove("immersive");
    stage.querySelector(".webgl")?.remove();
    renderScene = null;
    render();
  } finally {
    clearTimeout(deadline);
    skip.abort();
    reveal();
  }
}
if (!recruiterStart) initScene();
else {
  reveal();
  $("#recruiter").addEventListener(
    "click",
    () =>
      requestAnimationFrame(() => {
        layout();
        initScene();
      }),
    { once: true },
  );
}
// Opt-in ambient chord. Pause it whenever the page is in the background.
let audio, gain;
const sound = $("#sound");
if (!window.AudioContext) sound.hidden = true;
function volume() {
  if (!gain) return;
  const audible = sound.getAttribute("aria-pressed") === "true" && !document.hidden;
  gain.gain.setTargetAtTime(audible ? 0.019 : 0, audio.currentTime, 0.22);
}
sound.onclick = () => {
  if (!audio) {
    audio = new AudioContext();
    gain = audio.createGain();
    gain.gain.value = 0;
    gain.connect(audio.destination);
    steps(audio, gain);
    for (const frequency of [110, 164.81, 220.3, 277.18]) {
      const note = audio.createOscillator();
      note.frequency.value = frequency;
      note.connect(gain);
      note.start();
    }
  }
  audio.resume();
  const on = sound.getAttribute("aria-pressed") !== "true";
  sound.setAttribute("aria-pressed", String(on));
  sound.textContent = on ? "Sound on" : "Sound off";
  volume();
};
document.addEventListener("visibilitychange", volume);

// Vertical touch movement stays native. Horizontal swipes move one gallery stop.
let startTouch;
stage.addEventListener(
  "touchstart",
  (event) => {
    const t = event.touches[0];
    startTouch =
      event.touches.length === 1 && !event.target.closest("nav") ? [t.clientX, t.clientY] : null;
  },
  { passive: true },
);
stage.addEventListener(
  "touchend",
  (event) => {
    if (!startTouch) return;
    const t = event.changedTouches[0],
      dx = t.clientX - startTouch[0],
      dy = t.clientY - startTouch[1];
    startTouch = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) move(dx < 0 ? 1 : -1);
  },
  { passive: true },
);
import { tools } from "./tools.js";
tools(data, showDetail);
import { features } from "./features.js";
function jump(i) {
  if (!step) {
    showDetail(i);
    return false;
  }
  window.scrollTo({ top: (i + 1) * step, behavior: "smooth" });
  return true;
}
features(data, jump);
visit(projects, jump);
if (import.meta.env.PROD && "serviceWorker" in navigator && !navigator.connection?.saveData) {
  const register = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
  if (document.readyState === "complete") setTimeout(register, 3500);
  else addEventListener("load", () => setTimeout(register, 3500), { once: true });
}

import { applySEO } from "./seo.js";
applySEO(data);
