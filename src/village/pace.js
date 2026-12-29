/** Lets the browser draw and answer taps before the work goes on. */
const pause = () => globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise(done => setTimeout(done));

/** Cuts long work into slices: `await slice()` between its steps takes a pause whenever they have lasted longer than `limit` milliseconds. It throws once `signal` is aborted. */
export function slices(signal, limit = 9) {
  let from = performance.now();
  return async () => { if (performance.now() - from < limit) return; await pause(); signal?.throwIfAborted(); from = performance.now(); };
}
