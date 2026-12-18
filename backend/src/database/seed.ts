/**
 * Idempotent database seed: collections, games, the first admin account and the built-in content.
 * Built-in questions/words are only inserted when missing, so admin edits are never overwritten.
 */
import { COLLECTIONS, COLLECTION_ORDER, GAME_CATALOG, QUESTION_CATEGORIES, defaultSettings } from '@dts/shared';
import { config } from '../config.js';
import { prisma } from './client.js';
import { hashPassword } from '../auth/password.js';
import { questionInput } from '../api/schemas.js';
import { builtInQuestions, CAPTION_SCENES, DRAWING_HINTS, DRAWING_WORDS, ESTIMATION_QUESTIONS, STORY_STARTERS } from './content/index.js';

/** Every planned game, including those not implemented yet (they stay hidden from players until implemented). */
const ALL_GAMES: { id: string; collection: string; name: string; description: string }[] = [
  { id: 'brain-battle', collection: 'knowledge', name: 'Brain Battle', description: 'Quiz competition with speed-based scoring.' },
  { id: 'closest-wins', collection: 'knowledge', name: 'Closest Wins', description: 'Estimation challenge: closest answer wins.' },
  { id: 'memory-rush', collection: 'knowledge', name: 'Memory Rush', description: 'Memorise sequences and patterns.' },
  { id: 'draw-and-guess', collection: 'creative', name: 'Draw & Guess', description: 'Draw a secret word while others guess.' },
  { id: 'caption-battle', collection: 'creative', name: 'Caption Battle', description: 'Write captions and vote for the funniest.' },
  { id: 'story-chain', collection: 'creative', name: 'Story Chain', description: 'Build a story one sentence at a time.' },
  { id: 'reaction-rush', collection: 'arcade', name: 'Reaction Rush', description: 'Tap the moment the screen turns green.' },
  { id: 'tap-frenzy', collection: 'arcade', name: 'Tap Frenzy', description: 'Tap as many times as you can.' },
  { id: 'pattern-memory', collection: 'arcade', name: 'Pattern Memory', description: 'Repeat ever longer colour sequences.' },
  { id: 'emoji-decode', collection: 'knowledge', name: 'Emoji Decode', description: 'Decode movies, songs and sayings from emojis.' },
  { id: 'hive-mind', collection: 'knowledge', name: 'Hive Mind', description: 'Score by matching what most players say.' },
  { id: 'fake-artist', collection: 'creative', name: 'Fake Artist', description: 'Draw one line each and find the faker.' },
  { id: 'odd-one-out', collection: 'creative', name: 'Odd One Out', description: 'One-word clues to find who has a different word.' },
  { id: 'bomb-pass', collection: 'arcade', name: 'Bomb Pass', description: 'Answer quick questions to pass the ticking bomb.' },
  { id: 'misfit', collection: 'knowledge', name: 'Misfit', description: 'Spot the one that does not belong.' },
  { id: 'rank-it', collection: 'knowledge', name: 'Rank It', description: 'Put four things in the right order.' },
  { id: 'bluff-it', collection: 'creative', name: 'Bluff It', description: 'Write fake answers and find the true one.' },
  { id: 'most-likely', collection: 'creative', name: 'Most Likely To', description: 'Vote for the friend who fits the prompt best.' },
  { id: 'stop-the-clock', collection: 'arcade', name: 'Stop the Clock', description: 'Stop a hidden stopwatch on the target time.' },
  { id: 'colour-clash', collection: 'arcade', name: 'Colour Clash', description: 'Tap the right colour, not the word.' },
  { id: 'mixed', collection: 'knowledge', name: 'Mixed Mode', description: 'Each round is one round of a random game from your mix.' },
];

