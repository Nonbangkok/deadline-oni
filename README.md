# Deadline Oni (เดดไลน์อสูร)

A keyboard-first boss-rush game about surviving office life. Punch, slash and cast your way through 14 stages of deadline demons, spam-email slimes and endless meetings, all drawn with anime-style hit effects from [Sakuga VFX](https://github.com/finktheartist/sakuga-vfx).

**Play it in your browser:** https://nonbangkok.github.io/deadline-oni/

The in-game text is in Thai, but the controls are shown on screen as key caps, so you can play without reading it.

## Features

- **14 stages:** each boss has its own look, attacks and a second phase. There are bonus treasure-chest stages along the way.
- **Weapons with their own minigames:** sword combos (WASD), overdrive gears, machine gun, bow, bombs, spell runes, ice staff and combo cards.
- **Block and counter:** a short 1-second shield with a perfect-block window. Answer each boss ultimate with a quick-time event to counter it.
- **Shop and party:** spend coins on weapons and upgrades, and hire friends who fight beside you and level up to Lv 3.
- **Perks:** after every stage you pick 1 of 3 random perks that last for the rest of the run.
- **Generated audio:** sound effects and background music are synthesized live with the Web Audio API. The fight music's kick drum lands on the punch beat.
- **Result card:** at the end of a run you get a shareable PNG of your time, max combo, title, party and perks.
- **Settings:** set the effects level, screen shake, flashes, music and SFX volume. The game also respects `prefers-reduced-motion`.
- **Touch support:** on-screen buttons appear automatically on phones and tablets.

## Controls

| Key | Action |
| --- | --- |
| `Enter` | Start / continue |
| `Space` | Punch (time it to the beat for bonus damage) |
| `Shift` | Shield for 1 second |
| `W` `A` `S` `D` | Directions in minigames and quick-time events |
| `F` | Sword |
| `G` (hold) | Overdrive gears |
| `R` (hold) | Ultimate |
| `Q` / `E` | Machine gun / bow |
| `B` / `V` / `C` | Bomb / ice staff / combo cards |
| `0`–`9` | Spell runes |
| `K` | Collection |
| `O` or `Esc` | Settings (pauses the game) |
| `M` | Mute |

You start with only your fists and the shield. Every other weapon is unlocked in the shop between stages.

## Run locally

The whole game is a single static `index.html` with no build step. Serve the folder with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. The scripts are ES modules, so opening `index.html` straight from disk (`file://`) will not work.

## Project structure

There is no build step and no bundler: `index.html` loads the stylesheets in order, the Sakuga VFX scripts from `vendor/`, then `js/main.js`, which imports every module.

```
index.html          markup only
css/                one stylesheet per area, numbered in cascade order
js/
  main.js           imports every module, paints stage 1, starts the frame loop
  loop.js           the frame loop: timers, boss clock, screen shake
  core/             util.js (VFX imports, DOM helpers), prefs.js (saved settings)
  data.js           stages, bosses, items, prices, tuning numbers
  dom.js            element lookups
  state.js          the run state S and small shared helpers
  audio/            sfx.js (sound effects and music), autostart.js
  game/             stages.js, flow.js (start, win, lose), perks.js
  combat/           hit.js (damage to the boss), boss-attack.js, moves.js
  weapons/          one file per weapon minigame, plus popup.js and stance.js
  boss/             gimmicks.js, events.js (enemy rushes), ult-qte.js
  fx/               spectacle.js, ult-spectacle.js
  hero/             hero.js, ult-finisher.js
  party/            party.js, party-page.js
  shop/             kit.js (what you own), shop.js
  ui/               hud.js, settings.js, collection.js, result-card.js
  input/            keyboard.js, touch-pad.js
  art/              items.js (item icons)
```

Each module imports exactly what it uses and exports only what other modules need. The run state lives in one object, `S` in `state.js`, which every module can read and change. Screen timers (shake, flash) are in `screenT` in the same file: call `shake(n)` to shake the screen.

## Credits

- Visual effects and UI components: [Sakuga VFX](https://github.com/finktheartist/sakuga-vfx) by finktheartist, MIT License. A copy is in [`vendor/`](vendor/) with its license in [`vendor/LICENSE.txt`](vendor/LICENSE.txt).
- Fonts: [Mitr](https://fonts.google.com/specimen/Mitr) and [IBM Plex Sans Thai](https://fonts.google.com/specimen/IBM+Plex+Sans+Thai), loaded from Google Fonts.

## License

[MIT](LICENSE) © 2026 Nonbangkok. The files in `vendor/` keep their own MIT license.
