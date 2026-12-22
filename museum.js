import { pixels as bake } from "./marble.js";
import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

export function architecture(scene, wood, metal, pitch, count, decor, exhibition = false) {
  const box = new T.BoxGeometry(),
    parts = new Map(),
    axis = new T.Object3D();
  function bar(mat, x, y, z, w, h, d, tilt = 0) {
    axis.position.set(x, y, z);
    axis.scale.set(w, h, d);
    axis.rotation.z = tilt;
    axis.updateMatrix();
    if (!parts.has(mat)) parts.set(mat, []);
    parts.get(mat).push(axis.matrix.clone());
  }
  const red = new T.MeshStandardMaterial({ color: 0xbc3024, roughness: 0.48 });
  const dark = new T.MeshStandardMaterial({ color: exhibition ? 0x1b1a18 : 0x180f0b });
  const slat = new T.MeshStandardMaterial({ color: 0x322e28, roughness: 0.74 });
  for (let bay = -1; bay < count; bay++) {
    const z = -bay * pitch;
    bar(wood, 0, 6.05, z, 14.8, 0.42, 0.48);
    bar(metal, 0, 5.82, z, 14.8, 0.035, 0.51);
    bar(dark, 0, 6.88, z - 4, 15, 0.24, 8);
    for (let k = -7; k <= 7; k++) bar(wood, k, 6.6, z - 4, 0.14, 0.34, 8);
    if (exhibition) for (let j=1;j<8;j++) bar(slat,0,6.48,z-j,14.1,0.065,0.09);
    for (const side of [-1, 1]) {
      const x = side * 6.8;
      bar(wood, x, 3.3, z, 0.42, 6.6, 0.42);
      for (const y of [0.3, 1.1, 5.52, 5.78]) bar(metal, x, y, z, 0.48, 0.08, 0.48);
      bar(wood, x, 0.61, z - 4, 0.32, 1.22, 8);
      bar(wood, x, 5.98, z - 4, 0.34, 1.6, 8);
      bar(wood, x, 3.2, z - 4, 0.34, 4.1, 0.18);
      for (const y of [1.2, 5.2]) bar(metal, x, y, z - 4, 0.44, 0.045, 8);
      decor.screen(scene, x, 3.22, z - 4, 8, 4, (-side * Math.PI) / 2, !exhibition || bay % 3 === 1);
      if (exhibition) {
        for (let k=1;k<16;k++) bar(slat,x-side*0.045,3.23,z-k*0.5,0.09,4.04,0.045);
        for (const y of [1.58,4.88]) bar(slat,x-side*0.08,y,z-4,0.12,0.06,8);
      }
      bar(wood, x - side * 0.79, 5.38, z, 0.22, 1.94, 0.22, -side * 0.85);
      decor.lantern(side * 5.63, 4.42, z, 1.4);
    }
  }
  const end = -count * pitch;
  decor.screen(scene, 0, 3.5, end - 3, 15, 7);
  for (const side of [-1, 1]) {
    bar(red, side * 2, 2.35, end, 0.3, 4.7, 0.31, side * 0.04);
    bar(dark, side * 2.08, 0.29, end, 0.39, 0.58, 0.4);
    bar(dark, side * 3.18, 4.95, end, 1.32, 0.22, 0.47, side * 0.17);
    bar(red, side * 3.18, 4.76, end, 1.32, 0.17, 0.4, side * 0.17);
  }
  bar(red, 0, 4.1, end, 5.7, 0.18, 0.3);
  bar(red, 0, 4.65, end, 5.15, 0.19, 0.39);
  bar(red, 0, 4.38, end, 0.27, 0.55, 0.28);
  bar(dark, 0, 4.84, end, 5.16, 0.22, 0.48);
  for (const [mat, matrices] of parts) {
    const mesh = new T.InstancedMesh(box, mat, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    scene.add(mesh);
  }
}
// Veins are generated once in texture space, never computed per screen pixel.
export function floorMap(length) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d"),
    pixels = ctx.createImageData(512, 512);
  pixels.data.set(bake());
  ctx.putImageData(pixels, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(8, length / 3);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function mirrorFloor(scene, length, center, exhibition = false) {
  const mirror = new Reflector(new T.PlaneGeometry(24, length), {
    color: exhibition ? 0x8d8274 : 0xb49579,
    textureWidth: 576,
    textureHeight: 336,
    clipBias: 0.002,
    multisample: 0,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.set(0, -0.012, center);
  scene.add(mirror);
  return mirror;
}

export function beam(scene) {
  // Soft conical shaft. The density falls off at the rim and at floor level.
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { tint: { value: new T.Color(0xffd39b) } },
    vertexShader: `varying vec3 n;varying vec3 eye;varying float h;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;
    eye=-p.xyz;h=uv.y;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform vec3 tint;varying vec3 n;varying vec3 eye;varying float h;
   void main(){float a=pow(max(0.,dot(normalize(n),normalize(eye))),1.6);
    gl_FragColor=vec4(tint,.18*a*smoothstep(.0,.65,h)*(1.-smoothstep(.89,1.,h)));}`,
  });
  const mesh = new T.Mesh(new T.CylinderGeometry(0.12, 3.2, 7.7, 40, 1, true), material);
  scene.add(mesh);
  return mesh;
}

export async function surface(renderer, length) {
  if (import.meta.env.PROD && renderer.extensions.has("WEBGL_compressed_texture_s3tc_srgb")) {
    try {
      const response = await fetch("/assets/marble.dxt");
      const data = new Uint8Array(await response.arrayBuffer());
      if (response.ok && data.length === 131072) {
        const tex = new T.CompressedTexture(
          [{ data, width: 512, height: 512 }],
          512,
          512,
          T.RGBA_S3TC_DXT1_Format,
        );
        tex.minFilter = T.LinearFilter;
        tex.wrapS = tex.wrapT = T.RepeatWrapping;
        tex.repeat.set(8, length / 3);
        tex.colorSpace = T.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
      }
    } catch {}
  }
  return floorMap(length);
}

// Subtly varied charcoal limestone. A separate material preserves the walkable museum.
export function exhibitionFloor(length) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const pixels = ctx.createImageData(512,512);
  for(let y=0;y<512;y++) for(let x=0;x<512;x++) {
    const tile = (x>>8) + (y>>8)*2;
    const seam = x%256<2 || y%256<2;
    const vein = Math.sin(x*.04+y*.012+2*Math.sin(y*.017));
    const grain = ((x*73 ^ y*37) & 15)/15;
    const lum = seam ? 24 : 75+tile*4+6*vein+4*grain;
    pixels.data.set([lum,lum*.94,lum*.85,255],4*(x+y*512));
  }
  ctx.putImageData(pixels,0,0);
  const map = new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(8,length/3);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}
