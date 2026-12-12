// A 16-color orbit. Restart the GIF dictionary before codes need six bits.
export function example(positions = [...Array(12).keys(), 0]) {
  const palette = '121431 252650 38346c 57449a 8563d5 bca1ff e6dfff ffffff ff734d ffad51 ffe08b fff7cb 389dad 65e1c1 26355f 171d40';
  const out = [...Buffer.from('GIF89a'),96,0,64,0,243,0,0,...Buffer.from(palette.replaceAll(' ',''),'hex'),
    33,255,11,...Buffer.from('NETSCAPE2.0'),3,1,0,0,0];
  for (const t of positions) {
    out.push(33,249,4,4,8,0,0,0,44,0,0,0,0,96,0,64,0,0,4);
    const data = [];
    let bits = 0, count = 0;
    function code(value) {
      bits |= value << count;
      count += 5;
      if (count >= 8) { data.push(bits & 255); bits >>= 8; count -= 8; }
    }
    const angle = (t - 2) * Math.PI / 6;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 96; x++) {
      let c = (x * 71 + y * 43 + x * y * 3) % 233 === 1 ? 5 : 0;
      const u = x - 47, v = y - 31;
      const orbit = Math.hypot(u / 38, (v + u * .28) / 15);
      if (Math.abs(orbit - 1) < .035) c = 3;
      const r = Math.hypot(u,v);
      if (r <= 19) {
        c = r > 18 ? 5 : (u * .55 + v > 8 ? 2 : 4);
        if (r < 18 && [1,2,3,8,9].includes(Math.round(v + u * .24 + u*u*.012 + 24) % 16)) c--;
        if (r < 18 && Math.hypot(u+5,v+6) > 19) c = 1;
        if (r < 18 && Math.hypot(u-4,v-5) > 21) c = 6;
      }
      if (Math.abs(orbit - 1) < .045 && v + u * .28 > 0) c = 5;
      for (let k=6;k>=0;k--) {
        const a = angle - k * .106, dx = 38*Math.cos(a);
        const d = Math.hypot(u-dx,v+dx*.28-15*Math.sin(a));
        if (d < 5 - k * .64) c = k > 3 ? 8 : k ? 9 : d < 3 ? 11 : 10;
      }
      if (x % 12 === 0) code(16);
      code(c);
    }
    code(17);
    if (count) data.push(bits & 255);
    for (let i=0;i<data.length;i+=255) {
      const part = data.slice(i,i+255);
      out.push(part.length,...part);
    }
    out.push(0);
  }
  return Buffer.from([...out,59]);
}
