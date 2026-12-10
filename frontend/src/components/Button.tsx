import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { getAudio } from '../audio/AudioManager';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
type Size = 'sm' | 'md' | 'lg' | 'xl';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-gradient-to-br from-purple to-[#6D28D9] text-white shadow-[var(--shadow-glow-purple)] hover:brightness-110',
  secondary: 'bg-elevated text-ink border border-white/10 hover:bg-[#363a5e]',
  ghost: 'bg-transparent text-muted hover:text-ink hover:bg-white/5',
  danger: 'bg-error/15 text-error border border-error/30 hover:bg-error/25',
  success: 'bg-gradient-to-br from-success to-[#16A34A] text-white hover:brightness-110',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm rounded-xl gap-1.5',
  md: 'h-11 px-5 text-base rounded-2xl gap-2',
  lg: 'h-14 px-7 text-lg rounded-2xl gap-2.5',
  xl: 'h-20 px-10 text-2xl rounded-3xl gap-3',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  loading?: boolean;
  silent?: boolean;
  audioRole?: 'host' | 'controller';
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon, loading, silent, audioRole = 'host', className = '', children, onClick, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      onClick={(e) => {
        if (!silent) getAudio(audioRole).sfx('click');
        onClick?.(e);
      }}
      className={`inline-flex items-center justify-center font-display font-semibold transition active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {loading ? <span className="size-5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : icon}
      {children}
    </button>
  );
});
