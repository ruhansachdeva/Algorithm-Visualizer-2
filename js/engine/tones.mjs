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
