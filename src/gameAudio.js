const clamp = (value, minimum, maximum) =>
  Math.min(maximum, Math.max(minimum, value));

const PIANO_PHRASES = [
  [261.63, 329.63, 392, 466.16, 392, 329.63, 293.66, 349.23, 440, 523.25],
  [220, 277.18, 329.63, 392, 349.23, 293.66, 246.94, 293.66, 369.99, 440],
  [293.66, 349.23, 440, 523.25, 466.16, 392, 329.63, 392, 493.88, 587.33],
];

export class GameAudio {
  constructor() {
    this.context = null;
    this.masterGain = null;
    this.windGain = null;
    this.pianoGain = null;
    this.active = false;
    this.muted = false;
    this.volume = 1;
    this.userActivated = false;
    this.nextPianoTime = 0;
    this.lastHorseNeighTime = -Infinity;
    this.lastTrainWhistleTime = -Infinity;
    this.noiseSeed = 17391;
    this.metrics = {
      available: Boolean(globalThis.AudioContext || globalThis.webkitAudioContext),
      windLevel: 0,
      pianoLevel: 0,
      tavernDistance: null,
      gunshots: 0,
      enemyGunshots: 0,
      playerWeaponShots: {
        revolver: 0,
        rifle: 0,
        shotgun: 0,
      },
      lastWeapon: null,
      horseNeighs: 0,
      trainWhistles: 0,
      pianoPhrases: 0,
      lastEvent: null,
    };
  }

  ensureContext() {
    if (this.context) return true;
    const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContextClass) {
      this.metrics.available = false;
      return false;
    }

