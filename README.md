# Beneath the Palace · Pod powierzchnią Łazienek

An interactive natural history illustration inspired by the ponds and channels of Royal Łazienki in Warsaw. Explore the Palace on the Isle from three camera views, follow a fish, and see how a shallow pond changes with season, shade, heat, nutrients, and aeration. Day 22 of [Advent of AI Slop](https://advent-of-slop.quesma.com/).

[Visit the pond](https://olgaiv39.github.io/advent-of-slop-22-pocket-ecosystem/)

The illustrated pond combines several park habitats. The field guide identifies documented observations and representative freshwater organisms. Virtual discoveries and the optional real-world water-walk checklist have separate local records. The browser can export the current view, season, time and discoveries as an illustrated PNG. The synthesized soundscape starts when you turn on sound.

## Sources

- [Royal Łazienki BioBlitz 2025, pp. 62–65](https://www.lazienki-krolewskie.pl/public/upload/download/BIOBLITZ_2025.pdf#page=62). Table 6 records a brown bullhead, two monkey gobies and a ruffe in the Southern Canal, four ruffe in the Southern Pond, and a western tubenose goby and common toad tadpoles in the Belvedere Pond. The brown bullhead measured 11 cm.
- [Institute of Nature Conservation, Polish Academy of Sciences](https://www.iop.krakow.pl/ias/species/210) and [General Directorate for Environmental Protection](https://www.gov.pl/web/gdos/ameiurus-nebulosus---sumik-karlowaty) for brown bullhead morphology, origin and invasive status.
- [Royal Łazienki water map](https://www.lazienki-krolewskie.pl/public/upload/download/MAPA%20WODNA2.pdf), [museum fauna and flora guide](https://www.lazienki-krolewskie.pl/en/ogrody/fauna-i-flora), [carp education material](https://www.lazienki-krolewskie.pl/pl/edukacja/programy-dla-przedszkoli-i-szkol/lekcje-muzealne/lekcje-muzealne-szkoly-ponadpodstawowe), and [aquatic conservation project](https://www.lazienki-krolewskie.pl/en/aktualnosci/ochrona-ekosystemow-wodnych-w-lazienkach-krolewskich).
- [USGS on dissolved oxygen](https://www.usgs.gov/water-science-school/science/dissolved-oxygen-and-water) and [US EPA on nutrients](https://www.epa.gov/caddis/nutrients). The in-app entries link to additional species-specific sources.

## Simulation

This is a qualitative, well-mixed water-column model. It uses accelerated time and illustrative starting values. Temperature and gas exchange affect dissolved oxygen, light enables photosynthesis, and respiration and decomposition consume oxygen. Plant coverage changes gradually toward the target. Algae, sediment and shade affect light penetration, and temperature and oxygen modulate animal activity. Food and shelter positions drive autonomous movement alongside separation and depth preferences.

The model has no fit to park monitoring data, vertical oxygen gradients, hydrodynamic model, population census, or site-specific species interactions. The food web depicts illustrative feeding relationships. Species proportions, images and locations are arranged for legibility. The tadpoles appear in spring and summer, and the winter preset represents open water.

## How it was made

Olga Ivanova directed the project. OpenAI Codex (GPT-6) implemented the browser experience. ImageGen created the original landscape, root and specimen illustrations. Canvas renders motion, light, depth and particles. Web Audio synthesizes the optional ambience. Session token usage was unavailable at publication.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
```

The Chromium regression script in `tests/browser.cjs` expects Playwright and a built site at the GitHub Pages subpath, or a URL supplied via `PLAY_URL`.

## Docker

Run `docker compose up --build` to serve the production build locally. See the [Docker guide](docs/docker.md) for the port, development and validation commands.

## Numerical timing

The pond is an illustrative one-column model. It uses simultaneous bounded Euler updates of at most 0.05 simulated hours and splits a step where aeration expires. The model accepts up to 24 simulated hours per batch. Longer experiments can use multiple batches. Model values describe the exhibit and do not predict the real pond.


Interventions, sample collection, weather, season, shade, plant cover and Dusk
run in input order once the simulation reaches the time recorded for each
control. Integration stops at an input boundary before applying its effects.
The clock uses monotonic timestamps rounded to one microsecond. A callback
processes at most 64 playback work items. The explicit Dusk jump keeps its
authored limit of 490 short steps and ends that callback’s batch. Speed
changes account for earlier time at the previous speed. Pause and hidden time
do not accrue simulation time. A visible paused page can finish queued
commands. Reset or scenario selection cancels queued work from the old pond.
