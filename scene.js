import { fittings } from "./decor.js";
import { architecture, surface, mirrorFloor, beam } from "./museum.js";
import * as T from "three";

// Distances are measured in metres. Each exhibit hangs in its own bay.
const pitch = 8,
  span = 4.25,
  height = (span * 9) / 16;
const side = (i) => (i % 2 ? -1 : 1);
const mix = T.MathUtils.lerp;
const smooth = (x) => T.MathUtils.smoothstep(x, 0, 1);
export async function createScene(
  stage,
  projects,
  open,
  ready,
  settings = {},
  positionPlate = () => {},
) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) return;
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, 1, 0.1, 58);
  scene.fog = new T.FogExp2(0x100b08, 0.027);
  scene.add(new T.HemisphereLight(0xffeddb, 0x74665b, 1.15));
  const key = new T.SpotLight(0xffdfb1, 98, 21, 0.68, 0.8);
  scene.add(key, key.target);
  const fill = new T.DirectionalLight(0xffeee6, 1.2);
  fill.position.set(-2, 5, 4);
  scene.add(fill);
  const metal = new T.MeshStandardMaterial({
    color: 0xc5a36a,
    metalness: 0.52,
    roughness: 0.36,
  });
  const ebony = new T.MeshStandardMaterial({
    color: 0x282526,
    roughness: 0.66,
  });
  const stone = new T.MeshStandardMaterial({
    color: 0x42291d,
    roughness: 0.86,
  });
  const box = new T.BoxGeometry(),
    loader = new T.TextureLoader();
  function block(group, mat, x, y, z, w, h, d) {
    const mesh = new T.Mesh(box, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    group.add(mesh);
  }

  let raf;
  const intensity = { soft: 0.72, bright: 1.28 }[settings.light] || 1;
  const swing = { gentle: 0.48, still: 0 }[settings.motion] ?? 1;
  const canReflect =
    (navigator.deviceMemory || 8) >= 4 &&
    innerWidth >= 1000 &&
    (navigator.hardwareConcurrency || 4) >= 4;
  const length = Math.max(96, projects.length * pitch + 40),
    center = 18 - length / 2;
  const decor = fittings(scene, () => {
    if (stage.classList.contains("immersive")) schedule();
  });
  architecture(scene, stone, metal, pitch, projects.length, decor);
  const marble = await surface(renderer, length);
  const mirror = canReflect ? mirrorFloor(scene, length, center) : null;
  const rays = beam(scene);
  const rim = new T.PointLight(0xc87841, 64, 12);
  scene.add(rim);
  if (canReflect) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.01;
  }
  const ground = new T.Mesh(
    new T.PlaneGeometry(24, length),
    new T.MeshStandardMaterial({
      map: marble,
      roughness: 0.29,
      transparent: true,
      opacity: canReflect ? 0.71 : 0.79,
      depthWrite: false,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = center;
  ground.receiveShadow = true;
  ground.renderOrder = 3;
  scene.add(ground);
  const faces = [],
    mounts = [];
  let loaded = 0;
  await Promise.all(
    projects.map(async (p, i) => {
      const texture = await loader
        .loadAsync(p.screenshot || p.cover)
        .catch(() => loader.loadAsync(p.cover));
      if (texture.image.width > 1280 || (innerWidth < 721 && texture.image.width > 768)) {
        const small = document.createElement("canvas");
        small.width = innerWidth < 721 ? 768 : 1280;
        small.height = Math.round((small.width * texture.image.height) / texture.image.width);
        small.getContext("2d").drawImage(texture.image, 0, 0, small.width, small.height);
        texture.image = small;
      }
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
      if (!p.screenshot && p.cover === "/assets/vibin.webp") {
        const logo = document.createElement("canvas");
        logo.width = 1280;
        logo.height = 720;
        const c = logo.getContext("2d");
        c.drawImage(texture.image, 0, 0, 1280, 720);
        c.fillStyle = "#161311";
        c.font = "italic 1000 152px Arial, sans-serif";
        c.fillText("VIBIN", 76, 365);
        texture.image = logo;
      }
      const mount = new T.Group();
      scene.add(mount);

      block(mount, ebony, 0, 0, 0, span + 0.24, height + 0.24, 0.18);
      block(mount, metal, 0, 0, 0.09, span + 0.17, height + 0.17, 0.03);
      block(mount, ebony, 0, 0, 0.115, span + 0.13, height + 0.13, 0.04);
      block(mount, metal, 0, 0, 0.14, span + 0.035, height + 0.035, 0.015);

      const chain = new T.InstancedMesh(new T.TorusGeometry(0.022, 0.006, 5, 10), metal, 180);
      const link = new T.Object3D();
      for (let n = 0; n < 180; n++) {
        link.position.set(n < 90 ? -1.76 : 1.76, 1.39 + (n % 90) * 0.058, 0);
        link.rotation.y = n % 2 ? 0.98 : 0;
        link.scale.set(1, 1.8, 1);
        link.updateMatrix();
        chain.setMatrixAt(n, link.matrix);
      }
      mount.add(chain);
      const art = new T.Mesh(
        new T.PlaneGeometry(span, height),
        new T.MeshBasicMaterial({ map: texture }),
      );
      // Bias the mip level for exhibits beyond the current focal plane.
      const defocus = { value: 0 };
      art.material.onBeforeCompile = (shader) => {
        shader.uniforms.defocus = defocus;
        shader.fragmentShader =
          "uniform float defocus;\n" +
          shader.fragmentShader.replace(
            "#include <map_fragment>",
            `vec4 printColor = texture2D(map,vMapUv,defocus);
             float ink = dot(printColor.rgb,vec3(.2126,.7152,.0722));
             vec3 paper = vec3(1.0,.91,.79) * ink * (.68+.23*cos(gl_FragCoord.y*2.09));
             diffuseColor *= vec4(mix(printColor.rgb,paper,defocus),printColor.a);`,
          );
      };
      art.userData.defocus = defocus;
      art.position.z = 0.156;
      art.castShadow = true;
      const sample = document.createElement("canvas");
      sample.width = sample.height = 1;
      const pixel = sample.getContext("2d");
      pixel.drawImage(texture.image, 0, 0, 1, 1);
      const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data;
      const color = new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace);
      const peak = Math.max(color.r, color.g, color.b, 0.02);
      color.multiplyScalar(1 / peak);
      art.userData.index = i;
      mount.add(art);
      const reflection = new T.Mesh(
        art.geometry,
        new T.MeshBasicMaterial({
          map: texture,
          color: 0xc2b39e,
          transparent: true,
          opacity: 0.65,
        }),
      );
      reflection.scale.y = -1;
      reflection.renderOrder = 1;
      scene.add(reflection);
      faces[i] = art;
      mounts[i] = { mount, art, reflection, color };
      ready(++loaded / projects.length);
    }),
  );
  const ray = new T.Raycaster();
  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: 1 - ((event.clientY - rect.top) / rect.height) * 2,
      },
      camera,
    );
    return ray.intersectObjects(faces, false).find((hit) => hit.object.parent.visible)?.object
      .userData.index;
  }
  function inspect(i) {
    if (i === undefined || zoom) return;
    if (quality <= 0.56) {
      open(i);
      return;
    }
    zoom = { index: i, at: performance.now() };
    schedule();
  }
  draw.inspect = inspect;
  canvas.onclick = (e) => inspect(pick(e));
  let hover;
  canvas.onpointerleave = () => {
    hover = undefined;
    schedule();
  };
  canvas.onpointermove = (e) => {
    hover = pick(e);
    if (hover !== undefined) canvas.dataset.cursor = "Open";
    else delete canvas.dataset.cursor;
  };
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "webgl";
  stage.insertBefore(canvas, stage.querySelector(".shadow"));

  const dustGeometry = new T.BufferGeometry();
  const particles = new Float32Array(3 * 800);
  for (let j = 0; j < particles.length; j += 3) {
    particles[j] = Math.random() * 16 - 8;
    particles[j + 1] = Math.random() * 7;
    particles[j + 2] = Math.random() * 54 - 42;
  }
  dustGeometry.setAttribute("position", new T.BufferAttribute(particles, 3));
  const dust = new T.Points(
    dustGeometry,
    new T.PointsMaterial({
      size: 0.018,
      color: 0xf4daa2,
      opacity: 0.37,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  let width = 0,
    h = 0,
    pan = 0,
    tilt = 0,
    currentX = 0,
    currentY = 0,
    last = 0,
    small = false;
  let zoom,
    slow = 0,
    quality = canReflect ? 1 : 0.78,
    previousTime = 0,
    velocity = 0,
    swingStart = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stopZoom = () => {
    if (zoom) {
      zoom = null;
      schedule();
    }
  };
  addEventListener("wheel", stopZoom, { passive: true });
  addEventListener("touchstart", stopZoom, { passive: true });
  addEventListener("keydown", stopZoom);
  document.querySelector("#project").addEventListener("close", () => {
    zoom = null;
    schedule();
  });
  window.addEventListener("museum-light", schedule);
  document.addEventListener("visibilitychange", schedule);
  const move = (e) => {
    if (
      e.pointerType !== "mouse" ||
      small ||
      stage.exitProgress >= 1 ||
      scrollY > stage.parentNode.offsetHeight
    )
      return;
    pan = (e.clientX / width - 0.5) * 0.26;
    tilt = (e.clientY / h - 0.5) * 0.15;
    schedule();
  };
  window.addEventListener("pointermove", move, { passive: true });
  function schedule() {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (
          !stage.clientWidth ||
          reduced.matches ||
          document.hidden ||
          !stage.classList.contains("immersive") ||
          scrollY > stage.parentNode.offsetHeight
        )
          return;
        draw(last, small);
      });
  }

  const corner = new T.Vector3();
  function draw(progress, mobile) {
    const w = stage.clientWidth,
      viewHeight = Math.round(stage.clientHeight * (mobile ? 0.7 : 1));
    if (!w || !viewHeight) return;
    const eco = document.body.classList.contains("saving");
    if (eco !== draw.eco) {
      draw.eco = eco;
      width = 0;
      if (mirror) mirror.visible = !eco && quality > 0.56;
      renderer.shadowMap.enabled = canReflect && !eco && quality > 0.56;
    }
    const now = performance.now(),
      elapsed = now - previousTime;
    previousTime = now;
    if (elapsed <= 35) slow = Math.max(0, slow - 0.25);
    if (
      !eco &&
      elapsed > 35 &&
      elapsed < 240 &&
      !draw.ambient &&
      (slow += elapsed > 100 ? 3 : 1) >= 8 &&
      quality > 0.56
    ) {
      quality = Math.max(0.55, quality - 0.22);
      slow = 0;
      width = 0;
      if (mirror) mirror.visible = false;
      renderer.shadowMap.enabled = false;
    }
    draw.ambient = false;
    if (width !== w || h !== viewHeight) {
      width = w;
      h = viewHeight;
      renderer.setPixelRatio(
        Math.min(devicePixelRatio, mobile ? 1.3 : 1.6, Math.sqrt(2100000 / (w * h))) *
          (eco ? 0.52 : quality),
      );
      renderer.setSize(w, h);
    }
    const aspect = w / h,
      enter = smooth(progress);
    const i = Math.floor(progress),
      t = progress - i;
    const focusDepth = mobile ? 4.7 : 6.15;
    const fovWidth = mix(
      mobile ? 1.21 : Math.max(1.55, aspect * 0.79),
      mobile ? Math.max(1.36, aspect * 1.38) : Math.max(1.84, aspect * 1.07),
      enter,
    );
    const distance = mix(mobile ? 7.25 : 10.65, focusDepth, enter);
    const offset = mobile ? 1.43 : 2.53;
    const previous = i ? side(i - 1) * offset : 0;
    const x = mix(previous, side(i) * offset, smooth(t));
    const path = i < 1 ? 0 : i - 1 + mix(t, smooth(t), 0.87);
    const exit = smooth(stage.exitProgress || 0);
    const z = distance - path * pitch - exit * 6.6;
    if (progress !== last) {
      velocity = T.MathUtils.clamp(0.6 * velocity + 0.1 * (progress - last), -0.017, 0.017);
      swingStart = now;
    }
    const age = (now - swingStart) * 0.001;
    const sway = swing * velocity * Math.sin(3.2 * age) * Math.exp(-2.2 * age);
    if (age > 1.6) velocity = 0;
    if (!eco && swing && velocity && age < 1.6 && quality > 0.56) schedule();
    const y = mix(mobile ? 2.35 : 1.46, 2.34, enter);
    last = progress;
    small = mobile;
    currentX = mix(currentX, mobile ? 0 : pan, 0.18);
    currentY = mix(currentY, mobile ? 0 : tilt, 0.18);
    // A central path leaves the following exhibit visible across the aisle.
    camera.position.set((mobile ? x : x * 0.08) * (1 - exit) + currentX, y + currentY, z);
    let push = 0;
    if (zoom) {
      push = smooth((now - zoom.at) / 380);
      camera.position.x = mix(camera.position.x, side(zoom.index) * offset, push * 0.86);
      camera.position.y = mix(camera.position.y, 2.45, push * 0.86);
      camera.position.z -= Math.min(2.1, Math.max(0, z + zoom.index * pitch - 3.6)) * push;
      if (push < 1) schedule();
      else if (!zoom.opened) {
        zoom.opened = true;
        open(zoom.index);
      }
    }
    dust.position.y = 0.21 * Math.sin(progress * 2) + currentY + sway * 3;
    dust.position.x = currentX * 3 + Math.sin(progress) * 0.27;
    if (!mobile && Math.abs(currentX - pan) + Math.abs(currentY - tilt) > 0.004) schedule();

    camera.fov = (2 * Math.atan(fovWidth / (2 * aspect)) * 180) / Math.PI;
    camera.setViewOffset(
      w,
      h,
      -w *
        (1 - push) *
        (mobile
          ? -0.056 * (1 - enter)
          : 0.141 * (1 - enter) +
            (0.22 - (offset * 0.92) / (focusDepth * fovWidth)) * (x / offset) * enter * (1 - exit)),
      h * (mobile ? -0.05 * enter : mix(0.05, 0.026, enter)) * (1 - push),
      w,
      h,
    );
    camera.rotation.y = mobile ? 0 : -0.035 * Math.sin(t * Math.PI) * side(i) * (1 - push);
    camera.zoom = 1 + push * 0.1;
    camera.updateProjectionMatrix();
    const a = mounts[Math.max(0, i - 1)].color,
      b = mounts[Math.min(i, mounts.length - 1)].color;
    const mood = document.body.dataset.season,
      moon = mood === "zen",
      dawn = mood === "dawn";
    const daylight = dawn || document.body.dataset.light === "day";
    scene.fog.color.set(moon ? 0x192943 : dawn ? 0xc58e86 : 0x100b08);
    fill.color.set(moon ? 0x8ebdff : dawn ? 0xffd5de : 0xffeee6);
    decor.light(mood, now, swing && !eco);
    const theme = document.body.dataset.theme;
    rim.color.copy(a).lerp(b, smooth(t));
    if (theme === "mono") rim.color.set(0xc8c8c8);
    key.color.set(moon ? 0xb9dfff : daylight ? 0xffecd3 : 0xffd6a4).lerp(rim.color, 0.28);
    key.intensity =
      (daylight ? 156 : 105) * intensity * (1 + 0.16 * enter * Math.cos(t * Math.PI * 2));
    ground.material.opacity = mirror?.visible ? 0.72 - 0.045 * enter : 0.79;
    dustGeometry.setDrawRange(0, eco ? 0 : quality > 0.75 ? 800 : 240);
    fill.intensity = daylight ? 1.6 : 1;
    rim.position.set(mix(previous, side(i) * offset, smooth(t)), 2.1, z - focusDepth - 1.6);
    rays.position.set(x + 1, 3.87, z - focusDepth + 0.7);
    rays.rotation.z = -0.24 + 0.09 * Math.sin(progress * 2);
    rays.material.uniforms.tint.value.copy(key.color);
    rays.visible = !eco && quality > 0.56;
    key.position.set(x, 5.8, z - 1.35);
    key.target.position.set(x, 1.7, z - focusDepth);
    mounts.forEach(({ mount, art, reflection }, j) => {
      const dz = z + j * pitch;
      reflection.visible = mount.visible = dz > 0 && dz < 44;
      if (!mount.visible) return;
      reflection.visible = !mirror?.visible;
      const muted = j === hover || j === zoom?.index ? 0 : smooth((dz - distance - 1) / 6);
      art.userData.defocus.value = muted;
      reflection.material.opacity = 0.62 * (1 - smooth((dz - 6) / 12));
      const angle = -side(j) * 0.145 * smooth(Math.abs(progress - j - 1));
      mount.position.set(side(j) * offset, 2.47, -j * pitch);
      mount.rotation.set(sway, angle, 0, "YXZ");
      // The chain tops are the pivot, so a swing moves the lower edge most.
      mount.position.z -= 4.2 * Math.sin(sway);
      if (exit && j === projects.length - 1) mount.position.x += side(j) * exit * 3;
      mount.position.y += 4.2 * (1 - Math.cos(sway));
      reflection.position.copy(mount.position);
      reflection.position.y *= -1;
      reflection.rotation.set(-sway, angle, 0);
      const brightness = 1 - 0.74 * muted;
      art.material.color.setScalar(brightness);
    });
    decor.sway(now, eco ? 0 : swing);
    clearTimeout(draw.idle);
    if (
      !eco &&
      swing &&
      quality > 0.75 &&
      !document.hidden &&
      !stage.exitProgress &&
      scrollY < stage.parentNode.offsetHeight - stage.clientHeight
    )
      draw.idle = setTimeout(() => {
        draw.ambient = true;
        schedule();
      }, 100);

    renderer.render(scene, camera);
    // Project the outer frame, including its bevel, after the camera matrices update.
    const target = mounts[Math.max(0, Math.round(progress) - 1)].mount;
    if (target.visible && exit < 0.5) {
      let l = w,
        r = 0,
        top = h,
        bottom = 0;
      for (const sx of [-1, 1])
        for (const sy of [-1, 1]) {
          corner
            .set((sx * (span + 0.24)) / 2, (sy * (height + 0.24)) / 2, 0.15)
            .applyMatrix4(target.matrixWorld)
            .project(camera);
          const px = ((1 + corner.x) * w) / 2,
            py = ((1 - corner.y) * h) / 2;
          l = Math.min(l, px);
          r = Math.max(r, px);
          top = Math.min(top, py);
          bottom = Math.max(bottom, py);
        }
      positionPlate(l, top, r, bottom);
    }
  }
  canvas.onwebglcontextlost = (e) => {
    e.preventDefault();
    stage.classList.remove("immersive");
    canvas.hidden = true;
  };
  canvas.onwebglcontextrestored = () => {
    canvas.hidden = false;
    stage.classList.add("immersive");
    draw(last, small);
  };
  addEventListener("pagehide", (e) => {
    if (e.persisted) return;
    clearTimeout(draw.idle);
    cancelAnimationFrame(raf);
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
      o.getRenderTarget?.().dispose();
    });
    key.shadow.dispose();
    renderer.dispose();
  });
  return draw;
}
