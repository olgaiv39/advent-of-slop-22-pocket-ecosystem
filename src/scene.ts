import { clamp, clarity, lightAt } from './pond';
import type { Pond } from './pond';

export type Specimen = 'carp' | 'roach' | 'mallard' | 'crayfish' | 'plants' | 'algae';
type Swimmer = { species: 'carp' | 'roach'; x: number; y: number; drift: number; depth: number; size: number; direction: number; phase: number };
type Location = { species: Specimen; x: number; y: number; radius: number };
const fish: Swimmer[] = [
  { species: 'carp', x: .72, y: .60, drift: 1.1, depth: .035, size: 1.25, direction: -1, phase: .12 },
  { species: 'carp', x: .49, y: .79, drift: .75, depth: .08, size: .75, direction: 1, phase: .35 },
  { species: 'carp', x: .89, y: .66, drift: 1.15, depth: .05, size: .72, direction: -1, phase: .7 },
  { species: 'roach', x: .55, y: .50, drift: 1.45, depth: .08, size: .64, direction: 1, phase: .3 },
  { species: 'roach', x: .50, y: .53, drift: 1.51, depth: .07, size: .48, direction: 1, phase: .55 },
  { species: 'roach', x: .61, y: .53, drift: 1.45, depth: .08, size: .42, direction: 1, phase: .6 },
  { species: 'roach', x: .44, y: .47, drift: 1.49, depth: .08, size: .38, direction: 1, phase: .4 },
];
let seed = 92;
const random = () => {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
};
const motes = Array.from({ length: 92 }, () => [random(), random(), random(), random()] as const);
const wrap = (v: number, span: number) => ((v % span) + span) % span;

