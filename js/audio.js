// ============================================================================
// 《方舟动物园》Ark Nova — 写实桌面拟音音效合成器 (Web Audio API)
// ============================================================================

export class SoundManager {
  constructor() {
    this.muted = false;
    this.ctx = null;
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  play(type) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (type) {
      case 'card':
        this._tone(ctx, 320, 180, 0.07, 'triangle', 0.14, now);
        break;
      case 'build':
        // 木石围栏厚重落子声
        this._tone(ctx, 145, 68, 0.12, 'sine', 0.28, now);
        this._tone(ctx, 260, 140, 0.08, 'triangle', 0.14, now + 0.03);
        break;
      case 'animal':
        // 温暖自然竖琴双音与清脆生机鸣响
        this._tone(ctx, 440, 440, 0.16, 'sine', 0.16, now);
        this._tone(ctx, 554.37, 554.37, 0.18, 'sine', 0.16, now + 0.07);
        this._tone(ctx, 659.25, 680, 0.22, 'triangle', 0.14, now + 0.14);
        break;
      case 'sponsor':
        this._tone(ctx, 392, 392, 0.14, 'triangle', 0.16, now);
        this._tone(ctx, 587.33, 587.33, 0.22, 'sine', 0.18, now + 0.08);
        break;
      case 'worker':
        this._tone(ctx, 240, 160, 0.09, 'sine', 0.22, now);
        break;
      case 'coin':
        this._tone(ctx, 987.77, 987.77, 0.09, 'sine', 0.14, now);
        this._tone(ctx, 1318.5, 1318.5, 0.16, 'sine', 0.14, now + 0.06);
        break;
      case 'upgrade':
        [440, 554.37, 659.25, 880].forEach((f, i) => {
          this._tone(ctx, f, f, 0.16, 'triangle', 0.14, now + i * 0.06);
        });
        break;
      case 'conservation':
        [392, 493.88, 587.33, 783.99].forEach((f, i) => {
          this._tone(ctx, f, f, 0.22, 'sine', 0.16, now + i * 0.07);
        });
        break;
      case 'break':
        // 陶瓷咖啡杯轻碰清脆叮当
        this._tone(ctx, 1174.66, 1160, 0.18, 'sine', 0.15, now);
        this._tone(ctx, 1567.98, 1550, 0.25, 'sine', 0.12, now + 0.11);
        break;
      case 'victory':
        [261.63, 329.63, 392.0, 523.25, 659.25].forEach((f, i) => {
          this._tone(ctx, f, f, 0.42, 'triangle', 0.16, now + i * 0.09);
        });
        break;
      default:
        break;
    }
  }

  _tone(ctx, startFreq, endFreq, duration, type, gainVal, startTime) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(gainVal, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}
