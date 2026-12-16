"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "~/components/ui/button";
import GameGrid from "~/components/game-grid";
import GameHeader from "~/components/game-header";
import GameFooter from "~/components/game-footer";
import {
  DIRECTIONS,
  MUNCHER_START,
  TROGGLE_START,
  move,
  type Position,
} from "~/lib/board-geometry";
import {
  generateGameBoard,
  checkAnswer,
  GameRule,
  type GameState,
  type Troggle,
} from "~/lib/game-logic";
import { useSaveHighScore } from "./use-save-high-score";

export default function GamePage() {
  const router = useRouter();
  const [gameState, setGameState] = useState<GameState>({
    level: 1,
    score: 0,
    lives: 3,
    rule: GameRule.MULTIPLES,
    ruleValue: 2,
    grid: [],
    muncher: MUNCHER_START,
    troggles: [],
    gameStatus: "ready", // ready, playing, paused, gameOver
  });

  useSaveHighScore(gameState.gameStatus, gameState.score);

  const startGame = useCallback(() => {
    const { grid, rule, ruleValue } = generateGameBoard(gameState.level);

    // Start with one troggle
    const initialTroggles: Troggle[] = [
      {
        id: 1,
        position: TROGGLE_START,
        type: "random",
        direction: "right",
      },
    ];

    setGameState((prev) => ({
      ...prev,
      grid,
      rule,
      ruleValue,
      muncher: MUNCHER_START,
      troggles: initialTroggles,
      gameStatus: "playing",
    }));
  }, [gameState.level]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (gameState.gameStatus !== "playing") return;

      const { muncher, grid } = gameState;
      let newPosition: Position;

      switch (e.key) {
        case "ArrowUp":
          newPosition = move(muncher, "up");
          break;
        case "ArrowDown":
          newPosition = move(muncher, "down");
          break;
        case "ArrowLeft":
          newPosition = move(muncher, "left");
          break;
        case "ArrowRight":
          newPosition = move(muncher, "right");
          break;
        case " ":
          // Munch the current cell
          const currentCell = grid[muncher.y]![muncher.x];
          if (currentCell && !currentCell.munched) {
            const isCorrect = checkAnswer(
              currentCell.value,
              gameState.rule,
              gameState.ruleValue,
            );

            const newGrid = [...grid];
            newGrid[muncher.y]![muncher.x] = {
              ...currentCell,
              munched: true,
            };

            setGameState((prev) => {
              const newLives = isCorrect ? prev.lives : prev.lives - 1;
              const newGrid2 = [...newGrid];
              const allCorrectMunched = newGrid2.every((row) =>
                row.every(
                  (cell) =>
                    !checkAnswer(cell.value, prev.rule, prev.ruleValue) ||
                    cell.munched,
                ),
              );
              return {
                ...prev,
                grid: newGrid2,
                score: isCorrect
                  ? prev.score + 10
                  : Math.max(0, prev.score - 5),
                lives: newLives,
                ...(newLives <= 0
                  ? { gameStatus: "gameOver" as const }
                  : allCorrectMunched
                    ? {
                        level: prev.level + 1,
                        gameStatus: "ready" as const,
                      }
                    : {}),
              };
            });
          }
          return;
        default:
          return;
      }

      // Check for collision with troggles
      const troggleCollision = gameState.troggles.some(
        (troggle) =>
          troggle.position.x === newPosition.x &&
          troggle.position.y === newPosition.y,
      );

      if (troggleCollision) {
        setGameState((prev) => {
          const newLives = prev.lives - 1;
          return {
            ...prev,
            lives: newLives,
            ...(newLives <= 0 ? { gameStatus: "gameOver" as const } : {}),
          };
        });
        return;
      }

      setGameState((prev) => ({
        ...prev,
        muncher: newPosition,
      }));
    },
    [gameState],
  );

  // Move troggles on interval
  useEffect(() => {
    if (gameState.gameStatus !== "playing") return;

    const moveTroggles = () => {
      setGameState((prev) => {
        const newTroggles = prev.troggles.map((troggle) => {
          // Simple random movement for now
          const randomDirection =
            DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)] ??
            "right";

          return {
            ...troggle,
            position: move(troggle.position, randomDirection),
            direction: randomDirection,
          };
        });

        // Check for collision with muncher
        const muncherCollision = newTroggles.some(
          (troggle) =>
            troggle.position.x === prev.muncher.x &&
            troggle.position.y === prev.muncher.y,
        );

        if (muncherCollision) {
          const newLives = prev.lives - 1;
          return {
            ...prev,
            troggles: newTroggles,
            lives: newLives,
            ...(newLives <= 0 ? { gameStatus: "gameOver" as const } : {}),
          };
        }

        return {
          ...prev,
          troggles: newTroggles,
        };
      });
    };

    const troggleInterval = setInterval(moveTroggles, 1000);
    return () => clearInterval(troggleInterval);
  }, [gameState.gameStatus]);

  // Add keyboard event listener
  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-blue-950 p-4 text-white">
      {gameState.gameStatus === "ready" && (
        <div className="absolute z-10 rounded-lg bg-blue-600 p-8 text-center shadow-xl">
          <h2 className="mb-4 text-2xl font-bold">Level {gameState.level}</h2>
          <Button className="h-16 w-40 text-2xl" onClick={startGame}>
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
            onClick={() => {
              setGameState({
                level: 1,
                score: 0,
                lives: 3,
                rule: GameRule.MULTIPLES,
                ruleValue: 2,
                grid: [],
                muncher: MUNCHER_START,
                troggles: [],
                gameStatus: "ready",
              });
            }}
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
