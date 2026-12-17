import { MORE_BLUFF_FACTS } from './facts-more.js';

/** Built-in Bluff It facts. Each is true; `____` marks the missing answer. */
export interface BluffFact {
  fact: string;
  answer: string;
}

const BASE_FACTS: BluffFact[] = [
  { fact: 'A group of flamingos is called a ____.', answer: 'flamboyance' },
  { fact: 'A group of owls is called a ____.', answer: 'parliament' },
  { fact: 'A group of crows is called a ____.', answer: 'murder' },
  { fact: 'A group of rhinos is called a ____.', answer: 'crash' },
  { fact: 'A group of zebras is called a ____.', answer: 'dazzle' },
  { fact: 'The little dot above a lowercase i or j is called a ____.', answer: 'tittle' },
  { fact: 'The plastic tip at the end of a shoelace is called a(n) ____.', answer: 'aglet' },
  { fact: 'The earthy smell in the air after rain is called ____.', answer: 'petrichor' },
  { fact: 'A baby puffin is called a ____.', answer: 'puffling' },
  { fact: 'A baby hedgehog is called a ____.', answer: 'hoglet' },
  { fact: 'The # symbol is sometimes called a(n) ____.', answer: 'octothorpe' },
  { fact: 'The groove between your nose and your upper lip is called the ____.', answer: 'philtrum' },
  { fact: 'The smooth spot of skin between your eyebrows is called the ____.', answer: 'glabella' },
  { fact: 'Wombats are famous for doing poo shaped like ____.', answer: 'cubes' },
  { fact: 'The national animal of Scotland is the ____.', answer: 'unicorn' },
  { fact: 'Honey bees show each other where flowers are by doing a ____ dance.', answer: 'waggle' },
  { fact: 'The first item ever sold on eBay was a broken ____.', answer: 'laser pointer' },
  { fact: 'Before alarm clocks were common, some people paid a ____ to tap on their window in the morning.', answer: 'knocker-upper' },
  { fact: 'An octopus has ____ hearts.', answer: 'three' },
  { fact: 'Botanically speaking, a banana is a ____.', answer: 'berry' },
  { fact: 'A day on Venus is longer than a ____ on Venus.', answer: 'year' },
  { fact: 'The man who designed the Pringles can asked to be buried in a ____.', answer: 'Pringles can' },
  { fact: 'In Switzerland it is against the law to keep just one ____, because they get lonely.', answer: 'guinea pig' },
  { fact: "A shrimp's heart is in its ____.", answer: 'head' },
  { fact: "Malaysia's tallest skyscraper, finished in 2023, is called Merdeka ____.", answer: '118' },
  { fact: "Nepal's flag is the only national flag that is not shaped like a ____.", answer: 'rectangle' },
  { fact: 'Ripe bananas glow ____ under ultraviolet light.', answer: 'blue' },
  { fact: 'The ____ is the only bone in the human body that is not joined to another bone.', answer: 'hyoid' },
  { fact: 'The name Kuala Lumpur means “muddy ____”.', answer: 'confluence' },
  { fact: 'Sea otters hold ____ while they sleep so they do not drift apart.', answer: 'hands' },
  { fact: 'A male duck is called a ____.', answer: 'drake' },
  { fact: 'A group of porcupines is called a ____.', answer: 'prickle' },
];

export const BLUFF_FACTS: BluffFact[] = [...BASE_FACTS, ...MORE_BLUFF_FACTS];
