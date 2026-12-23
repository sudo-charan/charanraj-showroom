import { defaults } from "./content.js";
import { populate } from "./profile.js";
let renderScene;
import "./contact.js";
import {navigation} from "./navigation.js";
import { initInkMural, prepareInkMural } from "./mural.js";
navigation();
async function loadContent() {
  try {
    const res = await fetch("/api/content", { signal: AbortSignal.timeout(3800) });
    if (res.ok) {
      const published = await res.json();
      if (published.projects?.length) return published;
    }
  } catch {
    /* A static build always has a complete local edition. */
  }
  return defaults;
}
const data = await loadContent();
const { projects } = data;
populate(data);
document.querySelector("#first").remove();
const $ = (selector) => document.querySelector(selector);
const hall = $(".hall"),
  stage = $(".stage"),
  dialog = $("#project");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const portrait = matchMedia(
  "(max-width:720px) and (min-height:561px), (max-width:720px) and (orientation:portrait)",
);
const count = projects.length;
const placard = $("#placard"), wallPreview = $("#dragonWallPreview"), wallBackdrop = $("#dragonWallBackdrop"), chamberControls = $("#chamberControls");
initInkMural(wallPreview, $("#inkPassage"), $("#inkToggle"));
placard.querySelector("button").onclick = () => showDetail(Math.max(0,active));
function positionPlacard(left, top, right, bottom) {
  if (portrait.matches) return;
  const w = Math.max(0,right-left);
  const labelWidth = Math.min(Math.max(w,180),380,width-2*22);
  placard.style.setProperty("--note-x",Math.max(22,Math.min(width-labelWidth-22,left))+"px");
  placard.style.setProperty("--note-y",Math.max(86,Math.min(height-145,bottom+10))+"px");
  placard.style.setProperty("--note-w",labelWidth+"px");
}
const number = (value) => String(value).padStart(2, "0");
const clamp = (value) => Math.max(0, Math.min(value, 1));
const ease = (x) => x * x * (3 - 2 * x);
const mix = (a, b, t) => a + (b - a) * t;

function artwork(project) {
  const art = document.createElement("span");
  art.className = project.cover === "/assets/vibin.webp" ? "art vibin" : "art";
  const img = new Image();
  img.decoding = "async";
  img.src = project.cover;
  img.alt = "";
  img.draggable = false;
  art.append(img);
  return art;
}

