import { pondStepHours } from './pond.ts';

const simulatedHoursPerSecond = .26;
const maxFrameSteps = 64;

export class PondPlayback {
  private last: number | null = null;
  private pendingHours = 0;

  resume(now: number) {
    if (Number.isFinite(now)) this.last = now;
  }

  suspend() { this.last = null; }

  reset() {
    this.suspend();
    this.pendingHours = 0;
  }

  advance(now: number, speed: number, step: (hours: number) => void) {
    if (!Number.isFinite(now) || !Number.isFinite(speed) || speed <= 0 ||
        (this.last !== null && now < this.last)) return 0;
    const elapsed = this.last === null ? 0 : (now - this.last) / 1000;
    const hours = elapsed * simulatedHoursPerSecond * speed;
    if (!Number.isFinite(this.pendingHours + hours)) return 0;
    this.last = now;
    this.pendingHours += hours;
    const count = Math.min(maxFrameSteps, Math.floor((this.pendingHours + 1e-10) / pondStepHours));
    for (let i = 0; i < count; i++) step(pondStepHours);
    this.pendingHours = Math.max(0, this.pendingHours - count * pondStepHours);
    return elapsed;
  }
}
