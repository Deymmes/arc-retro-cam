/**
 * Procedural Vintage Analog Audio Engine (Web Audio API)
 * Synthesizes authentic Super 8 projector purr, vinyl/film crackle, VHS tape hiss,
 * mechanical SLR shutter click, cassette clunk, and old-film splice cuts —
 * and routes gallery video audio / mic + vintage FX into a unified MediaStream
 * for MediaRecorder video export.
 */

class RetroAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.recordDest = null;
    this.videoSourceNode = null;
    this.videoGainNode = null;
    this.micSourceNode = null;

    this.ambientMode = "off"; // "off" | "super8" | "vinyl" | "vhs"
    this.ambientVolume = 0.4;
    this.uiSfxEnabled = true;

    this._ambientNodes = [];
    this._crackleTimer = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.0;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.ambientVolume;

      this.recordDest = this.ctx.createMediaStreamDestination();

      // Ambient & one-shot film FX go to both speakers and video recording
      this.ambientGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.recordDest);

      // Inaudible keep-alive clock (-100dB) so Chromium MediaRecorder never stalls
      // waiting for audio frames when ambient sound is off or video is quiet.
      const keepAliveOsc = this.ctx.createOscillator();
      const keepAliveGain = this.ctx.createGain();
      keepAliveOsc.frequency.value = 30;
      keepAliveGain.gain.value = 0.00001;
      keepAliveOsc.connect(keepAliveGain);
      keepAliveGain.connect(this.recordDest);
      keepAliveOsc.start();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Connects an HTML <video> element once so gallery video audio plays
   * through speakers AND mixes into MediaRecorder output.
   */
  attachVideoElement(videoEl) {
    const ctx = this.ensureContext();
    if (this.videoSourceNode) return;
    try {
      this.videoSourceNode = ctx.createMediaElementSource(videoEl);
      this.videoGainNode = ctx.createGain();
      this.videoGainNode.gain.value = 1.0;
      this.videoSourceNode.connect(this.videoGainNode);
      this.videoGainNode.connect(ctx.destination);
      this.videoGainNode.connect(this.recordDest);
    } catch (_) {
      // Ignore if already attached or unsupported
    }
  }

  setVideoGain(muted) {
    if (this.videoGainNode && this.ctx) {
      this.videoGainNode.gain.setTargetAtTime(muted ? 0.0 : 1.0, this.ctx.currentTime, 0.02);
    }
  }

  /**
   * Routes live camera microphone directly into recordDest ONLY (no speaker echo).
   */
  attachMicStream(stream) {
    this.detachMicStream();
    if (!stream || !stream.getAudioTracks().length) return;
    const ctx = this.ensureContext();
    try {
      this.micSourceNode = ctx.createMediaStreamSource(stream);
      this.micSourceNode.connect(this.recordDest);
    } catch (_) {
      this.micSourceNode = null;
    }
  }

  detachMicStream() {
    if (this.micSourceNode) {
      try {
        this.micSourceNode.disconnect();
      } catch (_) {}
      this.micSourceNode = null;
    }
  }

  getRecordingAudioTrack() {
    this.ensureContext();
    return this.recordDest.stream.getAudioTracks()[0] || null;
  }

  _createNoiseBuffer(seconds = 3) {
    const ctx = this.ensureContext();
    const length = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Warm pink-ish noise
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.65;
    }
    return buf;
  }

  setAmbientVolume(vol01) {
    this.ambientVolume = Math.max(0, Math.min(1, vol01));
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.ambientVolume, this.ctx.currentTime, 0.05);
    }
  }

  stopAmbient() {
    if (this._crackleTimer) {
      clearInterval(this._crackleTimer);
      this._crackleTimer = null;
    }
    this._ambientNodes.forEach((n) => {
      try {
        if (typeof n.stop === "function") n.stop();
        n.disconnect();
      } catch (_) {}
    });
    this._ambientNodes = [];
  }

  setAmbientMode(mode) {
    this.ambientMode = mode;
    this.stopAmbient();
    if (mode === "off") return;

    const ctx = this.ensureContext();
    const noiseBuf = this._createNoiseBuffer(3);

    if (mode === "super8") {
      // 18fps Super 8 projector mechanical shutter flutter + warm film hiss
      const hiss = ctx.createBufferSource();
      hiss.buffer = noiseBuf;
      hiss.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1150;
      bp.Q.value = 0.9;

      const hissGain = ctx.createGain();
      hissGain.gain.value = 0.22;

      // 18 Hz rhythmic projector shutter modulation
      const lfo = ctx.createOscillator();
      lfo.type = "triangle";
      lfo.frequency.value = 18;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.14;

      // Soft mechanical motor hum (108 Hz)
      const motor = ctx.createOscillator();
      motor.type = "sawtooth";
      motor.frequency.value = 108;
      const motorFilter = ctx.createBiquadFilter();
      motorFilter.type = "lowpass";
      motorFilter.frequency.value = 260;
      const motorGain = ctx.createGain();
      motorGain.gain.value = 0.055;

      lfo.connect(lfoGain);
      lfoGain.connect(hissGain.gain);

      hiss.connect(bp);
      bp.connect(hissGain);
      hissGain.connect(this.ambientGain);

      motor.connect(motorFilter);
      motorFilter.connect(motorGain);
      motorGain.connect(this.ambientGain);

      hiss.start();
      lfo.start();
      motor.start();
      this._ambientNodes.push(hiss, bp, hissGain, lfo, lfoGain, motor, motorFilter, motorGain);

      // Occasional organic film dust crackles
      this._crackleTimer = setInterval(() => {
        if (Math.random() < 0.55) this._triggerDustPop(0.16 + Math.random() * 0.22);
      }, 170);
    } else if (mode === "vinyl") {
      // Warm vinyl surface noise + frequent organic needle crackle & pops
      const hiss = ctx.createBufferSource();
      hiss.buffer = noiseBuf;
      hiss.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 700;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 4200;

      const gain = ctx.createGain();
      gain.gain.value = 0.16;

      hiss.connect(hp);
      hp.connect(lp);
      lp.connect(gain);
      gain.connect(this.ambientGain);
      hiss.start();
      this._ambientNodes.push(hiss, hp, lp, gain);

      this._crackleTimer = setInterval(() => {
        if (Math.random() < 0.72) this._triggerDustPop(0.18 + Math.random() * 0.35);
      }, 115);
    } else if (mode === "vhs") {
      // Magnetic VHS tape hiss + 60Hz CRT/VCR hum + subtle flutter
      const hiss = ctx.createBufferSource();
      hiss.buffer = noiseBuf;
      hiss.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 2600;
      bp.Q.value = 0.65;

      const hissGain = ctx.createGain();
      hissGain.gain.value = 0.24;

      const hum = ctx.createOscillator();
      hum.type = "sine";
      hum.frequency.value = 60;
      const humGain = ctx.createGain();
      humGain.gain.value = 0.045;

      hiss.connect(bp);
      bp.connect(hissGain);
      hissGain.connect(this.ambientGain);
      hum.connect(humGain);
      humGain.connect(this.ambientGain);

      hiss.start();
      hum.start();
      this._ambientNodes.push(hiss, bp, hissGain, hum, humGain);

      this._crackleTimer = setInterval(() => {
        if (Math.random() < 0.28) this._triggerDustPop(0.14);
      }, 240);
    }
  }

  _triggerDustPop(intensity = 0.25) {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1400 + Math.random() * 2400, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.012);

    gain.gain.setValueAtTime(intensity * 0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);

    osc.connect(gain);
    gain.connect(this.ambientGain);
    osc.start(now);
    osc.stop(now + 0.016);
  }

  /**
   * One-shot vintage film splice / tape cut sound effect (also goes into video recording!).
   */
  playFilmSplice() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    // 1. Sharp mechanical splice click + tape tear burst
    const bufLen = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.exp(-i / (ctx.sampleRate * 0.032));
      d[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1900, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.12);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);

    // 2. Low thump (reel tension jump)
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(150, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    thumpGain.gain.setValueAtTime(0.35, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    thump.connect(thumpGain);
    thumpGain.connect(this.masterGain);
    thump.start(now);
    thump.stop(now + 0.11);
  }

  /**
   * Mechanical SLR camera shutter click (UI feedback — plays to speakers only).
   */
  playShutterClick() {
    if (!this.uiSfxEnabled) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    [0, 0.055].forEach((offset, idx) => {
      const len = Math.floor(ctx.sampleRate * 0.035);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.007));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const hp = ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.value = idx === 0 ? 2800 : 1900;

      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.45 : 0.3;

      src.connect(hp);
      hp.connect(g);
      g.connect(ctx.destination);
      src.start(now + offset);
    });
  }

  /**
   * Satisfying cassette button clunk (UI feedback — plays to speakers only).
   */
  playTapeClunk() {
    if (!this.uiSfxEnabled) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.065);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }
}

window.RetroAudioEngine = RetroAudioEngine;
