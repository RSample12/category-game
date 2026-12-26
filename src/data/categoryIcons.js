/** One Phosphor icon per category id, drawn in duotone by <Icon>. MIT license, see docs/ASSETS.md. */
import {
  Airplane, Backpack, Bicycle, BookOpenText, Camera, CookingPot, Flower, Football, Gift, MusicNotes, Rocket, Sneaker, Tent, Tree,
  Bank, Basketball, Bird, Bone, Buildings, Butterfly, Cake, Car,
  CastleTurret, Coffee, Compass, Cookie, Crown, DiceFive, Dog, FilmSlate,
  Fish, Flag, GameController, Ghost, Guitar, Hamburger, Lightning, MagicWand,
  MapTrifold, MicrophoneStage, MonitorPlay, Orange, PawPrint, Pizza, Planet, Popcorn,
  Robot, ShieldStar, Skull, SmileyWink, SoccerBall, Sword, Television, Trophy,
} from '@phosphor-icons/react';

export const CATEGORY_ICONS = {
  cartoons: Television,
  pokemon: Lightning,
  anime: Sword,
  games: GameController,
  myths: Ghost,
  dogs: Dog,
  wild: PawPrint,
  sea: Fish,
  birds: Bird,
  bugs: Butterfly,
  dinosaurs: Bone,
  fruits: Orange,
  desserts: Cake,
  restaurants: Hamburger,
  drinks: Coffee,
  candy: Cookie,
  fastfood: Pizza,
  actors: FilmSlate,
  musicians: MicrophoneStage,
  soccer: SoccerBall,
  history: Crown,
  nba: Trophy,
  countries: Flag,
  landmarks: Bank,
  states: MapTrifold,
  cities: Buildings,
  space: Planet,
  fictional: Compass,
  movies: Popcorn,
  tvshows: MonitorPlay,
  superheroes: ShieldStar,
  villains: Skull,
  disney: CastleTurret,
  starwars: Robot,
  harrypotter: MagicWand,
  sports: Basketball,
  instruments: Guitar,
  memes: SmileyWink,
  boardgames: DiceFive,
  cars: Car,
};

/** The pictures to choose from for a category you make. The names are saved with it, so keep them. */
export const OWN_ICONS = {
  cake: Cake, paw: PawPrint, pot: CookingPot, coffee: Coffee, backpack: Backpack, book: BookOpenText,
  music: MusicNotes, guitar: Guitar, controller: GameController, television: Television, camera: Camera, popcorn: Popcorn,
  airplane: Airplane, car: Car, bike: Bicycle, tent: Tent, tree: Tree, flower: Flower,
  football: Football, sneaker: Sneaker, crown: Crown, rocket: Rocket, ghost: Ghost, gift: Gift,
};

export const iconOf = (category) => CATEGORY_ICONS[category.id] ?? OWN_ICONS[category.icon] ?? Cake;
