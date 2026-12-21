import "./atmosphere.js";
import "./metrics.js";
import { loadContent, studyPath } from "./published.js";
const $ = (s) => document.querySelector(s);
const hall = import("./hall.js").catch(() => null);
const data = await loadContent();
const groups = [
  [
    "Projects",
    data.projects.map((p) => [p.name, p.tech, studyPath(p.id), p.screenshot || p.cover]),
  ],
  [
    "Experience",
    data.experience.map((p) => [p.company, p.role + " · " + p.detail, "/#experience"]),
  ],
  [
    "Awards",
    [
      ...data.experience
        .filter((p) => /Best /.test(p.detail))
        .map((p) => [p.detail.split("·").pop().trim(), p.company, "/#recognition"]),
      ...data.certificates.map((c) => [c.title, c.issuer || "Certificate", c.file]),
    ],
  ],
].filter((g) => g[1].length);

const buttons = [],
  manual = $("#manual"),
  stops = $("#stops");
const positions = groups.map(() => 0);
let room = -1,
  index = 0,
  view,
  flat = false,
  timer;
const number = (n) => String(n).padStart(2, "0");
function hint(text) {
  clearTimeout(timer);
  $("#hint").textContent = text;
  timer = setTimeout(() => ($("#hint").textContent = ""), 5200);
}
function exhibit(r, i, center = true) {
  const [label, list] = groups[r];
  if (room !== r) {
    stops.replaceChildren(
      ...list.map(([title], j) => {
        const b = document.createElement("button");
        b.title = title;
        b.setAttribute("aria-label", "Go to " + title);
        b.onclick = () => exhibit(r, j);
        return b;
      }),
    );
  }
  room = r;
  index = (i + list.length) % list.length;
  positions[r] = index;
  const [name, note, href, cover] = list[index];
  $("#location").textContent = label + "  /  " + number(index + 1) + " of " + number(list.length);
  $("#name").textContent = name;
  $("#note").textContent = note;
  $("#inspectWork").href = href;
  $("#inspectWork").textContent = r === 0 ? "Open case study" : "View details";
  buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(j === r)));
  [...stops.children].forEach((b, j) =>
    j === index ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"),
  );
  if (flat) {
    const space = $("#space");
    const link = document.createElement("a");
    link.href = href;
    space.replaceChildren(link);
    if (cover) {
      const img = new Image();
      img.src = cover;
      img.alt = name;
      link.append(img);
    } else {
      const plaque = document.createElement("strong");
      plaque.textContent = name;
      link.append(plaque);
    }
  } else if (center) view?.select(room, index);
}
groups.forEach(([title], r) => {
  const b = document.createElement("button");
  b.textContent = title;
  b.onclick = () => exhibit(r, positions[r]);
  buttons.push(b);
  $("#rooms").append(b);
});
$("#prev").onclick = () => exhibit(room, index - 1);
$("#next").onclick = () => exhibit(room, index + 1);
$("#reset").onclick = () => exhibit(room, index);
$("#move").onclick = () => {
  const pad = $("#pad");
  pad.hidden = !pad.hidden;
  $("#move").setAttribute("aria-expanded", String(!pad.hidden));
  $("#move").textContent = pad.hidden ? "Walk" : "Hide pad";
};
$("#help").onclick = () => {
  view?.stop();
  manual.showModal();
};
addEventListener("keydown", (e) => {
  if (manual.open || e.altKey || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (k === "arrowleft" || k === "arrowright") {
    e.preventDefault();
    if (!e.repeat) exhibit(room, index + (k === "arrowleft" ? -1 : 1));
  } else if (k === "r") exhibit(room, index);
  else if (k === "?") $("#help").click();
  else if (k === "escape" && !$("#pad").hidden) $("#move").click();
});
exhibit(0, 0);
function fallback() {
  flat = true;
  view?.stop();
  view = null;
  for (const id of ["pad", "tools", "fx", "loading", "cinemaHelp"]) $("#" + id).hidden = true;
  $("#manual dl").hidden = true;
  exhibit(room, index);
  hint("Still view · Use the room tabs and arrows");
}
try {
  const scene = await hall;
  view = await scene.create(groups, exhibit);
  exhibit(room, index);
  $("#loading").hidden = true;
  $("#tools").hidden = $("#fx").hidden = false;
  $("#space canvas").addEventListener("webglcontextlost", fallback, { once: true });
  hint(
    matchMedia("(pointer:coarse)").matches
      ? "Drag to look · Tap an exhibit to open"
      : "Drag to look · WASD to walk · Arrows to browse",
  );
} catch {
  fallback();
}
import { applySEO } from "./seo.js";
applySEO(data);
