'use strict';

// Každý obrázek je tu ve 3 až 5 velikostech. Dítě je přetáhne do řady zleva od nejmenší po největší.
// Při více obrázcích má každý svou řadu, vybere ji první zařazený kousek. Přetahování je v ../shared/drag.js

// Počet různých obrázků, první je výchozí
const COUNTS = [1, 2, 3, 4, 5];

// Velikosti obrázku na dlaždici od nejmenší podle jejich počtu, musí se na pohled jasně lišit
const SCALES = {
  3: [.42, .74, 1.2],
  4: [.38, .62, .9, 1.2],
  5: [.32, .45, .62, .86, 1.2],
};
const DEFAULT_STEPS = 4;

const MAX_TILE = 220;

const main = document.querySelector('main');
const tray = document.getElementById('tray');
const rows = document.getElementById('rows');
const win = document.getElementById('win');

let count = COUNTS[0];
let steps = DEFAULT_STEPS;
let pictures = [];
let left = 0;
let timer = null;

function newGame() {
  clearTimeout(timer);
  win.hidden = true;
  selected = null;
  pictures = pickNew(count, pictures);
  left = count * steps;

  const pieces = pictures.flatMap((picture) => SCALES[steps].map((scale, order) => createPiece(picture, scale, order)));
  let mixed = shuffle(pieces);
  // Nesmí být seřazené už na začátku
  while (mixed.every((piece, i) => piece === pieces[i])) mixed = shuffle(pieces);

  tray.replaceChildren(...mixed.map((piece) => {
    // Políčko po odebrání zůstane prázdné, aby se ostatní neposouvaly
    const cell = document.createElement('div');
    cell.append(piece);
    return cell;
  }));
  rows.replaceChildren(...pictures.map(createRow));
  layout();
}

function createPiece(picture, scale, order) {
  const piece = createPicture(picture);
  piece.dataset.picture = picture;
  piece.dataset.order = order;
  piece.style.setProperty('--scale', scale);
  piece.setAttribute('aria-label', `${picture} velikost ${order + 1}`);
  return piece;
}

function createRow() {
  const row = document.createElement('div');
  row.className = 'row';
  for (let order = 0; order < steps; order++) {
    const slot = document.createElement('div');
    slot.className = 'slot';
    const target = document.createElement('button');
    target.type = 'button';
    target.dataset.order = order;
    target.setAttribute('aria-label', `${order + 1}. místo`);
    makeTarget(target);
    slot.append(target);
    row.append(slot);
  }
  return row;
}

// Obrázky a řady dá pod sebe nebo vedle sebe podle toho, kdy vyjdou větší dlaždice
function layout() {
  const style = getComputedStyle(main);
  const pad = parseFloat(style.paddingLeft);
  const gap = parseFloat(getComputedStyle(tray).columnGap);
  const width = main.clientWidth - 2 * pad;
  const height = main.clientHeight - 2 * pad;
  const between = 2 * pad;
  const fit = (w, h) => Math.min((w - (steps - 1) * gap) / steps, (h - (count - 1) * gap) / count, MAX_TILE);
  const below = fit(width, (height - between) / 2);
  const beside = fit((width - between) / 2, height);
  main.classList.toggle('beside', beside > below);
  main.style.setProperty('--steps', steps);
  main.style.setProperty('--tile', Math.floor(Math.max(below, beside)) + 'px');
}

function accepts(piece, target) {
  if (piece.dataset.order !== target.dataset.order) return false;
  const row = target.closest('.row');
  const claimed = [...rows.children].find((item) => item.dataset.picture === piece.dataset.picture);
  return claimed ? claimed === row : !row.dataset.picture;
}

function placed(piece, target) {
  const row = target.closest('.row');
  const from = piece.getBoundingClientRect();
  row.dataset.picture = piece.dataset.picture;
  piece.style.transform = '';
  target.parentElement.append(piece);

  // Obrázek je už na novém místě, animace ho tam jen dovede z místa puštění
  const to = piece.getBoundingClientRect();
  const x = from.x + from.width / 2 - (to.x + to.width / 2);
  const y = from.y + from.height / 2 - (to.y + to.height / 2);
  piece.animate([{ transform: `translate(${x}px, ${y}px) scale(1.1)` }, { transform: 'none' }], { duration: 250, easing: 'ease-out' });

  if (row.querySelectorAll('.picture').length === steps) row.classList.add('done');
  left--;
  if (left === 0) timer = setTimeout(() => { win.hidden = false; }, 1500);
}

setupDrag({ accepts, placed });
document.getElementById('reset').addEventListener('click', newGame);
document.getElementById('again').addEventListener('click', newGame);
new ResizeObserver(layout).observe(main);

setupSizes('velikosti', COUNTS.map((item) => [item]), ([selectedCount]) => {
  count = selectedCount;
  newGame();
});

setupSizes('velikosti-steps', Object.keys(SCALES).map((item) => [Number(item)]), ([selectedSteps]) => {
  steps = selectedSteps;
  newGame();
}, { container: document.getElementById('steps'), initial: [DEFAULT_STEPS] });
