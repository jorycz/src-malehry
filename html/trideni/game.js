'use strict';

// Dítě přetáhne obrázek na místo, kam patří. Jde to i ťuknutím na obrázek a potom na místo.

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
const TAP_DISTANCE = 10;    // menší pohyb prstu je ťuknutí, ne přetažení
const PLACE_MARGIN = 18;    // místo přijme obrázek i těsně vedle

const tray = document.getElementById('tray');
const places = document.getElementById('places');
const win = document.getElementById('win');

let level = null;
let left = 0;
let selected = null;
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
    .map((picture) => createPicture(picture, group)));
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
  place.addEventListener('click', () => {
    if (selected) drop(selected, place);
  });
  return place;
}

function createPicture(picture, group) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'picture';
  element.dataset.group = group;
  element.textContent = picture;

  // Každý obrázek sleduje svůj prst, druhá ruka na displeji tak přetahování nepřeruší
  let drag = null;

  element.addEventListener('pointerdown', (event) => {
    if (drag || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    element.setPointerCapture(event.pointerId);
    element.classList.add('dragged');
    element.style.transform = 'scale(1.1)';
  });

  element.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (Math.hypot(x, y) > TAP_DISTANCE) drag.moved = true;
    element.style.transform = `translate(${x}px, ${y}px) scale(1.1)`;
    drag.place = drag.moved ? findPlace(event, element) : null;
    for (const place of places.children) place.classList.toggle('over', place === drag.place);
  });

  function finish(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const { moved, place } = drag;
    drag = null;
    element.classList.remove('dragged');
    for (const other of places.children) other.classList.remove('over');
    if (event.type === 'pointerup' && !moved) select(element);
    if (event.type === 'pointerup' && place) drop(element, place);
    else element.style.transform = '';
  }
  element.addEventListener('pointerup', finish);
  element.addEventListener('pointercancel', finish);

  // Click s detail 0 je z klávesnice
  element.addEventListener('click', (event) => { if (event.detail === 0) select(element); });
  return element;
}

// Místo pod prstem, jinak pod středem obrázku
function findPlace(event, element) {
  const rect = element.getBoundingClientRect();
  const points = [[event.clientX, event.clientY], [rect.x + rect.width / 2, rect.y + rect.height / 2]];
  for (const [x, y] of points) {
    let nearest = null;
    let nearestDistance = Infinity;
    for (const place of places.children) {
      const p = place.getBoundingClientRect();
      const inside = x > p.left - PLACE_MARGIN && x < p.right + PLACE_MARGIN
        && y > p.top - PLACE_MARGIN && y < p.bottom + PLACE_MARGIN;
      const distance = Math.abs(x - (p.left + p.width / 2));
      if (inside && distance < nearestDistance) {
        nearest = place;
        nearestDistance = distance;
      }
    }
    if (nearest) return nearest;
  }
  return null;
}

function select(element) {
  const previous = selected;
  if (previous) previous.classList.remove('selected');
  selected = previous === element ? null : element;
  if (selected) selected.classList.add('selected');
}

function drop(element, place) {
  if (selected) select(selected);

  if (element.dataset.group !== place.dataset.group) {
    element.style.transform = '';
    place.animate([0, -8, 8, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), 400);
    return;
  }

  // Obrázek se zmenší do středu místa. offset* nezahrnuje transform, takže je to poloha v mřížce.
  const target = place.getBoundingClientRect();
  const x = target.x + target.width / 2 - (element.offsetLeft + element.offsetWidth / 2);
  const y = target.y + target.height / 2 - (element.offsetTop + element.offsetHeight / 2);
  element.classList.add('placed');
  element.disabled = true;
  element.style.transform = `translate(${x}px, ${y}px) scale(.2)`;
  place.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], 400);

  left--;
  if (left === 0) timer = setTimeout(() => { win.hidden = false; }, 1000);
}

document.getElementById('again').addEventListener('click', newGame);
new ResizeObserver(layout).observe(tray);

setupSizes('trideni', LEVELS.map(([count]) => [count]), ([count]) => {
  level = LEVELS.find((item) => item[0] === count);
  newGame();
});
