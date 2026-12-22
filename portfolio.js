import { loadContent, studyPath } from "./published.js";
import { element as el, populate } from "./profile.js";
import { projectDialog } from "./project-dialog.js";
import { features } from "./features.js";
import { tools } from "./tools.js";
import { navigation } from "./navigation.js";
import "./contact.js";

const $ = (s) => document.querySelector(s);
const data = await loadContent();
const { projects, profile, experience, skills } = data;
populate(data);
$(".brand-name").textContent = profile.name;
$("#heroAvailability").textContent = profile.availability;
const count = (n) => String(n).padStart(2, "0");
$("#projectCount").textContent = count(projects.length);
$("#experienceCount").textContent = count(experience.length);
$("#skillCount").textContent = count(
  new Set(skills.flatMap((g) => g.items.split(",").map((s) => s.trim().toLowerCase()))).size,
);
const { showDetail } = projectDialog(projects);
const grid = $(".grid");
grid.replaceChildren();
const cards = projects.map((p, i) => {
  const article = el("article", "", "work-card");
  article.dataset.category = p.category;
  const imageButton = el("button", "", "project-image");
  imageButton.type = "button";
  imageButton.setAttribute("aria-label", "Explore " + p.name);
  const image = new Image();
  image.src = p.screenshot || p.cover;
  image.loading = "lazy";
  image.decoding = "async";
  image.alt = p.name + (p.screenshot ? " interface" : " artwork");
  imageButton.append(image);
  imageButton.onclick = () => showDetail(i);
  const meta = el("div", "", "project-meta");
  meta.append(el("span", p.category), el("span", p.status));
  const title = el("h3", p.name);
  const desc = el("p", p.description);
  const stack = el("ul", "", "project-stack");
  for (const name of p.tech.split("·")) stack.append(el("li", name.trim()));
  const actions = el("div", "", "project-actions");
  const study = el("a", "Read case study");
  study.href = studyPath(p.id);
  const preview = el("button", "Quick view");
  preview.onclick = () => showDetail(i);
  actions.append(study, preview);
  article.append(imageButton, meta, title, desc, stack, actions);
  grid.append(article);
  return article;
});
const filters = $(".filter-bar");
for (const category of ["All", ...new Set(projects.map((p) => p.category))]) {
  const button = el("button", category);
  button.setAttribute("aria-pressed", String(category === "All"));
  button.onclick = () => {
    for (const b of filters.children) b.setAttribute("aria-pressed", String(b === button));
    cards.forEach((c) => (c.hidden = category !== "All" && c.dataset.category !== category));
    $("#projectAnnouncements").textContent =
      cards.filter((c) => !c.hidden).length + " projects displayed";
  };
  filters.append(button);
}
function jump(i) {
  if (i === projects.length) {
    $("#about").scrollIntoView({ behavior: "smooth" });
    return false;
  }
  if (!cards[i]) return false;
  filters.firstElementChild.click();
  cards[i].scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    block: "center",
  });
  return true;
}
tools(data, showDetail);
features(data, jump);
const theme = $("#theme"),
  themeSwitch = $("#themeSwitch");
function themeLabel() {
  themeSwitch.setAttribute(
    "aria-label",
    theme.value === "midnight" ? "Switch to light theme" : "Switch to dark theme",
  );
  themeSwitch.setAttribute("aria-pressed", String(theme.value === "midnight"));
}
themeSwitch.onclick = () => {
  theme.value = theme.value === "midnight" ? "paper" : "midnight";
  theme.dispatchEvent(new Event("change"));
};
theme.addEventListener("change", themeLabel);
themeLabel();
navigation();
$("#directory").onclick = () => $("#visit").showModal();
$("#visit nav").onclick = () => $("#visit").close();
projects.forEach((p, i) => {
  const b = el("button", "");
  b.append(el("span", count(i + 1)), el("strong", p.name));
  b.onclick = () => {
    $("#visit").close();
    if (document.body.classList.contains("recruiter")) $("#recruiter").click();
    jump(i);
  };
  $("#floorplan").append(b);
});
document.addEventListener("keydown", (e) => {
  if (
    e.key.toLowerCase() === "m" &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.target.matches("input,textarea,select") &&
    !document.querySelector("dialog[open]")
  )
    $("#directory").click();
});
if (import.meta.env.PROD && "serviceWorker" in navigator && !navigator.connection?.saveData)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
