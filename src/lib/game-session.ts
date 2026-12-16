import {
  DIRECTIONS,
  MUNCHER_START,
  TROGGLE_START,
  move,
  type Direction,
  type Position,
} from "./board-geometry.ts";
import {
  checkAnswer,
  generateGameBoard,
  ruleForLevel,
  type Cell,
  type GameRule,
} from "./game-logic.ts";

export interface Troggle {
  id: number;
  position: Position;
  type: "random";
  direction: Direction;
}

export interface GameState {
  level: number;
  score: number;
  lives: number;
  rule: GameRule;
  ruleValue: number;
  grid: Cell[][];
  muncher: Position;
  troggles: Troggle[];
  gameStatus: "ready" | "playing" | "paused" | "gameOver";
}

export type GameAction =
  | { type: "start"; level: number; grid: Cell[][] }
  | { type: "move"; direction: Direction }
  | { type: "tick"; directions: Direction[] }
  | { type: "munch" }
  | { type: "retry" };

function readyLevel(level: number, score: number, lives: number): GameState {
  return {
    level,
    score,
    lives,
    ...ruleForLevel(level),
    grid: [],
    muncher: MUNCHER_START,
    troggles: [],
    gameStatus: "ready",
  };
}

export function newGame(): GameState {
  return readyLevel(1, 0, 3);
}

// Draw once per event so replaying a queued action always yields the same state.
export function startLevel(level: number, random = Math.random): GameAction {
  return { type: "start", level, grid: generateGameBoard(level, random).grid };
}

export function troggleTick(count: number, random = Math.random): GameAction {
  const directions = Array.from(
    { length: count },
    () => DIRECTIONS[Math.floor(random() * DIRECTIONS.length)]!,
  );
  return { type: "tick", directions };
}

function loseLife(state: GameState): GameState {
  const lives = state.lives - 1;
  return { ...state, lives, gameStatus: lives === 0 ? "gameOver" : "playing" };
}

function collides(muncher: Position, troggles: Troggle[]) {
  return troggles.some(
    ({ position }) => position.x === muncher.x && position.y === muncher.y,
  );
}

function munch(state: GameState): GameState {
  const {
    muncher: { x, y },
    rule,
    ruleValue,
  } = state;
  const cell = state.grid[y]?.[x];
  if (!cell || cell.munched) return state;

  const grid = state.grid.slice();
  grid[y] = grid[y]!.slice();
  grid[y][x] = { ...cell, munched: true };

  if (!checkAnswer(cell.value, rule, ruleValue)) {
    return loseLife({ ...state, grid, score: Math.max(0, state.score - 5) });
  }

  const score = state.score + 10;
  const remaining = grid.some((row) =>
    row.some((c) => !c.munched && checkAnswer(c.value, rule, ruleValue)),
  );
  return remaining
    ? { ...state, grid, score }
    : readyLevel(state.level + 1, score, state.lives);
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  if (state.gameStatus === "gameOver") {
    return action.type === "retry" ? newGame() : state;
  }

  if (state.gameStatus === "ready") {
    if (action.type !== "start" || action.level !== state.level) return state;
    return {
      ...state,
      grid: action.grid,
      troggles: [
        { id: 1, position: TROGGLE_START, type: "random", direction: "right" },
      ],
      gameStatus: "playing",
    };
  }

  if (state.gameStatus !== "playing") return state;

  switch (action.type) {
    case "move": {
      const muncher = move(state.muncher, action.direction);
      return collides(muncher, state.troggles)
        ? loseLife(state)
        : { ...state, muncher };
    }
    case "tick": {
      const troggles = state.troggles.map((troggle, index) => {
        const direction = action.directions[index];
        if (!direction) return troggle;
        return {
          ...troggle,
          direction,
          position: move(troggle.position, direction),
        };
      });
      const next = { ...state, troggles };
      return collides(state.muncher, troggles) ? loseLife(next) : next;
    }
    case "munch":
      return munch(state);
    default:
      return state;
  }
}
