// Procedural Web Audio API Nature Soundscape & Footsteps Engine
// Works 100% offline with zero external audio dependencies and smooth crossfades.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffers = null;
    this.activeScene = null; // { id, bus, cleanupFns, timers }
    this.currentLandmarkId = null;
    this.volume = 0.68;
    this.muted = false;
    this.initialized = false;
  }

  ensureContext() {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffers = this._createNoiseBuffers();
      this.initialized = true;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  unlock(landmarkId) {
    if (!this.ensureContext()) return;
    if (landmarkId && this.currentLandmarkId !== landmarkId) {
      this.switchLandmark(landmarkId);
    } else if (!this.activeScene && this.currentLandmarkId) {
      this.switchLandmark(this.currentLandmarkId);
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  _createNoiseBuffers() {
    const sr = this.ctx.sampleRate;
    const len = sr * 4;

    // White noise buffer
    const white = this.ctx.createBuffer(2, len, sr);
    // Pink noise buffer (Paul Kellet's approximation)
    const pink = this.ctx.createBuffer(2, len, sr);
    // Brown noise buffer (deep wind & water roar)
    const brown = this.ctx.createBuffer(2, len, sr);

    for (let ch = 0; ch < 2; ch++) {
      const wData = white.getChannelData(ch);
      const pData = pink.getChannelData(ch);
      const bData = brown.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      let lastBrown = 0;

      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        wData[i] = w;

        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.045;
        b6 = w * 0.115926;

        lastBrown = (lastBrown + 0.02 * w) / 1.02;
        bData[i] = lastBrown * 2.8;
      }
    }
    return { white, pink, brown };
  }

  _createLoopSource(type) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffers[type];
    src.loop = true;
    src.start(0, Math.random() * 2.5);
    return src;
  }

  _createLfo(freq, depth, targetParam, baseOffset = null) {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = depth;
    osc.connect(gain);
    gain.connect(targetParam);
    if (baseOffset !== null) {
      targetParam.value = baseOffset;
    }
    osc.start();
    return osc;
  }

  switchLandmark(landmarkId) {
    this.currentLandmarkId = landmarkId;
    if (!this.ctx || !this.masterGain) return;
    if (this.activeScene && this.activeScene.id === landmarkId) return;

    const now = this.ctx.currentTime;
    const fadeDuration = 2.0;

    // Fade out and dispose previous scene smoothly
    if (this.activeScene) {
      const oldScene = this.activeScene;
      oldScene.timers.forEach((t) => clearTimeout(t));
      oldScene.timers.length = 0;
      oldScene.alive = false;

      oldScene.bus.gain.cancelScheduledValues(now);
      oldScene.bus.gain.setValueAtTime(Math.max(0.0001, oldScene.bus.gain.value), now);
      oldScene.bus.gain.linearRampToValueAtTime(0.0001, now + fadeDuration);

      setTimeout(() => {
        oldScene.cleanupFns.forEach((fn) => {
          try {
            fn();
          } catch {
            // ignore already stopped audio nodes
          }
        });
        try {
          oldScene.bus.disconnect();
        } catch {
          // ignore
        }
      }, (fadeDuration + 0.3) * 1000);
    }

    // Build and fade in new scene
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(1.0, now + fadeDuration);
    bus.connect(this.masterGain);

    const scene = {
      id: landmarkId,
      bus,
      cleanupFns: [],
      timers: [],
      alive: true,
    };

    switch (landmarkId) {
      case 'charyn':
        this._buildCharynSoundscape(scene);
        break;
      case 'kaindy':
        this._buildKaindySoundscape(scene);
        break;
      case 'burabay':
        this._buildBurabaySoundscape(scene);
        break;
      case 'bal':
        this._buildBalSoundscape(scene);
        break;
      case 'bozzhyra':
        this._buildBozzhyraSoundscape(scene);
        break;
      case 'kolsai':
        this._buildKolsaiSoundscape(scene);
        break;
      default:
        this._buildCharynSoundscape(scene);
        break;
    }

    this.activeScene = scene;
  }

  // 1. Charyn Canyon: Echoing canyon wind, distant turquoise river current, occasional eagle cry
  _buildCharynSoundscape(scene) {
    const ctx = this.ctx;

    // Echoing canyon wind layer
    const windSrc = this._createLoopSource('pink');
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 2.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.24;

    // Canyon slap-back echo
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.38;
    const fb = ctx.createGain();
    fb.gain.value = 0.34;
    delay.connect(fb);
    fb.connect(delay);

    const windLfo = this._createLfo(0.11, 140, windFilter.frequency);
    const windAmpLfo = this._createLfo(0.08, 0.08, windGain.gain);

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(scene.bus);
    windGain.connect(delay);
    delay.connect(scene.bus);

    // Distant river current
    const riverSrc = this._createLoopSource('brown');
    const riverFilter = ctx.createBiquadFilter();
    riverFilter.type = 'bandpass';
    riverFilter.frequency.value = 520;
    riverFilter.Q.value = 0.9;
    const riverGain = ctx.createGain();
    riverGain.gain.value = 0.14;
    const riverLfo = this._createLfo(0.27, 0.035, riverGain.gain);

    riverSrc.connect(riverFilter);
    riverFilter.connect(riverGain);
    riverGain.connect(scene.bus);

    scene.cleanupFns.push(
      () => windSrc.stop(),
      () => riverSrc.stop(),
      () => windLfo.stop(),
      () => windAmpLfo.stop(),
      () => riverLfo.stop()
    );

    // Occasional distant steppe eagle / hawk cry with canyon echo
    const scheduleEagle = () => {
      if (!scene.alive) return;
      const delayMs = 6500 + Math.random() * 9500;
      const timer = setTimeout(() => {
        if (!scene.alive || !this.ctx) return;
        this._triggerEagleCry(scene.bus);
        scheduleEagle();
      }, delayMs);
      scene.timers.push(timer);
    };
    scheduleEagle();
  }

  _triggerEagleCry(dest) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    const baseFreq = 2500 + Math.random() * 450;

    osc.frequency.setValueAtTime(baseFreq * 1.12, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, now + 0.52);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.56, now + 0.95);

    osc2.frequency.setValueAtTime(baseFreq * 2.02, now);
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, now + 0.92);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.value = 4.2;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.018, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);

    // Canyon reverb tail
    const echo = ctx.createDelay(1.0);
    echo.delayTime.value = 0.42;
    const echoGain = ctx.createGain();
    echoGain.gain.value = 0.42;

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);

    if (pan) {
      pan.pan.value = (Math.random() - 0.5) * 1.2;
      gain.connect(pan);
      pan.connect(dest);
      pan.connect(echo);
    } else {
      gain.connect(dest);
      gain.connect(echo);
    }
    echo.connect(echoGain);
    echoGain.connect(dest);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.15);
    osc2.stop(now + 1.15);
  }

  // 2. Kaindy Lake: Water lapping against submerged tree trunks, mountain forest breeze, subtle birdsong
  _buildKaindySoundscape(scene) {
    const ctx = this.ctx;

    // Gentle mountain spruce breeze
    const breezeSrc = this._createLoopSource('pink');
    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'bandpass';
    breezeFilter.frequency.value = 620;
    breezeFilter.Q.value = 1.4;
    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.14;
    const breezeLfo = this._createLfo(0.14, 180, breezeFilter.frequency);

    breezeSrc.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(scene.bus);

    // Calm water bed
    const waterSrc = this._createLoopSource('brown');
    const waterFilter = ctx.createBiquadFilter();
    waterFilter.type = 'lowpass';
    waterFilter.frequency.value = 340;
    const waterGain = ctx.createGain();
    waterGain.gain.value = 0.16;
    const waterLfo = this._createLfo(0.24, 0.06, waterGain.gain);

    waterSrc.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(scene.bus);

    scene.cleanupFns.push(
      () => breezeSrc.stop(),
      () => waterSrc.stop(),
      () => breezeLfo.stop(),
      () => waterLfo.stop()
    );

    // Soft rhythmic water lapping against submerged spruce trunks
    const scheduleLap = () => {
      if (!scene.alive) return;
      const timer = setTimeout(() => {
        if (!scene.alive || !this.ctx) return;
        this._triggerWaterLap(scene.bus, true);
        scheduleLap();
      }, 1500 + Math.random() * 2400);
      scene.timers.push(timer);
    };
    scheduleLap();

    // Subtle mountain birdsong
    const scheduleBird = () => {
      if (!scene.alive) return;
      const timer = setTimeout(() => {
        if (!scene.alive || !this.ctx) return;
        this._triggerBirdChirp(scene.bus, 'mountain');
        scheduleBird();
      }, 2800 + Math.random() * 5200);
      scene.timers.push(timer);
    };
    scheduleBird();
  }

  _triggerWaterLap(dest, woody = false) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffers.pink;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(woody ? 480 : 650, now);
    filter.frequency.exponentialRampToValueAtTime(woody ? 260 : 340, now + 0.55);
    filter.Q.value = 2.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now, Math.random() * 2, 0.7);
  }

  _triggerBirdChirp(dest, style = 'forest') {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = style === 'forest' ? 2 + Math.floor(Math.random() * 3) : 2;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = (Math.random() - 0.5) * 1.4;
      pan.connect(dest);
    }
    const target = pan || dest;

    let t = now;
    const root = style === 'forest' ? 2900 + Math.random() * 1400 : 2400 + Math.random() * 900;
    for (let i = 0; i < notes; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const dur = 0.08 + Math.random() * 0.08;
      const fStart = root * (0.9 + Math.random() * 0.3);
      const fEnd = fStart * (Math.random() > 0.45 ? 1.24 : 0.82);

      osc.frequency.setValueAtTime(fStart, t);
      osc.frequency.exponentialRampToValueAtTime(fEnd, t + dur);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.032, t + dur * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(gain);
      gain.connect(target);
      osc.start(t);
      osc.stop(t + dur + 0.02);

      t += dur + 0.05 + Math.random() * 0.06;
    }
  }

  // 3. Burabay: Rustling pine needles, calm alpine lake waves, gentle forest birds
  _buildBurabaySoundscape(scene) {
    const ctx = this.ctx;

    // Rustling pine needles (gentle high-mid shimmer)
    const pineSrc = this._createLoopSource('white');
    const pineFilter = ctx.createBiquadFilter();
    pineFilter.type = 'bandpass';
    pineFilter.frequency.value = 1850;
    pineFilter.Q.value = 1.1;
    const pineGain = ctx.createGain();
    pineGain.gain.value = 0.032;
    const pineLfo = this._createLfo(0.18, 0.016, pineGain.gain);

    pineSrc.connect(pineFilter);
    pineFilter.connect(pineGain);
    pineGain.connect(scene.bus);

    // Calm lake shore waves
    const waveSrc = this._createLoopSource('brown');
    const waveFilter = ctx.createBiquadFilter();
    waveFilter.type = 'lowpass';
    waveFilter.frequency.value = 420;
    const waveGain = ctx.createGain();
    waveGain.gain.value = 0.22;
    const waveLfo = this._createLfo(0.16, 0.09, waveGain.gain);
    const waveFreqLfo = this._createLfo(0.16, 170, waveFilter.frequency);

    waveSrc.connect(waveFilter);
    waveFilter.connect(waveGain);
    waveGain.connect(scene.bus);

    scene.cleanupFns.push(
      () => pineSrc.stop(),
      () => waveSrc.stop(),
      () => pineLfo.stop(),
      () => waveLfo.stop(),
      () => waveFreqLfo.stop()
    );

    const scheduleBird = () => {
      if (!scene.alive) return;
      const timer = setTimeout(() => {
        if (!scene.alive || !this.ctx) return;
        this._triggerBirdChirp(scene.bus, 'forest');
        scheduleBird();
      }, 2200 + Math.random() * 4400);
      scene.timers.push(timer);
    };
    scheduleBird();
  }

  // 4. Big Almaty Lake: High-altitude alpine wind, crisp mountain air, light water ripples
  _buildBalSoundscape(scene) {
    const ctx = this.ctx;

    // Crisp alpine whistling wind
    const windSrc = this._createLoopSource('pink');
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 780;
    windFilter.Q.value = 4.5;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.16;
    const windLfo = this._createLfo(0.12, 310, windFilter.frequency);
    const windAmpLfo = this._createLfo(0.09, 0.06, windGain.gain);

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(scene.bus);

    // High-altitude airy bed
    const airSrc = this._createLoopSource('brown');
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'highpass';
    airFilter.frequency.value = 120;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.18;

    airSrc.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(scene.bus);

    scene.cleanupFns.push(
      () => windSrc.stop(),
      () => airSrc.stop(),
      () => windLfo.stop(),
      () => windAmpLfo.stop()
    );

    // Light cold shoreline ripples
    const scheduleRipple = () => {
      if (!scene.alive) return;
      const timer = setTimeout(() => {
        if (!scene.alive || !this.ctx) return;
        this._triggerWaterLap(scene.bus, false);
        scheduleRipple();
      }, 1800 + Math.random() * 2800);
      scene.timers.push(timer);
    };
    scheduleRipple();
  }

  // 5. Bozzhyra: Deep atmospheric steppe wind sweeping across chalk cliffs
  _buildBozzhyraSoundscape(scene) {
    const ctx = this.ctx;

    // Deep steppe sub-wind
    const deepSrc = this._createLoopSource('brown');
    const deepFilter = ctx.createBiquadFilter();
    deepFilter.type = 'lowpass';
    deepFilter.frequency.value = 260;
    const deepGain = ctx.createGain();
    deepGain.gain.value = 0.34;
    const deepLfo = this._createLfo(0.07, 0.11, deepGain.gain);

    deepSrc.connect(deepFilter);
    deepFilter.connect(deepGain);
    deepGain.connect(scene.bus);

    // Sweeping chalk-cliff howl
    const sweepSrc = this._createLoopSource('pink');
    const sweepFilter = ctx.createBiquadFilter();
    sweepFilter.type = 'bandpass';
    sweepFilter.frequency.value = 440;
    sweepFilter.Q.value = 3.4;
    const sweepGain = ctx.createGain();
    sweepGain.gain.value = 0.18;
    const sweepLfo = this._createLfo(0.09, 210, sweepFilter.frequency);

    sweepSrc.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(scene.bus);

    // Subtle dry grit air shimmer
    const gritSrc = this._createLoopSource('white');
    const gritFilter = ctx.createBiquadFilter();
    gritFilter.type = 'highpass';
    gritFilter.frequency.value = 3600;
    const gritGain = ctx.createGain();
    gritGain.gain.value = 0.015;
    const gritLfo = this._createLfo(0.15, 0.01, gritGain.gain);

    gritSrc.connect(gritFilter);
    gritFilter.connect(gritGain);
    gritGain.connect(scene.bus);

    scene.cleanupFns.push(
      () => deepSrc.stop(),
      () => sweepSrc.stop(),
      () => gritSrc.stop(),
      () => deepLfo.stop(),
      () => sweepLfo.stop(),
      () => gritLfo.stop()
    );
  }

  // 6. Kolsai Lakes: Gentle mountain stream inflow, calm pier water lap, Tian Shan spruce breeze, alpine birdsong
  _buildKolsaiSoundscape(scene) {
    const ctx = this.ctx;

    // Cascading distant alpine stream feeding Kolsai Lake
    const streamSrc = this._createLoopSource('pink');
    const streamFilter = ctx.createBiquadFilter();
    streamFilter.type = 'bandpass';
    streamFilter.frequency.value = 920;
    streamFilter.Q.value = 1.2;
    const streamGain = ctx.createGain();
    streamGain.gain.value = 0.13;
    const streamLfo = this._createLfo(0.32, 0.04, streamGain.gain);

    streamSrc.connect(streamFilter);
    streamFilter.connect(streamGain);
    streamGain.connect(scene.bus);

    // Soft emerald canyon breeze through Tian Shan spruces
    const breezeSrc = this._createLoopSource('brown');
    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'lowpass';
    breezeFilter.frequency.value = 390;
    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.19;
    const breezeLfo = this._createLfo(0.13, 0.06, breezeGain.gain);

    breezeSrc.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(scene.bus);

    scene.cleanupFns.push(
      () => streamSrc.stop(),
      () => breezeSrc.stop(),
      () => streamLfo.stop(),
      () => breezeLfo.stop()
    );

    const scheduleLap = () => {
      if (!scene.alive) return;
      const timer = setTimeout(() => {
        if (!scene.alive || !this.ctx) return;
        this._triggerWaterLap(scene.bus, true);
        scheduleLap();
      }, 1700 + Math.random() * 2300);
      scene.timers.push(timer);
    };
    scheduleLap();

    const scheduleBird = () => {
      if (!scene.alive) return;
      const timer = setTimeout(() => {
        if (!scene.alive || !this.ctx) return;
        this._triggerBirdChirp(scene.bus, 'forest');
        scheduleBird();
      }, 2500 + Math.random() * 4600);
      scene.timers.push(timer);
    };
    scheduleBird();
  }

  // Subtle footsteps sound synced with tourist stride (gravel | grass | rock)
  playFootstep(terrainType = 'gravel', isLeft = true) {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pitchVar = 0.92 + Math.random() * 0.18;

    if (terrainType === 'gravel') {
      // Crisp crunch + tiny pebble scatter
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffers.white;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1650 * pitchVar, now);
      bp.Q.value = 1.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.028, now + 0.065);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, Math.random() * 2, 0.15);

      // Soft sole thud
      this._footThud(110 * pitchVar, 0.055, 0.06);
    } else if (terrainType === 'grass') {
      // Soft brush swish + muted earth step
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffers.pink;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(980 * pitchVar, now);
      bp.Q.value = 0.85;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, Math.random() * 2, 0.18);

      this._footThud(88 * pitchVar, 0.05, 0.07);
    } else {
      // Rock: sharp boot sole click + alpine grit
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffers.white;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(2400 * pitchVar, now);
      hp.Q.value = 2.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

      src.connect(hp);
      hp.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, Math.random() * 2, 0.09);

      this._footThud((isLeft ? 155 : 142) * pitchVar, 0.075, 0.048);
    }
  }

  _footThud(freq, volume, duration) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }
}

export const soundEngine = new SoundEngine();
