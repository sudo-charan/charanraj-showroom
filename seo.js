import { defaults } from "./content.js";
export function applySEO(data = defaults) {
  const route = location.pathname.split("/").filter(Boolean);
  if (route[0] === "blog" && route[1]) return;
  const key = route[0] === "projects" ? "project-" + route[1] : route[0]?.replace(".html", "") || "home";
  const current = data.seo?.[key];
  if (current?.title) document.title = current.title;
  if (current?.description) {
    const node = document.querySelector("meta[name=description]") || document.createElement("meta");
    node.name = "description";
    node.content = current.description;
    document.head.append(node);
  }
}
