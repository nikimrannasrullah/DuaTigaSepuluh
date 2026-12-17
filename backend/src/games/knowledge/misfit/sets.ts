import { MORE_MISFIT_SETS } from './sets-more.js';

/** Built-in Misfit sets. `odd` is the answer; the server shuffles it in among `others` every round. */
export interface MisfitSet {
  odd: string;
  others: [string, string, string];
  reason: string;
}

const BASE_SETS: MisfitSet[] = [
  { odd: 'Pluto', others: ['Mars', 'Venus', 'Saturn'], reason: 'The others are planets. Pluto is a dwarf planet.' },
  { odd: 'Whale', others: ['Shark', 'Tuna', 'Salmon'], reason: 'The others are fish. A whale is a mammal.' },
  { odd: 'Tomato', others: ['Carrot', 'Potato', 'Onion'], reason: 'The others grow underground.' },
  { odd: 'Penguin', others: ['Eagle', 'Parrot', 'Sparrow'], reason: 'The others can fly.' },
  { odd: 'Mercury', others: ['Iron', 'Gold', 'Copper'], reason: 'The others are solid at room temperature. Mercury is a liquid metal.' },
  { odd: 'Python', others: ['Cobra', 'Viper', 'Rattlesnake'], reason: 'The others are venomous. Pythons squeeze their prey instead.' },
  { odd: 'Sydney', others: ['Canberra', 'Tokyo', 'Ottawa'], reason: 'The others are capital cities. Australia’s capital is Canberra.' },
  { odd: 'Ipoh', others: ['Kuala Lumpur', 'Bangkok', 'Jakarta'], reason: 'The others are national capitals.' },
  { odd: 'Violin', others: ['Trumpet', 'Trombone', 'Tuba'], reason: 'The others are brass instruments.' },
  { odd: 'Spider', others: ['Ant', 'Bee', 'Beetle'], reason: 'The others are insects with six legs. Spiders have eight.' },
  { odd: 'Platypus', others: ['Dog', 'Horse', 'Cat'], reason: 'The others give birth to live young. The platypus lays eggs.' },
  { odd: '17', others: ['9', '15', '21'], reason: 'The others can be divided by 3.' },
  { odd: '50', others: ['16', '25', '36'], reason: 'The others are square numbers (4×4, 5×5, 6×6).' },
  { odd: 'Circle', others: ['Triangle', 'Square', 'Pentagon'], reason: 'The others have straight sides.' },
  { odd: 'Pearl', others: ['Diamond', 'Ruby', 'Emerald'], reason: 'The others are minerals from rock. A pearl grows inside a mollusc.' },
  { odd: 'Greenland', others: ['Asia', 'Africa', 'Europe'], reason: 'The others are continents. Greenland is an island.' },
  { odd: 'Sahara', others: ['Nile', 'Amazon', 'Yangtze'], reason: 'The others are rivers. The Sahara is a desert.' },
  { odd: 'Chess', others: ['Badminton', 'Tennis', 'Squash'], reason: 'The others are racket sports.' },
  { odd: 'Satay', others: ['Teh tarik', 'Milo', 'Kopi'], reason: 'The others are drinks.' },
  { odd: 'Shakespeare', others: ['Mozart', 'Beethoven', 'Bach'], reason: 'The others are composers. Shakespeare was a playwright.' },
  { odd: 'Einstein', others: ['Picasso', 'Van Gogh', 'Monet'], reason: 'The others are painters. Einstein was a physicist.' },
  { odd: 'Panda', others: ['Kangaroo', 'Koala', 'Wombat'], reason: 'The others are marsupials that carry their young in a pouch.' },
  { odd: 'Wolf', others: ['Lion', 'Tiger', 'Leopard'], reason: 'The others are big cats.' },
  { odd: 'Water', others: ['Oxygen', 'Nitrogen', 'Helium'], reason: 'The others are chemical elements. Water is a compound.' },
  { odd: 'Excel', others: ['Chrome', 'Firefox', 'Safari'], reason: 'The others are web browsers.' },
  { odd: 'Bicycle', others: ['Car', 'Bus', 'Motorcycle'], reason: 'The others have engines.' },
  { odd: 'July', others: ['Monday', 'Friday', 'Sunday'], reason: 'The others are days of the week.' },
  { odd: 'Green', others: ['Red', 'Blue', 'Yellow'], reason: 'The others are the traditional primary colours in painting.' },
  { odd: 'Celsius', others: ['Metre', 'Kilogram', 'Second'], reason: 'The others are SI base units. For temperature, the base unit is the kelvin.' },
  { odd: 'Crocodile', others: ['Frog', 'Toad', 'Salamander'], reason: 'The others are amphibians. A crocodile is a reptile.' },
  { odd: 'Banana', others: ['Lemon', 'Lime', 'Orange'], reason: 'The others are citrus fruits.' },
  { odd: 'Strawberry', others: ['Banana', 'Grape', 'Blueberry'], reason: 'Botanically, the others are berries. A strawberry is not!' },
  { odd: '9', others: ['2', '3', '5'], reason: 'The others are prime numbers.' },
  { odd: 'Earthquake', others: ['Hurricane', 'Typhoon', 'Cyclone'], reason: 'The others are names for the same kind of storm in different places.' },
  { odd: 'Fog', others: ['Rain', 'Snow', 'Hail'], reason: 'The others fall from clouds as precipitation.' },
  { odd: 'Elbow', others: ['Ear', 'Nose', 'Tongue'], reason: 'The others are sense organs.' },
  { odd: 'Triangle', others: ['Square', 'Rectangle', 'Rhombus'], reason: 'The others have four sides.' },
  { odd: 'Bronze', others: ['Copper', 'Silver', 'Gold'], reason: 'The others are pure elements. Bronze is an alloy of copper and tin.' },
  { odd: 'Flute', others: ['Piano', 'Guitar', 'Harp'], reason: 'The others make sound with strings.' },
  { odd: 'Cameron Highlands', others: ['Langkawi', 'Penang', 'Tioman'], reason: 'The others are islands.' },
  { odd: 'YouTube', others: ['Facebook', 'Instagram', 'WhatsApp'], reason: 'The others are owned by Meta. YouTube belongs to Google.' },
  { odd: 'Kilimanjaro', others: ['Everest', 'K2', 'Kangchenjunga'], reason: 'The others are in Asia. Kilimanjaro is in Africa.' },
  { odd: 'Dolphin', others: ['Octopus', 'Squid', 'Cuttlefish'], reason: 'The others are cephalopods with tentacles or arms.' },
  { odd: 'Hexagon', others: ['Cube', 'Sphere', 'Pyramid'], reason: 'The others are 3D shapes. A hexagon is flat.' },
];

export const MISFIT_SETS: MisfitSet[] = [...BASE_SETS, ...MORE_MISFIT_SETS];
