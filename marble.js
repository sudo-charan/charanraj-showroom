export function pixels() {
  const data = new Uint8ClampedArray(512 * 512 * 4);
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
      const base = light ? 129 : 32;
      const lum =
        x % 256 < 2 || y % 256 < 2
          ? 24
          : base +
            (light ? -1 : 1) * 24 * Math.exp(-Math.abs(waves) * 14) +
            6 * waves +
            Math.random() * 6;
      const i = 4 * (x + y * 512);
      data.set([lum, lum * 0.95, lum * 0.91, 255], i);
    }
  return data;
}
