// GLINTURN: deterministic, bidirectional two-phase search for tight half-turn solutions.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './glinturn.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const NODE_BUDGET = 600000;

function inverse(cube) {
  const c = new Cube();
  for (let i = 0; i < 8; i++) {
    const piece = cube.cp[i];
    c.cp[piece] = i;
    c.co[piece] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    const piece = cube.ep[i];
    c.ep[piece] = i;
    c.eo[piece] = (2 - cube.eo[i]) % 2;
  }
  return c;
}

function invertMoves(moves) {
  return moves.slice().reverse().map((m) => (m / 3 | 0) * 3 + 2 - m % 3);
}

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  const forward = solve(cube, { maxLength: 22, nodes: NODE_BUDGET });
  const backward = solve(inverse(cube), { maxLength: 22, nodes: NODE_BUDGET });
  const moves = backward.moves === null || (forward.moves !== null && forward.moves.length <= backward.moves.length)
    ? forward.moves
    : invertMoves(backward.moves);
  if (moves === null) throw new Error(`GLINTURN found no solution for ${id}`);

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
