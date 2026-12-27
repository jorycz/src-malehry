'use strict';

// Po odkrytí dvou různých obrázků nejde tolik sekund odkrýt další, pak se otočí zpět. Po nalezené dvojici se nečeká.
const PAUSES = [1, 2, 3, 4];
const DEFAULT_PAUSE = 4;

// Delší a kratší strana mřížky, první je výchozí. Při lichém počtu polí je uprostřed hvězdička místo dlaždice.
const SIZES = [[5, 3], [5, 4], [6, 4], [6, 5], [8, 5], [8, 6], [9, 6], [10, 6]];

const wait = document.getElementById('wait');
const win = document.getElementById('win');

let size = null;
let pauseMs = DEFAULT_PAUSE * 1000;
let turned = [];      // dlaždice odkryté v tomto kole
let locked = false;
let pairsLeft = 0;
let timer = null;
let waitAnimation = null;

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
  const cells = shuffle([...pictures, ...pictures]).map((picture) => createCard(picture, turn));
  if (fields % 2) cells.splice(pairsLeft, 0, createMiddle());

  showBoard(size, cells);
}

function createMiddle() {
  const middle = document.createElement('div');
  middle.className = 'middle';
  middle.setAttribute('aria-hidden', 'true');
  middle.textContent = '⭐';
  return middle;
}

function turn(card) {
  if (locked || isOpen(card)) return;
  setOpen(card, true);
  turned.push(card);
  if (turned.length === 2) finishRound();
}

function finishRound() {
  const [first, second] = turned;

  if (first.dataset.picture === second.dataset.picture) {
    turned = [];
    first.classList.add('found');
    second.classList.add('found');
    pairsLeft--;
    if (pairsLeft === 0) {
      timer = setTimeout(() => { win.hidden = false; }, 1200);
    }
    return;
  }

  locked = true;
  waitAnimation = wait.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], pauseMs);
  timer = setTimeout(() => {
    for (const card of turned) setOpen(card, false);
    turned = [];
    locked = false;
  }, pauseMs);
}

document.getElementById('again').addEventListener('click', newGame);

// Rozehraná hra pokračuje, nové čekání platí od dalšího kola
setupSizes('pexeso-pause', PAUSES.map((item) => [item]), ([seconds]) => {
  pauseMs = seconds * 1000;
}, { container: document.getElementById('pause'), initial: [DEFAULT_PAUSE] });

setupSizes('pexeso', SIZES, (selected) => {
  size = selected;
  newGame();
});
