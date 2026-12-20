/**
 * Procedural Harmonic Audio Engine (Web Audio API)
 * Features stereo panning by arena X-position, warm filtered shimmer echo,
 * selectable musical scales, and distinct SFX for Chrono Warp, Core Impact,
 * Quantum Portals, and multi-orb cascades.
 */
class HarmonicAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.enabled = true;
    this.lastNoteTime = 0;
    this.activeVoices = 0;
    this.maxVoices = 16;

    this.scales = {
      lydian: [
        261.63, 293.66, 329.63, 369.99, 392.00, 440.00, 493.88,
        523.25, 587.33, 659.25, 739.99, 783.99, 880.00, 987.77,
        1046.50, 1174.66, 1318.51
      ],
      zen: [
        220.00, 261.63, 293.66, 329.63, 392.00,
        440.00, 523.25, 587.33, 659.25, 783.99,
        880.00, 1046.50, 1174.66, 1318.51
      ],
      cyber: [
        196.00, 233.08, 261.63, 293.66, 311.13, 392.00, 466.16,
        523.25, 587.33, 622.25, 783.99, 932.33, 1046.50, 1174.66
      ],
      solar: [
        261.63, 293.66, 329.63, 392.00, 440.00,
        523.25, 587.33, 659.25, 783.99, 880.00,
        1046.50, 1174.66, 1318.51, 1567.98
      ]
    };
    this.currentScale = "lydian";
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.28 : 0.0;

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-15, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(5, this.ctx.currentTime);

      // Subtle filtered cosmic echo bus
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.24;

      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.26;

      const echoFilter = this.ctx.createBiquadFilter();
      echoFilter.type = "lowpass";
      echoFilter.frequency.value = 2400;

      const echoWet = this.ctx.createGain();
      echoWet.gain.value = 0.24;

      this.masterGain.connect(compressor);
      this.masterGain.connect(this.delayNode);
      this.delayNode.connect(echoFilter);
      echoFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      echoFilter.connect(echoWet);
      echoWet.connect(compressor);

      compressor.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  setEnabled(flag) {
    this.enabled = flag;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(flag ? 0.28 : 0.0, this.ctx.currentTime, 0.03);
    }
  }

  setScale(scaleKey) {
    if (this.scales[scaleKey]) {
      this.currentScale = scaleKey;
    }
  }

  _getScale() {
    return this.scales[this.currentScale] || this.scales.lydian;
  }

  _canPlay(minInterval = 0.024) {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return false;
    const now = this.ctx.currentTime;
    if (now - this.lastNoteTime < minInterval) return false;
    if (this.activeVoices >= this.maxVoices) return false;
    this.lastNoteTime = now;
    return true;
  }

  _playTone(freq, duration, type = "sine", volume = 0.2, slideTo = null, pan = 0) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(36, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    let tail = gain;
    if (typeof this.ctx.createStereoPanner === "function") {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.9, Math.min(0.9, pan)), now);
      gain.connect(panner);
      tail = panner;
    }

    osc.connect(gain);
    tail.connect(this.masterGain);

    this.activeVoices++;
    osc.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      osc.disconnect();
      gain.disconnect();
      if (tail !== gain) tail.disconnect();
    };

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playBounce(stepIndex = 0, speedFactor = 1, pan = 0) {
    if (!this._canPlay(0.026)) return;
    const scale = this._getScale();
    const idx = Math.abs(Math.floor(stepIndex)) % scale.length;
    const freq = scale[idx];
    const vol = Math.min(0.24, 0.09 + speedFactor * 0.07);
    this._playTone(freq, 0.24, "triangle", vol, null, pan);
  }

  playPaddleHit(pan = 0) {
    if (!this._canPlay(0.02)) return;
    this._playTone(174.61, 0.18, "sine", 0.26, 392.0, pan);
    this._playTone(587.33, 0.20, "triangle", 0.14, null, pan);
  }

  playCrystalBreak(ringIndex = 0, combo = 1, pan = 0) {
    if (!this._canPlay(0.018)) return;
    const scale = this._getScale();
    const idx = Math.min(scale.length - 1, (ringIndex * 2 + Math.floor(combo)) % scale.length);
    const freq = scale[idx];
    this._playTone(freq, 0.36, "sine", 0.25, null, pan);
    this._playTone(freq * 1.5, 0.28, "triangle", 0.11, null, pan);
  }

  playPrismSplit(pan = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
    const scale = this._getScale();
    const indices = [4, 6, 8, 11];
    indices.forEach((idx, i) => {
      const f = scale[idx % scale.length];
      setTimeout(() => this._playTone(f, 0.34, "sine", 0.15, null, pan), i * 34);
    });
  }

  playNovaBlast(pan = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
    this._playTone(145, 0.55, "sawtooth", 0.2, 40, pan);
    this._playTone(440, 0.45, "triangle", 0.18, 880, pan);
  }

  playChronoWarp() {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
    this._playTone(680, 0.52, "sine", 0.22, 130, 0);
    this._playTone(340, 0.56, "triangle", 0.14, 72, 0);
  }

  playPortalWarp(pan = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
    this._playTone(320, 0.24, "sine", 0.18, 960, pan);
    this._playTone(640, 0.26, "triangle", 0.12, 1280, -pan);
  }

  playCoreImpact() {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
    this._playTone(110, 0.42, "sine", 0.32, 48, 0);
    this._playTone(523.25, 0.38, "triangle", 0.18, 261.63, 0);
  }

  playPulseShockwave() {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
    this._playTone(220, 0.38, "sine", 0.28, 62, 0);
    this._playTone(659.25, 0.28, "triangle", 0.14, 329.63, 0);
  }

  playStageClear() {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
    const scale = this._getScale();
    const chord = [0, 2, 4, 6, 7, 9].map((i) => scale[i % scale.length]);
    chord.forEach((f, i) => {
      setTimeout(() => this._playTone(f, 0.7, "sine", 0.17, null, (i - 2.5) * 0.25), i * 55);
    });
  }
}

window.HarmonicAudio = HarmonicAudio;
