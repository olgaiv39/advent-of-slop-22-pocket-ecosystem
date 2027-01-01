import { pondStepHours } from './pond.ts';

const unitsPerHour = 1e9;
const unitsPerMicrosecond = 260;
const stepUnits = pondStepHours * unitsPerHour;
const workPerPass = 64;

type Command = { at: number; run: () => void; endsPass: boolean };

export class PondPlayback {
  private last: number | null = null;
  private target = 0;
  private settled = 0;
  private nextTick = stepUnits;
  private commands: Command[] = [];

  resume(now: number) {
    if (Number.isFinite(now)) this.last = now;
  }

  suspend() { this.last = null; }

  reset() {
    this.suspend();
    this.target = this.settled = 0;
    this.nextTick = stepUnits;
    this.commands.length = 0;
  }

  account(now: number, speed: number) {
    if (!Number.isFinite(now) || !Number.isFinite(speed) || speed <= 0 ||
        (this.last !== null && now < this.last)) return 0;
    const previous = this.last ?? now;
    // Round wall timestamps once, rather than rounding each frame's duration.
    const delta = Math.round(now * 1000) - Math.round(previous * 1000);
    const target = this.target + delta * unitsPerMicrosecond * speed;
    if (!Number.isSafeInteger(target)) return 0;
    this.last = now;
    this.target = target;
    return (now - previous) / 1000;
  }

  schedule(run: () => void, endsPass = false) {
    this.commands.push({ at: this.target, run, endsPass });
  }

  settle(step: (hours: number) => void, running = true) {
    for (let work = 0; work < workPerPass; work++) {
      const command = this.commands[0];
      if (!running && !command) break;
      if (command?.at === this.settled) {
        this.commands.shift();
        command.run();
        if (command.endsPass) break;
        continue;
      }

      const end = command ? Math.min(this.nextTick, command.at) : this.nextTick;
      if (end > this.target || end === this.settled) break;
      step((end - this.settled) / unitsPerHour);
      this.settled = end;
      if (end === this.nextTick) this.nextTick += stepUnits;
    }

    // Rebase at a grid boundary when no timestamps need to be retained.
    if (!this.commands.length && this.nextTick - this.settled === stepUnits) {
      this.target -= this.settled;
      this.settled = 0;
      this.nextTick = stepUnits;
    }
  }

  advance(now: number, speed: number, step: (hours: number) => void) {
    const elapsed = this.account(now, speed);
    this.settle(step);
    return elapsed;
  }
}
