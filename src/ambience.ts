import { phaseAt } from './pond';
import type { Pond } from './pond';

export class Ambience {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private water: GainNode | null = null;
  private leaves: GainNode | null = null;
  private nextCall = 0;
  active = false;

  async toggle() {
    if (!this.context) this.create();
    const context = this.context!;
    if (this.active) {
      this.master!.gain.setTargetAtTime(0, context.currentTime, .14);
      this.active = false;
      return;
    }
    await context.resume();
    this.master!.gain.setTargetAtTime(.32, context.currentTime, .4);
    this.nextCall = context.currentTime + 1.5;
    this.active = true;
  }

  update(pond: Pond) {
    if (!this.active || !this.context || !this.water || !this.leaves) return;
    const c = this.context;
    const time = c.currentTime;
    const phase = phaseAt(pond.hour, pond.season);
    const evening = phase === 'dusk' || phase === 'night';
    const rain = pond.weather === 'rain';
    this.water.gain.setTargetAtTime((rain ? .19 : .09) + (pond.aeration > 0 ? .045 : 0), time, .45);
    this.leaves.gain.setTargetAtTime(rain ? .16 : evening ? .07 : .12, time, .6);
    if (time < this.nextCall || rain || document.hidden) return;
    this.nextCall = time + (evening ? 6 : 4) + Math.random() * 7;
    const count = evening ? 3 : 2 + Math.floor(Math.random() * 3);
    const base = evening ? 2150 : 930 + Math.random() * 680;
    for (let i = 0; i < count; i++) {
      const t = time + i * (evening ? .16 : .18);
      const note = c.createOscillator();
      const envelope = c.createGain();
      const duration = evening ? .058 : .16;
      note.type = 'sine';
      note.frequency.setValueAtTime(base * (1 + i * .12), t);
      note.frequency.exponentialRampToValueAtTime(base * (1.24 - i * .056), t + duration * .36);
      note.frequency.exponentialRampToValueAtTime(base * (evening ? .93 : .66), t + duration);
      envelope.gain.setValueAtTime(.0001, t);
      envelope.gain.exponentialRampToValueAtTime(evening ? .013 : .027, t + duration * .24);
      envelope.gain.exponentialRampToValueAtTime(.0001, t + duration);
      note.connect(envelope).connect(this.master!);
      note.start(t);
      note.stop(t + duration + .02);
    }
  }

  private create() {
    const Context = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) throw new Error('Web Audio is unavailable');
    const c = new Context();
    this.context = c;
    this.master = c.createGain();
    this.master.gain.value = 0;
    this.master.connect(c.destination);
    const grain = c.createBuffer(1, c.sampleRate * 6, c.sampleRate);
    const samples = grain.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const noise = c.createBufferSource();
    noise.buffer = grain;
    noise.loop = true;
    const bed = (frequency: number, damping: number, rate: number, depth: number) => {
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = frequency;
      filter.Q.value = damping;
      const volume = c.createGain();
      const flutter = c.createGain();
      flutter.gain.value = depth;
      const lfo = c.createOscillator();
      lfo.frequency.value = rate;
      noise.connect(filter).connect(volume).connect(this.master!);
      lfo.connect(flutter).connect(volume.gain);
      lfo.start();
      return volume;
    };
    this.water = bed(510, .68, .68, .027);
    this.leaves = bed(1890, .51, .19, .035);
    this.water.gain.value = .09;
    this.leaves.gain.value = .12;
    noise.start();
  }
}
