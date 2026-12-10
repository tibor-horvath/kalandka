// How the games pick their tasks and answer buttons so that guessing never pays and a task never comes twice running.

/**
 * Number buttons in number order (three, or `count`), with the right answer on each of them equally often.
 * `near` lists the wrong answers that make sense (one, two or three away, or ten away), most telling first
 * when `ordered` is set. Picking the right one's place first keeps "tap the middle" from working: wrong
 * answers taken evenly from both sides would put it in the middle most of the time.
 */
export function spreadChoices(answer: number, near: number[], rand: () => number, ordered = false, count = 3): number[] {
  const others = [...new Set(near)].filter((n) => n !== answer);
  const below = others.filter((n) => n < answer);
  const above = others.filter((n) => n > answer);
  const take = (list: number[], count: number): number[] => {
    if (ordered) return list.slice(0, count);
    const pool = [...list];
    const out: number[] = [];
    while (out.length < count && pool.length > 0) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    return out;
  };
  // Slot s has s wrong answers below the right one and the rest above it.
  const wrong = count - 1;
  const slots = Array.from({ length: count }, (_, s) => s).filter((s) => s <= below.length && wrong - s <= above.length);
  if (slots.length === 0) return [answer, ...take(others, wrong)].sort((a, b) => a - b);
  const s = slots[Math.floor(rand() * slots.length)];
  return [...take(below, s), answer, ...take(above, wrong - s)].sort((a, b) => a - b);
}

/**
 * Shifts a round far enough to draw new tasks while every `round % n` (n up to 16) stays the same, so games
 * that take turns by round (box sizes, petal colours, hidden rules) keep their order.
 */
const SHIFT = 720_720;

/** How many rounds back the walk in freshTask starts; past that, how a round came out no longer reaches this one. */
const LOOK_BACK = 40;

/** Tasks already drawn, per game and level (`id`): the walk and the printed pages ask for the same rounds over and over. */
const drawn = new Map<string, { task: unknown; key: string }>();
const MAX_DRAWN = 4000;

/**
 * The task a game shows for `round`, never the same as the one before it. `make` draws a task for a round
 * (always the same one for the same round, as the printed sheets need); `key` says when two tasks would look
 * alike to a child; `id` names the game and level, so draws can be kept. A round keeps its own task unless it is
 * the one shown just before; then it draws again with another seed, avoiding that task and, where it can, the one
 * coming after. Which task came before depends on the round before that, so this walks forward from a little way
 * back: with three or more tasks to choose from, any walk from further back has long since come to the same tasks.
 */
export function freshTask<T>(round: number, make: (round: number) => T, key: (task: T) => string, id: string): T {
  const draw = (k: number): { task: T; key: string } => {
    const at = `${id}#${k}`;
    const kept = drawn.get(at);
    if (kept) return kept as { task: T; key: string };
    const task = make(k);
    const made = { task, key: key(task) };
    if (drawn.size >= MAX_DRAWN) drawn.delete(drawn.keys().next().value!);
    drawn.set(at, made);
    return made;
  };
  const r = Math.max(0, Math.floor(round));
  let shown = draw(Math.max(0, r - LOOK_BACK));
  for (let k = Math.max(0, r - LOOK_BACK) + 1; k <= r; k++) {
    const before = shown.key;
    shown = draw(k);
    if (shown.key === before) shown = drawAgain(k, draw, before);
  }
  return shown.task;
}

function drawAgain<T>(round: number, draw: (round: number) => { task: T; key: string }, before: string): { task: T; key: string } {
  const after = draw(round + 1).key;
  let fallback: { task: T; key: string } | null = null;
  for (let v = 1; v <= 16; v++) {
    const other = draw(round + v * SHIFT);
    if (other.key === before) continue;
    if (other.key !== after) return other;
    fallback ??= other;
  }
  return fallback ?? draw(round);
}
