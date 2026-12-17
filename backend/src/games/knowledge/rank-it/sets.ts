import { MORE_RANK_SETS } from './sets-more.js';

/** Built-in Rank It sets. `items` are listed in the correct order (first place first); the server shuffles them. */
export interface RankSet {
  prompt: string;
  ends: [string, string];
  items: [RankItem, RankItem, RankItem, RankItem];
}

export interface RankItem {
  label: string;
  /** Shown after the reveal. */
  value: string;
}

const BASE_SETS: RankSet[] = [
  {
    prompt: 'Planets: smallest to largest',
    ends: ['Smallest', 'Largest'],
    items: [{ label: 'Mercury', value: '4,879 km wide' }, { label: 'Mars', value: '6,779 km wide' }, { label: 'Earth', value: '12,742 km wide' }, { label: 'Jupiter', value: '139,820 km wide' }],
  },
  {
    prompt: 'Inventions: oldest to newest',
    ends: ['Oldest', 'Newest'],
    items: [{ label: 'Telephone', value: '1876' }, { label: 'Powered aeroplane', value: '1903' }, { label: 'World Wide Web', value: '1989' }, { label: 'iPhone', value: '2007' }],
  },
  {
    prompt: 'Animals: lightest to heaviest',
    ends: ['Lightest', 'Heaviest'],
    items: [{ label: 'Chicken', value: 'about 2.5 kg' }, { label: 'Sheep', value: 'about 80 kg' }, { label: 'Horse', value: 'about 500 kg' }, { label: 'African elephant', value: 'about 6,000 kg' }],
  },
  {
    prompt: 'Buildings: shortest to tallest',
    ends: ['Shortest', 'Tallest'],
    items: [{ label: 'Eiffel Tower', value: '330 m' }, { label: 'Petronas Towers', value: '452 m' }, { label: 'Merdeka 118', value: '679 m' }, { label: 'Burj Khalifa', value: '828 m' }],
  },
  {
    prompt: 'Countries: fewest to most people',
    ends: ['Fewest', 'Most'],
    items: [{ label: 'Singapore', value: 'about 6 million' }, { label: 'Malaysia', value: 'about 35 million' }, { label: 'Japan', value: 'about 124 million' }, { label: 'Indonesia', value: 'about 280 million' }],
  },
  {
    prompt: 'Top running speed: slowest to fastest',
    ends: ['Slowest', 'Fastest'],
    items: [{ label: 'Tortoise', value: 'under 1 km/h' }, { label: 'Elephant', value: 'about 40 km/h' }, { label: 'Horse', value: 'about 88 km/h' }, { label: 'Cheetah', value: 'about 110 km/h' }],
  },
  {
    prompt: 'History: earliest to latest',
    ends: ['Earliest', 'Latest'],
    items: [{ label: 'Great Pyramid of Giza built', value: 'about 2560 BC' }, { label: 'Roman Colosseum opens', value: 'AD 80' }, { label: 'Malacca Sultanate founded', value: 'about 1400' }, { label: 'Malaysia formed', value: '1963' }],
  },
  {
    prompt: 'Oceans: smallest to largest',
    ends: ['Smallest', 'Largest'],
    items: [{ label: 'Arctic', value: 'about 15 million km²' }, { label: 'Indian', value: 'about 70 million km²' }, { label: 'Atlantic', value: 'about 106 million km²' }, { label: 'Pacific', value: 'about 165 million km²' }],
  },
  {
    prompt: 'Rivers: shortest to longest',
    ends: ['Shortest', 'Longest'],
    items: [{ label: 'Thames', value: 'about 346 km' }, { label: 'Rhine', value: 'about 1,230 km' }, { label: 'Mississippi', value: 'about 3,730 km' }, { label: 'Yangtze', value: 'about 6,300 km' }],
  },
  {
    prompt: 'Legs: fewest to most',
    ends: ['Fewest', 'Most'],
    items: [{ label: 'Snake', value: '0 legs' }, { label: 'Chicken', value: '2 legs' }, { label: 'Ant', value: '6 legs' }, { label: 'Spider', value: '8 legs' }],
  },
  {
    prompt: 'Game consoles: oldest to newest',
    ends: ['Oldest', 'Newest'],
    items: [{ label: 'Game Boy', value: '1989' }, { label: 'PlayStation', value: '1994' }, { label: 'Xbox 360', value: '2005' }, { label: 'Nintendo Switch', value: '2017' }],
  },
  {
    prompt: 'Temperatures: coldest to hottest',
    ends: ['Coldest', 'Hottest'],
    items: [{ label: 'Water freezes', value: '0 °C' }, { label: 'Human body', value: 'about 37 °C' }, { label: 'Water boils', value: '100 °C' }, { label: 'Surface of the Sun', value: 'about 5,500 °C' }],
  },
  {
    prompt: 'Typical lifespan: shortest to longest',
    ends: ['Shortest', 'Longest'],
    items: [{ label: 'Hamster', value: 'about 2–3 years' }, { label: 'Dog', value: 'about 10–13 years' }, { label: 'Human', value: 'about 73 years' }, { label: 'Greenland shark', value: '250+ years' }],
  },
  {
    prompt: 'Countries by area: smallest to largest',
    ends: ['Smallest', 'Largest'],
    items: [{ label: 'Malaysia', value: 'about 330,000 km²' }, { label: 'Thailand', value: 'about 513,000 km²' }, { label: 'Indonesia', value: 'about 1.9 million km²' }, { label: 'Australia', value: 'about 7.7 million km²' }],
  },
  {
    prompt: 'Roman numerals: smallest to largest',
    ends: ['Smallest', 'Largest'],
    items: [{ label: 'X', value: '10' }, { label: 'L', value: '50' }, { label: 'C', value: '100' }, { label: 'M', value: '1,000' }],
  },
  {
    prompt: 'Players per team on court or field: fewest to most',
    ends: ['Fewest', 'Most'],
    items: [{ label: 'Tennis (singles)', value: '1' }, { label: 'Basketball', value: '5' }, { label: 'Football', value: '11' }, { label: 'Rugby union', value: '15' }],
  },
  {
    prompt: 'Apps: oldest to newest',
    ends: ['Oldest', 'Newest'],
    items: [{ label: 'Facebook', value: '2004' }, { label: 'YouTube', value: '2005' }, { label: 'Instagram', value: '2010' }, { label: 'TikTok', value: '2016' }],
  },
  {
    prompt: 'Speed: slowest to fastest',
    ends: ['Slowest', 'Fastest'],
    items: [{ label: 'Bullet train', value: 'about 320 km/h' }, { label: 'Formula 1 car', value: 'about 370 km/h' }, { label: 'Passenger jet', value: 'about 900 km/h' }, { label: 'Speed of sound', value: 'about 1,235 km/h' }],
  },
  {
    prompt: 'Planets: closest to the Sun to farthest',
    ends: ['Closest', 'Farthest'],
    items: [{ label: 'Venus', value: '108 million km' }, { label: 'Earth', value: '150 million km' }, { label: 'Mars', value: '228 million km' }, { label: 'Saturn', value: '1.43 billion km' }],
  },
  {
    prompt: 'Malaysian states: smallest to largest',
    ends: ['Smallest', 'Largest'],
    items: [{ label: 'Perlis', value: 'about 820 km²' }, { label: 'Melaka', value: 'about 1,660 km²' }, { label: 'Selangor', value: 'about 7,950 km²' }, { label: 'Sarawak', value: 'about 124,450 km²' }],
  },
  {
    prompt: 'Chilli heat: mildest to hottest',
    ends: ['Mildest', 'Hottest'],
    items: [{ label: 'Bell pepper', value: '0 SHU' }, { label: 'Jalapeño', value: 'about 5,000 SHU' }, { label: 'Cili padi', value: 'about 75,000 SHU' }, { label: 'Carolina Reaper', value: 'about 1.6 million SHU' }],
  },
  {
    prompt: 'Height: shortest to tallest',
    ends: ['Shortest', 'Tallest'],
    items: [{ label: 'Average adult human', value: 'about 1.7 m' }, { label: 'Ostrich', value: 'about 2.5 m' }, { label: 'African elephant', value: 'about 3.3 m' }, { label: 'Giraffe', value: 'about 5.5 m' }],
  },
  {
    prompt: 'Quantities: smallest to largest',
    ends: ['Smallest', 'Largest'],
    items: [{ label: 'A dozen', value: '12' }, { label: "A baker's dozen", value: '13' }, { label: 'A score', value: '20' }, { label: 'A gross', value: '144' }],
  },
  {
    prompt: 'Length of a year: shortest to longest',
    ends: ['Shortest', 'Longest'],
    items: [{ label: 'Mercury', value: '88 Earth days' }, { label: 'Earth', value: '365 days' }, { label: 'Mars', value: '687 Earth days' }, { label: 'Jupiter', value: 'about 4,333 Earth days' }],
  },
];

export const RANK_SETS: RankSet[] = [...BASE_SETS, ...MORE_RANK_SETS];
