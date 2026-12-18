import type { CollectionId } from './brand';

/** Declarative description of a game setting. The host UI renders it, the server validates against it. */
export type SettingField =
  | { key: string; label: string; type: 'number'; min: number; max: number; step?: number; default: number; unit?: string; help?: string }
  | { key: string; label: string; type: 'select'; options: { value: string; label: string }[]; default: string; help?: string }
  | { key: string; label: string; type: 'toggle'; default: boolean; help?: string }
  /** Pick several options. Stored as a comma-separated string so settings stay flat. */
  | { key: string; label: string; type: 'multi'; options: { value: string; label: string; hint?: string }[]; default: string; min?: number; help?: string };

export type GameSettings = Record<string, number | string | boolean>;

export type GameId =
  | 'brain-battle'
  | 'closest-wins'
  | 'memory-rush'
  | 'draw-and-guess'
  | 'caption-battle'
  | 'story-chain'
  | 'reaction-rush'
  | 'tap-frenzy'
  | 'pattern-memory'
  | 'fake-artist'
  | 'odd-one-out'
  | 'emoji-decode'
  | 'hive-mind'
  | 'bomb-pass'
  | 'misfit'
  | 'rank-it'
  | 'bluff-it'
  | 'most-likely'
  | 'stop-the-clock'
  | 'colour-clash'
  | 'mixed';

export interface GameMeta {
  id: GameId;
  collection: CollectionId;
  name: string;
  tagline: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  /** Human readable estimate, e.g. "5–15 min". */
  duration: string;
  /** Short how-to-play lines shown on the instruction screen (host + phones). */
  instructions: string[];
  /** Controls hint shown on phones. */
  controls: string;
  settings: SettingField[];
}

