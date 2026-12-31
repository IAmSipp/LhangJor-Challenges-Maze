'use strict';
// Shared map and movement rules. No shortest-path solution is included in the public site.
const Maze = (() => {
  const map = Object.freeze([
    'S....#..a...',
    '.#...#.##...',
    '.d..#...#.#u',
    '..#..1..l..u',
    '.#..###..#.3',
    '.2.#..#...#.',
    '.#..b.##.1..',
    '..#..u#..2#.',
    '.#..###.##..',
    '.......ABE#.',
    '3l..###..#..',
    '########....'
  ]);
  const directions = Object.freeze({ U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] });
  const keyBits = Object.freeze({ a: 1, b: 2 });
  const doorBits = Object.freeze({ A: 1, B: 2 });
  const boostDirections = Object.freeze({ u: 'U', d: 'D', l: 'L', r: 'R' });
  const portals = { '1': [], '2': [], '3': [] };
  let start;
  map.forEach((row, r) => [...row].forEach((tile, c) => {
    if (tile === 'S') start = { r, c };
    if (Object.hasOwn(portals, tile)) portals[tile].push({ r, c });
  }));
  function initial() { return { ...start, keys: 0, finished: false, log: '' }; }
  function move(state, command) {
    if (state.finished || !Object.hasOwn(directions, command)) return { state, event: 'ignored' };
    const [dr, dc] = directions[command];
    let r = state.r + dr, c = state.c + dc;
    let tile = map[r]?.[c];
    if (!tile || tile === '#') return { state, event: 'blocked' };
    if (doorBits[tile] && !(state.keys & doorBits[tile])) return { state, event: 'locked', tile };
    const traversed = [tile];
    let boosted = false;
    let boostBlocked = false;
    let keys = state.keys | (keyBits[tile] || 0);
    const visitedBoosts = new Set();
    while (boostDirections[tile]) {
      const posKey = `${r},${c}`;
      if (visitedBoosts.has(posKey)) break;
      visitedBoosts.add(posKey);
      const [br, bc] = directions[boostDirections[tile]];
      const landing = map[r + br]?.[c + bc];
      if (landing && landing !== '#' && (!doorBits[landing] || (keys & doorBits[landing]))) {
        r += br; c += bc; tile = landing;
        traversed.push(tile);
        keys |= keyBits[tile] || 0;
        boosted = true;
      } else {
        boostBlocked = true;
        break;
      }
    }
    let event = keys !== state.keys ? 'key' : doorBits[tile] ? 'door' : boosted ? 'boost' : boostBlocked ? 'boost-blocked' : 'move';
    if (Object.hasOwn(portals, tile)) {
      const destination = portals[tile].find(p => p.r !== r || p.c !== c);
      ({ r, c } = destination);
      event = 'portal';
    }
    const finished = map[r][c] === 'E';
    if (finished) event = 'exit';
    return { state: { r, c, keys, finished, log: state.log + command }, event, tile, traversed, boosted, boostBlocked };
  }
  function code(state) { return state.finished ? state.log.length + '-' + state.log : null; }
  return Object.freeze({ map, initial, move, code, keyBits, doorBits, boostDirections });
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Maze;