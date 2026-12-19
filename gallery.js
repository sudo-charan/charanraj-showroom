let renderScene;
const projects = [
  {
    id: "vibin",
    name: "VIBIN",
    category: "Mobile app",
    repo: "VIBIN-Production",
    description:
      "Find a free group activity nearby, join the chat and help pick a time. I built VIBIN around the small decisions that turn a plan into a meetup. The app is in preview for adults in India.",
    tech: "React Native · Expo · Supabase",
  },
  {
    id: "guard",
    name: "GuardGPT",
    category: "AI security",
    repo: "GuardGPT_Main",
    description:
      "GuardGPT checks prompts before they reach a local language model and reviews answers before returning them. A shared trace ID lets developers follow a request through the checks and see where a decision was made.",
    tech: "Python · LangGraph · MCP · Ollama",
  },
  {
    id: "studio",
    name: "Amra’s Studio",
    category: "Storefront",
    repo: "AmrasStudio",
    description:
      "A storefront for a handmade flower studio in Goa. Customers can browse arrangements, build a custom bouquet and send their choices to the studio in a single WhatsApp message.",
    tech: "React · TypeScript · Vite",
  },
  {
    id: "search",
    name: "Image Search",
    category: "Web app",
    repo: "image_search_engine",
    description:
      "A photo search tool built around the Unsplash API. Browse by keyword or category, open a photo to inspect its details and track your download as it runs.",
    tech: "JavaScript · HTML · CSS · Unsplash API",
  },
  {
    id: "study",
    name: "StudyHub",
    category: "Education",
    repo: "StudyHub-LMS_Web",
    description:
      "A school learning management system that brings teachers, students and administrators into one web app. Firebase keeps classroom information up to date across their views.",
    tech: "React · TypeScript · Firebase",
  },
];

const $ = (selector) => document.querySelector(selector);
const hall = $(".hall"),
  stage = $(".stage"),
  dialog = $("dialog");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const portrait = matchMedia(
  "(max-width:720px) and (min-height:561px), (max-width:720px) and (orientation:portrait)",
);
const count = projects.length;
const number = (value) => String(value).padStart(2, "0");
const clamp = (value) => Math.max(0, Math.min(value, 1));
const ease = (x) => x * x * (3 - 2 * x);
const mix = (a, b, t) => a + (b - a) * t;

function artwork(project) {
  const art = document.createElement("span");
  art.className = "art " + project.id;
  const img = new Image();
  img.src = "assets/" + project.id + ".webp";
  img.alt = "";
  img.draggable = false;
  art.append(img);
  return art;
}

let selected = 0;
function showDetail(index) {
  selected = (index + count) % count;
  const project = projects[selected];
  $("#detailArt").replaceChildren(artwork(project));
  $("#detailTitle").textContent = project.name;
  $("#description").textContent = project.description;
  $("#tech").textContent = project.tech;
  $("#source").href = "https://github.com/sudo-charan/" + project.repo;
  if (!dialog.open) dialog.showModal();
  if(!reduced.matches) $('#detailArt').animate([{opacity:.3,transform:'scale(.97)'},{opacity:1,transform:'scale(1)'}],{duration:390,easing:'ease-out'});
  dialog.scrollTop = 0;
}
$(".close").onclick = () => dialog.close();
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  )
    dialog.close();
});
document.querySelectorAll("[data-move]").forEach((button) => {
  button.onclick = () => showDetail(selected + Number(button.dataset.move));
});

const frames = projects.map((project, i) => {
  const stop = document.createElement("div");
  stop.id = project.id;
  stop.style.position = "absolute";
  hall.prepend(stop);
  const tick = document.createElement("a");
  tick.href = "#" + project.id;
  tick.setAttribute("aria-label", project.name);
  tick.innerHTML = "<span>" + project.name + "</span>";
  $(".rail").append(tick);

  const tile = document.createElement("button");
  tile.className = "tile";
  tile.append(artwork(project));
  const label = document.createElement("span");
  label.className = "row";
  label.innerHTML =
    "<span>" +
    project.name +
    ' <i class="arrow" aria-hidden="true"></i></span><small>' +
    project.category +
    "</small>";
  tile.append(label);
  $(".grid").append(tile);

  const frame = document.createElement("button");
  frame.className = "frame";
  frame.setAttribute("aria-label", "Open " + project.name);
  frame.tabIndex = -1;
  frame.append(artwork(project));
  const reflection = artwork(project);
  reflection.classList.add("reflection");
  $(".frames").append(reflection, frame);
  tile.onclick = frame.onclick = () => showDetail(i);
  return { frame, reflection, stop, tick };
});

let step,
  width,
  height,
  active = -1,
  scheduled = false;
const intro = $(".intro"),
  caption = $(".caption"),
  explore = $(".explore");
function layout() {
  width = stage.clientWidth;
  height = stage.clientHeight;
  step = reduced.matches ? 0 : Math.round(height * (portrait.matches ? 0.68 : 0.8));
  hall.style.height = height + step * count + "px";
  frames.forEach(({ stop }, i) => (stop.style.top = step * (i + 1) + "px"));
  render();
}

