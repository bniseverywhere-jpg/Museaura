// Shared, scroll-driven state of the one 3D tube that travels through the whole page.
// x / y are in -1..1 viewport units, s is a scale multiplier, o is opacity from scrolling,
// intro is the load-in fade, rot is a gentle sway (radians), roll lays the tube on its side (radians).
export const tube = { x: 0, y: 0, s: 1, o: 1, intro: 0, rot: 0, roll: 0, loaded: false };
