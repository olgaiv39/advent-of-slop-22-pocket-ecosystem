import { copy, exhibit } from './content';
import type { Language } from './content';
import { foodLinks, specimenIds, speciesName, walkItems, waterMap, wildlife } from './wildlife';
import type { Specimen } from './wildlife';

type Walker = keyof typeof walkItems;
const walkIds = Object.keys(walkItems) as Walker[];
function getSaved<T extends string>(key: string, ids: readonly T[]) {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return new Set(ids.filter(id => Array.isArray(list) && list.includes(id)));
  } catch { return new Set<T>(); }
}

function persist(key: string, values: Set<string>) {
  try { localStorage.setItem(key, JSON.stringify([...values])); } catch { /* Storage is optional. */ }
}

export const discoveries = getSaved('beneath-discoveries-v1', specimenIds);
const walks = getSaved('beneath-walk-v1', walkIds);

export function discover(id: Specimen) {
  discoveries.add(id);
  persist('beneath-discoveries-v1', discoveries);
}

export function guideMarkup(lang: Language) {
  const x = exhibit[lang];
  const cards = specimenIds.map(id => {
    const entry = wildlife[id];
    const [name] = entry[lang];
    return `<button class="species" data-specimen="${id}" type="button">
      <canvas width="250" height="132" data-portrait="${id}" aria-hidden="true"></canvas>
      <span class="zone">${x[entry.group]}</span><strong>${name}</strong><em>${entry.latin}</em>
      <span class="species-source">${entry.park ? x.documented : x.representative}</span>
      <span class="discovery-mark" data-discovery="${id}" hidden>${x.seen}</span>
    </button>`;
  }).join('');
  const webNode = (id: Specimen) => `<button type="button" class="web-node" data-web-species="${id}" aria-pressed="false">${speciesName(id, lang)}</button>`;
  const sources = [...new Set(foodLinks.map(([id]) => id))];
  const flow = sources.map(id => {
    const eats = foodLinks.filter(([food]) => food === id).map(([, consumer]) => webNode(consumer)).join('');
    return `<div class="web-row">${webNode(id)}<span class="web-arrow" aria-label="${x.eatenBy}"><span></span></span><div class="web-consumers">${eats}</div></div>`;
  }).join('');
  return `
    <section class="guide" id="field-guide">
      <div class="section-title guide-title"><div><h2>${copy[lang].index}</h2><p>${x.composite}</p></div>
        <p id="discovered-count" class="eyebrow"></p>
      </div>
      <div class="species-grid">${cards}</div>
    </section>
    <section class="guide web" id="food-web">
      <div class="section-title"><h2>${x.web}</h2><p>${x.webIntro}</p></div>
      <div class="web-diagram">
        <div class="web-head eyebrow"><span>${x.resource}</span><span>${x.consumer}</span></div>
        ${flow}
      </div>
      <p class="web-foot">${x.webNote} <button type="button" id="web-clear" class="text-button" hidden>${x.webClear}</button></p>
    </section>
    <section class="guide walk" id="nature-walk">
      <div class="section-title"><h2>${x.walk}</h2><p>${x.walkIntro}</p></div>
      <div class="walk-list">${walkIds.map(id => `<label><input type="checkbox" data-walk="${id}" ${walks.has(id) ? 'checked' : ''}><span>${walkItems[id][lang === 'en' ? 0 : 1]}</span></label>`).join('')}</div>
      <div class="walk-foot"><p id="walk-count"></p><a class="button secondary" href="${waterMap}">${x.walkMap}</a></div>
    </section>`;
}

export function updateDiscoveries(lang: Language) {
  const total = document.getElementById('discovered-count');
  if (total) total.textContent = `${discoveries.size} / ${specimenIds.length} · ${exhibit[lang].discovered}`;
  document.querySelectorAll<HTMLElement>('[data-discovery]').forEach(label => {
    label.hidden = !discoveries.has(label.dataset.discovery as Specimen);
  });
}

export function bindGuide(lang: Language) {
  const nodes = [...document.querySelectorAll<HTMLButtonElement>('[data-web-species]')];
  const clear = document.getElementById('web-clear') as HTMLButtonElement;
  let active: Specimen | null = null;
  const showConnections = (id: Specimen | null) => {
    active = id;
    const related = foodLinks.filter(pair => id && pair.includes(id)).flat();
    for (const node of nodes) {
      const current = node.dataset.webSpecies as Specimen;
      node.setAttribute('aria-pressed', String(current === id));
      node.classList.toggle('soft', id !== null && !related.includes(current));
    }
    clear.hidden = !id;
  };
  nodes.forEach(node => node.addEventListener('click', () => {
    const id = node.dataset.webSpecies as Specimen;
    showConnections(id === active ? null : id);
  }));
  clear.addEventListener('click', () => {
    nodes.find(node => node.dataset.webSpecies === active)?.focus();
    showConnections(null);
  });
  const count = document.getElementById('walk-count')!;
  const updateWalk = () => { count.textContent = `${walks.size} / ${walkIds.length} · ${exhibit[lang].walkFinished}`; };
  document.querySelectorAll<HTMLInputElement>('[data-walk]').forEach(input => input.addEventListener('change', () => {
    const id = input.dataset.walk as Walker;
    if (input.checked) walks.add(id);
    else walks.delete(id);
    persist('beneath-walk-v1', walks);
    updateWalk();
  }));
  updateWalk();
  updateDiscoveries(lang);
}
