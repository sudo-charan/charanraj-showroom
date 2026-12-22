import { record } from "./metrics.js";
import { visit } from "./visit.js";
import { loadContent, studyPath } from "./published.js";
import { populate } from "./profile.js";
import { garden } from "./garden.js";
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
garden(stage, move);
const card = $("#placard");
card.querySelector("button").onclick = () => showDetail(plateIndex);
$("#endResume").href = data.profile.resume;
$("#signoff").textContent = "Let’s build something together.";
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
  window.dispatchEvent(new Event("paper-open"));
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
  card.classList.toggle("west", index % 2 === 0);
  card.querySelector("div").textContent = project.tech;
  const summary = project.description.split(/(?<=[.!?])\s+/)[0];
  card.querySelector("p").textContent = summary;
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
  const thumb = new Image();
  thumb.alt = "";
  thumb.src = project.screenshot || project.cover;
  thumb.decoding = "async";
  tick.append(thumb, name);
  tick.addEventListener("click", (event) => {
    if (!step || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    travel((i + 1) * step);
  });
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
  cancelTravel();
  width = stage.clientWidth;
  height = stage.clientHeight;
  step = reduced.matches ? 0 : Math.round(height * (portrait.matches ? 0.95 : 1.15));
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
  card.hidden = introFrame || ending >= 0.5 || reduced.matches;
  card.style.opacity = opacity * (1 - ease(clamp(ending * 2)));
  card.inert = !!travelling || opacity < 0.5 || ending > 0.2;
  plate.inert = !!travelling || opacity < 0.35 || !!ending;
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
// A fixed travel time keeps a fast wheel or repeated key from racing past the art.
let travelling = 0,
  queuedStep = 0;
function cancelTravel() {
  cancelAnimationFrame(travelling);
  travelling = 0;
  queuedStep = 0;
}
function inGallery() {
  return (
    step &&
    !document.body.classList.contains("recruiter") &&
    !document.querySelector("dialog[open]") &&
    scrollY <= step * (count + 1) + 2
  );
}
function travel(target) {
  cancelTravel();
  if (!step || reduced.matches) {
    scrollTo({ top: target, behavior: "instant" });
    return;
  }
  const start = scrollY,
    distance = target - start;
  if (Math.abs(distance) < 1) return;
  const duration = Math.max(1050, (1500 * Math.abs(distance)) / step);
  const began = performance.now();
  function advance(now) {
    const t = clamp((now - began) / duration);
    scrollTo({ top: Math.round(start + distance * ease(t)), behavior: "instant" });
    travelling = t < 1 ? requestAnimationFrame(advance) : 0;
    if (!travelling) render();
    if (!travelling && queuedStep) {
      const next = queuedStep;
      queuedStep = 0;
      if (inGallery()) move(next);
    }
  }
  travelling = requestAnimationFrame(advance);
  plate.inert = card.inert = true;
}
function move(delta) {
  if (!step || travelling) return;
  const next = Math.round(scrollY / step) + delta;
  if (next > count + 1) $("#work").scrollIntoView();
  else travel(Math.max(0, next) * step);
}
explore.onclick = () => move(1);
$("#enterShowroom").onclick = (event) => {
  if (step) { event.preventDefault(); move(1); }
};
plate.onclick = () => {
  if (renderScene && stage.classList.contains("immersive") && !reduced.matches)
    renderScene.inspect(plateIndex);
  else showDetail(plateIndex);
};
$("#inspect").onclick = () => showDetail(active);
document.querySelectorAll("[data-step]").forEach((button) => {
  button.onclick = () => {
    const delta = Number(button.dataset.step);
    if (travelling) queuedStep = delta;
    else move(delta);
  };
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
    if (!event.repeat) move(event.key === "PageDown" ? 1 : -1);
    return;
  }
  if (!delta) return;
  if (document.body.classList.contains("recruiter") && !dialog.open) return;
  if (dialog.open) showDetail(selected + delta);
  else if (inGallery()) {
    event.preventDefault();
    if (!event.repeat) move(delta);
  }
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
// Treat a stream of wheel/trackpad momentum as one deliberate gesture.
let lastWheel = -Infinity,
  wheelConsumed = false,
  wheelAmount = 0;
window.addEventListener(
  "wheel",
  (event) => {
    if (event.ctrlKey || event.target.closest("dialog") || !inGallery()) return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const now = performance.now();
    if (now - lastWheel > 210) {
      wheelConsumed = false;
      wheelAmount = 0;
    }
    lastWheel = now;
    const down = event.deltaY > 0;
    if (
      !travelling &&
      !wheelConsumed &&
      ((down && scrollY >= step * (count + 1) - 2) || (!down && scrollY <= 0))
    )
      return;
    event.preventDefault();
    if (wheelConsumed || travelling) {
      wheelConsumed = true;
      return;
    }
    wheelAmount += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
    if (Math.abs(wheelAmount) >= 25) {
      wheelConsumed = true;
      move(Math.sign(wheelAmount));
    }
  },
  { passive: false },
);
document.addEventListener(
  "click",
  (event) => {
    const link = event.target.closest("a");
    if (link && !link.closest(".rail")) cancelTravel();
  },
  true,
);
window.addEventListener("hashchange", cancelTravel);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) cancelTravel();
});
window.addEventListener("resize", layout);
reduced.addEventListener("change", layout);
layout();

