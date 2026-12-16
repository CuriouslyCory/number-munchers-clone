import type { GameState } from "./game-session";

interface HighScore {
  name: string;
  score: number;
  date: string;
}

const sampleScores: HighScore[] = [
  { name: "MATH", score: 1200, date: "2023-01-15" },
  { name: "WHIZ", score: 950, date: "2023-02-10" },
  { name: "PROF", score: 800, date: "2023-03-05" },
  { name: "NERD", score: 650, date: "2023-04-20" },
  { name: "COOL", score: 500, date: "2023-05-12" },
];

const key = "numberMunchersHighScores";
type ScoreStorage = Pick<Storage, "getItem" | "setItem">;

function isValidScore(score: unknown): score is number {
  return typeof score === "number" && Number.isSafeInteger(score) && score >= 0;
}

function isHighScore(value: unknown): value is HighScore {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    value.name.trim() !== "" &&
    "score" in value &&
    isValidScore(value.score) &&
    "date" in value &&
    typeof value.date === "string" &&
    Number.isFinite(Date.parse(value.date))
  );
}

function byHighestScore(a: HighScore, b: HighScore) {
  return b.score - a.score;
}

function parseScores(raw: string | null | undefined): readonly HighScore[] {
  if (raw == null) return sampleScores;
  let rows: unknown;
  try {
    rows = JSON.parse(raw);
  } catch {
    return sampleScores;
  }
  if (!Array.isArray(rows)) return sampleScores;
  const valid = rows.filter(isHighScore);
  return rows.length > 0 && valid.length === 0 ? sampleScores : valid;
}

export function rankedScores(raw: string | null | undefined) {
  return [...parseScores(raw)].sort(byHighestScore);
}

export function createHighScores(getStorage: () => ScoreStorage) {
  function read() {
    try {
      return getStorage().getItem(key);
    } catch {
      // Only null means the key is missing. Never replace unreadable data.
      return undefined;
    }
  }

  function write(scores: HighScore[]) {
    try {
      getStorage().setItem(key, JSON.stringify(scores));
    } catch {
      // Storage may be read-only or full. Gameplay can still continue.
    }
  }

  function seed() {
    if (read() === null) write(sampleScores);
  }

  function createRecorder() {
    let recorded = false;
    return (status: GameState["gameStatus"], score: number) => {
      if (status !== "gameOver") {
        recorded = false;
        return;
      }
      if (recorded || !isValidScore(score)) return;
      recorded = true;

      const raw = read();
      if (raw === undefined) return;
      const player = {
        name: "PLAYER",
        score,
        date: new Date().toISOString().slice(0, 10),
      };
      // Stable sort keeps existing entries ahead of a new tie.
      write([...parseScores(raw), player].sort(byHighestScore));
    };
  }

  return { read, seed, createRecorder };
}

export const highScores = createHighScores(() => window.localStorage);
