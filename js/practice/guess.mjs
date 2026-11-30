/* ============================================================
   "Guess the algorithm"
   ------------------------------------------------------------
   Play a real run with the name hidden, and ask which algorithm
   it is. The other formats check whether you can follow the
   steps; this one checks whether you know what each algorithm
   looks like, which is the thing the visualizer exists to teach.

   Generated, like predict and trace: the answer is whichever
   algorithm produced the clip, so it cannot be wrong.
   ============================================================ */

import { findAlgo } from '../registry.js';
import { record } from '../engine/player.js';
import { CELL } from '../views/grid-view.js';
import { setSeed, seedFrom, random } from '../rng.js';

/**
 * The algorithms that can be asked about, by family, each with its
 * tell: what on screen gives it away. A tell is the explanation when
 * it is the answer, and the reason against it when it is not.
 *
 * Left out on purpose, because a person watching could not reasonably
 * tell them from something already in the pool: Bogo Sort (a clip of
 * it is just noise), Timsort (on random input it is insertion sort and
 * then merges, so two other answers at once), Gnome Sort (insertion
 * sort done with swaps: the same bars move in the same order), Odd-Even
 * Sort (neighbour swaps like Bubble Sort, in an order that is hard to
 * tell from it in a short clip), and Dijkstra on the grid (on an
 * unweighted board it spreads in the same diamond as BFS; the frames
 * differ in tie-breaking, not in anything you could see).
 */
export const POOLS = {
  sorting: {
    noun: 'sort',
    ask: (n) => `Which sorting algorithm is this? It is putting ${n} values in order.`,
    tells: {
      bubble: 'Big values drift right one neighbour swap at a time, and a finished block grows from the right end, one bar per pass.',
      cocktail: 'Passes go back and forth: big values are carried right, then small ones carried left, so finished blocks grow from both ends.',
      selection: 'A long scan for the smallest remaining value, then a single swap. The sorted block grows from the left, one bar per scan, with very few moves.',
      insertion: 'The sorted block grows from the left, and each new bar slides left past bigger ones until it fits.',
      shell: 'Bars far apart are compared and swapped first, the gap halving each round, ending with an ordinary insertion pass over a nearly sorted array.',
      comb: 'Like bubble sort, but comparing bars a long way apart first, the gap shrinking each pass until it is comparing neighbours.',
      merge: 'Small sorted blocks form on the left and are merged into bigger ones; the left half is finished before the right half starts.',
      quick: 'A pivot (purple) is taken from the end of a range, smaller bars are swapped to its left, the pivot drops into place, and each side is then done on its own.',
      heap: 'First a reshuffle that brings the largest value to the front, then the front is swapped to the end again and again, so the finished block grows from the right while the rest looks jumbled.',
      counting: 'A tallies row under the bars fills up, then the bars are rewritten in order from it. No two bars are ever compared.',
      radix: 'The whole array is rewritten several times, once per digit. After the first pass the bars are only in order of their last digit.',
      cycle: 'Each value is written straight into its final place, displacing another, which then goes to its own place. Almost no wasted moves.',
      pancake: 'Whole prefixes flip over at once: the biggest bar jumps to the front, then the front block flips so it lands at the back.',
    },
  },
  pathfinding: {
    noun: 'search',
    ask: () => 'Which search is finding a way from S to G here?',
    tells: {
      'grid-bfs': 'It spreads evenly in a growing diamond around S, the same distance in every direction, until the edge touches G.',
      'grid-dfs': 'It dives down one long corridor at a time, snaking far past G before doubling back, and the path it finds is long and winding.',
      'grid-astar': 'A narrow wedge pointed at G, swelling only where a wall forces it round. The path is still the shortest.',
      'grid-greedy': 'It heads straight for G and hugs any wall in the way, exploring very little; the path can be longer than it needs to be.',
      'grid-bidirectional': 'Two searches at once, one growing from S and one from G, which meet in the middle.',
    },
  },
  mazes: {
    noun: 'maze',
    ask: () => 'Which algorithm is carving this maze?',
    tells: {
      'maze-backtracker': 'One corridor is carved in a single winding line, backing up only at dead ends, which leaves long passages with few branches.',
      'maze-prim': 'Carving spreads out from one point in every direction at once, like frost, which leaves lots of short dead ends.',
      'maze-division': 'The board starts as one empty room, and straight walls go up, each with a single gap, splitting rooms into smaller rooms.',
    },
  },
};

/* ───────────────────── clips ───────────────────── */

/** Frames in a clip: about six seconds at the page's playback rate. */
export const CLIP_FRAMES = 150;

/**
 * A whole run, thinned to at most `most` frames, evenly spaced and always
 * keeping the first and the last. The last matters most: it is the
 * finished maze, or the path the search settled on.
 */
export function sampleClip(frames, most = CLIP_FRAMES) {
  if (frames.length <= most) return frames.slice();
  const out = [];
  for (let k = 0; k < most; k++) out.push(frames[Math.round((k * (frames.length - 1)) / (most - 1))]);
  return out;
}

/**
 * What a frame looks like, as a string: the values and highlights for
 * the bar chart, the cell states for the board. Two frames with the same
 * key are drawn the same.
 */
