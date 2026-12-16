import { useEffect, useState } from "react";
import type { GameState } from "~/lib/game-session";
import { highScores } from "~/lib/high-scores";

export function useSaveHighScore(
  status: GameState["gameStatus"],
  score: number,
) {
  const [record] = useState(highScores.createRecorder);

  useEffect(() => {
    record(status, score);
  }, [record, status, score]);
}
