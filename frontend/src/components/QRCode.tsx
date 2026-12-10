import { useEffect, useState } from 'react';
import QR from 'qrcode';

/** QR code generated locally (no external service), so it works offline on a LAN. */
export function QRCode({ value, size = 280 }: { value: string; size?: number }) {
  const [src, setSrc] = useState<string>('');
  useEffect(() => {
    QR.toDataURL(value, { margin: 1, width: size * 2, errorCorrectionLevel: 'M', color: { dark: '#101225', light: '#FFFFFF' } })
      .then(setSrc)
      .catch(() => setSrc(''));
  }, [value, size]);
  return (
    <div className="rounded-3xl bg-white p-3 shadow-[var(--shadow-glow-purple)]" style={{ width: size + 24, height: size + 24 }}>
      {src ? <img src={src} width={size} height={size} alt={`QR code to join: ${value}`} className="rounded-xl" /> : <div className="size-full animate-pulse rounded-xl bg-slate-200" />}
    </div>
  );
}