export function frameKey(frame) {
  if (frame.cells) return Array.prototype.join.call(frame.cells, '');
  return JSON.stringify([
    frame.array, frame.compare ?? null, frame.swap ?? null,
    frame.pivot ?? null, frame.cursor ?? null, frame.aux?.values ?? null,
  ]);
}

/**
 * Would someone watching tell these two runs apart?
 *
 * Not "are they identical": A* and greedy best-first on a sparse board
 * can differ by a handful of cells and still look like the same clip.
 * So: different if one takes noticeably longer, or if at least a third
 * of 24 matching moments (by progress through each run) are drawn
 * differently.
 */
export function looksDifferent(a, b) {
  const longer = Math.max(a.length, b.length);
  const shorter = Math.max(1, Math.min(a.length, b.length));
  if (longer / shorter > 1.25) return true;

  const MOMENTS = 24;
  let differ = 0;
  for (let k = 0; k < MOMENTS; k++) {
    const t = k / (MOMENTS - 1);
    const fa = a[Math.round(t * (a.length - 1))];
    const fb = b[Math.round(t * (b.length - 1))];
    if (frameKey(fa) !== frameKey(fb)) differ++;
  }
  return differ >= MOMENTS / 3;
}

/* ───────────────────── the question ───────────────────── */

const pick = (xs) => xs[Math.floor(random() * xs.length)];
const shuffle = (xs) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** "Maze: Recursive Backtracker" reads as just "Recursive Backtracker" among three mazes. */
const shortName = (algo) => algo.name.replace(/^Maze:\s*/, '');

/** Board size for the grid families: big enough to show a shape, small enough to read. */
export const COLS = 25;
export const ROWS = 13;

/** An empty board, S on the left and G on the right, as the visualizer lays it out. */
export function board() {
  const mid = Math.floor(ROWS / 2);
  return {
    cols: COLS, rows: ROWS, walls: new Set(),
    start: mid * COLS + 2, goal: mid * COLS + (COLS - 3),
    weights: null, diagonal: false,
  };
}

/**
 * The input a family's clip is made from.
 *
 * Searches get scattered walls: on an empty board A* and greedy
 * best-first trace the same cells, and a wall or two is what makes them
 * show their characters. The walls must leave a way through, or every
 * search ends the same way, having found nothing.
 */
function makeInput(family) {
  if (family === 'sorting') {
    const n = 16 + Math.floor(random() * 7);
    return { array: Array.from({ length: n }, () => 5 + Math.floor(random() * 91)) };
  }
  if (family === 'mazes') return board();

  const bfs = findAlgo('grid-bfs');
  for (let attempt = 0; attempt < 8; attempt++) {
    const input = board();
    for (let i = 0; i < COLS * ROWS; i++) {
      if (i !== input.start && i !== input.goal && random() < 0.2) input.walls.add(i);
    }
    const last = record(bfs.run(structuredClone(input)), 20000).at(-1);
    if (last.cells?.includes(CELL.PATH)) return input;
  }
  return board();
}

/** Sorting half the time, searches and mazes sharing the rest. */
function pickFamily() {
  const r = random();
  return r < 0.5 ? 'sorting' : r < 0.8 ? 'pathfinding' : 'mazes';
}

/**
 * One question: a clip of a real run, and the algorithm that made it
 * among up to three others that would have looked different on the same
 * input. Returns null when fewer than two such others exist, rather than
 * padding the options with ones that look the same.
 */
export function guessAlgorithm(seedKey) {
  setSeed(seedFrom(seedKey));
  const family = pickFamily();
  const pool = POOLS[family];
  const ids = Object.keys(pool.tells);
  const id = pick(ids);
  const algo = findAlgo(id);
  const input = makeInput(family);

  // Every run starts from the same seed. The maze generators draw on it,
  // so this is what lets a clip be replayed exactly, by the tests here
  // and by anything later that wants to show the same run again; and it
  // means each rival is judged on the same footing as the answer.
  const replay = `${seedKey}:run`;
  const run = (which) => {
    setSeed(seedFrom(replay));
    return record(findAlgo(which).run(structuredClone(input)), 20000);
  };
  const frames = run(id);

  // Offered only if its own run on this input would look different.
  const rivals = [];
  for (const other of shuffle(ids.filter((x) => x !== id))) {
    if (rivals.length === 3) break;
    if (looksDifferent(frames, run(other))) rivals.push(other);
  }
  if (rivals.length < 2) return null;

  return {
    id: `gen:guess:${id}:${seedKey}`,
    kind: 'guess',
    algo: id,
    category: algo.category,
    categoryName: algo.categoryName,
    prompt: pool.ask(input.array?.length),
    note: 'Watch it run. The clip loops, so take another look if you need one.',
    // Notes and counters stay behind: "pivot = 9" or "gap 4" would name
    // the answer if anything ever displayed them.
    clip: sampleClip(frames).map(({ note, stats, ...seen }) => seen),
    view: algo.view,
    replay,
    options: shuffle([
      // The right answer's tell is the explanation, so it does not repeat here.
      { text: shortName(algo), correct: true },
      ...rivals.map((r) => ({ text: shortName(findAlgo(r)), correct: false, why: pool.tells[r] })),
    ]),
    explain: `${shortName(algo)}. ${pool.tells[id]}`,
  };
}
