// Sesler dosyasız, WebAudio ile üretilir. Titreşim: telefonda Capacitor Haptics, yoksa Vibration API.

// [dalga, başlangıç Hz, bitiş Hz, süre sn, ses, gecikme sn]  ('noise' = filtreli gürültü)
const SOUNDS = {
  click: [['square', 520, 700, 0.05, 0.08]],
  dash: [['noise', 1800, 300, 0.18, 0.25]],
  miss: [['sine', 300, 140, 0.18, 0.12]],
  hit: [['noise', 900, 150, 0.1, 0.4], ['square', 180, 70, 0.1, 0.16]],
  crit: [['noise', 2400, 200, 0.18, 0.5], ['sawtooth', 440, 110, 0.22, 0.22], ['square', 880, 660, 0.12, 0.12, 0.05]],
  cast: [['triangle', 330, 880, 0.22, 0.18]],
  blast: [['noise', 600, 60, 0.45, 0.6], ['sine', 110, 40, 0.4, 0.35]],
  clash: [['square', 1200, 300, 0.18, 0.2], ['noise', 3000, 500, 0.25, 0.4]],
  blocked: [['triangle', 1400, 1100, 0.1, 0.18]],
  blink: [['sine', 900, 1800, 0.14, 0.16]],
  heal: [['sine', 520, 780, 0.16, 0.18], ['sine', 780, 1040, 0.18, 0.14, 0.1]],
  spawn: [['sine', 660, 990, 0.18, 0.16], ['sine', 990, 1320, 0.2, 0.12, 0.12]],
  pickup: [['square', 780, 1560, 0.12, 0.12], ['square', 1170, 2340, 0.14, 0.09, 0.07]],
  ko: [['sawtooth', 220, 45, 0.6, 0.28], ['noise', 400, 50, 0.5, 0.4]],
  enter: [['triangle', 260, 640, 0.3, 0.2]],
  silence: [['sine', 500, 90, 0.35, 0.2]],
  win: [['square', 523, 523, 0.16, 0.14], ['square', 659, 659, 0.16, 0.14, 0.16], ['square', 784, 784, 0.16, 0.14, 0.32], ['square', 1047, 1047, 0.45, 0.16, 0.48]],
  lose: [['sawtooth', 392, 370, 0.3, 0.14], ['sawtooth', 311, 294, 0.3, 0.14, 0.3], ['sawtooth', 233, 175, 0.6, 0.16, 0.6]],
  reward: [['triangle', 659, 659, 0.12, 0.2], ['triangle', 988, 988, 0.3, 0.2, 0.12]],
};
const MIN_GAP = 0.06;

export function createFeedback(settings) {
  let context = null;
  let noise = null;
  const last = {};

  const unlock = () => {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    if (!context) {
      context = new Ctor();
      noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (context.state === 'suspended') context.resume();
  };
  // Tarayıcılar sesi ancak bir dokunuş veya tuştan sonra açar.
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);

  function voice([type, from, to, duration, volume, delay = 0]) {
    const start = context.currentTime + delay;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    gain.connect(context.destination);
    let source, tone;
    if (type === 'noise') {
      source = context.createBufferSource();
      source.buffer = noise;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      source.connect(filter);
      filter.connect(gain);
      tone = filter.frequency;
    } else {
      source = context.createOscillator();
      source.type = type;
      source.connect(gain);
      tone = source.frequency;
    }
    tone.setValueAtTime(from, start);
    tone.exponentialRampToValueAtTime(to, start + duration);
    source.start(start);
    source.stop(start + duration);
  }

  return {
    play(name) {
      if (!settings().sound || !context || !SOUNDS[name]) return;
      const now = context.currentTime;
      if (now - (last[name] ?? -1) < MIN_GAP) return;
      last[name] = now;
      SOUNDS[name].forEach(voice);
    },
    buzz(ms) {
      if (!settings().vibration) return;
      const haptics = window.Capacitor?.Plugins?.Haptics;
      if (haptics) haptics.vibrate({ duration: ms }).catch(() => {});
      else if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms);
    },
    /** Dövüş olaylarını ses ve titreşime çevirir. */
    events(list) {
      for (const e of list) {
        if (e.type === 'hit') {
          this.play(e.crit ? 'crit' : 'hit');
          if (e.side === 0) this.buzz(e.crit ? 70 : 30);
        } else {
          this.play(e.type === 'reflect' ? 'blocked' : e.type);
          if (e.type === 'ko') this.buzz(160);
          if (e.type === 'clash') this.buzz(60);
          if (e.type === 'blast') this.buzz(20);
        }
      }
    },
  };
}
