import { element as el } from "./profile.js";
import { studyPath } from "./published.js";
const $ = (s) => document.querySelector(s);
const button = (name, act, cls = "") => {
  const b = el("button", name, cls);
  b.onclick = act;
  return b;
};
function panel(title, cls) {
  const body = $("#featureBody");
  body.replaceChildren();
  body.className = cls;
  $("#featureTitle").textContent = title;
  $("#feature").showModal();
  $("#feature").scrollTop = 0;
  return body;
}
function settings() {
  function apply() {
    const hour = new Date().getHours();
    const light = $("#light").value;
    document.body.dataset.light =
      light === "auto" ? (hour >= 7 && hour < 18 ? "day" : "night") : light;
    document.body.dataset.theme = $("#theme").value;
    window.dispatchEvent(new Event("museum-light"));
  }
  for (const key of ["theme", "light"]) {
    const select = $("#" + key);
    try {
      const value = localStorage.getItem(
        (document.body.id === "portfolio" ? "portfolio-" : "gallery-") + key,
      );
      if ([...select.options].some((o) => o.value === value)) select.value = value;
    } catch {}
    select.onchange = () => {
      apply();
      try {
        localStorage.setItem(
          (document.body.id === "portfolio" ? "portfolio-" : "gallery-") + key,
          select.value,
        );
      } catch {}
    };
  }
  apply();
  setInterval(() => {
    if ($("#light").value === "auto" && !document.hidden) apply();
  }, 60000);
}
function tour(projects, jump) {
  const guide = $("#guide"),
    pause = $("#pause");
  let index, timer, paused;
  function end() {
    clearTimeout(timer);
    guide.hidden = true;
  }
  function next() {
    if (index >= projects.length) {
      end();
      jump(projects.length);
      return;
    }
    if (!jump(index)) {
      end();
      return;
    }
    guide.firstElementChild.textContent =
      index + 1 + " / " + projects.length + " · " + projects[index].name;
    index++;
    timer = setTimeout(next, 5500);
  }
  pause.onclick = () => {
    paused = !paused;
    pause.textContent = paused ? "Resume" : "Pause";
    clearTimeout(timer);
    if (!paused) timer = setTimeout(next, 1800);
  };
  $("#stop").onclick = end;
  $("#tour").onclick = () => {
    end();
    index = 0;
    paused = false;
    pause.textContent = "Pause";
    if (document.body.classList.contains("recruiter")) $("#recruiter").click();
    guide.hidden = false;
    next();
    if (!guide.hidden) pause.focus({ preventScroll: true });
  };
  for (const type of ["wheel", "touchmove", "visibilitychange"])
    document.addEventListener(type, end, { passive: true });
  document.addEventListener(
    "click",
    (e) => {
      if (!e.target.closest("#guide,#tour")) end();
    },
    true,
  );
  document.addEventListener("keydown", (e) => {
    if (
      [
        "Escape",
        "ArrowLeft",
        "ArrowRight",
        "PageDown",
        "PageUp",
        "End",
        "Home",
        "ArrowDown",
        "ArrowUp",
      ].includes(e.key)
    )
      end();
  });
  new MutationObserver(() => {
    if ($("dialog[open]")) end();
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
}
function compare(projects) {
  const host = panel("Compare projects", "comparison");
  const columns = [0, 1].map((i) => {
    const col = el("div", ""),
      select = el("select", ""),
      details = el("div", "");
    select.setAttribute("aria-label", "Project " + (i + 1));
    projects.forEach((p) => select.add(new Option(p.name, p.id)));
    select.selectedIndex = i;
    col.append(select, details);
    host.append(col);
    select.onchange = update;
    return { select, details };
  });
  const caption = el("p", "");
  caption.setAttribute("aria-live", "polite");
  host.append(caption);
  function update() {
    const stacks = columns.map(({ select, details }, i) => {
      const p = projects[select.selectedIndex];
      for (const option of select.options)
        option.disabled = option.value === columns[1 - i].select.value;
      const technologies = p.tech.split(/[·,]/).map((s) => s.trim());
      const link = el("a", "Case study", "line");
      link.href = studyPath(p.id);
      const pic = new Image();
      pic.alt = "";
      pic.src = p.cover;
      details.replaceChildren(
        pic,
        el("small", p.category + " · " + p.status),
        ...technologies.map((t) => el("p", t)),
        link,
      );
      return technologies;
    });
    const shared = stacks[0].filter((t) =>
      stacks[1].some((v) => v.toLowerCase() === t.toLowerCase()),
    );
    caption.textContent = shared.length
      ? "Shared tools · " + shared.join(" · ")
      : "No shared technologies listed.";
  }
  update();
}
function journey({ profile, experience }) {
  const host = panel("My journey", "routeMap");
  const places = [
    ["Education", profile.education],
    ...experience.map((e) => [e.company, [e.role, e.detail].filter(Boolean).join(" · ")]),
  ];
  const route = el("div", "", "route"),
    info = el("div", "", "milestone");
  info.setAttribute("aria-live", "polite");
  host.append(route, info);
  const nodes = places.map(([label, detail], i) => {
    const b = button(String(i + 1).padStart(2, "0"), () => {
      nodes.forEach((n) => n.setAttribute("aria-pressed", String(n === b)));
      info.replaceChildren(el("h3", label), el("p", detail));
    });
    b.setAttribute("aria-label", label);
    b.title = label;
    route.append(b);
    return b;
  });
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg"),
    line = document.createElementNS(ns, "polyline");
  svg.setAttribute("aria-hidden", "true");
  svg.append(line);
  route.prepend(svg);
  const observer = new ResizeObserver(() => {
    line.setAttribute(
      "points",
      nodes
        .map((b) => [b.offsetLeft + b.offsetWidth / 2, b.offsetTop + b.offsetHeight / 2].join(","))
        .join(" "),
    );
  });
  observer.observe(route);
  $("#feature").addEventListener("close", () => observer.disconnect(), { once: true });
  nodes[0].click();
}
function card(profile) {
  const host = panel("Digital card", "digital");
  const img = new Image();
  img.src = "/assets/contact-qr.png";
  img.alt = "Scan to open the portfolio";
  const col = el("div", ""),
    link = el("a", "Save contact", "line");
  const clean = (s) => s.replace(/([\\;,])/g, "\\$1").replace(/[\r\n]+/g, " ");
  const file = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "FN:" + clean(profile.name),
    "N:;" + clean(profile.name) + ";;;",
    "TITLE:" + clean(profile.role),
    "URL:https://charanraj-showroom.vercel.app/",
    "URL:https://www.linkedin.com/in/charanrajm/",
    "URL:https://github.com/sudo-charan",
    "END:VCARD",
    "",
  ].join("\r\n");
  link.download = "Charanraj-M.vcf";
  link.href = URL.createObjectURL(new Blob([file], { type: "text/vcard;charset=utf-8" }));
  $("#feature").addEventListener("close", () => URL.revokeObjectURL(link.href), { once: true });
  col.append(el("h3", profile.name), el("p", profile.role), link);
  host.append(img, col);
}
async function activity() {
  const get = async (name) => {
    try {
      const res = await fetch("/api/" + name, { signal: AbortSignal.timeout(7000) });
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  };
  const [days, repos] = await Promise.all([get("activity"), get("repos")]);
  const sum = (k) => repos.reduce((total, p) => total + (p[k] || 0), 0);
  $("#stats").textContent = repos.length
    ? repos.length + " public repos · " + sum("stars") + " stars · " + sum("forks") + " forks"
    : "See public repositories on GitHub.";
  if (!days.length) {
    $("#legend").textContent = "Contribution data unavailable. View activity on GitHub.";
    return;
  }
  const graph = $("#calendar");
  for (const [date, level] of days) {
    const cell = el("span", "");
    cell.dataset.level = level;
    cell.title = date + " · Activity " + level + "/4";
    graph.append(cell);
  }
  $("#legend").textContent =
    days.filter((d) => d[1] > 0).length +
    " active days in the last " +
    days.length +
    " days · Dark to gold shows contribution intensity.";
}
export function features(data, jump) {
  const { projects, profile } = data;
  settings();
  tour(projects, jump);
  const watcher = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        watcher.disconnect();
        activity();
      }
    },
    { rootMargin: "450px" },
  );
  watcher.observe($("#activity"));
  const path = button("Explore my journey", () => journey(data), "line");
  $("#education").append(path);
  $("#compare").hidden = projects.length < 2;
  $("#compare").onclick = () => compare(projects);
  $("#card").onclick = () => card(profile);
  const palette = $("#palette"),
    search = $("#query"),
    results = $("#results");
  const actions = [
    ["Portfolio directory and display options", () => $("#directory").click()],
    ["3D gallery", () => location.assign("/showroom")],
    ["Walk the museum", () => location.assign("/museum")],
    ["Technical blog", () => location.assign("/blog")],
    ["Recruiter page", () => location.assign("/recruiter")],
    ["Guided tour", () => $("#tour").click()],
    ...(projects.length > 1 ? [["Compare projects", () => compare(projects)]] : []),
    ["Digital card", () => card(profile)],
    ["Explore my journey", () => journey(data)],
    ["View résumé", () => $(".resume").click()],
    [
      "GitHub activity",
      () => {
        if (document.body.classList.contains("recruiter")) $("#recruiter").click();
        $("#activity").scrollIntoView();
      },
    ],
    ...projects.map((p) => [
      p.name + " · Case study",
      () => location.assign(studyPath(p.id)),
      p.tech,
    ]),
    ["About me", () => $("#about").scrollIntoView()],
    ["Contact", () => $("#contact").scrollIntoView()],
    ["Ask Charan", () => $("#askButton").click()],
    ["Terminal", () => $("#consoleButton").click()],
  ];
  let cursor;
  function highlight() {
    [...results.children].forEach((b, i) => b.classList.toggle("chosen", i === cursor));
    results.children[cursor]?.scrollIntoView({ block: "nearest" });
  }
  function filter() {
    const query = search.value.trim().toLowerCase();
    results.replaceChildren();
    cursor = 0;
    for (const [name, act, tech = ""] of actions) {
      if (!(name + " " + tech).toLowerCase().includes(query)) continue;
      results.append(
        button(name, () => {
          palette.close();
          act();
        }),
      );
    }
    if (!results.childElementCount) results.textContent = "No matching commands.";
    highlight();
  }
  search.oninput = filter;
  search.onkeydown = (e) => {
    const count = results.childElementCount;
    if (!count) return;
    if (e.key === "Enter") {
      e.preventDefault();
      results.children[cursor].click();
    }
    if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      cursor = (cursor + (e.key === "ArrowDown" ? 1 : -1) + count) % count;
      highlight();
    }
  };
  $("#find").onclick = () => {
    palette.showModal();
    search.value = "";
    filter();
    search.focus();
  };
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (palette.open) palette.close();
      else if (!$("dialog[open]")) $("#find").click();
    }
  });
}
