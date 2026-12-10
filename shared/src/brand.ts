/** Brand constants shared by the host UI, controller UI and server. */
export const BRAND = {
  name: 'DuaTigaSepuluh',
  tagline: 'Think. Create. Play Together.',
  supporting: 'One room. Many games. Endless fun.',
} as const;

export type CollectionId = 'knowledge' | 'creative' | 'arcade';

export interface CollectionInfo {
  id: CollectionId;
  name: string;
  description: string;
  blurb: string;
  primary: string;
  secondary: string;
}

export const COLLECTIONS: Record<CollectionId, CollectionInfo> = {
  knowledge: {
    id: 'knowledge',
    name: 'Knowledge',
    description: 'Challenge your brain and prove what you know.',
    blurb: 'Think fast, remember more and compete for the highest score.',
    primary: '#8B5CF6',
    secondary: '#22D3EE',
  },
  creative: {
    id: 'creative',
    name: 'Creative',
    description: 'Draw, imagine and make everyone laugh.',
    blurb: 'Draw funny things, create ridiculous captions and build stories together.',
    primary: '#F472B6',
    secondary: '#FB923C',
  },
  arcade: {
    id: 'arcade',
    name: 'Arcade',
    description: 'Test your reflexes and beat the clock.',
    blurb: 'Test your reflexes, speed and memory against everyone.',
    primary: '#22D3EE',
    secondary: '#FACC15',
  },
};

export const COLLECTION_ORDER: CollectionId[] = ['knowledge', 'creative', 'arcade'];

/** Distinct, readable player colours (used for avatars and drawing attribution). */
export const PLAYER_COLORS = [
  '#8B5CF6', '#22D3EE', '#F472B6', '#FACC15', '#22C55E', '#FB923C', '#A78BFA', '#38BDF8',
  '#F87171', '#34D399', '#E879F9', '#FDE047', '#60A5FA', '#FDBA74', '#4ADE80', '#C084FC',
];