    try {
      this.context = new AudioContextClass({ latencyHint: "interactive" });
      const context = this.context;

      this.masterGain = context.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.78 * this.volume;

      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 18;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.24;
      this.masterGain.connect(compressor).connect(context.destination);

      this.windGain = context.createGain();
      this.windGain.gain.value = 0;
      this.windGain.connect(this.masterGain);

      const pianoTone = context.createBiquadFilter();
      pianoTone.type = "lowpass";
      pianoTone.frequency.value = 2150;
      pianoTone.Q.value = 0.55;
      this.pianoGain = context.createGain();
      this.pianoGain.gain.value = 0;
      this.pianoGain.connect(pianoTone).connect(this.masterGain);

      this.createWindLoop();
      this.metrics.available = true;
      return true;
    } catch {
      this.context = null;
      this.metrics.available = false;
      return false;
    }
  }

  unlock() {
    this.userActivated = true;
    if (!this.ensureContext()) return Promise.resolve(false);
    if (this.context.state !== "suspended") return Promise.resolve(true);
    return this.context.resume().then(
      () => true,
      () => false,
    );
  }

  createNoiseBuffer(duration, seedOffset = 0) {
    const sampleCount = Math.max(
      1,
      Math.floor(this.context.sampleRate * duration),
    );
    const buffer = this.context.createBuffer(
      1,
      sampleCount,
      this.context.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    let seed = (this.noiseSeed + seedOffset * 7919) % 2147483647;
    for (let index = 0; index < sampleCount; index += 1) {
      seed = (seed * 16807) % 2147483647;
      samples[index] = (seed / 1073741823.5 - 1) * 0.92;
    }
    this.noiseSeed = seed;
    return buffer;
  }

  createWindLoop() {
    const context = this.context;
    const wind = context.createBufferSource();
    const body = context.createBiquadFilter();
    const hiss = context.createBiquadFilter();
    const gustModulation = context.createGain();
    const gust = context.createOscillator();
    const gustAmount = context.createGain();

    wind.buffer = this.createNoiseBuffer(4.5, 1);
    wind.loop = true;
    body.type = "bandpass";
    body.frequency.value = 520;
    body.Q.value = 0.48;
    hiss.type = "lowpass";
    hiss.frequency.value = 1550;
    hiss.Q.value = 0.35;
    gustModulation.gain.value = 1;
    wind.connect(body).connect(hiss).connect(gustModulation).connect(this.windGain);

    gust.type = "sine";
    gust.frequency.value = 0.085;
    gustAmount.gain.value = 0.2;
    gust.connect(gustAmount).connect(gustModulation.gain);

    wind.start();
    gust.start();
    this.windSource = wind;
    this.windGust = gust;
    this.windGustModulation = gustModulation;
  }

  setActive(active) {
    this.active = active;
    if (!this.context) return;
    const now = this.context.currentTime;
    if (!active) {
      this.windGain.gain.setTargetAtTime(0, now, 0.18);
      this.pianoGain.gain.setTargetAtTime(0, now, 0.16);
      this.metrics.windLevel = 0;
      this.metrics.pianoLevel = 0;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    void this.unlock();
    if (this.context && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : 0.78 * this.volume,
        this.context.currentTime,
        0.025,
      );
    }
    return this.muted;
  }

  setVolume(volume) {
    this.volume = clamp(Number(volume) || 0, 0, 1);
    if (this.context && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : 0.78 * this.volume,
        this.context.currentTime,
        0.025,
      );
    }
    return this.volume;
  }

  toggleMuted() {
    return this.setMuted(!this.muted);
  }

  update({ playing, playerX, playerZ, tavernX, tavernZ, speed, elapsed }) {
    this.active = playing;
    const tavernDistance = Math.hypot(playerX - tavernX, playerZ - tavernZ);
    this.metrics.tavernDistance = Number(tavernDistance.toFixed(2));

    if (!this.context || !this.userActivated) {
      this.metrics.windLevel = 0;
      this.metrics.pianoLevel = 0;
      return;
    }

    const context = this.context;
    const now = context.currentTime;
    const windLevel = playing
      ? clamp(0.62 + Math.abs(speed) * 0.035 + Math.sin(elapsed * 0.47) * 0.08, 0.5, 1)
      : 0;
    const pianoLevel = playing
      ? clamp((34 - tavernDistance) / 30, 0, 1) ** 1.65
      : 0;

    this.metrics.windLevel = Number(windLevel.toFixed(2));
    this.metrics.pianoLevel = Number(pianoLevel.toFixed(2));
    this.windGain.gain.setTargetAtTime(0.043 * windLevel, now, 0.24);
    this.pianoGain.gain.setTargetAtTime(0.115 * pianoLevel, now, 0.18);

    if (
      playing &&
      !this.muted &&
      pianoLevel > 0.04 &&
      now >= this.nextPianoTime
    ) {
      this.schedulePianoPhrase(now + 0.04);
    }
  }

  schedulePianoPhrase(startTime) {
    const context = this.context;
    const phraseIndex = this.metrics.pianoPhrases % PIANO_PHRASES.length;
    const phrase = PIANO_PHRASES[phraseIndex];
    const noteSpacing = 0.43;

    phrase.forEach((frequency, index) => {
      const noteStart = startTime + index * noteSpacing;
      const duration = index % 4 === 3 ? 0.8 : 0.56;
      const noteGain = context.createGain();
      const fundamental = context.createOscillator();
      const hammer = context.createOscillator();
      const velocity = index % 4 === 0 ? 0.3 : 0.22;

      fundamental.type = "triangle";
      fundamental.frequency.setValueAtTime(frequency, noteStart);
      fundamental.detune.setValueAtTime(index % 2 === 0 ? -3 : 3, noteStart);
      hammer.type = "sine";
      hammer.frequency.setValueAtTime(frequency * 2.01, noteStart);

      noteGain.gain.setValueAtTime(0.0001, noteStart);
      noteGain.gain.exponentialRampToValueAtTime(velocity, noteStart + 0.012);
      noteGain.gain.exponentialRampToValueAtTime(0.045, noteStart + 0.16);
      noteGain.gain.exponentialRampToValueAtTime(
        0.0001,
        noteStart + duration,
      );

      fundamental.connect(noteGain);
      hammer.connect(noteGain);
      noteGain.connect(this.pianoGain);
      fundamental.start(noteStart);
      hammer.start(noteStart);
      fundamental.stop(noteStart + duration + 0.03);
      hammer.stop(noteStart + duration + 0.03);
    });

    this.metrics.pianoPhrases += 1;
    this.metrics.lastEvent = "tavern-piano";
    this.nextPianoTime = startTime + phrase.length * noteSpacing + 1.25;
  }

  playGunshot({ enemy = false, distance = 0, weapon = "revolver" } = {}) {
    void this.unlock();
    if (!this.context) return;
    const context = this.context;
    const now = context.currentTime;
    const profiles = {
      revolver: {
        crackFrequency: 1580,
        crackGain: 0.38,
        boomFrequency: 96,
        boomGain: 0.22,
        tailFrequency: 920,
        tailGain: 0.07,
        tailDuration: 0.38,
      },
      rifle: {
        crackFrequency: 2140,
        crackGain: 0.46,
        boomFrequency: 112,
        boomGain: 0.24,
        tailFrequency: 1180,
        tailGain: 0.085,
        tailDuration: 0.46,
      },
      shotgun: {
        crackFrequency: 1160,
        crackGain: 0.56,
        boomFrequency: 68,
        boomGain: 0.34,
        tailFrequency: 720,
        tailGain: 0.12,
        tailDuration: 0.56,
      },
    };
    const profile = profiles[weapon] ?? profiles.revolver;
    const distanceGain = enemy
      ? clamp(1 - distance / 48, 0.12, 0.58)
      : 1;

    const crack = context.createBufferSource();
    const crackFilter = context.createBiquadFilter();
    const crackGain = context.createGain();
    crack.buffer = this.createNoiseBuffer(0.17, this.metrics.gunshots + 3);
    crackFilter.type = "bandpass";
    crackFilter.frequency.setValueAtTime(
      enemy ? 1120 : profile.crackFrequency,
      now,
    );
    crackFilter.Q.setValueAtTime(0.78, now);
    crackGain.gain.setValueAtTime(
      (enemy ? 0.38 : profile.crackGain) * distanceGain,
      now,
    );
    crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
    crack.connect(crackFilter).connect(crackGain).connect(this.masterGain);
    crack.start(now);

    const boom = context.createOscillator();
    const boomGain = context.createGain();
    boom.type = "triangle";
    boom.frequency.setValueAtTime(
      enemy ? 78 : profile.boomFrequency,
      now,
    );
    boom.frequency.exponentialRampToValueAtTime(39, now + 0.22);
    boomGain.gain.setValueAtTime(
      (enemy ? 0.22 : profile.boomGain) * distanceGain,
      now,
    );
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    boom.connect(boomGain).connect(this.masterGain);
    boom.start(now);
    boom.stop(now + 0.25);

    const tail = context.createBufferSource();
    const tailFilter = context.createBiquadFilter();
    const tailGain = context.createGain();
    const tailDuration = enemy ? 0.38 : profile.tailDuration;
    tail.buffer = this.createNoiseBuffer(
      tailDuration,
      this.metrics.gunshots + 19,
    );
    tailFilter.type = "lowpass";
    tailFilter.frequency.value = enemy ? 680 : profile.tailFrequency;
    tailGain.gain.setValueAtTime(0.0001, now);
    tailGain.gain.exponentialRampToValueAtTime(
      (enemy ? 0.07 : profile.tailGain) * distanceGain,
      now + 0.055,
    );
    tailGain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + tailDuration,
    );
    tail.connect(tailFilter).connect(tailGain).connect(this.masterGain);
    tail.start(now);

    this.metrics.gunshots += 1;
    if (enemy) {
      this.metrics.enemyGunshots += 1;
      this.metrics.lastEvent = "enemy-gunshot";
    } else {
      this.metrics.playerWeaponShots[weapon] =
        (this.metrics.playerWeaponShots[weapon] ?? 0) + 1;
      this.metrics.lastWeapon = weapon;
      this.metrics.lastEvent = `player-${weapon}-gunshot`;
    }
  }

  playHorseNeigh() {
    void this.unlock();
    if (!this.context) return false;
    const context = this.context;
    const now = context.currentTime;
    if (now - this.lastHorseNeighTime < 2.8) return false;
    this.lastHorseNeighTime = now;

    const voiceGain = context.createGain();
    const formant = context.createBiquadFilter();
    const voice = context.createOscillator();
    const harmonic = context.createOscillator();
    const vibrato = context.createOscillator();
    const vibratoAmount = context.createGain();

    formant.type = "bandpass";
    formant.frequency.value = 760;
    formant.Q.value = 0.9;
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.exponentialRampToValueAtTime(0.2, now + 0.08);
    voiceGain.gain.exponentialRampToValueAtTime(0.12, now + 0.42);
    voiceGain.gain.exponentialRampToValueAtTime(0.18, now + 0.68);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.38);

    voice.type = "sawtooth";
    voice.frequency.setValueAtTime(350, now);
    voice.frequency.exponentialRampToValueAtTime(610, now + 0.24);
    voice.frequency.exponentialRampToValueAtTime(430, now + 0.58);
    voice.frequency.exponentialRampToValueAtTime(690, now + 0.78);
    voice.frequency.exponentialRampToValueAtTime(280, now + 1.36);
    harmonic.type = "triangle";
    harmonic.frequency.setValueAtTime(720, now);
    harmonic.frequency.exponentialRampToValueAtTime(510, now + 1.35);

    vibrato.type = "sine";
    vibrato.frequency.value = 15;
    vibratoAmount.gain.value = 24;
    vibrato.connect(vibratoAmount).connect(voice.frequency);
    voice.connect(formant);
    harmonic.connect(formant);
    formant.connect(voiceGain).connect(this.masterGain);

    const breath = context.createBufferSource();
    const breathFilter = context.createBiquadFilter();
    const breathGain = context.createGain();
    breath.buffer = this.createNoiseBuffer(0.9, this.metrics.horseNeighs + 41);
    breathFilter.type = "bandpass";
    breathFilter.frequency.value = 1350;
    breathFilter.Q.value = 1.2;
    breathGain.gain.setValueAtTime(0.0001, now);
    breathGain.gain.exponentialRampToValueAtTime(0.045, now + 0.16);
    breathGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
    breath.connect(breathFilter).connect(breathGain).connect(this.masterGain);

    voice.start(now);
    harmonic.start(now);
    vibrato.start(now);
    breath.start(now + 0.08);
    voice.stop(now + 1.42);
    harmonic.stop(now + 1.42);
    vibrato.stop(now + 1.42);

    this.metrics.horseNeighs += 1;
    this.metrics.lastEvent = "horse-neigh";
    return true;
  }

  playTrainWhistle() {
    void this.unlock();
    if (!this.context) return false;
    const context = this.context;
    const now = context.currentTime;
    if (now - this.lastTrainWhistleTime < 3.5) return false;
    this.lastTrainWhistleTime = now;

    const whistleGain = context.createGain();
    const body = context.createBiquadFilter();
    body.type = "bandpass";
    body.frequency.value = 720;
    body.Q.value = 0.62;
    whistleGain.gain.setValueAtTime(0.0001, now);
    whistleGain.gain.exponentialRampToValueAtTime(0.13, now + 0.18);
    whistleGain.gain.setValueAtTime(0.13, now + 0.72);
    whistleGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    whistleGain.connect(body).connect(this.masterGain);

    for (const [frequency, detune] of [
      [311, -5],
      [370, 6],
    ]) {
      const voice = context.createOscillator();
      voice.type = "sawtooth";
      voice.frequency.setValueAtTime(frequency, now);
      voice.frequency.exponentialRampToValueAtTime(
        frequency * 0.92,
        now + 1.78,
      );
      voice.detune.value = detune;
      voice.connect(whistleGain);
      voice.start(now);
      voice.stop(now + 1.82);
    }

    this.metrics.trainWhistles += 1;
    this.metrics.lastEvent = "train-whistle";
    return true;
  }

  getState() {
    return {
      ...this.metrics,
      contextState: this.context?.state ?? "not-created",
      unlocked: this.userActivated && this.context?.state === "running",
      muted: this.muted,
      volume: this.volume,
      active: this.active,
    };
  }
}

export const gameAudio = new GameAudio();
