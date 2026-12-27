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
