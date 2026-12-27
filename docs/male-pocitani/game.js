'use strict';

// Dítě označí pole, vyťuká číslo, totéž u druhého a po ťuknutí na = se ukáže výsledek. Místo čísel jsou v polích obrázky.

// Zvířata, ovoce a zelenina. Chybí třešně a hrozno, na jednom obrázku je jich víc a pletlo by to počítání.
const COUNTED = [
  ...PICTURE_GROUPS.animals,
  '🍎', '🍌', '🍓', '🍉', '🍍', '🍐', '🍋', '🥕', '🌽', '🥦',
];

// Nejvyšší první a druhé číslo a výsledek, aby se obrázky vešly a daly spočítat
const LIMITS = {
  '+': { first: 10, second: 10, result: 20 },
  '−': { first: 20, second: 20, result: 20 },
  '×': { first: 10, second: 10, result: 30 },
  '÷': { first: 20, second: 20, result: 20 },
};

const MAX_TILE = 110;
const MAX_FONT = 150;

const example = document.getElementById('example');
const fields = [...document.querySelectorAll('.field')];
const sign = document.getElementById('sign');
const resultBox = document.getElementById('result');
const keys = document.getElementById('keys');

let operation = OPERATIONS[0];
let picture = shuffle(COUNTED)[0];
let values = ['', '']; // napsané číslice, '' je prázdné pole
let active = 0;
let fresh = true; // další číslice začne v poli nové číslo
let result = null;

function fits(index, text) {
  if (text === '') return true;
  const limits = LIMITS[operation];
  if (Number(text) > (index === 0 ? limits.first : limits.second)) return false;
  // Druhé číslo závisí na prvním. První na druhém ne, při psaní 15 by jinak neprošla ani jednička.
  if (index === 0 || values[0] === '') return true;
  const { value } = calculate(operation, Number(values[0]), Number(text));
  return value === undefined || (value >= 0 && value <= limits.result);
}

// Po změně prvního čísla nebo operace už číslo nemusí vyhovovat
function dropUnfit() {
  for (const index of [0, 1]) {
    if (!fits(index, values[index])) values[index] = '';
  }
}

function newExample() {
  picture = shuffle(COUNTED.filter((item) => item !== picture))[0];
  values = ['', ''];
  active = 0;
  fresh = true;
  result = null;
  render();
}

function selectField(index) {
  active = index;
  fresh = true;
  dropUnfit();
  render();
}

function typed(digit) {
  return fresh || active === null || values[active] === '0' ? digit : values[active] + digit;
}

function press(digit) {
  // Po výsledku začíná číslice nový příklad
  if (active === null) {
    values = ['', ''];
    active = 0;
  }
  const text = typed(digit);
  if (!fits(active, text)) return;
  values[active] = text;
  fresh = false;
  result = null;
  render();
}

function erase() {
  if (active === null) return;
  values[active] = values[active].slice(0, -1);
  fresh = false;
  result = null;
  render();
}

function showResult() {
  dropUnfit();
  const empty = values.indexOf('');
  if (empty >= 0) {
    result = null;
    selectField(empty);
    fields[empty].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], 300);
    return;
  }
  result = calculate(operation, ...values.map(Number));
  active = null;
  render();
  animateResult(resultBox);
}

function render() {
  sign.textContent = operation;
  fields.forEach((field, index) => {
    const text = values[index];
    field.classList.toggle('active', index === active);
    field.setAttribute('aria-pressed', String(index === active));
    field.setAttribute('aria-label', `${index + 1}. číslo: ${text || 'prázdné'}`);
    show(field, text === '' ? null : { value: Number(text) });
  });
  show(resultBox, result);

  for (const key of keys.children) {
    const { digit } = key.dataset;
    if (digit) key.disabled = active !== null && !fits(active, typed(digit));
  }
}

function show(box, number) {
  if (!number) box.replaceChildren();
  else if (number.note) showText(box, number.note, 40);
  else showPictures(box, number.value, number.rest || 0);
}

// Víc než 4 obrázky jsou v řadách po 5 nebo 10, aby se dobře počítaly
function showPictures(box, count, rest) {
  const content = showText(box, count ? '' : '0', rest ? 60 : MAX_FONT);
  const { width, height } = innerSize(box);
  const gap = 4;
  const groups = [count, rest].filter((size) => size > 0);
  // Nápis zbytek (a případná nula) potřebuje také místo
  const free = height - (rest ? 34 : 0) - (rest && !count ? 72 : 0);
  let best = { tile: 0, columns: 1 };
  for (const columns of Math.max(count, rest) > 4 ? [5, 10] : [1, 2, 3, 4]) {
    const lines = groups.reduce((sum, size) => sum + Math.ceil(size / columns), 0);
    const used = Math.min(columns, Math.max(...groups, 1));
    const tile = Math.min((width - (used - 1) * gap) / used, (free - (lines - 1) * gap) / lines, MAX_TILE);
    if (tile > best.tile) best = { tile, columns: used };
  }

  const createGroup = (size) => {
    const group = document.createElement('div');
    group.className = 'pictures';
    group.style.setProperty('--tile', Math.floor(best.tile) + 'px');
    group.style.gridTemplateColumns = `repeat(${Math.min(best.columns, size)}, var(--tile))`;
    for (let i = 0; i < size; i++) {
      const item = document.createElement('span');
      item.textContent = picture;
      group.append(item);
    }
    return group;
  };
  if (count) content.append(createGroup(count));
  if (rest) {
    const label = document.createElement('div');
    label.className = 'rest';
    label.textContent = 'zbytek';
    content.append(label, createGroup(rest));
  }
}

function createKey(text, label, onPress) {
  const key = document.createElement('button');
  key.type = 'button';
  key.textContent = text;
  key.setAttribute('aria-label', label);
  key.addEventListener('click', onPress);
  keys.append(key);
  return key;
}

for (const digit of '1234567890') {
  createKey(digit, digit, () => press(digit)).dataset.digit = digit;
}
const eraseKey = createKey('', 'Smazat číslici', erase);
eraseKey.id = 'erase';
// Znak ⌫ v některých písmech chybí
eraseKey.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5H21v14H8.5L2.5 12ZM11.5 9l6 6M17.5 9l-6 6"/></svg>';

fields.forEach((field, index) => field.addEventListener('click', () => selectField(index)));
document.getElementById('equals').addEventListener('click', showResult);
document.getElementById('reset').addEventListener('click', newExample);

document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (/^[0-9]$/.test(event.key)) press(event.key);
  else if (event.key === 'Backspace') erase();
  // Enter na označeném tlačítku ho zmáčkne sám
  else if (event.key === '=' || (event.key === 'Enter' && !event.target.closest('button, a'))) showResult();
});

// Zadaná čísla po změně operace zůstanou, výsledek je potřeba znovu spočítat
setupSizes('male-pocitani-operation', OPERATIONS.map((item) => [item]), ([selected]) => {
  operation = selected;
  result = null;
  selectField(active === null ? 0 : active);
}, { container: document.getElementById('operation') });

new ResizeObserver(render).observe(example);
