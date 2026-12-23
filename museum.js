import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

// Repeat the same stonework in each bay without a draw call per ornament.
export function architecture(scene, stone, metal, pitch, count, relief) {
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
  const lamp = new T.MeshBasicMaterial({ color: 0xc9d2b8 });
  const lampGeo = new T.CylinderGeometry(0.06, 0.07, 0.62, 10);
  // recessed timber and paper panels below the historic stone vaults.
  const timber = new T.MeshStandardMaterial({color:0x282c29,roughness:.72});
  const paper = new T.MeshStandardMaterial({
    color:0xb5beb5,map:relief,roughness:.9,bumpMap:relief,bumpScale:.17,
    emissive:0x8b968c,emissiveMap:relief,emissiveIntensity:.16
  });
  const ribGeo=new T.BoxGeometry(), beamGeo=new T.BoxGeometry(), railGeo=new T.BoxGeometry();
  const edgeMetal=new T.MeshStandardMaterial({color:0x888d80,metalness:.32,roughness:.66});
  const panelEdge=new T.MeshStandardMaterial({color:0x303831,roughness:.78});
  const panelGeo = new T.BoxGeometry(), latticeGeo = new T.BoxGeometry();
  const ceilingGeo = new T.CylinderGeometry(7.32,7.32,8,40,1,true,-Math.PI/2,Math.PI);
  ceilingGeo.rotateX(-Math.PI/2);
  const ceiling = new T.MeshStandardMaterial({color:0x252c27,map:relief,roughness:.96,side:T.DoubleSide});
  const lampPaper = new T.MeshBasicMaterial({color:0xbabfb1});
  const lanternBody = new T.CylinderGeometry(.19,.19,.58,12);
  const lanternRim = new T.CylinderGeometry(.22,.22,.06,12);
  const cord = new T.CylinderGeometry(.012,.012,1,5);
  for (let bay = -1; bay <= count + 1; bay++) {
    const z = -bay * pitch;
    add(ceilingGeo, ceiling, 0, 6.38, z-4, 1,.61,1);
    add(vault, stone, 0, 6.38, z, 7.35, 4.5, 5);
    // Longitudinal joists and layered ribs give the lacquered ceiling real depth.
    for(let r=-5;r<=5;r++){
      const x=r*1.25, y=6.38+4.46*Math.sqrt(Math.max(0,1-(x/7.35)**2));
      add(beamGeo,panelEdge,x,y-.12,z-4,.095,.13,8);
    }
    for(const zz of [z-2,z-4,z-6]) add(moulding,metal,0,6.38,zz,7.05,4.31,2.9);
    add(moulding, metal, 0, 6.38, z, 7.05, 4.27, 5);
    for (const dir of [-1, 1]) {
      const x = dir * 7.35;
      add(panelGeo,paper,x+dir*.34,3.1,z-4,.16,5.5,7.94);
      for(const zz of [z-.2,z-4,z-7.8]) {
        add(latticeGeo,timber,x+dir*.16,3.1,zz,.22,5.55,.15);
        add(railGeo,edgeMetal,x+dir*.02,3.1,zz,.02,5.42,.023);
      }
      for(const y of [.55,1.13,5.78]) {
        add(latticeGeo,timber,x+dir*.13,y,z-4,.24,.13,8);
        add(railGeo,edgeMetal,x+dir*.005,y+.09,z-4,.035,.033,8);
      }
      for(let j=0;j<20;j++) add(ribGeo,panelEdge,x+dir*.04,.85,z-.2-j*.39,.23,.5,.055);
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
      add(lanternBody,lampPaper,x-dir*.82,4.76,z-3);
      for(const y of [4.43,5.09]) add(lanternRim,timber,x-dir*.82,y,z-3);
      add(cord,timber,x-dir*.82,5.69,z-3,1,1.2,1);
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
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const u = (x / 512) * Math.PI * 2,
        v = (y / 512) * Math.PI * 2;
      const waves = Math.sin(
        4 * u +
          2 * v +
          1.6 * Math.sin(3 * v + u) +
          0.32 * Math.cos(11 * u + v) +
          0.13 * Math.sin(35 * v + 20 * u) +
          0.045 * Math.sin(89 * u + 58 * v),
      );
      const light = x < 256 === y < 256;
      const base = light ? 118 : 34;
      const lum =
        x % 256 < 2 || y % 256 < 2
          ? 24
          : base +
            (light ? -1 : 1) * 24 * Math.exp(-Math.abs(waves) * 14) +
            6 * waves +
            Math.random() * 6;
      const i = 4 * (x + y * 512);
      pixels.data.set([lum, lum * 0.995, lum * 0.97, 255], i);
    }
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
    color: 0x92988d,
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
