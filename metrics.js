export function record(name, value) {
  if (navigator.doNotTrack === "1" || navigator.globalPrivacyControl || !navigator.onLine) return;
  fetch("/api/measure", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, value }),
    keepalive: true,
  }).catch(() => {});
}
record("view");
try {
  if (!sessionStorage.seenPortfolio) {
    sessionStorage.seenPortfolio = "yes";
    record("visit");
  }
} catch {}
const project = location.pathname.match(/^\/projects\/([a-z0-9-]+)/);
if (project) record("project-" + project[1]);
document.addEventListener("click", (e) => {
  if (e.target.closest("a[download]")?.href.match(/\.pdf$/)) record("download");
});
import("web-vitals")
  .then(({ onLCP, onCLS, onINP }) =>
    [onLCP, onCLS, onINP].forEach((fn) => fn(({ name, value }) => record(name, value))),
  )
  .catch(() => {});
