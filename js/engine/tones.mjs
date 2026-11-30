/* ============================================================
   Tones
   ------------------------------------------------------------
   Which values in a frame make a sound, and at what pitch.

   Pure functions of the frame: no audio in here, so the tests
   can check exactly what would be heard. sound.js plays it.
   ============================================================ */

/** The lowest and highest pitch used, in Hz: three octaves. */
export const LOW = 160;
export const HIGH = 1280;

/**
 * Map a value to a pitch, across the range of the array it is in.
 *
 * The scale is stretched to fit each array, so 1 to 10 uses all three
 * octaves just as 1 to 999 does. Spacing is even in pitch (logarithmic
 * in frequency), the way a musical scale is, so the step from 1 to 2
 * sounds as big as the step from 9 to 10.
 */
export function frequencyFor(value, lo, hi) {
  if (!(hi > lo)) return Math.sqrt(LOW * HIGH);   // one value, or all equal: the middle
  const t = Math.min(1, Math.max(0, (value - lo) / (hi - lo)));
  return LOW * Math.pow(HIGH / LOW, t);
}

/** At most this many tones at once: two bars compared or swapped. */
const MOST = 2;

/**
 * The pitches one frame of the bar chart should make.
 *
 * What sounds, in order of preference: bars being moved, else bars
 * being compared, else the cursor, else a found bar. Only one kind
 * sounds per frame. A swap usually shows the same two bars that were
 * just compared, and sounding both would blur every step into a chord.
 *
 * Failing all of those, the highlighted slot in the row underneath
 * (counting, bucket and radix sort keep their tallies there) sounds by
 * its position along the row, so the counting phase is heard as a
 * climb from the smallest value's slot to the largest.
 *
 * @returns {number[]} frequencies in Hz, lowest first; empty for silence
 */
export function tonesFor(frame) {
  const arr = frame?.array;
  if (!Array.isArray(arr) || !arr.length) return [];

  const pick = [frame.swap, frame.compare, frame.cursor, frame.found]
    .map((x) => (x === undefined || x === null ? [] : [].concat(x)))
    .find((list) => list.length) || [];

  const indices = pick.filter((i) => Number.isInteger(i) && i >= 0 && i < arr.length);
  if (!indices.length) return auxTone(frame.aux);

  const lo = Math.min(...arr);
  const hi = Math.max(...arr);
  const freqs = [...new Set(indices.map((i) => arr[i]))]
    .map((v) => frequencyFor(v, lo, hi))
    .sort((a, b) => a - b);
  return freqs.slice(0, MOST);
}

/** The highlighted slot of the row under the bars, by its position. */
function auxTone(aux) {
  const n = aux?.values?.length ?? 0;
  const at = aux?.highlight;
  if (!n || !Number.isInteger(at) || at < 0 || at >= n) return [];
  return [frequencyFor(at, 0, n - 1)];
}

/** True for the last frame of a sort: every bar locked in, in order. */
export function finishedSorted(frame) {
  const arr = frame?.array;
  if (!Array.isArray(arr) || arr.length < 2) return false;
  if ((frame.sorted?.length ?? 0) !== arr.length) return false;
  return arr.every((v, i) => i === 0 || arr[i - 1] <= v);
}

/**
 * The rising run played once a sort finishes: every bar from left to
 * right, thinned to at most `most` notes so 120 bars do not take as
 * long to play as a sort of 12 does.
 */
export function sweepFor(frame, most = 32) {
  if (!finishedSorted(frame)) return [];
  const arr = frame.array;
  const lo = arr[0];
  const hi = arr[arr.length - 1];
  const n = Math.min(most, arr.length);
  const out = [];
  for (let k = 0; k < n; k++) {
    const i = n === 1 ? 0 : Math.round((k * (arr.length - 1)) / (n - 1));
    out.push(frequencyFor(arr[i], lo, hi));
  }
  return out;
}
