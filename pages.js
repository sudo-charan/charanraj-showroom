import { loadContent, studyPath } from "./published.js";
import { element as el } from "./profile.js";
const main = document.querySelector("main");
const link = (name, url) => {
  const a = el("a", name, "line");
  a.href = url;
  return a;
};
const row = (...items) => {
  const d = el("div", "", "linksRow");
  d.append(...items);
  return d;
};
function section(title) {
  const s = el("section", "");
  s.append(el("h2", title));
  main.append(s);
  return s;
}
function share() {
  const b = el("button", "Copy link", "line");
  b.onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      b.textContent = "Copied";
    } catch {
      b.replaceWith(location.href);
    }
  };
  return b;
}
async function posts() {
  const slug = location.pathname.split("/")[2];
  document.title = "Technical blog · Charanraj M";
  let list;
  try {
    const r = await fetch("/api/blog", { cache: "no-store" });
    if (!r.ok) throw Error();
    list = await r.json();
  } catch {
    main.replaceChildren(
      el("p", "Articles are unavailable. Please reconnect and retry."),
      link("Retry", location.href),
    );
    return;
  }
  if (slug) {
    const p = list.find((p) => p.slug === slug);
    if (!p) {
      main.replaceChildren(el("h1", "Article unavailable"), link("All posts", "/blog"));
      return;
    }
    document.title = p.title + " · Charanraj M";
    const a = el("article", "", "prose");
    main.replaceChildren(a);
    a.append(link("All posts", "/blog"), el("h1", p.title), el("small", "Charanraj M · " + p.date));
    for (const text of p.body.split(/\n\s*\n/)) {
      const [first, ...rest] = text.split("\n");
      if (first.startsWith("## ")) {
        a.append(el("h2", first.slice(3)));
        if (rest.length) a.append(el("p", rest.join("\n")));
      } else a.append(el("p", text));
    }
    a.append(row(share(), link("Back to blog", "/blog")));
    return;
  }
  main.replaceChildren(el("small", "CHARANRAJ M  /  FIELD NOTES", "kicker"), el("h1", "Technical blog"));
  if (!list.length) main.append(el("p", "No articles published yet."));
  for (const p of list.sort((a, b) => b.date.localeCompare(a.date))) {
    const a = el("article", ""),
      h = el("h2", ""),
      url = "/blog/" + p.slug;
    const title = el("a", p.title);
    title.href = url;
    h.append(title);
    a.append(
      el("small", p.date),
      h,
      el("p", p.body.split("\n")[0].slice(0, 260)),
      link("Read article", url),
    );
    main.append(a);
  }
}
function details(name, content) {
  const d = el("details", "");
  d.append(el("summary", name), el("p", content));
  return d;
}
const systems = {
  guard: ["Prompt", "MCP input checks", "Local model", "Output checks"],
  studio: ["React storefront", "Bouquet builder", "WhatsApp order"],
  search: ["Browser", "Unsplash API", "Results grid", "Download"],
  study: ["Role selection", "React dashboard", "Firebase"],
  vibin: ["Expo app", "Supabase", "Activity chat"],
};
async function recruiter() {
  const { profile, experience, skills, projects } = await loadContent();
  document.title = profile.name + " · Recruiter overview";
  const resume = link("Download résumé", profile.resume);
  resume.download = "Charanraj-M.pdf";
  main.replaceChildren(
    el("small", "SOFTWARE ENGINEERING  /  INDIA", "kicker"),
    el("h1", profile.name),
    el("p", profile.availability, "byline"),
    el("p", "Preferred locations · Bengaluru, Remote, Pune and Mangaluru"),
    el("p", profile.education),
    row(
      resume,
      link("LinkedIn", "https://www.linkedin.com/in/charanrajm/"),
      link("Request interview", "#interview"),
      share(),
    ),
  );
  const exp = section("Experience & skills");
  [
    ...experience.map((e) => details(e.company, e.role + "\n" + e.detail)),
    ...skills.map((s) => details(s.group, s.items)),
  ].forEach((d) => exp.append(d));
  exp.querySelector("details").open = true;
  const work = section("Project architecture");
  projects.forEach((p) => {
    const d = details(p.name + " · " + p.category, p.solution);
    const flow = el("ol", "", "flow");
    flow.setAttribute("aria-label", "System flow");
    for (const item of Object.hasOwn(systems, p.id) ? systems[p.id] : p.tech.split("·"))
      flow.append(el("li", item));
    d.append(
      flow,
      el("small", p.tech),
      row(
        link("Case study", studyPath(p.id)),
        link("GitHub", "https://github.com/sudo-charan/" + p.repo),
      ),
    );
    work.append(d);
  });
  work.querySelector("details").open = true;
  const clips = section("Walkthroughs"),
    grid = el("div", "", "clipGrid");
  clips.append(grid);
  for (const [id, label] of [
    ["studio", "Amra’s Studio · Storefront"],
    ["tour", "Portfolio · Gallery navigation"],
  ]) {
    if (id === "studio" && !projects.some((p) => p.id === id)) continue;
    const video = el("video", "");
    video.controls = true;
    video.playsInline = true;
    video.preload = "none";
    video.src = "/assets/" + id + ".mp4";
    video.poster = "/assets/" + (id === "studio" ? "studio-screen" : "hall") + ".webp";
    const fig = el("figure", "");
    video.setAttribute("aria-label", label);
    fig.append(video, el("figcaption", label + " · Silent demo"));
    grid.append(fig);
  }
  const slot = section("Request an interview");
  slot.id = "interview";
  const input = el("input", "");
  input.type = "datetime-local";
  input.required = true;
  const label = el("label", "Preferred time in your time zone");
  label.append(input);
  const send = el("button", "Continue to contact form", "line");
  send.onclick = () => {
    if (!input.reportValidity()) return;
    const time = new Date(input.value);
    if (time <= new Date()) {
      input.setCustomValidity("Choose a future time.");
      input.reportValidity();
      return;
    }
    location.assign("/?interview=" + time.getTime() + "#contact");
  };
  input.oninput = () => input.setCustomValidity("");
  slot.append(
    el("p", "Suggest a time and include the role in your message. I’ll reply to confirm availability."),
    label,
    send,
  );
  if (location.hash === "#interview") slot.scrollIntoView();
}
if (location.pathname.startsWith("/blog")) await posts();
else await recruiter();
