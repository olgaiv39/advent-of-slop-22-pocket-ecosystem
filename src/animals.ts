import { clamp, clarity, phaseAt } from './pond';
import type { Pond } from './pond';
import type { Specimen } from './wildlife';

type Point = { x: number; y: number };
export type Animal = Point & {
  id: number; species: Specimen; size: number; pace: number; phase: number; facing: number;
  vx: number; vy: number; pitch: number; depth: number; goal: Point; timer: number;
  resting: boolean; foraging: boolean; initial: Point;
};
const shelter = { x: .70, y: .835 };
const feeding = [{ x: .41, y: .82 }, { x: .61, y: .865 }, { x: .86, y: .81 }, { x: .25, y: .76 }];
export const bedAt = (x: number) => .918 - .12 * (2 * x - 1) ** 4;
const obstacle = { x: .713, y: .798, width: .073, height: .027 };
const population = [
  ['bullhead', .706, .855, .121, .035], ['carp', .68, .592, .144, .077],
  ['carp', .83, .67, .105, .062], ['carp', .43, .733, .074, .063],
  ['roach', .56, .38, .050, .105], ['roach', .62, .41, .063, .105],
  ['roach', .53, .435, .049, .106], ['roach', .656, .445, .046, .111], ['roach', .594, .476, .049, .095],
  ['ruffe', .47, .787, .062, .046], ['ruffe', .78, .756, .048, .052],
  ['monkey', .592, .861, .052, .037], ['tubenose', .837, .842, .047, .035],
  ['mallard', .59, .259, .046, .032], ['coot', .40, .259, .038, .034],
  ['toad', .839, .42, .026, .039], ['toad', .862, .453, .018, .042], ['toad', .905, .42, .022, .044],
  ['crayfish', .858, .905, .054, .016],
] as const satisfies readonly (readonly [Specimen, number, number, number, number])[];

const birds = (a: Animal) => a.species === 'mallard' || a.species === 'coot';
const bottomFish = (a: Animal) => a.species === 'bullhead' || a.species === 'ruffe' || a.species === 'monkey' || a.species === 'tubenose' || a.species === 'crayfish';
const approach = (a: number, b: number, n: number) => a + (b - a) * n;

export class Animals {
  readonly individuals: Animal[] = [];
  private seed = 243;
  constructor() { this.reset(); }

