'use strict';

// Dítě přetáhne obrázek na místo, kam patří. Přetahování je v ../shared/drag.js

// [počet obrázků, počet míst], první je výchozí. Na každé místo patří stejně obrázků, nejvýš tolik, kolik jich má
// nejmenší skupina v PICTURE_GROUPS (7).
const LEVELS = [[6, 3], [9, 3], [12, 4], [16, 4], [20, 5], [25, 5]];

// group je skupina v PICTURE_GROUPS v ../shared/cards.js
const PLACES = [
  { group: 'animals', name: 'Zoo', image: 'zoo.svg' },
  { group: 'food', name: 'Lednice', image: 'lednice.svg' },
  { group: 'clothes', name: 'Skříň', image: 'skrin.svg' },
  { group: 'roadVehicles', name: 'Garáž', image: 'garaz.svg' },
  { group: 'toys', name: 'Hračky', image: 'hracky.svg' },
];

const MAX_TILE = 190;

const tray = document.getElementById('tray');
const places = document.getElementById('places');
const win = document.getElementById('win');

let level = null;
let left = 0;
let timer = null;

function newGame() {
  clearTimeout(timer);
  win.hidden = true;
  selected = null;

  const [count, placeCount] = level;
  left = count;
  const chosen = shuffle(PLACES).slice(0, placeCount);
  const pictures = chosen.flatMap(({ group }) => shuffle(PICTURE_GROUPS[group])
    .slice(0, count / placeCount)
    .map((picture) => {
      const element = createPicture(picture);
      element.dataset.group = group;
      return element;
    }));
  places.replaceChildren(...chosen.map(createPlace));
  tray.replaceChildren(...shuffle(pictures));
  layout();
}

// Najde počet sloupců, při kterém jsou obrázky největší
function layout() {
  const count = tray.children.length;
  if (!count) return;
  const gap = parseFloat(getComputedStyle(tray).columnGap);
  let best = { tile: 0, columns: 1 };
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const tile = Math.min(
      (tray.clientWidth - (columns - 1) * gap) / columns,
      (tray.clientHeight - (rows - 1) * gap) / rows,
      MAX_TILE,
    );
    if (tile > best.tile) best = { tile, columns };
  }
  tray.style.setProperty('--tile', Math.floor(best.tile) + 'px');
  tray.style.gridTemplateColumns = `repeat(${best.columns}, var(--tile))`;
}

function createPlace({ group, name, image }) {
  const place = document.createElement('button');
  place.type = 'button';
  place.className = 'place';
  place.dataset.group = group;
  const img = document.createElement('img');
  img.src = image;
  img.alt = '';
  place.append(img, name);
  makeTarget(place);
  return place;
}

function placed(element, place) {
  // Obrázek se zmenší do středu místa. offset* nezahrnuje transform, takže je to poloha v mřížce.
  const target = place.getBoundingClientRect();
  const x = target.x + target.width / 2 - (element.offsetLeft + element.offsetWidth / 2);
  const y = target.y + target.height / 2 - (element.offsetTop + element.offsetHeight / 2);
  element.classList.add('placed');
  element.style.transform = `translate(${x}px, ${y}px) scale(.2)`;
  place.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], 400);

  left--;
  if (left === 0) timer = setTimeout(() => { win.hidden = false; }, 1000);
}

setupDrag({
  accepts: (element, place) => element.dataset.group === place.dataset.group,
  placed,
});

document.getElementById('reset').addEventListener('click', newGame);
document.getElementById('again').addEventListener('click', newGame);
new ResizeObserver(layout).observe(tray);

setupSizes('trideni', LEVELS.map(([count]) => [count]), ([count]) => {
  level = LEVELS.find((item) => item[0] === count);
  newGame();
});
