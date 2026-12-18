<p align="center">
  <img src="docs/logo.png" alt="DuaTigaSepuluh" width="420">
</p>

<p align="center"><b>Think. Create. Play Together.</b></p>

<p align="center">
  A browser-based multiplayer party-game platform for classrooms, families, friends and events.<br>
  One big screen hosts the game. Everyone else plays on their phone. No app to install.
</p>

---

DuaTigaSepuluh runs on a laptop, PC or small server. The **host screen** (a TV, projector or laptop) shows the room,
the questions, the drawings and the scores. **Players** scan a QR code or type a four-letter room code on their phone
and use it as a controller. Rooms take **2 to 30 players**.

The platform has three collections, and **all twenty games are playable**.

| Collection | Game | Players |
| --- | --- | --- |
| 🧠 Knowledge | **Brain Battle**: fast multiple-choice quiz, points for speed | 1–30 |
| | **Closest Wins**: estimation questions with a number answer; the closest guess wins, exact answers get a bonus | 1–30 |
| | **Memory Rush**: items flash up, then vanish; answer a question about what you saw (missing item, count, order or colour) | 1–30 |
| | **Misfit**: four things appear; tap the one that doesn't belong, then see why | 1–30 |
| | **Rank It**: put four things in order (oldest to newest, smallest to largest…); every item in the right place scores | 1–30 |
| | **Emoji Decode**: type the movie, song, peribahasa, phrase, food or place hidden in a row of emojis; blanks show the answer's shape and letters drop in as time runs out, up to half (283 puzzles) | 1–30 |
| | **Hive Mind**: answer prompts like “a yellow fruit” and score for matching everyone else; the room leader merges answers that mean the same thing (236 prompts) | 2–30 |
| 🎨 Creative | **Draw & Guess**: one player draws on their phone, everyone else guesses with an optional subtle clue. Twist: limited-ink turns allow only 5 lines | 2–30 |
| | **Caption Battle**: everyone captions the same silly emoji scene, then votes for the best (no self-votes) | 3–30 |
| | **Story Chain**: build a story together; each round everyone writes the next line, the room votes, and the winning line joins the story | 3–30 |
| | **Bluff It**: a true fact has a blank; everyone writes a believable fake, then picks the real answer. Points for finding the truth and for every player you fool | 3–30 |
| | **Most Likely To**: a silly prompt appears and everyone secretly votes for a player; siding with the crowd scores | 3–30 |
| | **Fake Artist**: everyone adds one line to a shared drawing; one faker doesn't know the word. Catch them, or they steal the round by guessing it (315 words) | 3–12 |
| | **Odd One Out**: everyone gets the same word except one player; give one-word clues and vote out the odd one (380 word pairs) | 3–16 |
| ⚡ Arcade | **Reaction Rush**: wait for green, tap first, don't jump the gun | 1–30 |
| | **Tap Frenzy**: short bursts of furious tapping; “Left Right” rounds only count alternating taps | 1–30 |
| | **Pattern Memory**: four coloured pads light up in a pattern that grows every round; repeat it on your phone | 1–30 |
| | **Stop the Clock**: a stopwatch starts, then vanishes; stop it as close to the target time as you can | 1–30 |
| | **Colour Clash**: colour words painted in the wrong colours; tap the paint colour, or in word rounds the colour the word names (colour-only buttons); buttons swap places every card | 1–30 |
| | **Bomb Pass**: a ticking bomb with a secret fuse; answer a quick question to pass it on (526 questions plus endless quick maths) | 2–30 |

Games with word or question pools remember what a room has already used, so playing again in the same room
doesn't repeat content until the whole pool has been used.

Admins can turn any game off from the dashboard.

## Screenshots