function drawFish(c: CanvasRenderingContext2D, kind: Swimmer['species'], tail: number) {
  const carp = kind === 'carp';
  const back = carp ? '#4e4e32' : '#465d59';
  const middle = carp ? '#a58a53' : '#98b2a1';
  const belly = carp ? '#d9ba84' : '#d8d0b1';
  const fin = carp ? '#82734c' : '#9a6d53';
  const profile = new Path2D('M-34,1 C-29,-11 -12,-18 4,-16 C19,-15 26,-9 41,-3 L42,3 C22,8 16,16 -4,15 C-20,14 -29,9 -34,4 Z');
  c.strokeStyle = '#282d24';
  c.lineWidth = .8;
  c.fillStyle = fin;
  const fins = new Path2D('M-18,-12 Q-9,-22 3,-24 Q17,-21 27,-6 Z M8,10 Q19,17 8,20 L-1,13 Z M21,7 Q32,13 22,14 L14,11 Z');
  c.fill(fins);
  c.stroke(fins);
  c.save();
  c.translate(40, 0);
  c.rotate(tail);
  const tailShape = new Path2D('M-3,-3 C8,-5 16,-16 25,-15 Q22,-5 13,0 Q21,4 24,14 C16,16 5,6 -3,3 Z');
  c.fill(tailShape);
  c.stroke(tailShape);
  c.strokeStyle = '#b6a36e77';
  for (const y of [-12, -8, 6, 11]) {
    c.beginPath();
    c.moveTo(2, 0);
    c.quadraticCurveTo(13, y * .5, 23, y);
    c.stroke();
  }
  c.restore();
  const color = c.createLinearGradient(0, -17, 0, 15);
  color.addColorStop(0, back);
  color.addColorStop(.55, middle);
  color.addColorStop(1, belly);
  c.fillStyle = color;
  c.fill(profile);
  c.stroke(profile);
  c.save();
  c.clip(profile);
  for (let x = -17; x < 42; x += 6) {
    for (let y = -14; y < 15; y += 5) {
      const px = x + (y % 2 ? 2 : 0);
      c.strokeStyle = '#171d183b';
      c.beginPath();
      c.arc(px, y, 3.8, -.86, .86);
      c.stroke();
      c.strokeStyle = '#e2c98b39';
      c.beginPath();
      c.arc(px - .95, y - .5, 2.8, -.73, .52);
      c.stroke();
    }
  }
  c.restore();
  c.fillStyle = fin;
  c.fill(new Path2D('M-12,4 Q4,3 4,12 Q-2,14 -12,4'));
  c.strokeStyle = '#343729';
  c.stroke(new Path2D('M-18,-10 Q-11,1 -18,10 M-34,4 Q-29,3 -26,5'));
  if (carp) c.stroke(new Path2D('M-31,5 Q-29,8 -33,10'));
  c.fillStyle = carp ? '#d7bd81' : '#dd945d';
  c.beginPath();
  c.arc(-25, -3.4, 3, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#171e18';
  c.beginPath();
  c.arc(-25.5, -3.4, 1.65, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fff3ce';
  c.fillRect(-26.1, -4.6, .9, .9);
}

function drawDuck(c: CanvasRenderingContext2D) {
  c.fillStyle = '#a8a28a';
  c.fill(new Path2D('M-18,0 C-15,-7 0,-10 11,-6 L20,-9 L16,-1 Q9,5 -3,5 Q-16,6 -18,0'));
  c.fillStyle = '#5c4436';
  c.fill(new Path2D('M-18,1 Q-21,-4 -16,-10 L-9,-8 Q-9,-1 -5,2 Q-13,6 -18,1'));
  c.fillStyle = '#668a64';
  c.fill(new Path2D('M-20,-10 C-25,-18 -19,-22 -14,-21 C-7,-20 -6,-12 -10,-9 Q-15,-7 -20,-10'));
  c.strokeStyle = '#d7d2ab';
  c.stroke(new Path2D('M-19,-9 Q-15,-7 -10,-8 M-2,-4 Q6,-7 12,-4'));
  c.fillStyle = '#e9c477';
  c.fill(new Path2D('M-21,-15 L-31,-13 Q-29,-9 -20,-11 Z'));
  c.fillStyle = '#171e18';
  c.fillRect(-19, -16.5, 2, 2);
}

function drawCrayfish(c: CanvasRenderingContext2D, time: number) {
  c.strokeStyle = '#986b50';
  c.lineWidth = 1.3;
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.moveTo(-2 + i * 4, 3);
    c.lineTo(1 + i * 4, 8);
    c.lineTo(-2 + i * 5 + Math.sin(time * 3 + i) * 2, 12);
    c.stroke();
  }
  c.fillStyle = '#8b6551';
  c.fill(new Path2D('M-13,-3 Q-7,-12 7,-8 Q19,-7 24,-2 L31,-5 L30,5 L23,3 Q11,8 2,5 Q-10,7 -13,-3'));
  c.fillStyle = '#ae7e5c';
  c.fill(new Path2D('M-8,0 Q-16,7 -21,3 L-26,3 Q-31,0 -28,-5 L-22,-2 L-25,-8 Q-17,-8 -16,-2 L-10,-2 M-7,-5 Q-11,-15 -16,-14 L-20,-13 Q-25,-16 -21,-21 L-17,-18 L-14,-22 Q-9,-19 -11,-15 L-3,-8'));
  c.strokeStyle = '#c79f6a90';
  c.stroke(new Path2D('M-11,-5 Q-30,-14 -40,-9 M-10,-5 Q-32,-22 -45,-20 M8,-7 Q13,-2 10,5 M14,-6 Q18,-1 15,5 M20,-4 Q24,-1 21,3'));
}

export function paintSpecimen(canvas: HTMLCanvasElement, specimen: Specimen) {
  const c = canvas.getContext('2d');
  if (!c) return;
  const { width, height } = canvas;
  c.clearRect(0, 0, width, height);
  c.save();
  c.translate(width * (specimen === 'carp' || specimen === 'roach' ? .43 : .5), height * .53);
  c.scale(width / 120, width / 120);
  if (specimen === 'carp' || specimen === 'roach') drawFish(c, specimen, -.05);
  else if (specimen === 'mallard') { c.scale(1.45, 1.45); drawDuck(c); }
  else if (specimen === 'crayfish') drawCrayfish(c, 0);
  else if (specimen === 'plants') {
    c.strokeStyle = '#9baf72';
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 7;
      c.beginPath();
      c.moveTo(0, 21);
      c.quadraticCurveTo(x * .1, -9, x, -14 - i % 3 * 5);
      c.stroke();
      for (let j = 0; j < 5; j++) {
        const y = 12 - (j * 6);
        c.beginPath();
        c.moveTo(x * j / 5, y);
        c.lineTo(x * j / 5 + (j % 2 ? 11 : -11), y - 5);
        c.stroke();
      }
    }
  } else {
    for (const [x, y, s] of motes.slice(0, 36)) {
      c.beginPath();
      c.ellipse((x - .5) * 64, (y - .5) * 34, 1 + s * 4, .8 + s * 2, x * 8, 0, 7);
      c.fillStyle = `rgba(158,174,99,${.2 + s * .6})`;
      c.fill();
    }
  }
  c.restore();
}

