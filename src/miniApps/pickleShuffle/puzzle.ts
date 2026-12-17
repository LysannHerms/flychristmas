export const SIZE = 5;
export const EMPTY = SIZE * SIZE - 1;
export const GOAL = Array.from({ length: EMPTY + 1 }, (_, i) => i);

export function distance(a: number, b: number) {
  return Math.abs(a % SIZE - b % SIZE)
    + Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE));
}

export function swap(board: number[], a: number, b: number) {
  const next = board.slice();
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

function neighbors(at: number) {
  return [at - SIZE, at + SIZE, at - 1, at + 1].filter(
    i => i >= 0 && i <= EMPTY && distance(i, at) === 1,
  );
}

// Jede Runde lässt sich durch Umkehren der Mischzüge lösen.
// Die Summe der Distanzen ist eine Untergrenze für die nötigen Züge.
export function shuffle(previous?: number[]) {
  for (let attempt = 0; attempt < 50; attempt++) {
    let board = GOAL;
    let hole = EMPTY;
    let last = -1;
    for (let step = 0; step < 30; step++) {
      const choices = neighbors(hole).filter(i => i !== last);
      const next = choices[Math.floor(Math.random() * choices.length)];
      board = swap(board, hole, next);
      last = hole;
      hole = next;
    }

    const sum = board.reduce((n, tile, i) =>
      tile === EMPTY ? n : n + distance(tile, i), 0);
    const misplaced = board.filter((tile, i) => tile !== EMPTY && tile !== i).length;
    if (sum >= 22 && misplaced >= 14 && board.some((tile, i) => tile !== previous?.[i])) {
      return board;
    }
  }

  // Zwei gespiegelte Spiralen als Reserve, auch bei konstanter Zufallsquelle.
  const path = [23,22,21,20,15,10,5,0,1,2,3,4,9,14,19,18,17,16,11,6,7,8,13,12];
  const spiral = (route: number[]) =>
    route.reduce((board, i) => swap(board, board.indexOf(EMPTY), i), GOAL);
  const a = spiral(path);
  return a.some((tile, i) => tile !== previous?.[i])
    ? a
    : spiral(path.map(i => (i % SIZE) * SIZE + Math.floor(i / SIZE)));
}

export interface Game {
  start: number[];
  board: number[];
  history: number[];
}

export function newGame(previous?: number[]): Game {
  const start = shuffle(previous);
  return { start, board: start, history: [] };
}

export function isSolved(board: number[]) {
  return board.every((tile, i) => tile === i);
}

export function move(game: Game, tile: number): Game {
  const { board, history } = game;
  const hole = board.indexOf(EMPTY);
  const at = board.indexOf(tile);
  if (at < 0 || distance(at, hole) !== 1 || isSolved(board)) return game;
  return { ...game, board: swap(board, hole, at), history: [...history, hole] };
}

export function undo(game: Game): Game {
  const last = game.history.at(-1);
  if (last === undefined) return game;
  return {
    ...game,
    board: swap(game.board, game.board.indexOf(EMPTY), last),
    history: game.history.slice(0, -1),
  };
}

export function reset(game: Game): Game {
  return { ...game, board: game.start, history: [] };
}