let metadata;
let selected = 0;
function showDetail(index) {
  selected = (index + count) % count;
  const project = projects[selected];
  $("#detailArt").replaceChildren(artwork(project));
  $("#projectState").textContent = project.category + " / " + project.status;
  $("#problem").textContent = project.problem;
  $("#solution").textContent = project.solution;
  const demo = $("#demo");
  demo.hidden = !project.demo;
  if (project.demo) demo.href = project.demo;
  const screen = $("#screen");
  screen.hidden = !project.screenshot;
  if (project.screenshot) {
    const img = new Image();
    img.src = project.screenshot;
    img.alt = project.name + " homepage";
    screen.replaceChildren(img);
  } else screen.replaceChildren();
  const info = $("#repository");
  info.textContent = "";
  metadata ??= fetch("/api/repos")
    .then((r) => r.json())
    .catch(() => []);
  metadata.then((repos) => {
    if (project !== projects[selected] || !Array.isArray(repos)) return;
    const repo = repos.find((r) => r.name === project.repo);
    if (repo?.pushed_at)
      info.textContent =
        "GitHub · " +
        (repo.language || "Source") +
        " · Updated " +
        new Date(repo.pushed_at).toLocaleDateString("en-GB");
  });
  $("#detailTitle").textContent = project.name;
  $("#description").textContent = project.description;
  $("#tech").textContent = project.tech;
  $("#source").href = "https://github.com/sudo-charan/" + project.repo;
  if (!dialog.open) dialog.showModal();
  if (!reduced.matches)
    $("#detailArt").animate(
      [
        { opacity: 0.3, transform: "scale(.97)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: 390, easing: "ease-out" },
    );
  dialog.scrollTop = 0;
}
$("#project .close").onclick = () => dialog.close();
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
  stop.id = "frame-" + project.id;
  stop.style.position = "absolute";
  hall.prepend(stop);
  const tick = document.createElement("a");
  tick.href = "#" + stop.id;
  tick.setAttribute("aria-label", project.name);
  const name = document.createElement("span");
  name.textContent = project.name;
  tick.append(name);
  tick.addEventListener("click", (event) => {
    if (!step || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    travel((i + 1) * step);
  });
  $(".rail").append(tick);

  const tile = document.createElement("button");
  tile.className = "tile";tile.dataset.cursor="Open";
  tile.append(artwork(project));
  const label = document.createElement("span");
  label.className = "row";
  const category = document.createElement("small");
  category.textContent = project.category;
  label.append(name.cloneNode(true), category);
  tile.append(label);
  $(".grid").append(tile);

  const frame = document.createElement("button");
  frame.className = "frame";frame.dataset.cursor="Open";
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
  cancelTravel();
  width = stage.clientWidth;
  height = stage.clientHeight;
  step = reduced.matches ? 0 : Math.round(height * (portrait.matches ? 1.08 : 1.20));
  hall.style.height = height + step * (count + 1) + "px";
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
  const maxWidth = Math.min(width * (mobile ? 0.8 : 0.46), height * (mobile ? 0.53 : 0.88));
  const opening = mobile
    ? [
        [0.625, 0.49, 0.66],
        [0.216, 0.55, 0.3],
        [0.4, 0.59, 0.18],
      ]
    : [
        [0.775, 0.403, 0.30],
        [0.501, 0.45, 0.171],
        [0.617, 0.493, 0.124],
      ];
  const ending = step ? clamp(scrollY / step - count) : 0;
  const fade = 1 - ease(clamp(progress * 1.65));
  intro.style.translate = "0 " + (-40 * (1-fade)) + "px";
  intro.style.opacity = fade;
  intro.inert = fade < 0.4;
  $(".shadow").style.opacity = mobile ? 1-.88*ease(ending) : fade;
  $(".print").style.transform = "scale(" + (1 + progress * 0.095 + ending*.13) + ")";
  $(".room").style.opacity = 1 - 0.3 * focus;
  stage.exitProgress = ending;
  const immersive = renderScene && stage.classList.contains("immersive") && !reduced.matches;
  if (!immersive && progress > count - 1.1) prepareInkMural(wallPreview);
  wallPreview.hidden = immersive || ending < .02;
  wallBackdrop.hidden=wallPreview.hidden;
  if (!wallPreview.hidden) {
    const widthPx=Math.min(width*.87,roomHeight*1.65)*mix(.30,1,ease(ending));
    wallPreview.style.width=widthPx+"px";
    wallPreview.style.height=(widthPx/3)+"px";
    wallPreview.style.top=mix(roomHeight*.41,roomHeight*.39,ease(ending))+"px";
    wallPreview.style.opacity=ease(clamp(ending*2.5));
    wallBackdrop.style.width=Math.min(width*.98,widthPx*1.114)+"px";
    wallBackdrop.style.height=(roomHeight*mix(.32,.71,ease(ending)))+"px";
    wallBackdrop.style.top=(roomHeight*mix(.24,.065,ease(ending)))+"px";
    wallBackdrop.style.opacity=ease(clamp(ending*2.25));
    wallPreview.inert=ending<.62;
  }
  chamberControls.hidden=ending<.64 || !step;
  const current = progress < .58 ? -1 : Math.max(0, Math.round(progress)-1);
  const rest = 1 - ease(clamp(Math.abs(progress - Math.round(progress)) * 1.8));
  placard.hidden = current < 0 || ending > .2 || !step;
  placard.inert = rest < .35 || !!travelling;
  placard.style.opacity = Math.max(0,rest);
  const inExhibit = progress>.64 && scrollY <= hall.offsetHeight-height+2 && !document.body.classList.contains("recruiter");
  document.body.classList.toggle("in-exhibition",inExhibit);
  document.body.classList.toggle("at-dragon-wall",ending>.42 && inExhibit);
  $("#galleryExit").hidden = !inExhibit || ending>.42;
  caption.hidden = current < 0 || ending > .4;
  caption.inert = !!travelling;
  explore.hidden = current >= 0;
  stage.classList.toggle("viewing", current >= 0);
  stage.classList.toggle("ending", ending > .4);
  $(".rail").inert = false;
  if (current !== active || !step) {
    active = current;

    frames.forEach(({ tick }, i) => {
      if (i === active) tick.setAttribute("aria-current", "true");
      else tick.removeAttribute("aria-current");
    });
    if (active >= 0) {
      $("#counter").textContent = number(active + 1) + " / " + number(count);
      $("#inspect").textContent = projects[active].name;
      placard.classList.toggle("west", active % 2 === 0);
      placard.querySelector("p").textContent = projects[active].description.split(/(?<=[.!?])\s+/)[0];
      placard.querySelector("small").textContent = projects[active].tech;
    }
  }
  if (immersive) {
    renderScene(progress, mobile);
    return;
  }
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
    const x = width * mix(start[0], 0.5 + side * ((mobile ? shift * 0.89 : 0.225 * scale) + retreat * 1.25), focus);
    const y =
      roomHeight * mix(start[1], (mobile ? 0.58 : 0.465) + 0.04 * depth * scale - 0.07 * retreat, focus);
    if(i===active) positionPlacard(x-w/2,y-w*.28125,x+w/2,y+w*.28125);
    const angle = mix(-side * 7, -side * 12 * clamp(depth + retreat), focus);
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
      opacity: opacity * (1 - ending),
      zIndex: 10 - i,
      filter: "brightness(" + light + ") grayscale(" + (i===0&&!focus?0:clamp(depth - .25 + focus*.3)) + ")",
      pointerEvents: opacity * (1-ending) > 0.6 ? "auto" : "none",
    });
    frame.style.setProperty("--lines", i === 0 && progress < 1 ? 0.08 : clamp(depth));
    Object.assign(reflection.style, {
      width: w + "px",
      left: x + "px",
      top: roomHeight * 1.34 - y + "px",
      transform: transform + " scaleY(-1)",
      opacity: opacity * light * 0.24 * (1 - ending),
    });
  });
}
// Continuous distance-based camera control. Wheel deltas are bounded and integrated
// in time, rather than turning every wheel event into a full exhibit jump.
let travelling=0, steering=0, targetY=0, motorY=0, motorAt=0, lastDirection=0;
function cancelTravel() {
  cancelAnimationFrame(travelling);
  cancelAnimationFrame(steering);
  travelling=steering=0;
  targetY=motorY=scrollY;
  lastDirection=0;
}
function withinGallery() {
  return !!step && !document.body.classList.contains("recruiter") &&
    !document.querySelector("dialog[open]") && scrollY<=step*(count+1)+2;
}
function travel(target) {
  cancelTravel();
  const start=scrollY, distance=target-start;
  if (!step || reduced.matches || Math.abs(distance)<2) {
    scrollTo({top:target,behavior:"instant"});
    return;
  }
  // Deliberate multi-exhibit jumps use a short fade rather than a high-speed fly-through.
  if (Math.abs(distance)>step*1.6) {
    stage.animate([{opacity:.22},{opacity:1}],{duration:480});
    scrollTo({top:target,behavior:"instant"});
    return;
  }
  const begin=performance.now(), duration=Math.max(650,1550*Math.abs(distance)/step);
  function advance(now) {
    const t=clamp((now-begin)/duration);
    scrollTo({top:Math.round(start+distance*ease(t)),behavior:"instant"});
    travelling=t<1?requestAnimationFrame(advance):0;
    if(!travelling) render();
  }
  travelling=requestAnimationFrame(advance);
  caption.inert=placard.inert=true;
}
function steer(delta) {
  if(!withinGallery()||!delta) return;
  if(travelling) cancelTravel();
  if(!steering){motorY=targetY=scrollY;motorAt=performance.now();}
  const direction=Math.sign(delta);
  if(lastDirection && direction!==lastDirection) targetY=motorY;
  lastDirection=direction;
  const limit=step*.48;
  targetY=Math.max(0,Math.min(step*(count+1),motorY+limit,Math.max(motorY-limit,targetY+delta)));
  if(steering) return;
  function advance(now) {
    const dt=Math.min(.05,Math.max(.001,(now-motorAt)/1000));motorAt=now;
    const diff=targetY-motorY;
    if(Math.abs(diff)<1.5){motorY=targetY;scrollTo({top:Math.round(motorY),behavior:"instant"});steering=0;lastDirection=0;render();return;}
    // Limit forward speed to 0.62 exhibits per second, taper to rest.
    const speed=Math.sign(diff)*Math.min(step*.62,Math.max(16,Math.abs(diff)*5.1));
    motorY+=Math.sign(diff)*Math.min(Math.abs(diff),Math.abs(speed)*dt);
    scrollTo({top:Math.round(motorY),behavior:"instant"});
    steering=requestAnimationFrame(advance);
  }
  steering=requestAnimationFrame(advance);
}
function move(delta) {
  if(!withinGallery()||travelling) return;
  const p=scrollY/step, next=delta>0?Math.floor(p+.04)+1:Math.ceil(p-.04)-1;
  if(next>count+1){cancelTravel();$("#work").scrollIntoView();}
  else travel(Math.max(0,next)*step);
}
window.addEventListener("wheel",event=>{
  if(!withinGallery()||event.ctrlKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||!event.deltaY)return;
  const direction=Math.sign(event.deltaY);
  if(!travelling&&!steering && scrollY>=step*(count+1)-2 && direction>0)return;
  if(!travelling&&!steering && scrollY<=0 && direction<0)return;
  event.preventDefault();
  const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?height:1);
  steer(direction*Math.min(Math.abs(pixels)*1.15,step*.26));
},{passive:false});
window.addEventListener("hashchange",cancelTravel);
document.querySelectorAll("a[href^=\"#\"]:not(.rail a)").forEach(a=>a.addEventListener("click",cancelTravel));
$("#recruiter").addEventListener("click",cancelTravel);
document.addEventListener("visibilitychange",()=>{if(document.hidden)cancelTravel();});
explore.onclick = () => move(1);
$("#enter").onclick = () => step ? move(1) : $("#work").scrollIntoView();
$("#replay").onclick = () => {
  cancelTravel();
  scrollTo({top:0,behavior:"instant"});
  if (!reduced.matches) stage.animate([{opacity:.2},{opacity:1}],{duration:700});
};
$("#inspect").onclick = () => showDetail(active);
document.querySelectorAll("[data-step]").forEach((button) => {
  button.onclick = () => move(Number(button.dataset.step));
});
document.addEventListener("keydown", (event) => {
  if (
    event.target.matches("input,textarea,select") ||
    document.querySelector("dialog:not(#project)[open]") ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey
  )
    return;
  const delta = ["ArrowRight","ArrowDown","PageDown"].includes(event.key) ? 1 : ["ArrowLeft","ArrowUp","PageUp"].includes(event.key) ? -1 : 0;
  if (!delta) return;
  if (document.body.classList.contains("recruiter") && !dialog.open)return;
  if (dialog.open) { if (["ArrowLeft","ArrowRight"].includes(event.key)) showDetail(selected + delta); }
  else if (withinGallery()) { event.preventDefault(); move(delta); }
});
window.addEventListener(
  "scroll",
  () => {
    if (scrollY > hall.offsetHeight-height+2) document.body.classList.remove("in-exhibition","at-dragon-wall");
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

function initScene() {
  if (
    !reduced.matches &&
    !navigator.connection?.saveData &&
    !new URLSearchParams(location.search).has("lite")
  ) {
    const meter = $("#loading progress"), load=$("#loading");
    load.hidden=false;
    const reveal = () => {
      if (load.classList.contains("ready")) return;
      load.classList.add("ready");
      load.inert = true;
      setTimeout(()=>load.hidden=true,650);
    };
    const timeout=setTimeout(reveal,4000);
    window.addEventListener("scroll",reveal,{once:true,passive:true});
    import("./scene.js")
      .then(({ createScene }) =>
        createScene(stage, projects, showDetail, (value) => {meter.value=value;load.querySelector("small").textContent=Math.round(100*value)+"%"}, positionPlacard),
      )
      .then((draw) => {
        if (!draw) return;
        renderScene = draw;
        stage.classList.add("immersive");
        render();
      })
      .catch(() => {stage.classList.remove("immersive");stage.querySelector(".webgl")?.remove();renderScene=null;render();})
      .finally(()=>{clearTimeout(timeout); requestAnimationFrame(reveal)});
  }
}
if (new URLSearchParams(location.search).get("view") !== "recruiter") initScene();
else
  document.querySelector("#recruiter").addEventListener(
    "click",
    () =>
      requestAnimationFrame(() => {
        layout();
        initScene();
      }),
    { once: true },
  );
// Opt-in ambient chord. Pause it whenever the page is in the background.
let audio, gain;
const sound = $("#sound");
if (!window.AudioContext) sound.hidden = true;
function volume() {
  if (!gain) return;
  const audible = sound.getAttribute("aria-pressed") === "true" && !document.hidden;
  gain.gain.setTargetAtTime(audible ? 0.019 : 0, audio.currentTime, 0.22);
}
sound.onclick = () => {
  if (!audio) {
    audio = new AudioContext();
    gain = audio.createGain();
    gain.gain.value = 0;
    gain.connect(audio.destination);
    for (const frequency of [110, 164.81, 220.3, 277.18]) {
      const note = audio.createOscillator();
      note.frequency.value = frequency;
      note.connect(gain);
      note.start();
    }
  }
  audio.resume();
  const on = sound.getAttribute("aria-pressed") !== "true";
  sound.setAttribute("aria-pressed", String(on));
  sound.textContent = on ? "Sound on" : "Sound off";
  volume();
};
document.addEventListener("visibilitychange", volume);

// Touch dragging moves continuously, with the same velocity cap as a mouse wheel.
let startTouch, touchMoved=false;
stage.addEventListener("touchstart",event=>{
  const t=event.touches[0];
  startTouch=event.touches.length===1&&withinGallery()&&!event.target.closest("nav,a,button:not(.frame),article,#dragonWallPreview") ? [t.clientX,t.clientY]:null;
  touchMoved=false;
},{passive:true});
stage.addEventListener("touchmove",event=>{
  if(!startTouch||!withinGallery()||!event.cancelable)return;
  const t=event.touches[0],dx=startTouch[0]-t.clientX,dy=startTouch[1]-t.clientY;
  if(!touchMoved&&Math.max(Math.abs(dx),Math.abs(dy))<6)return;
  if(scrollY>=step*(count+1)-2&&dy>0)return;
  event.preventDefault();touchMoved=true;
  steer(Math.abs(dx)>Math.abs(dy)?dx*1.7:dy*1.7);
  startTouch=[t.clientX,t.clientY];
},{passive:false});
stage.addEventListener("touchend",()=>{startTouch=null;},{passive:true});
stage.addEventListener("touchcancel",()=>{startTouch=null;touchMoved=false;},{passive:true});
stage.addEventListener("click",event=>{if(touchMoved){event.preventDefault();event.stopImmediatePropagation();touchMoved=false;}},true);
import { tools } from "./tools.js";
tools(data, showDetail);
