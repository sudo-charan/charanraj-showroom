import { element as el } from "./profile.js";
const $ = (s) => document.querySelector(s);
export function visit(projects, jump) {
  const dialog = $("#visit"),
    map = $("#floorplan");
  const open = () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  dialog.querySelector("nav").onclick = () => dialog.close();
  $("#directory").onclick = open;
  projects.forEach((p, i) => {
    const b = el("button", ""),
      num = el("span", String(i + 1).padStart(2, "0"));
    b.append(num, el("strong", p.name));
    b.onclick = () => {
      dialog.close();
      if (document.body.classList.contains("recruiter")) $("#recruiter").click();
      requestAnimationFrame(() => jump(i));
    };
    map.append(b);
  });
  const slow =
    navigator.connection?.saveData || ["slow-2g", "2g"].includes(navigator.connection?.effectiveType);
  const lite = new URL(location).searchParams.has("lite");
  $("#power").textContent = lite
    ? "Use automatic quality"
    : slow
      ? "Slow connection · use lightweight mode"
      : "Low power mode";
  $("#power").onclick = () => {
    const u = new URL(location);
    if (lite) u.searchParams.delete("lite");
    else u.searchParams.set("lite", "1");
    location.assign(u);
  };
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  if (!media.matches) {
    try {
      if (
        !matchMedia("(max-width: 720px), (pointer:coarse)").matches &&
        !sessionStorage.entered &&
        scrollY === 0 &&
        !location.hash &&
        !location.search
      ) {
        sessionStorage.entered = 1;
        $("#doors").hidden = false;
        setTimeout(() => $("#doors").remove(), 1480);
      }
    } catch {}
    if (matchMedia("(pointer:fine)").matches)
      document.querySelectorAll("#find,#tour,#directory,.send").forEach((b) => {
        b.onpointermove = (e) => {
          const r = b.getBoundingClientRect();
          b.style.translate =
            (e.clientX - r.left - r.width / 2) * 0.13 +
            "px " +
            (e.clientY - r.top - r.height / 2) * 0.16 +
            "px";
        };
        b.onpointerleave = () => (b.style.translate = "");
      });
  }
  document.addEventListener("keydown", (e) => {
    if (
      e.key.toLowerCase() === "m" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !$("dialog[open]") &&
      !e.target.matches("input,textarea,select")
    )
      open();
  });
}
export function steps(audio, gain) {
  let last = scrollY,
    t = 0,
    side = 1;
  const buf = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.15), audio.sampleRate);
  const wave = buf.getChannelData(0);
  for (let i = 0; i < wave.length; i++)
    wave[i] = (Math.random() - 0.5) * Math.exp((-6 * i) / wave.length);
  addEventListener(
    "scroll",
    () => {
      if (
        document.hidden ||
        $("#sound").getAttribute("aria-pressed") !== "true" ||
        scrollY > $(".hall").offsetHeight - innerHeight ||
        Math.abs(scrollY - last) < 120 ||
        audio.currentTime - t < 0.31
      )
        return;
      last = scrollY;
      t = audio.currentTime;
      const click = audio.createBufferSource(),
        filter = audio.createBiquadFilter(),
        pan = audio.createStereoPanner();
      click.buffer = buf;
      filter.frequency.value = 310;
      pan.pan.value = (side *= -1) * 0.42;
      click.connect(filter).connect(pan).connect(gain);
      click.start();
    },
    { passive: true },
  );
}
