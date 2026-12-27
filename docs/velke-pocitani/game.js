'use strict';

// Hra vymyslí příklad, dítě vyťuká výsledek a správný zezelená. Ťuknutí na = výsledek prozradí, nový příklad dá reset.

// Rozsah prvního a druhého čísla [od, do] podle obtížnosti. Odčítání nejde pod nulu a dělení vždy vyjde beze zbytku.
// U dělení je první rozsah výsledek a druhý dělitel, dividend omezuje max.
const LEVELS = {
  1: { '+': [[1, 9], [1, 9]], '−': [[1, 9], [1, 9]], '×': [[1, 5], [1, 5]], '÷': [[1, 9], [1, 9]], max: 9 },
  2: { '+': [[10, 20], [1, 20]], '−': [[10, 20], [1, 20]], '×': [[2, 10], [2, 10]], '÷': [[2, 10], [2, 10]], max: 100 },
  3: { '+': [[21, 100], [1, 100]], '−': [[21, 100], [1, 100]], '×': [[11, 20], [2, 10]], '÷': [[11, 20], [2, 10]], max: 200 },
};

const MAX_FONT = 220;
// Nejvyšší výsledek je 200
const MAX_DIGITS = 3;

const example = document.getElementById('example');
const fields = [...document.querySelectorAll('.field')];
const sign = document.getElementById('sign');
const resultBox = document.getElementById('result');

let level = 1;
let operation = OPERATIONS[0];
let numbers = [1, 1];
let answer = ''; // číslice napsané dítětem
let revealed = false; // výsledek ukázalo =

const random = ([from, to]) => from + Math.floor(Math.random() * (to - from + 1));

function createNumbers() {
  const [first, second] = LEVELS[level][operation].map(random);
  if (operation === '÷') return [first * second, second];
  // Větší číslo nemusí být vždy první
  if (operation !== '−') return shuffle([first, second]);
  return [first, second];
}

function allowed([first, second]) {
  if (operation === '−') return first >= second;
  if (operation === '÷') return first <= LEVELS[level].max;
  return true;
}

function newExample() {
  const previous = numbers.join();
  do numbers = createNumbers(); while (!allowed(numbers) || numbers.join() === previous);
  answer = '';
  revealed = false;
  render();
}

const solution = () => String(calculate(operation, ...numbers).value);
const isCorrect = () => !revealed && answer === solution();
// Po prozrazení začne číslice novou odpověď, za správnou už se nic nepíše
const canPress = () => revealed || (!isCorrect() && (answer === '0' || answer.length < MAX_DIGITS));

function press(digit) {
  if (!canPress()) return;
  answer = revealed || answer === '0' ? digit : answer + digit;
  revealed = false;
  render();
}

function erase() {
  answer = revealed ? '' : answer.slice(0, -1);
  revealed = false;
  render();
}

function render() {
  sign.textContent = operation;
  fields.forEach((field, index) => showText(field, numbers[index], MAX_FONT));
  const shown = revealed ? solution() : answer;
  if (shown === '') resultBox.replaceChildren();
  else showText(resultBox, shown, MAX_FONT);
  resultBox.classList.toggle('correct', isCorrect());
  resultBox.classList.toggle('active', !revealed && !isCorrect());
  enableDigits(() => canPress());
}

function showResult() {
  // Správně napsaný výsledek zůstane zelený
  if (revealed || isCorrect()) return;
  revealed = true;
  render();
  animateResult(resultBox);
}

createKeys({ press, erase, equals: showResult });
document.getElementById('reset').addEventListener('click', newExample);

setupSizes('velke-pocitani-level', Object.keys(LEVELS).map((item) => [item]), ([selected]) => {
  level = selected;
  newExample();
}, { container: document.getElementById('level') });

setupSizes('velke-pocitani-operation', OPERATIONS.map((item) => [item]), ([selected]) => {
  operation = selected;
  newExample();
}, { container: document.getElementById('operation') });

new ResizeObserver(render).observe(example);
