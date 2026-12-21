import { element as el } from "./profile.js";
const $ = (s) => document.querySelector(s);
export function visit(projects, jump) {
  const dialog = $("#visit"),
    map = $("#floorplan");
  const open = () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  dialog.querySelector("nav").onclick = () => dialog.close();
  $("#directory").onclick = open;
  projects.forEach((p, i) => {
    const b = el("button", ""),
      num = el("span", String(i + 1).padStart(2, "0"));
    b.append(num, el("strong", p.name));
    b.onclick = () => {
      dialog.close();
      if (document.body.classList.contains("recruiter")) $("#recruiter").click();
      requestAnimationFrame(() => jump(i));
    };
    map.append(b);
  });
  const slow =
    navigator.connection?.saveData || ["slow-2g", "2g"].includes(navigator.connection?.effectiveType);
  const lite = new URL(location).searchParams.has("lite");
  $("#power").textContent = lite
    ? "Use automatic quality"
    : slow
      ? "Slow connection · use lightweight mode"
      : "Low power mode";
  $("#power").onclick = () => {
    const u = new URL(location);
    if (lite) u.searchParams.delete("lite");
    else u.searchParams.set("lite", "1");
    location.assign(u);
  };
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  if (!media.matches) {
    if (matchMedia("(pointer:fine)").matches)
      document.querySelectorAll("#find,#tour,#directory,.send").forEach((b) => {
        b.onpointermove = (e) => {
          const r = b.getBoundingClientRect();
          b.style.translate =
            (e.clientX - r.left - r.width / 2) * 0.13 +
            "px " +
            (e.clientY - r.top - r.height / 2) * 0.16 +
            "px";
        };
        b.onpointerleave = () => (b.style.translate = "");
      });
  }
  document.addEventListener("keydown", (e) => {
    if (
      e.key.toLowerCase() === "m" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !$("dialog[open]") &&
      !e.target.matches("input,textarea,select")
    )
      open();
  });
}
