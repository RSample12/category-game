// Copies only the icons the asset lab shows out of the full Iconify sets.
// Run after changing a list below:  npm run lab:icons
import { readFileSync, writeFileSync } from 'node:fs';

// game-icons is CC BY 3.0: every icon needs its artist credited, so the artist is part of the list.
const GAME = {
  cartoons: ['balloon-dog', 'Delapouite'], pokemon: ['pokecog', 'Lorc'], anime: ['ninja-mask', 'Lorc'], games: ['gamepad', 'Delapouite'],
  dogs: ['sitting-dog', 'Delapouite'], wild: ['lion', 'Lorc'], sea: ['octopus', 'Lorc'], birds: ['parrot-head', 'Lorc'],
  fruits: ['shiny-apple', 'Lorc'], veggies: ['carrot', 'Delapouite'], desserts: ['donut', 'Delapouite'], restaurants: ['hamburger', 'Delapouite'],
  actors: ['clapperboard', 'Delapouite'], musicians: ['microphone', 'Delapouite'], soccer: ['soccer-ball', 'Delapouite'], history: ['crown', 'Lorc'],
  countries: ['earth-america', 'Delapouite'], landmarks: ['pisa-tower', 'Delapouite'], states: ['usa-flag', 'Delapouite'], cities: ['modern-city', 'Delapouite'],
  guess: ['magnifying-glass', 'Lorc'], secret: ['plain-padlock', 'Delapouite'], deal: ['card-pick', 'Faithtoken'], win: ['trophy', 'Lorc'],
};
const FLUENT = {
  cartoons: 'grinning-cat', pokemon: 'high-voltage', anime: 'crossed-swords', games: 'video-game',
  dogs: 'dog-face', wild: 'lion', sea: 'octopus', birds: 'parrot',
  fruits: 'red-apple', veggies: 'broccoli', desserts: 'doughnut', restaurants: 'hamburger',
  actors: 'clapper-board', musicians: 'microphone', soccer: 'soccer-ball', history: 'crown',
  countries: 'globe-showing-americas', landmarks: 'statue-of-liberty', states: 'world-map', cities: 'cityscape',
  guess: 'magnifying-glass-tilted-left', secret: 'shushing-face', deal: 'party-popper', win: 'trophy',
};

const load = (set) => JSON.parse(readFileSync(new URL(`../node_modules/@iconify-json/${set}/icons.json`, import.meta.url)));
function take(set, name) {
  const icon = set.icons[name];
  if (!icon) throw new Error(`Icon not found: ${name}`);
  return { name, body: icon.body, size: icon.width ?? set.width ?? 16 };
}
const game = load('game-icons');
const fluent = load('fluent-emoji-flat');
const out = {
  game: Object.fromEntries(Object.entries(GAME).map(([k, [n, artist]]) => [k, { ...take(game, n), artist }])),
  fluent: Object.fromEntries(Object.entries(FLUENT).map(([k, n]) => [k, take(fluent, n)])),
};
writeFileSync(new URL('../asset-lab/icons.generated.json', import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
console.log('Wrote asset-lab/icons.generated.json');
