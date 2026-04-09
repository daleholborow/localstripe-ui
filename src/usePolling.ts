import { onScopeDispose, ref, watch } from "vue";

/**
 * Lightweight polling helper for real-time-ish updates.
 *
 * localstripe has no event stream, so we just re-run a fetcher on an
 * interval. This is intentionally simple — for a dev tool the cost of
 * an extra HTTP round-trip every few seconds is negligible, and it
 * avoids the complexity of a WebSocket bridge or SSE polyfill.
 *
 * Behaviour:
 *  - Runs the fetcher immediately on start.
 *  - Re-runs every `intervalMs` while `enabled` is true.
 *  - Pauses automatically when the document is hidden (so a backgrounded
 *    tab doesn't keep hammering the API).
 *  - Cleans up on scope dispose so callers don't have to remember.
 *
 * Usage:
 *   const { paused, togglePaused } = usePolling(() => list.fetch(), {
 *     intervalMs: 3000,
 *   });
 */
export interface PollingOptions {
  intervalMs?: number;
  /** Reactive on/off switch — defaults to always on. */
  enabled?: () => boolean;
  /** Run the fetcher immediately when polling starts. Defaults true. */
  immediate?: boolean;
}

export function usePolling(
  fetcher: () => void | Promise<void>,
  options: PollingOptions = {}
) {
  const { intervalMs = 3000, enabled, immediate = true } = options;

  const paused = ref(false);
  const lastTick = ref<Date | null>(null);
  let timer: number | null = null;
  let inFlight = false;

  async function tick() {
    if (paused.value) return;
    if (enabled && !enabled()) return;
    if (typeof document !== "undefined" && document.hidden) return;
    if (inFlight) return; // skip overlapping ticks if the previous is slow
    inFlight = true;
    try {
      await fetcher();
      lastTick.value = new Date();
    } finally {
      inFlight = false;
    }
  }

  function start() {
    stop();
    if (immediate) void tick();
    timer = window.setInterval(tick, intervalMs);
  }

  function stop() {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  function togglePaused() {
    paused.value = !paused.value;
    if (!paused.value) void tick();
  }

  function onVisibilityChange() {
    if (!document.hidden) void tick();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  // React to enabled() changes if provided.
  if (enabled) {
    watch(enabled, (on) => {
      if (on) start();
      else stop();
    });
    if (enabled()) start();
  } else {
    start();
  }

  onScopeDispose(() => {
    stop();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
  });

  return { paused, lastTick, togglePaused, start, stop, tick };
}
