import { studyPath } from "./published.js";
const notes = {
  "VIBIN-Production": [
    "From a free evening to a group plan",
    ["Find a local activity", "Join the group chat", "Vote on a time and set a reminder"],
    "Keeping the conversation with the activity gives late arrivals a place to find the plan. A poll turns a long list of possible times into a decision the whole group can see.",
    "In the preview, I want to test what happens when a member loses their connection during a vote and returns after the group has decided.",
  ],
  GuardGPT_Main: [
    "Following one request through two checks",
    ["Check the incoming prompt", "Run the local model", "Review the answer and its trace"],
    "A developer investigating a blocked answer needs to know which check intervened. The shared trace ID connects decisions on both sides of the model, even when separate services handle them.",
    "I’d compare traces for similar requests that lead to different decisions, then check whether the rules are blocking useful answers.",
  ],
  AmrasStudio: [
    "Letting customers describe a bouquet",
    ["Browse arrangements", "Choose the flowers", "Send a WhatsApp order"],
    "The studio already handles custom requests in conversation. A formatted message gives the florist the customer’s choices in one place and leaves room to discuss availability or a substitution.",
    "I’d test the handoff with long bouquets and check that special characters in the customer’s notes survive the move to WhatsApp.",
  ],
  image_search_engine: [
    "Keeping the search results useful",
    ["Search by keyword", "Inspect a photo", "Follow the download"],
    "Loading more results on request lets people decide how far they want to browse. The detail view keeps information about one photo separate from the grid of alternatives.",
    "I’d test slow connections and failed downloads, including whether a retry preserves the search and the selected photo.",
  ],
  "StudyHub-LMS_Web": [
    "One classroom, three perspectives",
    ["Identify the user’s role", "Load shared classroom records", "Present the relevant view"],
    "A student and a teacher may need the same classroom information for different reasons. Keeping that information in Firebase lets the views share a record while the interface reflects each role’s tasks.",
    "I’d test a change to a classroom record from each role and verify both who can make that change and who can see it.",
  ],
};
export function escapeHTML(value) {
  return String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}
export function article(projects, index, built) {
  const original = projects[index];
  const p = Object.fromEntries(Object.entries(original).map(([k, v]) => [k, escapeHTML(v)]));
  const next = projects[(index + 1) % projects.length];
  const note = Object.hasOwn(notes, original.repo) ? notes[original.repo] : null;
  return `<section class="lead">
 <div><small class="kicker">Case study / ${String(index + 1).padStart(2, "0")} — ${p.category}</small>
 <h1>${p.name}</h1><p>${p.description}</p>
 <div class="studyActions">${p.demo ? `<a class="line" href="${p.demo}">Live project <i class="arrow"></i></a>` : ""}<a class="line" href="https://github.com/sudo-charan/${p.repo}">GitHub <i class="arrow"></i></a><button class="line" id="copyStudy">Copy link</button></div></div>
 <img src="${p.cover}" alt="${p.name} project artwork"></section>
 <div class="studyMeta"><strong>${p.status}</strong><span>${p.tech}</span></div>
 <section class="chapter"><h2>${note ? note[0] : "The project"}</h2><div>
 <h3>The problem</h3><p>${p.problem}</p><h3>My approach</h3><p>${p.solution}</p></div></section>
 ${p.screenshot ? `<img class="capture" src="${p.screenshot}" alt="${p.name} homepage" loading="lazy">` : ""}
 ${
   note
     ? `<ol class="process">${note[1].map((s, i) => `<li><small>0${i + 1}</small>${s}</li>`).join("")}</ol>
 <section class="chapter"><h2>Design decisions</h2><div><p>${note[2]}</p><h3>What I’d test next</h3><p>${note[3]}</p></div></section>`
     : ""
 }
 ${projects.length > 1 ? `<a class="following" href="${studyPath(next.id, built)}"><small class="kicker">Next project</small>${escapeHTML(next.name)} <i class="arrow"></i></a>` : ""}`;
}
