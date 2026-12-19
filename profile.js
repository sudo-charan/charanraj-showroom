export function element(tag, text, cls = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
}
const $ = (s) => document.querySelector(s);
const el = element;
function panel(title, id) {
  const s = el("section", "");
  s.id = id;
  s.append(el("h3", title));
  $(".bio").append(s);
  return s;
}
function medal(label) {
  const mark = el("span", label, "seal");
  mark.setAttribute("aria-hidden", "true");
  return mark;
}
export function populate({ profile, experience, certificates, skills }) {
  $("h1").textContent = profile.name;
  $(".intro p").textContent = profile.role;
  document.querySelectorAll(".resume").forEach((a) => (a.href = profile.resume));
  const initials = profile.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
  if (profile.portrait) {
    const image = $("#portrait");
    image.src = profile.portrait;
    image.hidden = false;
    image.loading = "lazy";
    image.alt = profile.name;
  } else {
    const badge = el("div", "", "insignia");
    badge.append(medal(initials));
    $("#portrait").before(badge);
  }
  $(".identity h2").after(el("p", profile.availability, "availability"));
  const biography = $(".bio");
  biography.replaceChildren(el("p", profile.bio, "story"));
  const career = panel("Experience", "experience"),
    honors = [];
  for (const [i, job] of experience.entries()) {
    const line = el("details", "", "position"),
      summary = el("summary", "");
    const copy = el("span", "");
    copy.append(el("strong", job.company), el("span", job.role));
    const initials = job.company
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("");
    summary.append(el("span", initials, "monogram"), copy);
    line.append(summary, el("p", job.detail || job.role));
    line.open = i === 0;
    career.append(line);
    const award = job.detail.split("·").find((d) => /best intern|best performer/i.test(d));
    if (award) honors.push({ title: award.trim(), issuer: job.company });
  }
  const school = panel("Education", "education");
  const [degree, ...year] = profile.education.split("·");
  school.append(el("p", degree.trim()));
  if (year.length) school.append(el("small", year.join("·"), "gold"));
  const kit = panel("Tools & languages", "skills");
  skills.forEach((group) => {
    const section = el("div", "", "stack"),
      list = el("ul", "", "technologies");
    group.items.split(",").forEach((name) => list.append(el("li", name.trim())));
    section.append(el("h4", group.group), list);
    kit.append(section);
  });
  import("./skills.js").then((m) => m.decorate()).catch(() => {});
  if (honors.length || certificates.length) {
    const gallery = panel("Recognition", "recognition"),
      grid = el("div", "", "honors");
    [...honors, ...certificates].forEach(({ title, issuer, file }) => {
      const entry = el("button", "");
      entry.append(
        medal(file ? "C" : title === "Best Intern" ? "BI" : "BP"),
        el("strong", title),
        el("small", issuer || "View certificate"),
      );
      entry.onclick = () => preview(title, file, issuer);
      grid.append(entry);
    });
    gallery.append(grid);
  }
  $(".resume").onclick = (e) => {
    e.preventDefault();
    preview(profile.name + " · Résumé", profile.resume);
  };
}

let edition = 0,
  release;
export async function preview(title, file, issuer) {
  const dialog = $("#documentViewer"),
    host = $("#paper"),
    action = $("#documentLink");
  $("#documentHeading").textContent = title;
  host.replaceChildren();
  action.hidden = !file;
  if (file) {
    action.href = file;
    action.textContent = file.endsWith(".pdf") ? "Open PDF in new tab" : "Open image in new tab";
  }
  dialog.showModal();
  const id = ++edition;
  dialog.onclose = () => {
    edition++;
    release?.();
    release = null;
    host.replaceChildren();
  };
  if (!file) {
    host.append(medal("CR"), el("h3", title), el("p", issuer));
    return;
  }
  if (!file.endsWith(".pdf")) {
    const img = new Image();
    img.alt = title;
    img.src = file;
    host.append(img);
    return;
  }
  host.textContent = "Opening document…";
  try {
    const { renderPDF } = await import("./reader.js");
    if (id !== edition) return;
    release = await renderPDF(host, file, () => id === edition);
  } catch {
    if (id === edition) host.textContent = "Preview unavailable. Open the original PDF below.";
  }
}
