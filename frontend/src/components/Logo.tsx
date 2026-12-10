/** DuaTigaSepuluh logo: three tumbling game tiles (2 pips, 3 pips, play) + a tri-colour wordmark. */
export function LogoMark({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="lm-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#A78BFA" /><stop offset="1" stopColor="#7C3AED" /></linearGradient>
        <linearGradient id="lm-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#67E8F9" /><stop offset="1" stopColor="#06B6D4" /></linearGradient>
        <linearGradient id="lm-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F9A8D4" /><stop offset="1" stopColor="#EC4899" /></linearGradient>
      </defs>
      <g transform="rotate(-14 17 37)">
        <rect x="3" y="24" width="26" height="26" rx="7" fill="url(#lm-a)" />
        <circle cx="11" cy="32" r="3.2" fill="#fff" />
        <circle cx="21" cy="42" r="3.2" fill="#fff" />
      </g>
      <g transform="rotate(4 34 28)">
        <rect x="21" y="12" width="26" height="26" rx="7" fill="url(#lm-b)" stroke="#101225" strokeWidth="2.5" />
        <circle cx="27" cy="18" r="3" fill="#101225" />
        <circle cx="33" cy="24" r="3" fill="#101225" />
        <circle cx="39" cy="30" r="3" fill="#101225" />
      </g>
      <g transform="rotate(16 49 44)">
        <rect x="36" y="31" width="26" height="26" rx="7" fill="url(#lm-c)" stroke="#101225" strokeWidth="2.5" />
        <path d="M45 37.5 L55 44 L45 50.5 Z" fill="#fff" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`font-display font-bold tracking-tight leading-none ${className}`}>
      <span className="text-violet">Dua</span>
      <span className="text-cyan">Tiga</span>
      <span className="text-pink">Sepuluh</span>
    </span>
  );
}

export function Logo({ size = 40, className = '', textClass = 'text-2xl' }: { size?: number; className?: string; textClass?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} aria-label="DuaTigaSepuluh">
      <LogoMark size={size} />
      <Wordmark className={textClass} />
    </span>
  );
}
