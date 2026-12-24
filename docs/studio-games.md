# Festőműhely games

Pötty's painting studio, the fourth Kalandka world: steady lines and careful fingers before writing. Pötty is a ladybird. Every game is open from the start and asks for nothing from the other worlds. How each game steps up and down is in [Levels](levels.md); what a solved task pays, and the Képtár it is spent in, is in [Rewards](rewards.md#festőműhely).

| Game | Skill | How it plays |
| --- | --- | --- |
| Kanyargós út | Following a line, hand and eye together | Lead the paint car along the road to the flag. Seven levels: a wide, nearly straight road, then more bends and a narrower road, hairpins on Szűk szerpentin, and the same two ideas again on a narrow road. A car that leaves the road still drives on; only that stretch counts as off it. |
| Vonalvarázs | The strokes that come before writing | Paint along a dotted guide from its green start, left to right the way writing goes. Seven levels: straight lines, arches and waves, zigzags and steps, loops, the spiral with mixed lines, then mixed lines in a thin and a hair-thin band. |
| Ollócska | Cutting along a line | Lead the scissors along the dashed line until the paper falls in two. Five levels: straight, slanted and bent, wavy, zigzag, and last round a shape (circle, heart, star) that comes out of the sheet. |
| Pontról pontra | Number order, straight lines | Join the dots in order and back to the first, and a picture appears and colours in. Ten levels: from 5–6 dots up to 20, then thinner bands, counting in twos, letters (A, B, C), and pictures in two parts where the pencil lifts in between. On the first two levels a ring always marks the next dot; from the third the child looks for it first, and the ring comes after a pause, a slip or "Mutasd!". From the second level Pötty asks halfway what it will be; the guess never counts against the child. |
| Formamásoló | Copying a shape | A shape on a card, an empty sheet beside it and no line to follow; the green tick hands it in. Seven levels in the order children learn to copy: lines and the circle, the cross and the square, slants and the triangle, shapes built of those (a house, an arrow), a window and an envelope, the diamond and overlapping rings, then the star and the heart. The copy may be anywhere and any size: it is moved and sized onto the model before it is measured. A copy that is too small or has a part missing is not judged yet; Pötty says what it still needs. |
| Útvesztő | Planning ahead | One line through a maze, from the green start to the paint pot. Five levels, from 4 × 3 cells to 13 × 7. There is exactly one way through. A turn into a dead end is a try, not a slip; only a line through a wall counts as outside. |
| Kifestő | Colouring inside the lines | Colour every part of a picture with crayons of the child's choosing. Five levels, from one big shape to small details, with a thinner crayon each time. A part fills in smoothly once most of it is coloured. Colour past the line of the part a stroke began in counts as outside, and that line turns orange. |

## How a line is measured

Kanyargós út, Vonalvarázs, Ollócska, Pontról pontra and Útvesztő share one engine (`src/worlds/studio/games/track.ts`, `useDrawing` in `screens/kit.tsx`). The child's own line is drawn, wobbles and all, and progress only moves forward: off the band it waits, and a green point shows where to go on. The share of the line inside gives the stars: three from 90%, two from 70%, one for finishing. A one-star finish gets one tip, never blame. A task counts as one that needed help when the child asked to be shown, or when less than 70% stayed inside. Kifestő measures its colour the same way; Formamásoló measures how well the copy matches the model.

Left alone for a while, the line games show the way once by themselves; that does not count as help.

## Finger or pen

Both work. Once a pen touches the board, touches are taken for a resting palm while it draws and for a moment after. On the top levels of Kanyargós út, Vonalvarázs, Pontról pontra and Útvesztő the band is thinner than a fingertip on a phone, so the parents' notes and Szintek advise a pen there (`penFrom` in `src/worlds/studio/defs.ts`). The advice in the notes goes away once a pen has been used.

## Printed sheets

Each game has a sheet per level (`src/worlds/studio/print.tsx`), drawn from the same tasks: draw along the road, trace the dotted line, cut with real scissors, join the dots, copy the shape into the empty box, find the way through the maze, colour the picture. No sheet needs a colour printer.

Kanyargós út, Vonalvarázs, Pontról pontra and Útvesztő sheets carry black corner marks, so a grown-up can photograph the whole page and have the lines checked (`src/print/photo`). Pontról pontra's two-part pictures are left out, because the check follows a single line.
