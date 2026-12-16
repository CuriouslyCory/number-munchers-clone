import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BOARD_COLUMNS,
  BOARD_ROWS,
  MUNCHER_START,
  TROGGLE_START,
} from "./board-geometry.ts";
import { generateGameBoard, ruleForLevel } from "./game-logic.ts";
import {
  gameReducer,
  newGame,
  startLevel,
  troggleTick,
  type GameAction,
  type GameState,
} from "./game-session.ts";

const firstLevel = startLevel(1, () => 0);
const munch = { type: "munch" } as const;
const up = { type: "move", direction: "up" } as const;
const left = { type: "move", direction: "left" } as const;
const right = { type: "move", direction: "right" } as const;
const tickRight = { type: "tick", directions: ["right"] } satisfies GameAction;

function play(state: GameState, ...actions: GameAction[]) {
  return actions.reduce(gameReducer, state);
}

// Two correct cells, at the starting position and two steps to its right.
function playing() {
  const grid = Array.from({ length: BOARD_ROWS }, (_, y) =>
    Array.from({ length: BOARD_COLUMNS }, (_, x) => ({
      value:
        y === MUNCHER_START.y &&
        [MUNCHER_START.x, MUNCHER_START.x + 2].includes(x)
          ? 2
          : 1,
      munched: false,
    })),
  );
  return gameReducer(newGame(), { type: "start", level: 1, grid });
}

await test("starting and ticking replay the same board and moves without new draws", () => {
  const ready = newGame();
  assert.deepEqual(ready, {
    gameStatus: "ready",
    level: 1,
    score: 0,
    lives: 3,
    ...ruleForLevel(1),
    grid: [],
    muncher: MUNCHER_START,
    troggles: [],
  });

  let draws = 0;
  const random = () => {
    draws++;
    return 0.99;
  };
  const start = startLevel(1, random);
  const tick = troggleTick(1, random);
  const before = draws;
  const started = gameReducer(ready, start);
  assert.equal(started.gameStatus, "playing");
  assert.deepEqual(started.grid, generateGameBoard(1, () => 0.99).grid);
  assert.deepEqual(started.muncher, MUNCHER_START);
  assert.deepEqual(started.troggles, [
    { id: 1, position: TROGGLE_START, direction: "right", type: "random" },
  ]);

  const moved = play(started, tick, up, tick);
  assert.deepEqual(moved.troggles[0]?.position, { x: 2, y: 0 });
  assert.deepEqual(moved.muncher, { x: 2, y: 1 });
  assert.deepEqual(play(ready, start, tick, up, tick), moved);
  assert.equal(draws, before);
});

await test("a munch leaves the prior row and cell intact and cannot score twice", () => {
  const state = playing();
  const before = structuredClone(state);
  const next = gameReducer(state, munch);
  const { x, y } = MUNCHER_START;
  assert.deepEqual(state, before);
  assert.notEqual(next.grid, state.grid);
  assert.notEqual(next.grid[y], state.grid[y]);
  assert.equal(next.grid[y]?.[x]?.munched, true);
  assert.equal(next.score, 10);
  assert.equal(next.lives, 3);
  assert.equal(gameReducer(next, munch), next);

  const wrong = play(next, right, munch);
  assert.equal(wrong.score, 5);
  assert.equal(wrong.lives, 2);
  assert.equal(wrong.grid[y]?.[x + 1]?.munched, true);
  assert.equal(gameReducer(wrong, munch), wrong);
});

await test("wrong munches stop at zero points and the final life ends play", () => {
  const over = play(playing(), up, munch, right, munch, right, munch);
  assert.equal(over.score, 0);
  assert.equal(over.lives, 0);
  assert.equal(over.gameStatus, "gameOver");
  assert.equal(over.grid[1]?.[4]?.munched, true);
});

await test("moving into a troggle costs a life without entering its cell", () => {
  const adjacent = play(playing(), up, up, left);
  const hit = gameReducer(adjacent, left);
  assert.deepEqual(hit.muncher, { x: 1, y: 0 });
  assert.deepEqual(hit.troggles[0]?.position, TROGGLE_START);
  assert.equal(hit.lives, 2);
  assert.equal(hit.gameStatus, "playing");
  const over = play(hit, left, left);
  assert.equal(over.lives, 0);
  assert.equal(over.gameStatus, "gameOver");
});

await test("a troggle moves onto the latest player position even on the final life", () => {
  const adjacent = play(playing(), munch, up, up, left);
  const hit = gameReducer(adjacent, tickRight);
  assert.deepEqual(hit.troggles[0]?.position, hit.muncher);
  assert.deepEqual(adjacent.troggles[0]?.position, TROGGLE_START);
  assert.equal(hit.lives, 2);
  assert.equal(hit.score, 10);

  const over = play(hit, right, tickRight, right, tickRight);
  assert.deepEqual(over.troggles[0]?.position, { x: 3, y: 0 });
  assert.equal(over.lives, 0);
  assert.equal(over.gameStatus, "gameOver");
  assert.equal(over.score, 10);
  const retry = gameReducer(over, { type: "retry" });
  assert.deepEqual(retry, newGame());
  assert.equal(gameReducer(retry, firstLevel).gameStatus, "playing");
});

await test("the final answer prepares a clean next level with the new rule and carried progress", () => {
  const ready = play(playing(), munch, right, munch, right, munch);
  assert.deepEqual(ready, {
    ...newGame(),
    level: 2,
    ...ruleForLevel(2),
    score: 15,
    lives: 2,
  });
  assert.equal(gameReducer(ready, firstLevel), ready);
  const next = gameReducer(
    ready,
    startLevel(2, () => 0),
  );
  assert.equal(next.gameStatus, "playing");
  assert.equal(next.level, 2);
  assert.equal(next.score, 15);
  assert.equal(next.lives, 2);
  assert.deepEqual(next.grid, generateGameBoard(2, () => 0).grid);
  assert.deepEqual(next.muncher, MUNCHER_START);
  assert.deepEqual(next.troggles[0]?.position, TROGGLE_START);

  // Three is a factor of twelve but was incorrect on level one.
  assert.equal(next.grid[0]?.[2]?.value, 3);
  assert.equal(play(next, up, up, munch).score, 25);
});

await test("out-of-phase actions and queued gameplay after game over are ignored", () => {
  const ready = newGame();
  const active = playing();
  const over = play(active, up, up, left, left, left, left);
  const paused: GameState = { ...active, gameStatus: "paused" };
  for (const state of [ready, paused, over]) {
    for (const action of [munch, right, tickRight]) {
      assert.equal(gameReducer(state, action), state);
    }
  }
  for (const state of [ready, active]) {
    assert.equal(gameReducer(state, { type: "retry" }), state);
  }
  for (const state of [active, over]) {
    assert.equal(gameReducer(state, firstLevel), state);
  }
});
