'use strict';

// Všechny obrázky jsou vidět, ťuknutí obrázek schová a další ťuknutí ho zase ukáže. Dítě hádá, co se schovalo.

// Delší a kratší strana mřížky, první je výchozí
const SIZES = [[3, 2], [4, 3], [5, 3], [5, 4], [6, 4], [6, 5], [8, 5]];

let size = null;
let pictures = [];

function newGame() {
  pictures = pickNew(size[0] * size[1], pictures);
  const cards = pictures.map((picture) => createCard(picture, (card) => setOpen(card, !isOpen(card))));
  for (const card of cards) setOpen(card, true);
  showBoard(size, cards);
}

document.getElementById('reset').addEventListener('click', newGame);

setupSizes('schovavana', SIZES, (selected) => {
  size = selected;
  newGame();
});
