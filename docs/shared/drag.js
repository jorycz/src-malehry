'use strict';

// Přetahování obrázků na místa. Jde to i ťuknutím na obrázek a potom na místo.
// Hra zavolá jednou setupDrag, obrázky vytváří přes createPicture a z míst (tlačítek) udělá cíle přes makeTarget.

const TAP_DISTANCE = 10;     // menší pohyb prstu je ťuknutí, ne přetažení
const TARGET_MARGIN = 18;    // místo přijme obrázek i těsně vedle

let dragRules = null;
let selected = null;

// accepts(element, target) řekne, jestli tam obrázek patří, placed(element, target) ho tam umístí
function setupDrag(rules) {
  dragRules = rules;
}

function makeTarget(target) {
  target.classList.add('target');
  target.addEventListener('click', () => { if (selected) drop(selected, target); });
}

function allTargets() {
  return [...document.querySelectorAll('.target')];
}

function createPicture(picture) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'picture';
  element.textContent = picture;

  // Každý obrázek sleduje svůj prst, druhá ruka na displeji tak přetahování nepřeruší
  let drag = null;

  element.addEventListener('pointerdown', (event) => {
    if (drag || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    element.setPointerCapture(event.pointerId);
    element.classList.add('dragged');
    element.style.transform = 'scale(1.1)';
    tapSound();
  });

  element.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (Math.hypot(x, y) > TAP_DISTANCE) drag.moved = true;
    element.style.transform = `translate(${x}px, ${y}px) scale(1.1)`;
    drag.target = drag.moved ? findTarget(event, element) : null;
    for (const target of allTargets()) target.classList.toggle('over', target === drag.target);
  });

  function finish(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const { moved, target } = drag;
    drag = null;
    element.classList.remove('dragged');
    for (const other of allTargets()) other.classList.remove('over');
    if (event.type === 'pointerup' && !moved) select(element);
    if (event.type === 'pointerup' && target) drop(element, target);
    else element.style.transform = '';
  }
  element.addEventListener('pointerup', finish);
  element.addEventListener('pointercancel', finish);

  // Click s detail 0 je z klávesnice
  element.addEventListener('click', (event) => {
    if (event.detail !== 0) return;
    tapSound();
    select(element);
  });
  return element;
}

// Místo pod prstem, jinak pod středem obrázku
function findTarget(event, element) {
  const rect = element.getBoundingClientRect();
  const points = [[event.clientX, event.clientY], [rect.x + rect.width / 2, rect.y + rect.height / 2]];
  for (const [x, y] of points) {
    let nearest = null;
    let nearestDistance = Infinity;
    for (const target of allTargets()) {
      const t = target.getBoundingClientRect();
      const inside = x > t.left - TARGET_MARGIN && x < t.right + TARGET_MARGIN
        && y > t.top - TARGET_MARGIN && y < t.bottom + TARGET_MARGIN;
      const distance = Math.hypot(x - (t.left + t.width / 2), y - (t.top + t.height / 2));
      if (inside && distance < nearestDistance) {
        nearest = target;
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

function drop(element, target) {
  if (selected) select(selected);
  if (dragRules.accepts(element, target)) {
    element.disabled = true;
    tapSound();
    dragRules.placed(element, target);
    return;
  }
  // Nepatří sem: obrázek se vrátí a místo se zavrtí
  element.style.transform = '';
  target.animate([0, -8, 8, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), 400);
}
