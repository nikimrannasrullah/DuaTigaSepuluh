/** Renders a fact with its "____" blank highlighted, or filled with an answer. */
export function Fact({ text, fill, className = '' }: { text: string; fill?: string | null; className?: string }) {
  const [before, after = ''] = text.split('____');
  return (
    <p className={className}>
      {before}
      <span className={`mx-1 inline-block min-w-24 rounded-xl px-2 ${fill ? 'bg-success/20 text-success' : 'border-b-4 border-pink text-transparent'}`}>{fill ?? '____'}</span>
      {after}
    </p>
  );
}
