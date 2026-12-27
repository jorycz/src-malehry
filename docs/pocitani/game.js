'use strict';

// Dítě označí pole, vyťuká číslo, totéž u druhého a po ťuknutí na = se ukáže výsledek.

const PICTURE_MODE = '🍎';
const MODES = [PICTURE_MODE, '123'];

// V režimu obrázků nejvyšší první a druhé číslo a výsledek, aby se obrázky vešly a daly spočítat.
// V režimu čísel žádné omezení není, počítá se s BigInt.
const PICTURE_LIMITS = {
  '+': { first: 10, second: 10, result: 20 },
  '−': { first: 20, second: 20, result: 20 },
  '×': { first: 10, second: 10, result: 30 },
  '÷': { first: 20, second: 20, result: 20 },
};

const MAX_TILE = 110;
const MAX_FONT = 150;
// Pod touto velikostí se dlouhé číslo zalomí do více řádků, místo aby se dál zmenšovalo
const WRAP_FONT = 30;
const MIN_FONT = 12;

const example = document.getElementById('example');
const fields = [...document.querySelectorAll('.field')];
const sign = document.getElementById('sign');
const resultBox = document.getElementById('result');
const keys = document.getElementById('keys');

let mode = MODES[0];
let operation = '+';
let pictures = pickNew(1, []);
let values = ['', '']; // napsané číslice, '' je prázdné pole
let active = 0;
let fresh = true; // další číslice začne v poli nové číslo
let result = null;

const withPictures = () => mode === PICTURE_MODE;

function calculate(a, b) {
  if (operation === '+') return { value: a + b };
  if (operation === '−') return { value: a - b };
  if (operation === '×') return { value: a * b };
  if (b === 0n) return { note: 'Nulou dělit nejde' };
  return { value: a / b, rest: a % b };
}

function fits(index, text) {
  if (!withPictures() || text === '') return true;
  const limits = PICTURE_LIMITS[operation];
  if (BigInt(text) > (index === 0 ? limits.first : limits.second)) return false;
  // Druhé číslo závisí na prvním. První na druhém ne, při psaní 15 by jinak neprošla ani jednička.
  if (index === 0 || values[0] === '') return true;
  const { value } = calculate(BigInt(values[0]), BigInt(text));
  return value === undefined || (value >= 0n && value <= limits.result);
}

// Po změně prvního čísla, režimu nebo operace už číslo nemusí vyhovovat
function dropUnfit() {
  for (const index of [0, 1]) {
    if (!fits(index, values[index])) values[index] = '';
  }
}

function newExample() {
  pictures = pickNew(1, pictures);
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
  result = calculate(...values.map(BigInt));
  active = null;
  render();
  resultBox.firstChild.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 250, easing: 'ease-out' });
}

function render() {
  sign.textContent = operation;
  fields.forEach((field, index) => {
    const text = values[index];
    field.classList.toggle('active', index === active);
    field.setAttribute('aria-pressed', String(index === active));
    field.setAttribute('aria-label', `${index + 1}. číslo: ${text || 'prázdné'}`);
    show(field, text === '' ? null : { value: BigInt(text) });
  });
  show(resultBox, result);

  for (const key of keys.children) {
    const { digit } = key.dataset;
    if (digit) key.disabled = active !== null && !fits(active, typed(digit));
  }
}

function show(box, number) {
  if (!number) {
    box.replaceChildren();
    return;
  }
  const content = document.createElement('div');
  content.className = 'content';
  box.replaceChildren(content);
  const { value, rest, note } = number;
  if (note) {
    content.textContent = note;
    fitText(box, content, 40);
  } else if (withPictures()) {
    showPictures(box, content, Number(value), Number(rest || 0));
  } else {
    content.textContent = format(value);
    if (rest) content.append(createRest(format(rest)));
    fitText(box, content, MAX_FONT);
  }
}

// Trojice číslic odděluje obyčejná mezera, aby se dlouhé číslo zalomilo mezi nimi
const format = (value) => value.toLocaleString('cs-CZ').replace('-', '−').replace(/\s/g, ' ');

function createRest(text) {
  const rest = document.createElement('div');
  rest.className = 'rest';
  rest.textContent = 'zbytek ' + text;
  return rest;
}

function innerSize(box) {
  const style = getComputedStyle(box);
  return {
    width: box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
    height: box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom),
  };
}

// Největší písmo, se kterým se číslo vejde. Opravdu dlouhé číslo jde v poli posouvat.
function fitText(box, content, maxFont) {
  const { width, height } = innerSize(box);
  const tooBig = () => content.offsetWidth > width || content.offsetHeight > height;
  let font = maxFont;
  content.style.fontSize = font + 'px';
  while (font > WRAP_FONT && tooBig()) {
    font = Math.max(WRAP_FONT, font * .93);
    content.style.fontSize = font + 'px';
  }
  if (!tooBig()) return;
  content.classList.add('wrap');
  while (font > MIN_FONT && tooBig()) {
    font--;
    content.style.fontSize = font + 'px';
  }
}

// Víc než 4 obrázky jsou v řadách po 5 nebo 10, aby se dobře počítaly
function showPictures(box, content, count, rest) {
  if (count === 0) {
    content.textContent = '0';
    fitText(box, content, rest ? 60 : MAX_FONT);
  }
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
      const picture = document.createElement('span');
      picture.textContent = pictures[0];
      group.append(picture);
    }
    return group;
  };
  if (count) content.append(createGroup(count));
  if (rest) content.append(createRest(''), createGroup(rest));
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

// Zadaná čísla po změně zůstanou, výsledek je potřeba znovu spočítat
function changed() {
  result = null;
  if (active === null) active = 0;
  selectField(active);
}

setupSizes('pocitani-mode', MODES.map((item) => [item]), ([selected]) => {
  mode = selected;
  changed();
}, { container: document.getElementById('mode') });

setupSizes('pocitani-operation', Object.keys(PICTURE_LIMITS).map((item) => [item]), ([selected]) => {
  operation = selected;
  changed();
}, { container: document.getElementById('operation') });

new ResizeObserver(render).observe(example);
