/**
 * Category data
 * -------------
 * Shape:  { id, name, blurb, themes: [group id], items: [{ id, name }] }
 *         Themes are the filters on the "Pick the lineup" screen. A category is written under its
 *         main theme; ALSO_IN lists any others it belongs to. Keep to 7 themes, each with at least 4 categories.
 *
 * - To add a category, add one `define(...)` call below.
 * - To grow a pool, add names to its list. Item ids are slugs of the name, so
 *   they stay stable when you reorder or expand a list.
 * - Later, "sample N items at deal time" belongs inside `dealSecrets()` /
 *   the board setup in src/game/engine.js. Nothing in the UI reads the full
 *   list directly except through `getCategory(id).items`.
 */

import { toCategory } from './own.js';

const slug = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const define = (id, name, blurb, names) => ({
  id,
  name,
  blurb,
  items: names.map((n) => ({ id: `${id}-${slug(n)}`, name: n })),
});

/** Themes, each with the categories that mainly belong to it. */
export const GROUPS = [
  {
    id: 'characters',
    name: 'Characters',
    categories: [
      define('cartoons', 'Cartoon Characters', 'Animated icons from every Saturday morning.', [
        'Mickey Mouse', 'Bugs Bunny', 'Homer Simpson', 'SpongeBob SquarePants',
        'Scooby-Doo', 'Tom', 'Jerry', 'Daffy Duck',
        'Bart Simpson', 'Peter Griffin', 'Stewie Griffin', 'Patrick Star',
        'Fred Flintstone', 'Popeye', 'Donald Duck', 'Goofy',
        'Eric Cartman', 'Rick Sanchez', 'Bluey', 'Tweety',
        'Garfield',
      ]),
      define('pokemon', 'Pokémon', 'The original 151, a starter pack.', [
        'Pikachu', 'Charizard', 'Bulbasaur', 'Squirtle',
        'Jigglypuff', 'Meowth', 'Psyduck', 'Snorlax',
        'Gengar', 'Eevee', 'Mewtwo', 'Magikarp',
        'Gyarados', 'Machamp', 'Onix', 'Lapras',
        'Alakazam', 'Vulpix', 'Dragonite', 'Ditto',
        'Blastoise',
      ]),
      define('anime', 'Anime Characters', 'Heroes and rivals from the biggest series.', [
        'Naruto Uzumaki', 'Goku', 'Monkey D. Luffy', 'Vegeta',
        'Light Yagami', 'L', 'Ichigo Kurosaki', 'Edward Elric',
        'Eren Yeager', 'Mikasa Ackerman', 'Levi Ackerman', 'Tanjiro Kamado',
        'Nezuko Kamado', 'Izuku Midoriya', 'All Might', 'Saitama',
        'Sailor Moon', 'Spike Spiegel', 'Gon Freecss', 'Anya Forger',
        'Astro Boy',
      ]),
      define('games', 'Video Game Characters', 'Heroes, villains and one famous plumber.', [
        'Mario', 'Luigi', 'Princess Peach', 'Bowser',
        'Yoshi', 'Donkey Kong', 'Link', 'Princess Zelda',
        'Sonic', 'Pac-Man', 'Kirby', 'Master Chief',
        'Lara Croft', 'Kratos', 'Samus Aran', 'Mega Man',
        'Cloud Strife', 'Crash Bandicoot', 'Spyro', 'Ryu',
        'Tails',
      ]),
      define('myths', 'Mythical Creatures', 'Legends, beasts and things in the dark.', [
        'Dragon', 'Unicorn', 'Mermaid', 'Phoenix',
        'Griffin', 'Pegasus', 'Centaur', 'Minotaur',
        'Cyclops', 'Medusa', 'Vampire', 'Werewolf',
        'Ghost', 'Zombie', 'Troll', 'Fairy',
        'Leprechaun', 'Bigfoot', 'Loch Ness Monster', 'Kraken',
        'Genie',
      ]),
    ],
  },
  {
    id: 'animals',
    name: 'Animals',
    categories: [
      define('dogs', 'Dog Breeds', 'Herders, lap dogs and giants.', [
        'Labrador Retriever', 'Golden Retriever', 'German Shepherd', 'Poodle',
        'Bulldog', 'Beagle', 'Dachshund', 'Chihuahua',
        'Siberian Husky', 'Corgi', 'Pug', 'Boxer',
        'Great Dane', 'Border Collie', 'Shih Tzu', 'Dalmatian',
        'Rottweiler', 'Doberman Pinscher', 'Australian Shepherd', 'Saint Bernard',
        'Greyhound',
      ]),
      define('wild', 'Wild Animals', 'Savanna, jungle and tundra.', [
        'Lion', 'Tiger', 'Elephant', 'Giraffe',
        'Zebra', 'Gorilla', 'Kangaroo', 'Koala',
        'Giant Panda', 'Polar Bear', 'Grizzly Bear', 'Wolf',
        'Cheetah', 'Hippopotamus', 'Rhinoceros', 'Crocodile',
        'Camel', 'Sloth', 'Moose', 'Red Fox',
        'Hyena',
      ]),
      define('sea', 'Sea Creatures', 'Fins, shells and tentacles.', [
        'Shark', 'Dolphin', 'Blue Whale', 'Orca',
        'Octopus', 'Squid', 'Jellyfish', 'Sea Turtle',
        'Seahorse', 'Starfish', 'Crab', 'Lobster',
        'Clownfish', 'Stingray', 'Seal', 'Walrus',
        'Pufferfish', 'Manatee', 'Swordfish', 'Narwhal',
        'Sea Otter',
      ]),
      define('birds', 'Birds', 'Wings, beaks and feathers.', [
        'Bald Eagle', 'Hawk', 'Owl', 'Penguin',
        'Flamingo', 'Parrot', 'Peacock', 'Ostrich',
        'Hummingbird', 'Toucan', 'Pelican', 'Robin',
        'Blue Jay', 'Cardinal', 'Crow', 'Seagull',
        'Swan', 'Woodpecker', 'Pigeon', 'Duck',
        'Vulture',
      ]),
      define('bugs', 'Bugs', 'Small, busy and everywhere.', [
        'Ant', 'Bee', 'Wasp', 'Butterfly',
        'Moth', 'Ladybug', 'Dragonfly', 'Grasshopper',
        'Cricket', 'Beetle', 'Firefly', 'Mosquito',
        'Housefly', 'Cockroach', 'Termite', 'Praying Mantis',
        'Caterpillar', 'Spider', 'Scorpion', 'Centipede',
        'Stick Insect',
      ]),
      define('dinosaurs', 'Dinosaurs & Friends', 'Prehistoric giants and Ice Age neighbors.', [
        'T. rex', 'Triceratops', 'Stegosaurus', 'Velociraptor',
        'Brachiosaurus', 'Pterodactyl', 'Ankylosaurus', 'Spinosaurus',
        'Diplodocus', 'Allosaurus', 'Iguanodon', 'Gallimimus',
        'Megalodon', 'Plesiosaur', 'Dilophosaurus', 'Dimetrodon',
        'Woolly Mammoth', 'Saber-Tooth Cat', 'Giant Sloth', 'Dodo',
        'Woolly Rhino',
      ]),
    ],
  },
  {
    id: 'food',
    name: 'Food',
    categories: [
      define('fruits', 'Fruits', 'Peel it, slice it, pit it.', [
        'Apple', 'Banana', 'Strawberry', 'Watermelon',
        'Pineapple', 'Mango', 'Grape', 'Lemon',
        'Cherry', 'Kiwi', 'Peach', 'Blueberry',
        'Coconut', 'Avocado', 'Pomegranate', 'Orange',
        'Pear', 'Raspberry', 'Papaya', 'Grapefruit',
        'Plum',
      ]),
      define('desserts', 'Desserts', 'Save room for these.', [
        'Chocolate Cake', 'Cheesecake', 'Apple Pie', 'Pumpkin Pie',
        'Key Lime Pie', 'Ice Cream', 'Banana Split', 'Brownie',
        'Chocolate Chip Cookie', 'Cupcake', 'Donut', 'Cinnamon Roll',
        'Churro', 'Tiramisu', 'Crème Brûlée', 'Macaron',
        'Baklava', 'Mochi', 'Fudge', 'Cannoli',
        'Rice Pudding',
      ]),
      define('restaurants', 'Chain Restaurants', 'Drive-thru, dine-in and coffee runs.', [
        "McDonald's", 'Burger King', "Wendy's", 'Taco Bell',
        'Chick-fil-A', 'Subway', 'Chipotle', 'Starbucks',
        "Domino's", 'Pizza Hut', 'KFC', 'Popeyes',
        'Panda Express', "Dunkin'", 'Olive Garden', "Applebee's",
        "Arby's", 'Five Guys', 'Panera Bread', "Chili's",
        'Dairy Queen',
      ]),
      define('drinks', 'Drinks', 'Hot, cold, fizzy and frothy.', [
        'Water', 'Coffee', 'Tea', 'Hot Chocolate',
        'Milk', 'Orange Juice', 'Apple Juice', 'Lemonade',
        'Cola', 'Root Beer', 'Ginger Ale', 'Iced Tea',
        'Milkshake', 'Smoothie', 'Bubble Tea', 'Energy Drink',
        'Espresso', 'Beer', 'Red Wine', 'Champagne',
        'Coconut Water',
      ]),
      define('candy', 'Candy', 'The whole Halloween haul.', [
        "M&M's", 'Skittles', 'Snickers',
        'Twix', 'KitKat', "Reese's",
        "Hershey's Kisses", 'Milky Way', 'Butterfinger',
        'Sour Patch Kids', 'Starburst', 'Jolly Rancher',
        'Twizzlers', 'Nerds', 'Haribo Gummy Bears',
        'Tootsie Roll', 'Pez', 'Candy Corn',
        'Jelly Beans', 'Toblerone', 'Ferrero Rocher',
      ]),
      define('fastfood', 'Fast-Food Orders', 'Would you like a guess with that?', [
        'Big Mac', 'Whopper', 'Chicken Nuggets',
        'French Fries', 'Curly Fries', 'Onion Rings',
        'Hot Dog', 'Corn Dog', 'Crunchwrap Supreme',
        'Taco', 'Burrito Bowl', 'Pepperoni Pizza',
        'Fried Chicken Bucket', 'Chicken Sandwich', 'Footlong Sub',
        'Cheeseburger', 'Mozzarella Sticks', 'Milkshake',
        'Blizzard', 'Frappuccino', 'Filet-O-Fish',
      ]),
    ],
  },
  {
    id: 'people',
    name: 'People',
    categories: [
      define('actors', 'Actors', 'Leading names from the big screen.', [
        'Tom Hanks', 'Leonardo DiCaprio', 'Brad Pitt', 'Denzel Washington',
        'Robert De Niro', 'Morgan Freeman', 'Will Smith', 'Johnny Depp',
        'Tom Cruise', 'Dwayne Johnson', 'Ryan Reynolds', 'Keanu Reeves',
        'Margot Robbie', 'Scarlett Johansson', 'Zendaya', 'Jennifer Lawrence',
        'Meryl Streep', 'Emma Stone', 'Chris Hemsworth', 'Robert Downey Jr.',
        'Julia Roberts',
      ]),
      define('musicians', 'Musicians', 'Chart-toppers across the decades.', [
        'Taylor Swift', 'Beyoncé', 'Drake', 'Michael Jackson',
        'Elvis Presley', 'Madonna', 'Rihanna', 'Ed Sheeran',
        'Billie Eilish', 'Bruno Mars', 'Lady Gaga', 'Adele',
        'Eminem', 'Ariana Grande', 'Justin Bieber', 'Bad Bunny',
        'Dolly Parton', 'Freddie Mercury', 'Elton John', 'Bob Marley',
        'Whitney Houston',
      ]),
      define('soccer', 'Soccer Players', 'Stars of the club and country game.', [
        'Lionel Messi', 'Cristiano Ronaldo', 'Kylian Mbappé', 'Erling Haaland',
        'Neymar Jr', 'Kevin De Bruyne', 'Mohamed Salah', 'Luka Modrić',
        'Robert Lewandowski', 'Vinícius Jr', 'Jude Bellingham', 'Harry Kane',
        'Lamine Yamal', 'Son Heung-min', 'Virgil van Dijk', 'Zlatan Ibrahimović',
        'Karim Benzema', 'Bukayo Saka', 'Pedri', 'Ronaldinho',
        'Sergio Ramos',
      ]),
      define('history', 'Historical Figures', 'Names straight out of the history books.', [
        'Abraham Lincoln', 'George Washington', 'Benjamin Franklin', 'Cleopatra',
        'Julius Caesar', 'Alexander the Great', 'Napoleon Bonaparte', 'Joan of Arc',
        'Queen Elizabeth I', 'Leonardo da Vinci', 'William Shakespeare', 'Galileo Galilei',
        'Isaac Newton', 'Albert Einstein', 'Marie Curie', 'Amelia Earhart',
        'Mahatma Gandhi', 'Martin Luther King Jr.', 'Rosa Parks', 'Nelson Mandela',
        'Genghis Khan',
      ]),
      define('nba', 'NBA Players', 'Legends, rings and signature shoes.', [
        'Michael Jordan', 'LeBron James', 'Kobe Bryant',
        'Stephen Curry', "Shaquille O'Neal", 'Magic Johnson',
        'Larry Bird', 'Kevin Durant', 'Giannis Antetokounmpo',
        'Nikola Jokić', 'Luka Dončić', 'James Harden',
        'Russell Westbrook', 'Tim Duncan', 'Allen Iverson',
        'Kareem Abdul-Jabbar', 'Wilt Chamberlain', 'Dennis Rodman',
        'Charles Barkley', 'Victor Wembanyama', 'Joel Embiid',
      ]),
    ],
  },
  {
    id: 'places',
    name: 'Places',
    categories: [
      define('countries', 'Countries', 'Nations from every corner of the map.', [
        'United States', 'Canada', 'Mexico', 'Brazil',
        'Argentina', 'United Kingdom', 'France', 'Germany',
        'Italy', 'Spain', 'Egypt', 'South Africa',
        'Nigeria', 'India', 'China', 'Japan',
        'South Korea', 'Australia', 'Russia', 'Turkey',
        'Greece',
      ]),
      define('landmarks', 'World Landmarks', 'Famous sights from around the globe.', [
        'Eiffel Tower', 'Statue of Liberty', 'Great Wall of China', 'Taj Mahal',
        'Colosseum', 'Pyramids of Giza', 'Big Ben', 'Sydney Opera House',
        'Machu Picchu', 'Christ the Redeemer', 'Golden Gate Bridge', 'Stonehenge',
        'Leaning Tower of Pisa', 'Mount Rushmore', 'Burj Khalifa', 'Angkor Wat',
        'Petra', 'Niagara Falls', 'Acropolis', 'Brandenburg Gate',
        'Hollywood Sign',
      ]),
      define('states', 'US States', 'Twenty-one of the fifty, coast to coast.', [
        'California', 'Texas', 'Florida', 'New York',
        'Alaska', 'Hawaii', 'Washington', 'Oregon',
        'Colorado', 'Arizona', 'Nevada', 'Utah',
        'Illinois', 'Michigan', 'Ohio', 'Pennsylvania',
        'Massachusetts', 'Georgia', 'Tennessee', 'Louisiana',
        'Virginia',
      ]),
      define('cities', 'World Cities', 'Big cities and bright lights.', [
        'Paris', 'London', 'New York City', 'Los Angeles',
        'Toronto', 'Mexico City', 'Rio de Janeiro', 'Tokyo',
        'Beijing', 'Mumbai', 'Bangkok', 'Sydney',
        'Dubai', 'Cairo', 'Cape Town', 'Rome',
        'Barcelona', 'Amsterdam', 'Istanbul', 'Moscow',
        'Singapore',
      ]),
      define('space', 'Outer Space', 'Planets, probes and the great beyond.', [
        'Sun', 'Moon', 'Mercury', 'Venus',
        'Earth', 'Mars', 'Jupiter', 'Saturn',
        'Uranus', 'Neptune', 'Pluto', 'Comet',
        'Meteor', 'Asteroid Belt', 'Black Hole', 'Milky Way',
        'North Star', 'Space Station', 'Space Telescope', 'Mars Rover',
        'Satellite',
      ]),
      define('fictional', 'Fictional Places', 'Worth a visit, if only you could.', [
        'Hogwarts', 'Gotham City', 'Wakanda',
        'Narnia', 'Neverland', 'Middle-earth',
        'Atlantis', 'Bikini Bottom', 'Springfield',
        'Jurassic Park', 'Emerald City', 'Wonderland',
        'Westeros', 'Hyrule', 'Mushroom Kingdom',
        'Death Star', 'Tatooine', 'Pandora',
        'Metropolis', 'Asgard', "Willy Wonka's Factory",
      ]),
    ],
  },
  {
    id: 'movies',
    name: 'Movies',
    categories: [
      define('movies', 'Movies', 'Blockbusters everyone has an opinion on.', [
        'Titanic', 'Jaws', 'Star Wars',
        'Jurassic Park', 'The Lion King', 'Toy Story',
        'Frozen', 'Shrek', 'Finding Nemo',
        'The Matrix', 'Avatar', 'Forrest Gump',
        'The Godfather', 'Rocky', 'Home Alone',
        'Ghostbusters', 'E.T.', 'Back to the Future',
        'Black Panther', 'Barbie', 'The Wizard of Oz',
      ]),
      define('tvshows', 'TV Shows', 'Just one more episode.', [
        'Friends', 'The Office', 'Seinfeld',
        'Breaking Bad', 'Game of Thrones', 'Stranger Things',
        'The Simpsons', 'SpongeBob', "Grey's Anatomy",
        'The Walking Dead', 'Squid Game', 'Wednesday',
        'The Crown', 'Lost', 'Survivor',
        'Jeopardy!', 'The Bachelor', 'American Idol',
        'Sesame Street', 'Doctor Who', 'The Sopranos',
      ]),
      define('superheroes', 'Superheroes', 'Capes, claws and secret identities.', [
        'Superman', 'Batman', 'Spider-Man',
        'Wonder Woman', 'Iron Man', 'Captain America',
        'Thor', 'Hulk', 'Black Widow',
        'Black Panther', 'The Flash', 'Aquaman',
        'Wolverine', 'Deadpool', 'Captain Marvel',
        'Doctor Strange', 'Ant-Man', 'Robin',
        'Supergirl', 'Groot', 'Storm',
      ]),
      define('villains', 'Famous Villains', 'Bad guys worth rooting for.', [
        'The Joker', 'Darth Vader', 'Thanos',
        'Voldemort', 'Loki', 'Hannibal Lecter',
        'Freddy Krueger', 'Jason Voorhees', 'Pennywise',
        'Dracula', 'Maleficent', 'Cruella de Vil',
        'Scar', 'Ursula', 'Captain Hook',
        'Sauron', 'Harley Quinn', 'Catwoman',
        'Lex Luthor', 'Wicked Witch', 'Dr. Evil',
      ]),
      define('disney', 'Disney & Pixar', 'Princesses, toys and talking animals.', [
        'Mickey Mouse', 'Elsa', 'Moana',
        'Ariel', 'Cinderella', 'Snow White',
        'Belle', 'Mulan', 'Rapunzel',
        'Simba', 'Bambi', 'Dumbo',
        'Peter Pan', 'Tinker Bell', 'Stitch',
        'Genie', 'Buzz Lightyear', 'Woody',
        'Nemo', 'Lightning McQueen', 'Winnie the Pooh',
      ]),
      define('starwars', 'Star Wars', 'A long time ago, one of them was your secret.', [
        'Luke Skywalker', 'Darth Vader', 'Princess Leia',
        'Han Solo', 'Chewbacca', 'Yoda',
        'Obi-Wan Kenobi', 'R2-D2', 'C-3PO',
        'Boba Fett', 'Grogu', 'The Mandalorian',
        'Kylo Ren', 'Rey', 'Finn',
        'Darth Maul', 'Jabba the Hutt', 'Emperor Palpatine',
        'Padmé Amidala', 'Ahsoka Tano', 'BB-8',
      ]),
      define('harrypotter', 'Harry Potter', 'Wands out. No peeking with magic.', [
        'Harry Potter', 'Ron Weasley', 'Hermione Granger',
        'Albus Dumbledore', 'Severus Snape', 'Lord Voldemort',
        'Draco Malfoy', 'Rubeus Hagrid', 'Sirius Black',
        'Dobby', 'Hedwig', 'Luna Lovegood',
        'Neville Longbottom', 'Ginny Weasley', 'Bellatrix Lestrange',
        'Minerva McGonagall', 'Dolores Umbridge', 'Remus Lupin',
        'Cedric Diggory', 'Fred Weasley', 'Lucius Malfoy',
      ]),
    ],
  },
  {
    id: 'fun',
    name: 'Fun',
    categories: [
      define('sports', 'Sports', 'Balls, blades, bats and brawls.', [
        'Soccer', 'Basketball', 'Baseball', 'Football',
        'Tennis', 'Golf', 'Ice Hockey', 'Volleyball',
        'Rugby', 'Cricket', 'Swimming', 'Surfing',
        'Skiing', 'Figure Skating', 'Gymnastics', 'Boxing',
        'Table Tennis', 'Bowling', 'Archery', 'Horse Racing',
        'Wrestling',
      ]),
      define('instruments', 'Musical Instruments', 'Strum it, blow it, bang it.', [
        'Piano', 'Guitar', 'Electric Guitar', 'Violin',
        'Cello', 'Harp', 'Banjo', 'Ukulele',
        'Flute', 'Clarinet', 'Saxophone', 'Trumpet',
        'Trombone', 'Tuba', 'Drums', 'Tambourine',
        'Xylophone', 'Accordion', 'Bagpipes', 'Harmonica',
        'Triangle',
      ]),
      define('memes', 'Famous Memes', 'You have definitely sent one of these.', [
        'Doge', 'Grumpy Cat', 'Nyan Cat',
        'Keyboard Cat', 'Woman Yelling at Cat', 'Distracted Boyfriend',
        'Success Kid', 'Disaster Girl', 'Bad Luck Brian',
        'Hide the Pain Harold', 'Side-Eyeing Chloe', 'Crying Jordan',
        'Surprised Pikachu', 'Mocking SpongeBob', 'Kermit Sipping Tea',
        'This Is Fine', 'Trollface', 'Rickroll',
        'Harlem Shake', 'Gangnam Style', 'Ice Bucket Challenge',
      ]),
      define('boardgames', 'Board Games', 'Friendships end here.', [
        'Monopoly', 'Scrabble', 'Clue',
        'Risk', 'Candy Land', 'Battleship',
        'Connect Four', 'Jenga', 'Operation',
        'Chess', 'Checkers', 'Catan',
        'Uno', 'Twister', 'Trivial Pursuit',
        'Sorry!', 'The Game of Life', 'Pictionary',
        'Mouse Trap', 'Guess Who?', 'Ticket to Ride',
      ]),
      define('cars', 'Car Brands', 'Daily drivers and dream garages.', [
        'Ferrari', 'Lamborghini', 'Porsche',
        'Tesla', 'BMW', 'Mercedes-Benz',
        'Audi', 'Ford', 'Chevrolet',
        'Toyota', 'Honda', 'Jeep',
        'Rolls-Royce', 'Bentley', 'Volkswagen',
        'Mini', 'Subaru', 'Nissan',
        'Volvo', 'Bugatti', 'Aston Martin',
      ]),
    ],
  },
];

