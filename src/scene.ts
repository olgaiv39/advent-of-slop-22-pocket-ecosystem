import { Animals } from './animals';
import type { Animal } from './animals';
import { clamp, clarity, lightAt, phaseAt, surfaceLight } from './pond';
import type { Pond } from './pond';
import type { Specimen } from './wildlife';

export type View = 'palace' | 'underwater' | 'bottom';
export const viewIds: View[] = ['palace', 'underwater', 'bottom'];
type Camera = { x: number; y: number; zoom: number };
export type Sighting = { species: Specimen; individual?: number };
type Hit = Sighting & { x: number; y: number; rx: number; ry: number };
const source = './art/';
const textures = new Map<string, HTMLImageElement>();
const kelpTone = '#a8b66d';
const surface = .26;
const step = (a: number, b: number, delta: number) => a + (b - a) * delta;
const wrap = (v: number, span: number) => ((v % span) + span) % span;

function texture(path: string) {
  let asset = textures.get(path);
  if (!asset) {
    asset = new Image();
    asset.decoding = 'async';
    asset.src = source + path;
    textures.set(path, asset);
  }
  return asset;
}

function sprite(id: Specimen) {
  return id === 'duckweed' || id === 'algae' ? null : texture('species/' + id + '.webp');
}

let seed = 92;
const random = () => {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
};
const motes = Array.from({ length: 130 }, () => [random(), random(), random(), random()] as const);
const decorations = [
  { species: 'mussel', x: .805, y: .891, size: .044 },
  { species: 'lily', x: .854, y: .264, size: .076 },
  { species: 'duckweed', x: .942, y: .265, size: .061 },
  { species: 'algae', x: .397, y: .505, size: .064 },
] as const;

function lightTexture() {
  const ray = document.createElement('canvas');
  ray.width = 96;
  ray.height = 256;
  const c = ray.getContext('2d')!;
  const softness = c.createLinearGradient(0, 0, ray.width, 0);
  softness.addColorStop(0, '#e6ecac00');
  softness.addColorStop(.38, '#e6ecacb7');
  softness.addColorStop(.58, '#fff0b0ce');
  softness.addColorStop(1, '#e6ecac00');
  c.fillStyle = softness;
  c.fillRect(0, 0, ray.width, ray.height);
  c.globalCompositeOperation = 'destination-in';
  const falloff = c.createLinearGradient(0, 0, 0, ray.height);
  falloff.addColorStop(0, '#fff');
  falloff.addColorStop(.18, '#fff9');
  falloff.addColorStop(1, '#fff0');
  c.fillStyle = falloff;
  c.fillRect(0, 0, ray.width, ray.height);
  return ray;
}

const shaft = lightTexture();

function drawColonies(c: CanvasRenderingContext2D, id: Specimen, time = 0) {
  const duckweed = id === 'duckweed';
  for (const [x, y, z, k] of motes.slice(0, duckweed ? 23 : 46)) {
    const px = (x - .5) * 114;
    const py = (y - .5) * (duckweed ? 19 : 64) + Math.sin(time + k * 20) * 1.8;
    const size = duckweed ? 1.9 + z * 3.9 : .7 + z * 3.6;
    if (duckweed) {
      c.lineWidth = .55;
      c.strokeStyle = '#b4af7e7c';
      c.beginPath();
      c.moveTo(px, py);
      c.quadraticCurveTo(px - 1 + z * 2, py + 4, px - 2 + z * 4, py + 7 + z * 8);
      c.stroke();
    }
    const hue = 75 + z * 31;
    const colour = c.createLinearGradient(px, py - size, px + size, py + size);
    colour.addColorStop(0, `hsla(${hue}, 39%, ${45 + z * 18}%, ${.35 + k * .62})`);
    colour.addColorStop(1, `hsla(${hue}, 40%, 23%, ${.30 + k * .59})`);
    c.fillStyle = colour;
    c.beginPath();
    c.ellipse(px, py, size * 1.65, size * .82, (k - .5) * (duckweed ? 1 : 5), 0, Math.PI * 2);
    c.fill();
  }
}

