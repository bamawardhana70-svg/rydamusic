import { AudioProfile, SongItem } from '../types/music';

const SCALES: Record<AudioProfile['scale'], number[]> = {
  minor: [0, 2, 3, 5, 7, 8, 10, 12],
  major: [0, 2, 4, 5, 7, 9, 11, 12],
  dorian: [0, 2, 3, 5, 7, 9, 10, 12],
  pentatonic: [0, 2, 4, 7, 9, 12, 14, 16],
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const EQ_FREQS = [60, 230, 910, 3600, 14000] as const;

export class MetrolistAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private analyser: AnalyserNode | null = null;

  private htmlAudio: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;

  private synthTimer: number | null = null;
  private stepIndex = 0;

  private currentSong: SongItem | null = null;
  private isPlaying = false;
  private positionSec = 0;
  private lastTickMs = 0;
  private rafId: number | null = null;

  private volume = 0.8;
  private muted = false;
  private playbackRate = 1.0;
  private normalization = true;
  private eqBands: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  private fadeMultiplier = 1.0;

  private onProgressCb?: (positionSec: number, durationSec: number) => void;
  private onEndedCb?: () => void;

  public setCallbacks(
    onProgress: (positionSec: number, durationSec: number) => void,
    onEnded: () => void,
  ) {
    this.onProgressCb = onProgress;
    this.onEndedCb = onEnded;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -18;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;

      this.eqFilters = EQ_FREQS.map((freq, idx) => {
        const filter = this.ctx!.createBiquadFilter();
        filter.type = idx === 0 ? 'lowshelf' : idx === EQ_FREQS.length - 1 ? 'highshelf' : 'peaking';
        filter.frequency.value = freq;
        filter.Q.value = 1.1;
        filter.gain.value = this.eqBands[idx];
        return filter;
      });

      this.masterGain = this.ctx.createGain();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;

      // Chain: input -> EQ[0..4] -> compressor (or direct) -> masterGain -> analyser -> destination
      for (let i = 0; i < this.eqFilters.length - 1; i++) {
        this.eqFilters[i].connect(this.eqFilters[i + 1]);
      }
      this.eqFilters[this.eqFilters.length - 1].connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.applyGain();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private get inputNode(): AudioNode {
    this.ensureContext();
    return this.eqFilters[0];
  }

  private applyGain() {
    if (!this.masterGain || !this.ctx) return;
    const effective = this.muted ? 0 : this.volume * this.fadeMultiplier * (this.normalization ? 0.92 : 1.0);
    this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.04);
  }

  public setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    this.applyGain();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.applyGain();
  }

  public setPlaybackRate(rate: number) {
    this.playbackRate = Math.max(0.5, Math.min(2.0, rate));
    if (this.htmlAudio) {
      this.htmlAudio.playbackRate = this.playbackRate;
    }
  }

  public setNormalization(enabled: boolean) {
    this.normalization = enabled;
    if (this.compressor) {
      this.compressor.ratio.value = enabled ? 4 : 1;
      this.compressor.threshold.value = enabled ? -18 : 0;
    }
    this.applyGain();
  }

  public setEqBands(bands: [number, number, number, number, number]) {
    this.eqBands = bands;
    if (this.ctx) {
      this.eqFilters.forEach((filter, idx) => {
        filter.gain.setTargetAtTime(bands[idx], this.ctx!.currentTime, 0.05);
      });
    }
  }

  public setFadeMultiplier(mult: number) {
    this.fadeMultiplier = Math.max(0, Math.min(1, mult));
    this.applyGain();
  }

  public getFrequencyData(): Uint8Array | null {
    if (!this.analyser || !this.isPlaying) return null;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    return data;
  }

  public loadTrack(song: SongItem, startPlaying: boolean, startPositionSec = 0) {
    this.stopSynthLoop();
    if (this.htmlAudio) {
      this.htmlAudio.pause();
    }
    this.currentSong = song;
    this.positionSec = Math.max(0, Math.min(song.duration || 180, startPositionSec));
    this.stepIndex = Math.floor(this.positionSec * 2);

    if (song.localObjectUrl) {
      this.setupHtmlAudio(song.localObjectUrl, startPositionSec);
    }

    if (startPlaying) {
      this.play();
    } else {
      this.isPlaying = false;
      this.stopTicker();
      this.onProgressCb?.(this.positionSec, song.duration);
    }
  }

  private setupHtmlAudio(url: string, startSec: number) {
    const ctx = this.ensureContext();
    if (!this.htmlAudio) {
      this.htmlAudio = new Audio();
      this.htmlAudio.crossOrigin = 'anonymous';
      this.mediaSource = ctx.createMediaElementSource(this.htmlAudio);
      this.mediaSource.connect(this.inputNode);
      this.htmlAudio.addEventListener('ended', () => {
        this.isPlaying = false;
        this.stopTicker();
        this.onEndedCb?.();
      });
    }
    this.htmlAudio.src = url;
    this.htmlAudio.currentTime = startSec;
    this.htmlAudio.playbackRate = this.playbackRate;
  }

  public play() {
    if (!this.currentSong) return;
    this.ensureContext();
    this.isPlaying = true;
    this.lastTickMs = performance.now();

    if (this.currentSong.localObjectUrl && this.htmlAudio) {
      this.htmlAudio.playbackRate = this.playbackRate;
      void this.htmlAudio.play().catch(() => {
        // Autoplay policy fallback handled gracefully
      });
    } else {
      this.startSynthLoop();
    }
    this.startTicker();
  }

  public pause() {
    this.isPlaying = false;
    this.stopSynthLoop();
    this.stopTicker();
    if (this.htmlAudio) {
      this.htmlAudio.pause();
    }
  }

  public seekTo(seconds: number) {
    if (!this.currentSong) return;
    const clamped = Math.max(0, Math.min(this.currentSong.duration, seconds));
    this.positionSec = clamped;
    this.stepIndex = Math.floor(clamped * 2);
    if (this.currentSong.localObjectUrl && this.htmlAudio) {
      this.htmlAudio.currentTime = clamped;
    }
    this.onProgressCb?.(this.positionSec, this.currentSong.duration);
  }

  private startTicker() {
    this.stopTicker();
    const tick = (now: number) => {
      if (!this.isPlaying || !this.currentSong) return;
      if (this.currentSong.localObjectUrl && this.htmlAudio) {
        this.positionSec = this.htmlAudio.currentTime;
        const dur = Number.isFinite(this.htmlAudio.duration) && this.htmlAudio.duration > 0 ? this.htmlAudio.duration : this.currentSong.duration;
        this.onProgressCb?.(this.positionSec, dur);
      } else {
        const dt = ((now - this.lastTickMs) / 1000) * this.playbackRate;
        this.lastTickMs = now;
        this.positionSec += dt;
        if (this.positionSec >= this.currentSong.duration) {
          this.positionSec = this.currentSong.duration;
          this.onProgressCb?.(this.positionSec, this.currentSong.duration);
          this.isPlaying = false;
          this.stopSynthLoop();
          this.stopTicker();
          this.onEndedCb?.();
          return;
        }
        this.onProgressCb?.(this.positionSec, this.currentSong.duration);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.lastTickMs = performance.now();
    this.rafId = requestAnimationFrame(tick);
  }

  private stopTicker() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private startSynthLoop() {
    this.stopSynthLoop();
    if (!this.currentSong) return;
    const profile: AudioProfile = this.currentSong.audioProfile ?? {
      bpm: 96,
      rootMidi: 60,
      scale: 'minor',
      timbre: 'synth',
    };

    const stepMs = ((60 / profile.bpm) * 1000) / 2 / this.playbackRate; // 8th-note grid
    this.triggerSynthStep(profile);
    this.synthTimer = window.setInterval(() => {
      if (!this.isPlaying) return;
      this.triggerSynthStep(profile);
    }, Math.max(120, stepMs));
  }

  private stopSynthLoop() {
    if (this.synthTimer !== null) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  }

  private triggerSynthStep(profile: AudioProfile) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const scale = SCALES[profile.scale];
    const barStep = this.stepIndex % 16;
    const chordProgression = [0, 3, 4, 2];
    const chordRootOffset = chordProgression[Math.floor((this.stepIndex / 16) % chordProgression.length)];
    const now = ctx.currentTime;

    // Warm Pad / Chord every 8 steps
    if (barStep % 8 === 0) {
      const chordIntervals = [0, 2, 4];
      chordIntervals.forEach((deg) => {
        const note = profile.rootMidi + scale[(chordRootOffset + deg) % scale.length];
        this.playVoice(midiToFreq(note), profile.timbre === 'acoustic' ? 'triangle' : 'sine', 0.055, 1.4, now);
      });
    }

    // Bass pulse on beats 0, 4, 8, 12
    if (barStep % 4 === 0) {
      const bassNote = profile.rootMidi - 12 + scale[chordRootOffset % scale.length];
      this.playVoice(midiToFreq(bassNote), 'triangle', 0.09, 0.45, now);
    }

    // Melodic arpeggio pattern
    const arpPattern = [0, 2, 4, 2, 5, 4, 2, 1, 0, 4, 6, 4, 3, 2, 1, 4];
    if (barStep % 2 === 0 || profile.bpm > 105) {
      const deg = arpPattern[barStep];
      const melodyMidi = profile.rootMidi + 12 + scale[(chordRootOffset + deg) % scale.length];
      const wave: OscillatorType =
        profile.timbre === 'synth' ? 'sawtooth' : profile.timbre === 'electricPiano' ? 'sine' : 'triangle';
      const gain = profile.timbre === 'synth' ? 0.035 : 0.055;
      this.playVoice(midiToFreq(melodyMidi), wave, gain, 0.38, now, true);
    }

    this.stepIndex++;
  }

  private playVoice(
    freq: number,
    type: OscillatorType,
    peakGain: number,
    durationSec: number,
    startTime: number,
    lowpass = false,
  ) {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    if (lowpass) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, startTime);
      lp.frequency.exponentialRampToValueAtTime(520, startTime + durationSec);
      osc.connect(lp);
      lp.connect(env);
    } else {
      osc.connect(env);
    }

    env.connect(this.inputNode);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.05);
  }

  public dispose() {
    this.stopSynthLoop();
    this.stopTicker();
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const audioEngine = new MetrolistAudioEngine();
