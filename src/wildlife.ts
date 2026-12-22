import type { Language } from './content';

export const survey = 'https://www.lazienki-krolewskie.pl/public/upload/download/BIOBLITZ_2025.pdf';
export const museum = 'https://www.lazienki-krolewskie.pl/en/ogrody/fauna-i-flora';
export const waterMap = 'https://www.lazienki-krolewskie.pl/public/upload/download/MAPA%20WODNA2.pdf';
const bullheadSource = 'https://www.iop.krakow.pl/ias/species/210';
type LocalText = [name: string, habitat: string, diet: string, behaviour: string, role: string, status: string];
type Species = {
  latin: string; park: boolean; group: 'fish' | 'bird' | 'amphibian' | 'invertebrate' | 'plant' | 'plankton';
  en: LocalText; pl: LocalText; sources: [label: string, url: string][];
};
const bio = ['BioBlitz 2025 · pp. 62–65', survey + '#page=62'] as const;
const record = () => [...bio] as [string, string];

export const wildlife = {
  bullhead: {
    latin: 'Ameiurus nebulosus', park: true, group: 'fish',
    en: ['Brown bullhead', 'Slow, sheltered water with soft sediment, roots and submerged wood. The BioBlitz team recorded one 11 cm specimen in the Southern Canal (Kanał Południowy).', 'Bottom invertebrates, fish eggs and small fish, among other foods.', 'Rests in cover by day and searches the bed more actively after dusk. Look for its broad head, four pairs of barbels and small adipose fin.', 'A bottom-feeding omnivore that can prey on eggs and fry and compete with native fish.', 'Introduced from North America. Listed as a widely spread invasive alien species of concern to Poland.'],
    pl: ['Sumik karłowaty', 'Spokojna woda z miękkim dnem, korzeniami i zatopionym drewnem. W Kanale Południowym podczas BioBlitzu odnotowano jednego osobnika o długości 11 cm.', 'Między innymi bezkręgowce denne, ikra i drobne ryby.', 'Za dnia odpoczywa w kryjówce, a po zmierzchu częściej przeszukuje dno. Zwróć uwagę na szeroką głowę, cztery pary wąsików i małą płetwę tłuszczową.', 'Wszystkożerna ryba denna. Zjada ikrę i narybek oraz może konkurować z rodzimymi rybami.', 'Sprowadzony z Ameryki Północnej. Szeroko rozprzestrzeniony inwazyjny gatunek obcy stwarzający zagrożenie dla Polski.'],
    sources: [record(), ['IOP PAN', bullheadSource], ['GDOŚ', 'https://www.gov.pl/web/gdos/ameiurus-nebulosus---sumik-karlowaty']],
  },
  ruffe: {
    latin: 'Gymnocephalus cernua', park: true, group: 'fish',
    en: ['Common ruffe', 'Near the bed of lakes and slow rivers. Recorded in the Southern Canal and Southern Pond during the Łazienki BioBlitz.', 'Insect larvae and other small bottom invertebrates.', 'Forages in dim water near the bed. The dorsal fin has a conspicuously spiny front.', 'Transfers energy from bottom invertebrates to larger fish.', 'Native to Polish fresh waters.'],
    pl: ['Jazgarz', 'Przy dnie jezior i wolno płynących rzek. Podczas BioBlitzu odnotowany w Kanale Południowym i Stawie Południowym.', 'Larwy owadów i inne drobne bezkręgowce denne.', 'Żeruje w słabo oświetlonej wodzie przy dnie. Przednia część płetwy grzbietowej ma wyraźne kolce.', 'Zjada bezkręgowce denne i sam jest pokarmem większych ryb.', 'Rodzimy w polskich wodach słodkich.'],
    sources: [record(), ['USGS', 'https://nas.er.usgs.gov/queries/factsheet.aspx?SpeciesID=7']],
  },
  monkey: {
    latin: 'Neogobius fluviatilis', park: true, group: 'fish',
    en: ['Monkey goby', 'Gently flowing or still water with a sandy bed. Two were recorded in the Southern Canal during the survey.', 'Mainly bottom invertebrates, including small crustaceans and insect larvae.', 'Makes short dashes across the bed, pausing between bouts. May bury itself in sand.', 'Feeds in the sediment and can compete with native bottom-dwelling fish.', 'Established alien fish of Ponto-Caspian origin in Polish waters.'],
    pl: ['Babka szczupła', 'Wody stojące lub wolno płynące z piaszczystym dnem. W Kanale Południowym odnotowano dwa osobniki.', 'Głównie bezkręgowce denne, w tym drobne skorupiaki i larwy owadów.', 'Przemieszcza się krótkimi zrywami, po których przysiada na dnie. Potrafi zagrzebać się w piasku.', 'Żeruje przy dnie i może konkurować z rodzimymi rybami dennymi.', 'Zadomowiony w Polsce gatunek obcy pochodzenia pontokaspijskiego.'],
    sources: [record(), ['IOP PAN', 'https://www.iop.krakow.pl/ias/gatunki/303']],
  },
  tubenose: {
    latin: 'Proterorhinus semilunaris', park: true, group: 'fish',
    en: ['Western tubenose goby', 'Sheltered shallows among plants, stone and wood. A 6 cm fish was recorded in the Belvedere Pond.', 'Small benthic crustaceans and insect larvae.', 'Holds close to cover and darts out for food. The front nostrils project as short tubes.', 'A small benthic predator that can compete for food and shelter.', 'Established alien fish of Ponto-Caspian origin in Poland.'],
    pl: ['Babka rurkonosa', 'Osłonięte płycizny wśród roślin, kamieni i drewna. W Stawie Belwederskim odnotowano osobnika o długości 6 cm.', 'Drobne skorupiaki denne i larwy owadów.', 'Trzyma się kryjówek, skąd wypływa po pokarm. Przednie nozdrza są wyciągnięte w krótkie rurki.', 'Drobny drapieżnik denny, który może konkurować o pożywienie i kryjówki.', 'Zadomowiony w Polsce gatunek obcy pochodzenia pontokaspijskiego.'],
    sources: [record(), ['USGS', 'https://nas.er.usgs.gov/queries/FactSheet.aspx?SpeciesID=714']],
  },
  carp: {
    latin: 'Cyprinus carpio', park: true, group: 'fish',
    en: ['Common carp', 'Quiet, productive waters. The museum’s education programme describes carp in the park’s ponds.', 'Bottom invertebrates, seeds and other plant matter.', 'Uses short barbels to find food along the bed, sometimes stirring up silt as it feeds.', 'Moves sediment and recycles nutrients while feeding.', 'Introduced and historically stocked in Polish fresh waters.'],
    pl: ['Karp', 'Spokojne, żyzne wody. Muzeum opisuje karpie w parkowych stawach w materiałach edukacyjnych.', 'Bezkręgowce denne, nasiona i inne części roślin.', 'Krótkie wąsiki pomagają odszukiwać pokarm na dnie. Podczas żerowania może wzburzać muł.', 'Żerując, przemieszcza osad i wpływa na obieg substancji odżywczych.', 'Gatunek sprowadzony, od dawna hodowany i zarybiany w Polsce.'],
    sources: [['Łazienki Królewskie', 'https://www.lazienki-krolewskie.pl/pl/edukacja/programy-dla-przedszkoli-i-szkol/lekcje-muzealne/lekcje-muzealne-szkoly-ponadpodstawowe'], ['USGS', 'https://nas.er.usgs.gov/queries/factsheet.aspx?SpeciesID=4']],
  },
  roach: {
    latin: 'Rutilus rutilus', park: false, group: 'fish',
    en: ['Common roach', 'Open water and areas near submerged vegetation in lakes and slow rivers.', 'Small invertebrates, plant matter and seeds.', 'Forms loose shoals. Look for the pale sides and reddish eyes and fins.', 'Links plant and invertebrate food to larger fish and fish-eating birds.', 'Native to Polish fresh waters.'],
    pl: ['Płoć', 'Toń wodna i okolice zanurzonej roślinności w jeziorach i wolno płynących rzekach.', 'Drobne bezkręgowce, części roślin i nasiona.', 'Tworzy luźne ławice. Ma jasne boki i czerwonawe oczy oraz płetwy.', 'Stanowi pokarm większych ryb i ptaków rybożernych.', 'Rodzima w polskich wodach słodkich.'],
    sources: [['The Wildlife Trusts', 'https://www.wildlifetrusts.org/wildlife-explorer/freshwater-fish/roach']],
  },
  mallard: {
    latin: 'Anas platyrhynchos', park: true, group: 'bird',
    en: ['Mallard', 'Open water and vegetated shallows. Commonly seen in the Łazienki ponds.', 'Seeds, aquatic plants and small invertebrates.', 'Often tips tail-up to reach food in shallow water.', 'Moves nutrients between water and land and can transport plant seeds.', 'Native and widespread in Poland.'],
    pl: ['Krzyżówka', 'Otwarta woda i zarośnięte płycizny. Często widywana na stawach Łazienek.', 'Nasiona, rośliny wodne i drobne bezkręgowce.', 'Na płyciźnie często żeruje z uniesionym ogonem i zanurzoną głową.', 'Przenosi substancje odżywcze między lądem a wodą, może też roznosić nasiona.', 'Rodzimy, pospolity gatunek w Polsce.'],
    sources: [['Łazienki Królewskie', museum], ['Cornell Lab', 'https://www.allaboutbirds.org/guide/Mallard/lifehistory']],
  },
  coot: {
    latin: 'Fulica atra', park: true, group: 'bird',
    en: ['Eurasian coot', 'Ponds with open water and vegetated margins. Featured in the museum’s water map.', 'Mainly vegetation, plus some small aquatic animals.', 'Dives for food. The white bill and forehead shield stand out against charcoal feathers.', 'Grazes on aquatic vegetation in the shallows.', 'Native to Poland.'],
    pl: ['Łyska', 'Stawy z otwartą taflą i roślinnością przy brzegu. Zaznaczona na muzealnej mapie wodnej.', 'Głównie rośliny, a także drobne zwierzęta wodne.', 'Nurkuje po pokarm. Biały dziób i tarczka czołowa odcinają się od ciemnego upierzenia.', 'Zjada roślinność wodną w strefie przybrzeżnej.', 'Gatunek rodzimy w Polsce.'],
    sources: [['Łazienki Królewskie', waterMap], ['RSPB', 'https://www.rspb.org.uk/birds-and-wildlife/coot']],
  },
  toad: {
    latin: 'Bufo bufo', park: true, group: 'amphibian',
    en: ['Common toad tadpoles', 'Shallow breeding waters during spring and early summer. The BioBlitz survey recorded tadpoles in the Belvedere Pond.', 'Mostly algae and decaying organic matter at the tadpole stage.', 'Small, dark larvae gather in the shallows before metamorphosis. Adults spend much of the year on land.', 'Graze on films and detritus in the shallows. Later they carry that energy onto land.', 'Native to Poland.'],
    pl: ['Kijanki ropuchy szarej', 'Płytkie wody rozrodcze wiosną i na początku lata. Podczas BioBlitzu kijanki odnotowano w Stawie Belwederskim.', 'W stadium kijanki głównie glony i rozkładająca się materia organiczna.', 'Drobne ciemne larwy gromadzą się na płyciznach przed przeobrażeniem. Dorosłe większość roku spędzają na lądzie.', 'Zjadają naloty glonów i detrytus na płyciznach. Po przeobrażeniu wynoszą część tej energii na ląd.', 'Gatunek rodzimy w Polsce.'],
    sources: [record(), ['Froglife', 'https://www.froglife.org/info-advice/amphibians-and-reptiles/common-toad-2/']],
  },
  crayfish: {
    latin: 'Faxonius limosus', park: true, group: 'invertebrate',
    en: ['Spiny-cheek crayfish', 'Soft-bottomed waters with shelter under wood or stones. The museum documents it in the park.', 'Small animals, plants and detritus.', 'Walks along the bottom, often emerging from cover as light falls.', 'Processes detritus and may carry crayfish plague, a threat to native crayfish.', 'Invasive alien crayfish from North America.'],
    pl: ['Rak pręgowaty', 'Wody o miękkim dnie z kryjówkami pod drewnem lub kamieniami. Muzeum odnotowuje go w parku.', 'Drobne zwierzęta, rośliny i detrytus.', 'Chodzi po dnie i często opuszcza kryjówkę, gdy światło słabnie.', 'Zjada detrytus i może przenosić dżumę raczą, groźną dla rodzimych raków.', 'Inwazyjny gatunek obcy z Ameryki Północnej.'],
    sources: [['Łazienki Królewskie', museum], ['IUCN', 'https://www.iucngisd.org/gisd/speciesname/Faxonius%2Blimosus']],
  },
  mussel: {
    latin: 'Dreissena polymorpha', park: true, group: 'invertebrate',
    en: ['Zebra mussel', 'Hard surfaces such as stones and submerged wood. Recorded in the museum survey.', 'Plankton and other fine suspended particles.', 'Fastens itself to hard surfaces with byssal threads, often in clusters.', 'Filters the water and moves suspended organic material to the bed.', 'An established alien mussel of Ponto-Caspian origin in Poland.'],
    pl: ['Racicznica zmienna', 'Twarde powierzchnie, na przykład kamienie i zatopione drewno. Odnotowana w badaniach muzeum.', 'Plankton i inne drobne cząstki zawieszone w wodzie.', 'Przytwierdza się do podłoża nićmi bisiorowymi, często w skupiskach.', 'Filtruje wodę i przenosi część zawieszonej materii organicznej na dno.', 'Zadomowiony w Polsce gatunek obcy pochodzenia pontokaspijskiego.'],
    sources: [record(), ['USGS', 'https://nas.er.usgs.gov/queries/factsheet.aspx?SpeciesID=5']],
  },
  lily: {
    latin: 'Nuphar lutea', park: false, group: 'plant',
    en: ['Yellow water-lily', 'Slow or still water. Anchored by a rhizome in muddy sediment.', 'Makes sugars with sunlight and takes up dissolved nutrients.', 'Sends long stalks to the surface, where broad leaves float and yellow flowers open.', 'Floating leaves shade the water; stalks add shelter below.', 'Native aquatic plant in Poland.'],
    pl: ['Grążel żółty', 'Wody stojące i wolno płynące. Kłącze zakotwiczone w mulistym dnie.', 'Wytwarza cukry dzięki światłu i pobiera rozpuszczone substancje odżywcze.', 'Wypuszcza długie ogonki liściowe. Na tafli unoszą się szerokie liście, a nad nią otwierają się żółte kwiaty.', 'Liście zacieniają wodę, a łodygi i ogonki liściowe dają kryjówki.', 'Rodzima roślina wodna w Polsce.'],
    sources: [['The Wildlife Trusts', 'https://www.wildlifetrusts.org/wildlife-explorer/wildflowers/yellow-water-lily']],
  },
  duckweed: {
    latin: 'Lemna minor', park: false, group: 'plant',
    en: ['Common duckweed', 'Sheltered, still sections of ponds, ditches and channels.', 'Uses sunlight and dissolved nutrients to grow.', 'Tiny floating fronds spread across calm water, each with a fine dangling root.', 'Food for some waterbirds. Dense cover reduces light below.', 'Native aquatic plant in Poland.'],
    pl: ['Rzęsa drobna', 'Zaciszne fragmenty stawów, rowów i kanałów o spokojnej wodzie.', 'Do wzrostu wykorzystuje światło i rozpuszczone substancje odżywcze.', 'Drobne pędy unoszą się na tafli. Z każdego zwisa cienki korzeń.', 'Stanowi pokarm niektórych ptaków wodnych. Zwarty kożuch ogranicza dopływ światła w głąb wody.', 'Rodzima roślina wodna w Polsce.'],
    sources: [['The Wildlife Trusts', 'https://www.wildlifetrusts.org/wildlife-explorer/wildflowers/common-duckweed']],
  },
  algae: {
    latin: 'Chlorophyta', park: false, group: 'plankton',
    en: ['Planktonic green algae', 'Suspended in the illuminated water column. This entry represents a group.', 'Use light, dissolved carbon dioxide and nutrients to grow.', 'Biomass can build up when light and nutrients are abundant.', 'Supports grazers and filter feeders. Dense growth shades plants, and decomposing blooms draw down oxygen.', 'A diverse group that includes native freshwater taxa.'],
    pl: ['Zielenice planktonowe', 'Unoszą się w oświetlonej toni wodnej. Wpis przedstawia grupę organizmów.', 'Do wzrostu wykorzystują światło, rozpuszczony dwutlenek węgla i substancje biogenne.', 'Ich biomasa rośnie, gdy światła i substancji odżywczych jest pod dostatkiem.', 'Stanowią pokarm zwierząt filtrujących i innych konsumentów. Gęsty zakwit zacienia rośliny, a jego rozkład zużywa tlen.', 'Zróżnicowana grupa, obejmująca rodzime organizmy słodkowodne.'],
    sources: [['US EPA', 'https://www.epa.gov/caddis/nutrients']],
  },
} satisfies Record<string, Species>;

export type Specimen = keyof typeof wildlife;
export const specimenIds = Object.keys(wildlife) as Specimen[];
export const speciesName = (id: Specimen, language: Language) => wildlife[id][language][0];

export const foodLinks: [Specimen, Specimen][] = [
  ['algae', 'mussel'], ['algae', 'toad'], ['algae', 'crayfish'],
  ['duckweed', 'mallard'], ['duckweed', 'coot'], ['crayfish', 'bullhead'],
  ['roach', 'bullhead'],
];

export const walkItems = {
  mallard: ['Spot a mallard feeding near the bank', 'Wypatrz krzyżówkę żerującą przy brzegu'],
  coot: ['Look for a coot’s white forehead shield', 'Wypatrz białą tarczkę czołową łyski'],
  carp: ['Watch for a carp near the water’s surface', 'Wypatruj karpia tuż pod taflą'],
  reflections: ['Find the Palace reflected in the water', 'Znajdź odbicie Pałacu na Wyspie w wodzie'],
  shallows: ['Look for aquatic plants along a sunny margin', 'Wypatrz rośliny wodne przy nasłonecznionym brzegu'],
} as const;
