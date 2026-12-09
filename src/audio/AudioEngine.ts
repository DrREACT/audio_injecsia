import { BUILTIN_EQ_PRESETS, generateEqFrequencies } from './eqPresets';
import type {
  AudioAnalysisFrame,
  AudioSourceKind,
  EqBandCount,
  MicSettings,
  MixerState,
  SynthScale,
  SynthSettings,
} from '../types/visualizer';

export const DEFAULT_MIXER_STATE: MixerState = {
  masterVolume: 0.85,
  muted: false,
  inputTrim: 1.0,
  fileLevel: 1.0,
  synthLevel: 0.72,
  micLevel: 0.9,
  pan: 0,
  stereoWidth: 1.0,
  swapLR: false,
  mono: false,
  isolatorLow: 0,
  isolatorMid: 0,
  isolatorHigh: 0,
  reverbMix: 0,
  reverbDecay: 1.6,
  delayMix: 0,
  delayTimeMs: 280,
  delayFeedback: 0.35,
  compThreshold: -18,
  compRatio: 3,
  limiterEnabled: true,
  playbackRate: 1.0,
  crossfadeSec: 0,
};

export const DEFAULT_SYNTH_SETTINGS: SynthSettings = {
  bpm: 124,
  waveform: 'sawtooth',
  pattern: 'four-on-floor',
  cutoff: 1100,
  resonance: 3.5,
  subLevel: 0.65,
  scale: 'minor',
  swing: 0.08,
};

export const DEFAULT_MIC_SETTINGS: MicSettings = {
  deviceId: 'default',
  gain: 1.0,
  noiseGateDb: -60,
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
  monitorToSpeakers: false,
};

const SCALE_INTERVALS: Record<SynthScale, number[]> = {
  minor: [0, 2, 3, 5, 7, 8, 10, 12],
  dorian: [0, 2, 3, 5, 7, 9, 10, 12],
  pentatonic: [0, 3, 5, 7, 10, 12, 15, 17],
  phrygian: [0, 1, 3, 5, 7, 8, 10, 12],
};

