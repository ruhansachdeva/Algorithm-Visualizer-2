/* ============================================================
   The URL hash
   ------------------------------------------------------------
   Everything needed to reproduce a view travels in the hash:

       #quick                  an algorithm
       #quick@120              ...paused at step 120
       #grid-bfs+grid-astar    a race
       #quick@120~k3f          ...on the input seed k3f made
       #quick@120~k3f=5,3,8,1  ...on values someone typed

   Kept apart from the page so the tests can check every form,
   including the old ones people have already shared.
   ============================================================ */

/**
 * @param {string} raw  the hash, with or without its leading '#'
 * @returns {{ id: string, rival: string|null, step: number|null, seed: string|null, values: string|null }}
 *          `values` is left as written; custom-input.mjs decodes it, since
 *          only it knows what a usable value is.
 */
export function parseHash(raw) {
  const full = String(raw ?? '').replace(/^#/, '');
  if (!full) return { id: '', rival: null, step: null, seed: null, values: null };

  // Peel the parts off from the end, in the order they can be separated.
  // Typed values come last of all, so they come off first. Then the seed,
  // which has to come off before the step, otherwise '#bubble@40~zz9'
  // reads its step as "40~zz9", which is not a number, and the seed
  // vanishes.
  const equals = full.indexOf('=');
  const text = equals === -1 ? full : full.slice(0, equals);
  const values = equals === -1 ? null : full.slice(equals + 1) || null;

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
    values,
  };
}

/**
 * The reverse of parseHash, without the '#'. Leave `step` out for the
 * hash the page keeps in sync, which should not change on every frame.
 */
export function formatHash({ id, rival = null, step = null, seed = null, values = null }) {
  return id
    + (rival ? `+${rival}` : '')
    + (step !== null && step !== undefined ? `@${step}` : '')
    + (seed ? `~${seed}` : '')
    + (values ? `=${values}` : '');
}
