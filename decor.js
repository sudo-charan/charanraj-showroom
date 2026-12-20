import * as T from "three";
function batch(parent, shape, material, items) {
  const group = new T.InstancedMesh(shape, material, items.length),
    o = new T.Object3D();
  items.forEach(([x, y, z, w, h, d, a = 0, b = 0, c = 0], i) => {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(a, b, c);
    o.updateMatrix();
    group.setMatrixAt(i, o.matrix);
  });
  parent.add(group);
}
export function trim(frame, brass) {
  const ornaments = [];
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        ornaments.push([
          x * (2.29 - i * 0.085),
          y * 1.302,
          0.16,
          0.055,
          0.033,
          0.03,
          0,
          0,
          0.75 * x * y,
        ]);
        ornaments.push([x * 2.29, y * (1.302 - i * 0.085), 0.16, 0.032, 0.05, 0.03, 0, 0, -0.7 * x * y]);
      }
      ornaments.push([x * 2.29, y * 1.302, 0.165, 0.094, 0.094, 0.042, 0, 0, 0.785]);
    }
  batch(frame, new T.OctahedronGeometry(), brass, ornaments);
}
export function fixtures(scene, brass, stone, count) {
  const rings = [],
    crystals = [],
    posts = [],
    sculptures = [];
  for (let i = 0; i < count; i++) {
    const z = 3 - i * 8;
    for (let j = 0; j < 2; j++) {
      const radius = 0.84 - j * 0.34,
        height = 4.55 + j * 0.4;
      rings.push([0, height, z, radius, radius, radius, Math.PI / 2]);
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6,
          x = radius * Math.cos(a),
          d = z + radius * Math.sin(a);
        posts.push([x, height + 0.12, d, 0.036, 0.25, 0.036]);
        crystals.push(
          [x, height + 0.31, d, 0.048, 0.105, 0.048],
          [x, height - 0.13, d, 0.035, 0.125, 0.035],
        );
      }
    }
    posts.push([0, 5.75, z, 0.04, 2.7, 0.04]);
    for (const x of [-4.65, 4.65]) {
      posts.push([x, 0.65, z, 0.48, 1.3, 0.48], [x, 1.34, z, 0.6, 0.12, 0.6]);
      sculptures.push([x, 2, z, 0.44, 0.56, 0.44, 0.25, i * 0.4, 0.4]);
    }
  }
  batch(scene, new T.TorusGeometry(1, 0.037, 6, 36), brass, rings);
  batch(scene, new T.OctahedronGeometry(), new T.MeshBasicMaterial({ color: 0xffdea6 }), crystals);
  batch(scene, new T.CylinderGeometry(1, 1, 1, 10), stone, posts);
  batch(scene, new T.TorusKnotGeometry(0.72, 0.15, 56, 6), brass, sculptures);
}
