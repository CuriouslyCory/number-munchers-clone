import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkAnswer,
  GameRule,
  generateGameBoard,
  ruleForLevel,
  ruleInstructions,
  rulePrompt,
} from "./game-logic.ts";

await test("the first five prompts match the instructions and repeat with new targets", () => {
  const levels = [
    [GameRule.MULTIPLES, 2, "Multiples of 2"],
    [GameRule.FACTORS, 12, "Factors of 12"],
    [GameRule.PRIMES, 0, "Prime Numbers"],
    [GameRule.LESS_THAN, 10, "Less than 10"],
    [GameRule.GREATER_THAN, 10, "Greater than 10"],
    [GameRule.MULTIPLES, 4, "Multiples of 4"],
    [GameRule.FACTORS, 24, "Factors of 24"],
    [GameRule.PRIMES, 0, "Prime Numbers"],
    [GameRule.LESS_THAN, 20, "Less than 20"],
    [GameRule.GREATER_THAN, 20, "Greater than 20"],
  ] as const;

  levels.forEach(([rule, ruleValue, prompt], index) => {
    assert.deepEqual(ruleForLevel(index + 1), { rule, ruleValue });
    assert.equal(rulePrompt(rule, ruleValue), prompt);
  });
  assert.deepEqual(
    ruleInstructions.map(({ rule, example }) => [rule, example]),
    levels.slice(0, 5).map(([rule, , prompt]) => [rule, prompt]),
  );
});

await test("multiples and factors use opposite directions of divisibility", () => {
  assert.equal(checkAnswer(24, GameRule.MULTIPLES, 12), true);
  assert.equal(checkAnswer(6, GameRule.MULTIPLES, 12), false);
  assert.equal(checkAnswer(6, GameRule.FACTORS, 12), true);
  assert.equal(checkAnswer(24, GameRule.FACTORS, 12), false);
  assert.equal(checkAnswer(0, GameRule.FACTORS, 12), false);
  assert.equal(checkAnswer(1, GameRule.FACTORS, 12), true);
  assert.equal(checkAnswer(12, GameRule.FACTORS, 12), true);
  assert.equal(checkAnswer(12, GameRule.MULTIPLES, 12), true);
});

await test("primes include 2 and exclude fractions, 1 and composite squares", () => {
  for (const value of [-1, 0, 1, 2.5, 4, 9, 25, 49, 121]) {
    assert.equal(checkAnswer(value, GameRule.PRIMES, 0), false);
  }
  for (const value of [2, 3, 5, 7, 47, 127]) {
    assert.equal(checkAnswer(value, GameRule.PRIMES, 0), true);
  }
});

await test("comparisons exclude the target and all rules reject strings", () => {
  for (const value of [9, 10, 11]) {
    assert.equal(checkAnswer(value, GameRule.LESS_THAN, 10), value < 10);
    assert.equal(checkAnswer(value, GameRule.GREATER_THAN, 10), value > 10);
  }
  for (const rule of Object.values(GameRule)) {
    assert.equal(checkAnswer("2", rule, 2), false);
    assert.equal(checkAnswer("1 + 1", rule, 2), false);
  }
});

await test("late targets keep growing beyond the ordinary pool of 1 to 50", () => {
  assert.deepEqual(ruleForLevel(126), {
    rule: GameRule.MULTIPLES,
    ruleValue: 52,
  });
  assert.deepEqual(ruleForLevel(127), {
    rule: GameRule.FACTORS,
    ruleValue: 312,
  });
  assert.deepEqual(ruleForLevel(130), {
    rule: GameRule.GREATER_THAN,
    ruleValue: 260,
  });
});

for (const draw of [0, 0.5, 1 - Number.EPSILON]) {
  await test(`boards have five or more correct cells with random draws of ${draw}`, () => {
    for (const level of [
      1, 2, 3, 4, 5, 9, 24, 25, 26, 27, 28, 126, 127, 128, 129, 130, 1_000_002,
    ]) {
      const { grid, rule, ruleValue } = generateGameBoard(level, () => draw);
      assert.deepEqual({ rule, ruleValue }, ruleForLevel(level));
      assert.equal(grid.length, 5);
      for (const row of grid) assert.equal(row.length, 6);

      const cells = grid.flat();
      for (const cell of cells) {
        assert.equal(cell.munched, false);
        assert.ok(
          typeof cell.value === "number" &&
            Number.isInteger(cell.value) &&
            cell.value > 0,
        );
      }
      const correct = cells.filter(({ value }) =>
        checkAnswer(value, rule, ruleValue),
      );
      assert.ok(
        correct.length >= 5,
        `level ${level} has only ${correct.length} correct cells`,
      );
    }
  });
}
