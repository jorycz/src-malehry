'use strict';

// Vymýšlení tunelu. Směry: 0 nahoru, 1 doprava, 2 dolů, 3 doleva. Vjíždí se zleva do políčka (0, start)
// a vyjíždí doprava z políčka (width - 1, end). Dlaždice je rovná nebo zatáčka a dítě ji jen otáčí,
// cesta tedy v rovné musí pokračovat rovně a v zatáčce zahnout. Takové cesty existuje vždy právě jedna.

const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// Otevřené strany dlaždice bez otočení
const OPENINGS = { straight: [3, 1], curve: [3, 2] };

function openings(type, turns) {
  return OPENINGS[type].map((side) => (side + turns) % 4);
}

function randomInt(count) {
  return Math.floor(Math.random() * count);
}

// Najde nejvýš limit cest, které se dají z dlaždic daných typů poskládat
function findRoutes({ width, height, end, start }, types, limit = 2) {
  const routes = [];
  const used = new Set();
  const route = [];
  const goal = end * width + width - 1;

  // Cíl musí být po volných políčkách pořád dosažitelný, jinak nemá cenu pokračovat
  function reachable(from) {
    const seen = new Set([from]);
    const queue = [from];
    for (const cell of queue) {
      if (cell === goal) return true;
      const x = cell % width;
      const y = (cell - x) / width;
      for (const [dx, dy] of STEPS) {
        const next = (y + dy) * width + x + dx;
        if (x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) continue;
        if (used.has(next) || seen.has(next)) continue;
        seen.add(next);
        queue.push(next);
      }
    }
    return false;
  }

  function visit(x, y, direction) {
    if (routes.length >= limit) return;
    const cell = y * width + x;
    if (x < 0 || x >= width || y < 0 || y >= height || used.has(cell) || !reachable(cell)) return;
    used.add(cell);
    route.push(cell);
    const exits = types[cell] === 'straight' ? [direction] : [(direction + 1) % 4, (direction + 3) % 4];
    for (const exit of exits) {
      if (cell === goal && exit === 1) routes.push([...route]);
      else visit(x + STEPS[exit][0], y + STEPS[exit][1], exit);
    }
    route.pop();
    used.delete(cell);
  }

  visit(0, start, 1);
  return routes;
}

// Náhodná klikatá cesta o délce od min do max políček
function randomRoute(width, height, start, end, min, max) {
  const used = new Set();
  const route = [];
  let budget = 2000;

  function visit(x, y) {
    const cell = y * width + x;
    if (x < 0 || x >= width || y < 0 || y >= height || used.has(cell) || budget-- <= 0) return false;
    if (route.length + 1 + (width - 1 - x) + Math.abs(end - y) > max) return false;
    used.add(cell);
    route.push(cell);
    if (x === width - 1 && y === end && route.length >= min) return true;
    for (const [dx, dy] of shuffle(STEPS)) {
      if (visit(x + dx, y + dy)) return true;
    }
    route.pop();
    used.delete(cell);
    return false;
  }

  return visit(0, start) ? route : null;
}

function routeTypes(route, width) {
  return route.map((cell, i) => {
    // Před první a za poslední políčko se jede vodorovně
    const before = i ? route[i - 1] : cell - 1;
    const after = i < route.length - 1 ? route[i + 1] : cell + 1;
    return after - cell === cell - before && (Math.abs(after - cell) === width || Math.abs(after - cell) === 1)
      ? 'straight' : 'curve';
  });
}

function createPuzzle(width, height) {
  const cells = width * height;
  const min = Math.max(width + 1, Math.round(cells * .4));
  const max = Math.max(min + 2, Math.round(cells * .6));

  for (;;) {
    const puzzle = { width, height, start: randomInt(height), end: randomInt(height) };
    const route = randomRoute(width, height, puzzle.start, puzzle.end, min, max);
    if (!route) continue;

    const types = Array.from({ length: cells }, () => (Math.random() < .5 ? 'straight' : 'curve'));
    routeTypes(route, width).forEach((type, i) => { types[route[i]] = type; });

    // Dokud jde poskládat i jiná cesta, změní se jedna dlaždice, kterou vede jen ta druhá
    for (let attempt = 0; attempt < 50; attempt++) {
      const other = findRoutes(puzzle, types).find((found) => found.join() !== route.join());
      if (!other) return { ...puzzle, types, route };
      const extra = other.filter((cell) => !route.includes(cell));
      if (!extra.length) break;
      const cell = extra[randomInt(extra.length)];
      types[cell] = types[cell] === 'straight' ? 'curve' : 'straight';
    }
  }
}
