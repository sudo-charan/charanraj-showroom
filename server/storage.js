import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { Invalid } from "./rules.js";
const root = process.env.VERCEL_ENV === "production" ? "live/" : "sandbox/";
export const path = (name) => root + name;
export async function read(key, fallback) {
  const result = await get(path(key + ".json"), { access: "private", useCache: false });
  if (!result) return { data: fallback, version: "" };
  return { data: await new Response(result.stream).json(), version: result.blob.etag };
}
export async function save(key, data, version) {
  try {
    const saved = await put(path(key + ".json"), JSON.stringify(data), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: Boolean(version),
      ...(version ? { ifMatch: version } : {}),
    });
    return saved.etag;
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError || e.message?.includes("already exists"))
      throw new Invalid("Content changed. Reload before saving again.");
    throw e;
  }
}
export async function upload(file, ext) {
  const id = randomUUID() + "." + ext;
  await put(path("uploads/" + id), file, { access: "private", addRandomSuffix: false });
  return "/api/media?id=" + id;
}
