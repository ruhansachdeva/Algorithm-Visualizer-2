/* ============================================================
   Sound
   ------------------------------------------------------------
   Plays the pitches tones.mjs picks. It decides nothing about
   what should be heard; it only makes short, quiet blips.

   Browsers will not start audio until the page has had a click
   or a key press, so nothing is created until unlock() is called
   from one.
   ============================================================ */

const AudioCtx = typeof window !== 'undefined'
  ? (window.AudioContext || window.webkitAudioContext)
  : undefined;

/** Overall loudness. Quiet on purpose: this plays under whatever else is on. */
const VOLUME = 0.12;

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.panners = new Map();   // pan position -> its one StereoPannerNode
  }

  /** False in a browser with no Web Audio, where the button should say so. */
  get supported() { return !!AudioCtx; }

  /** Create the audio graph on first use. */
  _ensure() {
    if (this.ctx || !AudioCtx) return this.ctx;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = VOLUME;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }

  /**
   * Call from inside a click or key press handler. Safe to call on every
   * one: it does nothing while the audio is running. Safari reports
   * "interrupted" after an app switch, which needs the same resume.
   */
  unlock() {
    const ctx = this._ensure();
    if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {});
  }

  /**
   * The output for one side: centred, or panned for a race. One panner
   * per position, made once and kept: a race plays hundreds of tones a
   * minute, and a new panner for each would be hundreds of nodes left
   * hanging off the master for the garbage collector to find.
   */
  _out(pan) {
    if (!pan || !this.ctx.createStereoPanner) return this.master;
    let p = this.panners.get(pan);
    if (!p) {
      p = this.ctx.createStereoPanner();
      p.pan.value = pan;
      p.connect(this.master);
      this.panners.set(pan, p);
    }
    return p;
  }

  /** One blip at `freq`, starting at `at` seconds on the audio clock. */
  _blip(freq, at, duration, level, out) {
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const env = this.ctx.createGain();
    // A 5ms rise and an exponential fall, which is what keeps short
    // tones from clicking. Exponential ramps cannot reach zero, hence
    // the tiny floor.
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(level, at + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(env).connect(out);
    osc.start(at);
    osc.stop(at + duration + 0.02);
  }

  /**
   * Play pitches together, now.
   * @param {number[]} freqs  from tonesFor
   * @param {{duration?: number, pan?: number}} opts  pan -1 (left) to 1 (right)
   */
  play(freqs, { duration = 0.06, pan = 0 } = {}) {
    if (!this.enabled || !freqs.length) return;
    const ctx = this._ensure();
    if (!ctx || ctx.state !== 'running') return;
    const out = this._out(pan);
    // Two tones at once share the level, so a chord is no louder than a note.
    for (const f of freqs) this._blip(f, ctx.currentTime, duration, 1 / freqs.length, out);
  }

  /** Play pitches one after another, `gap` seconds apart: the finishing sweep. */
  run(freqs, { gap = 0.028, pan = 0 } = {}) {
    if (!this.enabled || !freqs.length) return;
    const ctx = this._ensure();
    if (!ctx || ctx.state !== 'running') return;
    const out = this._out(pan);
    freqs.forEach((f, k) => this._blip(f, ctx.currentTime + k * gap, gap * 2.2, 0.8, out));
  }
}
