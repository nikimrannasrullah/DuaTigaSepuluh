import type { D } from './types';

/**
 * Closest Wins: questions with a numeric answer where nobody is expected to know it exactly.
 * [category, difficulty, question, answer, unit, explanation?]
 * Answers use widely published reference figures; where a figure varies by source the common rounded value is used.
 */
export type EstimationRow = [category: string, d: D, text: string, answer: number, unit: string, explanation?: string];

export const ESTIMATION_QUESTIONS: EstimationRow[] = [
  // ---- Geography
  ['Geography', 'e', 'How many countries are members of the United Nations?', 193, 'countries'],
  ['Geography', 'e', 'How many states does Malaysia have?', 13, 'states', 'Plus three federal territories.'],
  ['Geography', 'm', 'How tall is Mount Everest, in metres?', 8849, 'm', 'The 2020 survey by China and Nepal measured 8,848.86 m.'],
  ['Geography', 'm', 'How tall is Mount Kinabalu, in metres?', 4095, 'm'],
  ['Geography', 'm', 'How long is the Nile River, in kilometres?', 6650, 'km'],
  ['Geography', 'h', 'How many islands make up Indonesia (to the nearest thousand)?', 17000, 'islands', 'Commonly cited as about 17,000 islands.'],
  ['Geography', 'm', 'How tall are the Petronas Twin Towers, in metres?', 452, 'm'],
  ['Geography', 'h', 'How deep is the deepest point of the ocean (Challenger Deep), in metres?', 10935, 'm', 'Measurements range from about 10,900 to 11,000 m.'],
  ['Geography', 'm', 'How many time zones does Russia have?', 11, 'time zones'],
  ['Geography', 'e', 'How many continents are there?', 7, 'continents'],
  ['Geography', 'h', 'What is the area of Singapore, in square kilometres?', 735, 'km²', 'About 735 km² after decades of land reclamation.'],
  ['Geography', 'm', 'How tall is the Burj Khalifa, in metres?', 828, 'm'],

  // ---- Science
  ['Science', 'e', 'At what temperature does water boil at sea level, in °C?', 100, '°C'],
  ['Science', 'm', 'How many bones are in the adult human body?', 206, 'bones'],
  ['Science', 'm', 'How many elements are on the periodic table?', 118, 'elements'],
  ['Science', 'h', 'How far is the Moon from Earth on average, in kilometres?', 384400, 'km'],
  ['Science', 'h', 'How many minutes does sunlight take to reach Earth (rounded)?', 8, 'minutes', 'About 8 minutes and 20 seconds.'],
  ['Science', 'm', 'What is the speed of sound in air at 20 °C, in metres per second?', 343, 'm/s'],
  ['Science', 'h', 'What is the speed of light, in kilometres per second (rounded to the nearest thousand)?', 300000, 'km/s', '299,792 km/s.'],
  ['Science', 'm', 'How many teeth does an adult human usually have?', 32, 'teeth'],
  ['Science', 'm', 'What is the normal human body temperature, in °C?', 37, '°C'],
  ['Science', 'h', 'How many hearts does an octopus have?', 3, 'hearts'],
  ['Science', 'm', 'How many planets in our solar system have rings?', 4, 'planets', 'Jupiter, Saturn, Uranus and Neptune.'],
  ['Science', 'h', 'What is the surface temperature of the Sun, in °C (rounded to the nearest hundred)?', 5500, '°C'],

  // ---- History
  ['History', 'e', 'In what year did Malaysia (then Malaya) gain independence?', 1957, ''],
  ['History', 'e', 'In what year did humans first land on the Moon?', 1969, ''],
  ['History', 'm', 'In what year did the Titanic sink?', 1912, ''],
  ['History', 'm', 'In what year did the Berlin Wall fall?', 1989, ''],
  ['History', 'm', 'In what year was the World Wide Web invented?', 1989, '', 'Tim Berners-Lee proposed it at CERN in 1989.'],
  ['History', 'h', 'In what year was the Great Pyramid of Giza finished (BC, as a positive number)?', 2560, 'BC', 'Around 2560 BC.'],
  ['History', 'm', 'In what year was Malaysia formed (with Sabah, Sarawak and Singapore)?', 1963, ''],
  ['History', 'h', 'How long did the Hundred Years’ War actually last, in years?', 116, 'years', 'From 1337 to 1453.'],
  ['History', 'm', 'In what year did the first modern Olympic Games take place?', 1896, ''],
  ['History', 'h', 'In what year did the printing press of Gutenberg appear (around)?', 1440, '', 'Around 1440.'],

  // ---- Animals
  ['Animals', 'm', 'How many legs does a spider have?', 8, 'legs'],
  ['Animals', 'm', 'How long is a blue whale, at most, in metres?', 30, 'm'],
  ['Animals', 'm', 'How fast can a cheetah run, in km/h?', 110, 'km/h', 'Estimates for top speed are about 100–120 km/h.'],
  ['Animals', 'h', 'How many days is an elephant pregnant, roughly?', 660, 'days', 'About 22 months.'],
  ['Animals', 'm', 'How tall can a giraffe grow, in metres?', 6, 'm'],
  ['Animals', 'h', 'How many hours a day does a koala sleep, at most?', 22, 'hours'],
  ['Animals', 'm', 'How many species of penguin are there (roughly)?', 18, 'species'],
  ['Animals', 'e', 'How many arms does an octopus have?', 8, 'arms'],
  ['Animals', 'h', 'How many eyes does a honeybee have?', 5, 'eyes', 'Two large compound eyes and three small ones.'],
  ['Animals', 'm', 'How long can a Galápagos tortoise live, in years (roughly)?', 100, 'years', 'Many live over 100 years.'],

  // ---- Sports
  ['Sports', 'e', 'How many players are on a football (soccer) team on the pitch?', 11, 'players'],
  ['Sports', 'm', 'How long is a marathon, in kilometres (one decimal)?', 42.2, 'km'],
  ['Sports', 'm', 'How many squares are on a chessboard?', 64, 'squares'],
  ['Sports', 'h', 'What is the 100 m sprint world record, in seconds?', 9.58, 's', 'Usain Bolt, 2009.'],
  ['Sports', 'm', 'How many points is a badminton game played to?', 21, 'points'],
  ['Sports', 'm', 'How many minutes long is a regular football match (without stoppage)?', 90, 'minutes'],
  ['Sports', 'h', 'How long is an Olympic swimming pool, in metres?', 50, 'm'],
  ['Sports', 'h', 'How high is a basketball hoop, in centimetres?', 305, 'cm', '10 feet.'],
  ['Sports', 'm', 'How many dimples does a typical golf ball have (roughly)?', 336, 'dimples', 'Usually between 300 and 500; 336 is a classic design.'],

  // ---- Food
  ['Food', 'm', 'How many calories are in one gram of fat?', 9, 'kcal'],
  ['Food', 'e', 'How many eggs are in a dozen?', 12, 'eggs'],
  ['Food', 'h', 'How many litres of water does it take to grow one kilogram of rice (roughly)?', 2500, 'litres', 'Estimates are around 2,500 litres.'],
  ['Food', 'm', 'At what temperature (°C) is chocolate usually tempered for dark chocolate?', 31, '°C', 'Around 31–32 °C.'],
  ['Food', 'h', 'How many seeds are on the outside of an average strawberry?', 200, 'seeds'],
  ['Food', 'm', 'How many grams of sugar are in a typical 330 ml can of cola?', 35, 'g'],

  // ---- Technology
  ['Technology', 'm', 'In what year was the first iPhone released?', 2007, ''],
  ['Technology', 'm', 'How many bits are in a byte?', 8, 'bits'],
  ['Technology', 'h', 'How many megabytes are in a gigabyte (binary)?', 1024, 'MB'],
  ['Technology', 'm', 'In what year was Google founded?', 1998, ''],
  ['Music', 'h', 'How many keys does a standard full-size piano have?', 88, 'keys'],
  ['Technology', 'm', 'In what year was the first email sent?', 1971, ''],

  // ---- General Knowledge
  ['General Knowledge', 'e', 'How many days are in a leap year?', 366, 'days'],
  ['General Knowledge', 'm', 'How many languages are spoken in the world today (roughly)?', 7000, 'languages', 'Ethnologue lists just over 7,000.'],
  ['General Knowledge', 'm', 'How many stripes are on the Malaysian flag?', 14, 'stripes'],
  ['General Knowledge', 'm', 'How many points does the star on the Malaysian flag have?', 14, 'points'],
  ['General Knowledge', 'h', 'How many words does the average adult speak per minute in conversation (roughly)?', 150, 'words'],
  ['General Knowledge', 'm', 'How many hours are in a year (non-leap)?', 8760, 'hours'],
  ['General Knowledge', 'h', 'How many steps are there to the top of the Eiffel Tower?', 1665, 'steps'],
  ['General Knowledge', 'm', 'How many keys are on a standard computer keyboard (full size, roughly)?', 104, 'keys'],

  // ---- Mathematics
  ['Mathematics', 'e', 'What is 15% of 200?', 30, ''],
  ['Mathematics', 'm', 'What is 2 to the power of 10?', 1024, ''],
  ['Mathematics', 'm', 'How many degrees are in the interior angles of a pentagon added together?', 540, '°'],
  ['Mathematics', 'h', 'What is the square root of 2,025?', 45, ''],
  ['Mathematics', 'm', 'How many seconds are in a day?', 86400, 's'],
  ['Mathematics', 'h', 'How many prime numbers are there below 100?', 25, 'primes'],

  // ---- Movies & Music
  ['Movies', 'm', 'In what year was the first feature-length animated film by Disney (Snow White) released?', 1937, ''],
  ['Music', 'm', 'How many strings does a standard violin have?', 4, 'strings'],
  ['Music', 'm', 'How many lines are in a musical staff?', 5, 'lines'],
  ['Movies', 'h', 'How many Harry Potter films were made (main series)?', 8, 'films'],
];
