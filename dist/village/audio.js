// An original cheerful Christmas workshop melody, played after an explicit tap.
export function createAudio(onChange) {
  let ctx,
    master,
    timer,
    enabled = false,
    beat = 0;
  // Bright C major, a bouncy 4/4 pulse, little bell answers and a warm bass.
  const step = 0.28;
  const tune = [
    76,79,76,79,81,79,76,0,
    77,81,79,77,76,77,81,0,
    74,79,83,81,79,74,79,0,
    76,79,84,83,81,79,76,0,
    81,84,83,81,79,76,81,0,
    77,81,84,81,79,77,81,0,
    79,83,86,84,83,81,79,0,
    76,79,84,79,76,74,72,0,
  ];
  const chords = [[48,55,60,64],[53,60,65,69],[43,55,59,62],[48,55,60,64],
    [45,52,57,60],[53,60,65,69],[43,55,59,62],[48,55,60,64]];
  function score(i, play) {
    const n = tune[i], chord = chords[Math.floor(i/8)], pulse = i % 8;
    if (n) {
      play(n,0.42,0.13,false);
      if (pulse === 0 || pulse === 4) play(n+12,0.24,0.023,false);
    }
    if (pulse === 0 || pulse === 4) play(chord[pulse === 0 ? 0 : 1],0.48,0.065,true);
    if (pulse === 2 || pulse === 6) {
      play(chord[2],0.25,0.040,true);
      play(chord[3],0.25,0.027,false);
    }
    if (pulse === 7) play(chord[3]+12,0.19,0.028,false);
  }
  // A native media element gives iOS Safari and standalone web apps a
  // separate music playback route, independent of Web Audio's silent-mode
  // behaviour. Generate a short seamless WAV from the existing melody.
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let media;
  let generation = 0;
  function makeMusic() {
    const rate = 22050;
    const count = Math.round(tune.length * step * rate);
    const samples = new Float32Array(count);
    function add(midi, start, length, gain, triangle = false) {
      const first = Math.round(start * rate);
      const n = Math.round(length * rate);
      const hz = 440 * 2 ** ((midi - 69) / 12);
      for (let i = 0; i < n; i++) {
        const t = i / rate;
        const attack = Math.min(1, t / 0.018);
        const decay = Math.exp(-7 * t / length);
        const phase = 2 * Math.PI * hz * t;
        const wave = triangle ? 2 * Math.asin(Math.sin(phase)) / Math.PI : Math.sin(phase);
        samples[(first + i) % count] += wave * gain * attack * decay;
      }
    }
    tune.forEach((_,i) => score(i,(n,length,gain,triangle) =>
      add(n,i*step,length,gain,triangle)));
    const data = new ArrayBuffer(44 + count * 2), v = new DataView(data);
    const tag = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
    tag(0, 'RIFF'); v.setUint32(4, data.byteLength - 8, true); tag(8, 'WAVE');
    tag(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    tag(36, 'data'); v.setUint32(40, count * 2, true);
    for (let i = 0; i < count; i++) v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i] * 0.65)) * 32767), true);
    const player = new Audio(URL.createObjectURL(new Blob([data], {type:'audio/wav'})));
    player.loop = true;
    player.preload = 'auto';
    player.playsInline = true;
    player.setAttribute('playsinline', '');
    return player;
  }
  function note(midi, start, length, gain, type = 'sine') {
    const oscillator = ctx.createOscillator(),
      envelope = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.018);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(start);
    oscillator.stop(start + length + 0.03);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
  }
  function tick() {
    if (!enabled || document.hidden) return;
    const at = ctx.currentTime + 0.02;
    score(beat % tune.length,(n,length,gain,triangle) =>
      note(n,at,length,gain,triangle ? 'triangle' : 'sine'));
    beat++;
  }
  async function toggle() {
    const attempt = ++generation;
    enabled = !enabled;
    onChange(enabled);
    clearInterval(timer);
    if (!enabled) {
      media?.pause();
      if (ctx) await ctx.suspend().catch(() => {});
      return;
    }
    try {
      // Call play directly within the trusted click, before any await.
      // Keep native playback on iOS; desktop preserves the live synthesizer.
      if (ios) {
        try {
          if (navigator.audioSession) navigator.audioSession.type = 'playback';
        } catch { /* Older iOS versions do not support audioSession. */ }
        if (!media) media = makeMusic();
        const started = media.play();
        // Keep the original interaction effects where Web Audio is supported.
        // Failure to unlock effects must never prevent native music playback.
        try {
          if (!ctx) {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
            master = ctx.createGain();
            master.gain.value = 0.46;
            master.connect(ctx.destination);
          }
          ctx.resume().catch(() => {});
        } catch { /* Music uses its own independent playback route. */ }
        await started;
        if (attempt !== generation || !enabled) return;
        return;
      }
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = 0.46;
        master.connect(ctx.destination);
      }
      await ctx.resume();
      if (attempt !== generation || !enabled) return;
      tick();
      timer = setInterval(tick, Math.round(step * 1000));
    } catch {
      if (attempt !== generation) return;
      enabled = false;
      media?.pause();
      onChange(false);
    }
  }
  function effect(kind) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    (kind === 'locked' ? [55, 53] : kind === 'celebrate' ? [72, 76, 79, 84] : [76, 83]).forEach((n, i) =>
      note(n, ctx.currentTime + 0.1 * i, 0.52, 0.17),
    );
  }
  return { toggle, effect };
}
