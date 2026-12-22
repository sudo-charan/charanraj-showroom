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
const tabs = ["profile", "projects", "experience", "skills", "certificates", "inbox"];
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
async function api(body) {
  const res = await fetch("/api/admin", {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw Error(json.error || "Request failed");
  return json;
}
$("#login").onsubmit = async (event) => {
  event.preventDefault();
  key = event.target.elements.key.value.trim();
  event.target.reset();
  try {
    notify("Opening studio…");
    ({ data, version, messages } = await api());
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
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
$("#logout").onclick = () => {
  if (dirty && !confirm("Discard unpublished changes?")) return;
  key = "";
  dirty = false;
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
