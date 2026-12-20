import { test } from "node:test";
import assert from "node:assert/strict";
import { defaults } from "../content.js";
import { article } from "../studies.js";
import { studyPath } from "../published.js";
import { calendar } from "../api/activity.js";

test("Public contribution levels are filtered and chronological", () => {
  assert.deepEqual(
    calendar(
      '<td data-date="2026-10-23" data-level="4"></td><td data-level="0" data-date="2026-10-22"></td><td data-date="2026-10-20" data-level="7"></td>',
    ),
    [
      ["2026-10-22", 0],
      ["2026-10-23", 4],
    ],
  );
  assert.deepEqual(calendar("Unavailable"), []);
});
test("Each case study links to its successor and includes its own implementation", () => {
  const list = defaults.projects;
  list.forEach((p, i) => {
    const html = article(list, i);
    assert.ok(html.includes(studyPath(list[(i + 1) % list.length].id)));
    assert.ok(html.includes(p.solution));
    assert.ok(html.includes("What I’d test next"));
  });
});
test("New dashboard projects render escaped content without unrelated details", () => {
  const html = article(
    [{ ...defaults.projects[0], name: "<script>test</script>", repo: "another", id: "another" }],
    0,
  );
  assert.ok(!html.includes("<script>"));
  assert.ok(!html.includes("What I’d test next"));
  assert.equal(studyPath("another"), "/case.html?id=another");
});
