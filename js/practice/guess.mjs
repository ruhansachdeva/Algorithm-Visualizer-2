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

/**
 * The algorithms that can be asked about, by family, each with its
 * tell: what on screen gives it away. A tell is the explanation when
 * it is the answer, and the reason against it when it is not.
 *
 * Left out on purpose: Bogo Sort (a clip of it is just noise), Timsort
 * (on random input it is insertion sort and then merges, so it is two
 * other answers at once), Gnome Sort (Insertion Sort, step for step on
 * screen), Odd-Even Sort (Bubble Sort in a different order), and
 * Dijkstra on the grid (on an unweighted board it is BFS frame for
 * frame).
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
