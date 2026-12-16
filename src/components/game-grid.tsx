import { BOARD_COLUMNS, BOARD_ROWS, type Position } from "~/lib/board-geometry";
import type { Cell } from "~/lib/game-logic";
import type { Troggle } from "~/lib/game-session";
import MuncherCharacter from "./muncher-character";
import TroggleCharacter from "./troggle-character";

interface GameGridProps {
  grid: Cell[][];
  muncher: Position;
  troggles: Troggle[];
}

function actorPlacement({ x, y }: Position) {
  return {
    gridColumn: `${x + 1} / span 1`,
    gridRow: `${y + 1} / span 1`,
  };
}

export default function GameGrid({ grid, muncher, troggles }: GameGridProps) {
  const cells = grid.length
    ? grid.flat()
    : Array.from<undefined>({ length: BOARD_ROWS * BOARD_COLUMNS });

  return (
    <div
      className="relative grid w-full border-4 border-pink-500 bg-blue-900"
      style={{
        aspectRatio: `${BOARD_COLUMNS} / ${BOARD_ROWS}`,
        gridTemplateColumns: `repeat(${BOARD_COLUMNS}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${BOARD_ROWS}, minmax(0, 1fr))`,
      }}
    >
      {cells.map((cell, index) => (
        <div
          key={index}
          className="flex items-center justify-center border border-pink-500 font-mono text-3xl font-bold"
        >
          {cell && !cell.munched && cell.value}
        </div>
      ))}

      {grid.length > 0 && (
        <>
          <div
            className="absolute inset-0 transition duration-200"
            style={actorPlacement(muncher)}
          >
            <MuncherCharacter />
          </div>

          {troggles.map((troggle) => (
            <div
              key={troggle.id}
              className="absolute inset-0 transition duration-200"
              style={actorPlacement(troggle.position)}
            >
              <TroggleCharacter type={troggle.type} />
            </div>
          ))}
        </>
      )}
    </div>
  );
}
