/**
 * Odd One Out: pairs of similar words. Most players get one word, the odd one out gets the other.
 * Which side is the majority word is picked at random each round, so both halves are used.
 * Pairs are close enough that clues overlap, but different enough to be caught.
 */
export const ODD_ONE_OUT_PAIRS: [string, string][] = [
  // Food & drink
  ['Pizza', 'Burger'], ['Nasi lemak', 'Nasi goreng'], ['Coffee', 'Tea'], ['Ice cream', 'Frozen yogurt'], ['Sushi', 'Sashimi'],
  ['Pancake', 'Waffle'], ['Roti canai', 'Thosai'], ['Satay', 'Kebab'], ['Milo', 'Hot chocolate'], ['Durian', 'Jackfruit'],
  ['Mango', 'Papaya'], ['Apple', 'Pear'], ['Orange', 'Mandarin'], ['Watermelon', 'Honeydew'], ['Strawberry', 'Cherry'],
  ['Lemon', 'Lime'], ['Banana', 'Plantain'], ['Coconut', 'Pineapple'], ['Rambutan', 'Lychee'], ['Grapes', 'Blueberries'],
  ['Fried chicken', 'Chicken nuggets'], ['Spaghetti', 'Ramen'], ['Bread', 'Toast'], ['Cake', 'Cupcake'], ['Doughnut', 'Bagel'],
  ['Chocolate', 'Candy'], ['Popcorn', 'Potato chips'], ['French fries', 'Wedges'], ['Soup', 'Porridge'], ['Salad', 'Coleslaw'],
  ['Cheese', 'Butter'], ['Milk', 'Yogurt'], ['Honey', 'Jam'], ['Ketchup', 'Chilli sauce'], ['Salt', 'Sugar'],
  ['Teh tarik', 'Kopi'], ['Bubble tea', 'Milkshake'], ['Orange juice', 'Lemonade'], ['Soda', 'Sparkling water'], ['Smoothie', 'Juice'],
  ['Cendol', 'Ais kacang'], ['Laksa', 'Mee curry'], ['Rendang', 'Curry'], ['Dim sum', 'Dumplings'], ['Taco', 'Burrito'],
  ['Hot dog', 'Sandwich'], ['Croissant', 'Puff pastry'], ['Muffin', 'Scone'], ['Biscuit', 'Cookie'], ['Keropok', 'Crackers'],
  ['Egg', 'Omelette'], ['Steak', 'Lamb chop'], ['Prawn', 'Crab'], ['Salmon', 'Tuna'], ['Mushroom', 'Broccoli'],
  ['Carrot', 'Sweet potato'], ['Onion', 'Garlic'], ['Corn', 'Peas'], ['Chilli', 'Pepper'], ['Rice', 'Noodles'],
  // Animals
  ['Cat', 'Dog'], ['Lion', 'Tiger'], ['Horse', 'Zebra'], ['Rabbit', 'Hamster'], ['Shark', 'Dolphin'],
  ['Crocodile', 'Alligator'], ['Frog', 'Toad'], ['Butterfly', 'Moth'], ['Bee', 'Wasp'], ['Eagle', 'Hawk'],
  ['Owl', 'Bat'], ['Penguin', 'Puffin'], ['Duck', 'Goose'], ['Chicken', 'Turkey'], ['Cow', 'Buffalo'],
  ['Sheep', 'Goat'], ['Monkey', 'Orangutan'], ['Elephant', 'Rhino'], ['Giraffe', 'Camel'], ['Snake', 'Lizard'],
  ['Turtle', 'Tortoise'], ['Octopus', 'Squid'], ['Jellyfish', 'Starfish'], ['Mouse', 'Rat'], ['Wolf', 'Fox'],
  ['Bear', 'Panda'], ['Deer', 'Kangaroo'], ['Parrot', 'Hornbill'], ['Ant', 'Cockroach'], ['Mosquito', 'Fly'],
  ['Whale', 'Seal'], ['Goldfish', 'Koi'], ['Spider', 'Scorpion'], ['Snail', 'Slug'], ['Pigeon', 'Crow'],
  // Places
  ['Beach', 'Island'], ['Mountain', 'Hill'], ['Forest', 'Jungle'], ['Desert', 'Savanna'], ['River', 'Lake'],
  ['Hospital', 'Clinic'], ['School', 'University'], ['Library', 'Bookstore'], ['Cinema', 'Theatre'], ['Museum', 'Art gallery'],
  ['Zoo', 'Aquarium'], ['Airport', 'Train station'], ['Hotel', 'Homestay'], ['Supermarket', 'Night market'], ['Mall', 'Market'],
  ['Restaurant', 'Mamak stall'], ['Gym', 'Swimming pool'], ['Park', 'Playground'], ['Office', 'Factory'], ['Bank', 'Post office'],
  ['Kitchen', 'Dining room'], ['Bedroom', 'Living room'], ['Bathroom', 'Laundry room'], ['Garage', 'Car park'], ['Rooftop', 'Balcony'],
  ['Castle', 'Palace'], ['Farm', 'Plantation'], ['Cave', 'Tunnel'], ['Waterfall', 'Hot spring'], ['Theme park', 'Water park'],
  ['Petrol station', 'Car wash'], ['Barber shop', 'Salon'], ['Bus stop', 'Taxi stand'], ['Lighthouse', 'Harbour'], ['Space station', 'Moon base'],
  // Objects
  ['Chair', 'Stool'], ['Sofa', 'Bed'], ['Table', 'Desk'], ['Pillow', 'Bolster'], ['Blanket', 'Towel'],
  ['Spoon', 'Fork'], ['Knife', 'Scissors'], ['Plate', 'Bowl'], ['Cup', 'Mug'], ['Kettle', 'Teapot'],
  ['Pen', 'Pencil'], ['Notebook', 'Diary'], ['Eraser', 'Correction tape'], ['Ruler', 'Measuring tape'], ['Stapler', 'Paper clip'],
  ['Phone', 'Tablet'], ['Laptop', 'Desktop computer'], ['Television', 'Projector'], ['Headphones', 'Earbuds'], ['Speaker', 'Microphone'],
  ['Camera', 'Video camera'], ['Watch', 'Clock'], ['Remote control', 'Game controller'], ['Charger', 'Power bank'], ['Keyboard', 'Piano'],
  ['Umbrella', 'Raincoat'], ['Backpack', 'Suitcase'], ['Wallet', 'Purse'], ['Key', 'Lock'], ['Mirror', 'Window'],
  ['Toothbrush', 'Hairbrush'], ['Shampoo', 'Soap'], ['Perfume', 'Deodorant'], ['Lipstick', 'Nail polish'], ['Comb', 'Razor'],
  ['Candle', 'Torchlight'], ['Lamp', 'Ceiling fan'], ['Air conditioner', 'Fan'], ['Fridge', 'Freezer'], ['Oven', 'Microwave'],
  ['Broom', 'Mop'], ['Bucket', 'Basin'], ['Hammer', 'Screwdriver'], ['Ladder', 'Stairs'], ['Rope', 'Chain'],
  ['Balloon', 'Bubble'], ['Kite', 'Paper plane'], ['Teddy bear', 'Doll'], ['Lego', 'Puzzle'], ['Dice', 'Playing cards'],
  // Clothing
  ['Shirt', 'T-shirt'], ['Jeans', 'Trousers'], ['Shorts', 'Skirt'], ['Dress', 'Baju kurung'], ['Jacket', 'Hoodie'],
  ['Sneakers', 'Sandals'], ['Slippers', 'Flip-flops'], ['Boots', 'High heels'], ['Socks', 'Gloves'], ['Hat', 'Cap'],
  ['Scarf', 'Tudung'], ['Necktie', 'Bow tie'], ['Sunglasses', 'Spectacles'], ['Ring', 'Bracelet'], ['Necklace', 'Earrings'],
  ['Pyjamas', 'Tracksuit'], ['Swimsuit', 'Wetsuit'], ['Uniform', 'Costume'], ['Belt', 'Suspenders'], ['Songkok', 'Turban'],
  // Transport
  ['Car', 'Taxi'], ['Bus', 'Van'], ['Train', 'Monorail'], ['Motorcycle', 'Scooter'], ['Bicycle', 'Tricycle'],
  ['Aeroplane', 'Helicopter'], ['Boat', 'Ship'], ['Submarine', 'Yacht'], ['Rocket', 'Satellite'], ['Truck', 'Lorry'],
  ['Ambulance', 'Fire engine'], ['Police car', 'Ambulance'], ['Skateboard', 'Roller skates'], ['Hot air balloon', 'Parachute'], ['Canoe', 'Kayak'],
  ['Escalator', 'Lift'], ['Grab car', 'Taxi'], ['Cable car', 'Ferris wheel'], ['Tractor', 'Bulldozer'], ['Jet ski', 'Speedboat'],
  // Jobs & people
  ['Doctor', 'Nurse'], ['Teacher', 'Lecturer'], ['Chef', 'Baker'], ['Police officer', 'Security guard'], ['Firefighter', 'Lifeguard'],
  ['Pilot', 'Flight attendant'], ['Singer', 'Rapper'], ['Actor', 'Comedian'], ['Painter', 'Photographer'], ['Farmer', 'Fisherman'],
  ['Dentist', 'Optometrist'], ['Lawyer', 'Judge'], ['Engineer', 'Architect'], ['Scientist', 'Inventor'], ['Astronaut', 'Alien'],
  ['YouTuber', 'Streamer'], ['Footballer', 'Referee'], ['Waiter', 'Cashier'], ['Barber', 'Hairdresser'], ['Postman', 'Delivery rider'],
  ['Grandmother', 'Grandfather'], ['Baby', 'Toddler'], ['Teacher', 'Principal'], ['King', 'President'], ['Pirate', 'Ninja'],
  // Activities & sports
  ['Football', 'Futsal'], ['Badminton', 'Tennis'], ['Basketball', 'Netball'], ['Swimming', 'Diving'], ['Running', 'Jogging'],
  ['Cycling', 'Hiking'], ['Bowling', 'Snooker'], ['Golf', 'Mini golf'], ['Karate', 'Silat'], ['Boxing', 'Wrestling'],
  ['Surfing', 'Snorkelling'], ['Skiing', 'Ice skating'], ['Yoga', 'Pilates'], ['Chess', 'Checkers'], ['Karaoke', 'Concert'],
  ['Camping', 'Picnic'], ['Fishing', 'Boating'], ['Cooking', 'Baking'], ['Dancing', 'Singing'], ['Reading', 'Writing'],
  ['Sleeping', 'Napping'], ['Shopping', 'Window shopping'], ['Gardening', 'Farming'], ['Painting', 'Drawing'], ['Gaming', 'Watching TV'],
  ['Wedding', 'Engagement'], ['Birthday party', 'Open house'], ['Holiday', 'Business trip'], ['Exam', 'Quiz'], ['Interview', 'Meeting'],
  // Nature & weather
  ['Sun', 'Moon'], ['Star', 'Planet'], ['Rain', 'Snow'], ['Thunder', 'Lightning'], ['Cloud', 'Fog'],
  ['Rainbow', 'Sunset'], ['Wind', 'Storm'], ['Volcano', 'Earthquake'], ['Flood', 'Tsunami'], ['Tree', 'Bush'],
  ['Flower', 'Leaf'], ['Rose', 'Sunflower'], ['Grass', 'Moss'], ['Sand', 'Mud'], ['Rock', 'Pebble'],
  ['Ocean', 'Sea'], ['Ice', 'Snowball'], ['Fire', 'Smoke'], ['Morning', 'Evening'], ['Summer', 'Spring'],
  // Entertainment & tech
  ['Movie', 'Series'], ['Cartoon', 'Anime'], ['Superhero', 'Villain'], ['Ghost', 'Zombie'], ['Vampire', 'Werewolf'],
  ['Dragon', 'Dinosaur'], ['Unicorn', 'Pegasus'], ['Mermaid', 'Fairy'], ['Wizard', 'Witch'], ['Robot', 'Cyborg'],
  ['Instagram', 'TikTok'], ['WhatsApp', 'Telegram'], ['YouTube', 'Netflix'], ['Email', 'Text message'], ['Password', 'PIN'],
  ['Selfie', 'Group photo'], ['Podcast', 'Radio'], ['Video call', 'Phone call'], ['Wi-Fi', 'Bluetooth'], ['Emoji', 'Sticker'],
  ['Guitar', 'Ukulele'], ['Drum', 'Kompang'], ['Violin', 'Cello'], ['Trumpet', 'Saxophone'], ['Flute', 'Recorder'],
  ['Magic trick', 'Card trick'], ['Circus', 'Carnival'], ['Fireworks', 'Sparklers'], ['Lantern', 'Pelita'], ['Christmas', 'New Year'],
  // Body & feelings
  ['Hand', 'Foot'], ['Eye', 'Ear'], ['Nose', 'Mouth'], ['Hair', 'Beard'], ['Knee', 'Elbow'],
  ['Happy', 'Excited'], ['Sad', 'Lonely'], ['Angry', 'Annoyed'], ['Scared', 'Nervous'], ['Tired', 'Sleepy'],
  ['Hungry', 'Thirsty'], ['Laugh', 'Smile'], ['Cry', 'Sneeze'], ['Hug', 'Handshake'], ['Whisper', 'Shout'],
  ['Headache', 'Toothache'], ['Fever', 'Flu'], ['Medicine', 'Vitamin'], ['Plaster', 'Bandage'], ['Dream', 'Nightmare'],
  // School & work
  ['Homework', 'Assignment'], ['Classroom', 'Lab'], ['Canteen', 'Cafeteria'], ['Recess', 'Lunch break'], ['Principal', 'Prefect'],
  ['Blackboard', 'Whiteboard'], ['Textbook', 'Comic book'], ['Calculator', 'Abacus'], ['Map', 'Globe'], ['Holiday', 'Weekend'],
  ['Salary', 'Bonus'], ['Boss', 'Manager'], ['Coworker', 'Classmate'], ['Deadline', 'Overtime'], ['Promotion', 'Award'],
  // Misc
  ['Money', 'Credit card'], ['Coin', 'Medal'], ['Treasure', 'Gold'], ['Diamond', 'Pearl'], ['Crown', 'Tiara'],
  ['Gift', 'Surprise'], ['Letter', 'Postcard'], ['Ticket', 'Receipt'], ['Passport', 'IC'], ['Flag', 'Banner'],
  ['Clock tower', 'Lighthouse'], ['Bridge', 'Tunnel'], ['Wall', 'Fence'], ['Door', 'Gate'], ['Roof', 'Ceiling'],
  ['Pillow fight', 'Water fight'], ['Hide and seek', 'Tag'], ['Rock paper scissors', 'Coin toss'], ['Snakes and ladders', 'Monopoly'], ['Jigsaw', 'Crossword'],
];
