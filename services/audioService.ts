class AudioService {
  private ctx: AudioContext | null = null;

  constructor() {
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.error("AudioContext not supported", e);
    }
  }

  private playTone(freq: number, type: OscillatorType, duration: number, vol: number = 0.1) {
    if (!this.ctx) return;
    
    // Resume context if suspended (browser autoplay policy)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playShoot() {
    this.playTone(440, 'square', 0.1, 0.05);
    setTimeout(() => this.playTone(220, 'square', 0.2, 0.05), 50);
  }

  playExplosion() {
    this.playTone(100, 'sawtooth', 0.4, 0.1);
    this.playTone(50, 'square', 0.4, 0.1);
  }

  playAlarm() {
    this.playTone(880, 'sine', 0.1, 0.05);
    setTimeout(() => this.playTone(880, 'sine', 0.1, 0.05), 150);
  }
}

export const audioService = new AudioService();
