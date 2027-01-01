import './style.css';
import { copy, exhibit } from './content';
import type { Language } from './content';
import { actionIds, applyAction, clamp, clarity, createPond, lightAt, phaseAt, pondStepHours, scenarioIds, seasonIds, stepPond, surfaceLight, weatherIds } from './pond';
import type { Action, Pond, Reading, Scenario, Season, Weather } from './pond';
import { paintSpecimen, PondScene, viewIds } from './scene';
import type { Sighting, View } from './scene';
import { speciesName, survey, wildlife } from './wildlife';
import type { Specimen } from './wildlife';
import { bindGuide, discover, discoveries, guideMarkup, updateDiscoveries } from './guide';
import { Ambience } from './ambience';
import { PondPlayback } from './playback';
import { savePostcard } from './postcard';

const app = document.querySelector<HTMLElement>('#app')!;
const storageKey = 'beneath-the-palace-language';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let lang: Language = 'en';
try { if (localStorage.getItem(storageKey) === 'pl') lang = 'pl'; } catch { /* Local preferences are optional. */ }
const trans = () => copy[lang];
const locale = () => exhibit[lang];
const sound = new Ambience();
const saved = (key: string) => {
  try { return localStorage.getItem('beneath-' + key); } catch { return null; }
};
function storePreference(key: string, value: string) {
  try { localStorage.setItem('beneath-' + key, value); } catch { /* Preferences are optional. */ }
}
let observing = false;
let currentSighting: Sighting | null = null;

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
  sound: 'M3 9h4l5-4v14l-5-4H3Zm13 0a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3Zm13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  moon: 'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z',
  bubbles: 'M12 15a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM21 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M20 17h.01',
};
type Icon = keyof typeof icons;
const icon = (id: Icon) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`;
const weatherIcons: Record<Weather, Icon> = { clear: 'sun', rain: 'drop', heat: 'heat' };
const actionIcons: Record<Action, Icon> = { runoff: 'drop', aerate: 'wind', plant: 'leaf' };
const playbackSpeeds = [1, 8, 24] as const;
let speed: (typeof playbackSpeeds)[number] = playbackSpeeds.find(rate => String(rate) === saved('speed')) ?? 1;
const lastSeason = seasonIds.find(season => season === saved('season'));
let pond = createPond('morning', lastSeason);
let history: Reading[] = [reading(pond)];
let paused = reduced.matches;
let lastSampleHour = pond.hour;
let elapsedVisual = 0;
let lastPaint = 0;
let lastReadout = 0;
const playback = new PondPlayback();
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
  const x = locale();
  const previous = scene;
  app.innerHTML = `
    <header class="masthead">
      <a class="wordmark" href="#top" aria-label="${t.title1} ${t.title2}">${icon('wave')}
        <span class="wordmark-full">${t.title1} ${t.title2}</span>
        ${lang === 'pl' ? '<span class="wordmark-short" aria-hidden="true">Łazienki</span>' : ''}</a>
      <nav class="tabs" aria-label="${t.life}">
        <a href="#field-guide">${t.index}</a>
        <button id="language" type="button" lang="${lang === 'en' ? 'pl' : 'en'}" aria-label="${lang === 'en' ? 'Po polsku' : 'In English'}">${lang === 'en' ? 'PL' : 'EN'}</button>
      </nav>
    </header>
    <section class="scene" id="top" aria-label="${t.sceneLabel}">
      <img class="scene-art" src="./art/palace-pond.webp" width="1536" height="1024" alt="">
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
      <button class="scene-specimen" id="find-bullhead" type="button">${icon('eye')} ${x.signature}</button>
      <div class="camera-caption" id="camera-caption" hidden><span id="camera-caption-text"></span> <button class="text-button" type="button" id="scene-dusk">${x.nextDusk}</button></div>
      <div id="follow-banner" class="follow-banner" hidden>
        <span id="follow-caption"></span><button type="button" class="button secondary" id="stop-follow">${x.stopFollow}</button>
      </div>
      <div class="scene-clock"><span id="scene-weather">${icon('sun')}</span><div><span class="eyebrow" id="scene-day"></span><strong id="scene-time"></strong></div></div>
    </section>
    <div class="scene-console" aria-label="${x.camera}">
      <div role="group" class="view-switch" aria-label="${x.camera}">
        ${viewIds.map(view => `<button type="button" data-view="${view}" aria-pressed="false">${x[view]}</button>`).join('')}
      </div>
      <div class="view-switch scene-actions">
        <button type="button" id="observe" aria-pressed="false">${icon('eye')} <span>${x.observe}</span></button>
        <button type="button" id="sound" aria-label="${x.sound}" aria-pressed="false">${icon('sound')} <span>${x.sound}</span></button>
        <button type="button" id="postcard">${icon('camera')} <span>${x.postcard}</span></button>
      </div>
    </div>
    <div class="announcement" id="scene-notice" role="status"></div>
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
        <div class="section-title"><h2>${t.controls}</h2><p>${t.introControls} ${x.readingNote}</p></div>
        <div class="keeper-grid">
          <div class="control-column">
            <label class="eyebrow" for="scenario">${t.experiment}</label>
            <select id="scenario">${scenarioIds.map(key => `<option value="${key}">${t[key]}</option>`).join('')}</select>
            <label class="eyebrow season-label" for="season">${x.season}</label>
            <select id="season">${seasonIds.map(key => `<option value="${key}">${x[key]}</option>`).join('')}</select>
            <fieldset>
              <legend class="eyebrow">${t.climate}</legend>
              <div class="weather-options">${weatherIds.map(key => `<button data-weather="${key}" type="button" aria-pressed="false">${icon(weatherIcons[key])}${t[key]}</button>`).join('')}</div>
            </fieldset>
            <fieldset class="ranges">
              <label for="shade"><span>${x.shade}</span><output id="shade-value"></output></label>
              <input id="shade" type="range" min="0" max="90" value="18">
              <label for="plant-cover"><span>${x.coverage}</span><output id="plant-cover-value"></output></label>
              <input id="plant-cover" type="range" min="0" max="100">
              <p id="actual-cover"></p>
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
            <p id="pond-insight"></p><p class="effect-note" id="effect-note"></p>
            <dl class="drivers">
              ${([['light', t.light], ['nutrients', x.nutrientLevel], ['detritus', x.detritus], ['activity', x.activity]] as const).map(([id, label]) => `<div><dt>${label}</dt><dd id="driver-${id}"></dd></div>`).join('')}
            </dl>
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
            <div class="restore-row">
              <button type="button" class="text-button" id="baseline">${x.baseline}</button>
              <button type="button" class="text-button" id="dusk">${x.nextDusk}</button>
            </div>
          </div>
        </div>
      </section>
      <section class="ledger" aria-labelledby="notes-label">
        <div class="ledger-heading"><h2 id="notes-label">${t.notebook}</h2><button class="button secondary" id="sample" type="button">${icon('drop')} ${t.sample}</button></div>
        <div class="announcement" id="announce" role="status"></div>
        <ol id="notes"></ol>
      </section>
      ${guideMarkup(lang)}
      <footer>
        <details id="sources"><summary>${t.method}</summary>
          <p>${t.model} ${t.local}</p>
          <ul>
            <li><a href="https://www.lazienki-krolewskie.pl/en/aktualnosci/ochrona-ekosystemow-wodnych-w-lazienkach-krolewskich">${t.museum}</a></li>
            <li><a href="https://www.lazienki-krolewskie.pl/public/upload/download/MAPA%20WODNA2.pdf">${t.map}</a></li>
            <li><a href="https://www.usgs.gov/water-science-school/science/dissolved-oxygen-and-water">${t.evidence}</a></li>
            <li><a href="https://www.epa.gov/caddis/nutrients">${t.nutrients}</a></li>
            <li><a href="${survey}#page=62">BioBlitz 2025 · 62–65</a></li>
          </ul>
        </details>
        <p>${t.credits}</p>
      </footer>
    </div>
    <dialog id="specimen-dialog" aria-labelledby="specimen-title">
      <button type="button" id="close-specimen" class="dialog-close" aria-label="${t.close}">${icon('close')}</button>
      <div class="portrait-frame"><canvas id="large-portrait" width="360" height="190" aria-hidden="true"></canvas></div>
      <div class="entry">
        <p class="eyebrow" id="specimen-zone"></p><h2 id="specimen-title"></h2>
        <p class="bilingual-name"><span id="specimen-alt"></span> · <em id="specimen-latin"></em></p>
        <button type="button" class="button secondary" id="follow">${icon('eye')} ${x.follow}</button>
        <dl id="specimen-facts"></dl>
        <p class="eyebrow">${x.references}</p><ul id="specimen-sources"></ul>
      </div>
    </dialog>`;

  observer?.disconnect();
  chartObserver?.disconnect();
  scene = new PondScene(byId<HTMLCanvasElement>('pond-art'), byId('top'));
  if (previous) {
    scene.view = previous.view;
    scene.following = previous.following;
    scene.animals.individuals.splice(0, scene.animals.individuals.length, ...previous.animals.individuals);
  }
  scene.resize();
  observer = new ResizeObserver(() => { scene.resize(); scene.render(pond, elapsedVisual, !reduced.matches); });
  observer.observe(byId('top'));
  chartObserver = new ResizeObserver(paintHistory);
  chartObserver.observe(byId('oxygen-trace'));

  for (const canvas of app.querySelectorAll<HTMLCanvasElement>('[data-portrait]')) {
    paintSpecimen(canvas, canvas.dataset.portrait as Specimen);
  }
  bindGuide(lang);
  byId('observe').addEventListener('click', () => setObservation(!observing));
  byId('sound').addEventListener('click', async () => {
    try { await sound.toggle(); }
    catch { showNotice(locale().soundError); }
    updateSceneControls();
  });
  byId('postcard').addEventListener('click', async () => {
    const button = byId<HTMLButtonElement>('postcard');
    button.disabled = true;
    try {
      await savePostcard(scene, pond, lang, discoveries, clock(pond.hour));
      showNotice(locale().postcardReady);
    } catch { showNotice(locale().postcardError); }
    finally { button.disabled = false; }
  });
  app.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(button => button.addEventListener('click', () => {
    scene.setView(button.dataset.view as View);
    updateSceneControls();
  }));
  byId('find-bullhead').addEventListener('click', () => {
    scene.setView('bottom');
    updateSceneControls();
    app.querySelector<HTMLButtonElement>('[data-view="bottom"]')?.focus({ preventScroll: true });
  });
  byId('stop-follow').addEventListener('click', () => {
    scene.stopFollowing();
    updateSceneControls();
    app.querySelector<HTMLButtonElement>(`[data-view="${scene.view}"]`)?.focus({ preventScroll: true });
  });
  byId('follow').addEventListener('click', () => {
    if (!currentSighting) return;
    scene.follow(currentSighting.species, currentSighting.individual);
    const dialog = byId<HTMLDialogElement>('specimen-dialog');
    dialog.close();
    dialogReturn = byId('stop-follow');
    updateSceneControls();
    byId('top').scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' });
  });
  const season = byId<HTMLSelectElement>('season');
  season.value = pond.season;
  season.addEventListener('change', () => {
    const value = season.value as Season;
    changePond(() => {
      pond.season = value;
      byId<HTMLSelectElement>('season').value = value;
      storePreference('season', value);
      if (scene.tracked?.species === 'toad' && (value === 'autumn' || value === 'winter')) scene.stopFollowing();
      setEffect('seasonNote');
    });
  });
  const shade = byId<HTMLInputElement>('shade');
  shade.addEventListener('input', () => {
    const value = Number(shade.value) / 100;
    changePond(() => {
      pond.shade = value;
      setEffect('shadeNote');
    });
  });
  const plants = byId<HTMLInputElement>('plant-cover');
  plants.addEventListener('input', () => {
    const value = Number(plants.value) / 100;
    changePond(() => {
      pond.plantTarget = value;
      setEffect('coverNote');
    });
  });
  byId('baseline').addEventListener('click', () => reset('morning', true));
  byId('dusk').addEventListener('click', advanceToDusk);
  byId('scene-dusk').addEventListener('click', advanceToDusk);
  byId('language').addEventListener('click', () => {
    lang = lang === 'en' ? 'pl' : 'en';
    try { localStorage.setItem(storageKey, lang); } catch { /* Local preferences are optional. */ }
    render();
    byId('language').focus({ preventScroll: true });
  });
  byId<HTMLSelectElement>('scenario').addEventListener('change', event => reset((event.target as HTMLSelectElement).value as Scenario));
  byId('pause').addEventListener('click', () => {
    const now = performance.now();
    advancePlayback(now);
    paused = !paused;
    synchronizePlayback(now);
    updateReadings();
  });
  byId('reset').addEventListener('click', () => reset(pond.scenario));
  byId('sample').addEventListener('click', () => changePond(() =>
    addNote({ key: 'sampled', hour: pond.hour, reading: reading(pond), clarity: clarity(pond) })));
  document.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach(button => button.addEventListener('click', () => {
    const weather = button.dataset.weather as Weather;
    changePond(() => {
      if (pond.weather === weather) return;
      pond.weather = weather;
      addNote({ key: 'weatherChanged', hour: pond.hour, detail: weather });
    });
  }));
  document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => button.addEventListener('click', () => {
    const action = button.dataset.action as Action;
    changePond(() => {
      applyAction(pond, action);
      if (action === 'plant') setEffect('coverNote');
      const key = action === 'runoff' ? 'addedRunoff' : action === 'aerate' ? 'aerated' : 'planted';
      addNote({ key, hour: pond.hour });
    });
  }));
  document.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach(button => button.addEventListener('click', () => {
    advancePlayback(performance.now());
    speed = Number(button.dataset.speed) as typeof speed;
    storePreference('speed', String(speed));
    updateReadings();
  }));
  document.querySelectorAll<HTMLButtonElement>('[data-specimen]').forEach(button => {
    button.addEventListener('click', () => openSpecimen({ species: button.dataset.specimen as Specimen }, button));
  });
  byId('pond-art').addEventListener('click', event => {
    const bounds = byId('pond-art').getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const specimen = scene.hit(x, y);
    if (specimen) openSpecimen(specimen, app.querySelector<HTMLButtonElement>(`[data-view="${scene.view}"]`));
    else if (!paused && !reduced.matches) scene.disturb(x, y);
  });
  const dialog = byId<HTMLDialogElement>('specimen-dialog');
  byId('close-specimen').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { dialogReturn?.focus({ preventScroll: true }); dialogReturn = null; });
  byId<HTMLSelectElement>('scenario').value = pond.scenario;
  updateReadings();
  renderNotes();
  updateSceneControls();
  scene.render(pond, elapsedVisual, !reduced.matches);
}

type Effect = 'seasonNote' | 'shadeNote' | 'coverNote' | 'duskNote';
let effect: Effect | null = null;

function showNotice(message: string) {
  const box = byId('scene-notice');
  box.textContent = message;
  box.classList.add('toast');
  setTimeout(() => { if (box.textContent === message) box.classList.remove('toast'); }, 3300);
}

function setEffect(value: Effect) {
  effect = value;
  byId('effect-note').textContent = locale()[value];
}

function setObservation(value: boolean) {
  observing = value;
  document.body.classList.toggle('observing', observing);
  updateSceneControls();
  if (observing) window.scrollTo({ top: 0, behavior: 'instant' });
  scene.resize();
  byId('observe').focus({ preventScroll: true });
}

function updateSceneControls() {
  const x = locale();
  document.body.classList.toggle('observing', observing);
  const a = scene.tracked;
  const close = scene.view !== 'palace' || Boolean(a);
  byId('top').classList.toggle('is-close', close);
  byId('follow-banner').hidden = !a;
  const banner = byId('follow-caption');
  banner.textContent = a ? `${x.following} · ${speciesName(a.species, lang)} · ${a.resting ? x.resting : a.foraging ? x.foraging : x.swimming}` : '';
  byId('camera-caption').hidden = !close || Boolean(a);
  byId('camera-caption-text').textContent = scene.view === 'bottom' ? x.bottomHint : x.explorerHint;
  const dusk = phaseAt(pond.hour, pond.season) === 'dusk';
  byId<HTMLButtonElement>('dusk').disabled = dusk;
  byId<HTMLButtonElement>('scene-dusk').disabled = dusk;
  byId('scene-dusk').hidden = scene.view !== 'bottom';
  app.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === scene.view && !a)));
  const observe = byId('observe');
  const label = observing ? x.exitObserve : x.observe;
  if (observe.dataset.label !== label) {
    observe.dataset.label = label;
    observe.querySelector('span')!.textContent = label;
    observe.setAttribute('aria-pressed', String(observing));
  }
  const audio = byId('sound');
  audio.setAttribute('aria-pressed', String(sound.active));
  audio.title = sound.active ? x.soundOn : x.soundOff;
}

function openSpecimen(sighting: Sighting, trigger: HTMLElement | null) {
  const id = sighting.species;
  const entry = wildlife[id];
  const [name, ...facts] = entry[lang];
  const x = locale();
  discover(id);
  updateDiscoveries(lang);
  currentSighting = sighting;
  byId('specimen-zone').textContent = `${x[entry.group]} · ${entry.park ? x.documented : x.representative}`;
  byId('specimen-title').textContent = name;
  const alt = byId('specimen-alt');
  alt.lang = lang === 'en' ? 'pl' : 'en';
  alt.textContent = entry[lang === 'en' ? 'pl' : 'en'][0];
  byId('specimen-latin').textContent = entry.latin;
  byId('specimen-facts').innerHTML = [x.habitat, x.diet, x.behavior, x.role, x.status]
    .map((label, i) => `<div><dt>${label}</dt><dd>${facts[i] ?? ''}</dd></div>`).join('');
  byId('specimen-sources').innerHTML = entry.sources.map(([label, url]) =>
    `<li><a href="${url}">${label.startsWith('BioBlitz') && lang === 'pl' ? 'BioBlitz 2025 · s. 62–65' : label}</a></li>`).join('');
  const follow = byId<HTMLButtonElement>('follow');
  const seasonal = id === 'toad' && (pond.season === 'autumn' || pond.season === 'winter');
  follow.hidden = !scene.animals.individuals.some(a => a.species === id) || seasonal;
  paintSpecimen(byId<HTMLCanvasElement>('large-portrait'), id);
  dialogReturn = trigger;
  const dialog = byId<HTMLDialogElement>('specimen-dialog');
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  byId('close-specimen').focus();
}

function reset(scenario: Scenario, baseline = false) {
  const season = baseline ? 'summer' : pond.season;
  pond = createPond(scenario, season);
  storePreference('season', season);
  history = [reading(pond)];
  lastSampleHour = pond.hour;
  playback.reset();
  synchronizePlayback(performance.now());
  elapsedVisual = 0;
  effect = null;
  scene.reset();
  byId<HTMLSelectElement>('scenario').value = scenario;
  byId<HTMLSelectElement>('season').value = season;
  notes = [];
  addNote({ key: 'started', hour: pond.hour, detail: scenario });
  updateReadings();
}

function progress(hours: number) {
  stepPond(pond, hours);
  if (pond.hour - lastSampleHour >= .65) {
    history = [...history, reading(pond)].slice(-130);
    lastSampleHour = pond.hour;
  }
}

function changePond(change: () => void, endsPass = false) {
  const running = !document.hidden && !paused;
  if (running) elapsedVisual += Math.min(.25, playback.account(performance.now(), speed));
  playback.schedule(() => {
    change();
    updateReadings();
  }, endsPass);
  if (!document.hidden) playback.settle(progress, running);
}

function advanceToDusk() {
  changePond(() => {
    // The authored jump still updates the whole water column.
    for (let i = 0; i < 490 && phaseAt(pond.hour, pond.season) !== 'dusk'; i++) progress(pondStepHours);
    setEffect('duskNote');
    showNotice(locale().duskNote);
  }, true);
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
  const x = locale();
  byId('shade-value').textContent = Math.round(pond.shade * 100) + '%';
  byId('plant-cover-value').textContent = Math.round(pond.plantTarget * 100) + '%';
  byId('actual-cover').textContent = `${x.actualCover} · ${Math.round(pond.plants * 100)}%`;
  byId<HTMLInputElement>('shade').value = String(Math.round(pond.shade * 100));
  byId<HTMLInputElement>('plant-cover').value = String(Math.round(pond.plantTarget * 100));
  byId('effect-note').textContent = effect ? x[effect] : '';
  const values = { oxygen: number(pond.oxygen, 1), clarity: String(Math.round(100 * clarity(pond))), temperature: number(pond.temperature, 1), algae: String(Math.round(100 * pond.algae)) };
  const drivers = { light: surfaceLight(pond), nutrients: pond.nutrients, detritus: pond.detritus, activity: pond.activity };
  Object.entries(drivers).forEach(([id, value]) => { byId(`driver-${id}`).textContent = Math.round(value * 100) + '%'; });
  Object.entries(values).forEach(([id, value]) => { byId(`value-${id}`).textContent = value; });
  byId('scene-day').textContent = `${x[pond.season]} · ${x[phaseAt(pond.hour, pond.season)]}`;
  byId('scene-time').textContent = clock(pond.hour);
  const sceneWeather = byId('scene-weather');
  const weatherIcon = pond.weather === 'clear' && lightAt(pond.hour, pond.season) === 0 ? 'moon' : weatherIcons[pond.weather];
  if (sceneWeather.dataset.icon !== weatherIcon) {
    sceneWeather.dataset.icon = weatherIcon;
    sceneWeather.innerHTML = icon(weatherIcon);
  }
  sceneWeather.setAttribute('aria-label', t[pond.weather]);
  const mood = pond.oxygen < 5 ? [t.low, t.stressNote] : pond.algae > .39 ? [t.bloom, t.bloomNote] :
    pond.sediment > .30 ? [t.murky, t.murkyNote] : [t.calm, pond.temperature > 25 ? x.warmNote :
      phaseAt(pond.hour, pond.season) === 'night' ? x.nightNote : t.calmNote];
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
  plant.disabled = pond.plantTarget >= .999;
  paintHistory();
  updateSceneControls();
  sound.update(pond);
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

function synchronizePlayback(time: number) {
  if (document.hidden || paused) playback.suspend();
  else playback.resume(time);
}

function advancePlayback(time: number) {
  if (!document.hidden && !paused) elapsedVisual += Math.min(.25, playback.advance(time, speed, progress));
  else if (!document.hidden) playback.settle(progress, false);
}

function animate(time: number) {
  advancePlayback(time);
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

document.addEventListener('visibilitychange', () => {
  const now = performance.now();
  if (document.hidden && !paused) elapsedVisual += Math.min(.25, playback.account(now, speed));
  synchronizePlayback(now);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && observing && !byId<HTMLDialogElement>('specimen-dialog').open) setObservation(false);
});
render();
synchronizePlayback(performance.now());
requestAnimationFrame(animate);
