export type Weather = 'clear' | 'rain' | 'heat';
export type Scenario = 'morning' | 'runoff' | 'heatwave' | 'restoration';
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
};

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const start: Record<Scenario, Pick<Pond, 'hour' | 'oxygen' | 'temperature' | 'nutrients' | 'algae' | 'plants' | 'detritus' | 'sediment' | 'weather'>> = {
  morning: { hour: 9.25, oxygen: 8.3, temperature: 18.6, nutrients: .23, algae: .17, plants: .58, detritus: .15, sediment: .05, weather: 'clear' },
  runoff: { hour: 14.5, oxygen: 7.7, temperature: 19.8, nutrients: .79, algae: .2, plants: .38, detritus: .42, sediment: .55, weather: 'rain' },
  heatwave: { hour: 14.25, oxygen: 6.1, temperature: 27.3, nutrients: .48, algae: .46, plants: .37, detritus: .36, sediment: .1, weather: 'heat' },
  restoration: { hour: 7, oxygen: 4.3, temperature: 22.1, nutrients: .52, algae: .66, plants: .2, detritus: .56, sediment: .21, weather: 'clear' },
};

export function createPond(scenario: Scenario): Pond {
  return { ...start[scenario], scenario, grazers: .37, fish: .86, aeration: 0 };
}

export function lightAt(hour: number) {
  return Math.max(0, Math.sin(Math.PI * ((hour % 24) - 5) / 16)) * Number(hour % 24 >= 5 && hour % 24 <= 21);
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
      pond.plants = clamp(pond.plants + .17);
      break;
  }
}

// One well-mixed water column. Each step is measured in simulated hours.
export function stepPond(pond: Pond, hours: number) {
  const { algae, nutrients, plants, detritus, grazers, fish, oxygen, sediment, weather, temperature } = pond;
  const rain = weather === 'rain';
  const daylight = lightAt(pond.hour) * (rain ? .53 : 1);
  const underwaterLight = daylight * (.25 + .75 * clarity(pond));
  const targetTemp = (weather === 'heat' ? 26.4 : rain ? 17.4 : 19.1) +
    2.8 * Math.cos((pond.hour % 24 - 17) * Math.PI / 12);
  const warmth = clamp((temperature - 9) / 15, .25, 1.5);
  const saturation = 14.62 - .3898 * temperature + .00697 * temperature ** 2 - .0000589 * temperature ** 3;
  const growingAlgae = .28 * algae * (1 - algae) * nutrients * underwaterLight * warmth;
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
  pond.plants = clamp(plants + hours * (.016 * plants * (1 - plants) * underwaterLight - .0025 * plants));
  pond.grazers = clamp(grazers + hours * (.10 * grazers * (1 - grazers) * algae - (.006 + lowOxygen * .04) * grazers), .001);
  pond.fish = clamp(fish + hours * (.004 * fish * (1 - fish) * clamp(grazers / .25) - .072 * fish * lowOxygen ** 1.4));
  const photosynthesis = underwaterLight * (.79 * plants + .69 * algae);
  const demand = .045 + .13 * plants + .67 * algae + .065 * fish + 15 * decay;
  const exchange = (saturation - oxygen) * (.11 + (rain ? .12 : 0) + (pond.aeration > 0 ? .8 : 0));
  pond.oxygen = clamp(oxygen + hours * (photosynthesis - demand + exchange), 0, 15);
  pond.aeration = Math.max(0, pond.aeration - hours);
}

export const scenarioIds: Scenario[] = ['morning', 'runoff', 'heatwave', 'restoration'];
export const weatherIds: Weather[] = ['clear', 'rain', 'heat'];
export const actionIds: Action[] = ['runoff', 'aerate', 'plant'];
