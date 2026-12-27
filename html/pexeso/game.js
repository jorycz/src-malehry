'use strict';

// Po odkrytí druhého obrázku nejde tuto dobu odkrýt další. Pak se různé obrázky otočí zpět, nalezená dvojice zůstane.
const PAUSE_MS = 4000;

// Delší a kratší strana mřížky, první je výchozí. Při lichém počtu polí je uprostřed hvězdička místo dlaždice.
const SIZES = [[5, 3], [5, 4], [6, 4], [6, 5], [8, 5]];

// Musí jich být aspoň tolik, kolik je dvojic v největší mřížce (20). Vybírají se náhodně.
const PICTURES = [
  '🐶', '🐱', '🐸', '🐷', '🐮', '🦁', '🐘', '🐟', '🦋', '🐞', '🐢', '🐔',
  '🚗', '🚂', '🚜', '🚀', '🍎', '🍌', '🍓', '🥕', '🌻', '🎈', '🏠', '🍦',
];

const board = document.getElementById('board');
const sizes = document.getElementById('sizes');
const wait = document.getElementById('wait');
const win = document.getElementById('win');

let size = loadSize();
let turned = [];      // dlaždice odkryté v tomto kole
let locked = false;
let pairsLeft = 0;
let timer = null;
let waitAnimation = null;

// localStorage může být v prohlížeči zakázané, hra musí fungovat i bez něj
function loadSize() {
  try {
    const saved = localStorage.getItem('pexeso-size');
    return SIZES.find((s) => s.join('x') === saved) || SIZES[0];
  } catch {
    return SIZES[0];
  }
}

function saveSize() {
  try {
    localStorage.setItem('pexeso-size', size.join('x'));
  } catch { /* velikost se jen nezapamatuje */ }
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function newGame() {
  clearTimeout(timer);
  if (waitAnimation) waitAnimation.cancel();
  turned = [];
  locked = false;
  win.hidden = true;

  const [long, short] = size;
  const fields = long * short;
  pairsLeft = Math.floor(fields / 2);
  const pictures = shuffle(PICTURES).slice(0, pairsLeft);
  const cells = shuffle([...pictures, ...pictures]).map(createCard);
  if (fields % 2) cells.splice(pairsLeft, 0, createMiddle());

  board.style.setProperty('--long', long);
  board.style.setProperty('--short', short);
  board.replaceChildren(...cells);

  for (const button of sizes.children) {
    button.setAttribute('aria-pressed', String(button.dataset.size === size.join('x')));
  }
}

function createCard(picture) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';
  card.dataset.picture = picture;
  card.setAttribute('aria-label', 'Zakrytý obrázek');
  card.innerHTML = '<span class="inner"><span class="face back"></span><span class="face front"></span></span>';
  card.querySelector('.front').textContent = picture;
  // Reaguje hned na dotyk, click by se při posunutí prstu neprovedl. Click s detail 0 je z klávesnice.
  card.addEventListener('pointerdown', () => turn(card));
  card.addEventListener('click', (event) => { if (event.detail === 0) turn(card); });
  return card;
}

function createMiddle() {
  const middle = document.createElement('div');
  middle.className = 'middle';
  middle.setAttribute('aria-hidden', 'true');
  middle.textContent = '⭐';
  return middle;
}

function turn(card) {
  if (locked || card.classList.contains('open')) return;
  card.classList.add('open');
  card.setAttribute('aria-label', card.dataset.picture);
  turned.push(card);
  if (turned.length === 2) finishRound();
}

function finishRound() {
  locked = true;
  const [first, second] = turned;
  const match = first.dataset.picture === second.dataset.picture;

  if (match) {
    first.classList.add('found');
    second.classList.add('found');
    pairsLeft--;
    if (pairsLeft === 0) {
      timer = setTimeout(() => { win.hidden = false; }, 1200);
      return;
    }
  }

  waitAnimation = wait.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], PAUSE_MS);
  timer = setTimeout(() => {
    if (!match) {
      for (const card of turned) {
        card.classList.remove('open');
        card.setAttribute('aria-label', 'Zakrytý obrázek');
      }
    }
    turned = [];
    locked = false;
  }, PAUSE_MS);
}

for (const s of SIZES) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.size = s.join('x');
  button.textContent = s.join('×');
  button.addEventListener('click', () => {
    size = s;
    saveSize();
    newGame();
  });
  sizes.append(button);
}

document.getElementById('again').addEventListener('click', newGame);
newGame();
