import { NavLink, Link } from 'react-router-dom';
import { Menu, X, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Logo } from './Logo';
import { SoundButton } from './SoundSettings';

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/collections/knowledge', label: 'Knowledge', color: 'text-purple' },
  { to: '/collections/creative', label: 'Creative', color: 'text-pink' },
  { to: '/collections/arcade', label: 'Arcade', color: 'text-cyan' },
  { to: '/how-to-play', label: 'How to Play' },
];

export function NavBar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-bg/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="shrink-0" onClick={() => setOpen(false)}>
          <Logo size={34} textClass="text-xl sm:text-2xl" />
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => `rounded-xl px-3.5 py-2 text-sm font-semibold transition ${isActive ? `bg-white/10 ${l.color ?? 'text-ink'}` : 'text-muted hover:text-ink hover:bg-white/5'}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <SoundButton role="host" />
          <button className="rounded-xl p-2 text-muted hover:bg-white/5 md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-white/5 px-4 py-3 md:hidden" aria-label="Mobile">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setOpen(false)} className={({ isActive }) => `block rounded-xl px-3 py-3 font-semibold ${isActive ? 'bg-white/10' : 'text-muted'}`}>
              {l.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mx-auto mt-16 flex max-w-7xl flex-col items-center justify-between gap-3 border-t border-white/5 px-6 py-8 text-sm text-muted sm:flex-row">
      <span>DuaTigaSepuluh — Think. Create. Play Together.</span>
      <Link to="/admin" className="inline-flex items-center gap-1.5 opacity-60 hover:opacity-100" aria-label="Admin">
        <ShieldCheck className="size-4" /> Admin
      </Link>
    </footer>
  );
}
