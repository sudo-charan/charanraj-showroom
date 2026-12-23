const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const set = (node, property, value) => node.style.setProperty(property, value);

export function prepareInkMural(finale) {
  // Native lazy loading initially avoids competing with the 3D scene.
  // Warm the final artwork as the visitor approaches the last exhibit.
  if (finale.dataset.inkPrepared) return;
  finale.dataset.inkPrepared = "true";
  finale.querySelectorAll(".ink-dragon img").forEach(img => { img.loading = "eager"; });
}

export function initInkMural(finale, passage) {
  const mural = finale.querySelector(".ink-dragon");
  const toggle = finale.querySelector(".ink-toggle");
  const instruction = finale.querySelector(".ink-instruction");
  if (matchMedia("(pointer: coarse)").matches) instruction.textContent = "Touch the artwork to reveal color.";
  let pointerFrame = 0, target;

  const drawLens = () => {
    pointerFrame = 0;
    if (!target || finale.hidden || finale.inert) return;
    const bounds = mural.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const lens = mural.querySelector(".ink-lens").getBoundingClientRect();
    const marginX = Math.min(.5, lens.width / (2 * bounds.width));
    const marginY = Math.min(.5, lens.height / (2 * bounds.height));
    const x = clamp((target.clientX - bounds.left) / bounds.width, marginX, 1 - marginX);
    const y = clamp((target.clientY - bounds.top) / bounds.height, marginY, 1 - marginY);
    set(mural, "--ink-x", (x * 100).toFixed(2) + "%");
    set(mural, "--ink-y", (y * 100).toFixed(2) + "%");
    if (!reduced.matches) {
      set(mural, "--ink-shift-x", ((.5 - x) * 18).toFixed(2) + "px");
      set(mural, "--ink-shift-y", ((.5 - y) * 12).toFixed(2) + "px");
    }
  };
  function aim(event) {
    if (finale.hidden || finale.inert || mural.classList.contains("ink-all")) return;
    if (event.pointerType === "touch" && event.type === "pointermove" && !event.buttons) return;
    target = { clientX: event.clientX, clientY: event.clientY };
    if (!pointerFrame) pointerFrame = requestAnimationFrame(drawLens);
  }
  mural.addEventListener("pointermove", aim, { passive: true });
  mural.addEventListener("pointerdown", aim, { passive: true });
  // Touch taps and horizontal drags reveal the artwork; vertical scroll stays native.
  toggle.addEventListener("click", () => {
    const on = mural.classList.toggle("ink-all");
    toggle.setAttribute("aria-pressed", String(on));
    toggle.textContent = on ? "Back to ink" : "Reveal all color";
  });

  // The second mural's lens follows scroll progress, only while it is visible.
  // There is no always-running JS animation loop.
  let passageVisible = false, scrollFrame = 0;
  function drawPassage() {
    scrollFrame = 0;
    if (!passageVisible || reduced.matches || document.hidden) return;
    const bounds = passage.getBoundingClientRect();
    const progress = clamp((innerHeight - bounds.top) / (innerHeight + bounds.height));
    set(passage, "--ink-x", (14 + progress * 72).toFixed(2) + "%");
    set(passage, "--ink-shift-y", ((progress - .5) * 20).toFixed(2) + "px");
  }
  function schedulePassage() {
    if (passageVisible && !reduced.matches && !document.hidden && !scrollFrame) {
      scrollFrame = requestAnimationFrame(drawPassage);
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle("ink-visible", entry.isIntersecting && !document.hidden);
      if (entry.target === passage) {
        passageVisible = entry.isIntersecting;
        schedulePassage();
      }
    }
  }, { threshold: .05 });
  observer.observe(mural);
  observer.observe(passage);
  addEventListener("scroll", schedulePassage, { passive: true });
  addEventListener("resize", schedulePassage, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      mural.classList.remove("ink-visible");
      passage.classList.remove("ink-visible");
    } else {
      // Re-observe to restart CSS motion only for actual visible elements.
      observer.unobserve(mural); observer.observe(mural);
      observer.unobserve(passage); observer.observe(passage);
      schedulePassage();
    }
  });
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      for (const node of [mural, passage]) {
        set(node, "--ink-shift-x", "0px"); set(node, "--ink-shift-y", "0px");
      }
      set(passage, "--ink-x", "50%");
    } else schedulePassage();
  });
}
