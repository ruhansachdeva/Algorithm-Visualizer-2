# Algorithm Visualizer

A browser-based visualizer for 95 classic algorithms — sorting, searching,
pathfinding, graphs, trees, dynamic programming, string matching, backtracking,
number theory, geometry and maze generation.

The successor to my terminal version, which had four algorithms and printed
arrows under numbers.

**[Open it live → ruhansachdeva.github.io/Algorithm-Visualizer-2](https://ruhansachdeva.github.io/Algorithm-Visualizer-2/)**

Nothing to install, and it works on a phone. The live copy updates a minute
or two after anything lands on `main`.

Every view has a shareable link: the algorithm, the step you paused on and
the random seed all travel in the URL, so whoever opens it sees exactly the
run you were looking at — for example
[`#graph-dijkstra@40`](https://ruhansachdeva.github.io/Algorithm-Visualizer-2/#graph-dijkstra@40).

### Three pages

| | |
|---|---|
| **[Visualize](https://ruhansachdeva.github.io/Algorithm-Visualizer-2/)** | Watch one run, step by step, with the controls to scrub and race. |
| **[Learn](https://ruhansachdeva.github.io/Algorithm-Visualizer-2/learn.html)** | Where the cost comes from — and the algorithm actually run at a range of input sizes, with the predicted curve drawn over the measurement. |
| **[Practice](https://ruhansachdeva.github.io/Algorithm-Visualizer-2/practice.html)** | Six kinds of question that check whether any of it stuck. |

## Running it locally

You only need this to change the code — to just use the visualizer, open the
link above.

There is no build step, no `npm install`, no toolchain — but it does need to
be served over `http://`, not opened as a file.

**In VS Code:** press `Cmd+Shift+B`, or Terminal → Run Build Task. That runs
the server and opens the app.

**In Finder:** double-click `start.command`. (Double-clicking it inside VS
Code only opens it for editing — VS Code never runs a file you click.) The
first time, macOS may warn about an unidentified developer: right-click the
file → **Open** → **Open**, once.

**In any terminal:** `./start.command`

Whichever you use, leave the terminal window open while you use the app and
close it when you're done.

Or do the same thing by hand:

```sh
python3 serve.py 8000
# then open http://localhost:8000
```

`serve.py` is just Python's built-in server with caching turned off. The
built-in one (`python3 -m http.server`) sends no cache headers, so browsers
guess — and will happily show you an old copy of a file you just edited.

In VS Code, the **Live Server** extension works too: right-click `index.html`
→ *Open with Live Server*.

> **Why not just double-click `index.html`?**
> The page would load but nothing would happen. The code is split across
> JavaScript modules, and browsers refuse to load modules from a `file://`
> path — a security rule called CORS. Serving the folder over `localhost`
> satisfies it. Nothing is uploaded anywhere; the server only talks to your
> own machine.

## Controls

| Key | Does |
| --- | --- |
| `space` | play / pause |
| `→` `←` | one step forward / back |
| `shift` + `→` `←` | jump 25 steps |
| `r` | back to the start |
| `n` | regenerate the input and re-run |
| `Home` / `End` | first / last step |
| `s` | sound on / off |

You can also drag the scrubber to any point, and the URL carries your place.
`#quick@120~k3f` opens Quick Sort, paused at step 120, **on the same array
the link's author was looking at** — the trailing seed reproduces the input
exactly, so a link to a specific moment really does show that moment. The ⧉
button in the header copies one.

## Your own input

Sorting, searching and the trees take values you type. Put numbers in
the **your own** field under the stage, separated by commas or spaces,
and the run follows as you type. Anything that cannot be used is
explained beside the field rather than quietly dropped.

| | how many | values | repeats |
| --- | --- | --- | --- |
| Sorting | 2 to 120 (Bogo Sort: 9) | -999 to 999 | kept |
| Searching | 2 to 90 | 0 to 999 | removed, so the target has one index |
| Trees | 1 to 24 | 0 to 999 | removed, since a key appears once |

Typed values travel in the link like everything else:
`#quick@40~k3f=5,3,8,1` opens Quick Sort at step 40 on 5, 3, 8, 1. The
size slider, the shape and **new array** all go back to generated
values.

A typed search list keeps your order, and that order sets "list
order": type an unsorted list for **Binary Search** and it has to sort
it first, on the bill. A typed tree inserts its keys in your order,
which is what decides its shape.

## Race mode

The **race** dropdown next to the speed slider runs a second algorithm beside
the first, on exactly the same input, stepped together. When one finishes it
freezes and says so while the other carries on — which is the whole point.

Races are linkable too: `#grid-bfs+grid-astar` opens BFS against A\*.

Worth racing:

| | |
| --- | --- |
| `#grid-bfs+grid-astar` | same shortest path; A\* visits a third of the cells |
| `#grid-dijkstra+grid-greedy` | greedy finishes sooner and takes a worse route |
| `#bst-insert+avl-insert` | set shape to "already sorted" and watch one collapse |
| `#avl-insert+rb-insert` | AVL ends shorter, red-black rotates less |
| `#timsort+merge` | on sorted input Timsort stops almost immediately |
| `#str-naive+str-kmp` | count the comparisons each one spends |
| `#graph-tarjan+graph-kosaraju` | the same components; Kosaraju's takes two passes, and flips every arrow for the second |

Only algorithms that take the same kind of input can race, so the dropdown
only ever offers sensible opponents.

On the pathfinding board you can **drag to draw walls** and **drag S or G** to
move the start and goal.

## Sound

The **♪** button beside loop, or `s`, lets you hear a sort or a search
run. It starts off, and remembers your choice.

Each step plays a short tone for the bars being moved, or else the ones
being compared, or else the cursor: low for small values, high for
large ones, stretched to the range of whatever array is on screen.
Counting, bucket and radix sort climb through their tallies row when no
bar is lit. A finished sort resolves into one rising sweep.

Sorts sound nothing alike. Bubble Sort is a slow wobbling climb, Quick
Sort a spray that keeps settling, Radix Sort a run of sweeps, and Bogo
Sort is silent, because it never highlights anything: every bar moves
at once.

In a race, the left side plays on the left and the right side on the
right.

Sound covers the bar chart for now. On other views the button fades
and says so.

## What's in it

| Category | Count | |
| --- | --- | --- |
| Sorting | 20 | bubble, cocktail, selection, insertion, binary insertion, shell, comb, gnome, odd-even, merge, **Timsort**★, **quick**★, quick 3-way, heap, counting, radix, bucket, cycle, pancake, bogo |
| Searching | 8 | linear, **binary**★, quickselect, jump, exponential, interpolation, ternary, Fibonacci |
| Pathfinding | 6 | BFS, DFS, Dijkstra, **A\***★, greedy best-first, bidirectional BFS |
| Graphs | 15 | BFS, DFS, **Dijkstra**★, Bellman-Ford, Floyd-Warshall, topological sort, union-find, Kruskal, Prim, cycle detection, bipartite check, bridges & cut vertices, Tarjan's SCC, Kosaraju's SCC, **maximum flow** |
| Trees | 15 | BST insert/search/delete, in/pre/post/level-order traversal, **AVL**★, **red-black**★, binary heap, **segment tree build/query**, trie insert/search, Huffman coding |
| Dynamic programming | 10 | Fibonacci, Kadane, LIS, coin change, subset sum, knapsack, rod cutting, **LCS**★, edit distance, matrix chain order |
| String matching | 6 | naive, **KMP**★, Z-algorithm, **Boyer-Moore**★, Rabin-Karp, longest palindrome |
| Backtracking | 6 | subsets, permutations, N-Queens, graph colouring, Sudoku, **Towers of Hanoi**★ |
| Number theory | 3 | Sieve of Eratosthenes, Euclid's GCD, fast exponentiation |
| Geometry | 3 | convex hull (Graham scan), convex hull (gift wrapping), closest pair of points |
| Maze generation | 3 | **recursive backtracker**★, randomized Prim, recursive division |

Every algorithm also has a **Pros & cons** panel — what it is good at, what it
is bad at, when to reach for it and when not to. A star says "start here"; the
panel says why that is not the whole story. Quick Sort is starred and its panel
still records that it is O(n²) on bad pivots, not stable, and has been a real
denial-of-service vector.

★ marks the one worth reaching for in that category. Select it and the panel
explains the trade-off that earns it the spot — which is not always the best
on paper. Quicksort keeps its star despite an O(n²) worst case because it wins
in practice, and AVL and red-black are both starred because they genuinely
split the job between reads and writes.

### Some things worth trying

- **Binary Search** with the list set to **unsorted**. It cannot run until the
  list is sorted, so it sorts first — on screen, and on the bill. Four steps to
  search, but a hundred-odd comparisons to sort, against a linear scan's
  twenty-three. For a *single* lookup, linear search wins outright, and the
  verdict says from roughly which search onwards sorting starts to pay.

- Type `1 2 3 4 5 6 7` into **BST Insert**, then race it against **AVL
  Insert**: the same keys make a list of height 7 on one side and a tree
  of height 3 on the other.
- Set the array shape to **already sorted**, then run **BST Insert** and
  **AVL Insert** back to back. The plain BST collapses into a list of height 15;
  the AVL rotates its way to height 4.
- Run **A\*** and then **BFS** on an empty board. Same shortest path, but A\*
  visits a fraction of the cells.
- Switch on **terrain** and compare **Dijkstra** with **greedy best-first**.
  Greedy is faster and takes a worse route.
- Run a maze generator, then switch to **A\*** — it solves the maze you just
  watched being carved.
- Coin change with coins **1, 3, 4** making **6**. Greedy grabs the 4 and needs
  three coins; the table finds 3+3.
- Run all five string matchers on the same text and compare the comparison
  counts in the live counters.
- **Sieve of Eratosthenes** — watch the multiples of 2 go, then 3, then 5. By
  11 there is almost nothing left to cross out.
- **Convex hull**: switch the points between "clustered" and "near a circle",
  then compare Graham scan against gift wrapping. Gift wrapping costs O(n·h),
  so it wins on the cluster and collapses on the circle.
- **Maximum Flow** — watch the edge labels turn from `0/5` into `5/5`. When a
  route runs *backwards* along an edge, the caption says so: that is the
  algorithm taking back flow an earlier route had committed, and it is the
  part that makes the whole thing correct.
- **Kosaraju's SCC**: watch the arrows. Halfway through, every one of
  them flips. The second pass searches the reversed graph from whichever
  node finished last, and each search it starts stays inside exactly one
  component. Race it against **Tarjan's SCC**: the same answer in about
  half the steps, from one pass and some clever numbering.
- **Closest pair of points** on 60 points: about 11% of the measurements that
  comparing every pair would take.
- Set the array shape to **already sorted** and run **Timsort**: it finds one
  natural run and stops in 99 comparisons where merge sort grinds through 356.
  That is the whole reason Python and Java use it.
- **Trie Search** for `CAR` when `CARD` and `CARE` are stored — it lands on a
  node with no ✓, which is exactly what autocomplete is.
- **Matrix Chain Order** — watch it fill *diagonally* instead of row by row,
  because a long chain can only be solved once the shorter ones inside it are.
  The textbook chain costs 15,125 multiplications in the best order and 40,500
  left to right.
- **Huffman Coding** on `ABRACADABRA`: 23 bits instead of 88. Then try the
  "all equal" preset — when every character is equally common there is nothing
  to exploit and it barely compresses at all.
- Run **AVL Insert** and **Red-Black Insert** on the same sorted input and read
  the counters. On 31 sorted values AVL ends up height 5 and red-black height 8,
  but over 40 inserts red-black does fewer rotations. AVL searches faster,
  red-black writes faster — that trade is why both exist.

## Finding your way around

The sidebar groups algorithms into colour-coded categories you can fold away,
and the colour follows through to the selected algorithm and its heading. Type
in the search box to filter; `/` jumps there, `↑ ↓` move through the list.

## Learn

One page per algorithm, with the room the visualizer's side panel does not
have: what it costs, where that cost comes from, when you would reach for it,
and the case against it.

The part worth seeing is the measurement. The cost table is a prediction, so
the page runs the algorithm at up to nine input sizes, counts the work it
really does, and draws the predicted shape over the result — scaled to the
data, because big-O fixes the shape and not the height.

Mostly they agree, and the interesting pages are the ones where they do not:

- **Naive string search** is `O(n·m)` and measures linear on ordinary text,
  because a mismatch almost always comes immediately.
- **A\*** on an open board comes in well under `O(E log V)`: knowing where the
  goal is means not searching the half of the map that leads away from it.
- **Graph colouring** measures linear against a bound of `O(mⁿ)` — it finds an
  answer long before it exhausts the search space.
- **Bucket sort** measures *quadratic* against `O(n + k)`, because this
  implementation keeps the bucket count fixed, which is a fair demonstration
  of the assumption bucket sort rests on.

In each case the page says so, and explains that a worst case is a ceiling
rather than a forecast — which is the most useful thing to understand about
big-O and the hardest thing to show in a table.

## Practice

Six formats, from two sources.

Generated from real runs, so the answer is read off an actual execution and
the supply is unlimited:

- **Predict the next step** — a run paused at a comparison, drawn with the
  same canvas the visualizer uses. Do those two swap?
- **Trace it by hand** — an exact small input, and a question about the count.
- **Guess the algorithm**: a whole run plays on a loop with the name
  hidden. Which sort, search or maze generator is it? A wrong option is
  only offered if its own run on the same input would look different,
  and each one says what it would have looked like instead.

Written, because the question is the judgement:

- **Which would you use?** — a situation and four defensible-looking answers.
- **Spot the complexity** — a snippet, including the ones that are not what
  they look like.
- **Find the bug** — a broken implementation, and one that is not broken,
  because otherwise the format gives itself away.

Every wrong option says why it is wrong. Progress is kept in the browser —
what you have answered, what you got wrong, and a queue of what to come back
to. No account, and nothing leaves the machine.

## How it works

Every algorithm is a **generator**. It runs the real algorithm, and each `yield`
hands back a snapshot of what it is doing at that moment:

```js
*run({ array }) {
  const arr = array.slice();
  for (let j = 0; j < arr.length - 1; j++) {
    yield snap(arr, st, { compare: [j, j + 1], note: `is ${arr[j]} > ${arr[j+1]}?` });
    if (arr[j] > arr[j + 1]) swapIn(arr, j, j + 1, st);
  }
}
```

Those snapshots ("frames") are recorded into an array up front, and the player
replays them like a video. That is why stepping *backwards* and scrubbing are
instant — frame `n-1` is just sitting there, no re-running required.

The payoff is that the algorithm code stays close to how you would normally
write it. Read any `run` function and ignore the `yield` lines, and you are
reading an ordinary implementation.

### Layout

```
start.command           double-click to run it
serve.py                the local server (caching off, so reloads are honest)
index.html              Visualize
learn.html              Learn
practice.html           Practice
tests/                  node tests/run.mjs
index.html              page shell
css/style.css           all styling; colors are CSS variables at the top
js/
  main.js               wires everything together
  registry.js           the catalogue — which algorithms exist, in which category
  inputs.js             the controls under the stage, per input type
  custom-input.mjs      reading typed values, and what each input allows
  shared/hash.mjs       the URL hash: reading and writing every link form
  engine/player.js      records frames, then plays / pauses / steps / scrubs
  engine/tones.mjs      which bars a frame sounds, and at what pitch
  engine/sound.js       plays those tones through Web Audio
  views/                one renderer per kind of picture
    draw.js               shared canvas helpers
    array-view.js         bar chart        (sorting, searching)
    grid-view.js          2D board         (pathfinding, mazes)
    graph-view.js         nodes and edges  (graph algorithms)
    tree-view.js          rooted trees     (BST, AVL, heap)
    table-view.js         DP tables
    string-view.js        text and pattern
    puzzle-view.js        N-Queens, Sudoku, Hanoi
  algorithms/           the algorithms themselves, grouped by category
```

## Tests

```sh
node tests/run.mjs            # everything
node tests/run.mjs sorting    # one suite
```

No framework and nothing to install — the project runs on a browser and
python3, and the tests keep it that way.

Nearly every algorithm is checked against an **independent implementation of
the same problem**, usually a different algorithm entirely, so a shared
misunderstanding cannot pass both: Tarjan's components against Kosaraju's,
the Graham scan against gift wrapping, Dijkstra against plain repeated
relaxation, Huffman against every valid set of code lengths.

Where an algorithm reconstructs an answer from a table, that answer is
re-costed from scratch — a DP can compute the right number and then walk the
table back wrongly, and the headline figure will not give it away. So the
coin list has to add up to the amount *and* use the fewest coins, and the rod
cuts have to consume the whole rod *and* total the claimed value.

If you add an algorithm, the `catalogue` suite will tell you if it is wired
up wrongly before you ever click on it.

## Adding an algorithm

1. Write a generator in the right file under `js/algorithms/`:

```js
const myThing = {
  id: 'my-thing',                 // unique; also the URL hash
  name: 'My Thing',
  view: 'array',                  // which renderer to use
  input: 'array',                 // which controls to show
  about: 'One paragraph on what it does and why it is interesting.',
  cost: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: 'Yes' },
  pseudocode: ['step one', 'step two'],
  *run({ array }) {
    // yield a frame whenever something worth seeing happens.
    // `line: 1` highlights pseudocode line 1 while this frame shows.
  },
};
```

2. Add it to that file's exported list (e.g. `export const SORTING = [...]`).

That's it — the sidebar, legend and info panel all build themselves from the
definition. The legend is derived from which highlight keys your frames actually
use, so it can never advertise a color you don't use.

A new **category** also needs one line in `js/registry.js`. A new **view** needs
a `draw(canvas, frame)` function registered in the `VIEWS` map there.

### Frame budgets

Frames are held in memory, so each run is capped (60,000 steps by default). An
algorithm that legitimately needs more says so with `maxFrames` — the hard
Sudoku takes about 213,000 steps, but its frames are 81 bytes each.

## License

MIT — see [LICENSE](LICENSE). Use it, change it, learn from it.

## Ideas

Things worth building but not built — see [IDEAS.md](IDEAS.md).
