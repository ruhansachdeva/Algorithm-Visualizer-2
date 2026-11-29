/* The URL hash: links people have already shared have to keep opening
   what they opened before. Every form the README documents is checked
   here, both read and written. */

import { load, equal, check, reset, tally } from './harness.mjs';

export const name = 'links';

export async function run() {
  reset();
  const { parseHash, formatHash } = await load('shared/hash.mjs');

  const read = (h) => parseHash(h);
  const blank = { id: '', rival: null, step: null, seed: null, values: null };

  /* ── every documented form ── */
  equal(read(''), blank, 'empty');
  equal(read('#'), blank, 'a bare #');
  equal(read('#quick'), { id: 'quick', rival: null, step: null, seed: null, values: null }, '#quick');
  equal(read('quick'), { id: 'quick', rival: null, step: null, seed: null, values: null }, 'without the #');
  equal(read('#quick@120'), { id: 'quick', rival: null, step: 120, seed: null, values: null }, '#quick@120');
  equal(read('#graph-dijkstra@40'), { id: 'graph-dijkstra', rival: null, step: 40, seed: null, values: null }, 'README example');
  equal(read('#grid-bfs+grid-astar'), { id: 'grid-bfs', rival: 'grid-astar', step: null, seed: null, values: null }, 'a race');
  equal(read('#quick@120~k3f'), { id: 'quick', rival: null, step: 120, seed: 'k3f', values: null }, 'step and seed');
  equal(read('#bubble~zz9'), { id: 'bubble', rival: null, step: null, seed: 'zz9', values: null }, 'seed alone');
  equal(read('#bst-insert+avl-insert@7~a1'), { id: 'bst-insert', rival: 'avl-insert', step: 7, seed: 'a1', values: null }, 'everything');

  /* ── the bug the peeling order exists for ── */
  equal(read('#bubble@40~zz9').step, 40, 'the seed must come off before the step');

  /* ── a step that is not a number is ignored, not NaN ── */
  equal(read('#quick@abc').step, null, 'non-numeric step');
  equal(read('#quick@').step, 0, 'an empty step reads as 0, as it always has');

  /* ── typed values ── */
  equal(read('#quick@40~k3f=5,3,8,1'), { id: 'quick', rival: null, step: 40, seed: 'k3f', values: '5,3,8,1' }, 'the documented form');
  equal(read('#quick~k3f=-4,0,9').values, '-4,0,9', 'negative values');
  equal(read('#merge+timsort@3~q=1,2,3'), { id: 'merge', rival: 'timsort', step: 3, seed: 'q', values: '1,2,3' }, 'a race on typed values');
  equal(read('#quick=5,3').values, '5,3', 'values with no seed or step');
  equal(read('#quick=5,3').id, 'quick', 'values must not leak into the id');
  equal(read('#quick~k3f=').values, null, 'an empty values part is no values');
  // The reason values come off first: a seed or step read with them attached is garbage.
  equal(read('#quick@40~k3f=5,3').seed, 'k3f', 'values must not leak into the seed');
  equal(read('#quick@40=5,3').step, 40, 'values must not leak into the step');

  /* ── writing ── */
  equal(formatHash({ id: 'quick' }), 'quick', 'id only');
  equal(formatHash({ id: 'quick', seed: 'k3f', values: null }), 'quick~k3f', 'kept-in-sync form');
  equal(formatHash({ id: 'quick', step: 0, seed: 'k3f', values: null }), 'quick@0~k3f', 'step 0 is still a step');
  equal(formatHash({ id: 'grid-bfs', rival: 'grid-astar', step: 12, seed: 'x', values: null }), 'grid-bfs+grid-astar@12~x', 'race link');
  equal(formatHash({ id: 'quick', rival: undefined, seed: 'k', values: null }), 'quick~k', 'no rival');

  /* ── round trips ── */
  for (const h of ['quick', 'quick@120', 'quick@120~k3f', 'grid-bfs+grid-astar@3~q', 'bubble~zz9', 'quick@40~k3f=5,3,8,1']) {
    check(formatHash(read(h)) === h, `"${h}" did not survive a round trip: ${formatHash(read(h))}`);
  }

  return tally();
}