const DIFFICULTY_OPTIONS = [
  { value: 'mixed', label: 'Mixed' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

export const QUESTION_CATEGORIES = [
  'General Knowledge', 'Geography', 'Science', 'History', 'Technology', 'Movies',
  'Music', 'Sports', 'Food', 'Animals', 'Mathematics', 'Logic',
] as const;

/**
 * Catalogue of games that are implemented and playable.
 * Only games listed here are shown in the UI. Unfinished games are never listed.
 */
export const GAME_CATALOG: GameMeta[] = [
  {
    id: 'brain-battle',
    collection: 'knowledge',
    name: 'Brain Battle',
    tagline: 'The quiz show where speed pays.',
    description: 'Answer trivia questions on your phone. Correct answers score up to 1,000 points, and faster is better.',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '5–15 min',
    instructions: [
      'A question appears on the big screen.',
      'Answer on your phone before the timer runs out.',
      'Correct answers score 500 to 1,000 points. The faster you are, the more you get.',
    ],
    controls: 'Tap an answer, or type it and press Submit.',
    settings: [
      { key: 'rounds', label: 'Questions', type: 'number', min: 5, max: 30, step: 1, default: 10 },
      { key: 'questionTime', label: 'Time per question', type: 'number', min: 10, max: 60, step: 5, default: 20, unit: 's' },
      { key: 'difficulty', label: 'Difficulty', type: 'select', options: DIFFICULTY_OPTIONS, default: 'mixed' },
      {
        key: 'category',
        label: 'Category',
        type: 'select',
        options: [{ value: 'all', label: 'All categories' }, ...QUESTION_CATEGORIES.map((c) => ({ value: c, label: c }))],
        default: 'all',
      },
      { key: 'language', label: 'Language', type: 'select', options: [{ value: 'en', label: 'English' }], default: 'en' },
    ],
  },
  {
    id: 'closest-wins',
    collection: 'knowledge',
    name: 'Closest Wins',
    tagline: 'Nobody knows exactly. Get closest.',
    description: 'Estimation questions with a number for an answer. The closer your guess, the more you score.',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '5–10 min',
    instructions: [
      'Each question has a number as its answer.',
      'Type your best guess on your phone before time runs out.',
      'The closest guess wins the most points. Nail it exactly for a bonus.',
    ],
    controls: 'Type a number and press Lock in.',
    settings: [
      { key: 'rounds', label: 'Questions', type: 'number', min: 3, max: 20, step: 1, default: 8 },
      { key: 'questionTime', label: 'Time per question', type: 'number', min: 15, max: 60, step: 5, default: 25, unit: 's' },
      { key: 'difficulty', label: 'Difficulty', type: 'select', options: DIFFICULTY_OPTIONS, default: 'mixed' },
    ],
  },
  {
    id: 'memory-rush',
    collection: 'knowledge',
    name: 'Memory Rush',
    tagline: 'Look closely. It disappears.',
    description: 'A set of things flashes up on screen. Memorise it, then answer a question about what you saw.',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '4–8 min',
    instructions: [
      'Watch the screen: a group of items appears for a few seconds.',
      'Then they vanish and a question appears.',
      'Answer on your phone. Correct and fast scores the most.',
    ],
    controls: 'Watch, then tap the right answer.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 3, max: 15, step: 1, default: 8 },
      { key: 'difficulty', label: 'Difficulty', type: 'select', options: DIFFICULTY_OPTIONS.filter((o) => o.value !== 'mixed').concat({ value: 'mixed', label: 'Getting harder' }), default: 'mixed' },
    ],
  },
  {
    id: 'emoji-decode',
    collection: 'knowledge',
    name: 'Emoji Decode',
    tagline: 'Read between the emojis.',
    description: 'A string of emojis hides a movie, a song, a peribahasa, a phrase, a food or a place. Crack it before everyone else.',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '4–10 min',
    instructions: [
      'A row of emojis and a category appear on the big screen, with a blank for every letter of the answer.',
      'Work it out and type the answer on your phone. Wrong guesses are fine, keep trying.',
      'As time runs out, letters drop in one by one, but never more than half of them.',
      'Correct answers score 500 to 1,000 points. Faster is better.',
    ],
    controls: 'Type what you think the emojis spell out.',
    settings: [
      { key: 'rounds', label: 'Puzzles', type: 'number', min: 5, max: 30, step: 1, default: 12 },
      { key: 'questionTime', label: 'Time per puzzle', type: 'number', min: 20, max: 60, step: 5, default: 35, unit: 's' },
      {
        key: 'category',
        label: 'Category',
        type: 'select',
        options: [
          { value: 'all', label: 'Everything' },
          { value: 'Movies', label: 'Movies' },
          { value: 'Songs', label: 'Songs' },
          { value: 'Peribahasa', label: 'Peribahasa' },
          { value: 'Phrases', label: 'Phrases & idioms' },
          { value: 'Food', label: 'Food & drink' },
          { value: 'Places', label: 'Places' },
        ],
        default: 'all',
      },
    ],
  },
  {
    id: 'hive-mind',
    collection: 'knowledge',
    name: 'Hive Mind',
    tagline: 'Don’t be clever. Be popular.',
    description: 'Answer simple prompts like “name a yellow fruit”. You score for every other player who said the same thing as you.',
    minPlayers: 2,
    maxPlayers: 30,
    duration: '5–10 min',
    instructions: [
      'A prompt appears, like “Something you take to the beach”.',
      'Type the answer you think MOST people will give.',
      'Matching answers are grouped. The room leader can merge answers that mean the same thing.',
      'You score 100 points for every player in your group. The biggest group gets a bonus.',
    ],
    controls: 'Type one answer and press Send. Leader: tap two groups to merge them.',
    settings: [
      { key: 'rounds', label: 'Prompts', type: 'number', min: 3, max: 15, step: 1, default: 8 },
      { key: 'answerTime', label: 'Answer time', type: 'number', min: 15, max: 60, step: 5, default: 25, unit: 's' },
      { key: 'reviewTime', label: 'Merge time', type: 'number', min: 10, max: 60, step: 5, default: 20, unit: 's', help: 'Time the leader gets to merge answers that mean the same thing.' },
    ],
  },
  {
    id: 'draw-and-guess',
    collection: 'creative',
    name: 'Draw & Guess',
    tagline: 'Sketch it. Guess it. Laugh about it.',
    description: 'One player draws a secret word on their phone while everyone else races to guess it.',
    minPlayers: 2,
    maxPlayers: 30,
    duration: '5–15 min',
    instructions: [
      'One player gets a secret word and draws it on their phone.',
      'The drawing appears live on the big screen.',
      'Everyone else types guesses. Faster correct guesses score more, and the artist scores too.',
    ],
    controls: 'Artist: draw with your finger. Guessers: type a guess and press Send.',
    settings: [
      { key: 'turns', label: 'Drawing turns', type: 'number', min: 2, max: 30, step: 1, default: 6, help: 'Players take turns drawing in a fair rotation.' },
      { key: 'drawTime', label: 'Drawing time', type: 'number', min: 30, max: 150, step: 10, default: 80, unit: 's' },
      { key: 'difficulty', label: 'Word difficulty', type: 'select', options: DIFFICULTY_OPTIONS, default: 'mixed' },
      { key: 'clue', label: 'Word clue', type: 'toggle', default: true, help: 'Show guessers a subtle clue about the word.' },
      { key: 'hints', label: 'Letter hints', type: 'toggle', default: true, help: 'Reveal letters as time runs down.' },
      {
        key: 'limitedInk',
        label: 'Limited ink',
        type: 'select',
        options: [
          { value: 'off', label: 'Off' },
          { value: 'sometimes', label: 'Some turns' },
          { value: 'always', label: 'Every turn' },
        ],
        default: 'sometimes',
        help: 'Ink turns allow only a few lines, so every stroke counts.',
      },
    ],
  },
  {
    id: 'caption-battle',
    collection: 'creative',
    name: 'Caption Battle',
    tagline: 'One scene. Many punchlines.',
    description: 'Everyone writes a caption for the same silly scene, then votes for the best one. Votes are points.',
    minPlayers: 3,
    maxPlayers: 30,
    duration: '5–15 min',
    instructions: [
      'A funny scene appears on the big screen.',
      'Write your best caption on your phone.',
      'Vote for your favourite caption (not your own). Every vote you get is worth points.',
    ],
    controls: 'Type a caption, then tap your favourite to vote.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 2, max: 8, step: 1, default: 4 },
      { key: 'writeTime', label: 'Writing time', type: 'number', min: 30, max: 120, step: 10, default: 60, unit: 's' },
      { key: 'voteTime', label: 'Voting time', type: 'number', min: 15, max: 60, step: 5, default: 25, unit: 's' },
    ],
  },
  {
    id: 'story-chain',
    collection: 'creative',
    name: 'Story Chain',
    tagline: 'One story. Everyone writes it.',
    description: 'Build a story together. Each round everyone writes the next line, the room votes, and the winning line joins the story.',
    minPlayers: 3,
    maxPlayers: 30,
    duration: '6–15 min',
    instructions: [
      'The story starts with an opening line.',
      'Each round, write what happens next on your phone.',
      'Vote for the best line. The winner joins the story and earns points. Read the whole tale at the end!',
    ],
    controls: 'Type the next line, then tap your favourite to vote.',
    settings: [
      { key: 'rounds', label: 'Lines to add', type: 'number', min: 3, max: 10, step: 1, default: 5 },
      { key: 'writeTime', label: 'Writing time', type: 'number', min: 30, max: 120, step: 10, default: 60, unit: 's' },
      { key: 'voteTime', label: 'Voting time', type: 'number', min: 15, max: 60, step: 5, default: 25, unit: 's' },
    ],
  },
  {
    id: 'fake-artist',
    collection: 'creative',
    name: 'Fake Artist',
    tagline: 'One picture. One faker. One line each.',
    description: 'Everyone draws one shared picture, one line at a time. Everyone knows the secret word, except the fake artist, who has to bluff.',
    minPlayers: 3,
    maxPlayers: 12,
    duration: '5–15 min',
    instructions: [
      'Everyone sees the category. Everyone except the fake artist sees the secret word.',
      'Take turns adding ONE line to the shared drawing. Be clear enough to prove you know the word, but not so clear the faker catches on.',
      'Vote for the fake artist. If they are caught, they get one chance to guess the word and steal the round.',
    ],
    controls: 'On your turn draw one line, lifting your finger ends your turn. Then tap a player to vote.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 1, max: 8, step: 1, default: 3 },
      { key: 'laps', label: 'Lines per player', type: 'number', min: 1, max: 3, step: 1, default: 2 },
      { key: 'turnTime', label: 'Time per line', type: 'number', min: 10, max: 30, step: 5, default: 20, unit: 's' },
      { key: 'voteTime', label: 'Voting time', type: 'number', min: 20, max: 90, step: 10, default: 40, unit: 's' },
    ],
  },
  {
    id: 'odd-one-out',
    collection: 'creative',
    name: 'Odd One Out',
    tagline: 'Same word. Except for one of you.',
    description: 'Everyone gets the same secret word, except one player who gets a similar one. Give a one-word clue, then vote out the odd one.',
    minPlayers: 3,
    maxPlayers: 16,
    duration: '5–12 min',
    instructions: [
      'You get a secret word. One player has a slightly different word, and nobody knows who, not even them!',
      'Type a one-word clue about your word. Not too obvious, not too vague.',
      'Read everyone’s clues on the big screen, talk it over, then vote for the odd one out.',
    ],
    controls: 'Type a one-word clue, then tap a player to vote.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 2, max: 10, step: 1, default: 4 },
      { key: 'clueTime', label: 'Clue time', type: 'number', min: 20, max: 90, step: 5, default: 40, unit: 's' },
      { key: 'voteTime', label: 'Talk & vote time', type: 'number', min: 20, max: 120, step: 10, default: 60, unit: 's' },
    ],
  },
  {
    id: 'reaction-rush',
    collection: 'arcade',
    name: 'Reaction Rush',
    tagline: 'Wait for green. Then tap like lightning.',
    description: 'Hold your phone ready. When the screen turns green, tap as fast as you can. Tap early and it is a false start!',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '2–5 min',
    instructions: [
      'Watch your phone and the big screen.',
      'When it turns GREEN, tap as fast as you can.',
      'Tapping before green is a false start and costs points.',
    ],
    controls: 'Tap anywhere on the big button.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 3, max: 15, step: 1, default: 5 },
      { key: 'falseStartPenalty', label: 'False start penalty', type: 'number', min: 0, max: 1000, step: 50, default: 250, unit: 'pts' },
    ],
  },
  {
    id: 'tap-frenzy',
    collection: 'arcade',
    name: 'Tap Frenzy',
    tagline: 'Tap. Tap. TAP. TAP!',
    description: 'Short bursts of furious tapping. Some rounds you tap anywhere, some rounds you must alternate left and right.',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '2–5 min',
    instructions: [
      'When the round starts, tap the button as fast as you can.',
      'In “Left Right” rounds only alternating taps count.',
      'Most taps wins the round. Every tap is worth points too.',
    ],
    controls: 'Tap the big button (or alternate the two buttons).',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 2, max: 8, step: 1, default: 4 },
      { key: 'roundTime', label: 'Round length', type: 'number', min: 5, max: 20, step: 1, default: 10, unit: 's' },
    ],
  },
  {
    id: 'pattern-memory',
    collection: 'arcade',
    name: 'Pattern Memory',
    tagline: 'Watch the lights. Repeat them.',
    description: 'Four coloured pads light up in a pattern that grows every round. Repeat it on your phone without a slip.',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '3–8 min',
    instructions: [
      'Watch the pads light up in order.',
      'Repeat the same pattern on your phone.',
      'The pattern gets longer each round. Finish it fast for bonus points.',
    ],
    controls: 'Tap the coloured pads in the same order.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 3, max: 12, step: 1, default: 7 },
      { key: 'startLength', label: 'Starting length', type: 'number', min: 3, max: 6, step: 1, default: 3 },
      { key: 'speed', label: 'Speed', type: 'select', options: [{ value: 'relaxed', label: 'Relaxed' }, { value: 'normal', label: 'Normal' }, { value: 'fast', label: 'Fast' }], default: 'normal' },
    ],
  },
  {
    id: 'bomb-pass',
    collection: 'arcade',
    name: 'Bomb Pass',
    tagline: 'Answer fast. Pass it on. Don’t hold it.',
    description: 'A ticking bomb lands on one phone. Answer a quick question to pass it on. Nobody knows when it will go off.',
    minPlayers: 2,
    maxPlayers: 30,
    duration: '3–8 min',
    instructions: [
      'One player holds the bomb. Their phone shows a quick question.',
      'Answer it correctly to pass the bomb to someone else. A wrong answer gives you a new question.',
      'The fuse is secret. Whoever is holding the bomb when it explodes misses out on the survivor points.',
    ],
    controls: 'When you hold the bomb, tap the right answer fast.',
    settings: [
      { key: 'rounds', label: 'Bombs', type: 'number', min: 3, max: 10, step: 1, default: 5 },
      {
        key: 'fuse',
        label: 'Fuse length',
        type: 'select',
        options: [
          { value: 'short', label: 'Short (15–30s)' },
          { value: 'medium', label: 'Medium (25–45s)' },
          { value: 'long', label: 'Long (40–70s)' },
        ],
        default: 'medium',
      },
    ],
  },
  {
    id: 'misfit',
    collection: 'knowledge',
    name: 'Misfit',
    tagline: 'Three belong. One is the misfit.',
    description: 'Four things appear. Spot the one that does not fit with the others before everyone else does.',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '4–8 min',
    instructions: [
      'Four things appear on the big screen.',
      'Three of them share something. Tap the one that does not belong.',
      'Right and fast scores the most. The reason is revealed after each round.',
    ],
    controls: 'Tap the odd one out.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 5, max: 20, step: 1, default: 8 },
      { key: 'questionTime', label: 'Time per round', type: 'number', min: 10, max: 30, step: 5, default: 15, unit: 's' },
    ],
  },
  {
    id: 'rank-it',
    collection: 'knowledge',
    name: 'Rank It',
    tagline: 'Put it in order. If you can.',
    description: 'Four things, one ranking. Sort them by size, age, speed or height. Every item in the right spot scores.',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '4–10 min',
    instructions: [
      'Four things appear with a ranking, like “oldest to newest”.',
      'Tap them on your phone in the order you think is right, then lock it in.',
      'Every item in the right place scores. A perfect order earns a bonus, more if you are quick.',
    ],
    controls: 'Tap the items in order, then press Lock in.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 3, max: 15, step: 1, default: 6 },
      { key: 'questionTime', label: 'Time per round', type: 'number', min: 20, max: 60, step: 5, default: 30, unit: 's' },
    ],
  },
  {
    id: 'bluff-it',
    collection: 'creative',
    name: 'Bluff It',
    tagline: 'Fake the facts. Find the truth.',
    description: 'A strange but true fact has a blank. Everyone writes a believable fake answer, then tries to pick the real one.',
    minPlayers: 3,
    maxPlayers: 30,
    duration: '6–15 min',
    instructions: [
      'A true fact appears with a word missing.',
      'Write a fake answer that sounds real enough to fool everyone.',
      'Then pick the real answer. Finding the truth scores, and so does every player you fool.',
    ],
    controls: 'Type a fake answer, then tap the one you think is true.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 3, max: 8, step: 1, default: 4 },
      { key: 'writeTime', label: 'Writing time', type: 'number', min: 30, max: 90, step: 5, default: 45, unit: 's' },
      { key: 'voteTime', label: 'Picking time', type: 'number', min: 15, max: 45, step: 5, default: 20, unit: 's' },
    ],
  },
  {
    id: 'most-likely',
    collection: 'creative',
    name: 'Most Likely To',
    tagline: 'Who in this room would do that?',
    description: 'A silly prompt appears and everyone secretly votes for the player who fits it best. Side with the crowd to score.',
    minPlayers: 3,
    maxPlayers: 30,
    duration: '4–10 min',
    instructions: [
      'A prompt appears, like “Who is most likely to fall asleep at a party?”.',
      'Secretly vote for any other player on your phone.',
      'Vote with the majority to score. The player with the most votes wins the title (and a few points).',
    ],
    controls: 'Tap a player to vote.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 3, max: 12, step: 1, default: 6 },
      { key: 'voteTime', label: 'Voting time', type: 'number', min: 10, max: 30, step: 5, default: 15, unit: 's' },
    ],
  },
  {
    id: 'stop-the-clock',
    collection: 'arcade',
    name: 'Stop the Clock',
    tagline: 'Count in your head. Stop it dead on.',
    description: 'A stopwatch starts, then disappears. Stop it on your phone as close to the target time as you can.',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '2–5 min',
    instructions: [
      'Each round shows a target time, like 7.00 seconds.',
      'The stopwatch starts, then vanishes after a moment. Keep counting in your head.',
      'Press STOP when you think it hits the target. The closest stop wins the round.',
    ],
    controls: 'Press the STOP button once.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 3, max: 10, step: 1, default: 5 },
      {
        key: 'visibleFor',
        label: 'Clock visible for',
        type: 'select',
        options: [
          { value: '1', label: '1 second' },
          { value: '2', label: '2 seconds' },
          { value: '3', label: '3 seconds' },
        ],
        default: '2',
        help: 'How long the stopwatch shows before it disappears.',
      },
    ],
  },
  {
    id: 'colour-clash',
    collection: 'arcade',
    name: 'Colour Clash',
    tagline: 'Your eyes say one thing. Your brain says another.',
    description: 'Colour words painted in the wrong colours. Tap the right one fast without letting the word trick you.',
    minPlayers: 1,
    maxPlayers: 30,
    duration: '2–5 min',
    instructions: [
      'A colour word appears painted in a colour, like the word RED in blue paint.',
      '“Ink” rounds: tap the paint colour. “Word” rounds: tap the colour the word names. Word-round buttons are colours only, no text.',
      'The buttons swap places after every tap, so keep your eyes open.',
      'Right answers score, wrong ones cost points. The best three each round earn a bonus.',
    ],
    controls: 'Tap one of the four colour buttons, as fast as you can.',
    settings: [
      { key: 'rounds', label: 'Rounds', type: 'number', min: 2, max: 6, step: 1, default: 4 },
      { key: 'roundTime', label: 'Round length', type: 'number', min: 15, max: 40, step: 5, default: 20, unit: 's' },
    ],
  },
];

