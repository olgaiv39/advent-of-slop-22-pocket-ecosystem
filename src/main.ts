import './style.css';
import { copy, specimens } from './content';
import type { Language } from './content';
import { actionIds, applyAction, clamp, clarity, createPond, lightAt, scenarioIds, stepPond, weatherIds } from './pond';
import type { Action, Pond, Reading, Scenario, Weather } from './pond';
import { paintSpecimen, PondScene } from './scene';
import type { Specimen } from './scene';

const app = document.querySelector<HTMLElement>('#app')!;
const storageKey = 'beneath-the-palace-language';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let lang: Language = 'en';
try { if (localStorage.getItem(storageKey) === 'pl') lang = 'pl'; } catch { /* Local preferences are optional. */ }
const trans = () => copy[lang];
const icons = {
  down: 'M12 4v15m-5-5 5 5 5-5',
  wave: 'M2 9c3-4 6 4 10 0s7 4 10 0M2 15c3-4 6 4 10 0s7 4 10 0',
  leaf: 'M4 20c4-8 9-12 15-15M5 18C2 7 11 2 21 3c1 9-6 16-14 15',
  sun: 'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2m11-7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  drop: 'M12 2C8 8 5 12 5 16a7 7 0 0 0 14 0c0-4-3-8-7-14Z',
  heat: 'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0Zm3-5v8',
  wind: 'M2 8h13a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M5 17h5a2 2 0 1 1-2 2',
  play: 'm9 5 11 7-11 7Z',
  pause: 'M9 5v14m6-14v14',
  reset: 'M4 12a8 8 0 1 1 2.4 5.7M4 6v6h6',
  close: 'm6 6 12 12M18 6 6 18',
  arrow: 'M4 12h15m-5-5 5 5-5 5',
  eye: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Z M14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  bubbles: 'M12 15a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM21 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M20 17h.01',
};
type Icon = keyof typeof icons;
const icon = (id: Icon) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`;
const weatherIcons: Record<Weather, Icon> = { clear: 'sun', rain: 'drop', heat: 'heat' };
const actionIcons: Record<Action, Icon> = { runoff: 'drop', aerate: 'wind', plant: 'leaf' };
const playbackSpeeds = [1, 8, 24] as const;
let speed: (typeof playbackSpeeds)[number] = 1;
let pond = createPond('morning');
let history: Reading[] = [reading(pond)];
let paused = reduced.matches;
let lastSampleHour = pond.hour;
let elapsedVisual = 0;
let lastPaint = 0;
let lastReadout = 0;
let pendingHours = 0;
let timeWas = 0;
let scene: PondScene;
let observer: ResizeObserver | undefined;
let chartObserver: ResizeObserver | undefined;
let dialogReturn: HTMLElement | null = null;
type Note = { key: 'started' | 'weatherChanged' | 'addedRunoff' | 'aerated' | 'planted' | 'sampled'; hour: number; detail?: Scenario | Weather; reading?: Reading; clarity?: number };
let notes: Note[] = [{ key: 'started', hour: pond.hour, detail: pond.scenario }];

function byId<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}

function reading(state: Pond): Reading {
  return { hour: state.hour, oxygen: state.oxygen, algae: state.algae, temperature: state.temperature };
}

function number(value: number, precision: number) {
  return value.toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-GB', { minimumFractionDigits: precision, maximumFractionDigits: precision });
}

function clock(hour: number) {
  const minutes = Math.floor(hour % 24 * 60 + .00001);
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function day(hour: number) {
  return `${trans().day} ${Math.floor(hour / 24) + 1}`;
}

function render() {
  const t = trans();
  document.documentElement.lang = lang;
  const guideCards = Object.entries(specimens).map(([id, entry]) => {
    const [name, zone] = entry[lang];
    return `<button class="species" data-specimen="${id}" type="button"><canvas width="188" height="96" data-portrait="${id}" aria-hidden="true"></canvas><span class="zone">${zone}</span><strong>${name}</strong>${entry.latin ? `<em>${entry.latin}</em>` : ''}</button>`;
  }).join('');
  app.innerHTML = `
    <header class="masthead">
      <a class="wordmark" href="#top">${icon('wave')} <span>Beneath the Palace</span></a>
      <nav class="tabs" aria-label="${t.life}">
        <a href="#field-guide">${t.index}</a>
        <button id="language" type="button" lang="${lang === 'en' ? 'pl' : 'en'}" aria-label="${lang === 'en' ? 'Po polsku' : 'In English'}">${lang === 'en' ? 'PL' : 'EN'}</button>
      </nav>
    </header>
    <section class="scene" id="top" aria-label="${t.sceneLabel}">
      <img class="scene-art" src="./art/palace-pond.webp" width="1536" height="1024" alt=""><div class="conditions" aria-hidden="true"></div>
      <canvas id="pond-art" class="pond-art" aria-hidden="true"></canvas>
      <div class="scene-shade" aria-hidden="true"></div>
      <div class="hero-copy">
        <p class="eyebrow hero-location"><i></i>${t.location}</p>
        <h1>${t.title1}<br><em>${t.title2}</em></h1>
        <p class="subtitle" lang="${lang === 'en' ? 'pl' : 'en'}">${t.subtitle}</p>
        <p class="tagline">${t.tagline}</p>
        <p class="hero-intro">${t.intro}</p>
        <a class="dive button" href="#keeper">${t.dive}${icon('down')}</a>
      </div>
      <div class="depth-marker" aria-hidden="true"><span>${t.waterline}</span><i></i></div>
      <button class="scene-specimen" data-specimen="carp" type="button">${icon('eye')} ${specimens.carp[lang][0]}</button>
      <div class="scene-clock"><span id="scene-weather">${icon('sun')}</span><div><span class="eyebrow" id="scene-day"></span><strong id="scene-time"></strong></div></div>
    </section>
    <div class="water-bar" aria-label="${t.readings}">
      ${([
        ['oxygen', 'bubbles', t.oxygen, 'mg/L'],
        ['clarity', 'eye', t.clarity, '%'],
        ['temperature', 'heat', t.temperature, '°C'],
        ['algae', 'leaf', t.algae, '%'],
      ] as const).map(([id, mark, label, unit]) => `<div class="water-reading">${icon(mark)}<div><span>${label}</span><strong id="value-${id}"></strong> <small>${unit}</small></div></div>`).join('')}
    </div>
    <div class="editorial">
      <section id="keeper" class="keeper" aria-label="${t.mobileLabel}">
        <div class="section-title"><h2>${t.controls}</h2><p>${t.introControls}</p></div>
        <div class="keeper-grid">
          <div class="control-column">
            <label class="eyebrow" for="scenario">${t.experiment}</label>
            <select id="scenario">${scenarioIds.map(key => `<option value="${key}">${t[key]}</option>`).join('')}</select>
            <fieldset>
              <legend class="eyebrow">${t.climate}</legend>
              <div class="weather-options">${weatherIds.map(key => `<button data-weather="${key}" type="button" aria-pressed="false">${icon(weatherIcons[key])}${t[key]}</button>`).join('')}</div>
            </fieldset>
            <fieldset>
              <legend class="eyebrow">${t.edit}</legend>
              <div class="action-list">${actionIds.map(key => `<button data-action="${key}" type="button">${icon(actionIcons[key])}<span><strong>${t[`${key}Action`]}</strong><small>${t[`${key}Detail`]}</small></span>${icon('arrow')}</button>`).join('')}</div>
            </fieldset>
          </div>
          <div class="observation">
            <div class="observation-head">
              <div><p class="eyebrow">${t.readings}</p><h3 id="pond-mood"></h3></div>
              <span id="oxygen-dot" aria-hidden="true"></span>
            </div>
            <p id="pond-insight"></p>
            <figure class="trace">
              <figcaption class="eyebrow">${t.chart} <span>mg/L</span></figcaption>
              <canvas aria-hidden="true" id="oxygen-trace"></canvas>
              <p class="trace-axis"><span id="axis-start"></span><span id="axis-end"></span></p>
            </figure>
            <div class="time-controls">
              <button type="button" id="pause"></button>
              <div class="speeds" role="group" aria-label="${t.rates}">${playbackSpeeds.map(value => `<button data-speed="${value}" aria-pressed="false" type="button">${value}×</button>`).join('')}</div>
              <button type="button" id="reset" aria-label="${t.reset}">${icon('reset')} <span>${t.reset}</span></button>
            </div>
          </div>
        </div>
      </section>
      <section class="ledger" aria-labelledby="notes-label">
        <div class="ledger-heading"><h2 id="notes-label">${t.notebook}</h2><button class="button secondary" id="sample" type="button">${icon('drop')} ${t.sample}</button></div>
        <div class="announcement" id="announce" role="status"></div>
        <ol id="notes"></ol>
      </section>
      <section class="guide" id="field-guide">
        <div class="section-title"><h2>${t.index}</h2><p>${t.introGuide}</p></div>
        <div class="species-grid">${guideCards}</div>
      </section>
      <footer>
        <details id="sources"><summary>${t.method}</summary>
          <p>${t.model} ${t.local}</p>
          <ul>
            <li><a href="https://www.lazienki-krolewskie.pl/en/aktualnosci/ochrona-ekosystemow-wodnych-w-lazienkach-krolewskich">${t.museum}</a></li>
            <li><a href="https://www.lazienki-krolewskie.pl/public/upload/download/MAPA%20WODNA2.pdf">${t.map}</a></li>
            <li><a href="https://www.usgs.gov/water-science-school/science/dissolved-oxygen-and-water">${t.evidence}</a></li>
            <li><a href="https://www.epa.gov/caddis/nutrients">${t.nutrients}</a></li>
            <li><a href="https://www.wildlifetrusts.org/wildlife-explorer/freshwater-fish/roach">${specimens.roach[lang][0]} · The Wildlife Trusts</a></li>
            <li><a href="https://www.iucngisd.org/gisd/speciesname/Faxonius%2Blimosus">${specimens.crayfish[lang][0]} · IUCN</a></li>
          </ul>
        </details>
        <p>${t.credits}</p>
      </footer>
    </div>
    <dialog id="specimen-dialog" aria-labelledby="specimen-title">
      <button type="button" id="close-specimen" class="dialog-close" aria-label="${t.close}">${icon('close')}</button>
      <div class="portrait-frame"><canvas id="large-portrait" width="360" height="190" aria-hidden="true"></canvas></div>
      <div class="entry"><p class="eyebrow" id="specimen-zone"></p><h2 id="specimen-title"></h2><em id="specimen-latin"></em><p id="specimen-description"></p></div>
    </dialog>`;

  observer?.disconnect();
  chartObserver?.disconnect();
  scene = new PondScene(byId<HTMLCanvasElement>('pond-art'), byId('top'));
  scene.resize();
  observer = new ResizeObserver(() => { scene.resize(); scene.render(pond, elapsedVisual, !reduced.matches); });
  observer.observe(byId('top'));
  chartObserver = new ResizeObserver(paintHistory);
  chartObserver.observe(byId('oxygen-trace'));

  for (const canvas of app.querySelectorAll<HTMLCanvasElement>('[data-portrait]')) {
    paintSpecimen(canvas, canvas.dataset.portrait as Specimen);
  }
  byId('language').addEventListener('click', () => {
    lang = lang === 'en' ? 'pl' : 'en';
    try { localStorage.setItem(storageKey, lang); } catch { /* Local preferences are optional. */ }
    render();
    byId('language').focus({ preventScroll: true });
  });
  byId<HTMLSelectElement>('scenario').addEventListener('change', event => reset((event.target as HTMLSelectElement).value as Scenario));
  byId('pause').addEventListener('click', () => { paused = !paused; updateReadings(); });
  byId('reset').addEventListener('click', () => reset(pond.scenario));
  byId('sample').addEventListener('click', () => addNote({ key: 'sampled', hour: pond.hour, reading: reading(pond), clarity: clarity(pond) }));
  document.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach(button => button.addEventListener('click', () => {
    const weather = button.dataset.weather as Weather;
    if (pond.weather === weather) return;
    pond.weather = weather;
    addNote({ key: 'weatherChanged', hour: pond.hour, detail: weather });
    updateReadings();
  }));
  document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => button.addEventListener('click', () => {
    const action = button.dataset.action as Action;
    applyAction(pond, action);
    const key = action === 'runoff' ? 'addedRunoff' : action === 'aerate' ? 'aerated' : 'planted';
    addNote({ key, hour: pond.hour });
    updateReadings();
  }));
  document.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach(button => button.addEventListener('click', () => {
    speed = Number(button.dataset.speed) as typeof speed;
    updateReadings();
  }));
  document.querySelectorAll<HTMLButtonElement>('[data-specimen]').forEach(button => {
    button.addEventListener('click', () => openSpecimen(button.dataset.specimen as Specimen, button));
  });
  byId('pond-art').addEventListener('click', event => {
    const bounds = byId('pond-art').getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const specimen = scene.hit(x, y);
    if (specimen) openSpecimen(specimen, document.querySelector<HTMLElement>('.scene-specimen'));
    else if (!paused && !reduced.matches) scene.disturb(x, y);
  });
  const dialog = byId<HTMLDialogElement>('specimen-dialog');
  byId('close-specimen').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { dialogReturn?.focus({ preventScroll: true }); dialogReturn = null; });
  byId<HTMLSelectElement>('scenario').value = pond.scenario;
  updateReadings();
  renderNotes();
  scene.render(pond, elapsedVisual, !reduced.matches);
}

function openSpecimen(id: Specimen, trigger: HTMLElement | null) {
  const entry = specimens[id];
  const [name, zone, description] = entry[lang];
  byId('specimen-zone').textContent = zone;
  byId('specimen-title').textContent = name;
  byId('specimen-latin').textContent = entry.latin ?? '';
  byId('specimen-description').textContent = description;
  paintSpecimen(byId<HTMLCanvasElement>('large-portrait'), id);
  dialogReturn = trigger;
  byId<HTMLDialogElement>('specimen-dialog').showModal();
  byId('close-specimen').focus();
}

function reset(scenario: Scenario) {
  pond = createPond(scenario);
  history = [reading(pond)];
  lastSampleHour = pond.hour;
  pendingHours = 0;
  elapsedVisual = 0;
  notes = [];
  addNote({ key: 'started', hour: pond.hour, detail: scenario });
  updateReadings();
}

function addNote(note: Note) {
  notes = [note, ...notes].slice(0, 6);
  byId('announce').textContent = `${trans()[note.key]}${note.detail ? ` · ${trans()[note.detail]}` : ''}`;
  renderNotes();
}

function renderNotes() {
  const t = trans();
  byId('notes').innerHTML = notes.map(note => `<li><time>${day(note.hour)} · ${clock(note.hour)}</time><strong>${t[note.key]}${note.detail ? ` · ${t[note.detail]}` : ''}</strong>${note.reading ? `<span>${number(note.reading.oxygen, 1)} mg/L · ${number(note.reading.temperature, 1)} °C · ${t.clarity} ${Math.round((note.clarity ?? 0) * 100)}%</span>` : ''}</li>`).join('');
}

function updateReadings() {
  const t = trans();
  const values = { oxygen: number(pond.oxygen, 1), clarity: String(Math.round(100 * clarity(pond))), temperature: number(pond.temperature, 1), algae: String(Math.round(100 * pond.algae)) };
  Object.entries(values).forEach(([id, value]) => { byId(`value-${id}`).textContent = value; });
  byId('scene-day').textContent = day(pond.hour);
  byId('scene-time').textContent = clock(pond.hour);
  const sceneWeather = byId('scene-weather');
  const weatherIcon = pond.weather === 'clear' && lightAt(pond.hour) === 0 ? 'wave' : weatherIcons[pond.weather];
  if (sceneWeather.dataset.icon !== weatherIcon) {
    sceneWeather.dataset.icon = weatherIcon;
    sceneWeather.innerHTML = icon(weatherIcon);
  }
  sceneWeather.setAttribute('aria-label', t[pond.weather]);
  const mood = pond.oxygen < 5 ? [t.low, t.stressNote] : pond.algae > .39 ? [t.bloom, t.bloomNote] : pond.sediment > .30 ? [t.murky, t.murkyNote] : [t.calm, t.calmNote];
  byId('pond-mood').textContent = mood[0]!;
  byId('pond-insight').textContent = mood[1]!;
  byId('oxygen-dot').classList.toggle('stress', pond.oxygen < 5);
  const pause = byId('pause');
  if (pause.dataset.paused !== String(paused)) {
    pause.dataset.paused = String(paused);
    pause.innerHTML = `${icon(paused ? 'play' : 'pause')} <span>${paused ? t.play : t.pause}</span>`;
  }
  for (const button of app.querySelectorAll<HTMLButtonElement>('[data-weather], [data-speed]')) {
    button.setAttribute('aria-pressed', String(button.dataset.weather === pond.weather || Number(button.dataset.speed) === speed));
  }
  const aerator = app.querySelector<HTMLButtonElement>('[data-action="aerate"]')!;
  aerator.classList.toggle('in-progress', pond.aeration > 0);
  aerator.setAttribute('aria-pressed', String(pond.aeration > 0));
  const plant = app.querySelector<HTMLButtonElement>('[data-action="plant"]')!;
  plant.disabled = pond.plants >= .999;
  paintHistory();
}

function paintHistory() {
  const canvas = byId<HTMLCanvasElement>('oxygen-trace');
  const context = canvas.getContext('2d');
  if (!context) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(2, devicePixelRatio);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const start = history[0]?.hour ?? pond.hour;
  const end = Math.max(start + 12, pond.hour);
  const plotWidth = w - 34;
  const y = (value: number) => h - 10 - clamp(value / 12) * (h - 22);
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, w, h);
  context.font = '11px ui-monospace, monospace';
  for (const value of [0, 5, 10]) {
    context.strokeStyle = value === 5 ? '#d0a57070' : '#89947832';
    context.setLineDash(value === 5 ? [3, 5] : []);
    context.beginPath();
    context.moveTo(23, y(value));
    context.lineTo(w - 6, y(value));
    context.stroke();
    context.fillStyle = '#b2bdab';
    context.fillText(String(value), 1, y(value) + 3);
  }
  context.setLineDash([]);
  context.strokeStyle = '#b8cc91';
  context.lineWidth = 2;
  context.beginPath();
  const points = [...history, reading(pond)];
  points.forEach((value, i) => {
    const x = 25 + (value.hour - start) / (end - start) * plotWidth;
    if (i === 0) context.moveTo(x, y(value.oxygen));
    else context.lineTo(x, y(value.oxygen));
  });
  context.stroke();
  context.fillStyle = '#daeaac';
  context.beginPath();
  context.arc(25 + (pond.hour - start) / (end - start) * plotWidth, y(pond.oxygen), 3.5, 0, 7);
  context.fill();
  byId('axis-start').textContent = `${day(start)} · ${clock(start)}`;
  byId('axis-end').textContent = `${day(end)} · ${clock(end)}`;
}

function animate(time: number) {
  const elapsed = Math.min(.25, (time - (timeWas || time)) / 1000);
  timeWas = time;
  if (!document.hidden && !paused) {
    elapsedVisual += elapsed;
    pendingHours += elapsed * .26 * speed;
    while (pendingHours >= .05) {
      stepPond(pond, .05);
      pendingHours -= .05;
    }
    if (pond.hour - lastSampleHour >= .65) {
      history = [...history, reading(pond)].slice(-130);
      lastSampleHour = pond.hour;
    }
  }
  if (!document.hidden && time - lastPaint > (reduced.matches ? 220 : 33)) {
    scene.render(pond, elapsedVisual, !reduced.matches);
    lastPaint = time;
  }
  if (time - lastReadout > 360 && !document.hidden) {
    updateReadings();
    lastReadout = time;
  }
  requestAnimationFrame(animate);
}

render();
requestAnimationFrame(animate);
