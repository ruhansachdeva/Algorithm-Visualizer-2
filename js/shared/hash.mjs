/* ============================================================
   The URL hash
   ------------------------------------------------------------
   Everything needed to reproduce a view travels in the hash:

       #quick                  an algorithm
       #quick@120              ...paused at step 120
       #grid-bfs+grid-astar    a race
       #quick@120~k3f          ...on the input seed k3f made

   Kept apart from the page so the tests can check every form,
   including the old ones people have already shared.
   ============================================================ */

/**
 * @param {string} raw  the hash, with or without its leading '#'
 * @returns {{ id: string, rival: string|null, step: number|null, seed: string|null }}
 */
export function parseHash(raw) {
  const text = String(raw ?? '').replace(/^#/, '');
  if (!text) return { id: '', rival: null, step: null, seed: null };

  // Peel the parts off in the order they can be separated: the seed is
  // last, so it has to come off FIRST. Otherwise '#bubble@40~zz9' reads
  // its step as "40~zz9", which is not a number, and the seed vanishes.
  const tilde = text.indexOf('~');
  const withoutSeed = tilde === -1 ? text : text.slice(0, tilde);
  const seed = tilde === -1 ? null : text.slice(tilde + 1);

  const at = withoutSeed.indexOf('@');
  const names = at === -1 ? withoutSeed : withoutSeed.slice(0, at);
  const step = at === -1 ? null : Number(withoutSeed.slice(at + 1));

  const plus = names.indexOf('+');
  return {
    id: plus === -1 ? names : names.slice(0, plus),
    rival: plus === -1 ? null : names.slice(plus + 1),
    step: Number.isFinite(step) ? step : null,
    seed,
  };
}

/**
 * The reverse of parseHash, without the '#'. Leave `step` out for the
 * hash the page keeps in sync, which should not change on every frame.
 */
export function formatHash({ id, rival = null, step = null, seed = null }) {
  return id
    + (rival ? `+${rival}` : '')
    + (step !== null && step !== undefined ? `@${step}` : '')
    + (seed ? `~${seed}` : '');
}
