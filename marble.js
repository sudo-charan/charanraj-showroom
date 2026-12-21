// Staggered walnut boards with grain that runs along the gallery.
export function pixels() {
  const data = new Uint8ClampedArray(512 * 512 * 4);
  for (let x = 0; x < 512; x++) {
    const board = x >> 6;
    for (let y = 0; y < 512; y++) {
      const v = (y * Math.PI) / 256,
        u = x + 0.94 * Math.sin(v * 2 + board) + 0.38 * Math.sin(5 * v + x * 0.08);
      const grain = Math.sin(u * 1.7 + Math.sin(u * 0.35) * 3) + 0.45 * Math.sin(4 * u + v);
      const edge = x % 64 === 0 || (y + board * 173) % 512 === 0;
      const lum = edge
        ? 23
        : 73 + 9 * Math.sin(board * 9) + 6 * grain + 4 * Math.sin(u * 0.2) + Math.random() * 6;
      data.set([lum, lum * 0.685, lum * 0.48, 255], 4 * (x + 512 * y));
    }
  }
  return data;
}
