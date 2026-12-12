export const maxBytes = 12 * 1024 * 1024;

export function inspect(bytes) {
  let at = 0;
  function take(n) {
    const start = at;
    at += n;
    if (at > bytes.length) throw Error('Truncated GIF. Try exporting it again.');
    return start;
  }
  function byte() { return bytes[take(1)]; }
  function word() { return byte() + 256 * byte(); }
  function table(bits) { if (bits & 128) take(6 << (bits & 7)); }
  function blocks() {
    for (let n = byte(); n; n = byte()) take(n);
  }
  if (bytes.length > maxBytes) throw Error('Choose a GIF up to 12 MiB.');
  if (!/^GIF8[79]a$/.test(String.fromCharCode(...bytes.slice(0, 6)))) throw Error('Choose a GIF file.');
  take(6);
  const width = word(), height = word();
  if (!width || !height || width * height > 2097152) throw Error('Canvas must contain 1 to 2,097,152 pixels.');
  const bits = byte();
  take(2);
  table(bits);
  const delays = [];
  let delay = 0, loop = false;
  while (true) {
    const kind = byte();
    if (kind === 59) break;
    if (kind === 33) {
      const label = byte();
      if (label === 249) {
        if (byte() !== 4) throw Error('Invalid control block.');
        byte();
        delay = word() * 10;
        byte();
        if (byte()) throw Error('Invalid control terminator.');
      } else {
        if (label === 1) throw Error('Plain text GIF blocks are unsupported.');
        if (label === 255 && bytes[at] === 11) {
          const name = String.fromCharCode(...bytes.slice(at + 1, at + 12));
          if (['NETSCAPE2.0', 'ANIMEXTS1.0'].includes(name) && bytes[at+12] === 3 && bytes[at+13] === 1) loop = true;
        }
        blocks();
      }
    } else if (kind === 44) {
      const x = word(), y = word(), w = word(), h = word();
      if (!w || !h || x + w > width || y + h > height) throw Error('Frame outside canvas.');
      table(byte());
      byte();
      blocks();
      delays.push(delay);
      delay = 0;
      if (delays.length > 500 || delays.length * width * height > 30000000)
        throw Error('Limit is 500 frames and 30 million total canvas pixels.');
    } else throw Error('Unexpected GIF block.');
  }
  if (delays.length < 2) throw Error('Choose an animated GIF with at least two frames.');
  return { width, height, delays, loop };
}

export function summarize(delays, matches) {
  if (matches.length !== delays.length || !matches[0]) throw Error('Missing frame data.');
  let start = 1, end = matches.length;
  while (start < end && matches[start]) start++;
  while (end > start && matches[end - 1]) end--;
  const frames = [];
  for (let i = end; i < matches.length; i++) frames.push(i);
  for (let i = 0; i < start; i++) frames.push(i);
  return {
    kind: start === matches.length ? 'Still image' : end === matches.length ? 'Distinct endpoints' : 'Matching endpoints',
    frames,
    hold: frames.reduce((sum, i) => sum + delays[i], 0)
  };
}
