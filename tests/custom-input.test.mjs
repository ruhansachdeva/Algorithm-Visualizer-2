/* Typed input: what someone types into a "your own" field has to
   become exactly the values they meant, and anything that cannot be
   used has to be explained rather than dropped in silence. A field
   that quietly ignores "12a" looks like it is broken. */

import { load, check, equal, reset, tally } from './harness.mjs';

export const name = 'typed input';

export async function run() {
  reset();
  const { parseValues, encodeValues, decodeValues, LIMITS, BOGO_MOST } = await load('custom-input.mjs');
  const array = LIMITS.array;
  const search = LIMITS.search;
  const tree = LIMITS.tree;

  /* ── separators ── */
  for (const text of ['5, 3, 8, 1', '5 3 8 1', '5,3,8,1', '  5 ,3;8   1 ', '5\n3\t8\n1']) {
    equal(parseValues(text, array).values, [5, 3, 8, 1], `"${JSON.stringify(text)}" read as`);
  }

  /* ── what counts as a number ── */
  equal(parseValues('-4, +7, 0', array).values, [-4, 7, 0], 'signs');
  equal(parseValues('2.4, 2.6', array).values, [2, 3], 'decimals round');
  check(parseValues('2.4, 2.6', array).notes.some((n) => n.includes('rounded')),
    'rounding a decimal was not mentioned');
  // Number() accepts all of these, which is exactly why the parser must not.
  for (const odd of ['0x10', '1e3', 'Infinity', 'NaN', '12a', '--3', '.']) {
    const got = parseValues(`1, ${odd}, 2`, array);
    equal(got.values, [1, 2], `"${odd}" should be skipped, values`);
    check(got.notes.some((n) => n.includes('not a number')), `"${odd}" was skipped without saying so`);
  }

  /* ── range ── */
  {
    const got = parseValues('5, 1000, -1000, 999, -999', array);
    equal(got.values, [5, 999, -999], 'array range');
    check(got.notes.some((n) => n.includes('outside -999 to 999')), 'out-of-range values were not explained');
  }
  equal(parseValues('-1, 4', search).values, [4], 'search refuses negatives');
  equal(parseValues('-1, 4', tree).values, [4], 'trees refuse negatives');

  /* ── repeats ── */
  equal(parseValues('3, 3, 1, 1', array).values, [3, 3, 1, 1], 'sorting keeps repeats');
  {
    const got = parseValues('3, 3, 1, 1, 3', search);
    equal(got.values, [3, 1], 'search drops repeats, keeping the first of each');
    check(got.notes.some((n) => n.includes('3 repeats')), `repeats were not counted: ${got.notes}`);
  }
  check(parseValues('7, 7', tree).notes.some((n) => n.includes('each key appears once')),
    'a tree repeat should be explained in terms of keys');

  /* ── how many ── */
  {
    const many = Array.from({ length: 130 }, (_, i) => i).join(' ');
    const got = parseValues(many, array);
    check(got.values.length === 120, `kept ${got.values.length} of 130, wanted 120`);
    check(got.notes.includes('kept the first 120'), 'trimming was not mentioned');
    check(got.ok, 'a trimmed list should still be usable');
  }
  {
    const got = parseValues('9 8 7 6 5 4 3 2 1 0', { ...array, most: BOGO_MOST });
    equal(got.values, [9, 8, 7, 6, 5, 4, 3, 2, 1], 'Bogo Sort ceiling');
  }
  {
    const empty = parseValues('', array);
    check(!empty.ok && empty.values.length === 0, 'an empty field is not usable');
    check(empty.notes[0] === 'type at least 2 values', `empty field said: ${empty.notes[0]}`);
    const one = parseValues('4', array);
    check(!one.ok, 'one value is not enough to sort');
    check(one.notes[0] === 'needs at least 2 values', `one value said: ${one.notes[0]}`);
    check(parseValues('4', tree).ok, 'one key is a valid tree');
    check(parseValues('4', tree).notes.length === 0, 'a clean entry produced notes');
  }

  /* ── a long paste stays one readable line ── */
  {
    const junk = parseValues('a b c d e f 1 2', array).notes[0];
    check(junk.includes('and 3 more'), `long lists of bad tokens are not summarised: ${junk}`);
    const long = parseValues('supercalifragilistic 1 2', array).notes[0];
    check(long.length < 60, `a long token was not shortened: ${long}`);
  }

  /* ── the URL round trip ── */
  for (const values of [[5, 3, 8, 1], [-999, 0, 999], [42]]) {
    equal(decodeValues(encodeValues(values)), values, 'round trip');
  }
  equal(decodeValues('5,%2D3,8'), [5, -3, 8], 'an escaped minus sign');
  equal(decodeValues('5,%E0%A4,8'), [5, 8], 'a broken escape is skipped, not thrown');
  equal(decodeValues('5,,x,8'), [5, 8], 'gaps and junk in a hand-edited link');
  equal(decodeValues(''), [], 'nothing');

  return tally();
}
