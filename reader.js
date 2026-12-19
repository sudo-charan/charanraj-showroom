import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import worker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
GlobalWorkerOptions.workerSrc = worker;
export async function renderPDF(host, file, current) {
  const task = getDocument({
    url: file,
    isEvalSupported: false,
    useSystemFonts: true,
    isOffscreenCanvasSupported: false,
  });
  const pdf = await task.promise;
  if (!current()) {
    task.destroy();
    return;
  }
  const pageHost = document.createElement("div"),
    bar = document.createElement("div");
  host.replaceChildren(bar, pageHost);
  bar.className = "pager";
  let page = 1,
    pending = false;
  async function draw() {
    if (pending) return;
    pending = true;
    try {
      const sheet = await pdf.getPage(page);
      if (!current()) return;
      const normal = sheet.getViewport({ scale: 1 });
      const viewport = sheet.getViewport({ scale: Math.min(1500 / normal.width, 2000 / normal.height) });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.setAttribute("aria-label", "Page " + page + " of " + pdf.numPages);
      await sheet.render({ canvas, viewport }).promise;
      if (!current()) return;
      pageHost.replaceChildren(canvas);
      bar.replaceChildren();
      if (pdf.numPages > 1) {
        for (const delta of [-1, 1]) {
          const button = document.createElement("button");
          button.textContent = delta === 1 ? "Next" : "Previous";
          button.disabled = page + delta < 1 || page + delta > pdf.numPages;
          button.onclick = () => {
            if (!pending) {
              page += delta;
              draw().catch(() => (pageHost.textContent = "Open the original PDF to read this page."));
            }
          };
          bar.append(button);
          if (delta < 0) bar.append(" " + page + " / " + pdf.numPages + " ");
        }
      }
    } finally {
      pending = false;
    }
  }
  await draw();
  if (!current()) {
    task.destroy();
    return;
  }
  return () => task.destroy();
}
