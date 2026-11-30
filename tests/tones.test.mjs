/* Tones: what sound would make of each frame. The audio itself needs a
   browser, but which bars sound and at what pitch is decided here, and
   that can be checked exactly. */

import { load, check, equal, reset, tally } from './harness.mjs';
import { installDom } from './dom-shim.mjs';

export const name = 'sound';

export async function run() {
  reset();
  const { frequencyFor, tonesFor, finishedSorted, sweepFor, LOW, HIGH } = await load('engine/tones.mjs');
  const { ALL } = await load('registry.js');
  const { record } = await load('engine/player.js');
  const close = (a, b) => Math.abs(a - b) < 1e-9;

  /* ── pitch ── */
  check(close(frequencyFor(1, 1, 10), LOW), 'the smallest value is not the lowest pitch');
  check(close(frequencyFor(10, 1, 10), HIGH), 'the largest value is not the highest pitch');
  check(close(frequencyFor(-999, -999, 999), LOW) && close(frequencyFor(999, -999, 999), HIGH),
    'negative values are not mapped across the range');
  check(close(frequencyFor(5, 5, 5), Math.sqrt(LOW * HIGH)), 'all-equal values should sit in the middle');
  check(frequencyFor(50, 0, 10) === HIGH && frequencyFor(-5, 0, 10) === LOW, 'values outside the range are not clamped');
  // Even steps in pitch mean equal ratios between neighbours.
  const steps = [0, 1, 2, 3, 4].map((v) => frequencyFor(v, 0, 4));
  const ratios = steps.slice(1).map((f, i) => f / steps[i]);
  check(ratios.every((r) => close(r, ratios[0])), `steps are not even in pitch: ${ratios.map((r) => r.toFixed(4))}`);
  // The scale stretches: 1 to 10 uses all of it, like 1 to 999.
  check(close(frequencyFor(10, 1, 10), frequencyFor(999, 1, 999)), 'a short range does not use the whole scale');

  /* ── which bars sound ── */
  const arr = [10, 40, 20, 30];
  const f = (v) => frequencyFor(v, 10, 40);
  equal(tonesFor({ array: arr, swap: [1, 2], compare: [0, 3] }), [f(20), f(40)], 'a swap wins over a compare');
  equal(tonesFor({ array: arr, compare: [0, 3], cursor: 1 }), [f(10), f(30)], 'a compare wins over the cursor');
  equal(tonesFor({ array: arr, cursor: 2, found: 1 }), [f(20)], 'the cursor wins over found');
  equal(tonesFor({ array: arr, found: 1 }), [f(40)], 'a found bar sounds');
  equal(tonesFor({ array: arr, compare: [3, 0] }), [f(10), f(30)], 'tones come lowest first');
  equal(tonesFor({ array: [5, 5, 9], compare: [0, 1] }), [frequencyFor(5, 5, 9)], 'two equal values make one tone');
  equal(tonesFor({ array: arr, compare: [2] }), [f(20)], 'one compared bar');
  equal(tonesFor({ array: arr, swap: [], compare: [1] }), [f(40)], 'an empty swap list is not a swap');
  equal(tonesFor({ array: arr, compare: [-1, 9, 1.5] }), [], 'indices outside the array are ignored');
  equal(tonesFor({ array: arr }), [], 'nothing highlighted is silence');
  equal(tonesFor({ array: [] , compare: [0] }), [], 'an empty array is silence');
  equal(tonesFor({ grid: true }), [], 'a frame from another view is silence');
  equal(tonesFor(undefined), [], 'no frame at all');
  equal(tonesFor({ array: arr, cursor: 0 }).length, 1, 'cursor 0 is a real index, not "no cursor"');

  /* ── the counts row under the bars ── */
  const aux = (highlight, n = 5) => ({ label: 'counts', values: Array(n).fill(1), highlight });
  equal(tonesFor({ array: arr, aux: aux(0) }), [LOW], 'the first slot of the counts row is the lowest pitch');
  equal(tonesFor({ array: arr, aux: aux(4) }), [HIGH], 'the last slot is the highest');
  equal(tonesFor({ array: arr, aux: aux(2), compare: [1] }), [f(40)], 'a highlighted bar wins over the counts row');
  equal(tonesFor({ array: arr, aux: aux(9) }), [], 'a highlight past the end of the row is ignored');
  equal(tonesFor({ array: arr, aux: { label: 'x', values: [] , highlight: 0 } }), [], 'an empty row is silent');
  equal(tonesFor({ array: arr, aux: aux(undefined) }), [], 'a row with nothing highlighted is silent');

  /* ── the finishing sweep ── */
  const done = { array: [1, 2, 3, 4], sorted: [0, 1, 2, 3] };
  check(finishedSorted(done), 'a fully sorted final frame was not recognised');
  check(!finishedSorted({ array: [1, 3, 2], sorted: [0, 1, 2] }), 'an out-of-order array counted as sorted');
  check(!finishedSorted({ array: [1, 2, 3], sorted: [0, 1] }), 'a frame with bars still unlocked counted as finished');
  check(!finishedSorted({ array: [7], sorted: [0] }), 'one bar is not worth a sweep');
  {
    const sweep = sweepFor(done);
    check(sweep.length === 4 && sweep.every((v, i) => i === 0 || sweep[i - 1] < v), 'the sweep does not rise');
    check(close(sweep[0], LOW) && close(sweep[3], HIGH), 'the sweep does not span the scale');
  }
  {
    const big = Array.from({ length: 120 }, (_, i) => i * 3);
    const sweep = sweepFor({ array: big, sorted: big.map((_, i) => i) });
    check(sweep.length === 32, `120 bars swept in ${sweep.length} notes, wanted 32`);
    check(close(sweep[0], LOW) && close(sweep[31], HIGH), 'a thinned sweep must still start low and end high');
  }
  equal(sweepFor({ array: [3, 1, 2], sorted: [] }), [], 'no sweep for an unfinished sort');

  /* ── every real run ── */
  // Everything drawn as bars, on the input its own controls build: every
  // frame must give 0 to 2 pitches inside the scale. Sorts and searches
  // must sound most of the time, and sorts must end in a sweep (Bogo
  // Sort may give up, and then it has not earned one). The bar chart is
  // also used by a few algorithms elsewhere, such as Kadane's and GCD;
  // they only have to be valid, since they mark their bars differently.
  const uninstall = installDom();
  try {
    const { buildInputs } = await load('inputs.js');
    const { setSeed } = await load('rng.js');
    for (const algo of ALL.filter((a) => a.view === 'array')) {
      setSeed('tones');
      let frames;
      try {
        const input = buildInputs(algo, document.createElement('div'), () => {})();
        frames = record(algo.run(input), Math.min(algo.maxFrames ?? 60000, 60000));
      } catch (err) {
        check(false, `${algo.id} threw: ${err.message}`);
        continue;
      }
      let sounding = 0;
      for (const frame of frames) {
        const tones = tonesFor(frame);
        if (tones.length) sounding++;
        check(tones.length <= 2 && tones.every((t) => t >= LOW - 1e-9 && t <= HIGH + 1e-9),
          `${algo.id}: a frame produced ${JSON.stringify(tones)}`);
      }
      if (algo.category !== 'sorting' && algo.category !== 'searching') continue;
      // Sound follows what is highlighted, and Bogo Sort highlights nothing
      // while it shuffles, because every bar moves at once. So it is silent
      // until it gives up, or, very rarely, finishes and earns its sweep.
      // A search can also be over in three frames, which proves nothing.
      if (algo.id === 'bogo') {
        check(sounding === 0, 'Bogo Sort highlights nothing while shuffling, so it should make no sound');
      } else if (frames.length >= 10) {
        check(sounding > frames.length / 3,
          `${algo.id}: only ${sounding} of ${frames.length} frames make a sound, so it would mostly be silent`);
      }
      const last = frames[frames.length - 1];
      const gaveUp = algo.id === 'bogo' && last.note.includes('gave up');
      if (algo.category === 'sorting' && !gaveUp) {
        check(finishedSorted(last), `${algo.id}: the last frame is not recognised as finished, so no sweep`);
      }
    }
  } finally {
    uninstall();
  }

  return tally();
}