async function main() {
  for (const [i, id] of COLLECTION_ORDER.entries()) {
    const c = COLLECTIONS[id];
    await prisma.gameCollection.upsert({
      where: { id },
      update: { name: c.name, description: c.description, primaryColor: c.primary, secondaryColor: c.secondary, sortOrder: i },
      create: { id, name: c.name, description: c.description, primaryColor: c.primary, secondaryColor: c.secondary, sortOrder: i },
    });
  }

  for (const [i, g] of ALL_GAMES.entries()) {
    const meta = GAME_CATALOG.find((m) => m.id === g.id);
    await prisma.game.upsert({
      where: { id: g.id },
      update: { name: meta?.name ?? g.name, collectionId: g.collection, sortOrder: i },
      create: {
        id: g.id,
        collectionId: g.collection,
        name: meta?.name ?? g.name,
        description: meta?.description ?? g.description,
        sortOrder: i,
        defaultSettings: JSON.stringify(meta ? defaultSettings(meta) : {}),
      },
    });
  }

  // First admin account (only created if no admin exists yet).
  if ((await prisma.adminUser.count()) === 0) {
    if (!config.adminPassword) {
      console.warn('[seed] ADMIN_PASSWORD is not set: no admin account was created. Set it in .env and run the seed again.');
    } else if (config.adminPassword.length < 8) {
      console.warn('[seed] ADMIN_PASSWORD must be at least 8 characters: no admin account was created.');
    } else {
      await prisma.adminUser.create({ data: { username: config.adminUsername, passwordHash: await hashPassword(config.adminPassword) } });
      console.log(`[seed] Admin account "${config.adminUsername}" created.`);
    }
  }

  for (const name of QUESTION_CATEGORIES) await prisma.questionCategory.upsert({ where: { name }, update: {}, create: { name } });
  const cats = new Map((await prisma.questionCategory.findMany()).map((c) => [c.name, c.id]));

  let addedQ = 0;
  const existing = new Set((await prisma.question.findMany({ select: { text: true, game: true } })).map((q) => `${q.game}|${q.text}`));
  for (const raw of builtInQuestions()) {
    const q = questionInput.parse(raw);
    if (existing.has(`brain-battle|${q.text}`)) continue;
    await prisma.question.create({
      data: {
        game: 'brain-battle',
        categoryId: cats.get(q.category)!,
        type: q.type,
        difficulty: q.difficulty,
        language: q.language,
        text: q.text,
        choices: q.choices ? JSON.stringify(q.choices) : null,
        answer: JSON.stringify(q.answer),
        tolerance: q.tolerance ?? null,
        unit: q.unit ?? null,
        explanation: q.explanation ?? null,
      },
    });
    addedQ++;
  }

  // Closest Wins estimation questions.
  const DIFF = { e: 'easy', m: 'medium', h: 'hard' } as const;
  for (const [category, d, text, answer, unit, explanation] of ESTIMATION_QUESTIONS) {
    if (existing.has(`closest-wins|${text}`)) continue;
    await prisma.question.create({
      data: {
        game: 'closest-wins',
        categoryId: cats.get(category)!,
        type: 'numeric',
        difficulty: DIFF[d],
        language: 'en',
        text,
        answer: JSON.stringify(answer),
        tolerance: 0,
        unit: unit || null,
        explanation: explanation ?? null,
      },
    });
    addedQ++;
  }

  // Caption Battle scenes and Story Chain starters (added once; admins may edit or disable them).
  const scenes = new Set((await prisma.captionPrompt.findMany({ select: { scenario: true } })).map((c) => c.scenario));
  for (const s of CAPTION_SCENES) if (!scenes.has(s.scenario)) await prisma.captionPrompt.create({ data: { prompt: s.emoji, scenario: s.scenario } });
  const starters = new Set((await prisma.storyPrompt.findMany({ select: { starter: true } })).map((s) => s.starter));
  for (const starter of STORY_STARTERS) if (!starters.has(starter)) await prisma.storyPrompt.create({ data: { starter } });

  const wordsBefore = await prisma.drawingWord.count();
  for (const [difficulty, words] of Object.entries(DRAWING_WORDS)) {
    for (const word of words) {
      await prisma.drawingWord.upsert({
        where: { word_language: { word, language: 'en' } },
        update: {},
        create: { word, difficulty, language: 'en', hint: DRAWING_HINTS[word] ?? null },
      });
      // Fill in clues for databases seeded before hints existed, without touching clues an admin wrote.
      if (DRAWING_HINTS[word]) {
        await prisma.drawingWord.updateMany({ where: { word, language: 'en', hint: null }, data: { hint: DRAWING_HINTS[word] } });
      }
    }
  }

  const [q, w] = await Promise.all([prisma.question.count(), prisma.drawingWord.count()]);
  const [cp, sp] = await Promise.all([prisma.captionPrompt.count(), prisma.storyPrompt.count()]);
  console.log(`[seed] Done. Questions: ${q} (+${addedQ}), drawing words: ${w} (+${w - wordsBefore}), caption scenes: ${cp}, story starters: ${sp}.`);
}

main()
  .catch((err) => {
    console.error('[seed] failed', err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
