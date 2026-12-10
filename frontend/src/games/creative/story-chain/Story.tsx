import { motion } from 'framer-motion';
import type { StoryChainHostView } from '@dts/shared';

export function StoryText({ story, large = false, limit }: { story: StoryChainHostView['story']; large?: boolean; limit?: number }) {
  const lines = limit ? story.slice(-limit) : story;
  return (
    <div className={`space-y-2 ${large ? 'text-2xl' : 'text-base'} leading-relaxed`}>
      {limit && story.length > limit && <p className="text-muted">…</p>}
      {lines.map((l, i) => (
        <motion.p key={`${i}-${l.text}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          {l.text}
          {l.authorName && <span className="ml-2 align-middle text-xs font-semibold" style={{ color: l.authorColor ?? undefined }}>— {l.authorName}</span>}
        </motion.p>
      ))}
    </div>
  );
}
