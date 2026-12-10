# Optional audio files

DuaTigaSepuluh ships with **original music and sound effects generated live in the browser** (Web Audio API), so this
folder can stay empty.

To replace a generated sound with your own **properly licensed** file, drop an `.ogg`, `.mp3`, `.m4a`, `.webm` or `.wav`
file here named after the track or effect key. The server lists the folder at `/api/audio/manifest` and the browser
uses your file instead of the generated version. If a file fails to load, the generated version is used.

| Key | Used for |
| --- | --- |
| `music.platform` / `music.platform.lobby` | Home and browsing pages |
| `music.knowledge.<mood>` | Knowledge games |
| `music.creative.<mood>` | Creative games |
| `music.arcade.<mood>` | Arcade games |
| `sfx.<name>` | A single sound effect |

Moods: `lobby`, `active`, `reveal`, `leaderboard`, `winner`. A file named `music.knowledge.ogg` covers every Knowledge mood.

Effect names: `click`, `join`, `roomCreated`, `gameStart`, `tick`, `finalTick`, `correct`, `wrong`, `submit`,
`eliminated`, `drawDone`, `guess`, `timerEnd`, `levelComplete`, `score`, `leaderboard`, `winner`, `gameEnd`, `go`,
`falseStart`.

Music files should loop seamlessly. Keep a note of each file's licence; you can also record it in the admin database
(`AudioAsset` table).
