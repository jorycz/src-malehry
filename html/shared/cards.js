'use strict';

// Společné pro hry s obrázky na otočných kartičkách. Stránka musí mít prvky #board a #sizes.

// Vybírají se náhodně. Nepřidávat obrázky, které si malé dítě splete s jiným (např. tygr a lev),
// ani úplně nová emoji, starší tablety je nezobrazí.
const PICTURES = [
  // zvířata
  '🐶', '🐱', '🐭', '🐰', '🦊', '🐻', '🐼', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🦉', '🦆', '🐴', '🦄', '🐑', '🐘',
  '🦒', '🦓', '🐪', '🐊', '🐢', '🐍', '🐙', '🦀', '🐟', '🐳', '🦔', '🦜', '🦖', '🐝', '🦋', '🐌', '🐞',
  // jídlo
  '🍎', '🍌', '🍓', '🍇', '🍉', '🍒', '🍍', '🍐', '🍋', '🥕', '🌽', '🥦', '🍄', '🥚', '🧀', '🍞', '🥐', '🥨', '🍕', '🍔',
  '🍟', '🍦', '🍩', '🍪', '🎂', '🍭', '🥛',
  // vozidla
  '🚗', '🚌', '🚒', '🚓', '🚑', '🚚', '🚜', '🚂', '🚀', '🚁', '🚲', '🛵', '⛵', '🚢',
  // příroda
  '🌻', '🌷', '🌵', '🌳', '🍀', '🌈', '🌙', '🔥', '⛄',
  // věci
  '🎈', '🏠', '🎁', '⚽', '🏀', '🧸', '🧩', '🎨', '🎸', '🥁', '🎺', '🎹', '🔔', '🔑', '🔨', '⏰', '💡', '📷', '📞', '📚',
  '👟', '🧦', '🧤', '🧢', '🎩', '👑', '👓', '☔', '🛁', '🚪', '🤖',
];

const board = document.getElementById('board');
const sizes = document.getElementById('sizes');

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function createCard(picture, onTap) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';
  card.dataset.picture = picture;
  card.innerHTML = '<span class="inner"><span class="face back"></span><span class="face front"></span></span>';
  card.querySelector('.front').textContent = picture;
  setOpen(card, false);
  // Reaguje hned na dotyk, click by se při posunutí prstu neprovedl. Click s detail 0 je z klávesnice.
  card.addEventListener('pointerdown', () => onTap(card));
  card.addEventListener('click', (event) => { if (event.detail === 0) onTap(card); });
  return card;
}

function isOpen(card) {
  return card.classList.contains('open');
}

function setOpen(card, open) {
  card.classList.toggle('open', open);
  card.setAttribute('aria-label', open ? card.dataset.picture : 'Zakrytý obrázek');
}

// size = [delší, kratší] strana mřížky
function showBoard([long, short], cells) {
  board.style.setProperty('--long', long);
  board.style.setProperty('--short', short);
  board.replaceChildren(...cells);
}

// Vytvoří tlačítka velikostí a zavolá onSelect s naposledy zvolenou, poprvé s první v seznamu
function setupSizes(game, list, onSelect) {
  const storageKey = game + '-size';

  function select(size) {
    for (const button of sizes.children) {
      button.setAttribute('aria-pressed', String(button.dataset.size === size.join('x')));
    }
    onSelect(size);
  }

  for (const size of list) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.size = size.join('x');
    button.textContent = size.join('×');
    button.addEventListener('click', () => {
      try {
        localStorage.setItem(storageKey, size.join('x'));
      } catch { /* velikost se jen nezapamatuje */ }
      select(size);
    });
    sizes.append(button);
  }

  // localStorage může být v prohlížeči zakázané, hra musí fungovat i bez něj
  let saved = null;
  try {
    saved = localStorage.getItem(storageKey);
  } catch { /* použije se výchozí velikost */ }
  select(list.find((size) => size.join('x') === saved) || list[0]);
}
