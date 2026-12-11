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
  masterVolume: 1.0,
  muted: false,
  inputTrim: 1.0,
  fileLevel: 1.0,
  synthLevel: 0.72,
  micLevel: 0.9,
  pan: 0,
  stereoWidth: 1.0,
  channelMode: 'stereo',
  invertPhaseL: false,
  invertPhaseR: false,
  playbackRate: 1.0,
  preservesPitch: true,
  pitchSemitones: 0,
  pitchFineCents: 0,
  crossfadeSec: 0,
  djFilter: 0,
  djFilterQ: 1.8,
  subBassEnhance: 0,
  clarityExciter: 0,
  isolatorLow: 0,
  isolatorMid: 0,
  isolatorHigh: 0,
  compEnabled: false,
  compThreshold: -16,
  compRatio: 3,
  compAttackMs: 12,
  compReleaseMs: 220,
  compMakeupDb: 0,
  limiterEnabled: false,
  reverbMix: 0,
  reverbDecay: 1.6,
  delayMix: 0,
  delayTimeMs: 280,
  delayFeedback: 0.35,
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
  const length = Math.max(1024, Math.floor(ctx.sampleRate * Math.max(0.2, Math.min(4.0, decaySec))));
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

  // Pre-EQ trim & EQ stage (with true bypass when flat/bypassed)
  private inputTrimNode: GainNode | null = null;
  private eqBypassActive = true;
  private preampNode: GainNode | null = null;
  private lowShelfNode: BiquadFilterNode | null = null;
  private highShelfNode: BiquadFilterNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private eqOutputNode: GainNode | null = null;

  // Tone enhancers & DJ Filter & 3-Band Isolator
  private subEnhanceNode: BiquadFilterNode | null = null;
  private clarityNode: BiquadFilterNode | null = null;
  private djFilterNode: BiquadFilterNode | null = null;
  private isoLowFilter: BiquadFilterNode | null = null;
  private isoMidFilter: BiquadFilterNode | null = null;
  private isoHighFilter: BiquadFilterNode | null = null;

  // Dual-Delay Real-Time Pitch Shifter (true bypassed when 0 semitones)
  private pitchInputNode: GainNode | null = null;
  private pitchOutputNode: GainNode | null = null;
  private pitchDelayA: DelayNode | null = null;
  private pitchDelayB: DelayNode | null = null;
  private pitchGainA: GainNode | null = null;
  private pitchGainB: GainNode | null = null;
  private pitchModSource: AudioBufferSourceNode | null = null;
  private pitchModSplitter: ChannelSplitterNode | null = null;
  private pitchModScaleA: GainNode | null = null;
  private pitchModScaleB: GainNode | null = null;
  private pitchActive = false;

  // Optional Compressor & Limiter (true bypassed when disabled!)
  private compOutNode: GainNode | null = null;
  private compressorNode: DynamicsCompressorNode | null = null;
  private compMakeupNode: GainNode | null = null;
  private limiterNode: DynamicsCompressorNode | null = null;

  // Pan & Stereo / Channel Matrix
  private pannerNode: StereoPannerNode | null = null;
  private widthSplitter: ChannelSplitterNode | null = null;
  private widthMerger: ChannelMergerNode | null = null;
  private matrixLL: GainNode | null = null;
  private matrixRL: GainNode | null = null;
  private matrixLR: GainNode | null = null;
  private matrixRR: GainNode | null = null;
  private stereoOutNode: GainNode | null = null;
  private stereoBypassConnected = true;

  // Dry / Reverb / Delay (FX disconnected when mix === 0 to save audio-thread CPU)
  private dryGain: GainNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private reverbWetGain: GainNode | null = null;
  private reverbConnected = false;

  private delayNode: DelayNode | null = null;
  private delayFeedbackGain: GainNode | null = null;
  private delayWetGain: GainNode | null = null;
  private delayConnected = false;

  private postFxBus: GainNode | null = null;
  private analysisBus: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private lrSplitter: ChannelSplitterNode | null = null;
  private analyserL: AnalyserNode | null = null;
  private analyserR: AnalyserNode | null = null;
  private speakerGain: GainNode | null = null;
  private recordingDest: MediaStreamAudioDestinationNode | null = null;

  // Attached DOM / Media elements
  private audioEl: HTMLAudioElement | null = null;
  private mediaElSource: MediaElementAudioSourceNode | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micAnalyser: AnalyserNode | null = null;
  private micGateGain: GainNode | null = null;
  private micGateTimer: number | null = null;
  private micGateTimeBuf: Uint8Array<ArrayBuffer> = new Uint8Array(256);
  private micGateOpen = true;

  // Web Audio decodeAudioData fallback buffer playback
  private decodedBuffer: AudioBuffer | null = null;
  private bufferSource: AudioBufferSourceNode | null = null;
  private bufferStartCtxTime = 0;
  private bufferOffsetSec = 0;
  private bufferPlaybackRate = 1.0;
  private bufferPlaying = false;
  private bufferOnEnded: (() => void) | null = null;

  // Synth scheduler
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
  private pcmFloatBuffer: Float32Array<ArrayBuffer> = new Float32Array(576);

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
      // 'playback' latencyHint uses larger buffers -> eliminates crackling/dropouts on background/screen lock
      this.ctx = new AudioCtx({ latencyHint: 'playback' });
      this.setupGraph(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private isEqFlatOrBypassed(): boolean {
    if (this.eqBypass) return true;
    if (Math.abs(this.eqPreamp) > 0.05) return false;
    if (Math.abs(this.eqLowGain) > 0.05) return false;
    if (Math.abs(this.eqHighGain) > 0.05) return false;
    return this.eqGains.every((g) => Math.abs(g) < 0.05);
  }

  private setupGraph(ctx: AudioContext): void {
    this.fileGain = ctx.createGain();
    this.fileGain.gain.value = this.mixer.fileLevel;

    this.synthBusGain = ctx.createGain();
    this.synthBusGain.gain.value = this.mixer.synthLevel;

    this.micBusGain = ctx.createGain();
    this.micBusGain.gain.value = this.mixer.micLevel * this.micSettings.gain;

    this.inputTrimNode = ctx.createGain();
    this.inputTrimNode.gain.value = this.mixer.inputTrim;

    this.fileGain.connect(this.inputTrimNode);
    this.synthBusGain.connect(this.inputTrimNode);
    this.micBusGain.connect(this.inputTrimNode);

    // EQ Nodes
    this.preampNode = ctx.createGain();
    this.lowShelfNode = ctx.createBiquadFilter();
    this.lowShelfNode.type = 'lowshelf';
    this.lowShelfNode.frequency.value = 85;
    this.highShelfNode = ctx.createBiquadFilter();
    this.highShelfNode.type = 'highshelf';
    this.highShelfNode.frequency.value = 10500;
    this.eqOutputNode = ctx.createGain();

    this.rebuildEqChain(ctx);

    // Tone Enhancers + DJ Sweep Filter + 3-Band Isolator
    this.subEnhanceNode = ctx.createBiquadFilter();
    this.subEnhanceNode.type = 'peaking';
    this.subEnhanceNode.frequency.value = 55;
    this.subEnhanceNode.Q.value = 1.1;
    this.subEnhanceNode.gain.value = this.mixer.subBassEnhance;

    this.clarityNode = ctx.createBiquadFilter();
    this.clarityNode.type = 'highshelf';
    this.clarityNode.frequency.value = 11500;
    this.clarityNode.gain.value = this.mixer.clarityExciter;

    this.djFilterNode = ctx.createBiquadFilter();
    this.djFilterNode.type = 'allpass';
    this.djFilterNode.frequency.value = 1000;
    this.djFilterNode.Q.value = this.mixer.djFilterQ;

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

    // Pitch Shifter Bus (bypassed directly when pitch === 0)
    this.pitchInputNode = ctx.createGain();
    this.pitchOutputNode = ctx.createGain();
    this.pitchDelayA = ctx.createDelay(0.2);
    this.pitchDelayB = ctx.createDelay(0.2);
    this.pitchGainA = ctx.createGain();
    this.pitchGainB = ctx.createGain();
    this.pitchModScaleA = ctx.createGain();
    this.pitchModScaleB = ctx.createGain();

    // Pan & Stereo / Channel Matrix
    this.pannerNode = ctx.createStereoPanner();
    this.pannerNode.pan.value = this.mixer.pan;

    this.widthSplitter = ctx.createChannelSplitter(2);
    this.widthMerger = ctx.createChannelMerger(2);
    this.matrixLL = ctx.createGain();
    this.matrixRL = ctx.createGain();
    this.matrixLR = ctx.createGain();
    this.matrixRR = ctx.createGain();
    this.stereoOutNode = ctx.createGain();

    this.widthSplitter.connect(this.matrixLL, 0);
    this.widthSplitter.connect(this.matrixRL, 1);
    this.widthSplitter.connect(this.matrixLR, 0);
    this.widthSplitter.connect(this.matrixRR, 1);

    this.matrixLL.connect(this.widthMerger, 0, 0);
    this.matrixRL.connect(this.widthMerger, 0, 0);
    this.matrixLR.connect(this.widthMerger, 0, 1);
    this.matrixRR.connect(this.widthMerger, 0, 1);

    // FX: Dry + Optional Reverb + Optional Delay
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

    this.postFxBus = ctx.createGain();

    // Optional Compressor + Limiter
    this.compressorNode = ctx.createDynamicsCompressor();
    this.compMakeupNode = ctx.createGain();
    this.compOutNode = ctx.createGain();
    this.limiterNode = ctx.createDynamicsCompressor();
    this.limiterNode.threshold.value = -0.8;
    this.limiterNode.knee.value = 3;
    this.limiterNode.ratio.value = 12;
    this.limiterNode.attack.value = 0.006;
    this.limiterNode.release.value = 0.22;

    this.analysisBus = ctx.createGain();

    // Wire EQ -> Tone Enhancers -> DJ Filter -> Isolator -> Pitch -> Pan -> Stereo -> FX -> Comp/Limiter -> AnalysisBus
    this.eqOutputNode.connect(this.subEnhanceNode);
    this.subEnhanceNode.connect(this.clarityNode);
    this.clarityNode.connect(this.djFilterNode);
    this.djFilterNode.connect(this.isoLowFilter);
    this.isoLowFilter.connect(this.isoMidFilter);
    this.isoMidFilter.connect(this.isoHighFilter);
    this.isoHighFilter.connect(this.pitchInputNode);

    this.pitchInputNode.connect(this.pitchOutputNode); // default bypass
    this.pitchOutputNode.connect(this.pannerNode);

    // Default clean stereo bypass
    this.pannerNode.connect(this.stereoOutNode);
    this.stereoBypassConnected = true;

    this.stereoOutNode.connect(this.dryGain);
    this.dryGain.connect(this.postFxBus);

    // Analysis & Output (Speaker connects DIRECTLY from analysisBus, NOT chained through AnalyserNode!)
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

    this.analysisBus.connect(this.speakerGain);
    this.speakerGain.connect(ctx.destination);
    this.analysisBus.connect(this.recordingDest);

    // Parallel analysis taps (zero effect on audio signal quality)
    this.analysisBus.connect(this.analyser);
    this.analysisBus.connect(this.lrSplitter);
    this.lrSplitter.connect(this.analyserL, 0);
    this.lrSplitter.connect(this.analyserR, 1);

    // White noise buffer for synth percussion
    const bufferSize = ctx.sampleRate * 0.25;
    this.noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.syncEqRouting(ctx);
    this.updateMixer(this.mixer);
    this.notifyBusListeners();
  }

  private syncEqRouting(ctx: AudioContext): void {
    if (!this.inputTrimNode || !this.preampNode || !this.eqOutputNode) return;
    const shouldBypass = this.isEqFlatOrBypassed();
    this.eqBypassActive = shouldBypass;

    try {
      this.inputTrimNode.disconnect();
    } catch {
      // ignore
    }

    if (shouldBypass) {
      // Bit-transparent bypass: zero phase shift & zero filter CPU
      this.inputTrimNode.connect(this.eqOutputNode);
    } else {
      this.inputTrimNode.connect(this.preampNode);
      this.applyEqStateToNodes(ctx);
    }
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

    const nyquistLimit = Math.max(16000, ctx.sampleRate / 2 - 200);
    const freqs = generateEqFrequencies(this.eqBandCount);
    // Calculate exact critical-Q matching octave spacing across 5Hz..20kHz
    // so dense 32/64-band filters never overlap destructively (+24..47dB gain stacking).
    const octStep = Math.log2(20000 / 5) / Math.max(1, freqs.length - 1);
    const idealQ = 1 / (2 * Math.sinh((Math.LN2 / 2) * octStep));
    const matchedQ = idealQ * 1.25;

    this.eqFilters = freqs.map((freq, idx) => {
      const f = ctx.createBiquadFilter();
      // Stagger below 10Hz gently while keeping double-precision WebAudio biquad stability
      const safeFreq = Math.min(nyquistLimit, Math.max(10, freq));
      f.type = 'peaking';
      f.Q.value = matchedQ;
      f.frequency.value = safeFreq;
      f.gain.value = this.eqGains[idx] ?? 0;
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

  private applyEqStateToNodes(ctx: AudioContext): void {
    if (!this.preampNode || !this.lowShelfNode || !this.highShelfNode) return;
    const now = ctx.currentTime;
    // Apply modest dynamic cascade protection when users crank many adjacent bands simultaneously
    let posEnergy = 0;
    for (let i = 0; i < this.eqGains.length; i++) {
      if (this.eqGains[i] > 0) posEnergy += this.eqGains[i];
    }
    const meanPos = this.eqGains.length > 0 ? posEnergy / this.eqGains.length : 0;
    const cascadeTrimDb = meanPos > 2.5 ? -Math.min(4.5, (meanPos - 2.5) * 0.55) : 0;
    const preampLinear = Math.pow(10, (this.eqPreamp + cascadeTrimDb) / 20);

    this.preampNode.gain.setTargetAtTime(preampLinear, now, 0.015);
    this.lowShelfNode.gain.setTargetAtTime(this.eqLowGain, now, 0.015);
    this.highShelfNode.gain.setTargetAtTime(this.eqHighGain, now, 0.015);
    this.eqFilters.forEach((f, idx) => {
      f.gain.setTargetAtTime(this.eqGains[idx] ?? 0, now, 0.015);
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
      this.syncEqRouting(this.ctx);
    }
  }

  private updatePitchShifter(ctx: AudioContext): void {
    if (
      !this.pitchInputNode ||
      !this.pitchOutputNode ||
      !this.pitchDelayA ||
      !this.pitchDelayB ||
      !this.pitchGainA ||
      !this.pitchGainB ||
      !this.pitchModScaleA ||
      !this.pitchModScaleB
    ) {
      return;
    }

    const totalSemitones = this.mixer.pitchSemitones + this.mixer.pitchFineCents / 100;
    const needsPitch = Math.abs(totalSemitones) >= 0.02;

    if (!needsPitch) {
      if (this.pitchActive) {
        try {
          this.pitchModSource?.stop();
          this.pitchModSource?.disconnect();
          this.pitchModSplitter?.disconnect();
        } catch {
          // ignore
        }
        this.pitchModSource = null;
        this.pitchModSplitter = null;
        try {
          this.pitchInputNode.disconnect();
          this.pitchDelayA.disconnect();
          this.pitchDelayB.disconnect();
          this.pitchGainA.disconnect();
          this.pitchGainB.disconnect();
        } catch {
          // ignore
        }
        this.pitchInputNode.connect(this.pitchOutputNode);
        this.pitchActive = false;
      }
      return;
    }

    // Build Dual-Delay Hann-Windowed Pitch Shifter graph
    const windowSec = 0.065;
    const pitchRatio = Math.pow(2, totalSemitones / 12);
    const modFreqHz = Math.abs(1 - pitchRatio) / windowSec;
    const reverseRamp = pitchRatio > 1;

    if (!this.pitchActive) {
      try {
        this.pitchInputNode.disconnect();
      } catch {
        // ignore
      }
      this.pitchInputNode.connect(this.pitchDelayA);
      this.pitchInputNode.connect(this.pitchDelayB);
      this.pitchDelayA.connect(this.pitchGainA);
      this.pitchDelayB.connect(this.pitchGainB);
      this.pitchGainA.connect(this.pitchOutputNode);
      this.pitchGainB.connect(this.pitchOutputNode);
      this.pitchGainA.gain.value = 0;
      this.pitchGainB.gain.value = 0;
      this.pitchActive = true;
    }

    // Recreate clean 4-channel modulation buffer (ch0=delayA, ch1=delayB, ch2=gainA, ch3=gainB)
    try {
      this.pitchModSource?.stop();
      this.pitchModSource?.disconnect();
      this.pitchModSplitter?.disconnect();
      this.pitchModScaleA.disconnect();
      this.pitchModScaleB.disconnect();
    } catch {
      // ignore
    }
    this.pitchModSplitter = null;

    const cycleLen = 2048;
    const modBuf = ctx.createBuffer(4, cycleLen, ctx.sampleRate);
    const chDelayA = modBuf.getChannelData(0);
    const chDelayB = modBuf.getChannelData(1);
    const chGainA = modBuf.getChannelData(2);
    const chGainB = modBuf.getChannelData(3);

    for (let i = 0; i < cycleLen; i++) {
      const pA = i / cycleLen;
      const pB = (pA + 0.5) % 1;
      const dA = (reverseRamp ? 1 - pA : pA) * windowSec;
      const dB = (reverseRamp ? 1 - pB : pB) * windowSec;
      chDelayA[i] = dA;
      chDelayB[i] = dB;
      chGainA[i] = 0.5 * (1 - Math.cos(2 * Math.PI * pA));
      chGainB[i] = 0.5 * (1 - Math.cos(2 * Math.PI * pB));
    }

    const src = ctx.createBufferSource();
    src.buffer = modBuf;
    src.loop = true;
    const naturalHz = ctx.sampleRate / cycleLen;
    src.playbackRate.value = Math.max(0.005, modFreqHz / naturalHz);

    const splitter = ctx.createChannelSplitter(4);
    src.connect(splitter);
    splitter.connect(this.pitchDelayA.delayTime, 0);
    splitter.connect(this.pitchDelayB.delayTime, 1);
    splitter.connect(this.pitchGainA.gain, 2);
    splitter.connect(this.pitchGainB.gain, 3);

    src.start();
    this.pitchModSource = src;
    this.pitchModSplitter = splitter;
  }

  private updateStereoMatrix(): void {
    if (
      !this.ctx ||
      !this.pannerNode ||
      !this.widthSplitter ||
      !this.widthMerger ||
      !this.stereoOutNode ||
      !this.matrixLL ||
      !this.matrixRL ||
      !this.matrixLR ||
      !this.matrixRR
    ) {
      return;
    }

    const isCleanBypass =
      this.mixer.channelMode === 'stereo' &&
      Math.abs(this.mixer.stereoWidth - 1.0) < 0.01 &&
      !this.mixer.invertPhaseL &&
      !this.mixer.invertPhaseR;

    if (isCleanBypass) {
      if (!this.stereoBypassConnected) {
        try {
          this.pannerNode.disconnect();
          this.widthMerger.disconnect();
        } catch {
          // ignore
        }
        this.pannerNode.connect(this.stereoOutNode);
        this.stereoBypassConnected = true;
      }
      return;
    }

    if (this.stereoBypassConnected) {
      try {
        this.pannerNode.disconnect();
      } catch {
        // ignore
      }
      this.pannerNode.connect(this.widthSplitter);
      this.widthMerger.connect(this.stereoOutNode);
      this.stereoBypassConnected = false;
    }

    const now = this.ctx.currentTime;
    const phL = this.mixer.invertPhaseL ? -1 : 1;
    const phR = this.mixer.invertPhaseR ? -1 : 1;

    let ll = 1;
    let rl = 0;
    let lr = 0;
    let rr = 1;

    if (this.mixer.channelMode === 'mono') {
      ll = 0.5;
      rl = 0.5;
      lr = 0.5;
      rr = 0.5;
    } else if (this.mixer.channelMode === 'left-only') {
      ll = 1;
      rl = 0;
      lr = 1;
      rr = 0;
    } else if (this.mixer.channelMode === 'right-only') {
      ll = 0;
      rl = 1;
      lr = 0;
      rr = 1;
    } else {
      const w = this.mixer.stereoWidth;
      const a = 0.5 + 0.5 * w;
      const b = 0.5 - 0.5 * w;
      if (this.mixer.channelMode === 'swap') {
        ll = b;
        rl = a;
        lr = a;
        rr = b;
      } else {
        ll = a;
        rl = b;
        lr = b;
        rr = a;
      }
    }

    this.matrixLL.gain.setTargetAtTime(ll * phL, now, 0.015);
    this.matrixRL.gain.setTargetAtTime(rl * phL, now, 0.015);
    this.matrixLR.gain.setTargetAtTime(lr * phR, now, 0.015);
    this.matrixRR.gain.setTargetAtTime(rr * phR, now, 0.015);
  }

  private syncFxRouting(ctx: AudioContext): void {
    if (
      !this.stereoOutNode ||
      !this.postFxBus ||
      !this.reverbConvolver ||
      !this.reverbWetGain ||
      !this.delayNode ||
      !this.delayFeedbackGain ||
      !this.delayWetGain
    ) {
      return;
    }

    const wantReverb = this.mixer.reverbMix > 0.005;
    if (wantReverb && !this.reverbConnected) {
      this.stereoOutNode.connect(this.reverbConvolver);
      this.reverbConvolver.connect(this.reverbWetGain);
      this.reverbWetGain.connect(this.postFxBus);
      this.reverbConnected = true;
    } else if (!wantReverb && this.reverbConnected) {
      try {
        this.stereoOutNode.disconnect(this.reverbConvolver);
        this.reverbConvolver.disconnect();
        this.reverbWetGain.disconnect();
      } catch {
        // ignore
      }
      this.reverbConnected = false;
    }

    const wantDelay = this.mixer.delayMix > 0.005;
    if (wantDelay && !this.delayConnected) {
      this.stereoOutNode.connect(this.delayNode);
      this.delayNode.connect(this.delayFeedbackGain);
      this.delayFeedbackGain.connect(this.delayNode);
      this.delayNode.connect(this.delayWetGain);
      this.delayWetGain.connect(this.postFxBus);
      this.delayConnected = true;
    } else if (!wantDelay && this.delayConnected) {
      try {
        this.stereoOutNode.disconnect(this.delayNode);
        this.delayNode.disconnect();
        this.delayFeedbackGain.disconnect();
        this.delayWetGain.disconnect();
      } catch {
        // ignore
      }
      this.delayConnected = false;
    }

    const now = ctx.currentTime;
    this.reverbWetGain.gain.setTargetAtTime(this.mixer.reverbMix, now, 0.02);
    this.delayNode.delayTime.setTargetAtTime(this.mixer.delayTimeMs / 1000, now, 0.02);
    this.delayFeedbackGain.gain.setTargetAtTime(this.mixer.delayFeedback, now, 0.02);
    this.delayWetGain.gain.setTargetAtTime(this.mixer.delayMix, now, 0.02);
  }

  private syncDynamicsRouting(ctx: AudioContext): void {
    if (
      !this.postFxBus ||
      !this.compressorNode ||
      !this.compMakeupNode ||
      !this.compOutNode ||
      !this.limiterNode ||
      !this.analysisBus
    ) {
      return;
    }

    try {
      this.postFxBus.disconnect();
      this.compressorNode.disconnect();
      this.compMakeupNode.disconnect();
      this.compOutNode.disconnect();
      this.limiterNode.disconnect();
    } catch {
      // ignore
    }

    const now = ctx.currentTime;
    if (this.mixer.compEnabled) {
      this.compressorNode.threshold.setTargetAtTime(this.mixer.compThreshold, now, 0.015);
      this.compressorNode.ratio.setTargetAtTime(this.mixer.compRatio, now, 0.015);
      this.compressorNode.attack.setTargetAtTime(this.mixer.compAttackMs / 1000, now, 0.015);
      this.compressorNode.release.setTargetAtTime(this.mixer.compReleaseMs / 1000, now, 0.015);
      this.compMakeupNode.gain.setTargetAtTime(
        Math.pow(10, this.mixer.compMakeupDb / 20),
        now,
        0.015
      );
      this.postFxBus.connect(this.compressorNode);
      this.compressorNode.connect(this.compMakeupNode);
      this.compMakeupNode.connect(this.compOutNode);
    } else {
      this.postFxBus.connect(this.compOutNode);
    }

    if (this.mixer.limiterEnabled) {
      this.compOutNode.connect(this.limiterNode);
      this.limiterNode.connect(this.analysisBus);
    } else {
      this.compOutNode.connect(this.analysisBus);
    }
  }

  public updateMixer(partial: Partial<MixerState>): void {
    const prevDecay = this.mixer.reverbDecay;
    const prevPitch = this.mixer.pitchSemitones;
    const prevFine = this.mixer.pitchFineCents;

    this.mixer = { ...this.mixer, ...partial };
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    this.syncSpeakerOutput(this.ctx);
    this.inputTrimNode?.gain.setTargetAtTime(this.mixer.inputTrim, now, 0.015);
    this.fileGain?.gain.setTargetAtTime(this.mixer.fileLevel, now, 0.015);
    this.synthBusGain?.gain.setTargetAtTime(this.mixer.synthLevel, now, 0.015);
    this.micBusGain?.gain.setTargetAtTime(
      this.mixer.micLevel * this.micSettings.gain,
      now,
      0.015
    );
    this.pannerNode?.pan.setTargetAtTime(this.mixer.pan, now, 0.015);

    this.subEnhanceNode?.gain.setTargetAtTime(this.mixer.subBassEnhance, now, 0.015);
    this.clarityNode?.gain.setTargetAtTime(this.mixer.clarityExciter, now, 0.015);

    // DJ Sweep Filter (-1..0..+1)
    if (this.djFilterNode) {
      const fVal = this.mixer.djFilter;
      if (Math.abs(fVal) <= 0.02) {
        this.djFilterNode.type = 'allpass';
        this.djFilterNode.Q.setTargetAtTime(0.707, now, 0.015);
      } else if (fVal < 0) {
        this.djFilterNode.type = 'lowpass';
        // -1 -> 90Hz, 0 -> 18000Hz exponentially
        const t = 1 + fVal; // 0..1
        const hz = 90 * Math.pow(200, t);
        this.djFilterNode.frequency.setTargetAtTime(hz, now, 0.02);
        this.djFilterNode.Q.setTargetAtTime(this.mixer.djFilterQ, now, 0.02);
      } else {
        this.djFilterNode.type = 'highpass';
        // 0 -> 24Hz, +1 -> 6500Hz exponentially
        const hz = 24 * Math.pow(270, fVal);
        this.djFilterNode.frequency.setTargetAtTime(hz, now, 0.02);
        this.djFilterNode.Q.setTargetAtTime(this.mixer.djFilterQ, now, 0.02);
      }
    }

    this.isoLowFilter?.gain.setTargetAtTime(this.mixer.isolatorLow, now, 0.015);
    this.isoMidFilter?.gain.setTargetAtTime(this.mixer.isolatorMid, now, 0.015);
    this.isoHighFilter?.gain.setTargetAtTime(this.mixer.isolatorHigh, now, 0.015);

    if (this.reverbConvolver && Math.abs(this.mixer.reverbDecay - prevDecay) > 0.15) {
      this.reverbConvolver.buffer = createImpulseResponse(this.ctx, this.mixer.reverbDecay);
    }

    this.syncFxRouting(this.ctx);
    this.syncDynamicsRouting(this.ctx);
    this.updateStereoMatrix();

    if (
      prevPitch !== this.mixer.pitchSemitones ||
      prevFine !== this.mixer.pitchFineCents ||
      partial.pitchSemitones !== undefined ||
      partial.pitchFineCents !== undefined
    ) {
      this.updatePitchShifter(this.ctx);
    }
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

  private syncSpeakerOutput(ctx: AudioContext): void {
    if (!this.speakerGain) return;
    const micFeedbackMute = this.activeSource === 'mic' && !this.micSettings.monitorToSpeakers;
    const targetGain = this.mixer.muted || micFeedbackMute ? 0 : this.mixer.masterVolume;
    this.speakerGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.015);
  }

  public setActiveSourceKind(kind: AudioSourceKind): void {
    this.activeSource = kind;
    if (this.ctx) {
      this.syncSpeakerOutput(this.ctx);
    }
  }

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
    this.micAnalyser = ctx.createAnalyser();
    this.micAnalyser.fftSize = 256;
    this.micGateTimeBuf = new Uint8Array(this.micAnalyser.fftSize);
    this.micGateGain = ctx.createGain();
    this.micGateOpen = true;
    this.micGateGain.gain.value = 1;

    this.micSource.connect(this.micAnalyser);
    if (this.micBusGain) {
      this.micBusGain.gain.setTargetAtTime(
        this.mixer.micLevel * settings.gain,
        ctx.currentTime,
        0.015
      );
      this.micSource.connect(this.micGateGain);
      this.micGateGain.connect(this.micBusGain);
    }

    this.micGateTimer = window.setInterval(() => {
      if (!this.ctx || !this.micAnalyser || !this.micGateGain) return;
      const gateThresholdDb = this.micSettings.noiseGateDb;
      if (gateThresholdDb <= -79) {
        if (!this.micGateOpen) {
          this.micGateOpen = true;
          this.micGateGain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.008);
        }
        return;
      }

      this.micAnalyser.getByteTimeDomainData(this.micGateTimeBuf);
      let peakAmp = 0;
      for (let i = 0; i < this.micGateTimeBuf.length; i++) {
        const v = Math.abs((this.micGateTimeBuf[i] - 128) / 128);
        if (v > peakAmp) peakAmp = v;
      }
      const levelDb = 20 * Math.log10(Math.max(1e-5, peakAmp));
      const closeThresholdDb = gateThresholdDb - 2.5;

      if (this.micGateOpen) {
        if (levelDb < closeThresholdDb) {
          this.micGateOpen = false;
          this.micGateGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.065);
        }
      } else if (levelDb >= gateThresholdDb) {
        this.micGateOpen = true;
        this.micGateGain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.008);
      }
    }, 28);

    this.activeSource = 'mic';
    this.syncSpeakerOutput(ctx);
  }

  public updateMicSettings(settings: MicSettings): void {
    this.micSettings = { ...settings };
    if (this.ctx) {
      this.micBusGain?.gain.setTargetAtTime(
        this.mixer.micLevel * settings.gain,
        this.ctx.currentTime,
        0.015
      );
      this.syncSpeakerOutput(this.ctx);
    }
  }

  public stopMicrophone(): void {
    if (this.micGateTimer !== null) {
      clearInterval(this.micGateTimer);
      this.micGateTimer = null;
    }
    if (this.micGateGain) {
      try {
        this.micGateGain.disconnect();
      } catch {
        // ignore
      }
      this.micGateGain = null;
    }
    if (this.micAnalyser) {
      try {
        this.micAnalyser.disconnect();
      } catch {
        // ignore
      }
      this.micAnalyser = null;
    }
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
    if (this.activeSource === 'mic') {
      this.activeSource = 'file';
      if (this.ctx) {
        this.syncSpeakerOutput(this.ctx);
      }
    }
  }

  public startSynth(settings: SynthSettings): void {
    this.synthSettings = { ...settings };
    const ctx = this.ensureContext();
    void this.resumeContext();
    this.stopSynth();

    this.synthActive = true;
    this.synthStep = 0;
    const scaleNotes = SCALE_INTERVALS[settings.scale] || SCALE_INTERVALS.minor;
    const baseMidi = 33;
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
        kickGain.gain.setValueAtTime(0.8, t);
        kickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        kickOsc.connect(kickGain);
        kickGain.connect(this.synthBusGain);
        kickOsc.start(t);
        kickOsc.stop(t + 0.25);
      }

      const snareHit =
        s.pattern === 'breakbeat' || s.pattern === 'four-on-floor'
          ? step === 4 || step === 12
          : false;

      if (snareHit && this.noiseBuffer) {
        const sn = this.ctx.createBufferSource();
        sn.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1850;
        const snGain = this.ctx.createGain();
        snGain.gain.setValueAtTime(0.3, t);
        snGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        sn.connect(bp);
        bp.connect(snGain);
        snGain.connect(this.synthBusGain);
        sn.start(t);
        sn.stop(t + 0.13);
      }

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

        bassGain.gain.setValueAtTime(0.26 * s.subLevel + 0.08, t);
        bassGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        bassOsc.connect(filter);
        filter.connect(bassGain);
        bassGain.connect(this.synthBusGain);
        bassOsc.start(t);
        bassOsc.stop(t + 0.24);
      }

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
        arpGain.gain.setValueAtTime(0.13, t);
        arpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        arpOsc.connect(arpFilter);
        arpFilter.connect(arpGain);
        arpGain.connect(this.synthBusGain);
        arpOsc.start(t);
        arpOsc.stop(t + 0.19);
      }

      if (this.noiseBuffer && s.pattern !== 'ambient-pulse' && step % 2 === 1) {
        const hat = this.ctx.createBufferSource();
        hat.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 6800;
        const hg = this.ctx.createGain();
        hg.gain.setValueAtTime(step % 4 === 2 ? 0.12 : 0.06, t);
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
    this.syncSpeakerOutput(ctx);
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
        peakDbL: -60,
        peakDbR: -60,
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
    let peakDbL = -60;
    let peakDbR = -60;
    if (this.analyserL && this.analyserR) {
      this.analyserL.getByteTimeDomainData(this.timeBufferL);
      this.analyserR.getByteTimeDomainData(this.timeBufferR);
      let sL = 0;
      let sR = 0;
      let pL = 0.0001;
      let pR = 0.0001;
      for (let i = 0; i < this.timeBufferL.length; i++) {
        const vL = (this.timeBufferL[i] - 128) / 128;
        const vR = (this.timeBufferR[i] - 128) / 128;
        const aL = Math.abs(vL);
        const aR = Math.abs(vR);
        if (aL > pL) pL = aL;
        if (aR > pR) pR = aR;
        sL += vL * vL;
        sR += vR * vR;
      }
      vuLeft = Math.min(1, Math.sqrt(sL / this.timeBufferL.length) * 2.2);
      vuRight = Math.min(1, Math.sqrt(sR / this.timeBufferR.length) * 2.2);
      peakDbL = Math.max(-60, Math.min(0, Math.round(20 * Math.log10(pL) * 10) / 10));
      peakDbR = Math.max(-60, Math.min(0, Math.round(20 * Math.log10(pR) * 10) / 10));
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
      peakDbL,
      peakDbR,
      beat,
      bpm: this.smoothedBpm,
      elapsed,
      delta,
    };
  }

  public sampleMonoFloatPcm(target?: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
    const out = target ?? this.pcmFloatBuffer;
    if (!this.analyser) {
      out.fill(0);
      return out;
    }
    this.analyser.getFloatTimeDomainData(out);
    return out;
  }

  private startBufferAtOffset(
    offsetSec: number,
    playbackRate: number,
    onEnded: () => void
  ): void {
    const ctx = this.ensureContext();
    if (!this.decodedBuffer || !this.fileGain) return;
    if (this.bufferSource) {
      this.bufferSource.onended = null;
      try {
        this.bufferSource.stop();
        this.bufferSource.disconnect();
      } catch {
        // ignore
      }
      this.bufferSource = null;
    }

    const clamped = Math.max(0, Math.min(this.decodedBuffer.duration, offsetSec));
    const src = ctx.createBufferSource();
    src.buffer = this.decodedBuffer;
    src.playbackRate.value = Math.max(0.25, Math.min(4.0, playbackRate));
    src.connect(this.fileGain);

    this.bufferSource = src;
    this.bufferOffsetSec = clamped;
    this.bufferStartCtxTime = ctx.currentTime;
    this.bufferPlaybackRate = src.playbackRate.value;
    this.bufferPlaying = true;
    this.bufferOnEnded = onEnded;

    src.onended = () => {
      if (this.bufferSource === src && this.bufferPlaying) {
        this.bufferPlaying = false;
        this.bufferOffsetSec = 0;
        this.bufferSource = null;
        this.bufferOnEnded?.();
      }
    };

    src.start(0, clamped);
  }

  public async loadAndPlayBufferFromUrl(
    url: string,
    playbackRate: number,
    onEnded: () => void
  ): Promise<number> {
    this.stopBufferPlayback();
    const ctx = this.ensureContext();
    await this.resumeContext();
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const raw = await res.arrayBuffer();
    const decoded = await ctx.decodeAudioData(raw.slice(0));
    this.decodedBuffer = decoded;
    this.startBufferAtOffset(0, playbackRate, onEnded);
    return decoded.duration;
  }

  public getBufferCurrentTime(): number {
    if (!this.decodedBuffer) return 0;
    if (!this.bufferPlaying || !this.ctx) return this.bufferOffsetSec;
    const elapsed = (this.ctx.currentTime - this.bufferStartCtxTime) * this.bufferPlaybackRate;
    return Math.min(this.decodedBuffer.duration, this.bufferOffsetSec + Math.max(0, elapsed));
  }

  public pauseBufferPlayback(): number {
    if (!this.decodedBuffer) return 0;
    const pos = this.getBufferCurrentTime();
    this.bufferPlaying = false;
    this.bufferOffsetSec = pos;
    if (this.bufferSource) {
      this.bufferSource.onended = null;
      try {
        this.bufferSource.stop();
        this.bufferSource.disconnect();
      } catch {
        // ignore
      }
      this.bufferSource = null;
    }
    return pos;
  }

  public resumeBufferPlayback(playbackRate: number, onEnded: () => void): void {
    if (!this.decodedBuffer) return;
    this.startBufferAtOffset(this.bufferOffsetSec, playbackRate, onEnded);
  }

  public seekBufferPlayback(
    timeSec: number,
    shouldPlay: boolean,
    playbackRate: number,
    onEnded: () => void
  ): void {
    if (!this.decodedBuffer) return;
    const clamped = Math.max(0, Math.min(this.decodedBuffer.duration, timeSec));
    if (shouldPlay) {
      this.startBufferAtOffset(clamped, playbackRate, onEnded);
    } else {
      this.pauseBufferPlayback();
      this.bufferOffsetSec = clamped;
    }
  }

  public setBufferPlaybackRate(rate: number): void {
    const safeRate = Math.max(0.25, Math.min(4.0, rate));
    if (this.bufferPlaying && this.ctx && this.bufferSource) {
      this.bufferOffsetSec = this.getBufferCurrentTime();
      this.bufferStartCtxTime = this.ctx.currentTime;
      this.bufferSource.playbackRate.setTargetAtTime(safeRate, this.ctx.currentTime, 0.015);
    }
    this.bufferPlaybackRate = safeRate;
  }

  public isBufferActive(): boolean {
    return this.decodedBuffer !== null;
  }

  public stopBufferPlayback(): void {
    this.bufferPlaying = false;
    this.bufferOffsetSec = 0;
    this.bufferOnEnded = null;
    if (this.bufferSource) {
      this.bufferSource.onended = null;
      try {
        this.bufferSource.stop();
        this.bufferSource.disconnect();
      } catch {
        // ignore
      }
      this.bufferSource = null;
    }
    this.decodedBuffer = null;
  }

  public dispose(): void {
    this.stopSynth();
    this.stopMicrophone();
    this.stopBufferPlayback();
    try {
      this.pitchModSource?.stop();
      this.pitchModSource?.disconnect();
      this.pitchModSplitter?.disconnect();
    } catch {
      // ignore
    }
    this.pitchModSource = null;
    this.pitchModSplitter = null;
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.ctx = null;
  }
}