/**
 * Games that can be part of Mixed Mode, where each round is one round of a randomly chosen game.
 * Story Chain is left out: one line of a story is not a game on its own.
 */
export const MIXABLE_GAME_IDS: GameId[] = GAME_CATALOG.map((g) => g.id).filter((id) => id !== 'story-chain');

/** Picked by default: quick rounds that work with any group size. */
export const MIXED_DEFAULT_GAMES: GameId[] = [
  'brain-battle', 'closest-wins', 'emoji-decode', 'misfit', 'rank-it', 'memory-rush',
  'reaction-rush', 'stop-the-clock', 'colour-clash', 'tap-frenzy', 'most-likely', 'draw-and-guess',
];

/** Longer rounds: still allowed in Mixed Mode, but flagged so the leader knows. */
export const MIXED_LONG_GAMES: GameId[] = ['fake-artist', 'odd-one-out', 'caption-battle', 'bluff-it', 'hive-mind'];

export const MIXED_META: GameMeta = {
  id: 'mixed',
  collection: 'knowledge',
  name: 'Mixed Mode',
  tagline: 'Every round is a surprise game.',
  description: 'Pick any games you like. Each round is one round of a randomly chosen game, with one scoreboard across the whole mix.',
  minPlayers: 1,
  maxPlayers: 30,
  duration: '5–25 min',
  instructions: [
    'Every round is one round of a random game from the mix.',
    'The big screen shows which game is next and how to play it.',
    'Points from every game add up on one scoreboard. Highest total wins.',
  ],
  controls: 'Changes every round: follow the instructions on your phone.',
  settings: [
    {
      key: 'games',
      label: 'Games in the mix',
      type: 'multi',
      options: MIXABLE_GAME_IDS.map((id) => {
        const g = GAME_CATALOG.find((m) => m.id === id)!;
        return { value: id, label: g.name, hint: MIXED_LONG_GAMES.includes(id) ? 'longer round' : g.minPlayers > 1 ? `${g.minPlayers}+ players` : undefined };
      }),
      default: MIXED_DEFAULT_GAMES.join(','),
      min: 1,
      help: 'Games that need more players than are in the room are skipped automatically.',
    },
    { key: 'rounds', label: 'Rounds', type: 'number', min: 4, max: 30, step: 1, default: 12 },
  ],
};

