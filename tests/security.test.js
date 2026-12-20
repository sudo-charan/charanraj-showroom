import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cleanUpload } from "../server/operations.js";
test("Image uploads are decoded and normalized, malformed files and active PDFs rejected", async () => {
  const [bytes, type] = await cleanUpload(await readFile("public/assets/guard.webp"));
  assert.equal(type, "webp");
  assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
  await assert.rejects(cleanUpload(Buffer.from("RIFFabcdWEBP invalid file")));
  await assert.rejects(cleanUpload(Buffer.from("%PDF-1.4\n/JavaScript\n%%EOF")));
});
import { validate } from "../server/rules.js";
import { defaults } from "../content.js";
test("Bounded MP4 previews require a video track and complete boxes", async () => {
  const file = await readFile("public/assets/studio.mp4");
  assert.equal((await cleanUpload(file))[1], "mp4");
  await assert.rejects(cleanUpload(file.subarray(0, file.length - 10)));
  await assert.rejects(cleanUpload(Buffer.alloc(2200001)));
});
test("Gallery settings and video references survive publication without allowing external media", () => {
  const site = structuredClone(defaults);
  site.gallery = { light: "soft", motion: "still" };
  site.projects[0].video = "/api/media?id=12345678-1234-4321-1234-123456789012.mp4";
  assert.deepEqual(validate(site).gallery, site.gallery);
  assert.equal(validate(site).projects[0].video, site.projects[0].video);
  site.gallery.light = "unknown";
  assert.throws(() => validate(site));
  delete site.gallery;
  site.projects[0].video = "https://example.org/a.mp4";
  assert.throws(() => validate(site));
});
