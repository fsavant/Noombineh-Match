import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SIZE, TYPES, MOVE_LIMIT, startRound, advance, choose, findMatches, hasMove, shuffle
} from '../src/game.js';

const dead = Array.from({ length: SIZE * SIZE }, (_, i) =>
  TYPES[(Math.floor(i / SIZE) + i % SIZE) % TYPES.length]
);

function playable(board) {
  assert.equal(board.length, 49);
  assert.ok(board.every(type => TYPES.includes(type)));
  assert.equal(findMatches(board).size, 0);
  assert.equal(hasMove(board), true);
}

function firstSwap(state) {
  for (let i = 0; i < state.board.length; i++) {
    for (const step of [1, SIZE]) {
      const trial = choose(choose(state, i), i + step);
      if (trial.phase === 'swap') return trial;
    }
  }
  assert.fail('No legal swap');
}

test('Both modes start with five available shapes and a clean, playable board', () => {
  assert.deepEqual(TYPES, ['stocking', 'candyCane', 'gingerbread', 'tree', 'star']);
  for (let i = 0; i < 80; i++) {
    const state = startRound(i % 2 ? 'classic' : 'survive');
    playable(state.board);
    assert.equal(state.turns, 0);
    assert.equal(state.score, 0);
  }
});

test('No accidental row wrapping, repeated tap deselects and invalid swaps cost nothing', () => {
  const state = { ...startRound(), board: dead };
  assert.equal(choose(choose(state, 6), 7).selected, 7);
  assert.deepEqual(choose(choose(state, 5), 5), state);
  const miss = choose(choose(state, 0), 1);
  assert.equal(miss.phase, 'miss');
  assert.equal(choose(miss, 2), miss);
  assert.deepEqual(advance(miss), state);
});

test('A cross counts its shared cookie only once and a chain accumulates points before ending', () => {
  const board = dead.slice();
  for (const i of [1, 7, 8, 9, 15]) board[i] = TYPES[0];
  const matched = findMatches(board);
  assert.equal(matched.size, 5);
  const clearing = advance({ ...startRound(), board, turns: MOVE_LIMIT, phase: 'fall', score: 90 });
  assert.equal(clearing.phase, 'pop');
  assert.equal(clearing.score, 240);
  const next = advance(clearing);
  assert.equal(next.phase, 'fall');
  assert.equal(next.board.length, SIZE * SIZE);
  assert.ok(next.board.every(t => TYPES.includes(t)));
  assert.equal(advance({ ...next, board: startRound().board }).phase, 'over');
});

test('Survive keeps going beyond 35 valid turns with no manual shuffle', () => {
  const state = { ...startRound('survive'), turns: 35, score: 3150 };
  assert.equal(shuffle(state), state);
  const swapped = firstSwap(state);
  assert.equal(swapped.turns, 36);
  const pop = advance(swapped);
  assert.equal(pop.score, 3150 + 30 * swapped.matched.size);
  assert.equal(advance({ ...pop, phase: 'fall', board: state.board }).phase, 'ready');
  assert.equal(advance({ ...state, turns: 9999, phase: 'fall' }).phase, 'ready');
});

test('Dead board ends Survive immediately, Classic shuffles and preserves the score', () => {
  assert.equal(hasMove(dead), false);
  assert.equal(findMatches(dead).size, 0);
  const stuck = { ...startRound('survive'), board: dead, turns: 7, phase: 'fall', score: 840 };
  const over = advance(stuck);
  assert.equal(over.phase, 'over');
  assert.equal(over.board, dead);
  assert.equal(over.score, 840);
  assert.equal(choose(over, 1), over);
  assert.equal(shuffle(over), over);
  const automatic = advance({ ...stuck, mode: 'classic' });
  assert.equal(automatic.phase, 'shuffle');
  playable(automatic.board);
  assert.equal(automatic.score, 840);
  assert.equal(automatic.turns, 7);
  const manual = shuffle(advance(automatic));
  assert.equal(manual.phase, 'shuffle');
  playable(manual.board);
  assert.equal(manual.turns, 7);
});