export class PondScene {
  private readonly context: CanvasRenderingContext2D | null;
  private width = 0;
  private height = 0;
  private pixelRatio = 1;
  private locations: Location[] = [];
  private ripples: { x: number; y: number; time: number }[] = [];
  private time = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly frame: HTMLElement) {
    this.context = canvas.getContext('2d');
  }

  resize() {
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.pixelRatio = Math.min(1.5, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.pixelRatio);
    this.canvas.height = Math.round(this.height * this.pixelRatio);
  }

  disturb(x: number, y: number) {
    this.ripples = [...this.ripples.slice(-3), { x, y, time: this.time }];
  }

  hit(x: number, y: number): Specimen | undefined {
    return this.locations.find(p => Math.hypot(p.x - x, p.y - y) < p.radius)?.species;
  }

  render(pond: Pond, time: number, motion: boolean) {
    const c = this.context;
    const { width: w, height: h } = this;
    if (!c || !w || !h) return;
    this.time = time;
    const t = motion ? time : 0;
    const day = lightAt(pond.hour);
    const murk = 1 - clarity(pond);
    const weather = pond.weather;
    const surface = h * .26;
    const scale = clamp(w / 930, .62, 1.48);
    this.frame.style.setProperty('--night', String((1 - day) * .63));
    this.frame.style.setProperty('--rain', weather === 'rain' ? '.31' : '0');
    this.frame.style.setProperty('--murk', String(murk * .61));
    this.frame.style.setProperty('--heat', weather === 'heat' ? '.17' : '0');
    c.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    c.clearRect(0, 0, w, h);
    this.locations = [];

    for (const [x, y, z, k] of motes) {
      const px = wrap(x * w + t * (2 + k * 5), w);
      const py = surface + (h - surface) * wrap(y - t * z * .002, 1);
      const radius = .6 + z * (1.3 + pond.algae * 2.4);
      c.fillStyle = `rgba(207,227,144,${(.09 + day * .14 + pond.algae * .25) * k})`;
      c.beginPath();
      c.arc(px, py, radius, 0, 7);
      c.fill();
      if (weather === 'rain' && k > .5) {
        const dropY = wrap(y * surface + t * 215, surface);
        c.strokeStyle = '#ced9c554';
        c.beginPath();
        c.moveTo(px, dropY);
        c.lineTo(px - 5, dropY + 13);
        c.stroke();
      }
      if (pond.aeration > 0 && z > .83) {
        const bx = w * (.72 + (x - .5) * .1) + Math.sin(t * 3 + y * 20) * 5;
        const by = h * (.31 + .57 * wrap(y - t * (.1 + k * .08), 1));
        c.strokeStyle = '#c0dace8c';
        c.beginPath();
        c.arc(bx, by, 2 + k * 4, 0, 7);
        c.stroke();
      }
    }
    const duckX = w * (.61 + .15 * Math.sin(t * .055 + .8));
    c.save();
    c.translate(duckX, surface - 5 + Math.sin(t * 1.9) * 1.3);
    c.scale(scale * .88, scale * .88);
    c.globalAlpha = .65 + day * .35;
    drawDuck(c);
    c.restore();
    this.locations.push({ species: 'mallard', x: duckX, y: surface - 12, radius: 25 });

    fish.forEach((f, index) => {
      if (index >= Math.max(0, Math.round(pond.fish * (fish.length + 1)))) return;
      const oxygenStress = clamp((5 - pond.oxygen) / 5);
      const mobile = w < 560;
      const travel = t * .14 * f.drift + f.phase + (f.direction === 1 ? Math.PI : 0);
      const heading = -Math.tanh(Math.cos(travel) * 4);
      const center = mobile ? .18 + f.x * .78 : f.x;
      const px = w * (center + Math.sin(travel) * .082);
      const py = h * (f.y + (mobile ? .09 : 0) + Math.sin(t * .18 + f.phase) * f.depth - oxygenStress * (f.y - .29));
      const size = f.size * scale;
      c.save();
      c.translate(px, py);
      c.rotate(Math.cos(t * .24 + f.phase) * .09 * heading);
      c.scale(heading, 1);
      c.scale(size, size * (f.species === 'roach' ? .76 : 1));
      c.globalAlpha = clamp((.34 + day * .55) * (1 - murk * .64) + size * .12);
      drawFish(c, f.species, Math.sin(t * (2.1 + oxygenStress) + f.phase) * .24);
      c.restore();
      this.locations.push({ species: f.species, x: px, y: py, radius: Math.max(21, size * 43) });
    });
    const crabX = w * .81 + Math.sin(t * .14) * w * .036;
    const crabY = h * .9;
    c.save();
    c.translate(crabX, crabY);
    c.scale(scale * .72, scale * .72);
    c.globalAlpha = .57 + .27 * day;
    drawCrayfish(c, t);
    c.restore();
    this.locations.push({ species: 'crayfish', x: crabX, y: crabY, radius: 27 });
    this.locations.push({ species: 'plants', x: w * .24, y: h * .85, radius: Math.min(w * .13, 75) });
    this.ripples = this.ripples.filter(r => time - r.time < 1.6);
    for (const r of this.ripples) {
      const elapsed = time - r.time;
      c.strokeStyle = `rgba(218,240,191,${.45 * (1 - elapsed / 1.6)})`;
      c.beginPath();
      c.ellipse(r.x, r.y, 3 + elapsed * 52, 2 + elapsed * 25, 0, 0, 7);
      c.stroke();
    }
  }
}
