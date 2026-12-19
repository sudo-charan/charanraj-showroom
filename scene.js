import * as T from "three";

// Distances are measured in metres. Each exhibit hangs in its own bay.
const pitch = 8,
  span = 4.5,
  height = (span * 9) / 16;
const side = (i) => (i % 2 ? -1 : 1);
const mix = T.MathUtils.lerp;
const smooth = (x) => T.MathUtils.smoothstep(x, 0, 1);
export async function createScene(stage, projects, open, ready) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, 1, 0.1, 58);
  scene.fog = new T.FogExp2(0x060509, 0.033);
  scene.add(new T.HemisphereLight(0xffeddb, 0x74665b, 1.15));
  const key = new T.SpotLight(0xffdfb1, 98, 21, 0.68, 0.8);
  scene.add(key, key.target);
  const fill = new T.DirectionalLight(0xffeee6, 1.2);
  fill.position.set(-2, 5, 4);
  scene.add(fill);
  const metal = new T.MeshStandardMaterial({ color: 0xa99173, metalness: 0.52, roughness: 0.36 });
  const ebony = new T.MeshStandardMaterial({ color: 0x282526, roughness: 0.66 });
  const stone = new T.MeshStandardMaterial({ color: 0x3d3834, roughness: 0.86 });
  const box = new T.BoxGeometry(),
    loader = new T.TextureLoader();
  function block(group, mat, x, y, z, w, h, d) {
    const mesh = new T.Mesh(box, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  // The illustrated apse remains visible through the openings between the columns.
  const shaft = new T.CylinderGeometry(0.24, 0.29, 6.6, 16);
  for (let bay = -1; bay <= projects.length + 1; bay++) {
    for (const dir of [-1, 1]) {
      const column = new T.Group();
      column.position.set(dir * 7.4, 0, -bay * pitch);
      const post = new T.Mesh(shaft, stone);
      post.position.y = 3.5;
      column.add(post);
      for (const y of [0.18, 6.72]) {
        block(column, stone, 0, y, 0, 0.96, 0.36, 0.96);
        block(column, metal, 0, y < 1 ? 0.4 : 6.5, 0, 0.79, 0.06, 0.79);
      }
      block(column, stone, 0, 6.95, -4, 1, 0.32, 8);
      scene.add(column);
    }
  }
  const floor = document.createElement("canvas");
  floor.width = floor.height = 256;
  const brush = floor.getContext("2d");
  brush.fillStyle = "#171516";
  brush.fillRect(0, 0, 256, 256);
  brush.fillStyle = "#91877c";
  brush.fillRect(0, 0, 128, 128);
  brush.fillRect(128, 128, 128, 128);
  const marble = new T.CanvasTexture(floor);
  marble.wrapS = marble.wrapT = T.RepeatWrapping;
  marble.repeat.set(8, 32);
  marble.colorSpace = T.SRGBColorSpace;
  const ground = new T.Mesh(
    new T.PlaneGeometry(24, 96),
    new T.MeshStandardMaterial({
      map: marble,
      roughness: 0.44,
      transparent: true,
      opacity: 0.71,
      depthWrite: false,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -28;
  ground.renderOrder = 3;
  scene.add(ground);
  const faces = [],
    mounts = [];
  let loaded = 0;
  await Promise.all(
    projects.map(async (p, i) => {
      const texture = await loader.loadAsync(p.cover || "/assets/" + p.id + ".webp");
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
      if (p.cover === "/assets/vibin.webp") {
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
      art.position.z = 0.156;
      art.userData.index = i;
      mount.add(art);
      const reflection = new T.Mesh(
        art.geometry,
        new T.MeshBasicMaterial({ map: texture, color: 0xc2b39e, transparent: true, opacity: 0.65 }),
      );
      reflection.scale.y = -1;
      reflection.renderOrder = 1;
      scene.add(reflection);
      faces[i] = art;
      mounts[i] = { mount, art, reflection };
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
    return ray.intersectObjects(faces, false).find((hit) => hit.object.parent.visible)?.object.userData
      .index;
  }
  canvas.onclick = (e) => {
    const i = pick(e);
    if (i !== undefined) open(i);
  };
  canvas.onpointermove = (e) => (canvas.style.cursor = pick(e) !== undefined ? "zoom-in" : "default");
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
    small = false,
    raf;
  const move = (e) => {
    if (e.pointerType !== "mouse" || small || scrollY > stage.parentNode.offsetHeight) return;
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
          document.hidden ||
          !stage.classList.contains("immersive") ||
          scrollY > stage.parentNode.offsetHeight
        )
          return;
        draw(last, small);
      });
  }

  function draw(progress, mobile) {
    const w = stage.clientWidth,
      viewHeight = Math.round(stage.clientHeight * (mobile ? 0.7 : 1));
    if (width !== w || h !== viewHeight) {
      width = w;
      h = viewHeight;
      renderer.setPixelRatio(
        Math.min(devicePixelRatio, mobile ? 1.3 : 1.6, Math.sqrt(2400000 / (w * h))),
      );
      renderer.setSize(w, h);
    }
    const aspect = w / h,
      enter = smooth(progress);
    const i = Math.floor(progress),
      t = progress - i;
    const focusDepth = mobile ? 4.6 : 5.8;
    const fovWidth = mobile ? 1.21 : Math.max(1.32, aspect * 0.78);
    const distance = mix(mobile ? 7.25 : 10.65, focusDepth, enter);
    const offset = mobile ? 1.43 : 2.34;
    const previous = i ? side(i - 1) * offset : 0;
    const x = mix(previous, side(i) * offset, smooth(t));
    const z = distance - Math.max(progress - 1, 0) * pitch;
    const y = mix(mobile ? 2.35 : 1.72, 2.34, enter);
    last = progress;
    small = mobile;
    currentX = mix(currentX, mobile ? 0 : pan, 0.18);
    currentY = mix(currentY, mobile ? 0 : tilt, 0.18);
    camera.position.set(x + currentX, y + currentY, z);
    dust.position.y = 0.21 * Math.sin(progress * 2) + currentY;
    dust.position.x = currentX * 3 + Math.sin(progress) * 0.27;
    if (!mobile && Math.abs(currentX - pan) + Math.abs(currentY - tilt) > 0.004) schedule();

    camera.fov = (2 * Math.atan(fovWidth / (2 * aspect)) * 180) / Math.PI;
    camera.setViewOffset(
      w,
      h,
      -w * (mobile ? -0.056 : 0.098) * (1 - enter),
      h * (mobile ? 0.065 : 0.015) * enter,
      w,
      h,
    );
    camera.updateProjectionMatrix();
    key.position.set(x, 5.8, z - 1.35);
    key.target.position.set(x, 1.7, z - focusDepth);
    mounts.forEach(({ mount, art, reflection }, j) => {
      const dz = z + j * pitch;
      reflection.visible = mount.visible = dz > 0 && dz < 44;
      if (!mount.visible) return;
      const angle = -side(j) * 0.235 * smooth(Math.abs(progress - j - 1));
      mount.position.set(side(j) * offset, 2.47, -j * pitch);
      mount.rotation.y = angle;
      reflection.position.copy(mount.position);
      reflection.position.y *= -1;
      reflection.rotation.y = angle;
      const brightness = 1 - 0.67 * smooth((dz - 10) / 8);
      art.material.color.setScalar(brightness);
    });
    renderer.render(scene, camera);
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
  return draw;
}