| Home | Lobby |
| --- | --- |
| ![Home](docs/screenshots/home.png) | ![Lobby with QR code](docs/screenshots/lobby.png) |
| **Brain Battle reveal** | **Draw & Guess on the host screen** |
| ![Brain Battle reveal](docs/screenshots/brain-battle-reveal.png) | ![Draw & Guess](docs/screenshots/draw-and-guess-host.png) |
| **Reaction Rush** | **Final results** |
| ![Reaction Rush](docs/screenshots/reaction-rush-go.png) | ![Results](docs/screenshots/results.png) |
| **Closest Wins reveal** | **Memory Rush** |
| ![Closest Wins](docs/screenshots/closest-wins.png) | ![Memory Rush](docs/screenshots/memory-rush.png) |
| **Tap Frenzy** | **Story Chain** |
| ![Tap Frenzy](docs/screenshots/tap-frenzy.png) | ![Story Chain](docs/screenshots/story-chain.png) |

<p>
  <img src="docs/screenshots/phone-question.png" alt="Phone controller: quiz answer" width="220">
  <img src="docs/screenshots/phone-drawing.png" alt="Phone controller: drawing canvas" width="220">
</p>

## Features

- **Rooms**: four-letter codes (no look-alike characters, offensive words filtered), QR code join, up to 30 players,
  duplicate nickname protection, kick, room lock while a game runs, and automatic cleanup of abandoned rooms.
- **Room leader**: the first player to join gets a crown and can run the room from their phone: pick a game, change
  its settings, start, skip the intro or a round, play again, or go back to the game list. The host screen keeps all
  its controls too. If the leader drops out, the next player takes over until they reconnect.
- **Reconnects**: a player who locks their phone or loses Wi-Fi rejoins with the same name and score. The host can
  refresh the host screen and pick up the same room (a grace period keeps the room alive meanwhile).
- **Game flow**: lobby → choose a game and its settings → animated intro (skippable) → countdown → play →
  podium and full leaderboard → play again, pick another game, or end the room.
- **Server authority**: the server owns timers, answers, scoring and the leaderboard. Phones only send inputs. Correct
  answers and secret words are never sent to anyone who should not see them.
- **Original audio**: every sound effect and every music track is generated in the browser with the Web Audio API.
  No recorded music, no copyrighted melodies, nothing loaded from the internet. Each collection has its own soundtrack
  and the music crossfades when the host moves from one collection to another, without overlapping tracks.
- **Content**: 300 quiz questions in 12 categories, 83 estimation questions, 198 drawing words with a subtle clue each,
  60 caption scenes and 40 story starters, all original, stored in SQLite and editable
  from the admin dashboard.
- **Admin dashboard** at `/admin`: password-protected; shows live rooms and stats, turns games on or off, and manages
  questions and drawing words (add, edit, disable, JSON import and export).
- **Offline friendly**: once the server is running, games need no internet connection, so it works on a local Wi-Fi
  network with no outside access.

## Quick start (development)

Requirements: **Node.js 20 or newer** (22 recommended) and npm.

```bash
git clone https://github.com/nikimrannasrullah/DuaTigaSepuluh.git
cd DuaTigaSepuluh
npm install
cp .env.example .env          # then edit .env (see "Configuration" below)
npm run dev
```

`npm run dev` creates the SQLite database in `data/`, applies migrations, loads the starter content and starts:

- the API and game server on <http://localhost:3000>
- the web app with hot reload on <http://localhost:5173> (it forwards `/api` and `/socket.io` to port 3000)

Open <http://localhost:5173>, choose **Host a game**, and join from your phone using the QR code. In development
`NODE_ENV` can stay as `development`; the admin session secret check only runs in production.

To use the admin dashboard, set `ADMIN_PASSWORD` (8+ characters) in `.env` **before** the first start, or run
`npm run db:seed` after setting it. The account is only created when no admin exists yet.

## Running for real (production build)

```bash
npm install
npm run build                  # builds the web app and the server into backend/dist
npm run db:migrate             # applies migrations (safe to run on every update)
npm run db:seed                # loads starter content and the first admin (idempotent)
npm start                      # serves everything on PORT (default 3000)
```

Everything (web app, API, sockets, audio overrides) is served from one port.

## Playing on a local network (LAN)

