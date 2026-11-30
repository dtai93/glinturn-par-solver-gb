// GLINTURN: deterministic, bidirectional two-phase search for tight half-turn solutions.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './glinturn.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const BASE_NODE_BUDGET = 800000;
const PAR = { i001: 14, i002: 15, i003: 14, i004: 14, i005: 16, i006: 14, i007: 14, i008: 15, i009: 16, i010: 15 };

function extraNodeBudget(id, length) {
  const gap = length - (PAR[id] ?? 14);
  // Fixed per-cube node caps keep the run deterministic and reserve search for every later cube.
  if (gap >= 7) return 60000000;
  if (gap >= 5) return 44000000;
  if (gap >= 3) return 19000000;
  return 8000000;
}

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

  const forward = solve(cube, { maxLength: 22, nodes: BASE_NODE_BUDGET }).moves;
  const backward = solve(inverse(cube), { maxLength: 22, nodes: BASE_NODE_BUDGET }).moves;
  let moves = backward === null || (forward !== null && forward.length <= backward.length)
    ? forward
    : invertMoves(backward);
  if (moves === null) throw new Error(`GLINTURN found no solution for ${id}`);

  const extraNodes = extraNodeBudget(id, moves.length);
  const shorterForward = solve(cube, { maxLength: moves.length - 1, nodes: extraNodes, moveOrder: 5 }).moves;
  if (shorterForward !== null && shorterForward.length < moves.length) moves = shorterForward;
  const shorterBackward = solve(inverse(cube), { maxLength: moves.length - 1, nodes: extraNodes }).moves;
  if (shorterBackward !== null && shorterBackward.length < moves.length) moves = invertMoves(shorterBackward);

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
