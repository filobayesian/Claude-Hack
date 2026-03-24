export const TILE_SIZE = 16;
export const OFFICE_COLS = 20;
export const OFFICE_ROWS = 12;

export const CharacterState = {
  IDLE: "idle",
  WALK: "walk",
  TYPE: "type",
  DONE: "done",
} as const;
export type CharacterState =
  (typeof CharacterState)[keyof typeof CharacterState];

export const Direction = {
  DOWN: 0,
  UP: 1,
  RIGHT: 2,
  LEFT: 3,
} as const;
export type Direction = (typeof Direction)[keyof typeof Direction];

export interface Character {
  id: string;
  name: string;
  color: string;
  palette: number;
  state: CharacterState;
  dir: Direction;
  x: number;
  y: number;
  tileCol: number;
  tileRow: number;
  targetCol: number;
  targetRow: number;
  path: Array<{ col: number; row: number }>;
  moveProgress: number;
  frame: number;
  frameTimer: number;
  statusMessage: string;
}

export interface AgentDesk {
  agentId: string;
  col: number;
  row: number;
  seatCol: number;
  seatRow: number;
  seatDir: Direction;
}

// 6 agent desks arranged in two rows of 3
export const AGENT_DESKS: AgentDesk[] = [
  { agentId: "registration", col: 3, row: 2, seatCol: 3, seatRow: 3, seatDir: Direction.UP },
  { agentId: "trustees", col: 8, row: 2, seatCol: 8, seatRow: 3, seatDir: Direction.UP },
  { agentId: "charitable-objects", col: 13, row: 2, seatCol: 13, seatRow: 3, seatDir: Direction.UP },
  { agentId: "fundraising", col: 3, row: 7, seatCol: 3, seatRow: 8, seatDir: Direction.UP },
  { agentId: "brand", col: 8, row: 7, seatCol: 8, seatRow: 8, seatDir: Direction.UP },
  { agentId: "website", col: 13, row: 7, seatCol: 13, seatRow: 8, seatDir: Direction.UP },
];

// Simple floor layout: 0 = wall, 1 = floor
export const FLOOR_MAP: number[][] = Array.from({ length: OFFICE_ROWS }, (_, r) =>
  Array.from({ length: OFFICE_COLS }, (_, c) => {
    // Border walls
    if (r === 0 || r === OFFICE_ROWS - 1 || c === 0 || c === OFFICE_COLS - 1)
      return 0;
    return 1;
  })
);
