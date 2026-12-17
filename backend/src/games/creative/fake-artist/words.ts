/**
 * Fake Artist: secret words grouped by the category everyone (including the faker) sees.
 * Every word should be drawable in a handful of single lines.
 */
export const FAKE_ARTIST_WORDS: Record<string, string[]> = {
  Animals: [
    'Elephant', 'Giraffe', 'Snake', 'Penguin', 'Crocodile', 'Rabbit', 'Octopus', 'Snail', 'Butterfly', 'Spider',
    'Turtle', 'Kangaroo', 'Owl', 'Shark', 'Camel', 'Peacock', 'Crab', 'Bat', 'Frog', 'Horse',
    'Orangutan', 'Hornbill', 'Jellyfish', 'Flamingo', 'Zebra', 'Mouse', 'Dolphin', 'Lion', 'Duck', 'Squirrel',
  ],
  Food: [
    'Pizza', 'Banana', 'Ice cream cone', 'Watermelon', 'Burger', 'Hot dog', 'Doughnut', 'Fried egg', 'Noodles', 'Sushi',
    'Pineapple', 'Cake', 'Pretzel', 'Cupcake', 'Taco', 'Durian', 'Satay', 'Popcorn', 'Cheese', 'Carrot',
    'Corn', 'Strawberry', 'Grapes', 'Croissant', 'Lollipop', 'Chicken drumstick', 'Mushroom', 'Cookie', 'Coconut', 'Apple',
  ],
  'Around the house': [
    'Chair', 'Lamp', 'Bed', 'Toilet', 'Sofa', 'Clock', 'Ceiling fan', 'Television', 'Door', 'Window',
    'Bathtub', 'Mirror', 'Stairs', 'Kettle', 'Umbrella', 'Broom', 'Pillow', 'Fridge', 'Washing machine', 'Toothbrush',
    'Candle', 'Key', 'Teapot', 'Bookshelf', 'Curtains',
  ],
  Transport: [
    'Bicycle', 'Helicopter', 'Train', 'Sailboat', 'Rocket', 'Motorcycle', 'Bus', 'Hot air balloon', 'Submarine', 'Tractor',
    'Aeroplane', 'Skateboard', 'Fire engine', 'Ambulance', 'Taxi', 'Canoe', 'Scooter', 'Truck', 'Cable car', 'Ship',
  ],
  Jobs: [
    'Doctor', 'Firefighter', 'Chef', 'Police officer', 'Astronaut', 'Pilot', 'Farmer', 'Teacher', 'Painter', 'Dentist',
    'Pirate', 'Magician', 'Footballer', 'Builder', 'Postman', 'Nurse', 'Scientist', 'Clown', 'Fisherman', 'Hairdresser',
  ],
  Sports: [
    'Football', 'Badminton', 'Swimming', 'Bowling', 'Basketball', 'Tennis', 'Golf', 'Boxing', 'Surfing', 'Skiing',
    'Archery', 'Cycling', 'Fishing', 'Karate', 'Volleyball', 'Sepak takraw', 'Diving', 'Skating', 'Weightlifting', 'Table tennis',
  ],
  Places: [
    'Beach', 'Castle', 'Volcano', 'Hospital', 'School', 'Mosque', 'Lighthouse', 'Pyramid', 'Waterfall', 'Island',
    'Farm', 'Zoo', 'Airport', 'Bridge', 'Cave', 'Desert', 'Mountain', 'Playground', 'Petrol station', 'Night market',
    'Cinema', 'Library', 'Swimming pool', 'Camping site', 'Twin towers',
  ],
  Nature: [
    'Rainbow', 'Tree', 'Cloud', 'Sun', 'Moon', 'Lightning', 'Flower', 'Cactus', 'Snowman', 'Tornado',
    'Star', 'Leaf', 'Wave', 'Palm tree', 'Rain', 'Ocean', 'River', 'Rock', 'Snowflake', 'Sunset',
  ],
  'Things you wear': [
    'Hat', 'Glasses', 'Sock', 'Necktie', 'Crown', 'Boots', 'Dress', 'Scarf', 'Watch', 'Ring',
    'Backpack', 'Gloves', 'Helmet', 'Bow tie', 'Songkok', 'Sandals', 'Raincoat', 'Shorts', 'Cap', 'Headphones',
  ],
  'Music & fun': [
    'Guitar', 'Drum', 'Piano', 'Trumpet', 'Microphone', 'Violin', 'Balloon', 'Kite', 'Yo-yo', 'Dice',
    'Teddy bear', 'Robot', 'Puzzle', 'Gift box', 'Fireworks', 'Party hat', 'Wau', 'Gasing', 'Chess', 'Video game controller',
  ],
  'Fantasy & stories': [
    'Dragon', 'Unicorn', 'Ghost', 'Mermaid', 'Wizard', 'Alien', 'Vampire', 'Fairy', 'Treasure chest', 'Magic wand',
    'Superhero', 'Zombie', 'Witch', 'Knight', 'Monster', 'Genie', 'Spaceship', 'Haunted house', 'Pirate ship', 'Dinosaur',
  ],
  'Tools & objects': [
    'Hammer', 'Scissors', 'Ladder', 'Light bulb', 'Pencil', 'Paintbrush', 'Camera', 'Phone', 'Laptop', 'Magnet',
    'Anchor', 'Compass', 'Bucket', 'Saw', 'Envelope', 'Trophy', 'Hourglass', 'Bell', 'Flag', 'Battery',
    'Padlock', 'Telescope', 'Shopping cart', 'Wheelchair', 'Traffic light',
  ],
  'Body & actions': [
    'Sneezing', 'Sleeping', 'Dancing', 'Crying', 'Laughing', 'Running', 'Eye', 'Hand', 'Footprint', 'Skeleton',
    'Tooth', 'Heart', 'Brain', 'Nose', 'Moustache', 'Waving', 'Jumping', 'Yawning', 'Selfie', 'High five',
  ],
  'Celebrations & events': [
    'Birthday cake', 'Wedding', 'Ketupat', 'Pelita', 'Lantern', 'Christmas tree', 'Graduation', 'Fun fair', 'Ferris wheel', 'Roller coaster',
    'Circus tent', 'Concert', 'Picnic', 'Barbecue', 'Parade', 'Duit raya packet', 'Carnival mask', 'Fireworks show', 'Open house', 'Bubble tea',
  ],
};

export interface FakeArtistWord {
  category: string;
  word: string;
}

export const FAKE_ARTIST_POOL: FakeArtistWord[] = Object.entries(FAKE_ARTIST_WORDS).flatMap(([category, words]) => words.map((word) => ({ category, word })));
