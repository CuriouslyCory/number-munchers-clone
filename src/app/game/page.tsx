"use client";

import { useEffect, useReducer } from "react";
import { useRouter } from "next/navigation";
import { Button } from "~/components/ui/button";
import GameGrid from "~/components/game-grid";
import GameHeader from "~/components/game-header";
import GameFooter from "~/components/game-footer";
import {
  gameReducer,
  newGame,
  startLevel,
  troggleTick,
  type GameAction,
} from "~/lib/game-session";
import { useSaveHighScore } from "./use-save-high-score";

const gameKeys = new Map<string, GameAction>([
  ["ArrowUp", { type: "move", direction: "up" }],
  ["ArrowDown", { type: "move", direction: "down" }],
  ["ArrowLeft", { type: "move", direction: "left" }],
  ["ArrowRight", { type: "move", direction: "right" }],
  [" ", { type: "munch" }],
]);

export default function GamePage() {
  const router = useRouter();
  const [gameState, dispatch] = useReducer(gameReducer, undefined, newGame);
  const troggleCount = gameState.troggles.length;

  useSaveHighScore(gameState.gameStatus, gameState.score);

  useEffect(() => {
    if (gameState.gameStatus !== "playing") return;

    function handleKeyDown(event: KeyboardEvent) {
      const action = gameKeys.get(event.key);
      if (!action) return;
      event.preventDefault();
      dispatch(action);
    }

    window.addEventListener("keydown", handleKeyDown);
    const timer = setInterval(() => dispatch(troggleTick(troggleCount)), 1000);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearInterval(timer);
    };
  }, [gameState.gameStatus, troggleCount]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-blue-950 p-4 text-white">
      {gameState.gameStatus === "ready" && (
        <div className="absolute z-10 rounded-lg bg-blue-600 p-8 text-center shadow-xl">
          <h2 className="mb-4 text-2xl font-bold">Level {gameState.level}</h2>
          <Button
            className="h-16 w-40 text-2xl"
            onClick={() => dispatch(startLevel(gameState.level))}
          >
            Start
          </Button>
        </div>
      )}

      {gameState.gameStatus === "gameOver" && (
        <div className="absolute z-10 rounded-lg bg-blue-600 p-8 text-center shadow-xl">
          <h2 className="mb-4 text-2xl font-bold">Game Over</h2>
          <p className="mb-4">Final Score: {gameState.score}</p>
          <Button
            className="mb-2 h-12 w-40 text-xl"
            onClick={() => router.push("/")}
          >
            Main Menu
          </Button>
          <Button
            className="h-12 w-40 text-xl"
            onClick={() => dispatch({ type: "retry" })}
          >
            Try Again
          </Button>
        </div>
      )}

      <div className="mx-auto w-full max-w-3xl">
        <GameHeader
          level={gameState.level}
          rule={gameState.rule}
          ruleValue={gameState.ruleValue}
        />

        <GameGrid
          grid={gameState.grid}
          muncher={gameState.muncher}
          troggles={gameState.troggles}
        />

        <GameFooter score={gameState.score} lives={gameState.lives} />
      </div>
    </div>
  );
}
