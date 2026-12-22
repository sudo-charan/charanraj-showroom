import { record } from "./metrics.js";
import { studyPath } from "./published.js";
const $ = (s) => document.querySelector(s);
export function projectDialog(projects) {
  const count = projects.length,
    dialog = $("#project"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  dialog.addEventListener("close", () => $("#previewClip").replaceChildren());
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

  return { showDetail, artwork };
}
