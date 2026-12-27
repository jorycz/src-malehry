'use strict';

// Tlačítko pro přepnutí na celou obrazovku vlevo nahoře. Kde to prohlížeč neumí (iPhone), se nezobrazí.
//
// Prohlížeč režim ukončí při každém přechodu na jinou stránku. Proto se na celé obrazovce další stránka otevře
// v rámu přes celou tu první (host), která v režimu zůstane. Mimo celou obrazovku fungují odkazy normálně.
(() => {
  const framed = Boolean(window.frameElement);
  const host = framed ? window.parent : window;
  const root = host.document.documentElement;
  // Starší Safari na iPadu zná jen názvy s předponou webkit
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const exit = host.document.exitFullscreen || host.document.webkitExitFullscreen;
  if (!request || !(host.document.fullscreenEnabled || host.document.webkitFullscreenEnabled)) return;

  const isFull = () => Boolean(host.document.fullscreenElement || host.document.webkitFullscreenElement);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'fullscreen';
  button.addEventListener('click', () => {
    if (isFull()) exit.call(host.document);
    else request.call(root);
  });

  function showState() {
    button.setAttribute('aria-label', isFull() ? 'Ukončit celou obrazovku' : 'Celá obrazovka');
    const corners = isFull()
      ? 'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6'
      : 'M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6';
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${corners}"/></svg>`;
  }

  const events = ['fullscreenchange', 'webkitfullscreenchange'];
  for (const name of events) host.document.addEventListener(name, showState);
  // Stránka v rámu po odchodu nesmí zůstat navázaná na host
  if (framed) {
    window.addEventListener('pagehide', () => {
      for (const name of events) host.document.removeEventListener(name, showState);
    });
  }

  function openInFrame(url) {
    const frame = document.createElement('iframe');
    frame.className = 'page';
    frame.src = url;
    // Adresa a název odpovídají zobrazené stránce, např. pro obnovení stránky
    frame.addEventListener('load', () => {
      history.replaceState(null, '', frame.contentWindow.location.href);
      document.title = frame.contentDocument.title;
      frame.focus();
    });
    document.body.replaceChildren(frame);
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || isFull() === framed) return;
    // Z disku (file:) nemá stránka k rámu přístup, tam se režim přechodem ukončí
    if (!framed && location.protocol === 'file:') return;
    event.preventDefault();
    if (framed) host.location.href = link.href;
    else openInFrame(link.href);
  });

  showState();
  document.documentElement.classList.add('has-fullscreen');
  document.body.prepend(button);
})();
