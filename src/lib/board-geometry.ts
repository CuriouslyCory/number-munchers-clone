export const BOARD_COLUMNS = 6;
export const BOARD_ROWS = 5;

export interface Position {
  readonly x: number;
  readonly y: number;
}

export const MUNCHER_START: Position = {
  x: Math.floor((BOARD_COLUMNS - 1) / 2),
  y: Math.floor((BOARD_ROWS - 1) / 2),
};
export const TROGGLE_START: Position = { x: 0, y: 0 };

export const DIRECTIONS = ["up", "down", "left", "right"] as const;
export type Direction = (typeof DIRECTIONS)[number];

export function move({ x, y }: Position, direction: Direction): Position {
  switch (direction) {
    case "up":
      return { x, y: Math.max(0, y - 1) };
    case "down":
      return { x, y: Math.min(BOARD_ROWS - 1, y + 1) };
    case "left":
      return { x: Math.max(0, x - 1), y };
    case "right":
      return { x: Math.min(BOARD_COLUMNS - 1, x + 1), y };
  }
}
