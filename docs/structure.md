# Code structure

Where things live in `src/`. A world imports only shared code (everything outside `worlds/`), never another world.

## Worlds

Each world has its own folder: its games, screens, art, printable sheets and styles. Each also has four small files that tell the rest of the app about it:

```
worlds/<id>/manifest.ts   plain data: name, guide and voice, badge colour, the reward (word, tasks per reward), the games in hub order
worlds/<id>/ui.tsx        its screens: home, reward place, games, and a preload for a world in its own chunk
worlds/<id>/marks.tsx     small art shared screens draw: the reward icon, the sign on paper stickers
worlds/<id>/defs.ts       each game's definition: its tile, skill and sticker colours; a levelled game's ladder (levels, step-up
                          and step-down rows), the parents' words and notes, its counted unit, age starting levels, level stickers

worlds/index.ts           every manifest, in map order; WorldId, GameId, WORLD_IDS and GAME_IDS come from here
worlds/screens.ts         every world's screens (WORLD_SCREENS, GAME_SCREENS); only App reads it
worlds/marks.ts           every world's marks (WORLD_MARKS)
worlds/defs.ts            every game's definition (GAME_DEFS, LADDER_DEFS); a levelled game without a ladder does not type-check
worlds/types.ts           the manifest's and the game definition's shapes
```

Shared code reads worlds and games from these lists instead of naming them. Manifests import nothing at run time, so any module in `state/` may read them without an import loop. Game definitions import their games' level lists, so they are read only by the modules that build tables from them: the ladder rules, level stickers and album rows, the parents' notes, hints and tiles, the age starting levels and the game backdrop.

A new game is its files in the world's folder, an entry in the world's manifest, `defs.ts` and `ui.tsx`, and its sheets in the world's `print.tsx`; `state/gameCoverage.test.ts` names anything still missing.

```
worlds/garden/            Számkertész, Csepi's world
  games/water/logic.ts      pure watering rules: status, feedback text and speech, ten-frame slots
  games/patterns/logic.ts   pure pattern rounds and hints
  games/learn/logic.ts      Számmagok rounds, number naming, Villámszem unlock rule
  games/flash/logic.ts      Villámszem levels and answers
  games/flash/layout.ts     seed layouts shared by both seed games
  games/add/logic.ts        Méhkas levels, sums, bouquets
  games/trace/logic.ts      Mézút digit trails, forgiving finger following, honey-drop checkpoints
  games/pots/logic.ts       Cserépbarátok levels, rounds, pot layout and Csepi's lines
  screens/                  Home, Garden (Kiskert), Learn, Water, Patterns, Flash, Add, Trace, Pots
  art.tsx, seeds.tsx        drops, flowers, pots, bees and the seed fields
  kiskert.tsx               the Kiskert's plants, fruit, visitors, treats and decorations
  print.tsx                 the garden's sheet list; each game's sheets are in games/<game>/print.tsx, shared drawing in printKit.tsx

worlds/robot/             Robotműhely, Csavar's world
  games/path.ts             Robotút levels, course generator (shortest-way search), running a program, energy, Csavar's lines
  games/seq.ts              Mintagép levels, pattern rows and choices, reading the row aloud, Csavar's lines
  games/mirror.ts           Tükörgép levels, reflecting across the mirror, pictures, reflection-or-copy shapes, the board with one fault, Csavar's lines
  games/sort.ts             Válogatógép levels, parts and boxes, odd-one-out rows, hidden-rule examples, Csavar's lines
  games/scale.ts            Mérleg levels and tasks, tilt, weights on a pan, Csavar's lines
  games/code.ts             Kódzár levels, codes and code keys, the covered row and its note, Csavar's lines
  games/fix.ts              Hibavadász levels, programs with a mistake put in, the check that only one change fixes them, Csavar's lines
  screens/                  RobotHome, Workshop (Robotépítő), Path, Sort, Scale, Seq, Mirror, Code, Fix, and the machines' kit (Csavar's line, a round of tasks); a chunk of their own (lazy.ts)
  art.tsx, parts.tsx        Csavar, the robot parts and the workshop art
  floor.tsx                 the workshop floor (Robotút, Hibavadász)
  print.tsx                 the workshop's sheet list; each game's sheets are in games/<game>.print.tsx, shared helpers in printKit.ts
  robot.css                 the workshop's styles (and the Kalandka map's)

worlds/tower/             Óratorony, Kakukk's world
  games/activities.ts       a day's things: when in the day each comes and how long it takes (Napirend, Homokóra)
  games/day.ts              Napirend levels, rounds and Kakukk's lines
  games/season.ts           Évszakok: seasons, days of the week, yesterday and tomorrow, months
  games/clock.ts            Óraállító, Hány óra? and Digitóra: clock levels, the usual mix-ups as wrong cards, Kakukk's lines
  games/sleep.ts            Kakukk alszik: time gone by between two clocks
  games/sand.ts             Homokóra: which takes longer, a moment, minutes or hours
  games/common.ts           Kakukk's line type, seeded shuffles, the two-misses rule
  screens/                  TowerHome, Town (Kisváros), Day, SeasonGame, SetClock, ReadClock and Digital, Sleep, Sand, and the shared kit; a chunk of their own (lazy.ts)
  art.tsx                   Kakukk, the clock face, bells, the day's pictures, seasons, the places and the Kisváros buildings
  print.tsx                 the Óratorony's sheets
  tower.css                 the Óratorony's styles

worlds/studio/            Festőműhely, Pötty's world
  games/levels.ts           every game's level table (read on first load, apart from the games)
  games/track.ts            the drawing games' engine: a guide path with a band, the child's own line, the share inside it, stars
  games/road.ts             Kanyargós út roads (and the board's size)
  games/lines.ts            Vonalvarázs pre-writing strokes
  games/cut.ts              Ollócska cut lines and shapes
  games/dots.ts             Pontról pontra pictures
  games/copy.ts             Formamásoló shapes, fitting a copy onto the model and scoring it
  games/maze.ts             Útvesztő mazes, their walls and the one way through
  games/colour.ts           Kifestő pictures (parts, top one first), which part a point is in, how much of a part is coloured
  games/words.ts            Pötty's lines every game shares
  screens/                  StudioHome, Gallery (Képtár), Road, Lines, Cut, Dots, Copy, Maze, Colour, and the drawing kit; a chunk of their own (lazy.ts)
  art.tsx                   Pötty, the paint drop, the island's places, the car and scissors
  print.tsx                 the Festőműhely's sheets (drawing sheets carry corner marks for the photo check)
  studio.css                the Festőműhely's styles
```

