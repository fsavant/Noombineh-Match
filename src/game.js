export const SIZE = 7;
export const MOVE_LIMIT = 35;
export const TYPES = ['stocking', 'candyCane', 'gingerbread', 'tree', 'star'];
export const MODES = { classic: 'Classic', survive: 'Survive' };
export const TIMINGS = { swap: 245, miss: 380, pop: 270, fall: 730, shuffle: 530 };

export const randomCookie = () => TYPES[Math.floor(Math.random() * TYPES.length)];
const index = (row, col) => row * SIZE + col;
const col = i => i % SIZE;
const row = i => Math.floor(i / SIZE);

// Each run contributes its cells once, including intersecting lines.
export function findMatches(board) {
  const cells = new Set();
  for (let i = 0; i < board.length; i++) {
    for (const step of [1, SIZE]) {
      if ((step === 1 ? col(i) : row(i)) > SIZE - 3) continue;
      if (board[i] === board[i + step] && board[i] === board[i + 2 * step]) {
        cells.add(i).add(i + step).add(i + 2 * step);
      }
    }
  }
  return cells;
}

function exchange(board, a, b) {
  const copy = board.slice();
  [copy[a], copy[b]] = [copy[b], copy[a]];
  return copy;
}

// Called only on a settled board. Consider each adjacent pair exactly once.
export function hasMove(board) {
  for (let i = 0; i < board.length; i++) {
    for (const step of [1, SIZE]) {
      if ((step === 1 ? col(i) : row(i)) === SIZE - 1) continue;
      if (board[i] === board[i + step]) continue;
      if (findMatches(exchange(board, i, i + step)).size) return true;
    }
  }
  return false;
}

export function makeBoard() {
  // Avoid triples as we place cookies. A fallback A A B A guarantees a first move.
  for (let attempt = 0; ; attempt++) {
    const cells = attempt < 10 ? [] : [TYPES[0], TYPES[0], TYPES[1], TYPES[0]];
    for (let i = cells.length; i < SIZE * SIZE; i++) {
      const options = TYPES.filter(type =>
        !(col(i) >= 2 && type === cells[i - 1] && type === cells[i - 2]) &&
        !(row(i) >= 2 && type === cells[i - SIZE] && type === cells[i - 2 * SIZE])
      );
      cells.push(options[Math.floor(Math.random() * options.length)]);
    }
    if (hasMove(cells)) return cells;
  }
}

export function startRound(mode = 'classic') {
  return { mode, board: makeBoard(), turns: 0, score: 0, phase: 'ready', selected: null };
}

export function shuffle(state) {
  if (state.mode !== 'classic' || state.phase !== 'ready') return state;
  const board = state.board.slice();
  for (let attempt = 0; attempt < 120; attempt++) {
    for (let i = board.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [board[i], board[j]] = [board[j], board[i]];
    }
    if (!findMatches(board).size && hasMove(board)) {
      return { ...state, board, selected: null, phase: 'shuffle' };
    }
  }
  return { ...state, board: makeBoard(), selected: null, phase: 'shuffle' };
}

export function choose(state, i) {
  if (state.phase !== 'ready' || !state.board[i]) return state;
  const a = state.selected;
  if (a === i) return { ...state, selected: null };
  if (a === null || Math.abs(col(i) - col(a)) + Math.abs(row(i) - row(a)) !== 1) {
    return { ...state, selected: i };
  }

  const board = exchange(state.board, a, i);
  const matched = findMatches(board);
  const pair = { a, b: i, dx: col(i) - col(a), dy: row(i) - row(a) };
  if (!matched.size) return { ...state, selected: null, pair, phase: 'miss' };
  return {
    ...state, board, selected: null, pair, phase: 'swap', matched, turns: state.turns + 1
  };
}

function dropCookies(board, matched) {
  const next = board.slice();
  const drops = Array(board.length).fill(0);
  for (let c = 0; c < SIZE; c++) {
    let dest = SIZE - 1;
    for (let r = SIZE - 1; r >= 0; r--) {
      if (matched.has(index(r, c))) continue;
      next[index(dest, c)] = board[index(r, c)];
      drops[index(dest, c)] = dest - r;
      dest--;
    }
    const distance = dest + 1;
    for (; dest >= 0; dest--) {
      next[index(dest, c)] = randomCookie();
      drops[index(dest, c)] = distance;
    }
  }
  return { board: next, drops };
}

function pop(state, matched) {
  return { ...state, phase: 'pop', matched, score: state.score + matched.size * 30 };
}

// One transition per animation. No outstanding callback owns a previous round.
export function advance(state) {
  const { mode, board, turns, score, phase, matched } = state;
  const ready = { mode, board, turns, score, phase: 'ready', selected: null };
  switch (phase) {
    case 'swap':
      return pop(ready, matched);
    case 'pop':
      return { ...ready, ...dropCookies(board, matched), phase: 'fall' };
    case 'fall': {
      const chain = findMatches(board);
      if (chain.size) return pop(ready, chain);
      if (mode === 'classic' && turns >= MOVE_LIMIT) return { ...ready, phase: 'over' };
      if (hasMove(board)) return ready;
      // Survive ends on a dead board. Classic keeps its automatic reshuffle.
      return mode === 'survive' ? { ...ready, phase: 'over' } : shuffle(ready);
    }
    case 'miss':
    case 'shuffle':
      return ready;
    default:
      return state;
  }
}
