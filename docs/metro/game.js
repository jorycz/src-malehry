'use strict';

// Dítě ťukáním otáčí dlaždice, dokud tunel nevede od metra až do stanice. Napojená část tunelu se rozsvítí.
// Vymýšlení tunelu s jedinou správnou cestou je v puzzle.js. Na výšku se celé pole překlopí, metro pak jede shora dolů.

// Delší a kratší strana pole, první je výchozí. Velikosti jako u pexesa a navíc nejmenší 3×2.
const SIZES = [[3, 2], [5, 3], [5, 4], [6, 4], [6, 5], [8, 5], [8, 6], [9, 6], [10, 6]];

// Trasy pražského metra. Zatím jen A, přibude žlutá B a červená C.
const LINES = {
  A: {
    color: '#00a562',
    stations: [
      'Nemocnice Motol', 'Petřiny', 'Nádraží Veleslavín', 'Bořislavka', 'Dejvická', 'Hradčanská', 'Malostranská',
      'Staroměstská', 'Můstek', 'Muzeum', 'Náměstí Míru', 'Jiřího z Poděbrad', 'Flora', 'Želivského', 'Strašnická',
      'Skalka', 'Depo Hostivař',
    ],
  },
};
const line = LINES.A;

// Gong před hlášením o zavírání dveří a zabrzdění po jízdě v milisekundách
const GONG = 1500;
const HALT = 1300;

// Délka jízdy v milisekundách na jedno políčko a její meze
const RIDE = { cell: 520, min: 4400, max: 13000 };

const PATHS = { straight: 'M0 50H100', curve: 'M0 50A50 50 0 0 1 50 100', end: 'M50 50H100' };

const field = document.getElementById('field');
const win = document.getElementById('win');
const station = document.getElementById('station');
const map = document.getElementById('map');
const terminus = document.getElementById('terminus');
const stops = document.getElementById('stops');
const portrait = matchMedia('(orientation: portrait)');

let size = null;
let puzzle = null;
let turns = [];       // otočení každé dlaždice, vždy jako na šířku
let tiles = [];
let depot = null;
let stop = null;
let riding = false;
let ride = null;
let timer = null;
let stop0 = readStop(); // pořadí příští stanice v trase, po dojetí se posune

function readStop() {
  try {
    return Number(localStorage.getItem('metro-station')) || 0;
  } catch {
    return 0;
  }
}

function saveStop() {
  try {
    localStorage.setItem('metro-station', stop0);
  } catch { /* jízda začne příště od začátku */ }
}

// Pořadí stanice, do které se jede, a jestli se k ní jede ve směru seznamu. Na konečné se metro otočí a jede zpět.
// Úplně první jízda je začátek trasy, ukazuje se tedy už směr, kterým se bude pokračovat.
function heading() {
  const count = line.stations.length;
  const position = stop0 % (2 * count - 2);
  return {
    index: position < count ? position : 2 * count - 2 - position,
    forward: stop0 === 0 || (position > 0 && position < count),
  };
}

function stationName() {
  return line.stations[heading().index];
}

// Linka jako v pražském metru: projetý úsek je šedý, na aktuální stanici je šipka ve směru jízdy
function drawMap() {
  const { index, forward } = heading();
  map.classList.toggle('backward', !forward);
  terminus.textContent = line.stations[forward ? line.stations.length - 1 : 0];
  stops.replaceChildren(...line.stations.map((name, i) => {
    const item = document.createElement('li');
    // Čára u stanice vede k následující v seznamu
    item.classList.toggle('done', forward ? i < index : i >= index);
    item.classList.toggle('passed', forward ? i < index : i > index);
    if (i === index) item.setAttribute('aria-current', 'location');
    item.innerHTML = '<span class="dot"></span><span class="name"></span>';
    item.lastElementChild.textContent = name;
    return item;
  }));
}

// Překlopení pole na výšku prohodí nahoru s doleva a dolů s doprava
function screenSide(side) {
  return portrait.matches ? 3 - side : side;
}

