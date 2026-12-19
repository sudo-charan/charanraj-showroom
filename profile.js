export function element(tag, text, cls = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
}
export function populate({ profile, experience, certificates, skills }) {
  const find = (s) => document.querySelector(s);
  find("h1").textContent = profile.name;
  find(".intro p").textContent = profile.role;
  document.querySelectorAll(".resume").forEach((a) => (a.href = profile.resume));
  if (profile.portrait) {
    const image = find("#portrait");
    image.src = profile.portrait;
    image.hidden = false;
    image.loading = "lazy";
  }
  const bio = find(".bio");
  bio.replaceChildren(
    element("p", profile.availability, "availability"),
    element("p", profile.bio),
    element("h3", "Education"),
    element("p", profile.education),
    element("h3", "Experience"),
  );
  function row(title, text) {
    const line = element("div", "", "row");
    line.append(element("span", title), element("span", text));
    bio.append(line);
    return line;
  }
  experience.forEach((item) => {
    const line = row(item.company, item.role);
    line.lastChild.append(element("small", item.detail));
  });
  bio.append(element("h3", "Tools & languages"));
  skills.forEach((item) => row(item.group, item.items));
  if (certificates.length) {
    bio.append(element("h3", "Certificates"));
    for (const { title, file } of certificates) {
      const a = element("a", title, "line");
      a.href = file;
      a.target = "_blank";
      a.rel = "noopener";
      bio.append(a, document.createElement("br"));
    }
  }
}
