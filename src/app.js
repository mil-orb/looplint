const el = id => document.getElementById(id);
const preview = el('screen');
const ctx = preview.getContext('2d');
let state, step = 0, running = false, timer;

function pause() {
  clearTimeout(timer);
  running = false;
  el('play').textContent = 'Play';
}
function show(i) {
  const {delays, thumbs} = state;
  step = (i + delays.length) % delays.length;
  ctx.drawImage(thumbs[step], 0, 0);
  el('counter').textContent = 'Frame ' + (step + 1) + ' / ' + delays.length;
  el('time').textContent = delays[step] + ' ms';
  el('seek').value = step;
  el('seek').setAttribute('aria-valuetext', el('counter').textContent);
  el('ticks').childNodes.forEach((node, j) => node.classList.toggle('current', step === j));
}
function play() {
  if (running) return pause();
  running = true;
  el('play').textContent = 'Pause';
  const tick = () => {
    timer = setTimeout(() => { show(step + 1); tick(); }, Math.max(20, state.delays[step]));
  };
  tick();
}
function render(result) {
  state = result;
  const {width,height,delays,loop,frames,kind,hold,thumbs,name} = result;
  preview.width = thumbs[0].width;
  preview.height = thumbs[0].height;
  el('name').textContent = name;
  el('meta').textContent = width + ' × ' + height + ' px   /   ' + delays.length + ' frames   /   ' +
    delays.reduce((a,b)=>a+b,0) + ' ms';
  el('kind').textContent = kind;
  el('hold').textContent = hold;
  el('info').textContent = kind === 'Still image' ? 'All frames match. This is the duration of one pass.' :
    kind === 'Distinct endpoints' ? 'The final frame differs from the first. Timing shown for the opening pose.' :
    'The ending and opening show the same pixels. If the pause feels wrong, check for an extra frame in your export.';
  el('note').textContent = (loop ? '' : 'No known loop marker. Preview assumes repeat. ') +
    (delays.includes(0) ? 'Zero includes unspecified delays. ' : '') + 'Encoded timing. Preview uses a 20 ms minimum.';
  el('seek').max = delays.length - 1;
  el('ticks').replaceChildren(...delays.map((delay,i) => {
    const bar = document.createElement('span');
    bar.classList.toggle('match',frames.includes(i));
    bar.style.height = (18 + 82 * delay / Math.max(1,...delays)) + '%';
    return bar;
  }));
  el('matches').replaceChildren(...frames.map(i => {
    const button = document.createElement('button');
    button.textContent = '#' + (i+1) + '   ' + delays[i] + ' ms';
    button.onclick = () => {pause(); show(i);};
    return button;
  }));
  el('results').hidden = false;
  show(0);
}
async function load(file) {
  if (el('open').disabled) return;
  pause();
  el('results').hidden = true;
  state = null;
  el('open').disabled = el('demo').disabled = true;
  el('status').textContent = 'Reading frames…';
  let decoder;
  try {
    if (!window.ImageDecoder || !await ImageDecoder.isTypeSupported('image/gif'))
      throw Error('Open this file in a current version of Chrome or Edge with ImageDecoder support.');
    if (file && file.size > maxBytes) throw Error('Choose a GIF up to 12 MiB.');
    const data = file ? new Uint8Array(await file.arrayBuffer()) :
      Uint8Array.from(atob('EXAMPLE_BYTES'), c => c.charCodeAt(0));
    const meta = inspect(data);
    const {width,height,delays} = meta;
    decoder = new ImageDecoder({type:'image/gif', data, preferAnimation:true});
    await decoder.tracks.ready;
    if (decoder.tracks.selectedTrack?.frameCount !== delays.length) throw Error('Frame count mismatch.');
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const brush = canvas.getContext('2d',{willReadFrequently:true});
    const matches = [], thumbs = [];
    let first;
    const scale = Math.min(1, 720 / Math.max(width,height));
    for (let i=0; i<delays.length; i++) {
      const {image} = await decoder.decode({frameIndex:i});
      try {
        brush.clearRect(0,0,width,height);
        brush.drawImage(image,0,0);
        const pixels = new Uint32Array(brush.getImageData(0,0,width,height).data.buffer);
        first ??= pixels;
        matches.push(pixels.every((p,j)=>p===first[j]));
        const thumb = document.createElement('canvas');
        thumb.width = Math.max(1,Math.round(width*scale));
        thumb.height = Math.max(1,Math.round(height*scale));
        thumb.getContext('2d').drawImage(canvas,0,0,thumb.width,thumb.height);
        thumbs.push(thumb);
      } finally { image.close(); }
    }
    render({...meta, ...summarize(delays,matches), thumbs, name:file?.name ?? 'orbit.gif'});
    el('status').textContent = '';
  } catch (error) {
    el('status').textContent = error instanceof DOMException ? 'Could not decode this GIF. Try a fresh export.' : error.message;
  } finally {
    decoder?.close();
    el('open').disabled = el('demo').disabled = false;
  }
}
el('demo').onclick = () => load();
el('open').onclick = () => el('file').click();
el('file').onchange = e => {
  const file = e.target.files[0];
  if (file) load(file);
  e.target.value = '';
};
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) load(e.dataTransfer.files[0]); });
el('play').onclick = play;
el('prev').onclick = () => { pause(); show(step-1); };
el('next').onclick = () => { pause(); show(step+1); };
el('seek').oninput = e => { pause(); show(Number(e.target.value)); };
el('save').onclick = () => {
  const {width,height,delays,loop,kind,frames,hold} = state;
  const report = {width,height,delaysMs:delays,loopMarker:loop,kind,holdMs:hold,frameNumbers:frames.map(i=>i+1)};
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  link.download = 'looplint.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),10000);
};
load();
