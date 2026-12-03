// Web Audio API Synthesizer for Perzaura Ambient Soundscapes
// Completely self-contained, no external mp3 files required, smooth opt-in sound

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = true;
  private activeNodes: { stop: () => void }[] = [];

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stopAll();
    } else {
      this.initContext();
      this.playChime(); // subtle feedback
    }
    return !this.isMuted;
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public stopAll() {
    this.activeNodes.forEach(node => {
      try {
        node.stop();
      } catch (e) {
        // ignore
      }
    });
    this.activeNodes = [];
  }

  // Play a soft golden ambient glass chime
  public playChime() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'sine';
      osc.frequency.value = f;

      const now = this.ctx!.currentTime + idx * 0.12;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

      osc.connect(gain);
      gain.connect(this.ctx!.destination);

      osc.start(now);
      osc.stop(now + 2.6);
    });
  }

  // Play ambient soundscape corresponding to fragrance soundType
  public playAmbientSoundscape(type: 'rain' | 'fire' | 'night' | 'breeze' | 'gold') {
    if (this.isMuted) return;
    this.stopAll();
    this.initContext();
    if (!this.ctx) return;

    if (type === 'night' || type === 'gold') {
      // Warm drone with gentle harmonic resonance
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.value = 110; // A2
      osc2.type = 'triangle';
      osc2.frequency.value = 164.81; // E3

      gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.04, this.ctx.currentTime + 1.5);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start();
      osc2.start();

      this.activeNodes.push({
        stop: () => {
          if (!this.ctx) return;
          gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
          setTimeout(() => {
            try { osc1.stop(); osc2.stop(); } catch (e) {}
          }, 600);
        }
      });
    } else if (type === 'rain') {
      // Pink/filtered white noise for gentle rain
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 800;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.03, this.ctx.currentTime + 1);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start();
      this.activeNodes.push({
        stop: () => {
          if (!this.ctx) return;
          gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
          setTimeout(() => { try { noise.stop(); } catch (e) {} }, 600);
        }
      });
    } else if (type === 'fire') {
      // Warm low frequency rumble with soft noise
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.value = 55; // Low A1

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 220;

      gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.03, this.ctx.currentTime + 1);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      this.activeNodes.push({
        stop: () => {
          if (!this.ctx) return;
          gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
          setTimeout(() => { try { osc.stop(); } catch (e) {} }, 600);
        }
      });
    }
  }
}

export const soundEngine = new SoundEngine();