function createImpulseResponse(ctx: AudioContext, decaySec: number): AudioBuffer {
  const length = Math.max(1024, Math.floor(ctx.sampleRate * Math.max(0.2, Math.min(4.5, decaySec))));
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, 2.6);
      data[i] = (Math.random() * 2 - 1) * env;
    }
  }
  return impulse;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;

  // Source sub-mixers
  private fileGain: GainNode | null = null;
  private synthBusGain: GainNode | null = null;
  private micBusGain: GainNode | null = null;
  private micMonitorGate: GainNode | null = null;

  // Pre-EQ trim & EQ chain
  private inputTrimNode: GainNode | null = null;
  private preampNode: GainNode | null = null;
  private lowShelfNode: BiquadFilterNode | null = null;
  private highShelfNode: BiquadFilterNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private eqOutputNode: GainNode | null = null;

  // 3-Band DJ Isolator
  private isoLowFilter: BiquadFilterNode | null = null;
  private isoMidFilter: BiquadFilterNode | null = null;
  private isoHighFilter: BiquadFilterNode | null = null;

  // Compressor / Stereo / FX / Limiter
  private compressorNode: DynamicsCompressorNode | null = null;
  private pannerNode: StereoPannerNode | null = null;
  private widthSplitter: ChannelSplitterNode | null = null;
  private widthMerger: ChannelMergerNode | null = null;
  private midLeftGain: GainNode | null = null;
  private midRightGain: GainNode | null = null;
  private sidePosGain: GainNode | null = null;
  private sideNegGain: GainNode | null = null;
  private stereoOutNode: GainNode | null = null;

  // Dry / Reverb / Delay
  private dryGain: GainNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private reverbWetGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedbackGain: GainNode | null = null;
  private delayWetGain: GainNode | null = null;

  private limiterNode: DynamicsCompressorNode | null = null;
  private analysisBus: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private lrSplitter: ChannelSplitterNode | null = null;
  private analyserL: AnalyserNode | null = null;
  private analyserR: AnalyserNode | null = null;
  private speakerGain: GainNode | null = null;
  private recordingDest: MediaStreamAudioDestinationNode | null = null;

  // Attached hardware / DOM elements
  private audioEl: HTMLAudioElement | null = null;
  private mediaElSource: MediaElementAudioSourceNode | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;

  // Synth timer
  private synthTimer: number | null = null;
  private synthStep = 0;
  private noiseBuffer: AudioBuffer | null = null;
  private synthActive = false;

  // Settings state
  private activeSource: AudioSourceKind = 'file';
  private eqBandCount: EqBandCount = 32;
  private eqGains: number[] = [...BUILTIN_EQ_PRESETS[0].bands32];
  private eqPreamp = 0;
  private eqLowGain = 0;
  private eqHighGain = 0;
  private eqBypass = false;
  private mixer: MixerState = { ...DEFAULT_MIXER_STATE };
  private synthSettings: SynthSettings = { ...DEFAULT_SYNTH_SETTINGS };
  private micSettings: MicSettings = { ...DEFAULT_MIC_SETTINGS };

  // Analysis buffers
  private freqBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(1024);
  private prevFreqSpectrum: Float32Array = new Float32Array(1024);
  private timeBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(2048);
  private timeBufferL: Uint8Array<ArrayBuffer> = new Uint8Array(512);
  private timeBufferR: Uint8Array<ArrayBuffer> = new Uint8Array(512);

  // Spectral-flux BPM tracker
  private fluxHistory: number[] = [];
  private beatTimestamps: number[] = [];
  private lastBeatMs = 0;
  private smoothedBpm = 0;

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
    this.fileGain = ctx.createGain();
    this.fileGain.gain.value = this.mixer.fileLevel;

    this.synthBusGain = ctx.createGain();
    this.synthBusGain.gain.value = this.mixer.synthLevel;

    this.micBusGain = ctx.createGain();
    this.micBusGain.gain.value = this.mixer.micLevel * this.micSettings.gain;

    this.micMonitorGate = ctx.createGain();
    this.micMonitorGate.gain.value = 1;

    this.inputTrimNode = ctx.createGain();
    this.inputTrimNode.gain.value = this.mixer.inputTrim;

    this.fileGain.connect(this.inputTrimNode);
    this.synthBusGain.connect(this.inputTrimNode);
    this.micBusGain.connect(this.micMonitorGate);
    this.micMonitorGate.connect(this.inputTrimNode);

    this.preampNode = ctx.createGain();
    this.lowShelfNode = ctx.createBiquadFilter();
    this.lowShelfNode.type = 'lowshelf';
    this.lowShelfNode.frequency.value = 85;
    this.highShelfNode = ctx.createBiquadFilter();
    this.highShelfNode.type = 'highshelf';
    this.highShelfNode.frequency.value = 10500;
    this.eqOutputNode = ctx.createGain();

    this.inputTrimNode.connect(this.preampNode);
    this.rebuildEqChain(ctx);

    // 3-Band DJ Isolator
    this.isoLowFilter = ctx.createBiquadFilter();
    this.isoLowFilter.type = 'lowshelf';
    this.isoLowFilter.frequency.value = 220;
    this.isoLowFilter.gain.value = this.mixer.isolatorLow;

    this.isoMidFilter = ctx.createBiquadFilter();
    this.isoMidFilter.type = 'peaking';
    this.isoMidFilter.frequency.value = 1000;
    this.isoMidFilter.Q.value = 0.7;
    this.isoMidFilter.gain.value = this.mixer.isolatorMid;

    this.isoHighFilter = ctx.createBiquadFilter();
    this.isoHighFilter.type = 'highshelf';
    this.isoHighFilter.frequency.value = 3500;
    this.isoHighFilter.gain.value = this.mixer.isolatorHigh;

    // Dynamics Compressor
    this.compressorNode = ctx.createDynamicsCompressor();
    this.compressorNode.threshold.value = this.mixer.compThreshold;
    this.compressorNode.ratio.value = this.mixer.compRatio;
    this.compressorNode.attack.value = 0.008;
    this.compressorNode.release.value = 0.18;

    // Pan & Stereo Width Matrix (Mid/Side + Swap L/R)
    this.pannerNode = ctx.createStereoPanner();
    this.pannerNode.pan.value = this.mixer.pan;

    this.widthSplitter = ctx.createChannelSplitter(2);
    this.widthMerger = ctx.createChannelMerger(2);
    this.midLeftGain = ctx.createGain();
    this.midRightGain = ctx.createGain();
    this.sidePosGain = ctx.createGain();
    this.sideNegGain = ctx.createGain();
    this.stereoOutNode = ctx.createGain();

    // Wire EQ -> Isolator -> Comp -> Pan -> WidthMatrix -> stereoOutNode
    this.eqOutputNode.connect(this.isoLowFilter);
    this.isoLowFilter.connect(this.isoMidFilter);
    this.isoMidFilter.connect(this.isoHighFilter);
    this.isoHighFilter.connect(this.compressorNode);
    this.compressorNode.connect(this.pannerNode);
    this.pannerNode.connect(this.widthSplitter);

    // L_in (ch 0) & R_in (ch 1) -> Merger L & R via matrix gains
    this.widthSplitter.connect(this.midLeftGain, 0);
    this.widthSplitter.connect(this.sidePosGain, 1);
    this.widthSplitter.connect(this.midRightGain, 1);
    this.widthSplitter.connect(this.sideNegGain, 0);

    this.midLeftGain.connect(this.widthMerger, 0, 0);
    this.sidePosGain.connect(this.widthMerger, 0, 0);
    this.midRightGain.connect(this.widthMerger, 0, 1);
    this.sideNegGain.connect(this.widthMerger, 0, 1);
    this.widthMerger.connect(this.stereoOutNode);
    this.updateStereoMatrix();

    // FX: Dry + Reverb + Stereo Delay
    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 1;

    this.reverbConvolver = ctx.createConvolver();
    this.reverbConvolver.buffer = createImpulseResponse(ctx, this.mixer.reverbDecay);
    this.reverbWetGain = ctx.createGain();
    this.reverbWetGain.gain.value = this.mixer.reverbMix;

    this.delayNode = ctx.createDelay(1.5);
    this.delayNode.delayTime.value = this.mixer.delayTimeMs / 1000;
    this.delayFeedbackGain = ctx.createGain();
    this.delayFeedbackGain.gain.value = this.mixer.delayFeedback;
    this.delayWetGain = ctx.createGain();
    this.delayWetGain.gain.value = this.mixer.delayMix;

    // Master Limiter
    this.limiterNode = ctx.createDynamicsCompressor();
    this.limiterNode.threshold.value = this.mixer.limiterEnabled ? -1.5 : 0;
    this.limiterNode.knee.value = 0;
    this.limiterNode.ratio.value = this.mixer.limiterEnabled ? 20 : 1;
    this.limiterNode.attack.value = 0.001;
    this.limiterNode.release.value = 0.06;

    this.stereoOutNode.connect(this.dryGain);
    this.dryGain.connect(this.limiterNode);

    this.stereoOutNode.connect(this.reverbConvolver);
    this.reverbConvolver.connect(this.reverbWetGain);
    this.reverbWetGain.connect(this.limiterNode);

    this.stereoOutNode.connect(this.delayNode);
    this.delayNode.connect(this.delayFeedbackGain);
    this.delayFeedbackGain.connect(this.delayNode);
    this.delayNode.connect(this.delayWetGain);
    this.delayWetGain.connect(this.limiterNode);

    // Analysis & Output
    this.analysisBus = ctx.createGain();
    this.analysisBus.gain.value = 1;
    this.limiterNode.connect(this.analysisBus);

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.72;
    this.freqBuffer = new Uint8Array(this.analyser.frequencyBinCount);
    this.prevFreqSpectrum = new Float32Array(this.analyser.frequencyBinCount);
    this.timeBuffer = new Uint8Array(this.analyser.fftSize);

    this.lrSplitter = ctx.createChannelSplitter(2);
    this.analyserL = ctx.createAnalyser();
    this.analyserL.fftSize = 512;
    this.analyserR = ctx.createAnalyser();
    this.analyserR.fftSize = 512;
    this.timeBufferL = new Uint8Array(512);
    this.timeBufferR = new Uint8Array(512);

    this.speakerGain = ctx.createGain();
    this.speakerGain.gain.value = this.mixer.muted ? 0 : this.mixer.masterVolume;

    this.recordingDest = ctx.createMediaStreamDestination();

    this.analysisBus.connect(this.analyser);
    this.analysisBus.connect(this.lrSplitter);
    this.lrSplitter.connect(this.analyserL, 0);
    this.lrSplitter.connect(this.analyserR, 1);

    this.analyser.connect(this.speakerGain);
    this.speakerGain.connect(ctx.destination);
    this.analysisBus.connect(this.recordingDest);

    // White noise buffer for synth percussion
    const bufferSize = ctx.sampleRate * 0.25;
    this.noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.applyEqStateToNodes();
    this.notifyBusListeners();
  }

  private rebuildEqChain(ctx: AudioContext): void {
    if (!this.preampNode || !this.lowShelfNode || !this.highShelfNode || !this.eqOutputNode) return;

    try {
      this.preampNode.disconnect();
      this.lowShelfNode.disconnect();
      this.highShelfNode.disconnect();
      for (const f of this.eqFilters) f.disconnect();
    } catch {
      // ignore disconnect errors
    }

    const nyquistLimit = Math.max(16000, ctx.sampleRate / 2 - 120);
    const freqs = generateEqFrequencies(this.eqBandCount);
    this.eqFilters = freqs.map((freq, idx) => {
      const f = ctx.createBiquadFilter();
      if (idx === 0) {
        f.type = 'lowshelf';
      } else if (idx === freqs.length - 1) {
        f.type = 'highshelf';
      } else {
        f.type = 'peaking';
        // Tighter Q for 64 bands, broader Q for 16 bands
        f.Q.value = this.eqBandCount === 64 ? 4.2 : this.eqBandCount === 32 ? 2.4 : 1.4;
      }
      f.frequency.value = Math.min(nyquistLimit, Math.max(5, freq));
      f.gain.value = this.eqBypass ? 0 : (this.eqGains[idx] ?? 0);
      return f;
    });

    this.preampNode.connect(this.lowShelfNode);
    let prev: AudioNode = this.lowShelfNode;
    for (const filter of this.eqFilters) {
      prev.connect(filter);
      prev = filter;
    }
    prev.connect(this.highShelfNode);
    this.highShelfNode.connect(this.eqOutputNode);
  }

  private applyEqStateToNodes(): void {
    if (!this.ctx || !this.preampNode || !this.lowShelfNode || !this.highShelfNode) return;
    const now = this.ctx.currentTime;
    const preampLinear = this.eqBypass ? 1 : Math.pow(10, this.eqPreamp / 20);
    this.preampNode.gain.setTargetAtTime(preampLinear, now, 0.015);
    this.lowShelfNode.gain.setTargetAtTime(this.eqBypass ? 0 : this.eqLowGain, now, 0.015);
    this.highShelfNode.gain.setTargetAtTime(this.eqBypass ? 0 : this.eqHighGain, now, 0.015);
    this.eqFilters.forEach((f, idx) => {
      f.gain.setTargetAtTime(this.eqBypass ? 0 : (this.eqGains[idx] ?? 0), now, 0.015);
    });
  }

  public setEqConfiguration(
    bandCount: EqBandCount,
    gains: number[],
    preamp: number,
    lowGain: number,
    highGain: number,
    bypass: boolean
  ): void {
    const countChanged = bandCount !== this.eqBandCount;
    this.eqBandCount = bandCount;
    this.eqGains = [...gains];
    this.eqPreamp = preamp;
    this.eqLowGain = lowGain;
    this.eqHighGain = highGain;
    this.eqBypass = bypass;

    if (this.ctx) {
      if (countChanged) {
        this.rebuildEqChain(this.ctx);
      }
      this.applyEqStateToNodes();
    }
  }

  private updateStereoMatrix(): void {
    if (
      !this.ctx ||
      !this.midLeftGain ||
      !this.midRightGain ||
      !this.sidePosGain ||
      !this.sideNegGain
    ) {
      return;
    }
    const now = this.ctx.currentTime;

    if (this.mixer.mono) {
      this.midLeftGain.gain.setTargetAtTime(0.5, now, 0.015);
      this.sidePosGain.gain.setTargetAtTime(0.5, now, 0.015);
      this.midRightGain.gain.setTargetAtTime(0.5, now, 0.015);
      this.sideNegGain.gain.setTargetAtTime(0.5, now, 0.015);
      return;
    }

    // L_out = a * L_in + b * R_in ; R_out = a * R_in + b * L_in
    // width = 1 -> a = 1, b = 0 ; width = 0 -> a = 0.5, b = 0.5 ; width = 2 -> a = 1.5, b = -0.5
    const w = this.mixer.stereoWidth;
    const a = 0.5 + 0.5 * w;
    const b = 0.5 - 0.5 * w;

    if (this.mixer.swapLR) {
      this.midLeftGain.gain.setTargetAtTime(b, now, 0.015);
      this.sidePosGain.gain.setTargetAtTime(a, now, 0.015);
      this.midRightGain.gain.setTargetAtTime(b, now, 0.015);
      this.sideNegGain.gain.setTargetAtTime(a, now, 0.015);
    } else {
      this.midLeftGain.gain.setTargetAtTime(a, now, 0.015);
      this.sidePosGain.gain.setTargetAtTime(b, now, 0.015);
      this.midRightGain.gain.setTargetAtTime(a, now, 0.015);
      this.sideNegGain.gain.setTargetAtTime(b, now, 0.015);
    }
  }

  public updateMixer(partial: Partial<MixerState>): void {
    const prevDecay = this.mixer.reverbDecay;
    this.mixer = { ...this.mixer, ...partial };
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    this.speakerGain?.gain.setTargetAtTime(
      this.mixer.muted ? 0 : this.mixer.masterVolume,
      now,
      0.015
    );
    this.inputTrimNode?.gain.setTargetAtTime(this.mixer.inputTrim, now, 0.015);
    this.fileGain?.gain.setTargetAtTime(this.mixer.fileLevel, now, 0.015);
    this.synthBusGain?.gain.setTargetAtTime(this.mixer.synthLevel, now, 0.015);
    this.micBusGain?.gain.setTargetAtTime(
      this.mixer.micLevel * this.micSettings.gain,
      now,
      0.015
    );
    this.pannerNode?.pan.setTargetAtTime(this.mixer.pan, now, 0.015);
    this.isoLowFilter?.gain.setTargetAtTime(this.mixer.isolatorLow, now, 0.015);
    this.isoMidFilter?.gain.setTargetAtTime(this.mixer.isolatorMid, now, 0.015);
    this.isoHighFilter?.gain.setTargetAtTime(this.mixer.isolatorHigh, now, 0.015);
    this.reverbWetGain?.gain.setTargetAtTime(this.mixer.reverbMix, now, 0.02);
    this.delayNode?.delayTime.setTargetAtTime(this.mixer.delayTimeMs / 1000, now, 0.02);
    this.delayFeedbackGain?.gain.setTargetAtTime(this.mixer.delayFeedback, now, 0.02);
    this.delayWetGain?.gain.setTargetAtTime(this.mixer.delayMix, now, 0.02);
    this.compressorNode?.threshold.setTargetAtTime(this.mixer.compThreshold, now, 0.02);
    this.compressorNode?.ratio.setTargetAtTime(this.mixer.compRatio, now, 0.02);

    if (this.limiterNode) {
      this.limiterNode.threshold.setTargetAtTime(this.mixer.limiterEnabled ? -1.5 : 0, now, 0.015);
      this.limiterNode.ratio.setTargetAtTime(this.mixer.limiterEnabled ? 20 : 1, now, 0.015);
    }

    if (this.reverbConvolver && Math.abs(this.mixer.reverbDecay - prevDecay) > 0.15) {
      this.reverbConvolver.buffer = createImpulseResponse(this.ctx, this.mixer.reverbDecay);
    }

    this.updateStereoMatrix();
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
    if (!this.mediaElSource && this.fileGain) {
      this.mediaElSource = ctx.createMediaElementSource(el);
      this.mediaElSource.connect(this.fileGain);
    }
  }

  public async resumeContext(): Promise<AudioContextState> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx.state;
  }

  public getAnalysisBus(): AudioNode | null {
    return this.analysisBus;
  }

  public getRecordingAudioStream(): MediaStream | null {
    return this.recordingDest ? this.recordingDest.stream : null;
  }

  public getActiveSource(): AudioSourceKind {
    return this.activeSource;
  }

  public setActiveSourceKind(kind: AudioSourceKind): void {
    this.activeSource = kind;
  }

  // ---- Microphone Management ----
  public async startMicrophone(settings: MicSettings): Promise<void> {
    this.micSettings = { ...settings };
    const ctx = this.ensureContext();
    await this.resumeContext();
    this.stopMicrophone();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Bu brauzerdə mikrofon girişi dəstəklənmir.');
    }

    const audioConstraints: MediaTrackConstraints = {
      echoCancellation: settings.echoCancellation,
      noiseSuppression: settings.noiseSuppression,
      autoGainControl: settings.autoGainControl,
    };
    if (settings.deviceId && settings.deviceId !== 'default') {
      audioConstraints.deviceId = { exact: settings.deviceId };
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
    this.micStream = stream;
    this.micSource = ctx.createMediaStreamSource(stream);
    if (this.micBusGain) {
      this.micBusGain.gain.setTargetAtTime(
        this.mixer.micLevel * settings.gain,
        ctx.currentTime,
        0.015
      );
      this.micSource.connect(this.micBusGain);
    }
    this.activeSource = 'mic';
  }

  public updateMicSettings(settings: MicSettings): void {
    this.micSettings = { ...settings };
    if (this.ctx && this.micBusGain) {
      this.micBusGain.gain.setTargetAtTime(
        this.mixer.micLevel * settings.gain,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  public stopMicrophone(): void {
    if (this.micSource) {
      try {
        this.micSource.disconnect();
      } catch {
        // ignore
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

  // ---- Detailed Groove Synthesizer ----
  public startSynth(settings: SynthSettings): void {
    this.synthSettings = { ...settings };
    const ctx = this.ensureContext();
    void this.resumeContext();
    this.stopSynth();

    this.synthActive = true;
    this.synthStep = 0;
    const scaleNotes = SCALE_INTERVALS[settings.scale] || SCALE_INTERVALS.minor;
    const baseMidi = 33; // A1 = 55 Hz
    const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

    const scheduleStep = () => {
      if (!this.ctx || !this.synthBusGain || !this.synthActive) return;
      const now = this.ctx.currentTime;
      const s = this.synthSettings;
      const step = this.synthStep % 16;
      const swingOffset = step % 2 === 1 ? (60 / s.bpm / 4) * s.swing : 0;
      const t = now + swingOffset;

      const kickHit =
        s.pattern === 'four-on-floor' || s.pattern === 'acid-arp'
          ? step % 4 === 0
          : s.pattern === 'breakbeat'
            ? step === 0 || step === 6 || step === 10
            : s.pattern === 'dub-bass'
              ? step === 0 || step === 8
              : step === 0;

      if (kickHit) {
        const kickOsc = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        kickOsc.type = 'sine';
        kickOsc.frequency.setValueAtTime(140, t);
        kickOsc.frequency.exponentialRampToValueAtTime(38, t + 0.14);
        kickGain.gain.setValueAtTime(0.85, t);
        kickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        kickOsc.connect(kickGain);
        kickGain.connect(this.synthBusGain);
        kickOsc.start(t);
        kickOsc.stop(t + 0.25);
      }

      // Snare / Clap
      const snareHit =
        s.pattern === 'breakbeat'
          ? step === 4 || step === 12
          : s.pattern === 'four-on-floor'
            ? step === 4 || step === 12
            : false;

      if (snareHit && this.noiseBuffer) {
        const sn = this.ctx.createBufferSource();
        sn.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1850;
        const snGain = this.ctx.createGain();
        snGain.gain.setValueAtTime(0.32, t);
        snGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        sn.connect(bp);
        bp.connect(snGain);
        snGain.connect(this.synthBusGain);
        sn.start(t);
        sn.stop(t + 0.13);
      }

      // Sub / Bassline
      const bassHit =
        s.pattern === 'dub-bass'
          ? step === 0 || step === 3 || step === 8 || step === 11
          : s.pattern === 'ambient-pulse'
            ? step % 8 === 0
            : step % 2 === 0;

      if (bassHit) {
        const bassOsc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const bassGain = this.ctx.createGain();
        bassOsc.type = s.waveform;
        const degree = scaleNotes[(Math.floor(step / 2) + Math.floor(this.synthStep / 16)) % 4];
        bassOsc.frequency.setValueAtTime(midiToFreq(baseMidi + degree), t);
        filter.type = 'lowpass';
        filter.Q.value = s.resonance;
        filter.frequency.setValueAtTime(s.cutoff, t);
        filter.frequency.exponentialRampToValueAtTime(Math.max(90, s.cutoff * 0.25), t + 0.2);

        bassGain.gain.setValueAtTime(0.28 * s.subLevel + 0.1, t);
        bassGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        bassOsc.connect(filter);
        filter.connect(bassGain);
        bassGain.connect(this.synthBusGain);
        bassOsc.start(t);
        bassOsc.stop(t + 0.24);
      }

      // Melodic arp
      if (s.pattern !== 'dub-bass' && (step % 2 === 1 || s.pattern === 'acid-arp')) {
        const arpOsc = this.ctx.createOscillator();
        const arpFilter = this.ctx.createBiquadFilter();
        const arpGain = this.ctx.createGain();
        arpOsc.type = s.waveform === 'sine' ? 'triangle' : s.waveform;
        const noteIdx = (step + Math.floor(this.synthStep / 16) * 2) % scaleNotes.length;
        arpOsc.frequency.setValueAtTime(midiToFreq(baseMidi + 24 + scaleNotes[noteIdx]), t);
        arpFilter.type = 'lowpass';
        arpFilter.frequency.value = Math.min(8000, s.cutoff * 1.6);
        arpFilter.Q.value = Math.min(12, s.resonance * 0.8);
        arpGain.gain.setValueAtTime(0.14, t);
        arpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        arpOsc.connect(arpFilter);
        arpFilter.connect(arpGain);
        arpGain.connect(this.synthBusGain);
        arpOsc.start(t);
        arpOsc.stop(t + 0.19);
      }

      // Hi-hat
      if (this.noiseBuffer && s.pattern !== 'ambient-pulse' && step % 2 === 1) {
        const hat = this.ctx.createBufferSource();
        hat.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 6800;
        const hg = this.ctx.createGain();
        hg.gain.setValueAtTime(step % 4 === 2 ? 0.14 : 0.07, t);
        hg.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
        hat.connect(hp);
        hp.connect(hg);
        hg.connect(this.synthBusGain);
        hat.start(t);
        hat.stop(t + 0.06);
      }

      this.synthStep += 1;
    };

    const stepMs = (60 / Math.max(60, Math.min(190, settings.bpm)) / 4) * 1000;
    scheduleStep();
    this.synthTimer = window.setInterval(scheduleStep, stepMs);
    this.activeSource = 'synth';
  }

  public updateSynthSettings(settings: SynthSettings): void {
    const bpmChanged = settings.bpm !== this.synthSettings.bpm;
    this.synthSettings = { ...settings };
    if (this.synthActive && bpmChanged) {
      this.startSynth(settings);
    }
  }

  public stopSynth(): void {
    this.synthActive = false;
    if (this.synthTimer !== null) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  }

  public isSynthRunning(): boolean {
    return this.synthActive;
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
        vuLeft: 0,
        vuRight: 0,
        beat: false,
        bpm: 0,
        elapsed,
        delta,
      };
    }

    this.analyser.getByteFrequencyData(this.freqBuffer);
    this.analyser.getByteTimeDomainData(this.timeBuffer);

    let vuLeft = 0;
    let vuRight = 0;
    if (this.analyserL && this.analyserR) {
      this.analyserL.getByteTimeDomainData(this.timeBufferL);
      this.analyserR.getByteTimeDomainData(this.timeBufferR);
      let sL = 0;
      let sR = 0;
      for (let i = 0; i < this.timeBufferL.length; i++) {
        const vL = (this.timeBufferL[i] - 128) / 128;
        const vR = (this.timeBufferR[i] - 128) / 128;
        sL += vL * vL;
        sR += vR * vR;
      }
      vuLeft = Math.min(1, Math.sqrt(sL / this.timeBufferL.length) * 2.4);
      vuRight = Math.min(1, Math.sqrt(sR / this.timeBufferR.length) * 2.4);
    }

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
    let spectralFlux = 0;

    for (let i = 0; i < binCount; i++) {
      const hz = i * binHz;
      const val = this.freqBuffer[i] / 255;
      if (val > peak) peak = val;

      // Positive spectral flux in low/mid band (20Hz..300Hz) for accurate beat onset detection
      if (hz >= 20 && hz <= 320) {
        const diff = val - this.prevFreqSpectrum[i];
        if (diff > 0) spectralFlux += diff;
      }
      this.prevFreqSpectrum[i] = val;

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
      const n = (this.timeBuffer[i] - 128) / 128;
      sqSum += n * n;
    }
    const rms = Math.sqrt(sqSum / this.timeBuffer.length);

    // Real adaptive spectral-flux BPM estimator
    const nowMs = performance.now();
    let beat = false;

    if (rms < 0.003 && bass < 0.015) {
      this.fluxHistory = [];
      this.beatTimestamps = [];
      this.smoothedBpm = 0;
    } else {
      this.fluxHistory.push(spectralFlux);
      if (this.fluxHistory.length > 48) this.fluxHistory.shift();

      const mean =
        this.fluxHistory.reduce((a, b) => a + b, 0) / Math.max(1, this.fluxHistory.length);
      let variance = 0;
      for (const f of this.fluxHistory) variance += (f - mean) * (f - mean);
      const stdDev = Math.sqrt(variance / Math.max(1, this.fluxHistory.length));
      const threshold = Math.max(0.18, mean + stdDev * 1.15);

      if (spectralFlux > threshold && nowMs - this.lastBeatMs > 260) {
        beat = true;
        this.lastBeatMs = nowMs;
        this.beatTimestamps.push(nowMs);
        if (this.beatTimestamps.length > 16) this.beatTimestamps.shift();

        if (this.beatTimestamps.length >= 2) {
          const intervals: number[] = [];
          for (let i = 1; i < this.beatTimestamps.length; i++) {
            let iv = this.beatTimestamps[i] - this.beatTimestamps[i - 1];
            // Fold half/double-time beats into natural 65..175 BPM window
            while (iv > 0 && 60000 / iv < 65) iv /= 2;
            while (iv > 0 && 60000 / iv > 175) iv *= 2;
            if (iv >= 340 && iv <= 925) intervals.push(iv);
          }
          if (intervals.length > 0) {
            intervals.sort((a, b) => a - b);
            const medianIv = intervals[Math.floor(intervals.length / 2)];
            const instantBpm = 60000 / medianIv;
            this.smoothedBpm =
              this.smoothedBpm === 0
                ? Math.round(instantBpm)
                : Math.round(this.smoothedBpm * 0.72 + instantBpm * 0.28);
          }
        }
      }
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
      vuLeft,
      vuRight,
      beat,
      bpm: this.smoothedBpm,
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
