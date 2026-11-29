// Audio player for Tulus — "Tujuh Belas" (Album Manusia, 2022)
// Uses official iTunes/Apple Music audio preview with graceful Web Audio synth fallback

type Listener = (playing: boolean) => void;

const OFFICIAL_TUJUH_BELAS_PREVIEW =
  'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/9d/f2/e0/9df2e08d-6e5d-9d79-f925-f4dd84d1bfca/mzaf_3896803631043417174.plus.aac.p.m4a';

const ITUNES_SEARCH_URL =
  'https://itunes.apple.com/search?term=Tulus+Tujuh+Belas&entity=song&country=ID&limit=1';

class TulusTujuhBelasPlayer {
  private audioEl: HTMLAudioElement | null = null;
  private fadeTimer: number | null = null;
  private isPlaying = false;
  private listeners = new Set<Listener>();

  // Fallback Web Audio synth state (only used if remote preview cannot load offline)
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private schedulerTimer: number | null = null;
  private stepIndex = 0;

  private readonly chords: number[][] = [
    [196.0, 246.94, 293.66, 369.99],
    [185.0, 220.0, 293.66, 369.99],
    [164.81, 196.0, 246.94, 293.66],
    [130.81, 196.0, 246.94, 329.63],
  ];
  private readonly bassNotes: number[] = [98.0, 92.5, 82.41, 65.41];
  private readonly melodySteps: (number | 0)[] = [
    392.0, 0, 493.88, 0, 440.0, 392.0, 0, 329.63,
    369.99, 0, 440.0, 392.0, 369.99, 0, 293.66, 0,
    329.63, 392.0, 493.88, 0, 587.33, 493.88, 440.0, 0,
    392.0, 329.63, 392.0, 440.0, 493.88, 0, 440.0, 0,
  ];

  public subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn(this.isPlaying);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn(this.isPlaying));
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  public toggle(): boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      this.start();
      return true;
    }
  }

  public start(): void {
    if (this.isPlaying || typeof window === 'undefined') return;
    this.isPlaying = true;
    this.notify();

    this.playOfficialAudio(OFFICIAL_TUJUH_BELAS_PREVIEW).catch(async () => {
      // Try fetching fresh preview URL from iTunes Search API if primary URL expired
      try {
        const res = await fetch(ITUNES_SEARCH_URL);
        if (res.ok) {
          const data = (await res.json()) as { results?: Array<{ previewUrl?: string }> };
          const freshUrl = data.results?.[0]?.previewUrl;
          if (freshUrl && this.isPlaying) {
            await this.playOfficialAudio(freshUrl);
            return;
          }
        }
      } catch {
        // ignore network errors and fall back to built-in synth
      }
      if (this.isPlaying) {
        this.startFallbackSynth();
      }
    });
  }

  private playOfficialAudio(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        if (this.fadeTimer) {
          window.clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
        const audio = new Audio(url);
        audio.loop = true;
        audio.preload = 'auto';
        audio.volume = 0.05;
        this.audioEl = audio;

        const onError = () => {
          cleanup();
          reject(new Error('Audio failed to load'));
        };
        const cleanup = () => {
          audio.removeEventListener('error', onError);
        };

        audio.addEventListener('error', onError);

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              cleanup();
              this.fadeInAudio(audio);
              resolve();
            })
            .catch((err) => {
              cleanup();
              reject(err);
            });
        } else {
          cleanup();
          this.fadeInAudio(audio);
          resolve();
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  private fadeInAudio(audio: HTMLAudioElement): void {
    if (this.fadeTimer) window.clearInterval(this.fadeTimer);
    let vol = 0.05;
    this.fadeTimer = window.setInterval(() => {
      if (!this.isPlaying || this.audioEl !== audio) {
        if (this.fadeTimer) window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        return;
      }
      vol = Math.min(0.6, vol + 0.06);
      audio.volume = vol;
      if (vol >= 0.6 && this.fadeTimer) {
        window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, 80);
  }

  private startFallbackSynth(): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      this.masterGain.gain.exponentialRampToValueAtTime(0.2, this.ctx.currentTime + 0.7);
      this.masterGain.connect(this.ctx.destination);

      this.stepIndex = 0;
      this.tickSynth();
      this.schedulerTimer = window.setInterval(() => this.tickSynth(), 326);
    } catch {
      // ignore
    }
  }

  private tickSynth(): void {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const step = this.stepIndex % 32;
    const bar = Math.floor(step / 8);

    if (step % 8 === 0) {
      this.chords[bar].forEach((freq) => this.playTone(freq, now, 2.3, 0.035, 'triangle'));
      this.playTone(this.bassNotes[bar], now, 2.3, 0.14, 'sine');
    }
    const mel = this.melodySteps[step];
    if (mel > 0) {
      this.playTone(mel, now, 0.52, 0.1, 'sine');
    }
    this.stepIndex = (this.stepIndex + 1) % 32;
  }

  private playTone(
    freq: number,
    startTime: number,
    duration: number,
    vol: number,
    type: OscillatorType
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }

  public stop(): void {
    this.isPlaying = false;
    this.notify();

    if (this.fadeTimer) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    if (this.audioEl) {
      const el = this.audioEl;
      this.audioEl = null;
      try {
        el.pause();
        el.currentTime = 0;
        el.src = '';
      } catch {
        // ignore
      }
    }

    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }

    if (this.ctx) {
      const ctx = this.ctx;
      const gain = this.masterGain;
      this.ctx = null;
      this.masterGain = null;
      try {
        if (gain) {
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
        }
        setTimeout(() => ctx.close().catch(() => {}), 280);
      } catch {
        // ignore
      }
    }
  }
}

export const ambientAudio = new TulusTujuhBelasPlayer();
