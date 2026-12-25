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
      ]),
      define('pokemon', 'Pokémon', 'The original 151, a starter pack.', [
        'Pikachu', 'Charizard', 'Bulbasaur', 'Squirtle',
        'Jigglypuff', 'Meowth', 'Psyduck', 'Snorlax',
        'Gengar', 'Eevee', 'Mewtwo', 'Magikarp',
        'Gyarados', 'Machamp', 'Onix', 'Lapras',
        'Alakazam', 'Vulpix', 'Dragonite', 'Ditto',
      ]),
      define('anime', 'Anime Characters', 'Heroes and rivals from the biggest series.', [
        'Naruto Uzumaki', 'Goku', 'Monkey D. Luffy', 'Vegeta',
        'Light Yagami', 'L', 'Ichigo Kurosaki', 'Edward Elric',
        'Eren Yeager', 'Mikasa Ackerman', 'Levi Ackerman', 'Tanjiro Kamado',
        'Nezuko Kamado', 'Izuku Midoriya', 'All Might', 'Saitama',
        'Sailor Moon', 'Spike Spiegel', 'Gon Freecss', 'Anya Forger',
      ]),
      define('games', 'Video Game Characters', 'Heroes, villains and one famous plumber.', [
        'Mario', 'Luigi', 'Princess Peach', 'Bowser',
        'Yoshi', 'Donkey Kong', 'Link', 'Princess Zelda',
        'Sonic', 'Pac-Man', 'Kirby', 'Master Chief',
        'Lara Croft', 'Kratos', 'Samus Aran', 'Mega Man',
        'Cloud Strife', 'Crash Bandicoot', 'Spyro', 'Ryu',
      ]),
      define('myths', 'Mythical Creatures', 'Legends, beasts and things in the dark.', [
        'Dragon', 'Unicorn', 'Mermaid', 'Phoenix',
        'Griffin', 'Pegasus', 'Centaur', 'Minotaur',
        'Cyclops', 'Medusa', 'Vampire', 'Werewolf',
        'Ghost', 'Zombie', 'Troll', 'Fairy',
        'Leprechaun', 'Bigfoot', 'Loch Ness Monster', 'Kraken',
      ]),
      define('fairytales', 'Fairy-Tale Characters', 'Once upon a time, someone had a secret.', [
        'Cinderella', 'Snow White', 'Sleeping Beauty', 'Rapunzel',
        'Little Red Riding Hood', 'Big Bad Wolf', 'Goldilocks', 'Hansel',
        'Gretel', 'Ugly Duckling', 'Pinocchio', 'Peter Pan',
        'Captain Hook', 'Aladdin', 'Robin Hood', 'Humpty Dumpty',
        'Gingerbread Man', 'Tooth Fairy', 'Puss in Boots', 'Frog Prince',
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
      ]),
      define('wild', 'Wild Animals', 'Savanna, jungle and tundra.', [
        'Lion', 'Tiger', 'Elephant', 'Giraffe',
        'Zebra', 'Gorilla', 'Kangaroo', 'Koala',
        'Giant Panda', 'Polar Bear', 'Grizzly Bear', 'Wolf',
        'Cheetah', 'Hippopotamus', 'Rhinoceros', 'Crocodile',
        'Camel', 'Sloth', 'Moose', 'Red Fox',
      ]),
      define('sea', 'Sea Creatures', 'Fins, shells and tentacles.', [
        'Shark', 'Dolphin', 'Blue Whale', 'Orca',
        'Octopus', 'Squid', 'Jellyfish', 'Sea Turtle',
        'Seahorse', 'Starfish', 'Crab', 'Lobster',
        'Clownfish', 'Stingray', 'Seal', 'Walrus',
        'Pufferfish', 'Manatee', 'Swordfish', 'Narwhal',
      ]),
      define('birds', 'Birds', 'Wings, beaks and feathers.', [
        'Bald Eagle', 'Hawk', 'Owl', 'Penguin',
        'Flamingo', 'Parrot', 'Peacock', 'Ostrich',
        'Hummingbird', 'Toucan', 'Pelican', 'Robin',
        'Blue Jay', 'Cardinal', 'Crow', 'Seagull',
        'Swan', 'Woodpecker', 'Pigeon', 'Duck',
      ]),
      define('farm', 'Farm Animals', 'Barns, ponds and pastures.', [
        'Cow', 'Pig', 'Sheep', 'Goat',
        'Horse', 'Donkey', 'Chicken', 'Rooster',
        'Turkey', 'Goose', 'Duck', 'Rabbit',
        'Llama', 'Alpaca', 'Bull', 'Pony',
        'Sheepdog', 'Barn Cat', 'Honeybee', 'Quail',
      ]),
      define('pets', 'Pets', 'Furry, feathered and scaly roommates.', [
        'Dog', 'Cat', 'Hamster', 'Guinea Pig',
        'Rabbit', 'Goldfish', 'Parrot', 'Budgie',
        'Canary', 'Ferret', 'Gerbil', 'Mouse',
        'Rat', 'Chinchilla', 'Hedgehog', 'Tortoise',
        'Gecko', 'Snake', 'Tarantula', 'Hermit Crab',
      ]),
      define('bugs', 'Bugs', 'Small, busy and everywhere.', [
        'Ant', 'Bee', 'Wasp', 'Butterfly',
        'Moth', 'Ladybug', 'Dragonfly', 'Grasshopper',
        'Cricket', 'Beetle', 'Firefly', 'Mosquito',
        'Housefly', 'Cockroach', 'Termite', 'Praying Mantis',
        'Caterpillar', 'Spider', 'Scorpion', 'Centipede',
      ]),
      define('dinosaurs', 'Dinosaurs & Friends', 'Prehistoric giants and Ice Age neighbors.', [
        'T. rex', 'Triceratops', 'Stegosaurus', 'Velociraptor',
        'Brachiosaurus', 'Pterodactyl', 'Ankylosaurus', 'Spinosaurus',
        'Diplodocus', 'Allosaurus', 'Iguanodon', 'Gallimimus',
        'Megalodon', 'Plesiosaur', 'Dilophosaurus', 'Dimetrodon',
        'Woolly Mammoth', 'Saber-Tooth Cat', 'Giant Sloth', 'Dodo',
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
      ]),
      define('veggies', 'Vegetables', 'Eat your greens (and oranges).', [
        'Carrot', 'Broccoli', 'Potato', 'Sweet Potato',
        'Tomato', 'Corn', 'Onion', 'Garlic',
        'Lettuce', 'Spinach', 'Cucumber', 'Bell Pepper',
        'Mushroom', 'Eggplant', 'Celery', 'Peas',
        'Cauliflower', 'Zucchini', 'Asparagus', 'Cabbage',
      ]),
      define('desserts', 'Desserts', 'Save room for these.', [
        'Chocolate Cake', 'Cheesecake', 'Apple Pie', 'Pumpkin Pie',
        'Key Lime Pie', 'Ice Cream', 'Banana Split', 'Brownie',
        'Chocolate Chip Cookie', 'Cupcake', 'Donut', 'Cinnamon Roll',
        'Churro', 'Tiramisu', 'Crème Brûlée', 'Macaron',
        'Baklava', 'Mochi', 'Fudge', 'Cannoli',
      ]),
      define('restaurants', 'Chain Restaurants', 'Drive-thru, dine-in and coffee runs.', [
        "McDonald's", 'Burger King', "Wendy's", 'Taco Bell',
        'Chick-fil-A', 'Subway', 'Chipotle', 'Starbucks',
        "Domino's", 'Pizza Hut', 'KFC', 'Popeyes',
        'Panda Express', "Dunkin'", 'Olive Garden', "Applebee's",
        "Arby's", 'Five Guys', 'Panera Bread', "Chili's",
      ]),
      define('drinks', 'Drinks', 'Hot, cold, fizzy and frothy.', [
        'Water', 'Coffee', 'Tea', 'Hot Chocolate',
        'Milk', 'Orange Juice', 'Apple Juice', 'Lemonade',
        'Cola', 'Root Beer', 'Ginger Ale', 'Iced Tea',
        'Milkshake', 'Smoothie', 'Bubble Tea', 'Energy Drink',
        'Espresso', 'Beer', 'Red Wine', 'Champagne',
      ]),
      define('breakfast', 'Breakfast', 'The most important guess of the day.', [
        'Pancakes', 'Waffles', 'French Toast', 'Bacon',
        'Sausage', 'Scrambled Eggs', 'Fried Egg', 'Omelet',
        'Cereal', 'Oatmeal', 'Granola', 'Yogurt',
        'Bagel', 'Toast', 'Croissant', 'Blueberry Muffin',
        'Hash Browns', 'Breakfast Burrito', 'Biscuits and Gravy', 'Fruit Salad',
      ]),
      define('snacks', 'Snacks', 'Crunchy, salty, sweet and gone.', [
        'Popcorn', 'Potato Chips', 'Pretzels', 'Nachos',
        'Trail Mix', 'Peanuts', 'Almonds', 'Cheese Sticks',
        'Crackers', 'Beef Jerky', 'Granola Bar', 'Rice Cakes',
        'Fruit Snacks', 'Gummy Bears', 'Chocolate Bar', 'Marshmallows',
        'Lollipop', 'Raisins', 'Pickles', 'Hummus',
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
      ]),
      define('musicians', 'Musicians', 'Chart-toppers across the decades.', [
        'Taylor Swift', 'Beyoncé', 'Drake', 'Michael Jackson',
        'Elvis Presley', 'Madonna', 'Rihanna', 'Ed Sheeran',
        'Billie Eilish', 'Bruno Mars', 'Lady Gaga', 'Adele',
        'Eminem', 'Ariana Grande', 'Justin Bieber', 'Bad Bunny',
        'Dolly Parton', 'Freddie Mercury', 'Elton John', 'Bob Marley',
      ]),
      define('soccer', 'Soccer Players', 'Stars of the club and country game.', [
        'Lionel Messi', 'Cristiano Ronaldo', 'Kylian Mbappé', 'Erling Haaland',
        'Neymar Jr', 'Kevin De Bruyne', 'Mohamed Salah', 'Luka Modrić',
        'Robert Lewandowski', 'Vinícius Jr', 'Jude Bellingham', 'Harry Kane',
        'Lamine Yamal', 'Son Heung-min', 'Virgil van Dijk', 'Zlatan Ibrahimović',
        'Karim Benzema', 'Bukayo Saka', 'Pedri', 'Ronaldinho',
      ]),
      define('history', 'Historical Figures', 'Names straight out of the history books.', [
        'Abraham Lincoln', 'George Washington', 'Benjamin Franklin', 'Cleopatra',
        'Julius Caesar', 'Alexander the Great', 'Napoleon Bonaparte', 'Joan of Arc',
        'Queen Elizabeth I', 'Leonardo da Vinci', 'William Shakespeare', 'Galileo Galilei',
        'Isaac Newton', 'Albert Einstein', 'Marie Curie', 'Amelia Earhart',
        'Mahatma Gandhi', 'Martin Luther King Jr.', 'Rosa Parks', 'Nelson Mandela',
      ]),
      define('jobs', 'Jobs', 'Uniforms, tools and early alarms.', [
        'Doctor', 'Nurse', 'Dentist', 'Teacher',
        'Firefighter', 'Police Officer', 'Chef', 'Farmer',
        'Pilot', 'Astronaut', 'Lawyer', 'Judge',
        'Plumber', 'Electrician', 'Carpenter', 'Mechanic',
        'Hairdresser', 'Photographer', 'Librarian', 'Veterinarian',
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
      ]),
      define('landmarks', 'World Landmarks', 'Famous sights from around the globe.', [
        'Eiffel Tower', 'Statue of Liberty', 'Great Wall of China', 'Taj Mahal',
        'Colosseum', 'Pyramids of Giza', 'Big Ben', 'Sydney Opera House',
        'Machu Picchu', 'Christ the Redeemer', 'Golden Gate Bridge', 'Stonehenge',
        'Leaning Tower of Pisa', 'Mount Rushmore', 'Burj Khalifa', 'Angkor Wat',
        'Petra', 'Niagara Falls', 'Acropolis', 'Brandenburg Gate',
      ]),
      define('states', 'US States', 'Twenty of the fifty, coast to coast.', [
        'California', 'Texas', 'Florida', 'New York',
        'Alaska', 'Hawaii', 'Washington', 'Oregon',
        'Colorado', 'Arizona', 'Nevada', 'Utah',
        'Illinois', 'Michigan', 'Ohio', 'Pennsylvania',
        'Massachusetts', 'Georgia', 'Tennessee', 'Louisiana',
      ]),
      define('cities', 'World Cities', 'Big cities and bright lights.', [
        'Paris', 'London', 'New York City', 'Los Angeles',
        'Toronto', 'Mexico City', 'Rio de Janeiro', 'Tokyo',
        'Beijing', 'Mumbai', 'Bangkok', 'Sydney',
        'Dubai', 'Cairo', 'Cape Town', 'Rome',
        'Barcelona', 'Amsterdam', 'Istanbul', 'Moscow',
      ]),
      define('space', 'Outer Space', 'Planets, probes and the great beyond.', [
        'Sun', 'Moon', 'Mercury', 'Venus',
        'Earth', 'Mars', 'Jupiter', 'Saturn',
        'Uranus', 'Neptune', 'Pluto', 'Comet',
        'Meteor', 'Asteroid Belt', 'Black Hole', 'Milky Way',
        'North Star', 'Space Station', 'Space Telescope', 'Mars Rover',
      ]),
      define('town', 'Around Town', 'Errands, outings and places to meet.', [
        'Library', 'Hospital', 'School', 'Fire Station',
        'Police Station', 'Post Office', 'Bank', 'Supermarket',
        'Bakery', 'Pharmacy', 'Movie Theater', 'Museum',
        'Zoo', 'Park', 'Gym', 'Swimming Pool',
        'Train Station', 'Airport', 'Gas Station', 'Hotel',
      ]),
    ],
  },
  {
    id: 'things',
    name: 'Things',
    categories: [
      define('clothes', 'Clothes', 'Check the closet.', [
        'T-Shirt', 'Jeans', 'Sweater', 'Hoodie',
        'Jacket', 'Raincoat', 'Dress', 'Skirt',
        'Shorts', 'Suit', 'Tie', 'Pajamas',
        'Socks', 'Sneakers', 'Boots', 'Sandals',
        'High Heels', 'Scarf', 'Gloves', 'Baseball Cap',
      ]),
      define('kitchen', 'Kitchen Things', 'Drawers, counters and cupboards.', [
        'Fork', 'Spoon', 'Knife', 'Plate',
        'Bowl', 'Mug', 'Frying Pan', 'Cooking Pot',
        'Kettle', 'Toaster', 'Microwave', 'Oven',
        'Refrigerator', 'Dishwasher', 'Blender', 'Whisk',
        'Spatula', 'Rolling Pin', 'Can Opener', 'Cutting Board',
      ]),
      define('tools', 'Tools', 'Fix it, build it, dig it.', [
        'Hammer', 'Screwdriver', 'Wrench', 'Pliers',
        'Handsaw', 'Power Drill', 'Tape Measure', 'Level',
        'Axe', 'Chainsaw', 'Ladder', 'Shovel',
        'Rake', 'Wheelbarrow', 'Lawn Mower', 'Garden Hose',
        'Paintbrush', 'Flashlight', 'Toolbox', 'Crowbar',
      ]),
      define('vehicles', 'Vehicles', 'Wheels, wings and water.', [
        'Car', 'Bus', 'Taxi', 'Pickup Truck',
        'Motorcycle', 'Bicycle', 'Scooter', 'Skateboard',
        'Train', 'Subway', 'Airplane', 'Helicopter',
        'Hot Air Balloon', 'Rocket', 'Sailboat', 'Submarine',
        'Cruise Ship', 'Ambulance', 'Fire Truck', 'Tractor',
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
      ]),
      define('instruments', 'Musical Instruments', 'Strum it, blow it, bang it.', [
        'Piano', 'Guitar', 'Electric Guitar', 'Violin',
        'Cello', 'Harp', 'Banjo', 'Ukulele',
        'Flute', 'Clarinet', 'Saxophone', 'Trumpet',
        'Trombone', 'Tuba', 'Drums', 'Tambourine',
        'Xylophone', 'Accordion', 'Bagpipes', 'Harmonica',
      ]),
      define('toys', 'Toys & Games', 'Rainy days and birthday wishes.', [
        'Teddy Bear', 'Doll', 'Toy Car', 'Train Set',
        'Building Blocks', 'Jigsaw Puzzle', 'Yo-Yo', 'Kite',
        'Jump Rope', 'Bouncy Ball', 'Marbles', 'Spinning Top',
        'Water Gun', 'Rocking Horse', 'Dollhouse', 'Robot',
        'Playing Cards', 'Chess', 'Checkers', 'Dominoes',
      ]),
      define('hobbies', 'Hobbies', 'What people do when nobody asks.', [
        'Reading', 'Painting', 'Photography', 'Gardening',
        'Cooking', 'Baking', 'Knitting', 'Fishing',
        'Camping', 'Hiking', 'Dancing', 'Singing',
        'Yoga', 'Running', 'Cycling', 'Birdwatching',
        'Stargazing', 'Pottery', 'Woodworking', 'Magic Tricks',
      ]),
    ],
  },
];

/** Extra themes for a category, e.g. { farm: ['nature'] }. */
const ALSO_IN = {
  games: ['fun'],
  soccer: ['fun'],
  instruments: ['things'],
  toys: ['things'],
};

export const CATEGORIES = GROUPS.flatMap((g) =>
  g.categories.map((c) => ({ ...c, themes: [g.id, ...(ALSO_IN[c.id] ?? [])] })),
);

/** Selected on a first visit. */
export const DEFAULT_CATEGORY_ID = 'dogs';

export const getCategory = (id) => CATEGORIES.find((c) => c.id === id);
export const getItem = (categoryId, itemId) =>
  getCategory(categoryId)?.items.find((i) => i.id === itemId);
