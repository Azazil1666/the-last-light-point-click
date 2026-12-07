// All sound is synthesised with WebAudio: no audio files ship with the game.
// The context is created on the first pointer interaction (browsers require a
// gesture), every call is guarded, and M mutes. A headless screenshot run never
// touches this file's sounds, because no gesture happens there.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, vol, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, ac.currentTime + when);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(ac.currentTime + when);
      osc.stop(ac.currentTime + when + dur);
    } catch {
      // Sound is garnish: a failure here never breaks the game.
    }
  }

  function noise(dur, vol, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const len = Math.floor(ac.sampleRate * dur);
      const buffer = ac.createBuffer(1, len, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const gain = ac.createGain();
      gain.gain.value = vol;
      const filter = ac.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 2500;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(ac.currentTime + when);
    } catch {
      // As above: sound never breaks the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    play(name) {
      if (muted) return;
      switch (name) {
        case 'click':
          tone(520, 0.06, 'sine', 0.12);
          break;
        case 'pickup':
          tone(660, 0.09, 'sine', 0.14);
          tone(880, 0.12, 'sine', 0.14, 0.08);
          break;
        case 'pour':
          tone(300, 0.25, 'sine', 0.1);
          tone(240, 0.3, 'sine', 0.08, 0.12);
          break;
        case 'light':
          noise(0.4, 0.12);
          tone(220, 0.5, 'sine', 0.12, 0.1);
          tone(440, 0.6, 'sine', 0.08, 0.2);
          break;
        case 'talk':
          tone(740, 0.07, 'triangle', 0.1);
          tone(620, 0.07, 'triangle', 0.1, 0.09);
          break;
        case 'bell':
          tone(1180, 0.4, 'sine', 0.14);
          tone(1560, 0.5, 'sine', 0.08, 0.05);
          break;
        case 'win':
          tone(523, 0.18, 'sine', 0.14);
          tone(659, 0.18, 'sine', 0.14, 0.15);
          tone(784, 0.35, 'sine', 0.14, 0.3);
          break;
        case 'storm':
          noise(0.9, 0.16);
          tone(90, 0.9, 'sine', 0.14);
          break;
        case 'thunder':
          noise(0.5, 0.07);
          break;
        default:
          tone(520, 0.06, 'sine', 0.1);
          break;
      }
    },
  };
}
