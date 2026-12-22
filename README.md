# Beneath the Palace · Pod powierzchnią Łazienek

An interactive freshwater ecosystem inspired by the ponds of the Royal Łazienki in Warsaw. Watch the water, try a change to the pond, and follow its effects through a day and night. Day 22 of [Advent of AI Slop](https://advent-of-slop.quesma.com/).

[Open the pond](https://olgaiv39.github.io/advent-of-slop-22-pocket-ecosystem/)

The browser model updates temperature, dissolved oxygen, light, plant and algal growth, nutrients, and suspended sediment. The temperature and oxygen balance drive conditions for aquatic life. Readings are simulated. The cross-section and field guide mix park observations and representative freshwater ecology.

## Sources

- [Royal Łazienki Museum's water map](https://www.lazienki-krolewskie.pl/public/upload/download/MAPA%20WODNA2.pdf)
- [The museum's field guide to local flora and fauna](https://www.lazienki-krolewskie.pl/en/ogrody/fauna-i-flora)
- [The museum's aquatic conservation project](https://www.lazienki-krolewskie.pl/en/aktualnosci/ochrona-ekosystemow-wodnych-w-lazienkach-krolewskich)
- [The museum's educational notes on Łazienki carp](https://www.lazienki-krolewskie.pl/pl/edukacja/programy-dla-przedszkoli-i-szkol/lekcje-muzealne/lekcje-muzealne-szkoly-ponadpodstawowe)
- [The Wildlife Trusts' common roach field guide](https://www.wildlifetrusts.org/wildlife-explorer/freshwater-fish/roach)
- [IUCN's spiny-cheek crayfish profile](https://www.iucngisd.org/gisd/speciesname/Faxonius%2Blimosus)
- [USGS on dissolved oxygen and water](https://www.usgs.gov/water-science-school/science/dissolved-oxygen-and-water)
- [EPA on nutrient enrichment](https://www.epa.gov/caddis/nutrients)

## How it was made

Olga Ivanova directed the project. OpenAI Codex (GPT-6) implemented the browser experience. ImageGen created the original pond backdrop, and the application draws the moving organisms on canvas. Session token usage was unavailable at publication.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
```
