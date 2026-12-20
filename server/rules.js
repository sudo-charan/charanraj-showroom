import { timingSafeEqual } from "node:crypto";
import { defaults } from "../content.js";

export class Invalid extends Error {}
export function check(ok, message = "Invalid input") {
  if (!ok) throw new Invalid(message);
}

export function authorized(header, secret) {
  if (!secret || secret.length < 32 || typeof header !== "string") return false;
  const a = Buffer.from(header),
    b = Buffer.from("Bearer " + secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

const upload = /^\/api\/media\?id=[a-f0-9-]{36}\.(jpg|webp|png|pdf)$/;
const bundled = /^\/assets\/(vibin|guard|studio|study|search|studio-screen|search-screen)\.webp$/;
function validAsset(s) {
  return bundled.test(s) || s === "/assets/charanraj-m.pdf" || upload.test(s);
}
const optional = ["portrait", "screenshot", "demo", "assistant", "detail"];
function record(value, shape) {
  check(value && typeof value === "object" && !Array.isArray(value));
  const out = {};
  for (const key of Object.keys(shape)) {
    check(typeof value[key] === "string", "Missing " + key);
    const s = value[key].trim();
    check(
      (s.length > 0 || optional.includes(key)) &&
        s.length <=
          (["bio", "description", "assistant", "problem", "solution"].includes(key) ? 1300 : 190),
      "Check length of " + key,
    );
    if (key === "repo")
      check(/^[\w.-]{1,90}$/.test(s) && ![".", ".."].includes(s), "Use a repository name");
    if (key === "id") check(/^[a-z][a-z0-9-]{0,35}$/.test(s), "Use lowercase project IDs");
    if (key === "demo" && s)
      check(
        URL.canParse(s) && new URL(s).protocol === "https:" && !new URL(s).username,
        "Use an HTTPS demo link",
      );
    if (["resume", "portrait", "screenshot", "cover", "file"].includes(key) && s) {
      check(validAsset(s), "Use an uploaded file");
      if (key === "resume") check(s.endsWith(".pdf"), "Upload a PDF");
      if (!["resume", "file"].includes(key)) check(!s.endsWith(".pdf"), "Upload an image");
    }
    out[key] = s;
  }
  return out;
}
export function validate(data) {
  check(data && typeof data === "object");
  const result = { profile: record(data.profile, defaults.profile) };
  for (const key of ["projects", "experience", "skills", "certificates"]) {
    const entries = data[key];
    check(
      Array.isArray(entries) && entries.length <= 12 && (key !== "projects" || entries.length > 0),
      "Use up to 12 entries and keep at least one project",
    );
    result[key] = entries.map((item) =>
      record(item, key === "certificates" ? { title: "", file: "" } : defaults[key][0]),
    );
  }
  check(
    new Set(result.projects.map((p) => p.id)).size === result.projects.length,
    "Use unique project IDs",
  );
  if (data.gallery) {
    const { light, motion } = data.gallery;
    check(
      ["soft", "classic", "bright"].includes(light) &&
        ["gentle", "classic", "still"].includes(motion),
      "Invalid gallery settings",
    );
    result.gallery = { light, motion };
  }
  result.projects.forEach((p, i) => {
    const video = data.projects[i].video;
    if (video !== undefined) {
      check(
        typeof video === "string" &&
          (!video || /^\/api\/media\?id=[a-f0-9-]{36}\.mp4$/.test(video)),
        "Use an uploaded MP4",
      );
      p.video = video;
    }
  });
  if (data.seo) {
    result.seo = {};
    const valid = new Set([
      "home",
      "blog",
      "museum",
      "recruiter",
      ...result.projects.map((p) => "project-" + p.id),
    ]);
    for (const [key, value] of Object.entries(data.seo)) {
      if (!valid.has(key)) continue;
      check(
        typeof value?.title === "string" &&
          value.title.length <= 80 &&
          typeof value?.description === "string" &&
          value.description.length <= 175,
        "Check SEO fields",
      );
      result.seo[key] = { title: value.title.trim(), description: value.description.trim() };
    }
  }
  return result;
}
export function contact(data) {
  check(data && typeof data === "object" && !data.website, "Check your message");
  const { name, email, message } = data;
  check(
    [name, email, message].every((v) => typeof v === "string" && v.trim()),
    "Complete all fields",
  );
  check(
    name.length <= 90 &&
      email.length <= 180 &&
      message.length <= 2000 &&
      message.trim().length >= 10,
    "Enter a message between 10 and 2000 characters",
  );
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Check the email address");
  return { name: name.trim(), email: email.trim(), message: message.trim() };
}
export function classify(bytes) {
  check(bytes.length > 12 && bytes.length <= 2200000, "File must be under 2.2 MB");
  const prefix = bytes.subarray(0, 12).toString("hex");
  if (prefix.startsWith("89504e470d0a1a0a")) return "png";
  if (prefix.startsWith("ffd8ff")) return "jpg";
  if (prefix.startsWith("52494646") && prefix.endsWith("57454250")) return "webp";
  if (prefix.startsWith("255044462d")) return "pdf";
  if (bytes.toString("latin1", 4, 8) === "ftyp") {
    const boxes = new Set();
    for (let at = 0; at < bytes.length; ) {
      check(bytes.length - at >= 8, "Incomplete MP4");
      const size = bytes.readUInt32BE(at);
      check(size >= 8 && at + size <= bytes.length, "Invalid MP4 box");
      const type = bytes.toString("latin1", at + 4, at + 8);
      check(["ftyp", "moov", "mdat", "free", "skip", "wide"].includes(type), "Use a standard MP4");
      if (type === "moov") {
        const metadata = bytes.subarray(at + 8, at + size);
        check(
          metadata.includes("trak") && metadata.includes("vide") && metadata.includes("avc1"),
          "Choose H.264 MP4 video",
        );
      }
      if (type === "mdat") check(size > 8, "Empty video");
      boxes.add(type);
      at += size;
    }
    check(boxes.has("moov") && boxes.has("mdat"), "Missing video data");
    return "mp4";
  }
  throw new Invalid("Choose MP4, PDF, JPG, PNG or WebP");
}
