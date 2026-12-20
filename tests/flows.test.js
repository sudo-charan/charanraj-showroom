import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";

// Keep the handlers intact and replace only the network storage driver.
const adapter = `
const storage=new Map();
export class BlobPreconditionFailedError extends Error {}
export async function get(key){
 const item=storage.get(key);
 return item?{stream:new Response(item.bytes).body,blob:{etag:item.version}}:null;
}
export async function put(key,bytes,opts){
 const existing=storage.get(key);
 if(existing && existing.version!==opts.ifMatch)throw new BlobPreconditionFailedError();
 const version=crypto.randomUUID();
 storage.set(key,{version,bytes});
 return {etag:version};
}`;
registerHooks({
  resolve(specifier, ctx, next) {
    if (specifier === "@vercel/blob")
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(adapter) };
    return next(specifier, ctx);
  },
});
const { default: admin } = await import("../api/admin.js");
const { default: submit } = await import("../api/contact.js");
const { default: content } = await import("../api/content.js");
const { default: media } = await import("../api/media.js");
const token = randomUUID();
process.env.SHOWROOM_ADMIN_KEY = token;
async function request(fn, body, query, extra = {}) {
  const headers = { ...extra, "content-type": "application/json" };
  if (fn === admin) headers.authorization = "Bearer " + token;
  const result = {
    code: 200,
    setHeader(k, v) {
      this[k] = v;
    },
    status(s) {
      this.code = s;
      return this;
    },
    json(data) {
      this.data = data;
    },
    send(data) {
      this.data = data;
    },
    end() {},
  };
  await fn({ headers, method: body ? "POST" : "GET", body, query }, result);
  return result;
}
test("Publish and re-read content, reject stale versions", async () => {
  const { data: initial } = await request(admin);
  const data = structuredClone(initial.data);
  data.profile.role = "Test author";
  const saved = await request(admin, { action: "publish", data, version: initial.version });
  assert.equal(saved.code, 200);
  assert.equal((await request(content)).data.profile.role, data.profile.role);
  assert.equal((await request(admin, { action: "publish", data, version: initial.version })).code, 400);
  assert.equal(
    (await request(admin, { action: "publish", data, version: saved.data.version })).code,
    200,
  );
});
test("Contact messages appear only in the inbox and can be removed", async () => {
  const message = { name: "Sample", message: "This is an isolated test", email: "test@example.org" };
  assert.equal((await request(submit, message)).code, 201);
  assert.equal((await request(submit, message)).code, 429);
  const {
    data: { messages },
  } = await request(admin);
  assert.equal(messages[0].message, message.message);
  for (const mode of ["read", "archive", "restore", "unread"]) {
    const changed = await request(admin, { action: "message", data: { mode, id: messages[0].id } });
    assert.equal(
      changed.data.messages[0][["archive", "restore"].includes(mode) ? "archived" : "read"],
      ["read", "archive"].includes(mode),
    );
  }
  assert.equal(JSON.stringify((await request(content)).data).includes(message.email), false);
  assert.equal(
    (await request(admin, { action: "remove", data: messages[0].id })).data.messages.length,
    0,
  );
});
test("Preview videos support seeking and reject unsatisfiable ranges", async () => {
  const bytes = await (await import("node:fs/promises")).readFile("public/assets/studio.mp4");
  const result = await request(admin, { action: "upload", data: bytes.toString("base64") });
  assert.equal(result.code, 200);
  const query = { id: result.data.file.split("=")[1] };
  const file = await request(media, null, query, { range: "bytes=10-99" });
  assert.equal(file.code, 206);
  assert.equal(file["Content-Type"], "video/mp4");
  assert.deepEqual(file.data, bytes.subarray(10, 100));
  assert.equal((await request(media, null, query, { range: "bytes=9999999-" })).code, 416);
});
test("Upload and retrieve a résumé", async () => {
  const bytes = Buffer.from("%PDF-1.6\nSample file\n%%EOF");
  const result = await request(admin, { action: "upload", data: bytes.toString("base64") });
  assert.equal(result.code, 200);
  const file = await request(media, null, { id: result.data.file.split("=")[1] });
  assert.deepEqual(file.data, bytes);
});
test("Draft posts never appear on the blog, stale saves fail and backups are private", async () => {
  const { default: blog } = await import("../api/blog.js");
  const initial = (await request(admin, { action: "blog" })).data;
  const post = {
    title: "A draft",
    slug: "draft",
    body: "Private body",
    published: false,
    date: "2026-12-20",
  };
  const saved = await request(admin, { action: "saveBlog", data: [post], version: initial.version });
  assert.equal(saved.code, 200);
  assert.equal(
    (await request(admin, { action: "saveBlog", data: [post], version: initial.version })).code,
    400,
  );
  assert.deepEqual((await request(blog)).data, []);
  assert.equal(
    (await request(admin, { action: "backups", data: "articles" })).data[0].data.length,
    initial.data.length,
  );
  post.published = true;
  await request(admin, { action: "saveBlog", data: [post], version: saved.data.version });
  assert.deepEqual((await request(blog)).data, [post]);
  assert.ok((await request(admin)).data.history.some((r) => r.action === "Blog saved"));
});
test("Persistent quotas reject excess requests and keep separate scopes", async () => {
  const { allow } = await import("../server/operations.js");
  const req = { headers: { "x-real-ip": "192.0.2.1" } };
  assert.ok(await allow(req, "example", 1));
  assert.equal(await allow(req, "example", 1), false);
  assert.ok(await allow(req, "other", 1));
});
test("SEO settings round-trip without introducing raw HTML", async () => {
  const { validate } = await import("../server/rules.js");
  const { defaults } = await import("../content.js");
  const seo = { home: { title: "Gallery", description: "A portfolio" } };
  assert.deepEqual(validate({ ...defaults, seo }).seo, seo);
  assert.throws(() => validate({ ...defaults, seo: { home: { title: 42 } } }));
});
test("Recovery codes are consumed once", async () => {
  const { read, save } = await import("../server/storage.js");
  const { TOTP, Secret } = await import("otpauth");
  const { createHash } = await import("node:crypto");
  const secret = new Secret().base32;
  const session = "test-session";
  await save(
    "two-factor",
    { secret, session: createHash("sha256").update(session).digest("hex"), expires: Date.now() + 60000 },
    "",
  );
  const result = await request(admin, { action: "recovery" }, null, {
    "x-studio-session": session,
    "x-studio-code": new TOTP({ secret }).generate(),
  });
  assert.equal(result.data.codes.length, 8);
  const code = { "x-studio-code": result.data.codes[0] };
  assert.equal((await request(admin, null, null, code)).code, 200);
  assert.equal((await request(admin, null, null, code)).code, 400);
  const state = await read("two-factor", {});
  assert.equal(state.data.recovery.length, 7);
  await save("two-factor", {}, state.version);
});
test("Authenticator enrollment requires proof and logout invalidates the session", async () => {
  const { TOTP } = await import("otpauth");
  const begin = await request(admin, { action: "begin" });
  const code = new TOTP({ secret: begin.data.seed }).generate();
  const verified = await request(admin, { action: "confirm" }, null, { "x-studio-code": code });
  assert.equal(verified.code, 200);
  assert.ok(verified["X-Studio-Session"]);
  assert.equal((await request(admin)).code, 400);
  assert.equal((await request(admin, null, null, { "x-studio-code": code })).code, 400);
  const credentials = { "x-studio-session": verified["X-Studio-Session"] };
  assert.equal((await request(admin, null, null, credentials)).code, 200);
  await request(admin, { action: "logout" }, null, credentials);
  assert.equal((await request(admin, null, null, credentials)).code, 400);
});