// Project hanging canvases along the hall. Each scroll stop brings one to eye level.
function render() {
  scheduled = false;
  const mobile = portrait.matches;
  const progress = step ? Math.min(count, Math.max(0, scrollY / step)) : 0;
  const focus = ease(clamp(progress));
  const roomHeight = height * (mobile ? 0.7 : 1);
  const maxWidth = Math.min(width * (mobile ? 0.87 : 0.58), height * (mobile ? 0.83 : 1.04));
  const opening = mobile
    ? [
        [0.625, 0.49, 0.66],
        [0.216, 0.55, 0.3],
        [0.4, 0.59, 0.18],
      ]
    : [
        [0.775, 0.403, 0.337],
        [0.501, 0.45, 0.171],
        [0.617, 0.493, 0.124],
      ];
  const fade = clamp(1 - progress * 1.75);
  intro.style.opacity = fade;
  intro.inert = fade < 0.4;
  $(".shadow").style.opacity = mobile ? 1 : fade;
  $(".print").style.transform = "scale(" + (1 + progress * 0.095) + ")";
  $(".room").style.opacity = 1 - 0.3 * focus;
  const current = Math.round(progress) - 1;
  if (current !== active || !step) {
    active = current;
    caption.hidden = active < 0;
    explore.hidden = active >= 0;
    frames.forEach(({ tick }, i) => {
      if (i === active) tick.setAttribute("aria-current", "true");
      else tick.removeAttribute("aria-current");
    });
    if (active >= 0) {
      $("#counter").textContent = number(active + 1) + " / " + number(count);
      $("#inspect").innerHTML = projects[active].name + ' <i class="arrow" aria-hidden="true"></i>';
    }
  }
  if(renderScene && !reduced.matches){renderScene(progress,mobile);return;}
  frames.forEach(({ frame, reflection }, i) => {
    const distance = i + 1 - progress;
    const hidden = distance <= -0.94 || distance > 3.6;
    frame.hidden = reflection.hidden = hidden;
    if (hidden) return;
    const side = i % 2 ? -1 : 1;
    const start = opening[i] || [0.54, 0.5, 0.08];
    const depth = Math.max(0, distance);
    const retreat = clamp(-distance);
    const scale = 1 / (1 + depth * 1.57);
    const w = mix(
      Math.min(start[2] * width, roomHeight * 1.03),
      maxWidth * scale * (1 + retreat * 1.2),
      focus,
    );
    const shift = Math.sin((Math.min(1, depth) * Math.PI) / 2) * scale;
    const x = width * mix(start[0], 0.5 + side * (shift * 0.89 + retreat * 1.25), focus);
    const y =
      roomHeight * mix(start[1], (mobile ? 0.58 : 0.465) + 0.04 * depth * scale - 0.07 * retreat, focus);
    const angle = mix(-side * 13, -side * 18 * clamp(depth + retreat), focus);
    const light = mix(i === 0 ? 1 : i === 1 ? 0.68 : 0.45, 1 - 0.64 * clamp(depth), focus);
    const opacity = clamp((3.6 - distance) * 2) * clamp(1 - retreat * 1.4);
    const transform =
      "translate(-50%,-50%) perspective(" + width * 1.05 + "px) rotateY(" + angle + "deg)";
    Object.assign(frame.style, {
      width: w + "px",
      left: x + "px",
      top: y + "px",
      height: w * 0.5625 + "px",
      transform,
      opacity,
      zIndex: 10 - i,
      filter: "brightness(" + light + ") grayscale(" + clamp(depth - 1 + focus) + ")",
      pointerEvents: opacity > 0.6 ? "auto" : "none",
    });
    frame.style.setProperty("--lines", i === 0 && progress < 1 ? 0.08 : clamp(depth));
    Object.assign(reflection.style, {
      width: w + "px",
      left: x + "px",
      top: roomHeight * 1.34 - y + "px",
      transform: transform + " scaleY(-1)",
      opacity: opacity * light * 0.24,
    });
  });
}
function move(delta) {
  if (!step) return;
  const next = active + 1 + delta;
  if (next > count) $("#work").scrollIntoView();
  else window.scrollTo(0, Math.max(0, next) * step);
}
explore.onclick = () => move(1);
$("#inspect").onclick = () => showDetail(active);
document.querySelectorAll("[data-step]").forEach((button) => {
  button.onclick = () => move(Number(button.dataset.step));
});
document.addEventListener("keydown", (event) => {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
  if (!delta) return;
  if (dialog.open) showDetail(selected + delta);
  else if (scrollY <= step * count && step) move(delta);
});
window.addEventListener(
  "scroll",
  () => {
    if (!scheduled && scrollY < hall.offsetHeight + height) {
      scheduled = true;
      requestAnimationFrame(render);
    }
  },
  { passive: true },
);
window.addEventListener("resize", layout);
reduced.addEventListener("change", layout);
layout();

if(!reduced.matches){
  const meter=$('progress');meter.hidden=false;
  import('./scene.js').then(({createScene})=>createScene(stage,projects,showDetail,value=>meter.value=value)).then(draw=>{
    if(!draw)return;
    renderScene=draw;
    render();
    stage.classList.add('immersive');
  }).catch(()=>stage.classList.remove('immersive')).finally(()=>meter.hidden=true);
}

// Opt-in ambient chord. Pause it whenever the page is in the background.
let audio,gain;
const sound=$('#sound');
if(!window.AudioContext)sound.hidden=true;
function volume(){
  if(!gain)return;
  const audible=sound.getAttribute('aria-pressed')==='true'&&!document.hidden;
  gain.gain.setTargetAtTime(audible?.019:0,audio.currentTime,.22);
}
sound.onclick=()=>{
  if(!audio){
    audio=new AudioContext();
    gain=audio.createGain();gain.gain.value=0;gain.connect(audio.destination);
    for(const frequency of [110,164.81,220.3,277.18]){
      const note=audio.createOscillator();note.frequency.value=frequency;note.connect(gain);note.start();
    }
  }
  audio.resume();
  const on=sound.getAttribute('aria-pressed')!=='true';
  sound.setAttribute('aria-pressed',String(on));sound.textContent=on?'Sound on':'Sound off';
  volume();
};
document.addEventListener('visibilitychange',volume);
