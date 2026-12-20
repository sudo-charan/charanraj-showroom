import { element as el } from "./profile.js";
import { defaults } from "./content.js";
const $ = (s) => document.querySelector(s);
let key = "",
  data,
  version,
  messages,
  tab = "profile",
  dirty = false,
  pending = 0;
let session = "",
  twoFactor = false,
  historyRows = [],
  blog,
  blogDirty = false;
const tabs = [
  "profile",
  "projects",
  "experience",
  "skills",
  "certificates",
  "inbox",
  "blog",
  "security",
];
const labels = {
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
    ({ data, version, messages, twoFactor, history: historyRows = [] } = await api(undefined, code));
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
    field === "resume"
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
    if (["portrait", "screenshot"].includes(field))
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
    if (file.size > 2200000) return notify("Choose a file smaller than 2.2 MB.");
    pending++;
    input.disabled = true;
    try {
      notify("Uploading…");
      const base64 = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onerror = reject;
        r.onload = () => resolve(r.result.split(",")[1]);
        r.readAsDataURL(file);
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
  card.append(el("h3", record.name || record.company || record.group || record.title || label(tab)));
  for (const field of Object.keys(record)) {
    if (["portrait", "cover", "screenshot", "file", "resume"].includes(field)) {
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
  if (tab !== "profile") {
    const list = data[tab];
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
  $("#save").hidden = ["blog", "security", "inbox"].includes(tab);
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
    if (!messages.length) panel.append(el("p", "No messages yet."));
    for (const m of messages) {
      const item = el("article", "");
      item.append(
        el("small", new Date(m.created).toLocaleString()),
        el("h3", m.name),
        el("p", m.email),
        el("p", m.message),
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
  panel.append(el("h3", "Backups"));
  for (const key of ["portfolio", "articles"])
    panel.append(
      task("View " + key + " backups", async () => {
        const entries = await api({ action: "backups", data: key });
        if (tab !== "security") return;
        const box = el("article", "");
        panel.prepend(box);
        box.append(el("h3", key + " · " + entries.length + " restore points"));
        entries.forEach((entry) =>
          box.append(
            task("Load draft · " + new Date(entry.time).toLocaleString(), async () => {
              if (!confirm("Replace the current draft? Review it before saving.")) return;
              if (key === "portfolio") {
                data = structuredClone(entry.data);
                change();
                tab = "profile";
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
