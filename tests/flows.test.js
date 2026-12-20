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
  assert.equal(JSON.stringify((await request(content)).data).includes(message.email), false);
  assert.equal(
    (await request(admin, { action: "remove", data: messages[0].id })).data.messages.length,
    0,
  );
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
