export function navigation() {
  const mast = document.querySelector("#mast"),
    menu = document.querySelector("#menu");
  const links = [...mast.querySelectorAll("nav a")];
  const sections = links.map((a) => document.querySelector(a.hash));
  const show = (on) => {
    mast.classList.toggle("expanded", on);
    menu.setAttribute("aria-expanded", String(on));
  };
  menu.onclick = () => show(!mast.classList.contains("expanded"));
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) show(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mast.classList.contains("expanded")) {
      show(false);
      menu.focus();
    }
  });
  mast.addEventListener("focusout", (e) => {
    if (!mast.contains(e.relatedTarget)) show(false);
  });
  let previous = -1;
  const update = () => {
    mast.classList.toggle("scrolled", scrollY > 36);
    const index =
      scrollY + innerHeight >= document.documentElement.scrollHeight - 3
        ? 3
        : Math.max(
            0,
            sections.findLastIndex((s) => s.getBoundingClientRect().top <= innerHeight * 0.36),
          );
    if (index === previous) return;
    previous = index;
    links.forEach((a, i) =>
      i === index ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current"),
    );
  };
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  new ResizeObserver(update).observe(document.body);
  update();
  const pointer = document.querySelector("#pointer");
  if (matchMedia("(pointer:fine) and (prefers-reduced-motion:no-preference)").matches) {
    document.addEventListener("pointermove", (e) => {
      const label = e.target.closest("[data-cursor]")?.dataset.cursor;
      pointer.hidden = !label;
      if (!label) return;
      pointer.textContent = label;
      pointer.style.transform =
        "translate(" + e.clientX + "px," + e.clientY + "px) translate(-50%,-50%)";
    });
    for (const event of ["scroll", "pointerdown", "pointerleave"])
      document.addEventListener(event, () => (pointer.hidden = true), { passive: true });
  }
}