1. Run the server on a computer connected to the same Wi-Fi as the players.
2. Open `http://<that computer's LAN IP>:3000` on the TV or laptop and choose **Host a game**.
   On the server computer itself, `http://localhost:3000` also works; the QR code still shows the LAN address.
3. Players scan the QR code, or go to `http://<LAN IP>:3000/play` and type the room code.

If phones cannot connect, allow port 3000 through the computer's firewall, and check that the Wi-Fi network does not
use "client isolation" (common on guest and hotel networks).

## Docker

```bash
cp .env.example .env
# edit .env: set ADMIN_SESSION_SECRET (openssl rand -hex 32), ADMIN_PASSWORD, and LAN_HOST
docker compose up -d --build
```

- The app listens on port 3000 (`PORT` in `.env`).
- The SQLite database lives in the named volume `dts-data`, so it survives restarts, rebuilds and upgrades.
  Migrations and the content seed run automatically on every start and never overwrite your edits.
- A container cannot see your computer's LAN address, so set **`LAN_HOST`** (for example `192.168.1.50`) to make
  the QR code point to the right place.
- `assets/audio` is mounted read-only for optional audio overrides (see below).

Useful commands:

```bash
docker compose logs -f app        # follow logs
docker compose pull && docker compose up -d --build   # update after git pull
docker compose down               # stop (the data volume is kept)
```

### Backups

The whole state is one SQLite file. To back it up while the app runs:

```bash
docker compose exec app sh -c 'cp /app/data/duatigasepuluh.db /app/data/backup-$(date +%F).db'
docker cp duatigasepuluh:/app/data/backup-$(date +%F).db ./
```

Outside Docker, copy `data/duatigasepuluh.db` while the server is stopped (or use `sqlite3 ... ".backup file"`).

## Playing over the internet (Cloudflare Tunnel)

You can expose the platform publicly without opening router ports:

1. In the Cloudflare dashboard, create a tunnel and copy its token.
2. Add a public hostname for the tunnel (for example `play.example.com`) pointing to `http://app:3000`.
3. In `.env` set:
   ```
   CLOUDFLARE_TUNNEL_TOKEN=<your token>
   PUBLIC_URL=https://play.example.com
   TRUST_PROXY=1
   ```
4. Start with the tunnel profile: `docker compose --profile tunnel up -d --build`.

With `PUBLIC_URL` set, QR codes and join links use the public address, and only that origin (plus `ALLOWED_ORIGINS`)
may connect.

## Configuration

All settings are environment variables, read from `.env` in the repository root. `.env.example` lists them all with
comments. Never commit your real `.env`; it is ignored by git.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port for the web app, API and sockets. |
| `HOST` | `0.0.0.0` | Interface to bind. `0.0.0.0` makes it reachable from phones on the LAN. |
| `NODE_ENV` | `development` | Set to `production` for real use (enables stricter checks and caching). |
| `DATABASE_URL` | `file:<repo>/data/duatigasepuluh.db` | SQLite database location. Docker sets `file:/app/data/duatigasepuluh.db`. |
| `PUBLIC_URL` | empty | Public address when playing over the internet, including `https://`. Used for QR codes and allowed origins. A bare domain gets `https://` added, with a warning in the log. |
| `LAN_HOST` | auto-detected | LAN IP shown in join links. Required in Docker. |
| `ALLOWED_ORIGINS` | empty | Extra comma-separated origins allowed to use the API and sockets. |
| `TRUST_PROXY` | off | Number of proxies in front of the app (1 behind Cloudflare Tunnel). |
| `ADMIN_SESSION_SECRET` | none | Secret for signing admin sessions, 32+ characters. **Required in production.** |
| `ADMIN_USERNAME` | `admin` | Username of the first admin account. |
| `ADMIN_PASSWORD` | empty | Password for the first admin account (8+ characters). Leave empty to skip. |
| `MAX_PLAYERS_PER_ROOM` | `30` | Player limit per room (2–30). |
| `MAX_ROOMS` | `200` | Maximum number of rooms open at once. |
| `ROOM_CLEANUP_INTERVAL` | `60` | Seconds between abandoned-room sweeps. |
| `ROOM_IDLE_TIMEOUT` | `900` | Seconds a room may have nobody connected before it is removed. |
| `HOST_RECONNECT_GRACE_PERIOD` | `120` | Seconds the host screen may be away before the room closes. |
| `AUDIO_ASSET_PATH` | `assets/audio` | Folder with optional licensed audio files that replace generated sounds. |
| `CLOUDFLARE_TUNNEL_TOKEN` | empty | Token for the optional `cloudflared` service in Docker Compose. |

