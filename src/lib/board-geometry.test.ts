import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  BOARD_COLUMNS,
  BOARD_ROWS,
  MUNCHER_START,
  TROGGLE_START,
  move,
} from "./board-geometry.ts";

await test("the board has six columns and five rows with the original starts", () => {
  assert.equal(BOARD_COLUMNS, 6);
  assert.equal(BOARD_ROWS, 5);
  assert.deepEqual(MUNCHER_START, { x: 2, y: 2 });
  assert.deepEqual(TROGGLE_START, { x: 0, y: 0 });
});

await test("a move changes one coordinate by one cell without changing the start", () => {
  assert.deepEqual(move(MUNCHER_START, "up"), { x: 2, y: 1 });
  assert.deepEqual(move(MUNCHER_START, "down"), { x: 2, y: 3 });
  assert.deepEqual(move(MUNCHER_START, "left"), { x: 1, y: 2 });
  assert.deepEqual(move(MUNCHER_START, "right"), { x: 3, y: 2 });
  assert.deepEqual(MUNCHER_START, { x: 2, y: 2 });
});

await test("actors can reach each edge but cannot cross it", () => {
  assert.deepEqual(move({ x: 1, y: 0 }, "left"), TROGGLE_START);
  assert.deepEqual(move({ x: 0, y: 1 }, "up"), TROGGLE_START);
  assert.deepEqual(move(TROGGLE_START, "left"), TROGGLE_START);
  assert.deepEqual(move(TROGGLE_START, "up"), TROGGLE_START);

  const bottomRight = Object.freeze({ x: 5, y: 4 });
  assert.deepEqual(move({ x: 4, y: 4 }, "right"), bottomRight);
  assert.deepEqual(move({ x: 5, y: 3 }, "down"), bottomRight);
  assert.deepEqual(move(bottomRight, "right"), bottomRight);
  assert.deepEqual(move(bottomRight, "down"), bottomRight);
});
