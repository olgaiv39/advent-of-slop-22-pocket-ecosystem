export type Weather = 'clear' | 'rain' | 'heat';
export type Scenario = 'morning' | 'runoff' | 'heatwave' | 'restoration';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export const seasonIds: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const seasons: Record<Season, { dawn: number; dusk: number; temperature: number }> = {
  spring: { dawn: 5.75, dusk: 19.75, temperature: 13.5 },
  summer: { dawn: 4.65, dusk: 21, temperature: 19.1 },
  autumn: { dawn: 6.85, dusk: 17.75, temperature: 11 },
  winter: { dawn: 7.6, dusk: 15.75, temperature: 4.6 },
};

export type Action = 'runoff' | 'aerate' | 'plant';
export type Reading = { hour: number; oxygen: number; algae: number; temperature: number };
export type Pond = Reading & {
  scenario: Scenario;
  weather: Weather;
  nutrients: number;
  plants: number;
  detritus: number;
  sediment: number;
  grazers: number;
  fish: number;
  aeration: number;
  season: Season;
  shade: number;
  plantTarget: number;
  activity: number;
};

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const start: Record<Scenario, Pick<Pond, 'hour' | 'oxygen' | 'temperature' | 'nutrients' | 'algae' | 'plants' | 'detritus' | 'sediment' | 'weather'>> = {
  morning: { hour: 9.25, oxygen: 8.3, temperature: 18.6, nutrients: .23, algae: .17, plants: .58, detritus: .15, sediment: .05, weather: 'clear' },
  runoff: { hour: 16.5, oxygen: 8.0, temperature: 22.8, nutrients: .86, algae: .55, plants: .35, detritus: .48, sediment: .19, weather: 'clear' },
  heatwave: { hour: 14.25, oxygen: 6.1, temperature: 27.3, nutrients: .48, algae: .46, plants: .37, detritus: .36, sediment: .1, weather: 'heat' },
  restoration: { hour: 7, oxygen: 4.3, temperature: 22.1, nutrients: .52, algae: .66, plants: .2, detritus: .56, sediment: .21, weather: 'clear' },
};

export function createPond(scenario: Scenario, season: Season = 'summer'): Pond {
  const temperature = start[scenario].temperature + seasons[season].temperature - seasons.summer.temperature;
  return { ...start[scenario], temperature, scenario, grazers: .37, fish: .86, aeration: 0,
    season, shade: .18, plantTarget: start[scenario].plants, activity: clamp((temperature - 3) / 22, .08, .68) };
}

export function lightAt(hour: number, season: Season = 'summer') {
  const localHour = hour % 24;
  const { dawn, dusk } = seasons[season];
  return localHour >= dawn && localHour <= dusk ? Math.sin(Math.PI * (localHour - dawn) / (dusk - dawn)) : 0;
}

export function phaseAt(hour: number, season: Season) {
  const { dawn, dusk } = seasons[season];
  const local = hour % 24;
  if (local < dawn - 1 || local > dusk + 1) return 'night';
  if (local < dawn + 1.6) return 'dawn';
  if (local > dusk - 2) return 'dusk';
  return 'daylight';
}

export function surfaceLight(pond: Pond) {
  return lightAt(pond.hour, pond.season) * (1 - pond.shade * .78) * (pond.weather === 'rain' ? .48 : 1);
}

export function clarity(pond: Pond) {
  return clamp(1 - .75 * pond.algae - .78 * pond.sediment);
}

export function applyAction(pond: Pond, action: Action) {
  switch (action) {
    case 'runoff':
      pond.nutrients = clamp(pond.nutrients + .36 * (1 - .5 * pond.plants));
      pond.sediment = clamp(pond.sediment + .32 * (1 - .6 * pond.plants));
      pond.detritus = clamp(pond.detritus + .18);
      break;
    case 'aerate':
      pond.aeration = 12;
      break;
    case 'plant':
      pond.plantTarget = clamp(pond.plantTarget + .2);
      break;
  }
}

export const pondStepHours = .05;
export const maxPondBatchHours = 24;