## Audio

All built-in audio is original and generated at runtime:

- **Music**: a small sequencer (`frontend/src/audio/music.ts`) plays procedurally composed loops. There is a theme for
  the platform and for each collection, each with five moods (lobby, active, reveal, leaderboard, winner). Each game
  gets its own seeded variation of its collection's theme.
- **Sound effects**: 20 synthesized effects (`frontend/src/audio/sfx.ts`): join, countdown, correct, wrong, GO,
  false start, podium and more.
- **One track at a time**: the `AudioManager` crossfades between tracks and never layers two songs.
- **Who plays what**: the host screen plays music and effects. Phones play short effects and haptics only, never
  music. Volume and mute settings are saved separately on each device.
- Browsers only allow sound after a tap or click, so the host screen shows a "Tap to enable sound" button when needed.

To replace a generated sound with your own licensed file, drop it into `assets/audio/` using the names described in
[`assets/audio/README.md`](assets/audio/README.md). Only add audio you have the rights to use.

## Admin dashboard

Go to `/admin` and sign in with the account from `ADMIN_USERNAME` / `ADMIN_PASSWORD`. From there you can:

- see live rooms, player counts and recent game sessions;
- enable or disable games;
- add, edit, disable, import and export quiz questions and drawing words, and edit each word's hint.

Admin routes are protected by a signed, http-only session cookie and are rate limited. Players never see admin
controls, and the admin API rejects requests without a valid session.

## Architecture

```
DuaTigaSepuluh/
├── shared/                 # TypeScript shared by server and web app
│   └── src/                # socket event types, game catalog, room/game state types, validation helpers
├── backend/                # Node.js + Express + Socket.IO + Prisma (SQLite)
│   ├── prisma/             # schema.prisma and migrations
│   ├── scripts/            # env loading and Prisma wrapper
│   └── src/
│       ├── api/            # REST: public (catalog, rooms, audio manifest) and admin
│       ├── auth/           # password hashing (scrypt) and signed admin sessions
│       ├── database/       # Prisma client, seed script and starter content
│       ├── game-engine/    # GameModule interface and registry
│       ├── games/          # knowledge/brain-battle, creative/draw-and-guess, arcade/reaction-rush
│       ├── middleware/     # rate limiters
│       ├── multiplayer/    # Socket.IO server, origin checks
│       ├── rooms/          # Room lifecycle, RoomManager, room codes
│       ├── players/        # player records and sanitizing
│       ├── scoring/        # shared Scoreboard (ranking, rounds)
│       └── services/       # content, game status, history, network address detection
├── frontend/               # React + Vite + Tailwind + Framer Motion
│   └── src/
│       ├── pages/          # home, collection pages, how to play
│       ├── host/           # host screen: lobby, settings, intro, countdown, results
│       ├── controllers/    # phone controller: join form, play screen
│       ├── games/          # one Host.tsx + Controller.tsx per game
│       ├── audio/          # synth, music sequencer, sound effects, AudioManager
│       ├── admin/          # admin dashboard
│       ├── sockets/        # typed socket client and session hooks
│       └── components/     # shared UI
├── assets/audio/           # optional licensed audio overrides (empty by default)
├── e2e/                    # browser play-through, 30-player load test, audio check
├── docs/                   # logo and screenshots
├── Dockerfile
└── docker-compose.yml
```

### How a game works

The server is the single source of truth. A room holds its players and the current game instance. Each game is a
`GameModule` (see `backend/src/game-engine/types.ts`) that the server creates with a context giving it the players,
timers, a scoreboard, the content library and ways to send updates. The game:

