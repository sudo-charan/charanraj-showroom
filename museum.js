import { pixels as bake } from "./marble.js";
import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

// Repeat the same stonework in each bay without a draw call per ornament.
export function architecture(scene, stone, metal, pitch, count) {
  const axis = new T.Object3D(),
    parts = new Map();
  function add(geometry, mat, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) {
    axis.position.set(x, y, z);
    axis.scale.set(sx, sy, sz);
    axis.rotation.set(0, ry, 0);
    axis.updateMatrix();
    if (!parts.has(geometry)) parts.set(geometry, { mat, transforms: [] });
    parts.get(geometry).transforms.push(axis.matrix.clone());
  }
  const shaft = new T.CylinderGeometry(0.245, 0.32, 5.7, 24);
  const fluting = new T.CylinderGeometry(0.045, 0.056, 5.68, 7);
  const collar = new T.CylinderGeometry(1, 1, 1, 28),
    plinth = new T.BoxGeometry(),
    fillet = plinth.clone();
  const vault = new T.TorusGeometry(1, 0.035, 8, 40, Math.PI);
  const moulding = new T.TorusGeometry(1, 0.009, 6, 40, Math.PI);
  const lamp = new T.MeshBasicMaterial({ color: 0xffcf84 });
  const lampGeo = new T.CylinderGeometry(0.06, 0.07, 0.62, 10);
  for (let bay = -1; bay <= count + 1; bay++) {
    const z = -bay * pitch;
    add(vault, stone, 0, 6.38, z, 7.35, 4.5, 5);
    add(moulding, metal, 0, 6.38, z, 7.05, 4.27, 5);
    for (const dir of [-1, 1]) {
      const x = dir * 7.35;
      add(shaft, stone, x, 3.39, z);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        add(fluting, stone, x + Math.cos(a) * 0.277, 3.4, z + Math.sin(a) * 0.277);
      }
      for (const y of [0.17, 6.61]) {
        const d = y < 1 ? 1 : -1;
        add(plinth, stone, x, y, z, 1.04, 0.34, 1.04);
        for (const [off, r] of [
          [0.21, 0.5],
          [0.35, 0.45],
          [0.51, 0.36],
        ]) {
          add(collar, metal, x, y + d * off, z, r, 0.078, r);
        }
      }
      add(vault, stone, x, 4.36, z - 4, 4, 2.1, 4, Math.PI / 2);
      add(moulding, metal, x - dir * 0.1, 4.36, z - 4, 3.83, 1.95, 4, Math.PI / 2);
      add(plinth, stone, x, 6.98, z - 4, 0.96, 0.44, 8);
      add(plinth, stone, x, 0.35, z - 4, 0.49, 0.7, 8);
      for (const y of [0.76, 6.73, 7.21]) add(fillet, metal, x, y, z - 4, 0.77, 0.045, 8);
      add(lampGeo, lamp, x - dir * 0.45, 3.42, z);
      for (const y of [3.07, 3.77]) add(fillet, metal, x - dir * 0.45, y, z, 0.23, 0.08, 0.23);
    }
  }
  for (const [geometry, { mat, transforms }] of parts) {
    const mesh = new T.InstancedMesh(geometry, mat, transforms.length);
    transforms.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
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
export function mirrorFloor(scene, length, center) {
  const mirror = new Reflector(new T.PlaneGeometry(24, length), {
    color: 0xb49579,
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
