/** Original pentatonic instrument recipes; no recorded or remote assets. */
const SCALE = [0, 2, 4, 7, 9];
const ROOTS = [220, 196, 261.6256, 246.9417, 164.8138];
const MOTIFS = [
  [0, 2, 1, 4, 2, 0], [2, 0, 3, 1, 4, 1], [0, 3, 2, 4, 1, 2],
  [4, 1, 3, 0, 2, 3], [1, 0, 2, 4, 3, 0],
];
const clamp = (n, lo, hi, fallback = lo) => Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
const layers = (world, calm) => calm ? 1 : world === 2 ? 3 : world >= 3 ? 2 : 1;
export function playRecipe(ctx, destination, world = 0, type = 'step', color = 0, height = 0, time = ctx.currentTime, volume = .5, calm = false) {
  world = Math.floor(clamp(world, 0, 4));
  volume = clamp(volume, 0, 1, .5);
  const at = Math.max(ctx.currentTime, Number.isFinite(time) ? time : ctx.currentTime);
  const degree = Math.floor(clamp(color, 0, 24));
  const semitone = SCALE[degree % 5] + Math.floor(degree / 5) * 12 + Math.round(clamp(height, -2, 3)) * 2;
  const frequency = Math.min(1400, ROOTS[world] * 2 ** (semitone / 12));
  const duration = type === 'complete' ? .85 : type === 'music' ? .55 : type === 'jump' ? .34 : .22;
  const end = at + duration;
  const nodes = [];
  if (volume === 0) return { end: at, nodes, voices: 0 };
  // Low recipe amplitude also keeps offline evidence safe before the live master.
  const amplitude = volume * (type === 'music' ? .045 : .075) * (calm ? .65 : 1);
  for (let layer = 0; layer < layers(world, calm); layer++) {
    const oscillator = ctx.createOscillator(), gain = ctx.createGain();
    oscillator.type = world === 1 ? 'triangle' : 'sine';
    const ratio = world === 2 ? [1, 2, 3][layer] : world === 3 ? [1, 1.5][layer] : world === 4 ? [1, 2.01][layer] : 1;
    oscillator.frequency.setValueAtTime(frequency * ratio, at);
    if (type === 'jump') oscillator.frequency.exponentialRampToValueAtTime(frequency * ratio * 1.16, end);
    const weight = layer === 0 ? 1 : world === 2 ? .18 / layer : .3;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(amplitude * weight, at + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, end - .015);
    gain.gain.linearRampToValueAtTime(0, end);
    oscillator.connect(gain); gain.connect(destination);
    oscillator.start(at); oscillator.stop(end + .005);
    nodes.push(oscillator, gain);
  }
  return { end: end + .005, nodes, voices: layers(world, calm) };
}
/** Share this chain for live playback and OfflineAudioContext evidence. */
export function createOutputChain(ctx, destination = ctx.destination) {
  const master = ctx.createGain(), compressor = ctx.createDynamicsCompressor();
  master.gain.setValueAtTime(.55, ctx.currentTime);
  for (const [key, value] of Object.entries({ threshold: -20, knee: 20, ratio: 6, attack: .015, release: .2 })) compressor[key].setValueAtTime(value, ctx.currentTime);
  master.connect(compressor); compressor.connect(destination);
  return { master, compressor };
}
const PRIORITY = { music: 0, step: 1, land: 2, jump: 3, collect: 4, complete: 5 };
const INTERVAL = { step: .5, land: .12, jump: .1, collect: .06, complete: .5 };
export class Sound {
  constructor({ contextFactory } = {}) {
    this._factory = contextFactory || (() => {
      const Constructor = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Constructor) throw new Error('Audio unavailable');
      return new Constructor();
    });
    this.context = null; this.master = null; this.compressor = null;
    this.volume = .5; this.calm = false; this.world = 0;
    this._status = 'Sound starts with a gesture'; this._voices = [];
    this._motif = 0; this._nextMusic = 0; this._lastEvents = new Map();
    this._attempt = 0; this._enabled = false;
  }
  get state() { return this.volume === 0 ? 'Muted' : this._status === 'Sound ready' && this.context && this.context.state !== 'running' ? 'Sound paused — swipe to retry' : this._status; }
  async unlock(eventType) {
    if (!['pointerdown', 'pointerup', 'touchstart', 'touchend', 'keydown'].includes(eventType)) return false;
    this._enabled = true;
    const attempt = ++this._attempt;
    if (this.context?.state === 'running') { this._status = 'Sound ready'; return true; }
    return this._activate(attempt);
  }
  async _activate(attempt) {
    try {
      if (!this.context || this.context.state === 'closed') {
        this.context = this._factory();
        Object.assign(this, createOutputChain(this.context));
      }
      const ctx = this.context;
      // Invoke inside this gesture even if an older resume never settled.
      // Bound this promise so callers never wait for an activation the browser denied.
      let timer;
      const resumed = ctx.state === 'running' ? true : await Promise.race([
        Promise.resolve(ctx.resume()).then(() => true),
        new Promise(resolve => { timer = setTimeout(() => resolve(false), 50); }),
      ]).finally(() => clearTimeout(timer));
      if (attempt !== this._attempt) return false;
      if (!resumed) { this._status = 'Sound paused — swipe to retry'; return false; }
      this._status = this.context.state === 'running' ? 'Sound ready' : 'Sound paused — swipe to retry';
      this._nextMusic = this.context.currentTime + 1;
      return this.context.state === 'running';
    } catch { if (attempt === this._attempt) this._status = 'Sound unavailable — swipe to retry'; return false; }
  }
  set({ volume = this.volume, calm = this.calm } = {}) {
    this.volume = clamp(volume, 0, 1, .5); this.calm = calm === true;
    // Stop existing notes immediately through a short fade when muting or calming.
    if (this.volume === 0 || this.calm) this._stop();
  }
  setWorld(index) { this.world = Math.floor(clamp(index, 0, 4)); this._motif = 0; this._nextMusic = (this.context?.currentTime || 0) + 1; this._stop(); }
  _stop() {
    const now = this.context?.currentTime || 0;
    for (const voice of this._voices) {
      for (const node of voice.nodes) {
        try {
          if (node.gain) { node.gain.cancelScheduledValues(now); node.gain.setTargetAtTime(0, now, .015); }
          else if (node.stop) node.stop(now + .08);
        } catch { /* Already ended. */ }
      }
    }
    // Keep fading voices counted until they actually stop.
    this._voices.forEach(voice => { voice.end = Math.min(voice.end, now + .08); });
  }
  _play(type, color, height) {
    const ctx = this.context;
    if (!this._enabled || !ctx || ctx.state !== 'running' || this.volume <= 0) {
      if (ctx && ctx.state !== 'running') this._status = 'Sound paused — swipe to retry';
      return false;
    }
    this._voices = this._voices.filter(v => v.end > ctx.currentTime);
    const needed = layers(this.world, this.calm), priority = PRIORITY[type] ?? 1;
    let at = ctx.currentTime;
    while (this._voices.reduce((n, v) => n + v.voices, 0) + needed > 12) {
      const index = this._voices.findIndex(v => (PRIORITY[v.type] ?? 1) < priority);
      if (index < 0) return false;
      const [retired] = this._voices.splice(index, 1);
      for (const node of retired.nodes) {
        try {
          if (node.gain) { node.gain.cancelScheduledValues(ctx.currentTime); node.gain.setTargetAtTime(0, ctx.currentTime, .005); }
          else if (node.stop) node.stop(ctx.currentTime + .02);
        } catch { /* Already ended. */ }
      }
      // Start after the stolen oscillators stop: never exceed twelve voices.
      at = Math.max(at, ctx.currentTime + .025);
    }
    const voice = playRecipe(ctx, this.master, this.world, type, color, height, at, this.volume, this.calm);
    voice.type = type;
    // Disconnect completed nodes, retaining no accumulated audio graph.
    voice.nodes[0].onended = () => { for (const node of voice.nodes) try { node.disconnect(); } catch { /* Already disconnected. */ } };
    this._voices.push(voice);
    return true;
  }
  event(type, colorIndex = 0, height = 0) {
    const now = this.context?.currentTime || 0;
    if (now - (this._lastEvents.get(type) ?? -Infinity) < (INTERVAL[type] ?? .5)) return false;
    const played = this._play(type, colorIndex, height);
    if (played) this._lastEvents.set(type, now);
    return played;
  }
  update() {
    const ctx = this.context;
    if (!this._enabled || !ctx || ctx.state !== 'running' || this.volume === 0) return;
    this._voices = this._voices.filter(v => v.end > ctx.currentTime);
    if (ctx.currentTime < this._nextMusic) return;
    this._nextMusic = ctx.currentTime + (this.calm ? 2.6 : 1.3);
    this._play('music', MOTIFS[this.world][this._motif++ % 6], -.5);
  }
  suspend() {
    this._enabled = false; this._stop(); this._status = 'Sound paused — swipe to retry';
    try { this.context?.suspend()?.catch(() => {}); } catch { /* Unavailable contexts are silent. */ }
  }
}
