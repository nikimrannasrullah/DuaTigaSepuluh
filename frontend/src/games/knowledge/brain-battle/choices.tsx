import { Circle, Diamond, Square, Triangle, type LucideIcon } from 'lucide-react';

/** Each answer has a colour AND a shape, so it is readable for colour-blind players too. */
export const CHOICE_STYLES: { bg: string; text: string; icon: LucideIcon; label: string }[] = [
  { bg: 'bg-[#8B5CF6]', text: 'text-white', icon: Triangle, label: 'A' },
  { bg: 'bg-[#0EA5E9]', text: 'text-white', icon: Diamond, label: 'B' },
  { bg: 'bg-[#EC4899]', text: 'text-white', icon: Circle, label: 'C' },
  { bg: 'bg-[#EAB308]', text: 'text-[#101225]', icon: Square, label: 'D' },
  { bg: 'bg-[#22C55E]', text: 'text-white', icon: Triangle, label: 'E' },
  { bg: 'bg-[#FB923C]', text: 'text-[#101225]', icon: Diamond, label: 'F' },
];
