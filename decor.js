import * as T from "three";

// A common paper screen and turned lantern design for both museum spaces.
export function fittings(world, render) {
  const silk = document.createElement("canvas");
  silk.width = 128;
  silk.height = 256;
  const c = silk.getContext("2d");
  const g = c.createLinearGradient(0, 0, 0, 256);
  for (const [n, col] of [
    [0, "#56120b"],
    [0.13, "#d4431e"],
    [0.47, "#ffbf64"],
    [0.8, "#ec5826"],
    [1, "#66160b"],
  ])
    g.addColorStop(n, col);
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 256);
  c.fillStyle = "#3d120b99";
  for (let y = 0; y < 256; y += 11) c.fillRect(0, y, 128, 2);
  for (let x = 0; x < 128; x += 32) c.fillRect(x, 0, 1, 256);
  const tex = new T.CanvasTexture(silk);
  tex.colorSpace = T.SRGBColorSpace;
  const lampMat = new T.MeshBasicMaterial({ map: tex });
  const shade = new T.LatheGeometry(
    [
      [0.15, 0],
      [0.24, 0.07],
      [0.28, 0.18],
      [0.29, 0.37],
      [0.28, 0.56],
      [0.24, 0.67],
      [0.15, 0.74],
    ].map((a) => new T.Vector2(...a)),
    16,
  );
  const trim = new T.MeshStandardMaterial({ color: 0x24140d, metalness: 0.35 });
  const cap = new T.CylinderGeometry(0.17, 0.17, 0.08, 16),
    cord = new T.CylinderGeometry(0.012, 0.012, 1, 5);
  const lamps = [];
  function lantern(x, y, z, drop = 1.2) {
    const pivot = new T.Group();
    pivot.position.set(x, y + drop, z);
    world.add(pivot);
    const part = (geo, m, h) => {
      const o = new T.Mesh(geo, m);
      o.position.y = h;
      pivot.add(o);
      return o;
    };
    part(shade, lampMat, -drop - 0.37);
    part(cap, trim, -drop - 0.37);
    part(cap, trim, -drop + 0.37);
    part(cord, trim, -drop / 2).scale.y = drop;
    lamps.push(pivot);
  }
  const paper = document.createElement("canvas");
  paper.width = 1024;
  paper.height = 512;
  const ctx = paper.getContext("2d");
  const map = new T.CanvasTexture(paper);
  map.colorSpace = T.SRGBColorSpace;
  function paint(art) {
    ctx.fillStyle = "#c5a36a";
    ctx.fillRect(0, 0, 1024, 512);
    if (art) ctx.drawImage(art, 0, 0, 1024, 512);
    ctx.fillStyle = "#26130e";
    for (let x = 0; x <= 1024; x += 64) ctx.fillRect(x - 2, 0, x % 256 ? 4 : 10, 512);
    for (let y = 0; y <= 512; y += 64) ctx.fillRect(0, y - 2, 1024, y % 256 ? 3 : 7);
    map.needsUpdate = true;
  }
  paint();
  const painting = new Image();
  painting.onload = () => {
    paint(painting);
    render();
  };
  painting.src = "/assets/torii.webp";
  const panel = new T.MeshBasicMaterial({ map, color: 0x907c68, side: T.DoubleSide });
  const sheet = new T.PlaneGeometry();
  function screen(parent, x, y, z, w, h, angle = 0) {
    const o = new T.Mesh(sheet, panel);
    o.position.set(x, y, z);
    o.scale.set(w, h, 1);
    o.rotation.y = angle;
    parent.add(o);
  }
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  function sway(time, amount = 1) {
    lamps.forEach(
      (lamp, i) =>
        (lamp.rotation.z = still.matches ? 0 : amount * 0.045 * Math.sin(time * 0.0019 + i * 1.7)),
    );
  }
  return { lantern, screen, sway };
}