  private random() {
    this.seed = (1664525 * this.seed + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  reset() {
    this.seed = 243;
    this.individuals.splice(0, this.individuals.length, ...population.map(([species, x, y, size, pace], id) => ({
      id, species, size, pace, x, y, initial: { x, y }, depth: this.random(),
      vx: 0, vy: 0, facing: species === 'bullhead' || id % 3 === 0 ? 1 : -1,
      pitch: 0, phase: this.random() * Math.PI * 2, timer: .8 + this.random() * 1.7,
      goal: { x: x + .19 * (id % 3 === 0 ? -1 : 1), y }, resting: species === 'bullhead', foraging: false,
    })));
  }

  private retarget(a: Animal, pond: Pond, night: boolean) {
    const bottom = bottomFish(a);
    a.timer = (bottom ? 3.5 : 2.7) + this.random() * 4.8;
    a.foraging = this.random() < .18 + pond.detritus * .55;
    const run = (this.random() - .5) * (bottom ? .41 : .85);
    const home = a.species === 'toad' ? .85 : .55;
    let x = clamp(approach(a.x, home, .18) + run, .12, .91);
    let y = bottom ? bedAt(x) - (.027 + this.random() * .113) : a.initial.y + (this.random() - .5) * .17;
    if (a.species === 'bullhead' && !night) {
      x = shelter.x;
      y = shelter.y + .025;
      a.foraging = false;
    } else if (bottom && a.foraging) {
      const spot = feeding[Math.floor(this.random() * feeding.length)]!;
      x = spot.x;
      y = Math.min(spot.y, bedAt(x) - .035);
    }
    if (birds(a)) y = .259;
    if (a.species === 'toad') {
      x = clamp(x, .76, .93);
      y = .34 + this.random() * .14;
    }
    a.goal = { x, y };
  }

  step(dt: number, pond: Pond) {
    const phase = phaseAt(pond.hour, pond.season);
    const evening = phase === 'night' || phase === 'dusk';
    const stress = clamp((5.5 - pond.oxygen) / 5.5);
    const crowd = this.individuals;
    const clear = clarity(pond);
    const school = crowd.find(a => a.species === 'roach')!;
    for (const a of crowd) {
      const bird = birds(a);
      const bottom = bottomFish(a);
      const bullhead = a.species === 'bullhead';
      const hide = bullhead && !evening && stress < .6;
      if (bullhead && evening && a.resting) {
        a.goal = { x: .48, y: .858 };
        a.foraging = true;
        a.timer = 8.4;
      } else if (a.timer <= 0 || (hide && Math.abs(a.goal.x - shelter.x) > .001)) this.retarget(a, pond, evening);
      a.timer -= dt;
      const settled = Math.hypot((a.x - shelter.x), (a.y - shelter.y - .025)) < .030;
      a.resting = hide && settled;
      const dart = a.species === 'monkey' || a.species === 'tubenose';
      const goalX = a.species === 'roach' && a.id !== school.id ? approach(a.goal.x, school.x + (a.initial.x - school.initial.x), .66) : a.goal.x;
      const swimUp = bird ? 0 : stress * (bottom ? .095 : .26);
      const targetY = Math.max(.315, a.goal.y - swimUp);
      let dx = goalX - a.x;
      let dy = bird ? .259 - a.y : (targetY - a.y) * 1.55;
      if (!a.resting) {
        dy += bird ? 0 : Math.sin(a.phase * .46 + a.id) * .028;
        for (const other of crowd) {
          if (other === a || birds(other) !== bird) continue;
          const ox = a.x - other.x;
          const oy = (a.y - other.y) * .78;
          const radius = (a.size + other.size) * (a.species === other.species ? .30 : .39);
          const distance = Math.hypot(ox, oy);
          if (distance > .002 && distance < radius) {
            const away = (radius - distance) * 1.65 / distance;
            dx += ox * away;
            dy += oy * away;
          }
        }
        if (!hide && !bird) {
          const ox = (a.x - obstacle.x) / obstacle.width;
          const oy = (a.y - obstacle.y) / obstacle.height;
          const distance = Math.hypot(ox, oy);
          if (distance < 1.32 && distance > .02) {
            dx += ox * (1.32 - distance) * .13;
            dy += oy * (1.32 - distance) * .16;
          }
        }
      }
      const distance = Math.hypot(dx, dy);
      const pace = a.pace * (bird ? .85 : .26 + .74 * pond.activity) *
        (bullhead ? evening ? 1.38 : .53 : 1) * (dart && a.timer < 1.65 ? .17 : 1) *
        (bird ? 1 : .68 + clear * .32);
      const throttle = a.resting ? 0 : Math.min(1, distance / (bottom ? .085 : .19));
      const inertia = 1 - Math.exp(-dt * (dart ? 3.3 : 1.85));
      const targetSpeed = pace * throttle;
      a.vx = approach(a.vx, dx / Math.max(distance, .0001) * targetSpeed, inertia);
      a.vy = approach(a.vy, dy / Math.max(distance, .0001) * targetSpeed * (bird ? .15 : .65), inertia);
      a.x = clamp(a.x + a.vx * dt, .085, .94);
      a.y = bird ? .259 : clamp(a.y + a.vy * dt, .306, bedAt(a.x) - (a.species === 'crayfish' ? .006 : .027));
      const speed = Math.hypot(a.vx, a.vy);
      if (Math.abs(a.vx) > .004) a.facing = approach(a.facing, a.vx < 0 ? 1 : -1, 1 - Math.exp(-dt * 4));
      a.pitch = approach(a.pitch, bird || a.resting ? 0 : clamp(Math.atan2(a.vy, Math.max(Math.abs(a.vx), .024)), -.28, .38), inertia);
      a.phase = (a.phase + (a.resting ? .65 : 2.1 + speed * 77) * dt) % (Math.PI * 2);
    }
  }
}
