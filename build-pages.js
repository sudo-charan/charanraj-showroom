import { readFile, writeFile, mkdir } from "node:fs/promises";
import { defaults } from "./content.js";
import { article, escapeHTML } from "./studies.js";
import { studyPath } from "./published.js";
import { build } from "vite";
import { read } from "./server/storage.js";
import { validate } from "./server/rules.js";
import { resolve } from "node:path";

// The dashboard publishes only the portfolio record. Never read inbox data here.
const live = process.env.VERCEL_ENV === "production" && process.env.BLOB_READ_WRITE_TOKEN;
const edition = live ? validate((await read("portfolio", defaults)).data) : defaults;
const first = edition.projects[0];
import sharp from "sharp";
await sharp("public/assets/hall.webp")
  .resize(720)
  .webp({ quality: 68 })
  .toFile("public/assets/hall-small.webp");
await build({
  plugins: [
    {
      name: "published-gallery",
      enforce: "pre",
      load(id) {
        if (id === resolve("content.js")) return "export const defaults=" + JSON.stringify(edition);
      },
      transformIndexHtml(html) {
        return html
          .replaceAll("/assets/vibin.webp", first.screenshot || first.cover)
          .replace(
            "<h1>Charanraj M</h1>",
            () => "<h1>" + escapeHTML(edition.profile.name) + "</h1>",
          )
          .replace(
            "<p>Full-stack developer based in India.</p>",
            () => "<p>" + escapeHTML(edition.profile.role) + "</p>",
          );
      },
    },
  ],
});
const covers = ["vibin", "guard", "study", "studio", "search"];
await Promise.all(
  covers.map((id) =>
    sharp("public/assets/" + id + ".webp")
      .resize(492)
      .webp({ quality: 78 })
      .toFile("dist/assets/" + id + "-small.webp"),
  ),
);
await mkdir("dist/showroom", { recursive: true });
await writeFile("dist/showroom/index.html", await readFile("dist/gallery.html", "utf8"));
await mkdir("dist/portfolio", { recursive: true });
await writeFile("dist/portfolio/index.html", await readFile("dist/portfolio.html", "utf8"));
const template = await readFile("dist/case.html", "utf8");
const base = "https://charanraj-showroom.vercel.app";
const sitemap = [
  base + "/",
  base + "/blog",
  base + "/recruiter",
  base + "/museum",
  base + "/portfolio",
];
for (const [index, p] of edition.projects.entries()) {
  const path = studyPath(p.id, edition.projects),
    url = base + path;
  const title = escapeHTML(p.name) + " · Case study by Charanraj M";
  const meta = `<title>${title}</title>
 <link rel="canonical" href="${url}">
 <meta name="description" content="${escapeHTML(p.description)}">
 <meta property="og:title" content="${title}">
 <meta property="og:image" content="${base + p.cover}">
 <meta property="og:url" content="${url}">
 <meta property="og:type" content="article">`;
  const html = template
    .replace(/<title>.*?<\/title>/, () => meta)
    .replace(
      /<main id="article">.*?<\/main>/s,
      () => '<main id="article">' + article(edition.projects, index, edition.projects) + "</main>",
    );
  if (!html.includes('id="copyStudy"')) throw Error("Invalid study template");
  await mkdir("dist" + path, { recursive: true });
  await writeFile("dist" + path + "index.html", html);
  sitemap.push(url);
}
await writeFile(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    sitemap.map((url) => "<url><loc>" + url + "</loc></url>").join("") +
    "</urlset>",
);

import QRCode from "qrcode";
await QRCode.toFile("dist/assets/contact-qr.png", base + "/", {
  width: 360,
  errorCorrectionLevel: "M",
});

for (const route of ["blog", "recruiter"]) {
  const dir = "dist/" + route;
  await mkdir(dir, { recursive: true });
  const html = (await readFile("dist/pages.html", "utf8")).replace(
    "Charanraj M · Portfolio",
    (route === "blog" ? "Technical blog" : "Recruiter overview") + " · Charanraj M",
  );
  await writeFile(dir + "/index.html", html);
}
import { readdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
const assets = (await readdir("dist/assets")).filter(
  (f) =>
    /\.(woff2|css|webp|js|png)$/.test(f) &&
    !/^(archive-|markdown-|browser-|reader-|museum-|scene-|hall-(?!small)|three|cinema-|walk-|grain-|zip-|admin-|pdf\.)/.test(
      f,
    ),
);
const files = [
  "/",
  "/recruiter/",
  "/showroom/",
  "/portfolio/",
  "/portfolio-mark.svg",
  "/mark.svg",
  "/assets/paper.svg",
  "/assets/waves.svg",
  ...edition.projects.map((p) => "/projects/" + p.id + "/"),
  ...assets.map((f) => "/assets/" + f),
];
await writeFile(
  "dist/sw.js",
  "const BUILD_ID=" +
    JSON.stringify(randomUUID()) +
    ", PUBLIC_FILES=" +
    JSON.stringify(files) +
    ";\n" +
    (await readFile("offline-worker.js", "utf8")),
);

for (const [key, fields] of Object.entries(edition.seo || {})) {
  const file =
    "dist/" +
    (key.startsWith("project-")
      ? "projects/" + key.slice(8) + "/index.html"
      : {
          home: "index.html",
          museum: "museum.html",
          blog: "blog/index.html",
          recruiter: "recruiter/index.html",
        }[key]);
  let html = await readFile(file, "utf8");
  if (fields.title)
    html = html.replace(
      /<title>.*?<\/title>/,
      () => "<title>" + escapeHTML(fields.title) + "</title>",
    );
  if (fields.description)
    html = html
      .replace(/<meta\s+name="description"[^>]*>/g, "")
      .replace(
        "</head>",
        () => '<meta name="description" content="' + escapeHTML(fields.description) + '"></head>',
      );
  await writeFile(file, html);
}

import dxt from "dxt-js";
import { pixels } from "./marble.js";
await writeFile(
  "dist/assets/marble.dxt",
  Buffer.from(dxt.compress(pixels(), 512, 512, dxt.flags.DXT1)),
);
