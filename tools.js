import { studyPath } from "./published.js";
import { element as el } from "./profile.js";
import { train } from "./assistant.js";
export function tools(data, showDetail) {
  const $ = (s) => document.querySelector(s),
    dialog = $("#ask"),
    log = $("#conversation"),
    answer = train(data);
  const quick = $("#quick");
  function ask(text) {
    if (!text.trim()) return;
    log.append(el("p", text, "question"));
    const reply = answer(text),
      line = el("div", reply.text, "answer");
    if (reply.link) {
      const action = el(reply.url ? "a" : "button", reply.link, "line");
      if (reply.url) {
        action.href = reply.url;
        if (!reply.url.startsWith("#")) {
          action.target = "_blank";
          action.rel = "noopener";
        }
      }
      action.onclick = () => {
        dialog.close();
        if (reply.project !== undefined) showDetail(reply.project);
      };
      line.append(action);
    }
    log.append(line);
    log.scrollTop = log.scrollHeight;
  }
  ["Projects", "Experience", "Skills", "Résumé"].forEach((prompt) => {
    const button = el("button", prompt);
    button.onclick = () => ask(prompt);
    quick.append(button);
  });
  $("#askButton").onclick = () => dialog.showModal();
  $("#ask form").onsubmit = (e) => {
    e.preventDefault();
    const input = e.target.elements.question;
    ask(input.value);
    input.value = "";
    input.focus();
  };
  document
    .querySelectorAll("[data-dismiss]")
    .forEach((btn) => (btn.onclick = () => btn.closest("dialog").close()));
  const terminal = $("#terminal"),
    out = $("#output");
  $("#consoleButton").onclick = () => terminal.showModal();
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "\u0060" &&
      !event.target.matches("input,textarea") &&
      !document.querySelector("dialog[open]")
    ) {
      event.preventDefault();
      terminal.showModal();
    }
  });
  $("#terminal form").onsubmit = (e) => {
    e.preventDefault();
    const input = e.target.elements.command;
    const cmd = input.value.trim().toLowerCase();
    input.value = "";
    if (!cmd) return;
    if (cmd === "clear") {
      out.replaceChildren();
      return;
    }
    if (cmd === "exit") return terminal.close();
    if (cmd === "vault") {
      terminal.close();
      $("#vault").showModal();
      return;
    }
    out.append(el("p", "$ " + cmd));
    const links = {
      about: "#about",
      projects: "#work",
      contact: "#contact",
      resume: data.profile.resume,
      github: "https://github.com/sudo-charan",
    };
    if (Object.hasOwn(links, cmd)) {
      terminal.close();
      location.href = links[cmd];
      return;
    }
    out.append(
      el(
        "p",
        cmd === "help"
          ? $("#commands").textContent
          : ["skills", "experience", "education"].includes(cmd)
            ? answer(cmd).text
            : "Unknown command. Type help.",
      ),
    );
    out.scrollTop = out.scrollHeight;
  };
  const recruiter = $("#recruiter");
  function mode(on) {
    document.body.classList.toggle("recruiter", on);
    recruiter.setAttribute("aria-pressed", String(on));
    recruiter.textContent = on
      ? document.body.id === "portfolio"
        ? "Portfolio mode"
        : "Gallery mode"
      : "Recruiter mode";
  }
  recruiter.onclick = () => {
    const on = !document.body.classList.contains("recruiter");
    const url = new URL(location.href);
    if (on) url.searchParams.set("view", "recruiter");
    else url.searchParams.delete("view");
    url.hash = "";
    history.replaceState(null, "", url);
    mode(on);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  mode(new URLSearchParams(location.search).get("view") === "recruiter");
  const listing = $("#summary");
  listing.append(el("h2", data.profile.name), el("p", data.profile.availability));
  const resume = el("a", "Download résumé", "line");
  resume.href = data.profile.resume;
  resume.download = "Charanraj-M.pdf";
  listing.append(resume);
  for (const p of data.projects) {
    const line = el("article", "");
    const a = el("a", p.name, "line");
    a.href = "https://github.com/sudo-charan/" + p.repo;
    a.target = "_blank";
    a.rel = "noopener";
    line.append(a, el("p", p.description), el("small", p.tech));
    const study = el("a", "Read case study", "line studyLink");
    study.href = studyPath(p.id);
    line.append(document.createElement("br"), study);
    listing.append(line);
  }
}
