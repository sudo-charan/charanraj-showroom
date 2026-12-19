import {
  siReact,
  siTypescript,
  siJavascript,
  siHtml5,
  siCss,
  siPython,
  siOpenjdk,
  siFirebase,
  siSupabase,
  siMongodb,
  siMysql,
  siGit,
  siGithub,
  siLinux,
  siDocker,
  siPostman,
  siFigma,
} from "simple-icons";
const icons = {
  React: siReact,
  "React Native": siReact,
  TypeScript: siTypescript,
  JavaScript: siJavascript,
  HTML: siHtml5,
  CSS: siCss,
  Python: siPython,
  Java: siOpenjdk,
  Firebase: siFirebase,
  Supabase: siSupabase,
  MongoDB: siMongodb,
  MySQL: siMysql,
  Git: siGit,
  GitHub: siGithub,
  Linux: siLinux,
  Docker: siDocker,
  Postman: siPostman,
  Figma: siFigma,
};
export function decorate() {
  for (const li of document.querySelectorAll(".technologies li")) {
    const icon = icons[li.textContent];
    const ns = "http://www.w3.org/2000/svg",
      svg = document.createElementNS(ns, "svg"),
      path = document.createElementNS(ns, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    path.setAttribute(
      "d",
      icon?.path || "M8 5L0 12L8 19L10 17L4 12L10 7ZM16 5L24 12L16 19L14 17L20 12L14 7Z",
    );
    svg.append(path);
    li.prepend(svg);
  }
}
