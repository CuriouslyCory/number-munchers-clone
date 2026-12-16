import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createHighScores, rankedScores } from "./high-scores.ts";

const key = "numberMunchersHighScores";

function memoryStorage(initial?: string) {
  const items = new Map<string, string>();
  if (initial !== undefined) items.set(key, initial);
  return {
    writes: 0,
    getItem(name: string) {
      return items.get(name) ?? null;
    },
    setItem(name: string, value: string) {
      this.writes++;
      items.set(name, value);
    },
  };
}

void test("the first visit seeds the original five scores only once", () => {
  const storage = memoryStorage();
  const scores = createHighScores(() => storage);
  scores.seed();
  scores.seed();

  assert.equal(storage.writes, 1);
  assert.deepEqual(JSON.parse(storage.getItem(key)!), [
    { name: "MATH", score: 1200, date: "2023-01-15" },
    { name: "WHIZ", score: 950, date: "2023-02-10" },
    { name: "PROF", score: 800, date: "2023-03-05" },
    { name: "NERD", score: 650, date: "2023-04-20" },
    { name: "COOL", score: 500, date: "2023-05-12" },
  ]);
  assert.deepEqual(rankedScores(scores.read()), rankedScores(null));
});

void test("existing scores rank highest first, keeping stored order for ties and skipping bad rows", () => {
  const first = { name: "ZED", score: 50, date: "2024-01-02" };
  const second = { name: "ACE", score: 50, date: "2024-01-01" };
  const last = { name: "ZERO", score: 0, date: "2023-12-31" };
  const storage = memoryStorage(
    JSON.stringify([
      last,
      first,
      null,
      {},
      { ...first, score: "80" },
      { ...first, score: -1 },
      { ...first, score: 1.5 },
      { ...first, name: " " },
      { ...first, date: 2 },
      second,
    ]),
  );
  const scores = createHighScores(() => storage);
  scores.seed();
  assert.deepEqual(rankedScores(scores.read()), [first, second, last]);
  assert.equal(storage.writes, 0);
});

void test("broken data falls back to samples, but an intentionally empty list stays empty", () => {
  for (const raw of [
    "",
    "{",
    "null",
    "{}",
    "[false]",
    '[{"name":"A","score":10,"date":"oops"}]',
  ]) {
    assert.deepEqual(rankedScores(raw), rankedScores(null));
  }
  assert.deepEqual(rankedScores("[]"), []);
});

void test("only game over records a score, once per game even on an equal-score retry", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 0, 2) });
  const storage = memoryStorage();
  const scores = createHighScores(() => storage);
  const record = scores.createRecorder();
  record("ready", 0);
  record("playing", 950);
  record("paused", 950);
  record("ready", 950);
  assert.equal(storage.writes, 0);

  record("playing", 950);
  record("gameOver", 950);
  record("gameOver", 950);
  record("gameOver", 960);
  assert.equal(storage.writes, 1);

  record("ready", 0);
  record("playing", 950);
  record("gameOver", 950);
  assert.equal(storage.writes, 2);
  const samples = rankedScores(null);
  const saved: unknown = JSON.parse(storage.getItem(key)!);
  const player = {
    name: "PLAYER",
    score: 950,
    date: "2026-01-02",
  };
  assert.deepEqual(saved, [
    ...samples.slice(0, 2),
    player,
    player,
    ...samples.slice(2),
  ]);
});

void test("denied access and read errors fall back safely without overwriting unseen scores", () => {
  function denied(): never {
    throw new Error("Storage unavailable");
  }
  const storage = { ...memoryStorage(), getItem: denied };
  for (const getStorage of [denied, () => storage]) {
    const scores = createHighScores(getStorage);
    scores.seed();
    assert.deepEqual(rankedScores(scores.read()), rankedScores(null));
    scores.createRecorder()("gameOver", 100);
  }
  assert.equal(storage.writes, 0);
});

void test("a quota error leaves existing scores readable", () => {
  const storage = memoryStorage("[]");
  storage.setItem = () => {
    throw new Error("Full");
  };
  const scores = createHighScores(() => storage);
  scores.createRecorder()("gameOver", 25);
  assert.deepEqual(rankedScores(scores.read()), []);
});

void test("a completed game keeps valid stored scores when repairing bad rows", () => {
  const previous = { name: "ACE", score: 25, date: "2024-07-01" };
  const storage = memoryStorage(JSON.stringify([null, previous]));
  const scores = createHighScores(() => storage);
  scores.createRecorder()("gameOver", 0);
  const loaded = rankedScores(scores.read());
  assert.equal(loaded.length, 2);
  assert.deepEqual(loaded[0], previous);
  assert.equal(loaded[1]?.score, 0);
});

void test("invalid final scores cannot corrupt the stored list", () => {
  const storage = memoryStorage("[]");
  const scores = createHighScores(() => storage);
  for (const score of [-1, NaN, Infinity, 2.5]) {
    scores.createRecorder()("gameOver", score);
  }
  assert.equal(storage.writes, 0);
});
