import { BOARD_COLUMNS, BOARD_ROWS, type Position } from "./board-geometry.ts";

export type { Position } from "./board-geometry.ts";

// Declaration order is the order of play.
export const GameRule = {
  MULTIPLES: "multiples",
  FACTORS: "factors",
  PRIMES: "primes",
  LESS_THAN: "lessThan",
  GREATER_THAN: "greaterThan",
} as const;

export type GameRule = (typeof GameRule)[keyof typeof GameRule];

export interface Cell {
  value: number | string;
  munched: boolean;
}

export interface Troggle {
  id: number;
  position: Position;
  type: string;
  direction: string;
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

export function isPrime(num: number): boolean {
  if (!Number.isInteger(num) || num <= 1) return false;
  if (num <= 3) return true;
  if (num % 2 === 0 || num % 3 === 0) return false;

  let i = 5;
  while (i * i <= num) {
    if (num % i === 0 || num % (i + 2) === 0) return false;
    i += 6;
  }

  return true;
}

interface RuleDefinition {
  target: (cycle: number) => number;
  matches: (value: number, target: number) => boolean;
  prompt: (target: number) => string;
  instruction: string;
  // Some targets outgrow the ordinary board pool. Supply candidates for those rules.
  candidates?: (target: number) => number[];
}

function numbersThrough(max: number) {
  return Array.from({ length: max }, (_, index) => index + 1);
}

const rules: Record<GameRule, RuleDefinition> = {
  [GameRule.MULTIPLES]: {
    target: (cycle) => cycle * 2,
    matches: (value, target) => value % target === 0,
    prompt: (target) => `Multiples of ${target}`,
    instruction: "Eat numbers you can divide evenly by the target.",
    candidates: (target) => numbersThrough(5).map((n) => n * target),
  },
  [GameRule.FACTORS]: {
    target: (cycle) => cycle * 12,
    matches: (value, target) => target % value === 0,
    prompt: (target) => `Factors of ${target}`,
    instruction: "Eat numbers that divide evenly into the target.",
  },
  [GameRule.PRIMES]: {
    target: () => 0,
    matches: isPrime,
    prompt: () => "Prime Numbers",
    instruction:
      "Eat numbers greater than 1 whose only factors are 1 and themselves.",
  },
  [GameRule.LESS_THAN]: {
    target: (cycle) => cycle * 10,
    matches: (value, target) => value < target,
    prompt: (target) => `Less than ${target}`,
    instruction: "Eat numbers smaller than the target. Skip the target itself.",
  },
  [GameRule.GREATER_THAN]: {
    target: (cycle) => cycle * 10,
    matches: (value, target) => value > target,
    prompt: (target) => `Greater than ${target}`,
    instruction: "Eat numbers larger than the target. Skip the target itself.",
    candidates: (target) => numbersThrough(10).map((n) => target + n),
  },
};

const ruleCycle = Object.values(GameRule);

export function ruleForLevel(level: number) {
  const rule =
    ruleCycle.at((level - 1) % ruleCycle.length) ?? GameRule.MULTIPLES;
  const cycle = Math.ceil(level / ruleCycle.length);
  return { rule, ruleValue: rules[rule].target(cycle) };
}

export function rulePrompt(rule: GameRule, ruleValue: number): string {
  return rules[rule].prompt(ruleValue);
}

export const ruleInstructions = ruleCycle.map((rule) => ({
  rule,
  example: rulePrompt(rule, rules[rule].target(1)),
  instruction: rules[rule].instruction,
}));

export function checkAnswer(
  value: number | string,
  rule: GameRule,
  ruleValue: number,
): boolean {
  return typeof value === "number" && rules[rule].matches(value, ruleValue);
}

export function generateGameBoard(level: number, random = Math.random) {
  const { rule, ruleValue } = ruleForLevel(level);
  const maxNumber = Math.min(50, level * 10);
  const pool = numbersThrough(maxNumber);
  const candidates = (rules[rule].candidates?.(ruleValue) ?? pool).filter(
    (value) => checkAnswer(value, rule, ruleValue),
  );

  const randomIndex = (length: number) => Math.floor(random() * length);
  const grid: Cell[][] = Array.from({ length: BOARD_ROWS }, () =>
    Array.from({ length: BOARD_COLUMNS }, () => ({
      value: pool.length
        ? pool.splice(randomIndex(pool.length), 1)[0]!
        : randomIndex(maxNumber) + 1,
      munched: false,
    })),
  );

  const cells = grid.flat();
  const incorrect = cells.filter(
    (cell) => !checkAnswer(cell.value, rule, ruleValue),
  );
  const correctCount = cells.length - incorrect.length;
  for (let count = correctCount; count < 5; count++) {
    const [cell] = incorrect.splice(randomIndex(incorrect.length), 1);
    const answer = candidates[randomIndex(candidates.length)];
    if (!cell || answer === undefined) {
      throw new Error(
        `Cannot supply enough correct answers for level ${level}`,
      );
    }
    cell.value = answer;
  }

  return { grid, rule, ruleValue };
}
