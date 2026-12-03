// Synthesised sound only: a two-oscillator engine whose pitch follows the
// player's speed, a soft skid while drifting and short beeps for the
// countdown and the chequered flag. Nothing loads, nothing plays until the
// first user gesture, and every call is safe before that gesture arrives.

export function createAudio() {
  let ctx = null;
  let engine = null;
  let engineGain = null;
  let skid = null;
  let skidGain = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return false;
    }
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineGain.connect(ctx.destination);
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engine.frequency.value = 55;
    const sub = ctx.createOscillator();
    sub.type = 'square';
    sub.frequency.value = 28;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.5;
    sub.connect(subGain);
    subGain.connect(engineGain);
    engine.connect(engineGain);
    engine.start();
    sub.start();

    skidGain = ctx.createGain();
    skidGain.gain.value = 0;
    skidGain.connect(ctx.destination);
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    skid = ctx.createBufferSource();
    skid.buffer = buffer;
    skid.loop = true;
    const skidFilter = ctx.createBiquadFilter();
    skidFilter.type = 'bandpass';
    skidFilter.frequency.value = 900;
    skid.connect(skidFilter);
    skidFilter.connect(skidGain);
    skid.start();
    return true;
  }

  function beep(freq, seconds, when = 0, gain = 0.12) {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    g.gain.value = gain;
    osc.connect(g);
    g.connect(ctx.destination);
    const t = ctx.currentTime + when;
    osc.start(t);
    osc.stop(t + seconds);
  }

  return {
    unlock() { ensure(); },
    /** speedRatio 0..1 of top speed; drifting raises the skid bed. */
    update(speedRatio, drifting, running) {
      if (!ctx || !engine) return;
      const target = running ? 0.05 + speedRatio * 0.05 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      engine.frequency.setTargetAtTime(50 + speedRatio * 165, ctx.currentTime, 0.06);
      skidGain.gain.setTargetAtTime(drifting && running ? 0.035 : 0, ctx.currentTime, 0.05);
    },
    countBeep(final) { beep(final ? 880 : 440, final ? 0.34 : 0.16); },
    lapChime() { beep(660, 0.12); beep(990, 0.2, 0.1); },
    thud() { beep(90, 0.12, 0, 0.16); },
  };
}
