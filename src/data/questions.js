import { getCategory } from './categories.js';

/** One question to show how asking works. The same for everyone, so it never hints at a card that was dealt. */
const EXAMPLES = {
  cartoons: 'Are they an animal?', pokemon: 'Can it fly?', anime: 'Do they fight with a sword?', games: 'Are they human?', myths: 'Does it have wings?',
  dogs: 'Is it a small dog?', wild: 'Does it eat meat?', sea: 'Does it have a shell?', birds: 'Can it fly?', bugs: 'Does it have wings?', dinosaurs: 'Did it eat meat?',
  fruits: 'Do you peel it?', desserts: 'Is it served cold?', restaurants: 'Do they sell burgers?', drinks: 'Is it served hot?', candy: 'Does it have chocolate?', fastfood: 'Does it have meat?',
  actors: 'Have they played a superhero?', musicians: 'Are they still alive?', soccer: 'Are they still playing?', history: 'Did they lead a country?', nba: 'Are they still playing?',
  countries: 'Is it in Europe?', landmarks: 'Is it in Europe?', states: 'Does it touch an ocean?', cities: 'Is it by the sea?', space: 'Is it a planet?', fictional: 'Is there magic there?',
  movies: 'Is it animated?', tvshows: 'Is it a comedy?', superheroes: 'Can they fly?', villains: 'Are they human?', disney: 'Are they human?', starwars: 'Do they use a lightsaber?', harrypotter: 'Are they a student?',
  sports: 'Do you use a ball?', instruments: 'Does it have strings?', memes: 'Is there an animal in it?', boardgames: 'Does it use dice?', cars: 'Is it a German brand?',
};
/** Null for a category a player made: nobody knows what fits it. */
export const exampleFor = (id) => (getCategory(id) && Object.hasOwn(EXAMPLES, id) ? EXAMPLES[id] : null);
