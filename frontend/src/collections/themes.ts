import { Brain, Palette, Zap, type LucideIcon } from 'lucide-react';
import type { CollectionId } from '@dts/shared';
import type { MusicTheme } from '../audio/music';

export interface CollectionTheme {
  icon: LucideIcon;
  gradient: string;
  glow: string;
  hoverGlow: string;
  text: string;
  ring: string;
  soft: string;
  music: MusicTheme;
}

export const THEMES: Record<CollectionId, CollectionTheme> = {
  knowledge: {
    icon: Brain,
    gradient: 'from-[#8B5CF6] to-[#22D3EE]',
    glow: 'shadow-[var(--shadow-glow-purple)]',
    hoverGlow: 'hover:shadow-[var(--shadow-glow-purple)]',
    text: 'text-purple',
    ring: 'ring-purple',
    soft: 'bg-purple/15',
    music: 'knowledge',
  },
  creative: {
    icon: Palette,
    gradient: 'from-[#F472B6] to-[#FB923C]',
    glow: 'shadow-[var(--shadow-glow-pink)]',
    hoverGlow: 'hover:shadow-[var(--shadow-glow-pink)]',
    text: 'text-pink',
    ring: 'ring-pink',
    soft: 'bg-pink/15',
    music: 'creative',
  },
  arcade: {
    icon: Zap,
    gradient: 'from-[#22D3EE] to-[#FACC15]',
    glow: 'shadow-[var(--shadow-glow-cyan)]',
    hoverGlow: 'hover:shadow-[var(--shadow-glow-cyan)]',
    text: 'text-cyan',
    ring: 'ring-cyan',
    soft: 'bg-cyan/15',
    music: 'arcade',
  },
};

/** Display string for recommended players. */
export function playersLabel(min: number, max: number, gameId?: string): string {
  const rec = gameId === 'draw-and-guess' ? 3 : Math.max(2, min);
  return `${rec}–${max} players`;
}
