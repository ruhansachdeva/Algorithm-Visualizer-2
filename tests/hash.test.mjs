/* The URL hash: links people have already shared have to keep opening
   what they opened before. Every form the README documents is checked
   here, both read and written. */

import { load, equal, check, reset, tally } from './harness.mjs';

export const name = 'links';

export async function run() {
  reset();
  const { parseHash, formatHash } = await load('shared/hash.mjs');

  const read = (h) => parseHash(h);
  const blank = { id: '', rival: null, step: null, seed: null };

  /* ── every documented form ── */
  equal(read(''), blank, 'empty');
  equal(read('#'), blank, 'a bare #');
  equal(read('#quick'), { id: 'quick', rival: null, step: null, seed: null }, '#quick');
  equal(read('quick'), { id: 'quick', rival: null, step: null, seed: null }, 'without the #');
  equal(read('#quick@120'), { id: 'quick', rival: null, step: 120, seed: null }, '#quick@120');
  equal(read('#graph-dijkstra@40'), { id: 'graph-dijkstra', rival: null, step: 40, seed: null }, 'README example');
  equal(read('#grid-bfs+grid-astar'), { id: 'grid-bfs', rival: 'grid-astar', step: null, seed: null }, 'a race');
  equal(read('#quick@120~k3f'), { id: 'quick', rival: null, step: 120, seed: 'k3f' }, 'step and seed');
  equal(read('#bubble~zz9'), { id: 'bubble', rival: null, step: null, seed: 'zz9' }, 'seed alone');
  equal(read('#bst-insert+avl-insert@7~a1'), { id: 'bst-insert', rival: 'avl-insert', step: 7, seed: 'a1' }, 'everything');

  /* ── the bug the peeling order exists for ── */
  equal(read('#bubble@40~zz9').step, 40, 'the seed must come off before the step');

  /* ── a step that is not a number is ignored, not NaN ── */
  equal(read('#quick@abc').step, null, 'non-numeric step');
  equal(read('#quick@').step, 0, 'an empty step reads as 0, as it always has');

  /* ── writing ── */
  equal(formatHash({ id: 'quick' }), 'quick', 'id only');
  equal(formatHash({ id: 'quick', seed: 'k3f' }), 'quick~k3f', 'kept-in-sync form');
  equal(formatHash({ id: 'quick', step: 0, seed: 'k3f' }), 'quick@0~k3f', 'step 0 is still a step');
  equal(formatHash({ id: 'grid-bfs', rival: 'grid-astar', step: 12, seed: 'x' }), 'grid-bfs+grid-astar@12~x', 'race link');
  equal(formatHash({ id: 'quick', rival: undefined, seed: 'k' }), 'quick~k', 'no rival');

  /* ── round trips ── */
  for (const h of ['quick', 'quick@120', 'quick@120~k3f', 'grid-bfs+grid-astar@3~q', 'bubble~zz9']) {
    check(formatHash(read(h)) === h, `"${h}" did not survive a round trip: ${formatHash(read(h))}`);
  }

  return tally();
}