/** Extra themes for a category, e.g. { farm: ['nature'] }. */
const ALSO_IN = {
  games: ['fun'],
  superheroes: ['characters'],
  villains: ['characters'],
  disney: ['characters'],
  starwars: ['characters'],
  harrypotter: ['characters'],
  actors: ['movies'],
  soccer: ['fun'],
  nba: ['fun'],
};

export const CATEGORIES = GROUPS.flatMap((g) =>
  g.categories.map((c) => ({ ...c, themes: [g.id, ...(ALSO_IN[c.id] ?? [])] })),
);

/** The order people see them in, on Home and in the list. */
export const A_TO_Z = [...CATEGORIES].sort((a, b) => a.name.localeCompare(b.name));

/** Selected on a first visit. */
export const DEFAULT_CATEGORY_ID = 'dogs';

/**
 * Categories people made. `setYours` holds the ones on this phone (lib/yours.js keeps it up to date).
 * `lend` holds the one being played in a room, which may be somebody else's, and wins over yours: the
 * room plays the cards it was opened with. The server lends one before each request. A phone also
 * keeps earlier ones until it leaves the room, because answers can arrive out of order.
 */
let yours = new Map();
let pooled = new Map(); // from the community, while looking around in it (lib/community.js)
let lent = new Map();
export const setYours = (list) => {
  yours = new Map(list.map((own) => [own.id, toCategory(own)]));
};
export const showPool = (list) => {
  pooled = new Map(list.map((own) => [own.id, toCategory(own)]));
};
export const lend = (own, keep = false) => {
  if (!keep) lent = new Map();
  if (own) lent.set(own.id, toCategory(own));
};

export const isOurs = (id) => CATEGORIES.some((c) => c.id === id);
export const getCategory = (id) => CATEGORIES.find((c) => c.id === id) ?? lent.get(id) ?? yours.get(id) ?? pooled.get(id);
/** What analytics may know: never anything about a category somebody made. */
export const publicId = (id) => (isOurs(id) ? id : 'own');
export const getItem = (categoryId, itemId) =>
  getCategory(categoryId)?.items.find((i) => i.id === itemId);
