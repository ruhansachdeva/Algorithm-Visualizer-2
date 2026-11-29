/* Controls: every algorithm declares an `input` type, and inputs.js is
   supposed to have a builder for it that produces the object the
   algorithm's run() destructures. Nothing else in the suite checks that
   the two halves still line up.

   The bug this exists to catch: a merge dropped most of the builders.
   buildInputs falls back to `() => ({})` when a type is missing, so every
   algorithm below Searching received an empty object and died on its
   first line — "Invalid array length", "x is not iterable" — while the
   algorithms themselves were perfectly fine and all their tests passed. */

import { load, check, reset, tally } from './harness.mjs';
import { installDom } from './dom-shim.mjs';

export const name = 'controls';

export async function run() {
  reset();
  const uninstall = installDom();
  try {
    const { ALL } = await load('registry.js');
    const { buildInputs, state } = await load('inputs.js');
    const { record } = await load('engine/player.js');
    const { setSeed } = await load('rng.js');

    /* ── every declared input type has a builder ── */
    const types = [...new Set(ALL.map((a) => a.input))].sort();
    const broken = new Set();
    for (const type of types) {
      const probe = ALL.find((a) => a.input === type);
      const box = document.createElement('div');
      const read = buildInputs(probe, box, () => {});
      const got = read();
      const ok = got && Object.keys(got).length > 0;
      if (!ok) broken.add(type);
      check(ok,
        `input type "${type}" has no builder — buildInputs returned an empty object, so every algorithm using it gets nothing (first affected: ${probe.id})`);
      check(box.children.length > 0,
        `input type "${type}" rendered no controls at all`);
    }

    /* ── and the built input actually drives the algorithm ── */
    for (const algo of ALL) {
      if (broken.has(algo.input)) continue;   // already reported above
      setSeed('controls-suite');
      const box = document.createElement('div');
      let frames;
      try {
        const input = buildInputs(algo, box, () => {})();
        frames = record(algo.run(input), Math.min(algo.maxFrames ?? 60000, 60000));
      } catch (err) {
        check(false, `${algo.id} threw on the input its own controls built: ${err.message}`);
        continue;
      }
      check(frames.length > 0, `${algo.id} produced no frames from the input its controls built`);

      // A frame with no note is a frame the explanation panel renders blank.
      const blank = frames.findIndex((f) => !f.note);
      check(blank === -1, `${algo.id} frame ${blank} has no note`);

      // Every frame highlights a step in the panel, so the index has to
      // point at one that exists: -1 is the sentinel for "highlight
      // nothing", used by the sorts on their final frame. Editing a
      // pseudocode list without renumbering the yields would otherwise
      // silently highlight the wrong line, or none at all.
      const steps = algo.pseudocode?.length ?? 0;
      const stray = frames.findIndex((f) => f.line != null &&
        (!Number.isInteger(f.line) || f.line < -1 || f.line >= steps));
      check(stray === -1,
        `${algo.id} frame ${stray} highlights step ${frames[stray]?.line}, but it has ${steps} steps`);
    }

    /* ── the controls must survive being used ── */
    // Rebuilding with the same state twice should give the same input:
    // builders that mutate shared state on every call drift over time.
    for (const algo of ALL) {
      if (broken.has(algo.input)) continue;
      setSeed('stability');
      const a = buildInputs(algo, document.createElement('div'), () => {})();
      const b = buildInputs(algo, document.createElement('div'), () => {})();
      const key = (o) => JSON.stringify(o, (_, v) =>
        (v instanceof Set ? [...v] : v instanceof Uint8Array ? [...v] : v));
      check(key(a) === key(b),
        `${algo.id}: building its controls twice gave two different inputs, so a redraw would silently change the run`);
    }

    /* ── typed values (#24) ── */
    // Every algorithm that takes typed values has to run on them, from a
    // link and from the field, and give the input back to the generator
    // when asked. Values span the whole allowed range on purpose.
    const { typedValues, applyTypedValues, clearTypedValues } = await load('inputs.js');
    const TYPED = {
      array:  [5, -3, 999, 0, 5, 12, -999, 7],
      search: [40, 10, 30, 20, 999, 0],
      tree:   [50, 30, 70, 20, 40, 60, 80, 0, 999],
    };
    /** Find a node in the fake DOM, which only does tag selectors. */
    const find = (node, test) => {
      if (test(node)) return node;
      for (const kid of node.children || []) {
        const hit = find(kid, test);
        if (hit) return hit;
      }
      return null;
    };
    const byClass = (node, cls) => find(node, (n) => n.classList?.contains(cls));
    const typedIn = (input, kind) => (kind === 'tree' ? input.values : input.array);

    for (const algo of ALL) {
      const values = TYPED[algo.input];
      if (!values) continue;
      setSeed('typed');

      // from a link
      check(applyTypedValues(algo, values.join(',')), `${algo.id} refused typed values from a link`);
      const box = document.createElement('div');
      const input = buildInputs(algo, box, () => {})();
      check(JSON.stringify(typedIn(input, algo.input)) === JSON.stringify(values),
        `${algo.id} did not run on the typed values: got ${JSON.stringify(typedIn(input, algo.input))}`);
      check(typedValues(algo) === values.join(','),
        `${algo.id}: the URL would carry ${typedValues(algo)}, not what was typed`);
      check(byClass(box, 'typed')?.value === values.join(', '),
        `${algo.id}: the field does not show the values a link brought`);

      let frames;
      try {
        frames = record(algo.run(input), Math.min(algo.maxFrames ?? 60000, 60000));
      } catch (err) {
        check(false, `${algo.id} threw on typed values: ${err.message}`);
        continue;
      }
      check(frames.length > 0 && frames.every((f) => f.note), `${algo.id} on typed values left a frame without a note`);
      check(!frames[frames.length - 1]._truncated, `${algo.id} ran out of frames on ${values.length} typed values`);
      // Bogo Sort is allowed to give up, and says so; eight values is
      // about 320,000 shuffles on average, well past its limit.
      const gaveUp = algo.id === 'bogo' && frames[frames.length - 1].note.includes('gave up');
      if (algo.category === 'sorting' && !gaveUp) {
        const want = JSON.stringify([...values].sort((x, y) => x - y));
        check(JSON.stringify(frames[frames.length - 1].array) === want,
          `${algo.id} did not sort the typed values: ${JSON.stringify(frames[frames.length - 1].array)}`);
      }

      // back to the generator
      check(clearTypedValues(algo), `${algo.id}: clearing typed values did nothing`);
      check(typedValues(algo) === null, `${algo.id}: typed values survived being cleared`);
      const after = buildInputs(algo, document.createElement('div'), () => {})();
      check(typedIn(after, algo.input)?.length > 0, `${algo.id}: nothing was generated after clearing`);
      check(clearTypedValues(algo) === false, `${algo.id}: clearing twice claimed to change something`);
    }

    /* ── typing into the field, as a person would ── */
    const type = (box, text) => {
      const field = byClass(box, 'typed');
      field.value = text;
      field.fire('input');
      return field;
    };
    {
      const quick = ALL.find((a) => a.id === 'quick');
      const box = document.createElement('div');
      const read = buildInputs(quick, box, () => {});
      const field = type(box, '9 2 7 x');
      check(JSON.stringify(read().array) === '[9,2,7]', `typing "9 2 7 x" gave ${JSON.stringify(read().array)}`);
      check(byClass(box, 'typed-note').textContent.includes('not a number'), 'the skipped "x" was not explained');
      type(box, '3 1');
      const items = box.children[0].querySelector('input');
      check(Number(items.min) <= 2 && Number(items.value) === 2,
        `two typed values left the slider at ${items.value} (min ${items.min}) beside a label saying 2`);
      type(box, '4');
      check(field.classList.contains('invalid'), 'one value should mark the field, since a sort needs two');
      check(JSON.stringify(read().array) === '[3,1]', 'an unusable entry replaced the last good run');

      // A generator control takes over again and empties the field.
      const slider = box.children[0].querySelector('input');
      slider.value = 12;
      slider.fire('input');
      check(read().array.length === 12 && field.value === '', 'the items slider did not hand back to the generator');
      check(typedValues(quick) === null, 'the URL would still carry values after the slider took over');
    }
    {
      const bogo = ALL.find((a) => a.id === 'bogo');
      const box = document.createElement('div');
      const read = buildInputs(bogo, box, () => {});
      type(box, '9 8 7 6 5 4 3 2 1 0 11 12');
      check(read().array.length === 9, `Bogo Sort took ${read().array.length} typed values, not 9`);
      // Arriving at Bogo Sort with more already typed: it runs on the first
      // nine, says so, and leaves the rest for every other sort (review
      // on #25: the arrow keys walk through Bogo Sort, and this used to
      // cut every sort down to nine on the way past).
      const quick = ALL.find((a) => a.id === 'quick');
      const twelve = '1,2,3,4,5,6,7,8,9,10,11,12';
      applyTypedValues(quick, twelve);
      const trimmedBox = document.createElement('div');
      const got = buildInputs(bogo, trimmedBox, () => {})().array;
      check(JSON.stringify(got) === '[1,2,3,4,5,6,7,8,9]', `typed values reaching Bogo Sort became ${JSON.stringify(got)}`);
      check(byClass(trimmedBox, 'typed-note').textContent.includes('first 9'), 'trimming for Bogo Sort was not explained');
      check(typedValues(bogo) === '1,2,3,4,5,6,7,8,9', `a Bogo Sort link would carry ${typedValues(bogo)}`);
      const back = buildInputs(quick, document.createElement('div'), () => {})().array;
      check(back.length === 12, `passing through Bogo Sort left Quick Sort with ${back.length} of 12 typed values`);
      check(typedValues(quick) === twelve, 'passing through Bogo Sort changed the link for the other sorts');
    }
    {
      const binary = ALL.find((a) => a.id === 'binary');
      const box = document.createElement('div');
      const read = buildInputs(binary, box, () => {});
      type(box, '40 10 30 10');
      check(JSON.stringify(read().array) === '[40,10,30]', 'a typed search list kept a repeat');
      check(read().presorted === false, 'an unsorted typed list was treated as sorted');
      check(box.querySelector('select').value === 'unsorted', 'the list-order dropdown did not follow the typed order');
      type(box, '10 30 40');
      check(read().presorted === true, 'a sorted typed list was treated as unsorted');
      // Review on #25: the target used to stay whatever the generator left.
      check(read().target === 40, `the search target should follow the last value typed, got ${read().target}`);
      const target = find(box, (n) => n.tagName === 'INPUT' && n.type === 'number');
      check(Number(target.value) === 40, 'the target box does not show the target being searched for');
      target.value = 77;
      target.fire('change');
      type(box, '10 30 40 50');
      check(read().target === 77, 'typing more values overrode a target someone chose');
    }
    {
      const search = ALL.find((a) => a.id === 'bst-search');
      const box = document.createElement('div');
      const read = buildInputs(search, box, () => {});
      type(box, '50 30 70 20');
      check(read().target === 20, `the target should follow the last key typed, got ${read().target}`);
      const target = find(box, (n) => n.tagName === 'INPUT' && n.type === 'number');
      target.value = 70;
      target.fire('change');
      type(box, '50 30 70 20 10');
      check(read().target === 70, 'typing more keys overrode a target someone chose');
    }
  } finally {
    uninstall();
  }

  return tally();
}