export function paintSpecimen(canvas: HTMLCanvasElement, specimen: Specimen) {
  const c = canvas.getContext('2d');
  if (!c) return;
  const image = sprite(specimen);
  const draw = () => {
    const { width, height } = canvas;
    c.clearRect(0, 0, width, height);
    if (image?.naturalWidth) {
      const ratio = Math.min(width * .86 / image.naturalWidth, height * .83 / image.naturalHeight);
      const w = image.naturalWidth * ratio;
      const h = image.naturalHeight * ratio;
      c.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
    } else if (!image) {
      c.save();
      c.translate(width * .5, height * .46);
      c.scale(width / 176, width / 176);
      drawColonies(c, specimen);
      c.restore();
    }
  };
  if (image && !image.complete) image.addEventListener('load', draw, { once: true });
  draw();
}

// Composite the articulated sections at integer coordinates before transforming the
// complete silhouette. This keeps transparent strip boundaries from stacking on screen.
const fishFrame = document.createElement('canvas');
fishFrame.width = 240;
fishFrame.height = 192;
const fishContext = fishFrame.getContext('2d');

function drawAnimal(c: CanvasRenderingContext2D, a: Animal, x: number, y: number, w: number, light: number, murk: number) {
  const image = sprite(a.species);
  if (!image?.naturalWidth) return;
  const bird = a.species === 'mallard' || a.species === 'coot';
  const crayfish = a.species === 'crayfish';
  const height = w * image.naturalHeight / image.naturalWidth;
  const direction = a.facing < 0 ? -1 : 1;
  c.save();
  c.translate(x, y - (bird ? height * .46 : 0));
  c.rotate(a.pitch * -direction);
  c.scale(direction * (.28 + Math.abs(a.facing) * .72), 1);
  c.globalAlpha = bird ? .92 : clamp(.49 + light * .33 - a.depth * .15 - murk * .35 + (a.species === 'bullhead' ? .06 : 0), .25, .92);
  if (bird || crayfish || w < 32 || !fishContext) {
    if (bird) {
      c.save();
      c.translate(0, height);
      c.scale(1, -.62);
      c.globalAlpha *= .23;
      c.drawImage(image, -w / 2, -height / 2, w, height);
      c.restore();
    }
    c.drawImage(image, -w / 2, -height / 2, w, height);
  } else {
    const columns = w > 100 ? 14 : 9;
    const frameW = fishFrame.width;
    const frameH = fishFrame.height;
    const spriteH = Math.round(frameW * image.naturalHeight / image.naturalWidth);
    const sway = frameW * (a.resting ? .005 : .018 + Math.hypot(a.vx, a.vy) * .31);
    fishContext.clearRect(0, 0, frameW, frameH);
    for (let i = 0; i < columns; i++) {
      const u = i / columns;
      const left = Math.round(u * frameW);
      const right = Math.round((i + 1) / columns * frameW);
      const shift = Math.round((frameH - spriteH) / 2 + Math.sin(a.phase - u * 4.7) * sway * u ** 2.4);
      const sourceScale = image.naturalWidth / frameW;
      fishContext.drawImage(image, left * sourceScale, 0, (right - left) * sourceScale, image.naturalHeight,
        left, shift, right - left, spriteH);
    }
    const pixelScale = w / frameW;
    c.drawImage(fishFrame, -w / 2, -frameH * pixelScale / 2, w, frameH * pixelScale);
  }
  c.restore();
}

