// Realm of the Deep: procedural WebAudio ambience, music and effects.
export class AudioEngine {
  constructor() { this.ctx = null; this.muted = false; this.musicTimer = 0; this.step = 0; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.ambience();
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.5; }
  tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(this.master); osc.start(t); osc.stop(t + dur + 0.05);
  }
  noise(dur, gain = 0.1, freq = 900, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(this.master); src.start(t);
  }
  ambience() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; data[i] = last * 3.2; }
    const src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 520;
    const g = this.ctx.createGain(); g.gain.value = 0.16;
    const lfo = this.ctx.createOscillator(), lfoG = this.ctx.createGain();
    lfo.frequency.value = 0.13; lfoG.gain.value = 0.07;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    src.connect(filter); filter.connect(g); g.connect(this.master); src.start(); lfo.start();
  }
  update(dt, mode) {
    if (!this.ctx || this.muted) return;
    this.musicTimer -= dt;
    if (this.musicTimer <= 0) {
      this.musicTimer = mode === 'fight' ? 0.42 : 0.85;
      const scale = [220, 261.63, 329.63, 392, 440, 523.25, 587.33];
      const seq = mode === 'fight' ? [0, 2, 4, 2, 5, 4, 2, 1] : [0, 2, 4, 6, 4, 2, 3, 1];
      const note = scale[seq[this.step % seq.length]];
      this.tone(note, mode === 'fight' ? 0.5 : 1.5, 'triangle', mode === 'fight' ? 0.045 : 0.035);
      if (this.step % 4 === 0) this.tone(note / 2, 2.2, 'sine', 0.05);
      if (Math.random() < 0.16 && mode !== 'fight') { // distant bird
        this.tone(1900 + Math.random() * 700, 0.16, 'sine', 0.018, 2400);
        this.tone(2100 + Math.random() * 500, 0.13, 'sine', 0.014, 1700, 0.18);
      }
      this.step++;
    }
  }
  cast() { this.noise(0.35, 0.06, 1600); }
  splash(big = false) { this.noise(big ? 0.7 : 0.4, big ? 0.22 : 0.12, big ? 700 : 1100); this.tone(180, 0.3, 'sine', 0.05, 70); }
  nibble() { this.tone(620, 0.09, 'sine', 0.04); this.noise(0.12, 0.035, 1300); }
  surge() { this.noise(0.32, 0.09, 750); this.tone(240, 0.3, 'sine', 0.05, 420); }
  land() { this.splash(true); this.tone(392, 0.35, 'triangle', 0.09, 587); }
  bite() { this.tone(880, 0.14, 'sine', 0.1); this.tone(1174, 0.2, 'sine', 0.1, null, 0.13); }
  hook() { this.tone(520, 0.18, 'triangle', 0.12, 880); this.splash(); }
  reel() { this.noise(0.09, 0.028, 2600); }
  warning() { this.tone(1560, 0.1, 'square', 0.035); }
  snap() {
    // sharp line crack: bright noise burst, pitch whip down, dull rod thump
    this.noise(0.1, 0.32, 4200); this.noise(0.3, 0.16, 2400, 0.03);
    this.tone(2200, 0.22, 'sawtooth', 0.07, 240);
    this.tone(120, 0.4, 'sine', 0.12, 55, 0.02);
    this.splash(true);
  }
  escape() { this.tone(660, 0.55, 'sine', 0.08, 300); this.noise(0.5, 0.1, 800, 0.08); }
  catchFanfare(rarity = 'Common') {
    // distinct voice per catch class
    const voices = {
      Common:    { notes: [523, 659], type: 'triangle', gain: 0.08, gap: 0.12 },
      Uncommon:  { notes: [523, 659, 784], type: 'triangle', gain: 0.09, gap: 0.12 },
      Rare:      { notes: [587, 880, 1174], type: 'sine', gain: 0.11, gap: 0.11 },
      Epic:      { notes: [440, 659, 880, 1108], type: 'triangle', gain: 0.12, gap: 0.16 },
      Legendary: { notes: [392, 523, 659, 784, 1046, 1318], type: 'triangle', gain: 0.13, gap: 0.14 },
      Mythic:    { notes: [330, 494, 659, 988, 1318, 1568], type: 'sine', gain: 0.14, gap: 0.15 },
    };
    const v = voices[rarity] || voices.Common;
    v.notes.forEach((n, i) => {
      this.tone(n, 0.8, v.type, v.gain, null, i * v.gap);
      this.tone(n * 2, 0.5, 'sine', v.gain * 0.35, null, i * v.gap + 0.03); // shimmer octave
    });
    if (rarity === 'Legendary' || rarity === 'Mythic') {
      this.tone(98, 1.6, 'sine', 0.14, 65); // deep swell under the fanfare
      this.noise(1.1, 0.07, 5200, 0.1); // sparkle wash
    }
    if (rarity === 'Epic') this.noise(0.7, 0.05, 3800, 0.08);
    this.splash(rarity !== 'Common');
  }
  coin() { this.tone(1318, 0.14, 'square', 0.045); this.tone(1760, 0.24, 'square', 0.04, null, 0.09); }
  ui() { this.tone(740, 0.08, 'sine', 0.045); }
}
