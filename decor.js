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
    if (art) {
      ctx.drawImage(art, 0, 0, 1024, 512);
      ctx.save();
      ctx.lineCap = "round";
      let seed = 23;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      function branch(x, y, l, a, n) {
        const X = x + l * Math.cos(a),
          Y = y + l * Math.sin(a);
        ctx.strokeStyle = "#241513";
        ctx.lineWidth = n * n * 0.55;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo((x + X) / 2, y - 10, X, Y);
        ctx.stroke();
        if (n > 1)
          for (const sign of [-1, 1])
            branch(X, Y, l * (0.56 + random() * 0.26), a + sign * random() * 0.84, n - 1);
        else
          for (let i = 0; i < 13; i++) {
            ctx.fillStyle = ["#e89991", "#ffdacc", "#b9545e", "#f4c2ba"][i % 4];
            ctx.beginPath();
            ctx.ellipse(
              X + random() * 44 - 22,
              Y + random() * 30 - 15,
              2 + random() * 4,
              3,
              random() * 3,
              0,
              Math.PI * 2,
            );
            ctx.fill();
          }
      }
      branch(-20, 215, 152, -0.36, 6);
      branch(1040, 176, 100, 3.6, 5);
      ctx.restore();
    }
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
  const panel = new T.MeshBasicMaterial({
    map,
    color: 0x907c68,
    side: T.DoubleSide,
  });
  const sheet = new T.PlaneGeometry();
  const wash = document.createElement("canvas");
  wash.width=512; wash.height=256;
  const wc=wash.getContext("2d");
  const pg=wc.createLinearGradient(0,0,512,256);
  pg.addColorStop(0,"#423e34"); pg.addColorStop(.5,"#736855"); pg.addColorStop(1,"#37352e");
  wc.fillStyle=pg; wc.fillRect(0,0,512,256);
  for(let y=0;y<256;y+=2) {wc.fillStyle=y%4===0?"#b1a1881a":"#0f100f25";wc.fillRect(0,y,512,1);}
  const paperMap=new T.CanvasTexture(wash);paperMap.colorSpace=T.SRGBColorSpace;
  const plain = new T.MeshStandardMaterial({map:paperMap,side:T.DoubleSide,roughness:.88});
  function screen(parent, x, y, z, w, h, angle = 0, landscape = true) {
    const o = new T.Mesh(sheet, landscape ? panel : plain);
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
  function light(mood, time, motion) {
    panel.color.set(mood === "zen" ? 0x92baff : mood === "dawn" ? 0xffe1dd : 0x907c68);
    lampMat.color.setScalar(
      motion ? 0.95 + 0.04 * Math.sin(time * 0.003) + 0.01 * Math.sin(time * 0.015) : 1,
    );
  }
  return { lantern, screen, sway, light };
}