GAME_CATALOG.push(MIXED_META);

/** Settings that turn a full game into a single round of Mixed Mode (catalogue defaults otherwise). */
export function singleRoundSettings(meta: GameMeta): GameSettings {
  const s: GameSettings = {};
  for (const f of meta.settings) s[f.key] = f.default;
  if ('rounds' in s) s.rounds = 1;
  if ('turns' in s) s.turns = 1;
  if (meta.id === 'fake-artist') s.laps = 1;
  if (meta.id === 'pattern-memory') s.startLength = 4;
  return s;
}

/** Parse a 'multi' setting value into its list of ids. */
export function parseMulti(value: unknown): string[] {
  return String(value ?? '').split(',').map((s) => s.trim()).filter(Boolean);
}

export function getGameMeta(id: string): GameMeta | undefined {
  return GAME_CATALOG.find((g) => g.id === id);
}

export function gamesInCollection(collection: CollectionId): GameMeta[] {
  return GAME_CATALOG.filter((g) => g.collection === collection);
}

export function defaultSettings(meta: GameMeta): GameSettings {
  const out: GameSettings = {};
  for (const f of meta.settings) out[f.key] = f.default;
  return out;
}

/** Coerce untrusted settings into a valid settings object for the given game. Unknown keys are dropped. */
export function sanitizeSettings(meta: GameMeta, input: unknown): GameSettings {
  const src = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const out: GameSettings = {};
  for (const f of meta.settings) {
    const v = src[f.key];
    if (f.type === 'number') {
      const n = typeof v === 'number' ? v : Number(v);
      if (!Number.isFinite(n)) out[f.key] = f.default;
      else {
        const step = f.step ?? 1;
        const snapped = Math.round((n - f.min) / step) * step + f.min;
        out[f.key] = Math.min(f.max, Math.max(f.min, snapped));
      }
    } else if (f.type === 'select') {
      out[f.key] = f.options.some((o) => o.value === v) ? (v as string) : f.default;
    } else if (f.type === 'multi') {
      const allowed = new Set(f.options.map((o) => o.value));
      const picked = [...new Set(parseMulti(v))].filter((x) => allowed.has(x));
      out[f.key] = picked.length >= (f.min ?? 1) ? picked.join(',') : f.default;
    } else {
      out[f.key] = typeof v === 'boolean' ? v : f.default;
    }
  }
  return out;
}
