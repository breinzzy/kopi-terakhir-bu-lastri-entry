// Tiny WebAudio synth: no audio files, no network. Click, fire, pour and win arpeggios
// built from oscillators, so the game stays a handful of static files.
export function createSound() {
  let ctx = null;
  let muted = false;

  function audio() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when) {
    if (muted) return;
    const ac = audio();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.08, ac.currentTime + (when || 0));
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + (when || 0) + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(ac.currentTime + (when || 0));
    osc.stop(ac.currentTime + (when || 0) + dur + 0.02);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    click() {
      tone(660, 0.07, 'triangle', 0.06);
    },
    fire() {
      tone(180, 0.25, 'sawtooth', 0.05);
      tone(320, 0.3, 'triangle', 0.05, 0.05);
    },
    pour() {
      tone(520, 0.12, 'sine', 0.06);
      tone(440, 0.14, 'sine', 0.06, 0.1);
      tone(360, 0.2, 'sine', 0.06, 0.2);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.07, i * 0.12));
    },
    lose() {
      [392, 330, 262].forEach((f, i) => tone(f, 0.4, 'sine', 0.06, i * 0.16));
    },
  };
}
