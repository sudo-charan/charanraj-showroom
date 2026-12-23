import { architecture, floorMap, mirrorFloor, beam } from "./museum.js";
import * as T from "three";
import { createDragonChamber } from "./dragon-chamber.js";

// Distances are measured in metres. Each exhibit hangs in its own bay.
const pitch = 8,
  span = 4.25,
  height = (span * 9) / 16;
const side = (i) => (i % 2 ? -1 : 1);
const mix = T.MathUtils.lerp;
const smooth = (x) => T.MathUtils.smoothstep(x, 0, 1);
export async function createScene(stage, projects, open, ready, positionPlacard = () => {}) {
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
  scene.fog = new T.FogExp2(0x090e0c, 0.027);
  scene.add(new T.HemisphereLight(0xe2e8e2, 0x646e64, 1.65));
  const key = new T.SpotLight(0xd9dcd4, 62, 22, 0.78, 0.85);
  scene.add(key, key.target);
  const fill = new T.DirectionalLight(0xe2e7df, 1.4);
  fill.position.set(-2, 5, 4);
  scene.add(fill);
  const metal = new T.MeshStandardMaterial({ color: 0xb8c3b9, metalness: 0.45, roughness: 0.39 });
  const ebony = new T.MeshStandardMaterial({ color: 0x171c19, roughness: 0.66 });
  const stone = new T.MeshStandardMaterial({ color: 0x4a514a, roughness: 0.84 });
  const box = new T.BoxGeometry(),
    loader = new T.TextureLoader();
  function block(group, mat, x, y, z, w, h, d) {
    const mesh = new T.Mesh(box, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    group.add(mesh);
  }

  const canReflect = innerWidth >= 1000 && (navigator.hardwareConcurrency || 4) >= 4;
  const length = Math.max(96, projects.length * pitch + 40),
    center = 18 - length / 2;
  const relief=await loader.loadAsync("/assets/ink-relief.webp").catch(()=>null);
  if(relief){
    relief.colorSpace=T.SRGBColorSpace;
    relief.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
  }
  architecture(scene, stone, metal, pitch, projects.length,relief);
  const chamber=createDragonChamber(scene,projects.length,pitch,stone,metal,relief);
  const inkToggle=document.querySelector("#inkToggle");
  let wallPointer=null;
  const marble = floorMap(length);
  const mirror = canReflect ? mirrorFloor(scene, length, center) : null;
  const rays = beam(scene);
  const rim = new T.PointLight(0xa5ad9f, 80, 15);
  const wallWash=new T.PointLight(0xffffff,100,12);
  scene.add(rim,wallWash);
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
      roughness: 0.59,
      transparent: true,
      opacity: 0.79,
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
      const texture = await loader.loadAsync(p.cover || "/assets/" + p.id + ".webp").catch(() => {
        const paper = document.createElement("canvas");
        paper.width=960;paper.height=540;
        const c=paper.getContext("2d");c.fillStyle="#28221b";c.fillRect(0,0,960,540);
        c.fillStyle="#f0dbb7";c.font="40px sans-serif";c.textAlign="center";c.fillText(p.name,480,270,850);
        return new T.CanvasTexture(paper);
      });
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
      if (p.cover === "/assets/vibin.webp" && texture.image) {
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
        new T.PlaneGeometry(span,height),
        new T.MeshBasicMaterial({map:texture})
      );
      // Only the distant prints are rendered as silver ink; the focused exhibit
      // remains accurate to the original project artwork. No global grayscale filter.
      const fadeUniform={value:0};
      art.material.onBeforeCompile=shader=>{
        shader.uniforms.inkAmount=fadeUniform;
        shader.fragmentShader="uniform float inkAmount;\n"+shader.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
           float luma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
           vec3 silver=vec3(.9,.96,.92)*luma;
           float grain=.93+.07*sin(vMapUv.y*940.);
           diffuseColor.rgb=mix(diffuseColor.rgb,silver*grain,inkAmount);`
        );
      };
      art.material.customProgramCacheKey=()=>"gallery-print-v1";
      art.userData.ink=fadeUniform;
      art.position.z = 0.156;
      art.castShadow = true;
      const accents={vibin:0xb44332,guard:0xd8a35c,studio:0x738fc9,search:0xa06cb2,study:0x7ca59a};
      const color=new T.Color(accents[p.id]??0x9daba5);
      if(!(p.id in accents)){
        try{
          const sample=document.createElement("canvas");sample.width=sample.height=8;
          const pixel=sample.getContext("2d");pixel.drawImage(texture.image,0,0,8,8);
          const rgba=pixel.getImageData(0,0,8,8).data;
          let best=0;
          for(let n=0;n<rgba.length;n+=4){
            const r=rgba[n]/255,g=rgba[n+1]/255,b=rgba[n+2]/255;
            const strength=(Math.max(r,g,b)-Math.min(r,g,b))*Math.max(r,g,b);
            if(strength>best){best=strength;color.setRGB(r,g,b,T.SRGBColorSpace);}
          }
          if(best>.1)color.multiplyScalar(1/Math.max(color.r,color.g,color.b,.15));
        }catch{}
      }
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
    return ray.intersectObjects(faces, false).find((hit) => hit.object.parent.visible)?.object.userData
      .index;
  }
  canvas.onclick = (e) => {
    if ((stage.exitProgress||0)>.35) return;
    const i = pick(e);
    if (i === undefined || zoom) return;
    if (quality <= 0.56) {
      open(i);
      return;
    }
    zoom = { index: i, at: performance.now() };
    schedule();
  };
  const aimWall=e=>{
    if ((stage.exitProgress||0)<.18) return;
    wallPointer={clientX:e.clientX,clientY:e.clientY};
    schedule();
  };
  canvas.onpointermove = (e) => {
    if ((stage.exitProgress||0)>.18) {delete canvas.dataset.cursor;aimWall(e);return;}
    delete canvas.dataset.wallHit;
    if (pick(e) !== undefined) canvas.dataset.cursor = "Open";
    else delete canvas.dataset.cursor;
  };
  canvas.addEventListener("pointerdown",aimWall,{passive:true});
  canvas.addEventListener("pointerleave",e=>{
    // Touch pointers leave immediately after a tap; keep the chosen reveal UV.
    if(e.pointerType==="touch")return;
    wallPointer=null;delete canvas.dataset.wallHit;
  },{passive:true});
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
  window.addEventListener("museum-wall-color",schedule);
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

  const projection=new T.Vector3();
  function draw(progress, mobile) {
    const exit=smooth(stage.exitProgress||0);
    const w = stage.clientWidth;
    const targetHeight=stage.clientHeight*(mobile?mix(.7,1,exit):1);
    // Quantize intermediate phone sizes to limit backing-buffer reallocations
    // while the camera reveals more of the actual floor on its final approach.
    const viewHeight = Math.round(mobile&&exit>0&&exit<1?Math.round(targetHeight/24)*24:targetHeight);
    if (!w || !viewHeight) return;
    const now = performance.now(),
      elapsed = now - previousTime;
    previousTime = now;
    if (elapsed <= 35) slow=Math.max(0,slow-.25);
    if (elapsed > 35 && elapsed < 240 && (slow += elapsed > 100 ? 3 : 1) >= 8 && quality > 0.56) {
      quality = Math.max(0.55, quality - 0.22);
      slow = 0;
      width = 0;
      if (mirror) mirror.visible = false;
      renderer.shadowMap.enabled = false;
    }
    if (width !== w || h !== viewHeight) {
      width = w;
      h = viewHeight;
      renderer.setPixelRatio(
        Math.min(devicePixelRatio, mobile ? 1.3 : 1.6, Math.sqrt(2100000 / (w * h))) * quality,
      );
      renderer.setSize(w, h);
    }
    const aspect=w/h, enter=smooth(progress);
    const i=Math.floor(progress),t=progress-i;
    const focusDepth=mobile?5.1:5.95;
    // Constant field of view, distance-driven camera. No jump at exhibit boundaries.
    const fovWidth=mobile?mix(1.25,Math.max(1.34,aspect*1.35),enter):Math.max(1.62,aspect*.94);
    const distance=mix(mobile?7.25:10.3,focusDepth,Math.min(1,progress));
    const offset=mobile?1.43:2.42;
    const previous=i?side(i-1)*offset:0;
    const x=mix(previous,side(i)*offset,smooth(t));
    const path=Math.max(0,progress-1);
    const z=distance-path*pitch-exit*(mobile?5.1:6.6);
    if (progress !== last) {
      velocity = T.MathUtils.clamp(0.6 * velocity + 0.1 * (progress - last), -0.017, 0.017);
      swingStart = now;
    }
    const age = (now - swingStart) * 0.001;
    const sway = velocity * Math.sin(3.2 * age) * Math.exp(-2.2 * age);
    if (age > 1.6) velocity = 0;
    if (velocity && age < 1.6 && quality > 0.56) schedule();
    const y = mix(mobile ? 2.35 : 1.83, 2.32, enter);
    last = progress;
    small = mobile;
    currentX = mix(currentX, mobile ? 0 : pan, 0.18);
    currentY = mix(currentY, mobile ? 0 : tilt, 0.18);
    camera.position.set(((mobile?x:x*.04)+currentX)*(1-exit), mix(y,2.65,exit)+currentY*(1-exit),z);
    let push = 0;
    if (zoom) {
      push = smooth((now - zoom.at) / 380);
      camera.position.x = mix(camera.position.x, side(zoom.index) * offset, push * 0.5);
      camera.position.y = mix(camera.position.y, 2.45, push * 0.5);
      camera.position.z -= Math.min(1.2, Math.max(0, z + zoom.index * pitch - 3.6)) * push;
      if (push < 1) schedule();
      else if (!zoom.opened) {
        zoom.opened = true;
        open(zoom.index);
      }
    }
    dust.position.y = 0.21 * Math.sin(progress * 2) + currentY;
    dust.position.x = currentX * 3 + Math.sin(progress) * 0.27;
    if (!mobile && exit<.99 && Math.abs(currentX - pan) + Math.abs(currentY - tilt) > 0.004) schedule();

    camera.fov = (2 * Math.atan(fovWidth / (2 * aspect)) * 180) / Math.PI;
    camera.setViewOffset(
      w,
      h,
      -w * (mobile?-.05*(1-enter):.105*(1-enter))*(1-push),
      h * (mobile ? -.045*enter : mix(.054,.012,enter))*(1-push),
      w,
      h,
    );
    camera.zoom = 1 + push * 0.1;
    camera.updateProjectionMatrix();
    const a=mounts[Math.max(0,i-1)].color,b=mounts[Math.min(i,mounts.length-1)].color;
    const daylight=document.body.dataset.light==="day",theme=document.body.dataset.theme;
    rim.color.copy(a).lerp(b,smooth(t)).lerp(new T.Color(0xc8c9ba),exit);
    if(theme==="mono")rim.color.set(0xc8c8c8);
    wallWash.color.copy(rim.color);
    key.color.set(0xe1e5db).lerp(rim.color,.24);
    key.intensity=mix(daylight?95:58,daylight?55:34,exit);
    fill.intensity=mix(daylight?1.8:1.45,daylight?1.25:.85,exit);
    rim.intensity=mix(165*enter+45,35,exit);
    wallWash.intensity=mix(theme==="mono"?40:150*enter+24,28,exit);
    const lightX=mix(previous,side(i)*offset,smooth(t));
    rim.position.set(lightX,3.67,z-focusDepth-1.2);
    wallWash.position.set(Math.max(-6,Math.min(6,lightX*2.2)),3.5,z-focusDepth-1.7);
    rays.visible=false;
    key.position.set(mix(lightX,0,exit),6.8,z-1.7);
    key.target.position.set(mix(lightX,0,exit),mix(2.35,3.65,exit),mix(z-focusDepth,chamber.z+.55,exit));
    const distanceToWall=z-chamber.z;
    for(const lamp of chamber.lamps) {
      lamp.visible=distanceToWall<28;
      lamp.intensity=32+18*exit;
    }
    chamber.uniforms.revealAmount.value=smooth((exit-.12)/.55);
    chamber.uniforms.revealAll.value=inkToggle?.getAttribute("aria-pressed")==="true"?1:0;
    // Update the actual UV of the wall hit; no HTML layer or screen-space image.
    if(wallPointer&&exit>.12){
      const rect=canvas.getBoundingClientRect();
      const px=(wallPointer.clientX-rect.left)/rect.width;
      const py=(wallPointer.clientY-rect.top)/rect.height;
      camera.updateMatrixWorld(true);
      chamber.art.updateWorldMatrix(true,false);
      ray.setFromCamera({x:px*2-1,y:1-py*2},camera);
      const hit=px>=0&&px<=1&&py>=0&&py<=1?ray.intersectObject(chamber.art,false)[0]:null;
      if(hit?.uv){
        chamber.uniforms.revealUV.value.set(
          T.MathUtils.clamp(hit.uv.x,.045,.955),T.MathUtils.clamp(hit.uv.y,.135,.865)
        );
        canvas.dataset.wallHit="true";
      }else delete canvas.dataset.wallHit;
    }else delete canvas.dataset.wallHit;
    mounts.forEach(({ mount, art, reflection }, j) => {
      const dz = z + j * pitch;
      reflection.visible = mount.visible = dz > 0.8 && dz < 48;
      if (!mount.visible) return;
      reflection.visible = !mirror?.visible;
      const angle = -side(j) * 0.07 * smooth(Math.abs(progress - j - 1));
      mount.position.set(side(j) * offset, 2.47, -j * pitch);
      mount.rotation.set(sway, angle, 0, "YXZ");
      // The chain tops are the pivot, so a swing moves the lower edge most.
      mount.position.z -= 4.2 * Math.sin(sway);
      mount.position.y += 4.2 * (1 - Math.cos(sway));
      reflection.position.copy(mount.position);
      reflection.position.y *= -1;
      reflection.rotation.set(-sway, angle, 0);
      const distant=smooth((dz-8.6)/8.5);
      art.userData.ink.value=Math.min(1,distant);
      art.material.color.setScalar(1-.31*distant);
      reflection.material.color.setScalar(.72-.32*distant);
      reflection.material.opacity=.52*(1-.65*distant);
    });
    renderer.render(scene,camera);
    // The label is projected from the exhibit itself, not a fixed panel on the opposite wall.
    const index=Math.max(0,Math.min(mounts.length-1,Math.round(progress)-1));
    const target=mounts[index].mount;
    if(target.visible && exit<.4){
      let l=w,r=0,top=h,bottom=0;
      for(const sx of [-1,1])for(const sy of [-1,1]){
        projection.set(sx*(span+.24)/2,sy*(height+.24)/2,.16).applyMatrix4(target.matrixWorld).project(camera);
        const px=(projection.x+1)*w/2,py=(1-projection.y)*h/2;
        l=Math.min(l,px);r=Math.max(r,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
      }
      positionPlacard(l,top,r,bottom);
    }
  }
  canvas.onwebglcontextlost = (e) => {
    e.preventDefault();
    stage.classList.remove("immersive");
    canvas.hidden = true;
    window.dispatchEvent(new Event("resize"));
  };
  canvas.onwebglcontextrestored = () => {
    canvas.hidden = false;
    stage.classList.add("immersive");
    draw(last, small);
  };
  // The final art loads after the core scene, without blocking the first exhibits.
  loader.loadAsync("/assets/dragon-mural.webp").then(texture=>{
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
    chamber.material.map=texture;
    chamber.material.color.set(0xffffff);
    chamber.material.needsUpdate=true;
    canvas.dataset.wallReady="true";
    schedule();
  }).catch(()=>{canvas.dataset.wallReady="false";});
  return draw;
}
