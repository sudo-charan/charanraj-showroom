import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { defaults } from "../content.js";
import { train } from "../assistant.js";
import { validate, authorized, classify, contact } from "../server/rules.js";
import admin from "../api/admin.js";
import submit from "../api/contact.js";
import media from "../api/media.js";

test("Initial edition round-trips and all referenced assets exist", () => {
  assert.deepEqual(validate(defaults), defaults);
  for (const p of defaults.projects) {
    assert.ok(existsSync("public" + p.cover));
    if (p.screenshot) assert.ok(existsSync("public" + p.screenshot));
  }
  assert.ok(existsSync("public" + defaults.profile.resume));
});
test("Only configured owner keys are accepted", () => {
  const secret = "k".repeat(44);
  assert.equal(authorized("Bearer " + secret, secret), true);
  for (const header of [
    undefined,
    "",
    "Bearer undefined",
    "Bearer " + secret + "x",
    "Bearer " + "K".repeat(44),
  ])
    assert.equal(authorized(header, secret), false);
  assert.equal(authorized("Bearer undefined", undefined), false);
});
test("Reject invalid gallery data and unsafe links", () => {
  for (const [key, val] of [
    ["demo", "javascript:void(0)"],
    ["cover", "https://outside.test/a.png"],
    ["id", "a b"],
    ["repo", ".."],
    ["demo", "data:text/plain,x"],
  ]) {
    const copy = structuredClone(defaults);
    copy.projects[0][key] = val;
    assert.throws(() => validate(copy));
  }
  assert.throws(() => validate({ ...defaults, projects: [] }));
});
test("Message bounds and spam checks", () => {
  const msg = { name: "Visitor", email: "example@example.org", message: "A test message." };
  assert.deepEqual(contact(msg), msg);
  for (const change of [
    { name: "" },
    { website: "filled" },
    { email: "oops" },
    { message: "short" },
    { message: "a".repeat(2001) },
  ])
    assert.throws(() => contact({ ...msg, ...change }));
});
test("Uploads accept known file signatures and reject unsupported data", () => {
  assert.equal(classify(readFileSync("public/assets/guard.webp")), "webp");
  assert.equal(classify(readFileSync("public/assets/charanraj-m.pdf")), "pdf");
  assert.throws(() => classify(Buffer.from("<script>ignored</script>")));
  assert.throws(() => classify(Buffer.alloc(2200001)));
});
const mock = () => ({
  setHeader() {},
  status(s) {
    this.code = s;
    return this;
  },
  json() {},
  end() {},
});
test("Private routes fail closed without storage access", async () => {
  for (const [fn, req, code] of [
    [admin, { headers: {} }, 401],
    [media, { method: "GET", query: { id: "../inbox.json" } }, 404],
    [submit, { method: "GET" }, 405],
    [submit, { method: "POST", headers: { "content-type": "text/plain" } }, 415],
    [
      submit,
      {
        method: "POST",
        headers: { "content-type": "application/json", "sec-fetch-site": "cross-site" },
      },
      403,
    ],
  ]) {
    const res = mock();
    await fn(req, res);
    assert.equal(res.code, code);
  }
});
test("Local model routes common questions to published facts", () => {
  const answer = train(defaults);
  for (const [q, re] of [
    ["Résumé", /résumé/],
    ["Experience", /Experimind/],
    ["Where did you study?", /Nitte/],
    ["What is your tech stack?", /React/],
    ["Which projects have you built?", /VIBIN/],
    ["how can i contact you?", /LinkedIn/],
    ["How much salary?", /don’t have/],
  ])
    assert.match(answer(q).text, re);
  assert.equal(answer("Explain GuardGPT").project, 1);
  assert.equal(answer("What powers it?").project, 1);
});