const curtain = $("#loading");
function reveal() {
  if (curtain.inert) return;
  curtain.inert = true;
  curtain.classList.add("ready");
  setTimeout(() => curtain.remove(), 940);
}
async function initScene() {
  const percentage = curtain.querySelector("#loaded");
  const meter = curtain.querySelector("progress");
  if (!supportsScene()) {
    reveal();
    return;
  }
  const deadline = setTimeout(reveal, 4200);
  // Let visitors navigate immediately while the scene finishes in the background.
  const skip = new AbortController();
  window.addEventListener("scroll", reveal, {
    once: true,
    passive: true,
    signal: skip.signal,
  });
  try {
    const renderer = await (preloadScene || fetchScene());
    if (!renderer) return;
    const draw = await renderer.createScene(
      stage,
      projects,
      showDetail,
      (value) => {
        meter.value = value;
        percentage.textContent = Math.round(value * 100) + "%";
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
import "./atmosphere.js";
// Swipes also advance one stop, including quick vertical flicks.
let startTouch,
  swipeConsumed = false;
stage.addEventListener(
  "touchstart",
  (event) => {
    const t = event.touches[0];
    startTouch =
      event.touches.length === 1 &&
      inGallery() &&
      !event.target.closest("nav, #finale a, button:not(#labelCard)")
        ? [t.clientX, t.clientY]
        : null;
    swipeConsumed = false;
  },
  { passive: true },
);
stage.addEventListener(
  "touchmove",
  (event) => {
    if (!startTouch || event.touches.length !== 1) return;
    const t = event.touches[0],
      dx = t.clientX - startTouch[0],
      dy = t.clientY - startTouch[1];
    if (
      !swipeConsumed &&
      !travelling &&
      ((dy < 0 && scrollY >= step * (count + 1) - 2) || (dy > 0 && scrollY <= 0)) &&
      Math.abs(dy) > Math.abs(dx)
    )
      return;
    if (event.cancelable) event.preventDefault();
    if (!swipeConsumed && Math.max(Math.abs(dx), Math.abs(dy)) > 35) {
      swipeConsumed = true;
      move(Math.sign(Math.abs(dx) > Math.abs(dy) ? -dx : -dy));
    }
  },
  { passive: false },
);
for (const type of ["touchend", "touchcancel"])
  stage.addEventListener(
    type,
    () => {
      startTouch = null;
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
  travel((i + 1) * step);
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
