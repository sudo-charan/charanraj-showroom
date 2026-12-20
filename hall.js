import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { surface, mirrorFloor } from "./museum.js";
const $ = (s) => document.querySelector(s);
export async function create(groups, select) {
  const web = new T.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
  const canvas = web.domElement;
  $("#space").append(canvas);
  web.shadowMap.enabled = innerWidth > 900;
  web.shadowMap.type = T.PCFShadowMap;
  const world = new T.Scene(),
    eye = new T.PerspectiveCamera(58, 1, 0.08, 40);
  world.background = new T.Color(0x100e0b);
  world.fog = new T.FogExp2(0x100c09, 0.029);
  const mat = (color, metalness = 0, roughness = 0.68) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const stone = mat(0x473e38),
    wood = mat(0xffffff, 0.03, 0.42),
    brass = mat(0xe8ab5f, 0.65, 0.27),
    panel = mat(0x421b17),
    box = new T.BoxGeometry();
  const worker = new Worker(new URL("./grain.worker.js", import.meta.url), { type: "module" });
  worker.onmessage = ({ data }) => {
    const tex = new T.DataTexture(data, 256, 256);
    tex.colorSpace = T.SRGBColorSpace;
    tex.magFilter = T.LinearFilter;
    tex.needsUpdate = true;
    wood.map = tex;
    wood.needsUpdate = true;
    render();
  };
  worker.postMessage(1);
  function mesh(parent, g, m, x, y, z, w = 1, h = 1, d = 1) {
    const a = new T.Mesh(g, m);
    a.position.set(x, y, z);
    a.scale.set(w, h, d);
    parent.add(a);
    return a;
  }
  function block(parent, m, ...values) {
    return mesh(parent, box, m, ...values);
  }
  const floor = mat(0xffffff, 0.04, 0.26);
  floor.map = await surface(web, 18);
  floor.map.repeat.set(5, 5);
  floor.bumpMap = floor.map;
  floor.bumpScale = 0.015;
  if (innerWidth > 900) {
    floor.transparent = true;
    floor.opacity = 0.83;
    floor.depthWrite = false;
    mirrorFloor(world, 18, 0);
  }
  const ground = mesh(world, new T.PlaneGeometry(18, 18), floor, 0, 0, 0);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  const wall = block(world, stone, 0, 8, 0, 17, 0.3, 17);
  for (let n = 0; n < 4; n++) {
    const side = new T.Group();
    world.add(side);
    side.rotation.y = (n * Math.PI) / 2;
    block(side, panel, 0, 4, -8, 16, 8, 0.15).receiveShadow = true;
    block(side, wood, 0, 0.65, -7.82, 16, 1.3, 0.2);
    for (const y of [0.08, 1.29, 5.28, 5.46, 7.75]) block(side, brass, 0, y, -7.68, 16, 0.045, 0.08);
    for (let i = -7; i <= 7; i += 2) {
      block(side, wood, i, 3.2, -7.68, 0.14, 6.4, 0.25).castShadow = true;
      block(side, brass, i, 3.2, -7.54, 0.032, 6.4, 0.025);
    }
    for (const x of [-6, -2, 2, 6])
      mesh(side, new T.TorusGeometry(1.94, 0.075, 6, 28, Math.PI), brass, x, 5.5, -7.56);
  }
  const glow = new T.HemisphereLight(0xffedcd, 0xcfa186, 1.1);
  world.add(glow);
  const lamp = new T.PointLight(0xffcea1, 120, 20);
  lamp.position.y = 5.8;
  world.add(lamp);
  const key = new T.SpotLight(0xffdbab, 155, 14, 0.62, 0.68);
  key.castShadow = true;
  key.shadow.bias = -0.0005;
  key.shadow.mapSize.set(512, 512);
  world.add(key, key.target);
  const exhibits = new T.Group();
  world.add(exhibits);
  const loader = new T.TextureLoader(),
    cache = new Map(),
    ray = new T.Raycaster();
  let active = -1,
    focus = 0,
    yaw = 0,
    pitch = 0,
    drag,
    previous = 0,
    raf,
    composer,
    disposed = false,
    scale = 1,
    slow = 0;
  const keys = new Set(),
    dir = new T.Vector3();
  function plaque(name, note) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 576;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#191210";
    ctx.fillRect(0, 0, 1024, 576);
    ctx.strokeStyle = "#bb945d";
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, 980, 532);
    ctx.textAlign = "center";
    ctx.fillStyle = "#deb47d";
    ctx.font = "48px Georgia";
    ctx.fillText("✦", 512, 167);
    ctx.font = "60px Georgia";
    ctx.fillStyle = "#fff2dc";
    ctx.fillText(name, 512, 295, 918);
    ctx.font = "32px sans-serif";
    ctx.fillStyle = "#dab67d";
    ctx.fillText(note, 512, 385, 900);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  function render() {
    if (disposed || document.hidden) return;
    eye.rotation.set(pitch, yaw, 0, "YXZ");
    eye.updateMatrixWorld();
    if (composer) composer.render();
    else web.render(world, eye);
  }
  function resize() {
    web.setPixelRatio(
      Math.min(1.5, devicePixelRatio, Math.sqrt(1800000 / (innerWidth * innerHeight))) * scale,
    );
    web.setSize(innerWidth, innerHeight);
    eye.aspect = innerWidth / innerHeight;
    eye.fov = innerWidth < 700 ? Math.min(98, (2 * Math.atan(0.424 / eye.aspect) * 180) / Math.PI) : 56;
    eye.updateProjectionMatrix();
    composer?.setSize(innerWidth, innerHeight);
    render();
  }
  function display(r, i) {
    if (active !== r) {
      active = r;
      panel.color.set([0x451c19, 0x143336, 0x362848][r]);
      exhibits.clear();
      const list = groups[r][1],
        count = list.length;
      list.forEach(([name, note, url, cover], j) => {
        const angle = (j * Math.PI * 2) / Math.max(count, 4),
          a = new T.Group();
        exhibits.add(a);
        a.position.set(Math.sin(angle) * 5.7, 2.22, -Math.cos(angle) * 5.7);
        a.rotation.y = -angle;
        const w = Math.min(4, 26 / count),
          h = w * 0.5625;
        block(a, wood, 0, 0, -0.09, w + 0.28, h + 0.28, 0.18).castShadow = true;
        block(a, brass, 0, 0, 0.02, w + 0.1, h + 0.1, 0.055);
        const id = r + "-" + j;
        if (!cache.has(id)) {
          const m = new T.MeshBasicMaterial({ map: plaque(name, note) });
          cache.set(id, m);
          if (cover)
            loader.load(
              cover,
              (t) => {
                if (disposed) {
                  t.dispose();
                  return;
                }
                t.colorSpace = T.SRGBColorSpace;
                m.map.dispose();
                m.map = t;
                render();
              },
              undefined,
              () => {},
            );
        }
        mesh(a, new T.PlaneGeometry(w, h), cache.get(id), 0, 0, 0.06).userData.index = j;
        for (const x of [-w * 0.4, w * 0.4]) block(a, brass, x, 3, -0.13, 0.023, 6, 0.023);
      });
    }
    focus = i;
    const a = exhibits.children[i];
    yaw = a.rotation.y;
    pitch = 0.025;
    eye.position.set(0, 2, 0);
    key.position.set(a.position.x * 0.55, 5.3, a.position.z * 0.55);
    key.target.position.copy(a.position);
    for (const [j, b] of exhibits.children.entries()) b.children[1].material = j === i ? brass : stone;
    render();
  }
  new GLTFLoader().load(
    "/assets/rose.glb",
    (g) => {
      if (disposed) return;
      for (let n = 0; n < 4; n++) {
        const obj = g.scene.clone();
        obj.rotation.y = (n * Math.PI) / 2;
        obj.position.set(-Math.sin(obj.rotation.y) * 7.42, 5.74, -Math.cos(obj.rotation.y) * 7.42);
        world.add(obj);
      }
      render();
    },
    undefined,
    () => {},
  );
  function tick(now) {
    raf = 0;
    if (!keys.size || document.hidden) return;
    if (previous && now - previous > 40 && ++slow >= 6 && scale > 0.6) {
      scale *= 0.82;
      slow = 0;
      resize();
    }
    const dt = Math.min(0.055, (now - previous) / 1000);
    previous = now;
    const k = (s) => Number(keys.has(s));
    yaw += (k("arrowleft") - k("arrowright")) * dt * 1.7;
    dir
      .set(k("d") - k("a"), 0, k("s") - k("w") + k("arrowdown") - k("arrowup"))
      .normalize()
      .applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
    eye.position.addScaledVector(dir, dt * 3.1).clampLength(0, 20);
    const l = Math.hypot(eye.position.x, eye.position.z);
    if (l > 4.5) {
      eye.position.x *= 4.5 / l;
      eye.position.z *= 4.5 / l;
    }
    render();
    raf = requestAnimationFrame(tick);
  }
  function press(k) {
    keys.add(k);
    if (!raf) {
      previous = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }
  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowright", "arrowleft"].includes(k)) {
      e.preventDefault();
      press(k);
    }
  });
  addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  addEventListener("blur", () => keys.clear());
  document.querySelectorAll("[data-key]").forEach((b) => {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      press(b.dataset.key);
    };
    b.onlostpointercapture = () => keys.delete(b.dataset.key);
  });
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, yaw, pitch];
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    yaw = drag[2] + (e.clientX - drag[0]) * 0.005;
    pitch = T.MathUtils.clamp(drag[3] + (e.clientY - drag[1]) * 0.005, -0.8, 0.88);
    render();
  };
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 6) {
      ray.setFromCamera(
        { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 },
        eye,
      );
      const hit = ray.intersectObject(exhibits).find((a) => a.object.userData.index != null);
      if (hit) {
        if (focus === hit.object.userData.index) $("#inspectWork").click();
        else select(active, hit.object.userData.index);
      }
    }
    drag = null;
  };
  canvas.onpointercancel = () => (drag = null);
  addEventListener("resize", resize);
  resize();
  $("#fx").onclick = async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      if (composer) {
        composer.disposeAll();
        composer = null;
      } else {
        const { cinema } = await import("./cinema.js");
        composer = cinema(web, world, eye);
      }
      b.setAttribute("aria-pressed", String(!!composer));
      render();
    } finally {
      b.disabled = false;
    }
  };
  addEventListener("pagehide", (e) => {
    if (e.persisted) return;
    disposed = true;
    cancelAnimationFrame(raf);
    worker.terminate();
    composer?.disposeAll();
    world.traverse((o) => {
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
      o.getRenderTarget?.().dispose();
    });
    cache.forEach((m) => {
      m.map.dispose();
      m.dispose();
    });
    web.dispose();
  });
  return { select: display };
}
