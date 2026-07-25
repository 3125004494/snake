import type { GameEvent } from "../simulation";

type SoundName = "eat" | "reward" | "crash" | "button";

const SOUND: Record<SoundName, { frequency: number; duration: number; type: OscillatorType }> = {
  eat: { frequency: 540, duration: 0.07, type: "sine" },
  reward: { frequency: 760, duration: 0.14, type: "triangle" },
  crash: { frequency: 120, duration: 0.25, type: "sawtooth" },
  button: { frequency: 360, duration: 0.05, type: "sine" },
};

export class AudioManager {
  private context: AudioContext | null = null;
  private muted: boolean;

  constructor(muted: boolean) {
    this.muted = muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  playEvent(event: GameEvent): void {
    if (event.type === "ate-normal") this.play("eat");
    if (event.type === "ate-special") this.play("reward");
    if (event.type === "gameover") this.play("crash");
  }

  playButton(): void {
    this.play("button");
  }

  private play(name: SoundName): void {
    if (this.muted) return;
    this.context ??= new AudioContext();
    if (this.context.state === "suspended") void this.context.resume();
    const sound = SOUND[name];
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const start = this.context.currentTime;
    oscillator.type = sound.type;
    oscillator.frequency.setValueAtTime(sound.frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + sound.duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(start);
    oscillator.stop(start + sound.duration + 0.02);
  }
}
