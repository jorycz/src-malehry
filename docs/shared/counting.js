'use strict';

// Společné pro Malé a Velké počítání

const OPERATIONS = ['+', '−', '×', '÷'];

// U dělení je rest zbytek, note je text místo výsledku
function calculate(operation, a, b) {
  if (operation === '+') return { value: a + b };
  if (operation === '−') return { value: a - b };
  if (operation === '×') return { value: a * b };
  if (b === 0) return { note: 'Nulou dělit nejde' };
  return { value: Math.floor(a / b), rest: a % b };
}

function innerSize(box) {
  const style = getComputedStyle(box);
  return {
    width: box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
    height: box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom),
  };
}

// Ukáže v poli text největším písmem, se kterým se vejde
function showText(box, text, maxFont) {
  const content = document.createElement('div');
  content.className = 'content';
  content.textContent = text;
  box.replaceChildren(content);
  const { width, height } = innerSize(box);
  let font = maxFont;
  content.style.fontSize = font + 'px';
  while (font > 10 && (content.offsetWidth > width || content.offsetHeight > height)) {
    font *= .95;
    content.style.fontSize = font + 'px';
  }
  return content;
}

function animateResult(box) {
  box.firstChild.animate(
    [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
    { duration: 250, easing: 'ease-out' },
  );
}

const keys = document.getElementById('keys');

// Číslice a mazání v #keys, tlačítko #equals a totéž na klávesnici počítače
function createKeys({ press, erase, equals }) {
  const createKey = (label, onPress) => {
    const key = document.createElement('button');
    key.type = 'button';
    key.setAttribute('aria-label', label);
    key.addEventListener('click', () => {
      tapSound();
      onPress();
    });
    keys.append(key);
    return key;
  };

  for (const digit of '1234567890') {
    const key = createKey(digit, () => press(digit));
    key.dataset.digit = digit;
    key.textContent = digit;
  }
  const eraseKey = createKey('Smazat číslici', erase);
  eraseKey.id = 'erase';
  // Znak ⌫ v některých písmech chybí
  eraseKey.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5H21v14H8.5L2.5 12ZM11.5 9l6 6M17.5 9l-6 6"/></svg>';

  document.getElementById('equals').addEventListener('click', () => {
    tapSound();
    equals();
  });

  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    let action = null;
    if (/^[0-9]$/.test(event.key)) action = () => press(event.key);
    else if (event.key === 'Backspace') action = erase;
    // Enter na označeném tlačítku ho zmáčkne sám
    else if (event.key === '=' || (event.key === 'Enter' && !event.target.closest('button, a'))) action = equals;
    if (!action) return;
    tapSound();
    action();
  });
}

function enableDigits(allowed) {
  for (const key of keys.children) {
    if (key.dataset.digit) key.disabled = !allowed(key.dataset.digit);
  }
}
