import { allow } from "../server/operations.js";
import { randomUUID } from "node:crypto";
import { contact, Invalid } from "../server/rules.js";
import { read, save } from "../server/storage.js";
const attempts = new Map();
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") return res.status(415).end();
  if (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin")
    return res.status(403).end();
  const ip = (req.headers["x-vercel-forwarded-for"] || req.headers["x-real-ip"] || "local").split(
    ",",
  )[0];
  const now = Date.now();
  if ((attempts.get(ip) || 0) > now)
    return res.status(429).json({ error: "Wait a minute before sending another message." });
  try {
    const message = contact(req.body);
    if (
      (message.message.match(/https?:\/\//gi) || []).length > 4 ||
      !(await allow(req, "contact", 3, 600000))
    )
      return res.status(429).json({ error: "Please wait or contact me on LinkedIn." });
    if (attempts.size >= 2000) attempts.clear();
    attempts.set(ip, now + 60000);
    const inbox = await read("inbox", []);
    if (
      inbox.data.length >= 100 ||
      inbox.data.filter((m) => m.created > now - 3600000).length >= 20 ||
      inbox.data.some((m) => m.created > now - 60000 && m.email === message.email)
    )
      return res.status(429).json({ error: "The inbox is busy. Please contact me on LinkedIn." });
    inbox.data.unshift({ ...message, created: now, id: randomUUID() });
    await save("inbox", inbox.data, inbox.version);
    return res.status(201).json({ ok: true });
  } catch (e) {
    attempts.delete(ip);
    return res.status(e instanceof Invalid ? 400 : 503).json({
      error: e instanceof Invalid ? e.message : "Message not sent. Please retry or use LinkedIn.",
    });
  }
}
