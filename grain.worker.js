onmessage = () => {
  const size = 256,
    px = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const t = x * 0.25 + Math.sin(y * 0.0245) * 2 + Math.sin(y * 0.074) * 0.6;
      const a = 75 + 14 * Math.sin(t) + 10 * Math.sin(t * 4) + Math.random() * 19;
      px.set([a, a * 0.56, a * 0.33, 255], (y * size + x) * 4);
    }
  postMessage(px, [px.buffer]);
  close();
};
