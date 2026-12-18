// audio-synth.js — original WebAudio gamelan: no files, no network.
// Metallophone plucks on a pelog-flavoured scale, a kendang drum thump when
// a card lands, a soft gong when a duel is won, and a lamp-hiss hush when
// it is lost. Everything is oscillators and filtered noise, started lazily
// on the first user gesture so browsers never block it.

const PELOG = [261.6, 277.2, 311.1, 349.2, 392.0, 415.3, 466.2, 523.3, 554.4, 622.3];

export class GamelanAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Create the context on first gesture; safe to call repeatedly. */
  wake() {
    if (this.ctx || typeof window === 'undefined' || !window.AudioContext) return;
    this.ctx = new window.AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  /** One metallophone note: bright attack, long shimmering decay. */
  pluck(step, { when = 0, gain = 0.22, bright = 1 } = {}) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const freq = PELOG[Math.max(0, Math.min(PELOG.length - 1, step))];
    for (const [mult, level] of [[1, 1], [2.76, 0.35 * bright], [5.4, 0.12 * bright]]) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      env.gain.setValueAtTime(gain * level, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      osc.connect(env).connect(this.master);
      osc.start(t);
      osc.stop(t + 1.7);
    }
  }

  /** Kendang: a low drum thump with a skin-snap transient. */
  drum({ when = 0, deep = 1 } = {}) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150 * deep, t);
    osc.frequency.exponentialRampToValueAtTime(55 * deep, t + 0.22);
    env.gain.setValueAtTime(0.5, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(env).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.35);
  }

  /** Gong ageng: the big hanging gong that ends a performance. */
  gong() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    for (const [freq, level] of [[65.4, 0.5], [98.2, 0.32], [130.8, 0.22], [196.5, 0.1]]) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(level, t + 0.4);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);
      osc.connect(env).connect(this.master);
      osc.start(t);
      osc.stop(t + 4.6);
    }
    this.drum({ deep: 0.7 });
  }

  /** A card lands: drum + a pluck pitched by the shadow it cast. */
  cardPlayed(shadow) {
    this.drum();
    this.pluck(Math.min(9, 2 + Math.floor(shadow / 2)), { when: 0.03 });
  }

  /** A block: two close plucks, the second answering the first. */
  blocked() {
    this.pluck(4);
    this.pluck(5, { when: 0.09 });
  }

  /** Damage: a low drum and a falling pluck. */
  hurt(amount) {
    this.drum({ deep: 0.8 });
    this.pluck(amount >= 6 ? 1 : 2, { gain: 0.26, bright: 0.6 });
  }

  /** Win flourish: rising pelog run into the gong. */
  winFlourish() {
    [0, 2, 4, 5, 7, 9].forEach((step, i) => this.pluck(step, { when: i * 0.11, gain: 0.24 }));
    setTimeout(() => this.gong(), 700);
  }

  /** Loss: the lamp dims — two descending notes and silence. */
  lossHush() {
    this.pluck(3, { gain: 0.2, bright: 0.5 });
    this.pluck(1, { when: 0.35, gain: 0.18, bright: 0.4 });
  }

  /** UI tick for hover and selection. */
  tick() {
    this.pluck(8, { gain: 0.06, bright: 0.7 });
  }
}
