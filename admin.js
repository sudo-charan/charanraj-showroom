import { insights, changes, preview } from "./studio-panels.js";
import { element as el } from "./profile.js";
import { defaults } from "./content.js";
const $ = (s) => document.querySelector(s);
let key = "",
  data,
  version,
  messages,
  tab = "overview",
  dirty = false,
  pending = 0;
let session = "",
  twoFactor = false,
  historyRows = [],
  blog,
  blogDirty = false;
const tabs = [
  "overview",
  "projects",
  "profile",
  "media",
  "seo",
  "experience",
  "skills",
  "certificates",
  "inbox",
  "blog",
  "security",
];
const labels = {
  video: "Silent preview · H.264 MP4 up to 2.2 MB",
  seo: "SEO",
  id: "Project ID",
  repo: "GitHub repository name",
  demo: "Demo URL",
  assistant: "Extra public facts for Ask Charan",
  resume: "Résumé",
  bio: "About me",
  tech: "Technologies",
};
const label = (s) => labels[s] || s[0].toUpperCase() + s.slice(1);
function notify(s) {
  $("#notice").textContent = s;
}
function change(value = true) {
  if (!$("#draft").hidden) preview($("#draft"), data);
  dirty = value;
  $("#changes").textContent = value ? "Unpublished edits" : "Up to date";
}
function button(title, handler, cls = "") {
  const b = el("button", title, cls);
  b.onclick = handler;
  return b;
}
async function api(body, code = "") {
  const res = await fetch("/api/admin", {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: {
      "X-Studio-Session": session,
      "X-Studio-Code": code,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  session = res.headers.get("X-Studio-Session") || session;
  const json = await res.json();
  if (!res.ok) throw Error(json.error || "Request failed");
  return json;
}
$("#login").onsubmit = async (event) => {
  event.preventDefault();
  key = event.target.elements.key.value.trim();
  const code = event.target.elements.otp.value.trim();
  event.target.reset();
  try {
    notify("Opening studio…");
    ({
      data,
      version,
      messages,
      twoFactor,
      history: historyRows = [],
    } = await api(undefined, code));
    $("#login").hidden = true;
    $("#dashboard").hidden = false;
    change(false);
    notify("");
    draw();
  } catch (e) {
    key = "";
    notify(e.message);
  }
};
window.addEventListener("beforeunload", (e) => {
  if (dirty || blogDirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
$("#logout").onclick = async () => {
  if ((dirty || blogDirty) && !confirm("Discard unpublished changes?")) return;
  try {
    await api({ action: "logout" });
  } catch {}
  key = "";
  blogDirty = dirty = false;
  location.reload();
};
$("#save").onclick = async () => {
  if (pending) return notify("Wait for files to finish uploading.");
  $("#dashboard").inert = true;
  try {
    notify("Publishing…");
    ({ data, version } = await api({ action: "publish", data, version }));
    change(false);
    draw();
    notify("Published. Allow up to 90 seconds for cached pages to refresh.");
  } catch (e) {
    notify(e.message);
  } finally {
    $("#dashboard").inert = false;
  }
};
function attachment(field, record) {
  const block = el("div", "", "upload"),
    labelNode = el("label", label(field)),
    input = el("input", "");
  input.type = "file";
  input.accept =
    field === "video"
      ? ".mp4"
      : field === "resume"
        ? ".pdf"
        : field === "file"
          ? ".pdf,.jpg,.jpeg,.webp,.png"
          : ".jpg,.jpeg,.webp,.png";
  labelNode.append(input);
  block.append(labelNode);
  if (record[field]) {
    const link = el("a", "View current file", "line");
    link.href = record[field];
    link.target = "_blank";
    link.rel = "noopener";
    block.append(link);
    if (["portrait", "screenshot", "video"].includes(field))
      block.append(
        button("Clear", () => {
          record[field] = "";
          change();
          draw();
        }),
      );
  }
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    if (field === "video" && (file.size > 2200000 || !/\.mp4$/i.test(file.name)))
      return notify("Choose an MP4 under 2.2 MB.");
    if (file.size > 12000000) return notify("Choose a file smaller than 12 MB.");
    pending++;
    input.disabled = true;
    try {
      notify("Uploading…");
      const base64 = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onerror = reject;
        r.onload = () => resolve(r.result.split(",")[1]);
        if (file.type.startsWith("image/"))
          compress(file)
            .then((blob) => r.readAsDataURL(blob))
            .catch(reject);
        else r.readAsDataURL(file);
      });
      const result = await api({ action: "upload", data: base64 });
      record[field] = result.file;
      change();
      draw();
      notify("Upload complete. Publish when ready.");
    } catch (e) {
      notify(e.message);
    } finally {
      pending--;
      input.disabled = false;
    }
  };
  return block;
}
function editor(record, index) {
  const card = el("article", "");
  card.append(
    el("h3", record.name || record.company || record.group || record.title || label(tab)),
  );
  for (const field of Object.keys(record)) {
    if (["video", "portrait", "cover", "screenshot", "file", "resume"].includes(field)) {
      card.append(attachment(field, record));
      continue;
    }
    const row = el("label", label(field));
    const long = ["description", "problem", "solution", "bio", "assistant"].includes(field);
    const input = el(long ? "textarea" : "input", "");
    if (long) input.rows = 4;
    input.value = record[field];
    input.maxLength = long ? 1300 : 190;
    input.oninput = () => {
      record[field] = input.value;
      change();
    };
    row.append(input);
    card.append(row);
  }
  if (tab === "projects" && !("video" in record)) card.append(attachment("video", record));
  if (tab !== "profile") {
    const list = data[tab];
    const handle = card.querySelector("h3");
    handle.draggable = true;
    handle.title = "Drag to reorder";
    handle.ondragstart = (e) => e.dataTransfer.setData("application/x-exhibit", String(index));
    card.ondragover = (e) => e.preventDefault();
    card.ondrop = (e) => {
      e.preventDefault();
      const from = e.dataTransfer.getData("application/x-exhibit");
      if (!/^\d+$/.test(from) || +from >= list.length) return;
      list.splice(index, 0, list.splice(+from, 1)[0]);
      change();
      draw();
    };
    if (index < list.length - 1)
      card.append(
        button("Move down", () => {
          list.splice(index + 1, 0, list.splice(index, 1)[0]);
          change();
          draw();
        }),
      );

    if (index)
      card.append(
        button("Move up", () => {
          list.splice(index - 1, 0, list.splice(index, 1)[0]);
          change();
          draw();
        }),
      );
    card.append(
      button(
        "Remove entry",
        () => {
          if (confirm("Remove this entry from your draft?")) {
            list.splice(index, 1);
            change();
            draw();
          }
        },
        "danger",
      ),
    );
  }
  return card;
}
function draw() {
  const panel = $("#editor");
  panel.replaceChildren();
  $("#tabs").replaceChildren(
    ...tabs.map((t) => {
      const b = button(label(t) + (t === "inbox" ? " (" + messages.length + ")" : ""), () => {
        tab = t;
        notify("");
        draw();
      });
      b.setAttribute("aria-current", String(t === tab));
      return b;
    }),
  );
  $("#save").hidden = ["blog", "overview", "media", "security", "inbox"].includes(tab);
  $("#peek").hidden = $("#save").hidden;
  if ($("#save").hidden) $("#draft").hidden = true;
  $("#peek").textContent = $("#draft").hidden ? "Preview" : "Close preview";
  if (!$("#draft").hidden) preview($("#draft"), data);
  if (tab === "overview") {
    const warning = historyRows.filter((r) => r.action.startsWith("Alert")).slice(0, 3);
    if (warning.length)
      panel.append(
        el("h3", "Recent security alerts"),
        ...warning.map((r) => el("p", new Date(r.time).toLocaleString() + " · " + r.action)),
      );
    return api({ action: "analytics" })
      .then((stats) => {
        if (tab === "overview") insights(panel, stats, data, messages);
      })
      .catch((e) => notify(e.message));
  }
  if (tab === "media") return library(panel).catch((e) => notify(e.message));
  if (tab === "seo") return metadata(panel);

  $("#changes").textContent =
    tab === "blog"
      ? blogDirty
        ? "Unsaved articles"
        : "Blog"
      : dirty
        ? "Unpublished edits"
        : "Up to date";
  if (tab === "blog") return showBlog(panel).catch((e) => notify(e.message));
  if (tab === "security") return security(panel);
  if (tab === "inbox") {
    panel.append(
      button("Refresh inbox", async () => {
        try {
          messages = (await api()).messages;
          draw();
        } catch (e) {
          notify(e.message);
        }
      }),
    );
    panel.append(
      button(archived ? "Show inbox" : "Show archive", () => {
        archived = !archived;
        draw();
      }),
    );
    const visible = messages.filter((m) => !!m.archived === archived);
    if (!visible.length) panel.append(el("p", "No messages here."));
    for (const m of visible) {
      const item = el("article", "");
      item.append(
        el("small", new Date(m.created).toLocaleString()),
        el("h3", m.name),
        el("p", m.email),
        el("p", m.message),
      );
      const reply = el("a", "Reply by email", "line");
      reply.href = "mailto:" + encodeURIComponent(m.email).replace("%40", "@");
      item.append(reply);
      for (const mode of [m.read ? "unread" : "read", m.archived ? "restore" : "archive"])
        item.append(
          task(["read", "unread"].includes(mode) ? "Mark " + mode : label(mode), async () => {
            messages = (await api({ action: "message", data: { id: m.id, mode } })).messages;
            draw();
          }),
        );
      item.append(
        button(
          "Delete message",
          async () => {
            if (!confirm("Permanently delete this message?")) return;
            try {
              ({ messages } = await api({ action: "remove", data: m.id }));
              draw();
            } catch (e) {
              notify(e.message);
            }
          },
          "danger",
        ),
      );
      panel.append(item);
    }
    return;
  }
  if (tab === "profile") return panel.append(editor(data.profile));
  if (tab === "projects") {
    const controls = el("section", "", "direction");
    controls.append(
      el("h3", "Gallery direction"),
      el(
        "p",
        "Screenshots take priority over frame artwork. Clear a screenshot to use the cover. Open Preview to see draft changes.",
      ),
    );
    for (const [key, values] of Object.entries({
      light: ["classic", "soft", "bright"],
      motion: ["classic", "gentle", "still"],
    })) {
      const row = el("label", key === "light" ? "Spotlight" : "Frame motion"),
        select = el("select", "");
      for (const value of values) select.add(new Option(label(value), value));
      select.value = data.gallery?.[key] || "classic";
      select.onchange = () => {
        data.gallery = {
          light: "classic",
          motion: "classic",
          ...data.gallery,
          [key]: select.value,
        };
        change();
      };
      row.append(select);
      controls.append(row);
    }
    panel.append(controls);
  }
  const list = data[tab];
  const add = button(
    "Add entry",
    () => {
      const fields = defaults[tab][0] || { title: "", file: "" };
      const record = Object.fromEntries(Object.keys(fields).map((k) => [k, ""]));
      if (tab === "projects") record.cover = "/assets/study.webp";
      list.push(record);
      change();
      draw();
      panel.lastChild.scrollIntoView();
    },
    "line",
  );
  panel.append(add, ...list.map(editor));
}
function task(label, fn) {
  return button(
    label,
    async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      try {
        await fn();
      } catch (e) {
        notify(e.message);
      } finally {
        b.disabled = false;
      }
    },
    "line",
  );
}
function security(panel) {
  panel.append(el("h3", "Account protection"));
  if (twoFactor)
    panel.append(el("p", "Two-factor authentication is active. Sign in again after 30 minutes."));
  else
    panel.append(
      task("Set up two-factor authentication", async () => {
        const { seed, uri } = await api({ action: "begin" });
        const qr = el("canvas", ""),
          code = el("input", "");
        code.inputMode = "numeric";
        code.maxLength = 6;
        code.placeholder = "Six-digit code";
        code.setAttribute("aria-label", "Confirm authenticator code");
        const { default: QR } = await import("qrcode");
        await QR.toCanvas(qr, uri, { width: 210 });
        if (tab !== "security") return;
        panel.replaceChildren(
          el("h3", "Scan with your authenticator app"),
          qr,
          el("p", "Manual key · " + seed),
          el(
            "p",
            "Store a copy of this key in a private password manager for recovery before confirming. Setup expires in ten minutes.",
          ),
          code,
          task("Confirm and enable", async () => {
            await api({ action: "confirm" }, code.value.trim());
            twoFactor = true;
            draw();
            notify("Two-factor authentication enabled.");
          }),
        );
      }),
    );
  if (twoFactor) {
    const code = el("input", "");
    code.placeholder = "Fresh authenticator code";
    code.maxLength = 6;
    code.autocomplete = "one-time-code";
    const result = el("pre", "");
    panel.append(
      code,
      task("Replace recovery codes", async () => {
        if (!confirm("Replace all previous recovery codes?")) return;
        const { codes } = await api({ action: "recovery" }, code.value.trim());
        code.value = "";
        result.textContent = "Save these once. Each works for one sign-in.\n" + codes.join("\n");
      }),
      result,
    );
  }
  const password = el("input", "");
  password.type = "password";
  password.placeholder = "Backup password · 16 or more characters";
  password.autocomplete = "new-password";
  panel.append(
    el("h3", "Independent backup"),
    el(
      "p",
      "Download the current portfolio draft, articles and linked uploads. Keep your password separately.",
    ),
    password,
    task("Download encrypted ZIP", async () => {
      const { archive } = await import("./archive.js");
      await archive(password.value, data, (blog || (await api({ action: "blog" }))).data);
      password.value = "";
    }),
  );
  panel.append(el("h3", "Backups"));
  for (const key of ["portfolio", "articles"])
    panel.append(
      task("View " + key + " backups", async () => {
        const entries = await api({ action: "backups", data: key });
        if (tab !== "security") return;
        const box = el("article", "");
        panel.prepend(box);
        box.append(el("h3", key + " · " + entries.length + " restore points"));
        if (key === "articles") blog ??= await api({ action: "blog" });
        entries.forEach((entry) =>
          box.append(
            changes(key === "articles" ? blog.data : data, entry.data),
            task("Load draft · " + new Date(entry.time).toLocaleString(), async () => {
              if (!confirm("Replace the current draft? Review it before saving.")) return;
              if (key === "portfolio") {
                data = structuredClone(entry.data);
                change();
                tab = "overview";
              } else {
                blog ??= await api({ action: "blog" });
                blog.data = structuredClone(entry.data);
                blogDirty = true;
                tab = "blog";
              }
              draw();
            }),
          ),
        );
      }),
    );
  panel.append(
    el("h3", "Activity at sign-in"),
    ...historyRows.map((r) => el("p", new Date(r.time).toLocaleString() + " · " + r.action)),
  );
}
async function showBlog(panel) {
  blog ??= await api({ action: "blog" });
  if (tab !== "blog") return;
  const mark = () => {
    blogDirty = true;
    $("#changes").textContent = "Unsaved articles";
  };
  panel.replaceChildren(
    el(
      "p",
      "Save articles keeps drafts private. Check Published to show an article on the blog. Start a heading with ## and separate paragraphs with blank lines.",
    ),
    button("New article", () => {
      blog.data.unshift({
        title: "",
        slug: "",
        date: new Date().toISOString().slice(0, 10),
        body: "",
        published: false,
      });
      mark();
      draw();
    }),
    task("Save articles", async () => {
      $("#dashboard").inert = true;
      try {
        blog = await api({ action: "saveBlog", ...blog });
        blogDirty = false;
        draw();
        notify("Saved. Public updates may take 30 seconds.");
      } finally {
        $("#dashboard").inert = false;
      }
    }),
  );
  const link = el("a", "Open blog", "line");
  link.href = "/blog";
  link.target = "_blank";
  link.rel = "noopener";
  panel.append(link);
  blog.data.forEach((post, i) => {
    const card = el("article", "");
    for (const key of ["title", "slug", "date", "body", "published"]) {
      const labelNode = el("label", label(key)),
        input = el(key === "body" ? "textarea" : "input", "");
      if (key === "published") {
        input.type = "checkbox";
        input.checked = post[key];
      } else {
        input.value = post[key];
        input.maxLength = key === "body" ? 16000 : key === "title" ? 140 : 70;
        if (key === "body") input.rows = 10;
        if (key === "date") input.type = "date";
      }
      input.oninput = () => {
        post[key] = key === "published" ? input.checked : input.value;
        mark();
      };
      labelNode.append(input);
      card.append(labelNode);
    }
    const body = card.querySelector("textarea"),
      output = el("div", "", "postPreview");
    const refresh = () =>
      import("./markdown.js").then((m) => output.replaceChildren(m.markdown(body.value)));
    for (const [name, prefix, suffix] of [
      ["Heading", "## ", ""],
      ["Bold", "**", "**"],
      ["Italic", "*", "*"],
      ["Code", "`", "`"],
      ["List", "- ", ""],
    ])
      card.append(
        button(name, () => {
          body.setRangeText(
            prefix + (body.value.slice(body.selectionStart, body.selectionEnd) || "Text") + suffix,
            body.selectionStart,
            body.selectionEnd,
            "end",
          );
          body.focus();
          body.dispatchEvent(new Event("input"));
        }),
      );
    body.addEventListener("input", refresh);
    refresh();
    card.append(output);
    card.append(
      button(
        "Remove article",
        () => {
          if (confirm("Remove this article from the draft list?")) {
            blog.data.splice(i, 1);
            mark();
            draw();
          }
        },
        "danger",
      ),
    );
    panel.append(card);
  });
}
let archived = false,
  light = false;
function theme() {
  document.body.classList.toggle("day", light);
  $("#themeToggle").textContent = light ? "Dark theme" : "Light theme";
}
try {
  light = localStorage.studioTheme === "day";
} catch {}
theme();
$("#themeToggle").onclick = () => {
  light = !light;
  theme();
  try {
    localStorage.studioTheme = light ? "day" : "night";
  } catch {}
};
$("#peek").onclick = () => {
  $("#draft").hidden = !$("#draft").hidden;
  draw();
  if (!$("#draft").hidden) $("#draft").scrollIntoView({ block: "nearest" });
};
async function compress(file) {
  const image = await createImageBitmap(file);
  const ratio = Math.min(1, 1920 / Math.max(image.width, image.height));
  const c = document.createElement("canvas");
  c.width = Math.round(image.width * ratio);
  c.height = Math.round(image.height * ratio);
  c.getContext("2d").drawImage(image, 0, 0, c.width, c.height);
  image.close();
  return new Promise((resolve, reject) =>
    c.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error("Unable to resize image"))),
      "image/webp",
      0.88,
    ),
  );
}
async function library(panel) {
  const items = await api({ action: "library" });
  if (tab !== "media") return;
  panel.append(
    el("h2", "Media library"),
    el(
      "p",
      "Upload from any image or document field. Only unreferenced files older than 24 hours are eligible for removal.",
    ),
  );
  const grid = el("div", "", "library");
  panel.append(grid);
  for (const item of items) {
    const card = el("article", ""),
      a = el("a", "Open file", "line");
    a.href = item.url;
    a.target = "_blank";
    a.rel = "noopener";
    if (!/\.(pdf|mp4)$/.test(item.url)) {
      const img = new Image();
      img.src = item.url;
      img.loading = "lazy";
      img.alt = "Gallery upload";
      card.append(img);
    }
    const used = item.used || JSON.stringify(data).includes(item.url);
    card.append(
      a,
      el("p", (used ? "In use" : "Unused") + " · " + Math.ceil(item.size / 1024) + " KB"),
    );
    if (!used && Date.now() - Date.parse(item.created) > 86400000)
      card.append(
        task("Remove unused file", async () => {
          if (!confirm("Permanently delete this upload?")) return;
          await api({ action: "cleanup", data: item.url });
          draw();
        }),
      );
    grid.append(card);
  }
}
function metadata(panel) {
  data.seo ??= {};
  panel.append(
    el("h2", "Search previews"),
    el(
      "p",
      "Use an optional title and description for each page. Static previews refresh on deployment.",
    ),
  );
  for (const [key, title] of [
    ["home", "Gallery"],
    ["blog", "Blog"],
    ["recruiter", "Recruiter"],
    ["museum", "Museum"],
    ...data.projects.map((p) => ["project-" + p.id, p.name]),
  ]) {
    const box = el("article", "");
    box.append(el("h3", title));
    for (const field of ["title", "description"]) {
      const input = el("input", ""),
        row = el("label", label(field));
      input.maxLength = field === "title" ? 80 : 175;
      input.value = data.seo[key]?.[field] || "";
      input.oninput = () => {
        data.seo[key] ??= { title: "", description: "" };
        data.seo[key][field] = input.value;
        change();
      };
      row.append(input);
      box.append(row);
    }
    panel.append(box);
  }
}
