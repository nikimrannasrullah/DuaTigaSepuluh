# End-to-end checks

These scripts drive a running DuaTigaSepuluh server. They need [Playwright](https://playwright.dev) with Chromium
(`npm i -g playwright && npx playwright install chromium`) except `load-30.cjs`, which only uses `socket.io-client`.

| Script | What it proves |
| --- | --- |
| `play-through.cjs` | One host screen + three phones play Brain Battle, Draw & Guess and Reaction Rush end to end. Also checks duplicate nickname rejection, player reconnect, host reconnect and ending the room. Screenshots go to `e2e/output/`. |
| `six-games.cjs` | The same host + three phones play Closest Wins, Memory Rush, Tap Frenzy (both modes), Pattern Memory, Caption Battle and Story Chain. Checks hidden answers/authors and that scores come from the server. `ONLY=tap-frenzy,...` runs a subset. |
| `party-games.cjs` | The same host + three phones play Misfit (checks the answer position varies), Rank It, Bluff It (checks authors stay hidden while picking), Most Likely To, Stop the Clock and Colour Clash. `ONLY=misfit,...` runs a subset. |
| `load-30.cjs` | 30 players join one room, player 31 is rejected, all 30 tap in a Reaction Rush round, and a player resumes with their session token. |
| `audio-check.cjs` | Renders every generated sound effect and every music theme/mood offline and reports loudness (needs the Vite dev server). |

```bash
npm run build && npm start          # in one terminal
npm run e2e                          # in another (BASE=http://host:port to target another server)
npm run e2e:six
npm run e2e:party
npm run test:load
```
