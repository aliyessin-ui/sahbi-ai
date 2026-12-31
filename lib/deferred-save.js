"use strict";
// Deferred save coalescing for NON-CRITICAL counters only (usage
// counts). Account/security/session saves stay immediate and durable
// via save(). A crash loses at most `delayMs` of counter increments —
// stated bound, acceptable for informational usage counts, never for
// credentials or sessions. flush() on shutdown closes the window.
function createDeferredSave(save, delayMs = 2000) {
  let timer = null;
  function clear() {
    if (timer) { clearTimeout(timer); timer = null; }
  }
  function schedule() {
    if (timer) return; // coalesce: one pending write covers all
    timer = setTimeout(() => { timer = null; try { save(); } catch (err) { console.error("Deferred store save failed:", err && (err.code || err.name)); } }, delayMs);
    if (timer.unref) timer.unref();
  }
  function flush() {
    if (!timer) return false;
    clear();
    save();
    return true;
  }
  return { schedule, flush, clear, pending: () => Boolean(timer) };
}
module.exports = { createDeferredSave };
