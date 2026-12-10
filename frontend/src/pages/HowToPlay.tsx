import { MonitorPlay, QrCode, RefreshCw, Smartphone, Volume2, Wifi } from 'lucide-react';
import { COLLECTIONS } from '@dts/shared';
import { useCatalog } from '../hooks/useCatalog';
import { THEMES } from '../collections/themes';

export function HowToPlay() {
  const { games } = useCatalog();
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-5xl font-bold">How to Play</h1>
      <p className="mt-3 text-lg text-muted">Everything you need for a great game night in under a minute.</p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {[
          { icon: MonitorPlay, title: 'The big screen', text: 'One person opens DuaTigaSepuluh on a laptop, PC or TV browser and presses Create Room. This screen shows questions, drawings and scores, and plays the soundtrack.' },
          { icon: QrCode, title: 'Joining', text: 'Everyone else scans the QR code with their phone camera, or opens the address shown and types the 4-letter room code. Pick a nickname and you are in.' },
          { icon: Smartphone, title: 'Your phone is the controller', text: 'Each game turns your phone into the right controller: answer buttons, a drawing canvas or a giant reaction button.' },
          { icon: RefreshCw, title: 'Dropped connection?', text: 'Just reopen the page on the same phone. You come back as the same player with your score.' },
          { icon: Wifi, title: 'Same Wi-Fi or online', text: 'Play on your home network with no internet needed, or online when the host has set up a public address.' },
          { icon: Volume2, title: 'Sound', text: 'Use the Sound button to change music and effect volumes. Phones have their own effect settings.' },
        ].map((s) => (
          <div key={s.title} className="card p-6">
            <s.icon className="mb-3 size-7 text-violet" />
            <h2 className="text-xl font-bold">{s.title}</h2>
            <p className="mt-2 text-muted">{s.text}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-14 text-3xl font-bold">The games</h2>
      <div className="mt-6 space-y-4">
        {games.map((g) => {
          const t = THEMES[g.collection];
          return (
            <div key={g.id} className="card p-6">
              <div className={`chip mb-3 ${t.soft} ${t.text}`}>
                <t.icon className="size-4" /> {COLLECTIONS[g.collection].name}
              </div>
              <h3 className="text-2xl font-bold">{g.name}</h3>
              <ol className="mt-3 list-inside list-decimal space-y-1 text-muted">
                {g.instructions.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ol>
              <p className="mt-3 text-sm"><span className="font-semibold">Controls:</span> <span className="text-muted">{g.controls}</span></p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
