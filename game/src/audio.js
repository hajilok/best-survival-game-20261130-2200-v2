// Sound, synthesised with WebAudio — no audio files, no network. A chop is a short
// filtered thock, a pickup a bright blip, a wolf's howl a sliding sine, fire a soft
// crackle of filtered noise, and the wind a slow-breathing low pass.

export function createAudio() {
  let context = null;
  let master = null;
  let fireGain = null;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      // Fire crackle: looped noise through a low pass, silent until a fire is near.
      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = context.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      fireGain = context.createGain();
      fireGain.gain.value = 0;
      noise.connect(filter).connect(fireGain).connect(master);
      noise.start();
    } catch {
      return false;
    }
    return true;
  }

  function tone(frequency, duration, type, volume, slideTo) {
    if (!ensure() || muted) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  function thock(frequency, volume) {
    if (!ensure() || muted) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.4, now + 0.09);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    oscillator.connect(gain).connect(master);
    oscillator.start(now);
    oscillator.stop(now + 0.12);
  }

  return {
    unlock() {
      if (ensure() && context.state === 'suspended') void context.resume();
    },
    chop() { thock(180, 0.35); },
    mine() { thock(320, 0.3); },
    pick() { tone(660, 0.12, 'sine', 0.22, 880); },
    craft() { tone(392, 0.14, 'triangle', 0.25); tone(523, 0.2, 'triangle', 0.22); },
    hurt() { tone(140, 0.25, 'sawtooth', 0.3, 70); },
    howl() { tone(520, 1.1, 'sine', 0.12, 760); tone(780, 0.9, 'sine', 0.05, 980); },
    eat() { tone(300, 0.1, 'sine', 0.2, 420); },
    dawn() { tone(262, 0.3, 'triangle', 0.18); tone(392, 0.4, 'triangle', 0.16, 523); },
    /** Fire crackle follows how close the nearest lit fire is (0 = silent). */
    setFireLevel(level) {
      if (!ensure() || muted) return;
      fireGain.gain.setTargetAtTime(Math.min(0.16, level * 0.16), context.currentTime, 0.2);
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
  };
}
