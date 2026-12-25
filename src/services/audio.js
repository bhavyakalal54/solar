// A quiet ambient pad synthesised with the Web Audio API, so no sound files are
// needed. Nothing is created until the user switches sound on.

const VOICES = [
  // [frequency Hz, level, slow swell rate Hz]
  [55, 0.5, 0.05],
  [82.41, 0.3, 0.071],
  [110.3, 0.18, 0.043],
  [164.2, 0.07, 0.093],
];

function createAmbientSound() {
  let context = null;
  let master = null;

  function build() {
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextClass) return false;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);

    for (const [frequency, level, rate] of VOICES) {
      const tone = context.createOscillator();
      tone.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.value = level * 0.65;
      const swell = context.createOscillator();
      swell.frequency.value = rate;
      const depth = context.createGain();
      depth.gain.value = level * 0.35;
      swell.connect(depth).connect(gain.gain);
      tone.connect(gain).connect(master);
      tone.start();
      swell.start();
    }

    // Low-passed brown noise, like a distant wind.
    const buffer = context.createBuffer(1, context.sampleRate * 6, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < samples.length; i += 1) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      samples[i] = last * 3;
    }
    const noise = context.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const level = context.createGain();
    level.gain.value = 0.25;
    noise.connect(filter).connect(level).connect(master);
    noise.start();
    return true;
  }

  return {
    /** Returns false if audio is unavailable. */
    set(on, volume) {
      if (on && !context && !build()) return false;
      if (!context) return true;
      if (on) context.resume();
      master.gain.setTargetAtTime(on ? volume * 0.35 : 0, context.currentTime, 0.5);
      return true;
    },
  };
}

export const ambientSound = createAmbientSound();