// Integrate one well-mixed column of water. Callers advance multiple batches for longer runs.
export function stepPond(pond: Pond, hours: number) {
  if (!Number.isFinite(hours) || hours < 0 || hours > maxPondBatchHours) {
    throw new RangeError('Advance the pond by 0 to 24 simulated hours per batch.');
  }
  const whole = Math.floor(hours / pondStepHours);
  for (let tick = 0; tick < whole; tick++) advanceInterval(pond, pondStepHours);
  const remaining = hours - whole * pondStepHours;
  if (remaining > 0) advanceInterval(pond, remaining);
}

function advanceInterval(pond: Pond, hours: number) {
  if (pond.aeration > 0 && pond.aeration < hours) {
    const beforeExpiry = pond.aeration;
    integrate(pond, beforeExpiry);
    hours -= beforeExpiry;
  }
  integrate(pond, hours);
}

function integrate(pond: Pond, hours: number) {
  const { algae, nutrients, plants, detritus, grazers, fish, oxygen, sediment, weather, temperature, activity } = pond;
  const rain = weather === 'rain';
  const daylight = surfaceLight(pond);
  const underwaterLight = daylight * (.25 + .75 * clarity(pond));
  const targetTemp = seasons[pond.season].temperature + (weather === 'heat' ? 7.4 : rain ? -1.7 : 0) -
    pond.shade * 2.8 + (pond.season === 'winter' ? 1.1 : 2.8) * Math.cos((pond.hour % 24 - 17) * Math.PI / 12);
  const warmth = clamp((temperature - 9) / 15, .25, 1.5);
  const saturation = 14.62 - .3898 * temperature + .00697 * temperature ** 2 - .0000589 * temperature ** 3;
  const growingAlgae = .38 * algae * (1 - algae) * nutrients * underwaterLight * warmth;
  const grazing = .048 * grazers * algae;
  const algaeLoss = algae * (.008 + .022 * algae + .008 * (1 - daylight));
  const plantUptake = .035 * plants * nutrients * underwaterLight;
  const decay = .034 * detritus * warmth * clamp(oxygen / 3, .15, 1);
  const lowOxygen = clamp((5 - oxygen) / 5);

  pond.hour += hours;
  pond.temperature += (targetTemp - temperature) * .17 * hours;
  pond.algae = clamp(algae + hours * (growingAlgae - grazing - algaeLoss), .002);
  pond.nutrients = clamp(nutrients + hours * (.53 * decay - 1.1 * growingAlgae - plantUptake - .005 * nutrients +
    (rain ? .006 * (1 - plants) : .0015)));
  pond.detritus = clamp(detritus + hours * (algaeLoss + .005 * plants + .3 * grazing - decay));
  pond.sediment = clamp(sediment + hours * ((rain ? .015 * (1 - plants) : 0) - .12 * sediment));
  pond.plants = clamp(plants + hours * (.095 * (pond.plantTarget - plants) +
    .012 * plants * (1 - plants) * underwaterLight - .004 * plants * (1 - underwaterLight)));
  const thermalActivity = clamp((temperature - 3) / 16, .08, 1) * (1 - clamp((temperature - 25) / 14));
  pond.activity = clamp(activity + hours * .29 * (thermalActivity * (1 - lowOxygen * .75) - activity));
  pond.grazers = clamp(grazers + hours * (.10 * grazers * (1 - grazers) * algae - (.006 + lowOxygen * .04) * grazers), .001);
  pond.fish = clamp(fish + hours * (.004 * fish * (1 - fish) * clamp(grazers / .25) - .072 * fish * lowOxygen ** 1.4));
  const photosynthesis = underwaterLight * (.79 * plants + .69 * algae);
  const demand = .045 + .13 * plants + .67 * algae + .085 * fish * activity + 15 * decay;
  const exchange = (saturation - oxygen) * (.11 + (rain ? .12 : 0) + (pond.aeration > 0 ? .8 : 0));
  pond.oxygen = clamp(oxygen + hours * (photosynthesis - demand + exchange), 0, 15);
  pond.aeration = Math.max(0, pond.aeration - hours);
}

export const scenarioIds: Scenario[] = ['morning', 'runoff', 'heatwave', 'restoration'];
export const weatherIds: Weather[] = ['clear', 'rain', 'heat'];
export const actionIds: Action[] = ['runoff', 'aerate', 'plant'];
