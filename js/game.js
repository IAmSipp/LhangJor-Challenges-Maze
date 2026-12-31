'use strict';
const board = document.getElementById('map');
const steps = document.getElementById('steps');
const keyStatus = document.getElementById('key-status');
const log = document.getElementById('movement-log');
const feedback = document.getElementById('game-feedback');
const result = document.getElementById('result');
const resultTitle = document.getElementById('result-title');
const answer = document.getElementById('answer-code');
const copyStatus = document.getElementById('copy-status');
const controls = [...document.querySelectorAll('[data-dir]')];
const tileTypes = {
  S: ['start','start'], E: ['exit','exit'], '#': ['wall',''], '.': ['floor',''],
  a: ['key pair-1','key'], b: ['key pair-2','key'], A: ['door pair-1','door'], B: ['door pair-2','door'],
  '1': ['portal portal-1','portal'], '2': ['portal portal-2','portal'], '3': ['portal portal-3','portal'],
  u: ['boost boost-u','boost'], d: ['boost boost-d','boost'], l: ['boost boost-l','boost'], r: ['boost boost-r','boost']
};
let state = Maze.initial();
board.style.setProperty('--columns', Maze.map[0].length);
const cells = Maze.map.map((row, r) => [...row].map((type, c) => {
  const cell = document.createElement('div');
  cell.className = 'tile ' + tileTypes[type][0];
  const symbol = document.createElement('span');
  symbol.className = 'tile-symbol' + (tileTypes[type][1] ? ' map-icon icon-' + tileTypes[type][1] : '');
  cell.append(symbol);
  cell.setAttribute('aria-hidden', 'true');
  board.append(cell);
  return { cell, symbol, r, c, type };
}));

function render() {
  cells.flat().forEach(({cell,symbol,r,c,type}) => {
    cell.classList.toggle('robot', r === state.r && c === state.c);
    cell.classList.toggle('unlocked', Boolean(Maze.doorBits[type] & state.keys));
    if (Maze.keyBits[type]) {
      const collected = Boolean(Maze.keyBits[type] & state.keys);
      cell.classList.toggle('key', !collected);
      cell.classList.toggle('floor', collected);
      symbol.hidden = collected;
    }
  });
  board.setAttribute('aria-label', `แผนที่ห้องทดลอง ${Maze.map.length} คูณ ${Maze.map[0].length} ช่อง หุ่นยนต์อยู่แถว ${state.r+1} คอลัมน์ ${state.c+1}`);
  steps.textContent = state.log.length;
  [...keyStatus.children].forEach((chip, index) => {
    const collected = Boolean(state.keys & (1 << index));
    chip.classList.toggle('collected', collected);
    chip.setAttribute('aria-label', `กุญแจ${index === 0 ? 'สีทอง' : 'สีฟ้า'} ${collected ? 'เก็บแล้ว' : 'ยังไม่ได้เก็บ'}`);
  });
  log.textContent = state.log ? [...state.log].join(' ') : '—';
  log.scrollTop = log.scrollHeight;
  controls.forEach(button => button.disabled = state.finished);
  result.hidden = !state.finished;
  if (state.finished) {
    answer.value = Maze.code(state);
  }
}
const messages = { blocked:'เดินผ่านกำแพงไม่ได้', boost:'บูสต์ +1 ช่อง', 'boost-blocked':'บูสต์ไม่ได้ มีสิ่งกีดขวาง', portal:'วาร์ปแล้ว', move:'', door:'', exit:'' };
function move(command) {
  const next = Maze.move(state, command);
  if (next.event === 'ignored') return;
  state = next.state;
  feedback.textContent = next.event === 'locked' ? 'ต้องใช้กุญแจสีเดียวกับประตู' : next.event === 'key' ? 'เก็บกุญแจแล้ว' : next.boosted && next.event === 'portal' ? 'บูสต์และวาร์ปแล้ว' : next.boosted && next.event === 'door' ? 'บูสต์ผ่านประตูแล้ว' : messages[next.event];
  render();
  if (state.finished) resultTitle.focus();
}
function restart() {
  state = Maze.initial();
  answer.value = '';
  copyStatus.textContent = '';
  feedback.textContent = '';
  render();
  document.getElementById('restart').focus({preventScroll:true});
}
controls.forEach(button => button.addEventListener('click', () => move(button.dataset.dir)));
document.getElementById('restart').addEventListener('click', restart);
document.getElementById('try-again').addEventListener('click', restart);
const keyMap = { ArrowUp:'U', ArrowDown:'D', ArrowLeft:'L', ArrowRight:'R', w:'U', a:'L', s:'D', d:'R' };
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || state.finished) return;
  const command = keyMap[event.key] || keyMap[event.key.toLowerCase()];
  if (!command) return;
  event.preventDefault();
  move(command);
});
document.getElementById('copy-code').addEventListener('click', async () => {
  if (!state.finished) return;
  try {
    if (!navigator.clipboard) throw new Error('Clipboard API unavailable');
    await navigator.clipboard.writeText(answer.value);
    copyStatus.textContent = 'คัดลอกรหัสแล้ว';
  } catch {
    answer.focus(); answer.select();
    try {
      if (document.execCommand('copy')) { copyStatus.textContent = 'คัดลอกรหัสแล้ว'; return; }
    } catch { /* Manual fallback below. */ }
    copyStatus.textContent = 'เลือกรหัสแล้ว กรุณาคัดลอกด้วยตนเอง';
  }
});
render();
