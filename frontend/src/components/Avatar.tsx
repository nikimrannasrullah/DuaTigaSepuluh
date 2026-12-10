/** Player avatar: initial on the player's colour. */
export function Avatar({ name, color, size = 40, dim = false }: { name: string; color: string; size?: number; dim?: boolean }) {
  const initial = [...name.trim()][0]?.toUpperCase() ?? '?';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-2xl font-display font-bold text-bg ${dim ? 'opacity-40 grayscale' : ''}`}
      style={{ width: size, height: size, background: color, fontSize: size * 0.45 }}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}