export class PondScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly frame: HTMLElement;
  private readonly context: CanvasRenderingContext2D | null;
  private readonly artwork = texture('palace-pond.webp');
  private readonly wood = texture('willow-root.webp');
  readonly animals = new Animals();
  private width = 0;
  private height = 0;
  private pixelRatio = 1;
  private locations: Hit[] = [];
  private ripples: { x: number; y: number; time: number }[] = [];
  private camera: Camera = { x: .5, y: .5, zoom: 1 };
  private time = 0;
  private lastRender = 0;
  private detail = 1;
  view: View = 'palace';
  following: number | null = null;

  constructor(canvas: HTMLCanvasElement, frame: HTMLElement) {
    this.canvas = canvas;
    this.frame = frame;
    this.context = canvas.getContext('2d', { alpha: false });
    for (const a of this.animals.individuals) sprite(a.species);
    for (const a of decorations) sprite(a.species);
  }

  resize() {
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    if (!this.width || !this.height) return;
    this.pixelRatio = Math.min(1.6, window.devicePixelRatio || 1, Math.sqrt(1_100_000 / (this.width * this.height)));
    this.canvas.width = Math.round(this.width * this.pixelRatio);
    this.canvas.height = Math.round(this.height * this.pixelRatio);
    if (!this.lastRender) this.camera = this.target();
  }

  reset() {
    this.animals.reset();
    this.stopFollowing();
    this.lastRender = 0;
    this.time = 0;
  }

  setView(view: View) { this.view = view; this.stopFollowing(); }
  stopFollowing() { this.following = null; }
  follow(species: Specimen, individual?: number) {
    const actor = individual === undefined ? this.animals.individuals.find(a => a.species === species) : this.animals.individuals.find(a => a.id === individual);
    this.following = actor?.id ?? null;
    return actor;
  }

  get tracked() { return this.animals.individuals.find(a => a.id === this.following); }

  private target(): Camera {
    const a = this.tracked;
    const mobile = this.width < this.height * .92;
    if (a) return { x: a.x, y: a.y, zoom: mobile ? 1.67 : 2.02 };
    if (this.view === 'underwater') return { x: mobile ? .66 : .56, y: .542, zoom: 1.51 };
    if (this.view === 'bottom') return { x: .702, y: .823, zoom: mobile ? 1.84 : 2.02 };
    return { x: mobile ? .711 : .5, y: .5, zoom: 1 };
  }

  disturb(x: number, y: number) {
    this.ripples = [...this.ripples.slice(-3), { x, y, time: this.time }];
  }

  hit(x: number, y: number): Sighting | undefined {
    return [...this.locations].reverse().find(p => ((p.x - x) / p.rx) ** 2 + ((p.y - y) / p.ry) ** 2 <= 1);
  }

  render(pond: Pond, time: number, motion: boolean) {
    if (!this.context || !this.width || !this.height) return;
    const began = performance.now();
    const dt = Math.min(.13, Math.max(0, time - this.time));
    if (motion && dt > 0) this.animals.step(dt, pond);
    const target = this.target();
    const amount = motion && this.lastRender ? 1 - Math.exp(-Math.min((began - this.lastRender) / 1000, .15) * 4.15) : 1;
    this.camera.x = step(this.camera.x, target.x, amount);
    this.camera.y = step(this.camera.y, target.y, amount);
    this.camera.zoom = step(this.camera.zoom, target.zoom, amount);
    this.time = time;
    this.lastRender = began;
    this.context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    this.locations = this.paint(this.context, this.width, this.height, pond, this.camera, motion);
    if (Math.abs(target.zoom - this.camera.zoom) < .02 && Math.abs(target.x - this.camera.x) < .009 &&
      Math.abs(target.y - this.camera.y) < .009) this.frame.dataset.camera = this.following === null ? this.view : 'follow';
    if (this.artwork.naturalWidth) this.frame.classList.add('painted');
    const cost = performance.now() - began;
    this.detail = clamp(this.detail + (cost > 13 ? -.06 : .008), .42, 1);
  }

  snapshot(canvas: HTMLCanvasElement, pond: Pond) {
    const context = canvas.getContext('2d');
    if (!context) return;
    this.paint(context, canvas.width, canvas.height, pond, this.camera, false);
  }

  private paint(c: CanvasRenderingContext2D, w: number, h: number, pond: Pond, camera: Camera, ambient: boolean) {
    const narrow = w < h * .91;
    const W = Math.max(w, h * 1.34) * camera.zoom;
    const H = h * camera.zoom;
    const x0 = clamp(w / 2 - camera.x * W, w - W, 0);
    const y0 = clamp(h / 2 - camera.y * H, h - H, 0);
    const sx = (x: number) => x0 + x * W;
    const sy = (y: number) => y0 + y * H;
    const line = sy(surface);
    const outdoor = lightAt(pond.hour, pond.season);
    const light = surfaceLight(pond);
    const murk = 1 - clarity(pond);
    const phase = phaseAt(pond.hour, pond.season);
    const t = this.time;
    const rain = pond.weather === 'rain';
    const locations: Hit[] = [];
    c.fillStyle = '#172d22';
    c.fillRect(0, 0, w, h);
    if (this.artwork.naturalWidth) c.drawImage(this.artwork, x0, y0, W, H);
    const night = phase === 'night';
    const sky = c.createLinearGradient(0, Math.min(0, line - h * .24), 0, Math.max(1, h));
    sky.addColorStop(0, `rgba(7,15,32,${.16 + (1 - outdoor) * .49})`);
    sky.addColorStop(.55, `rgba(13,36,32,${.03 + (1 - outdoor) * .37})`);
    sky.addColorStop(1, `rgba(3,14,12,${.01 + (1 - outdoor) * .22})`);
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    if (pond.season !== 'summer' || rain || pond.weather === 'heat') {
      c.fillStyle = rain ? '#728d962e' : pond.season === 'winter' ? '#9eb6b32c' : pond.season === 'autumn' ? '#a6743e32' : pond.weather === 'heat' ? '#dba85922' : '#a2ad6023';
      c.fillRect(0, 0, w, Math.max(line, 0));
    }
    if (phase === 'dusk' && line > 0) {
      const dusk = c.createLinearGradient(0, 0, 0, Math.max(1, line));
      dusk.addColorStop(0, '#d28a6129');
      dusk.addColorStop(1, '#eab27453');
      c.fillStyle = dusk;
      c.fillRect(0, 0, w, line);
    }
    c.fillStyle = `rgba(100,109,45,${murk * .39})`;
    c.fillRect(0, Math.max(0, line), w, h - Math.max(0, line));
    const depth = c.createLinearGradient(0, Math.min(line, 0), 0, h);
    depth.addColorStop(0, 'rgba(0,30,19,0)');
    depth.addColorStop(1, `rgba(11,26,15,${.14 + murk * .19})`);
    c.fillStyle = depth;
    c.fillRect(0, Math.max(0, line), w, h - Math.max(0, line));

    if (line > -h * .7 && light > .06) {
      for (let j = 0; j < 5; j++) {
        const shift = Math.sin(t * .45 + j) * .014;
        c.save();
        c.translate(sx(.18 + .105 * j + shift), line);
        c.rotate(-.34 - .055 * j);
        c.globalAlpha = (.18 + .07 * Math.cos(j * 3.2)) * light * (1 - murk * .78);
        c.drawImage(shaft, -W * .017, 0, W * (.039 + .007 * (j % 3)), H * .64);
        c.restore();
      }
    }

    // Draw the wake at the same plane as the palace reflection.
    if (line >= 0) {
      for (let j = 0; j < 22; j++) {
        const [u, v, radius, k] = motes[j]!;
        const x = sx(wrap(u + t * .009 * (.5 + k), 1));
        const y = line + (v - .58) * H * .036;
        c.strokeStyle = `rgba(221,227,175,${(.02 + k * .12) * (.4 + outdoor)})`;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + radius * W * .031, y + Math.sin(t * 1.43 + j) * 2, x + radius * W * .065, y);
        c.stroke();
      }
    }

    const count = Math.round((narrow ? 82 : 123) * this.detail);
    for (let i = 0; i < count; i++) {
      const [x, y, z, k] = motes[i]!;
      const px = sx(wrap(x + t * (.002 + z * .003), 1));
      const py = sy(surface + .71 * wrap(y - t * z * .0017, 1));
      const radius = (.55 + z * (1.3 + pond.algae * 2.3)) * camera.zoom ** .45;
      if (py > 0 && py < h && px > 0 && px < w) {
        c.fillStyle = `rgba(201,211,137,${(.11 + light * .15 + pond.algae * .36) * k})`;
        c.beginPath();
        c.arc(px, py, radius, 0, Math.PI * 2);
        c.fill();
      }
      if (rain && line > 0 && k > .50) {
        const dropY = wrap(y * line + t * (140 + z * 70), line);
        c.strokeStyle = '#d1e5d55e';
        c.beginPath();
        c.moveTo(px, dropY);
        c.lineTo(px - 5, dropY + 10 + k * 10);
        c.stroke();
      }
      if (pond.aeration > 0 && z > .77) {
        const bx = sx(.56 + (x - .5) * .075) + Math.sin(t * 3 + y * 20) * 6;
        const by = sy(.29 + .59 * wrap(y - t * (.11 + k * .064), 1));
        c.strokeStyle = '#d4eed497';
        c.beginPath();
        c.arc(bx, by, 2 + k * 4 * camera.zoom ** .3, 0, Math.PI * 2);
        c.stroke();
      }
    }
    this.drawPlants(c, sx, sy, W, H, pond, light, t);

    for (const d of decorations) {
      const x = sx(d.x);
      const y = sy(d.y);
      const size = d.size * W;
      const art = sprite(d.species);
      c.save();
      c.globalAlpha = d.species === 'algae' ? .27 + pond.algae * .55 : .47 + outdoor * .36;
      if (art?.naturalWidth) {
        const dh = size * art.naturalHeight / art.naturalWidth * (d.species === 'lily' ? .61 : 1);
        c.drawImage(art, x - size / 2, y - dh * (d.species === 'lily' ? .55 : .45), size, dh);
      } else if (!art) {
        c.translate(x, y);
        c.scale(size / 115, size / 115);
        drawColonies(c, d.species, t);
      }
      c.restore();
      locations.push({ species: d.species, x, y, rx: Math.max(17, size * .5), ry: Math.max(15, size * .26) });
    }

    const visible = this.animals.individuals.filter(a =>
      (a.species !== 'toad' || pond.season === 'spring' || pond.season === 'summer') &&
      (a.species !== 'roach' || a.id < 5 + pond.fish * 6 || a.id === this.following));
    for (const a of visible) {
      const x = sx(a.x);
      const bird = a.species === 'mallard' || a.species === 'coot';
      const bob = bird ? Math.sin(t * 1.45 + a.id) * 1.2 : 0;
      const y = sy(a.y) + bob;
      const size = W * a.size * (1.08 - a.depth * .23) * (narrow ? .84 : 1);
      if (x + size < 0 || x - size > w || y + size < 0 || y - size > h) continue;
      if (a.id === this.following && ambient) {
        c.strokeStyle = '#e6e9a1bd';
        c.lineWidth = 1.2;
        c.setLineDash([3, 5]);
        c.beginPath();
        c.ellipse(x, y, size * .59 + 8, size * .28 + 7, 0, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
      }
      drawAnimal(c, a, x, y, size, light + (night ? .09 : .16), murk);
      locations.push({ species: a.species, individual: a.id, x, y: y - (bird ? size * .24 : 0),
        rx: Math.max(19, size * .58), ry: Math.max(16, size * .31) });
    }
    if (this.wood.naturalWidth) {
      c.globalAlpha = .63 + outdoor * .22 - murk * .16;
      c.drawImage(this.wood, sx(.46), sy(.655), W * .485, H * .251);
      c.globalAlpha = 1;
    }
    if (ambient) {
      this.ripples = this.ripples.filter(r => timeDistance(t, r.time) < 1.6);
      for (const r of this.ripples) {
        const elapsed = timeDistance(t, r.time);
        c.strokeStyle = `rgba(218,240,191,${.45 * (1 - elapsed / 1.6)})`;
        c.beginPath();
        c.ellipse(r.x, r.y, 3 + elapsed * 52, 2 + elapsed * 25, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
    return locations;
  }

  private drawPlants(c: CanvasRenderingContext2D, sx: (x: number) => number, sy: (y: number) => number,
    w: number, h: number, pond: Pond, light: number, t: number) {
    c.save();
    c.globalAlpha = .35 + light * .52;
    const count = Math.round((12 + 30 * pond.plants) * this.detail);
    for (let i = 0; i < count; i++) {
      const [x, y, z, k] = motes[i]!;
      const pos = (i % 3 === 0 ? .70 + x * .25 : .16 + x * .23);
      const base = sy(.96 - y * .065);
      const vx = sx(pos);
      const length = h * (.045 + z * .152) * (.35 + pond.plants);
      const lean = (Math.sin(t * .91 + i * .38) * .006 + (k - .5) * .06) * w;
      c.strokeStyle = i % 4 === 1 ? kelpTone : i % 2 === 0 ? '#5d7946' : '#899850';
      c.lineWidth = .7 + k * 1.4;
      c.beginPath();
      c.moveTo(vx, base);
      c.quadraticCurveTo(vx + lean * .13, base - length * .56, vx + lean, base - length);
      c.stroke();
      for (let j = 1; j < 6; j++) {
        const f = j / 6;
        const px = vx + lean * f * f;
        const py = base - length * f;
        const span = (1 - f) * length * (.11 + z * .13);
        c.beginPath();
        c.moveTo(px - span, py - span * .77);
        c.quadraticCurveTo(px - span * .25, py - span * .49, px, py);
        c.quadraticCurveTo(px + span * .34, py - span * .62, px + span, py - span * .93);
        c.stroke();
      }
    }
    c.restore();
  }
}

const timeDistance = (now: number, then: number) => Math.max(0, now - then);
