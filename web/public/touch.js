// Things to touch:
//  the concerns   tap a concern and a short note opens under it: why it happens, what helps (one at a time)
//  the formula    tap a line and its card turns over to say what it does
document.querySelectorAll('.concerns button.cw').forEach((b, _, all) => b.addEventListener('click', () => {
  const open = b.getAttribute('aria-expanded') !== 'true';
  all.forEach(o => { o.setAttribute('aria-expanded', 'false'); document.getElementById(o.getAttribute('aria-controls')).hidden = true; });
  if (!open) return;
  const note = document.getElementById(b.getAttribute('aria-controls'));
  b.setAttribute('aria-expanded', 'true'); note.hidden = false;
  note.classList.remove('is-opening'); void note.offsetWidth; note.classList.add('is-opening');
}));

document.querySelectorAll('.answers .flip').forEach(f => f.addEventListener('click', () =>
  f.setAttribute('aria-pressed', String(f.getAttribute('aria-pressed') !== 'true'))));
