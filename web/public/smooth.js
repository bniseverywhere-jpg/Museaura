// Smooth flow: wheel and trackpad scrolling glide toward where they point (the way Lenis does it): one
// target, eased by time rather than by frame, so it feels the same on a 60 Hz or a 144 Hz screen and never
// switches between eased and native mid-gesture. Touch, the keyboard, links and the scrollbar stay native
// and take over at once. Reduced motion: off. Every scroll scene reads the real scroll position.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduce) {
  let target = scrollY, current = scrollY, set = scrollY, raf = 0, last = 0;
  const max = () => document.documentElement.scrollHeight - innerHeight;
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; current = target = scrollY; };
  const step = now => {
    if (Math.abs(scrollY - set) > 3) return stop();             // something else moved the page: let it win
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    current += (target - current) * (1 - Math.exp(-dt * 14));
    if (Math.abs(target - current) < 0.3) current = target;
    scrollTo(0, current); set = Math.round(current);
    raf = current === target ? 0 : requestAnimationFrame(step);
  };
  addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;  // pinch-zoom and sideways: native
    if (e.target.closest?.('textarea, select, [data-native-scroll]')) return;
    e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
    if (!raf) { current = target = set = scrollY; last = performance.now(); raf = requestAnimationFrame(step); }
    target = Math.max(0, Math.min(max(), target + dy));
  }, { passive: false });
  addEventListener('keydown', stop);
  addEventListener('touchstart', stop, { passive: true });
}
