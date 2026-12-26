const root = document.documentElement;
const modes = document.querySelectorAll('[data-mode]');
const range = document.querySelector('#gain');
const mesh = document.querySelector('#mesh');
const key = 'gewu-workshop-skin';

function choose(mode) {
  if (![...modes].some(button => button.dataset.mode === mode)) return;
  root.dataset.skin = mode;
  modes.forEach(button => button.setAttribute('aria-pressed', button.dataset.mode === mode));
}
try { choose(localStorage.getItem(key)); } catch { /* Storage is optional. */ }
modes.forEach(button => button.addEventListener('click', () => {
  choose(button.dataset.mode);
  try { localStorage.setItem(key, root.dataset.skin); } catch { /* Session only. */ }
}));
document.querySelector('.skins').hidden = false;

// Oblique projection. Paint the furthest bands first so the peaks occlude the grid.
const divisions = 48;
const bands = Array.from({ length: divisions }, () => {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  mesh.append(path);
  return path;
});
function draw() {
  const amplitude = range.valueAsNumber;
  root.style.setProperty('--position', (amplitude / Number(range.max) * 100) + '%');
  document.querySelector('output').value = amplitude.toFixed(2);
  const row = j => Array.from({ length: divisions + 1 }, (_, i) => {
    const u = 2 * i / divisions - 1;
    const v = 2 * j / divisions - 1;
    const z = amplitude * Math.sin(Math.PI * u) * Math.cos(Math.PI * v);
    return (300 + 171*u - 111*v).toFixed(2) + ',' + (190 + 49*u + 75*v - 62*z).toFixed(2);
  });
  let back = row(0);
  bands.forEach((band, j) => {
    const front = row(j+1);
    const lines = front.map((point, i) => 'M' + point + 'L' + back[i]).join('');
    band.setAttribute('d', 'M' + back.join(' ') + 'L' + [...front].reverse().join(' ') + 'Z' + lines);
    back = front;
  });
}
range.addEventListener('input', draw);
draw();
document.querySelector('figcaption').hidden = false;
document.querySelector('figure small').hidden = false;
