import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../village/audio.js', import.meta.url), 'utf8');
const { createAudio } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
  userAgent: 'iPhone', platform: 'iPhone', maxTouchPoints: 5, audioSession: {}
}});
globalThis.window = {};
let media;
globalThis.Audio = class {
  constructor(url) { this.url=url; this.paused=true; media=this; }
  setAttribute() {}
  async play() { this.paused=false; }
  pause() { this.paused=true; }
};
let states=[];
const audio=createAudio(s=>states.push(s));
assert.equal(media,undefined,'must not autoplay');
await audio.toggle();
assert.equal(media.loop,true);
assert.equal(media.paused,false);
assert.equal(navigator.audioSession.type,'playback');
const wav=Buffer.from(await (await fetch(media.url)).arrayBuffer());
assert.equal(wav.toString('ascii',0,4),'RIFF');
assert.equal(wav.toString('ascii',8,12),'WAVE');
assert.equal(wav.readUInt32LE(24),22050);
assert(wav.readUInt32LE(40)>440000);
assert(wav.subarray(44).some(b=>b!==0),'music must contain audible samples');
await audio.toggle();
assert.equal(media.paused,true);
assert.deepEqual(states,[true,false]);
URL.revokeObjectURL(media.url);
console.log('PASS: iOS music gesture, valid non-silent WAV, loop, playback session and mute');