## Shared code

```
lib/numbers.ts            Hungarian number words 1–100 ("két csepp" vs. counting "kettő", articles)
lib/time.ts               Hungarian clock times ("fél három", "negyed nyolc"), digital readings, hand angles, time gone by
lib/rng.ts                the seeded random every game draws its rounds from
lib/sun.ts                dusk and dawn for a city from the time zone, offline, so the rest screen knows when it is dark outside
lib/moon.ts               tonight's moon phase for the rest screen's night sky (no location needed)
lib/speech.ts             the guides' voices via browser hu-HU text-to-speech (placeholder for recorded audio)
lib/sound.ts              synthesised pops and chimes (Web Audio) and light vibration
app/                      routing, device (tablet or phone) and the screen-time hook

state/games.ts            every game in one list (from the manifests): id, world, name; each game's round and solved count
state/worlds.ts           the Kalandka worlds (from the manifests), which one the child is in, each world's part of the save
state/progress.tsx        a child's save: games and worlds (rounds, task clocks, rewards), gardens, towns, settings; read from localStorage
state/migrations.ts       the save's numbered versions: each step brings an older save up to the next
state/testSave.ts         for tests: a save written with the short flat names (seeds, pathSolved)
state/profiles.tsx        several children on one device, each with their own progress
state/transfer.ts         moving every profile to a new device by QR codes, and merging what arrives with the children already here
state/backup.ts           every profile as a file a parent keeps, and reading it back
state/ladder.ts           the shared difficulty ladder (each game's levels and rule come from its definition), stepping up and down
state/levelMeter.ts       what the in-game level meter shows
state/unlocks.ts          which garden games open after Számmagok progress (inside the garden only)
state/pod.ts              the reward pod: solved tasks pay a seed, a bolt, a bell or paint; the task clock per world
state/balance.ts          each world's reward to spend, its word, and spending it
state/garden/beds.ts      Kiskert seeds, beds and plots, tree and flower kinds (Magtár), the border
state/garden/harvest.ts   care (thirst and fruit), the basket and Kamra recipes
state/garden/veg.ts       the Veteményes and the bee's pollen
state/garden/visitors.ts  visitors and the way to the next one, gifts, decorations and snacks
state/robotParts.ts       Robotépítő parts, buying and wearing them, robot friends and the way to the next one, battery and oil
state/town.ts             the Kisváros: buildings, bells, the square's time of day
state/gallery.ts          the Képtár: the easel, painting, mixing colours, frames and the wall
state/galleryPictures.ts  the Képtár's themes and pictures, each with few or many parts
state/stickers.ts         the album: sticker rows and level stickers (from the game definitions), worksheet pages, which stickers are new
state/screenTime.ts       daily limit (per weekday too), play clock and 14-day history, bonus, rest now, play start, evening rest
state/taskLog.ts          the last few solved tasks per game, for the parents' notes
state/insights.ts         plain-language notes for parents; the multiplication gate
state/levels.ts           per-game level settings for the parents' corner (read current, apply new start)
state/review.ts           Vegyes kör: when it opens (two of the world's games played), five tasks from the games played, each on a level already solved there

print/                    the worksheet frame and the catalog of every world's sheets, each world's Vegyes kör sheet (mix.tsx), the cut-out pages (extras.tsx), QR links
components/               the guides, the islands, sticker art, buttons, speech bubble, game frame and level meter, what every game screen shares around its play (round.tsx: the guide's line, "Következő", timers), home-screen top-bar controls (hub), scaling stage (1180×820 tablet, 390 px phone)
screens/                  screens of no one world: Landing, WorldMap, Picker (Ki játszik?), Album (Matricáim), PrintArea, Rest, ReviewDone (Vegyes kör's closing card); parents/ (Gate, ParentArea and its pages)
```