1. receives validated, rate-limited inputs from phones (`handleInput`) and host buttons (`handleHostAction`);
2. keeps its own state and timers, and decides scores;
3. builds a **host view** and a separate **player view** for each phone, so each screen only gets what it may see.

The web app renders those views with one `Host.tsx` and one `Controller.tsx` per game. Socket events are fully typed
in `shared/src/events.ts`, so the server and the web app cannot drift apart.

### Adding a new game

1. Add the game's view types in `shared/src/games/<game>.ts` and mark it available in `shared/src/catalog.ts`
   (with its settings).
2. Write the server module in `backend/src/games/<collection>/<game>/index.ts` and register it in
   `backend/src/game-engine/registry.ts`. Add unit tests next to it.
3. Write `Host.tsx` and `Controller.tsx` in `frontend/src/games/<collection>/<game>/` and register them in
   `frontend/src/games/registry.ts`.
4. If it needs content, add a Prisma model or reuse an existing one, plus seed data and admin pages.
5. Games that reveal a correct answer show the scoreboard on that same reveal screen, then go straight to the next
   question (no separate leaderboard step). Send `leaderboard` in the host view and `rank`/`score` in the player
   view, and use `RevealScoreboard` (or `RevealScoreboardColumn`) on the host and `PhoneRankLine` on the phone from
   `frontend/src/games/common/RoundScreens.tsx`. Call `scores.commitRound()` when the reveal ends.
6. Mixed Mode (`backend/src/games/mixed`) runs any catalogue game as a single round (`singleRoundSettings` sets
   `rounds`/`turns` to 1) and shows its own Host/Controller inside a wrapper. A new game joins the mix automatically;
   leave it out of `MIXABLE_GAME_IDS` if one round of it is not a game on its own (like Story Chain). Phones should
   send the round they answer as `round` (or `turn`), which the wrapper maps back from the mix's round number.

## Security

- No secrets are stored in the repository. `.env` is git-ignored; `.env.example` only holds placeholders.
- Admin passwords are hashed with scrypt. Sessions use an HMAC-signed, http-only, `SameSite=Strict` cookie.
- Every socket message and API body is validated with zod. Nicknames and text are cleaned and length-limited.
- Rate limits on room creation, joining, admin login, the API, and every socket (plus per-game input limits).
- Only allowed origins may open a socket or call the API. Security headers and a strict Content Security Policy are
  set with helmet.
- Player session tokens are random and compared in constant time; only the host token can control a room.
- Scores are computed on the server. Phone-reported reaction times are clamped against server timing and network
  latency, so a modified client cannot claim impossible times.

If you find a security problem, please open a private security advisory on GitHub instead of a public issue.

## Testing

```bash
npm run typecheck       # TypeScript checks for shared, backend and frontend
npm test                # backend unit tests (Vitest): rooms, reconnects, scoring and each game's flow
npm run e2e             # browser play-through of Brain Battle, Draw & Guess and Reaction Rush with 1 host + 3 phones
npm run e2e:six         # browser play-through of the next six games (both need a running server)
npm run e2e:party       # browser play-through of Misfit, Rank It, Bluff It, Most Likely To, Stop the Clock, Colour Clash
npm run e2e:five        # browser play-through of Emoji Decode, Hive Mind, Odd One Out, Fake Artist and Bomb Pass
npm run test:load       # 30 players in one room, a 31st is rejected (needs a running server)
```

See [`e2e/README.md`](e2e/README.md) for details on the end-to-end checks.

## Roadmap

- Admin pages for caption scenes and story starters (they are already stored in the database)
- More question packs and drawing words
- Optional Bahasa Melayu content

## Independence

DuaTigaSepuluh is a standalone product: it does not share branding, accounts, databases or configuration with any other platform.

## Licence and content

The code, the starter quiz questions, the drawing words and all generated audio in this repository are original work
made for DuaTigaSepuluh. Fonts (Fredoka, Plus Jakarta Sans) are bundled from Fontsource under the SIL Open Font
License. Icons are from Lucide (ISC License).
