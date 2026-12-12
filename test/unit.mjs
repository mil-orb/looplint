import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspect, summarize, maxBytes} from '../src/gif.mjs';
import {example} from '../src/example.mjs';

test('reads GIF delays, size and loop marker', () => {
  assert.deepEqual(inspect(example()), {width:96,height:64,loop:true,delays:Array(13).fill(80)});
});
test('sums both sides without counting internal matches', () => {
  assert.deepEqual(summarize([20,30,40,50,60,70,80],[1,1,0,1,0,1,1]),
    {kind:'Matching endpoints',frames:[5,6,0,1],hold:200});
});
test('all equal counts exactly one pass', () => {
  assert.deepEqual(summarize([0,10],[1,1]), {kind:'Still image',frames:[0,1],hold:10});
});
test('a distinct ending leaves only the opening run', () => {
  assert.deepEqual(summarize([30,40,20],[1,1,0]), {kind:'Distinct endpoints',frames:[0,1],hold:70});
});
test('rejects truncated data before decoding', () => {
  const gif=example([0,1]);
  for(let i=0;i<gif.length;i+=53) assert.throws(()=>inspect(gif.subarray(0,i)));
  assert.throws(()=>inspect(gif.subarray(0,-1)));
});
test('rejects oversized input, invalid signature and one frame', () => {
  assert.throws(()=>inspect(new Uint8Array(maxBytes+1)),/12 MiB/);
  assert.throws(()=>inspect(Buffer.from('not gif')),/GIF file/);
  assert.throws(()=>inspect(example([0])),/two frames/);
  const gif=example();
  gif.writeUInt16LE(65535,6);
  assert.throws(()=>inspect(gif),/Canvas/);
});

test('rejects invalid bounds, malformed controls and excessive frame counts', () => {
  const frame = Buffer.from([44,0,0,0,0,1,0,1,0,0,2,2,68,1,0]);
  const wrap = (n, side) => Buffer.concat([Buffer.from('GIF89a'),
    Buffer.from([side,0,side,0,128,0,0,0,0,0,255,255,255]), ...Array(n).fill(frame), Buffer.from([59])]);
  assert.throws(()=>inspect(wrap(501,1)),/500 frames/);
  assert.throws(()=>inspect(wrap(500,255)),/30 million/);
  const gif=wrap(2,1);
  gif[20]=1;
  assert.throws(()=>inspect(gif),/outside canvas/);
  const bad=example([0,1]);
  bad[bad.indexOf(Buffer.from([33,249,4]))+2]=250;
  assert.throws(()=>inspect(bad),/control block/);
});

test('small cyclic runs agree with a separate rotated sequence oracle', () => {
  for (let len=2;len<=10;len++) for(let mask=1;mask<(1<<len);mask+=2) {
    const flags=Array.from({length:len},(_,i)=>!!(mask & (1<<i)));
    const delays=flags.map((_,i)=>10*i);
    const expected=flags.map((_,i)=>i).filter(i=>
      flags.slice(0,i+1).every(Boolean) || flags.slice(i).every(Boolean));
    const result=summarize(delays,flags);
    assert.deepEqual([...result.frames].sort((a,b)=>a-b),expected);
    assert.equal(result.hold,expected.reduce((sum,i)=>sum+delays[i],0));
  }
});
