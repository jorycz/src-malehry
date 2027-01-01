'use strict';

// Po odkrytí dvou různých obrázků nejde tolik sekund odkrýt další, pak se otočí zpět. Po nalezené dvojici se nečeká.
const PAUSES = [1, 2, 3, 4];
const DEFAULT_PAUSE = 2;

// Delší a kratší strana mřížky, první je výchozí. Při lichém počtu polí je uprostřed hvězdička místo dlaždice.
const SIZES = [[5, 3], [5, 4], [6, 4], [6, 5], [8, 5], [8, 6], [9, 6], [10, 6]];

// Barvy panáčků, jejich počet je nejvyšší počet hráčů
const PLAYER_COLORS = ['#e5533d', '#3f8fd0', '#f2b632', '#2f9e44', '#f08cc0'];

const wait = document.getElementById('wait');
const win = document.getElementById('win');
const ask = document.getElementById('ask');
const players = document.getElementById('players');
const results = document.getElementById('results');

let size = null;
let pauseMs = DEFAULT_PAUSE * 1000;
let turned = [];      // dlaždice odkryté v tomto kole
let locked = false;
let pairsLeft = 0;
let timer = null;
let waitAnimation = null;
let active = 0;           // pořadí hráče na tahu
let scores = [];          // počet nalezených dvojic každého hráče

// Nová hra začíná otázkou na počet hráčů, karty jsou pod ní už rozdané
function askPlayers() {
  scores = [];
  newGame();
  ask.hidden = false;
}

function startGame(count) {
  scores = Array(count).fill(0);
  showPlayers();
  ask.hidden = true;
}

function setActive(index) {
  active = index;
  showPlayers();
}

function showPlayers() {
  players.replaceChildren(...scores.map(createPlayer));
  [...players.children].forEach((figure, i) => figure.classList.toggle('active', i === active));
}

// Panáček s počtem bodů
function createPlayer(score, index) {
  const figure = createFigure(PLAYER_COLORS[index]);
  const points = document.createElement('span');
  points.className = 'points';
  points.textContent = score;
  figure.append(points);
  return figure;
}

// Na konci jsou body všech hráčů a korunka u toho, kdo jich má nejvíc. Při shodě ji mají všichni nejlepší.
function showResults() {
  const best = Math.max(...scores);
  results.replaceChildren(...scores.map(createPlayer));
  [...results.children].forEach((figure, i) => {
    figure.classList.toggle('winner', scores.length > 1 && scores[i] === best);
  });
  win.hidden = false;
}

function createFigure(color) {
  const figure = document.createElement('span');
  figure.className = 'figure';
  figure.style.setProperty('--player', color);
  figure.innerHTML = `<svg viewBox="0 0 100 120" aria-hidden="true">
    <path d="M50 58v26M50 62L20 78M50 62l30 16M50 84l-17 27M50 84l17 27" style="fill: none; stroke: var(--player)" stroke-width="17" stroke-linecap="round"/>
    <circle cx="50" cy="29" r="26" style="fill: var(--player)"/>
    <circle cx="41" cy="25" r="3.5" fill="#333"/><circle cx="59" cy="25" r="3.5" fill="#333"/>
    <path d="M39 36q11 11 22 0" fill="none" stroke="#333" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`;
  return figure;
}

// Rozdá karty a začne první hráč, počet hráčů zůstává
function newGame() {
  clearTimeout(timer);
  if (waitAnimation) waitAnimation.cancel();
  turned = [];
  locked = false;
  win.hidden = true;
  scores = scores.map(() => 0);
  setActive(0);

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
  tapSound();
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
    scores[active]++;
    showPlayers();
    if (pairsLeft === 0) {
      timer = setTimeout(showResults, 1200);
    }
    return;
  }

  locked = true;
  waitAnimation = wait.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], pauseMs);
  timer = setTimeout(() => {
    for (const card of turned) setOpen(card, false);
    turned = [];
    locked = false;
    // Kdo najde dvojici, hraje dál, jinak je na řadě další
    setActive((active + 1) % scores.length);
  }, pauseMs);
}

for (let count = 1; count <= PLAYER_COLORS.length; count++) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', `Počet hráčů: ${count}`);
  button.append(...PLAYER_COLORS.slice(0, count).map(createFigure));
  button.addEventListener('click', () => startGame(count));
  document.getElementById('choices').append(button);
}

document.getElementById('reset').addEventListener('click', askPlayers);
document.getElementById('again').addEventListener('click', askPlayers);

// Rozehraná hra pokračuje, nové čekání platí od dalšího kola
setupSizes('pexeso-pause', PAUSES.map((item) => [item]), ([seconds]) => {
  pauseMs = seconds * 1000;
}, { container: document.getElementById('pause'), initial: [DEFAULT_PAUSE] });

setupSizes('pexeso', SIZES, (selected) => {
  size = selected;
  newGame();
});
