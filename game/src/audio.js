// Harbor Lights Soccer — sounds, synthesized with WebAudio, no audio files.
// A kick thump, the referee's whistle, and the crowd rising when the ball
// crosses the line. Silent until the first click or keypress, as browsers ask.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.enabled = true;
  }

  /** Create the context on a user gesture; headless runs simply stay silent. */
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.context.destination);
    } catch {
      this.context = null;
    }
  }

  tone(frequency, duration, type = 'sine', volume = 1, slideTo = null) {
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo !== null) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  kick() {
    this.tone(150, 0.12, 'sine', 0.9, 55);
    this.tone(90, 0.08, 'triangle', 0.5, 50);
  }

  click() {
    this.tone(660, 0.06, 'sine', 0.4);
  }

  whistle(blasts = 1) {
    for (let i = 0; i < blasts; i += 1) {
      const start = i * 0.28;
      setTimeout(() => this.tone(2350, 0.22, 'square', 0.28, 2250), start * 1000);
    }
  }

  /** The crowd: filtered noise swelling up, then settling back down. */
  cheer() {
    if (!this.context || !this.master) return;
    const duration = 1.8;
    const now = this.context.currentTime;
    const buffer = this.context.createBuffer(1, this.context.sampleRate * duration, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.9, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
    source.stop(now + duration);
  }
}
