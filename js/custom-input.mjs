/* ============================================================
   Typed input
   ------------------------------------------------------------
   Turns what someone types into a "your own" field into values
   an algorithm can run on, and says plainly what it could not
   use and why.

   No DOM in here, so the tests can check every rule directly.
   ============================================================ */

/**
 * The rules for each kind of input that accepts typed values.
 *
 * Repeats are removed where they would make the answer ambiguous: a
 * search reports "the index of the target", and a BST holds each key
 * once. Sorting keeps them, because sorting repeats is half the point
 * of stability.
 */
export const LIMITS = {
  array:  { min: -999, max: 999, fewest: 2, most: 120, distinct: false, noun: 'value' },
  search: { min: 0,    max: 999, fewest: 2, most: 90,  distinct: true,  noun: 'value' },
  tree:   { min: 0,    max: 999, fewest: 1, most: 24,  distinct: true,  noun: 'key' },
};

/** Bogo Sort averages n·n! shuffles, so it gets its own ceiling. */
export const BOGO_MOST = 9;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * Read a typed list of numbers.
 *
 * @param {string} text   what was typed: commas, spaces or both between values
 * @param {object} rules  one of LIMITS, optionally with `most` lowered
 * @returns {{ values: number[], ok: boolean, notes: string[] }}
 *          `ok` is false when there is not enough left to run on; `notes`
 *          explain anything that was dropped or changed, shortest first.
 */
export function parseValues(text, rules) {
  const { min, max, fewest, most, distinct, noun } = rules;
  const tokens = String(text ?? '').split(/[\s,;]+/).filter(Boolean);

  const values = [];
  const notNumbers = [];
  const outOfRange = [];
  let repeats = 0;
  let extra = 0;
  const seen = new Set();

  for (const token of tokens) {
    // Number('') is 0 and Number('0x10') is 16, so match the shape first.
    if (!/^[+-]?\d+(\.\d+)?$/.test(token)) { notNumbers.push(token); continue; }
    const n = Math.round(Number(token));
    if (n < min || n > max) { outOfRange.push(token); continue; }
    if (distinct && seen.has(n)) { repeats++; continue; }
    if (values.length >= most) { extra++; continue; }
    seen.add(n);
    values.push(n);
  }

  const notes = [];
  if (notNumbers.length) {
    notes.push(`skipped ${quoteList(notNumbers)}: not ${notNumbers.length === 1 ? 'a number' : 'numbers'}`);
  }
  if (outOfRange.length) {
    notes.push(`skipped ${quoteList(outOfRange)}: outside ${min} to ${max}`);
  }
  if (repeats) notes.push(`dropped ${plural(repeats, 'repeat')}: each ${noun} appears once here`);
  if (extra) notes.push(`kept the first ${most}`);
  if (tokens.some((t) => /^[+-]?\d+\.\d+$/.test(t))) notes.push('rounded decimals to whole numbers');

  const ok = values.length >= fewest;
  if (!ok) {
    notes.unshift(values.length === 0
      ? `type at least ${plural(fewest, noun)}`
      : `needs at least ${plural(fewest, noun)}`);
  }
  return { values, ok, notes };
}

/** Show at most three of the offending tokens, so a pasted essay stays one line. */
function quoteList(tokens) {
  const shown = tokens.slice(0, 3).map((t) => `"${t.length > 8 ? `${t.slice(0, 8)}…` : t}"`);
  return tokens.length > 3 ? `${shown.join(', ')} and ${tokens.length - 3} more` : shown.join(', ');
}

/** Values as they go in a URL: `5,3,8,1`. */
export const encodeValues = (values) => values.join(',');

/** The reverse, tolerant of anything a URL might do to it. */
export function decodeValues(text) {
  return String(text ?? '')
    .split(',')
    .map((t) => safeDecode(t).trim())
    .filter((t) => /^[+-]?\d+$/.test(t))
    .map(Number);
}

/** decodeURIComponent throws on a stray %, and a hand-edited link can have one. */
function safeDecode(t) {
  try { return decodeURIComponent(t); } catch { return t; }
}
