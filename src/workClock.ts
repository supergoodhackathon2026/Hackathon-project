// Use active play seconds, never a timestamp saved to disk. Two open clocks
// propose overlapping absolute windows; only the first accepted window pays.
export function startWorkClock(start: number, tick: (from: number, to: number) => void) {
  let from = start;
  let last = performance.now();
  const timer = setInterval(() => {
    const now = performance.now();
    const seconds = Math.floor((now - last) / 1000);
    if (seconds < 1) return;
    last += seconds * 1000;
    // A suspended browser must not turn a long callback delay into idle income.
    const to = from + Math.min(seconds, 2);
    tick(from, to);
    from = to;
  }, 1000);
  return () => clearInterval(timer);
}
