// Decorative layers never intercept the project or camera controls.
const walk = document.body.id === "walk";
const host = walk ? document.body : document.querySelector(".stage");
const petals = document.createElement("div");
petals.className = "petals";
petals.setAttribute("aria-hidden", "true");
host.append(petals);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
for (let i = 0; i < 16; i++) {
  const p = document.createElement("i");
  p.style.left = ((i * 37) % 103) + "%";
  p.style.animationDuration = 12 + ((i * 7) % 13) + "s";
  p.style.animationDelay = -((i * 4.3) % 21) + "s";
  p.style.setProperty("--drift", ((i % 5) - 2) * 6 + "vw");
  petals.append(p);
}
const observer = new IntersectionObserver(([entry]) => (petals.hidden = !entry.isIntersecting));
observer.observe(host);
const brush = document.createElement("div");
brush.className = "wash";
brush.setAttribute("aria-hidden", "true");
host.append(brush);
function spread() {
  if (motion.matches) return;
  brush.getAnimations().forEach((a) => a.cancel());
  brush.animate(
    [
      { clipPath: "circle(0% at 12% 82%)", opacity: 0 },
      { opacity: 0.66, offset: 0.3 },
      { clipPath: "circle(130% at 12% 82%)", opacity: 0 },
    ],
    { duration: 740, easing: "ease-out" },
  );
}
document.addEventListener("click", (e) => {
  if (e.target.closest("#rooms button,#replay,.rail a,.heroActions a")) spread();
});
const sound = document.querySelector("#sound");
let ctx,
  bus,
  noise,
  timer,
  lastFoot = 0,
  beat = 0;
if (!window.AudioContext) sound.hidden = true;
const enabled = () => sound.getAttribute("aria-pressed") === "true" && !document.hidden;
function tone(hz, volume, life, offset = 0) {
  const voice = ctx.createOscillator(),
    amp = ctx.createGain(),
    t = ctx.currentTime + offset;
  voice.frequency.value = hz;
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(volume, t + 0.009);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + life);
  voice.connect(amp).connect(bus);
  voice.start(t);
  voice.stop(t + life + 0.05);
}
function rustle(hz, volume, life) {
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    amp = ctx.createGain();
  src.buffer = noise;
  src.loop = true;
  filter.type = "bandpass";
  filter.frequency.value = hz;
  filter.Q.value = 0.75;
  const t = ctx.currentTime;
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(volume, t + (life ? 0.018 : 1));
  if (life) amp.gain.exponentialRampToValueAtTime(0.0001, t + life);
  src.connect(filter).connect(amp).connect(bus);
  src.start(t, Math.random());
  if (life) src.stop(t + life);
}
function phrase() {
  const note = [
    293.66, 329.63, 349.23, 0, 440, 466.16, 440, 0, 293.66, 220, 0, 349.23, 329.63, 0, 293.66, 0,
  ][beat % 16];
  if (note) {
    // Short upper partials give the longer fundamental a plucked attack.
    for (const [ratio, level, life] of [
      [1, 0.22, 2.5],
      [2.01, 0.09, 0.85],
      [3.02, 0.048, 0.45],
      [4.05, 0.02, 0.14],
    ])
      tone(note * ratio, level, life);
  }
  if (beat % 16 === 0) {
    tone(146.83, 0.17, 7);
    tone(302.1, 0.07, 5);
    tone(434.6, 0.038, 4);
  }
  tone(640 + Math.random() * 370, 0.018, 0.15, 0.45);
  beat++;
}
function mix() {
  if (!ctx) return;
  clearInterval(timer);
  if (enabled()) {
    ctx.resume();
    bus.gain.setTargetAtTime(0.22, ctx.currentTime, 0.2);
    phrase();
    timer = setInterval(phrase, 1350);
  } else {
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.035);
    setTimeout(() => {
      if (!enabled()) ctx.suspend();
    }, 260);
  }
}
sound.onclick = () => {
  if (!ctx) {
    ctx = new AudioContext();
    bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    rustle(240, 0.25, 0);
    rustle(1800, 0.042, 0);
  }
  const on = sound.getAttribute("aria-pressed") !== "true";
  sound.setAttribute("aria-pressed", String(on));
  sound.textContent = on ? "Sound on" : "Sound off";
  mix();
};
document.addEventListener("visibilitychange", mix);
function foot() {
  if (!ctx || !enabled() || ctx.currentTime - lastFoot < 0.36) return;
  lastFoot = ctx.currentTime;
  rustle(430, 0.32, 0.16);
  tone(102 + Math.random() * 25, 0.12, 0.13);
}
let prev = 0;
if (!walk)
  addEventListener(
    "scroll",
    () => {
      if (scrollY < host.parentNode.offsetHeight && Math.abs(scrollY - prev) > 110) {
        prev = scrollY;
        foot();
      }
    },
    { passive: true },
  );
addEventListener("museum-step", foot);
window.addEventListener("paper-open", () => {
  if (ctx && enabled()) rustle(3100, 0.16, 0.34);
});
document.addEventListener(
  "toggle",
  (e) => {
    if (e.target.matches?.("dialog[open]:not(#project)") && ctx && enabled())
      rustle(3100, 0.16, 0.34);
  },
  true,
);
