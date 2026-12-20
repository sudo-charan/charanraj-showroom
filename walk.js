import "./metrics.js";
import { loadContent, studyPath } from "./published.js";
const $ = (s) => document.querySelector(s);
const data = await loadContent();
const groups = [
  ["Projects", data.projects.map((p) => [p.name, p.tech, studyPath(p.id), p.cover])],
  ["Experience", data.experience.map((p) => [p.company, p.role + " · " + p.detail, "/#experience"])],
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
const buttons = [];
let room = 0,
  index = 0,
  view;
function exhibit(r, i) {
  room = r;
  const [label, list] = groups[r];
  index = (i + list.length) % list.length;
  const [name, note, href] = list[index];
  $("#location").textContent = label + " / " + (index + 1) + " of " + list.length;
  $("#name").textContent = name;
  $("#note").textContent = note;
  $("#inspectWork").href = href;
  $("#inspectWork").textContent = r === 0 ? "Open case study" : "View details";
  buttons.forEach((b, j) => b.setAttribute("aria-pressed", j === r));
  view?.select(r, index);
}
groups.forEach(([title], r) => {
  const b = document.createElement("button");
  b.textContent = title;
  b.onclick = () => exhibit(r, 0);
  buttons.push(b);
  $("#rooms").append(b);
});
$("#prev").onclick = () => exhibit(room, index - 1);
$("#next").onclick = () => exhibit(room, index + 1);
exhibit(0, 0);
try {
  view = await (await import("./hall.js")).create(groups, exhibit);
  exhibit(room, index);
} catch (e) {
  $("#pad").hidden = true;
  $("#pad").style.display = "none";
  $("#fx").hidden = true;
  $("#location").before(document.createTextNode("3D unavailable · Use the room tabs and arrows."));
  console.warn(e);
}

import { applySEO } from "./seo.js";
applySEO(data);
