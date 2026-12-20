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