// O kolik čtvrtin otočit nakreslenou dlaždici, aby měla na displeji otevřené stejné strany jako ve hře
function screenTurns(type, turn) {
  const wanted = openings(type, turn).map(screenSide);
  return [0, 1, 2, 3].find((k) => openings(type, k).every((side) => wanted.includes(side)));
}

function tunnel(type) {
  const path = PATHS[type];
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <path class="wall" d="${path}"/><path class="inside" d="${path}"/><path class="rails" d="${path}"/><path class="gap" d="${path}"/>
  </svg>`;
}

// x je pořadí ve směru jízdy od -1 (metro) do width (stanice), y napříč
function place(element, x, y) {
  element.style.gridColumn = (portrait.matches ? y : x + 1) + 1;
  element.style.gridRow = (portrait.matches ? x + 1 : y) + 1;
}

function createEnd(image, label) {
  const end = document.createElement('div');
  end.className = 'end';
  end.setAttribute('aria-label', label);
  end.innerHTML = tunnel('end') + `<img src="${image}" alt="">`;
  return end;
}

function newGame() {
  clearTimeout(timer);
  if (ride) ride.cancel();
  ride = null;
  sound.stop();
  riding = false;
  win.hidden = true;

  const [long, short] = size;
  puzzle = createPuzzle(long, short);

  // Zamíchat tak, aby na začátku nebyla rozsvícená víc než čtvrtina cesty
  do {
    turns = puzzle.types.map(() => randomInt(4));
  } while (connected().cells.length > puzzle.route.length / 4);

  tiles = puzzle.types.map((type, cell) => createTile(type, cell));
  depot = createEnd('front.svg', 'Metro');
  stop = createEnd('station.svg', 'Stanice ' + stationName());
  field.replaceChildren(depot, ...tiles, stop);
  draw();
}

function createTile(type, cell) {
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'tile';
  tile.setAttribute('aria-label', type === 'straight' ? 'Rovný tunel' : 'Zatáčka');
  tile.innerHTML = tunnel(type);
  tile.addEventListener('pointerdown', () => rotate(cell));
  tile.addEventListener('click', (event) => { if (event.detail === 0) rotate(cell); });
  return tile;
}

// Rozmístí dlaždice podle toho, jestli je displej na šířku nebo na výšku
function draw() {
  const { width, height, start, end } = puzzle;
  const across = portrait.matches ? height : width + 2;
  const down = portrait.matches ? width + 2 : height;
  field.style.setProperty('--across', across);
  field.style.setProperty('--down', down);

  tiles.forEach((tile, cell) => {
    place(tile, cell % width, Math.floor(cell / width));
    // Bez animace, tohle není otočení dítětem
    tile.angle = 90 * screenTurns(puzzle.types[cell], turns[cell]);
    const svg = tile.firstElementChild;
    svg.style.transition = 'none';
    svg.style.transform = `rotate(${tile.angle}deg)`;
    svg.getBoundingClientRect();
    svg.style.transition = '';
  });

  place(depot, -1, start);
  place(stop, width, end);
  depot.firstElementChild.style.transform = `rotate(${portrait.matches ? 90 : 0}deg)`;
  stop.firstElementChild.style.transform = `rotate(${portrait.matches ? 270 : 180}deg)`;
  light();
}

// Kam až tunel vede od metra a jestli dojede do stanice
function connected() {
  const { width, height, start, end, types } = puzzle;
  const cells = [];
  let x = 0;
  let y = start;
  let direction = 1;
  while (x >= 0 && x < width && y >= 0 && y < height) {
    const cell = y * width + x;
    const sides = openings(types[cell], turns[cell]);
    const entry = (direction + 2) % 4;
    if (cells.includes(cell) || !sides.includes(entry)) break;
    cells.push(cell);
    direction = sides.find((side) => side !== entry);
    if (x === width - 1 && y === end && direction === 1) return { cells, done: true };
    x += STEPS[direction][0];
    y += STEPS[direction][1];
  }
  return { cells, done: false };
}

function light() {
  const { cells, done } = connected();
  tiles.forEach((tile, cell) => tile.classList.toggle('lit', cells.includes(cell)));
  stop.classList.toggle('lit', done);
  return done;
}

function rotate(cell) {
  if (riding) return;
  tapSound();
  // Na displeji vždy po směru hodinových ručiček, překlopené pole na výšku se proto ve hře točí opačně
  turns[cell] = (turns[cell] + (portrait.matches ? 3 : 1)) % 4;
  const tile = tiles[cell];
  tile.angle += 90;
  tile.firstElementChild.style.transform = `rotate(${tile.angle}deg)`;
  if (light()) {
    riding = true;
    // Nejdřív se dotočí poslední dlaždice
    timer = setTimeout(depart, 500);
  }
}

// Před odjezdem zazní gong a hlášení, metro se rozjede až po něm
function depart() {
  sound.gong();
  timer = setTimeout(() => sound.announce(drive), GONG);
}

// Body, kterými metro projede: střed depa, hrany mezi dlaždicemi, zatáčky obloukem a střed stanice
function ridePoints() {
  const box = (element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, size: rect.width };
  };
  const centers = [depot, ...connected().cells.map((cell) => tiles[cell]), stop].map(box);
  const between = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  const points = [centers[0]];
  for (let i = 1; i < centers.length - 1; i++) {
    const from = between(centers[i - 1], centers[i]);
    const to = between(centers[i], centers[i + 1]);
    const middle = centers[i];
    for (let step = 0; step <= 4; step++) {
      const t = step / 4;
      const mix = (axis) => (1 - t) ** 2 * from[axis] + 2 * t * (1 - t) * middle[axis] + t ** 2 * to[axis];
      points.push({ x: mix('x'), y: mix('y') });
    }
  }
  points.push(centers[centers.length - 1]);
  return points;
}

// Čelo metra projede celý tunel, pořád rovně, aby bylo poznat
function drive() {
  const points = ridePoints();
  const tileSize = tiles[0].getBoundingClientRect().width;
  const train = document.createElement('img');
  train.id = 'train';
  train.src = 'front.svg';
  train.alt = '';
  train.style.width = train.style.height = tileSize * .85 + 'px';
  field.append(train);
  depot.classList.add('empty');

  let length = 0;
  const distances = points.map((point, i) => {
    if (i) length += Math.hypot(point.x - points[i - 1].x, point.y - points[i - 1].y);
    return length;
  });
  const frames = points.map((point, i) => ({
    offset: distances[i] / length,
    transform: `translate(${point.x - tileSize * .425}px, ${point.y - tileSize * .425}px)`,
  }));
  const cellCount = connected().cells.length + 1;
  const duration = Math.min(RIDE.max, Math.max(RIDE.min, cellCount * RIDE.cell));
  ride = train.animate(frames, { duration, easing: 'ease-in-out', fill: 'forwards' });
  sound.ride(duration / 1000);
  ride.onfinish = () => { timer = setTimeout(arrive, HALT); };
}

function arrive() {
  station.textContent = stationName();
  drawMap();
  stop0++;
  saveStop();
  win.hidden = false;
}

// Po otočení displeje se pole překlopí. Rozjetá jízda se přeskočí na příjezd.
portrait.addEventListener('change', () => {
  const wasRiding = riding;
  clearTimeout(timer);
  if (ride) ride.cancel();
  ride = null;
  sound.stop();
  const train = document.getElementById('train');
  if (train) train.remove();
  draw();
  if (wasRiding && win.hidden) arrive();
});

document.documentElement.style.setProperty('--line', line.color);
document.getElementById('reset').addEventListener('click', newGame);
document.getElementById('again').addEventListener('click', newGame);

setupSizes('metro', SIZES, (selected) => {
  size = selected;
  newGame();
});
