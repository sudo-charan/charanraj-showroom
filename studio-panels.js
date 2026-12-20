import { element as el } from "./profile.js";
export function insights(panel, stats, data, messages) {
  const days = Object.values(stats),
    tot = (k) => days.reduce((n, d) => n + (d[k] || 0), 0);
  const grid = el("div", "", "numbers");
  for (const [k, v] of [
    ["Sessions", tot("visit")],
    ["Page views", tot("view")],
    ["Résumé clicks", tot("download")],
    ["Unread", messages.filter((m) => !m.read && !m.archived).length],
  ]) {
    const cell = el("div", "");
    cell.append(el("small", k), el("strong", v));
    grid.append(cell);
  }
  panel.append(el("h2", "Last 30 days"), grid, el("h3", "Daily page views"));
  const chart = el("div", "", "bars"),
    max = Math.max(1, ...days.map((d) => d.view || 0));
  for (let i = 29; i >= 0; i--) {
    const date = new Date(Date.now() - 86400000 * i).toISOString().slice(0, 10),
      v = stats[date]?.view || 0,
      b = el("i", "");
    b.style.height = Math.max(2, (v / max) * 100) + "%";
    b.title = date + " · " + v + " views";
    chart.append(b);
  }
  panel.append(
    chart,
    el("p", days.length ? "Oldest to newest · UTC" : "No visitor activity recorded yet."),
    el("h3", "Project opens"),
  );
  for (const p of [...data.projects].sort((a, b) => tot("project-" + b.id) - tot("project-" + a.id))) {
    const row = el("div", "", "report");
    row.append(el("strong", p.name), el("span", tot("project-" + p.id)));
    panel.append(row);
  }
  panel.append(el("h3", "Average visitor performance"));
  for (const k of ["LCP", "INP", "CLS"]) {
    const items = days.map((d) => d[k]).filter(Boolean),
      sum = (key) => items.reduce((s, d) => s + d[key], 0);
    panel.append(
      el(
        "p",
        k +
          " · " +
          (sum("n")
            ? (sum("total") / sum("n")).toFixed(k === "CLS" ? 3 : 0) +
              (k === "CLS" ? "" : " ms") +
              " from " +
              sum("n") +
              " samples"
            : "Awaiting measurements"),
      ),
    );
  }
}
export function changes(a, b) {
  const list = el("details", ""),
    out = [];
  function visit(left, right, key) {
    if (left === right) return;
    if (left && right && typeof left === "object" && typeof right === "object") {
      for (const name of new Set([...Object.keys(left), ...Object.keys(right)]))
        visit(left[name], right[name], [key, name].filter(Boolean).join(" / "));
    } else
      out.push(
        el(
          "p",
          key +
            "\nCurrent · " +
            JSON.stringify(left ?? "—") +
            "\nBackup · " +
            JSON.stringify(right ?? "—"),
        ),
      );
  }
  visit(a, b, "");
  list.append(el("summary", "Compare · " + out.length + " differences"), ...out);
  return list;
}
export function preview(container, data) {
  container.replaceChildren(
    el("small", data.profile.availability),
    el("h2", data.profile.name),
    el("p", data.profile.role),
    el("p", data.profile.bio),
  );
  for (const p of data.projects) {
    const card = el("article", "");
    const image = new Image();
    image.alt = p.name;
    if (/^\/(assets\/|api\/media\?)/.test(p.cover)) image.src = p.cover;
    card.append(image, el("h3", p.name), el("p", p.description), el("small", p.tech));
    container.append(card);
  }
  for (const item of [...data.experience, ...data.skills, ...data.certificates])
    container.append(
      el("h3", item.company || item.group || item.title),
      el("p", item.items || [item.role, item.detail].filter(Boolean).join(" · ")),
    );
  container.append(el("p", data.profile.education));
}
