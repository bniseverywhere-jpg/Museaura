// the light on the glass follows the cursor: each glass piece gets --mx/--my (where the cursor is, inside it)
const hosts = [...document.querySelectorAll('.hero__copy, .noise__card, .btn')];
addEventListener('pointermove', e => {
  for (const h of hosts) {
    const b = h.getBoundingClientRect();
    if (b.bottom < 0 || b.top > innerHeight) continue;
    h.style.setProperty('--mx', (e.clientX - b.left) + 'px'); h.style.setProperty('--my', (e.clientY - b.top) + 'px');
  }
}, { passive: true });
