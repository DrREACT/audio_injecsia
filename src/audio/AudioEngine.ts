import type { AudioAnalysisFrame, AudioSourceKind } from '../types/visualizer';

export const EQ_FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

export const EQ_PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Bass Boost': [6, 5, 4, 2, 0, 0, 0, 1, 2, 2],
  Electronic: [4.5, 3.5, 1.5, 0, -1.5, 1, 2, 3.5, 4.5, 4],
  Rock: [4, 3, 1.5, -1, -1.5, 0.5, 2.5, 3.5, 4, 3.5],
  Vocal: [-2, -1.5, -0.5, 1, 3.5, 4, 3, 1.5, 0.5, 0],
  Club: [5, 4, 2.5, 1, 0, 1, 2.5, 3, 3.5, 2],
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private eqInput: GainNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private analysisBus: GainNode | null = null;
  private speakerGain: GainNode | null = null;
  private recordingDest: MediaStreamAudioDestinationNode | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private mediaElSource: MediaElementAudioSourceNode | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;

  // Built-in musical groove synthesizer state
  private synthGain: GainNode | null = null;
  private synthTimer: number | null = null;
  private synthStep = 0;
  private synthBpm = 124;
  private noiseBuffer: AudioBuffer | null = null;

  private activeSource: AudioSourceKind = 'file';
  private volume = 0.85;
  private muted = false;
  private eqGains: number[] = [...EQ_PRESETS.Flat];

  // Analysis buffers
  private freqBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(1024);
  private timeBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(2048);

  // Beat detection state
  private energyHistory: number[] = [];
  private lastBeatTime = 0;
  private beatIntervals: number[] = [];
  private currentBpm = 124;

  // Callbacks when audio routing reconnects (e.g. Butterchurn connectAudio)
  private busListeners = new Set<(node: AudioNode, ctx: AudioContext) => void>();

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.setupGraph(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private setupGraph(ctx: AudioContext): void {
    this.eqInput = ctx.createGain();
    this.eqInput.gain.value = 1;

    this.eqFilters = EQ_FREQUENCIES.map((freq, index) => {
      const filter = ctx.createBiquadFilter();
      if (index === 0) {
        filter.type = 'lowshelf';
      } else if (index === EQ_FREQUENCIES.length - 1) {
        filter.type = 'highshelf';
      } else {
        filter.type = 'peaking';
        filter.Q.value = 1.4;
      }
      filter.frequency.value = freq;
      filter.gain.value = this.eqGains[index] ?? 0;
      return filter;
    });

    this.analysisBus = ctx.createGain();
    this.analysisBus.gain.value = 1;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.78;
    this.freqBuffer = new Uint8Array(this.analyser.frequencyBinCount);
    this.timeBuffer = new Uint8Array(this.analyser.fftSize);

    this.speakerGain = ctx.createGain();
    this.speakerGain.gain.value = this.muted ? 0 : this.volume;

    this.recordingDest = ctx.createMediaStreamDestination();

    // Wire chain: eqInput -> eqFilters[0..9] -> analysisBus
    let prev: AudioNode = this.eqInput;
    for (const filter of this.eqFilters) {
      prev.connect(filter);
      prev = filter;
    }
    prev.connect(this.analysisBus);

    // Split analysisBus -> analyser -> speakerGain -> destination
    // and analysisBus -> recordingDest
    this.analysisBus.connect(this.analyser);
    this.analyser.connect(this.speakerGain);
    this.speakerGain.connect(ctx.destination);
    this.analysisBus.connect(this.recordingDest);

    // Prepare white-noise buffer for synth hi-hat/snare
    const bufferSize = ctx.sampleRate * 0.25;
    this.noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.notifyBusListeners();
  }

  public onBusReady(listener: (node: AudioNode, ctx: AudioContext) => void): () => void {
    this.busListeners.add(listener);
    if (this.analysisBus && this.ctx) {
      listener(this.analysisBus, this.ctx);
    }
    return () => {
      this.busListeners.delete(listener);
    };
  }

  private notifyBusListeners(): void {
    if (!this.analysisBus || !this.ctx) return;
    for (const listener of this.busListeners) {
      listener(this.analysisBus, this.ctx);
    }
  }

  public attachAudioElement(el: HTMLAudioElement): void {
    if (this.audioEl === el && this.mediaElSource) return;
    this.audioEl = el;
    const ctx = this.ensureContext();
    if (!this.mediaElSource && this.eqInput) {
      this.mediaElSource = ctx.createMediaElementSource(el);
      this.mediaElSource.connect(this.eqInput);
    }
  }

  public async resumeContext(): Promise<AudioContextState> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx.state;
  }

  public async suspendContext(): Promise<AudioContextState> {
    if (!this.ctx) return 'suspended';
    if (this.ctx.state === 'running') {
      await this.ctx.suspend();
    }
    return this.ctx.state;
  }

  public getContextState(): AudioContextState | 'uninitialized' {
    return this.ctx ? this.ctx.state : 'uninitialized';
  }

  public setVolume(val: number): void {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.speakerGain && this.ctx) {
      this.speakerGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.speakerGain && this.ctx) {
      this.speakerGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  public setEqBand(index: number, gainDb: number): void {
    const clamped = Math.max(-12, Math.min(12, gainDb));
    this.eqGains[index] = clamped;
    const filter = this.eqFilters[index];
    if (filter && this.ctx) {
      filter.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.02);
    }
  }

  public applyEqPreset(gains: number[]): void {
    gains.forEach((g, idx) => {
      if (idx < EQ_FREQUENCIES.length) {
        this.setEqBand(idx, g);
      }
    });
  }

  public getActiveSource(): AudioSourceKind {
    return this.activeSource;
  }

  public setActiveSourceKind(kind: AudioSourceKind): void {
    this.activeSource = kind;
  }

  public async startMicrophone(): Promise<void> {
    const ctx = this.ensureContext();
    await this.resumeContext();
    this.stopSynth();
    this.stopMicrophone();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Bu brauzerdə mikrofon girişi dəstəklənmir.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    this.micStream = stream;
    this.micSource = ctx.createMediaStreamSource(stream);
    if (this.eqInput) {
      this.micSource.connect(this.eqInput);
    }
    this.activeSource = 'mic';
  }

  public stopMicrophone(): void {
    if (this.micSource) {
      try {
        this.micSource.disconnect();
      } catch {
        // ignore already disconnected
      }
      this.micSource = null;
    }
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) {
        track.stop();
      }
      this.micStream = null;
    }
  }

  public startSynth(bpm = 124): void {
    const ctx = this.ensureContext();
    void this.resumeContext();
    this.stopMicrophone();
    this.stopSynth();

    this.synthBpm = Math.max(70, Math.min(180, bpm));
    this.synthGain = ctx.createGain();
    this.synthGain.gain.value = 0.48;
    if (this.eqInput) {
      this.synthGain.connect(this.eqInput);
    }

    const bassScale = [55.0, 55.0, 65.41, 73.42, 55.0, 82.41, 65.41, 49.0];
    const arpScale = [220, 261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66];

    const stepMs = (60 / this.synthBpm / 4) * 1000;
    this.synthStep = 0;

    const triggerStep = () => {
      if (!this.ctx || !this.synthGain) return;
      const now = this.ctx.currentTime;
      const step = this.synthStep % 16;

      // Four-on-the-floor kick on steps 0, 4, 8, 12
      if (step % 4 === 0) {
        const kickOsc = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        kickOsc.type = 'sine';
        kickOsc.frequency.setValueAtTime(135, now);
        kickOsc.frequency.exponentialRampToValueAtTime(38, now + 0.13);
        kickGain.gain.setValueAtTime(0.95, now);
        kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        kickOsc.connect(kickGain);
        kickGain.connect(this.synthGain);
        kickOsc.start(now);
        kickOsc.stop(now + 0.25);
      }

      // Off-beat acid bassline
      if (step % 2 === 0) {
        const bassOsc = this.ctx.createOscillator();
        const bassFilter = this.ctx.createBiquadFilter();
        const bassGain = this.ctx.createGain();
        bassOsc.type = 'sawtooth';
        const note = bassScale[Math.floor(step / 2) % bassScale.length];
        bassOsc.frequency.setValueAtTime(note, now);
        bassFilter.type = 'lowpass';
        bassFilter.frequency.setValueAtTime(520, now);
        bassFilter.frequency.exponentialRampToValueAtTime(140, now + 0.16);
        bassGain.gain.setValueAtTime(step % 4 === 2 ? 0.42 : 0.24, now);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        bassOsc.connect(bassFilter);
        bassFilter.connect(bassGain);
        bassGain.connect(this.synthGain);
        bassOsc.start(now);
        bassOsc.stop(now + 0.18);
      }

      // Melodic synth arp
      if (step % 2 === 1 || step % 4 === 0) {
        const arpOsc = this.ctx.createOscillator();
        const arpGain = this.ctx.createGain();
        arpOsc.type = 'triangle';
        const freq = arpScale[(step + Math.floor(this.synthStep / 16)) % arpScale.length];
        arpOsc.frequency.setValueAtTime(freq, now);
        arpGain.gain.setValueAtTime(0.14, now);
        arpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        arpOsc.connect(arpGain);
        arpGain.connect(this.synthGain);
        arpOsc.start(now);
        arpOsc.stop(now + 0.2);
      }

      // Crisp hi-hat on off-beats
      if (this.noiseBuffer && (step % 4 === 2 || step % 2 === 1)) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 6500;
        const hatGain = this.ctx.createGain();
        hatGain.gain.setValueAtTime(step % 4 === 2 ? 0.16 : 0.06, now);
        hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        noise.connect(hp);
        hp.connect(hatGain);
        hatGain.connect(this.synthGain);
        noise.start(now);
        noise.stop(now + 0.06);
      }

      this.synthStep += 1;
    };

    triggerStep();
    this.synthTimer = window.setInterval(triggerStep, stepMs);
    this.activeSource = 'synth';
  }

  public stopSynth(): void {
    if (this.synthTimer !== null) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.synthGain) {
      try {
        this.synthGain.disconnect();
      } catch {
        // ignore
      }
      this.synthGain = null;
    }
  }

  public getRecordingAudioStream(): MediaStream | null {
    return this.recordingDest ? this.recordingDest.stream : null;
  }

  public getAnalysisBus(): AudioNode | null {
    return this.analysisBus;
  }

  public sampleFrame(elapsed: number, delta: number): AudioAnalysisFrame {
    if (!this.analyser || !this.ctx) {
      return {
        frequencyData: this.freqBuffer,
        timeDomainData: this.timeBuffer,
        sampleRate: 44100,
        bass: 0,
        mid: 0,
        treble: 0,
        rms: 0,
        peak: 0,
        beat: false,
        bpm: 0,
        elapsed,
        delta,
      };
    }

    this.analyser.getByteFrequencyData(this.freqBuffer);
    this.analyser.getByteTimeDomainData(this.timeBuffer);

    const binCount = this.freqBuffer.length;
    const nyquist = this.ctx.sampleRate / 2;
    const binHz = nyquist / binCount;

    let bassSum = 0;
    let bassCount = 0;
    let midSum = 0;
    let midCount = 0;
    let trebleSum = 0;
    let trebleCount = 0;
    let peak = 0;

    for (let i = 0; i < binCount; i++) {
      const hz = i * binHz;
      const val = this.freqBuffer[i] / 255;
      if (val > peak) peak = val;
      if (hz >= 20 && hz < 250) {
        bassSum += val;
        bassCount++;
      } else if (hz >= 250 && hz < 2500) {
        midSum += val;
        midCount++;
      } else if (hz >= 2500 && hz <= 16000) {
        trebleSum += val;
        trebleCount++;
      }
    }

    const bass = bassCount > 0 ? bassSum / bassCount : 0;
    const mid = midCount > 0 ? midSum / midCount : 0;
    const treble = trebleCount > 0 ? trebleSum / trebleCount : 0;

    let sqSum = 0;
    for (let i = 0; i < this.timeBuffer.length; i++) {
      const normalized = (this.timeBuffer[i] - 128) / 128;
      sqSum += normalized * normalized;
    }
    const rms = Math.sqrt(sqSum / this.timeBuffer.length);

    // Real energy onset beat detector
    const instantEnergy = bass * 0.72 + mid * 0.28;
    const avgEnergy =
      this.energyHistory.length > 0
        ? this.energyHistory.reduce((acc, v) => acc + v, 0) / this.energyHistory.length
        : instantEnergy;

    this.energyHistory.push(instantEnergy);
    if (this.energyHistory.length > 43) {
      this.energyHistory.shift();
    }

    const nowMs = performance.now();
    let beat = false;
    if (
      instantEnergy > 0.14 &&
      instantEnergy > avgEnergy * 1.32 &&
      nowMs - this.lastBeatTime > 240
    ) {
      beat = true;
      const interval = nowMs - this.lastBeatTime;
      if (this.lastBeatTime > 0 && interval > 280 && interval < 1500) {
        this.beatIntervals.push(interval);
        if (this.beatIntervals.length > 8) {
          this.beatIntervals.shift();
        }
        const avgInterval =
          this.beatIntervals.reduce((a, b) => a + b, 0) / this.beatIntervals.length;
        this.currentBpm = Math.round(60000 / avgInterval);
      }
      this.lastBeatTime = nowMs;
    }

    return {
      frequencyData: this.freqBuffer,
      timeDomainData: this.timeBuffer,
      sampleRate: this.ctx.sampleRate,
      bass,
      mid,
      treble,
      rms,
      peak,
      beat,
      bpm: rms > 0.005 ? this.currentBpm : 0,
      elapsed,
      delta,
    };
  }

  public dispose(): void {
    this.stopSynth();
    this.stopMicrophone();
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.ctx = null;
  }
}
