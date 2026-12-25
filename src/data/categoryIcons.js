/** One Phosphor icon per category id, drawn in duotone by <Icon>. MIT license, see docs/ASSETS.md. */
import {
  Bank, Bird, Buildings, Cake, Carrot, Crown, Dog, FilmSlate, Fish, Flag, GameController, Hamburger,
  Lightning, MapTrifold, MicrophoneStage, Orange, PawPrint, SoccerBall, Sword, Television,
} from '@phosphor-icons/react';

export const CATEGORY_ICONS = {
  cartoons: Television,
  pokemon: Lightning,
  anime: Sword,
  games: GameController,
  dogs: Dog,
  wild: PawPrint,
  sea: Fish,
  birds: Bird,
  fruits: Orange,
  veggies: Carrot,
  desserts: Cake,
  restaurants: Hamburger,
  actors: FilmSlate,
  musicians: MicrophoneStage,
  soccer: SoccerBall,
  history: Crown,
  countries: Flag,
  landmarks: Bank,
  states: MapTrifold,
  cities: Buildings,
};
