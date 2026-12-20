import "./metrics.js";
import { loadContent } from "./published.js";
import { article } from "./studies.js";
const id = location.pathname.split("/")[2] || new URLSearchParams(location.search).get("id");
const main = document.querySelector("#article");
main.addEventListener("click", async (e) => {
  if (e.target.id !== "copyStudy") return;
  try {
    await navigator.clipboard.writeText(location.href);
    e.target.textContent = "Link copied";
  } catch {
    e.target.replaceWith(document.createTextNode(location.href));
  }
});
const edition = await loadContent();
const { projects, profile } = edition;
const index = projects.findIndex((p) => p.id === id);
if (index < 0) {
  main.textContent = "This project is unavailable. Choose another from All projects.";
} else {
  document.title = projects[index].name + " · Case study by " + profile.name;
  const html = article(projects, index);
  const template = document.createElement("template");
  template.innerHTML = html;
  if (main.innerHTML !== template.innerHTML) main.replaceChildren(template.content);
}

import { applySEO } from "./seo.js";
applySEO(edition);
