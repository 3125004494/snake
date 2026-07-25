export interface Cell {
  x: number;
  y: number;
}

export type Direction = "up" | "down" | "left" | "right";
export type FoodKind = "normal" | "special";
export type GameStatus = "running" | "paused" | "gameover";

export interface Food {
  cell: Cell;
  kind: FoodKind;
  expiresAt?: number;
}

export type InputAction =
  | { type: "turn"; direction: Direction }
  | { type: "toggle-pause" };

export type GameEvent =
  | { type: "moved" }
  | { type: "ate-normal"; points: number; combo: number }
  | { type: "ate-special"; points: number }
  | { type: "special-spawned" }
  | { type: "special-expired" }
  | { type: "obstacles-added"; count: number }
  | { type: "paused" }
  | { type: "resumed" }
  | { type: "gameover"; reason: "wall" | "self" | "obstacle" };

export interface GameConfig {
  columns: number;
  rows: number;
  initialLength: number;
  initialTickMs: number;
  minTickMs: number;
  speedStepMs: number;
  foodsPerSpeedStep: number;
  foodsPerObstacleStep: number;
  obstaclesPerStep: number;
  maxObstacles: number;
  foodsPerSpecial: number;
  specialLifetimeMs: number;
  comboWindowMs: number;
  maxCombo: number;
  specialSlowMs: number;
  specialSlowBonusMs: number;
}

export interface GameState {
  snake: Cell[];
  direction: Direction;
  inputQueue: Direction[];
  normalFood: Food;
  specialFood: Food | null;
  obstacles: Cell[];
  score: number;
  combo: number;
  normalFoodsEaten: number;
  lastNormalEatAt: number | null;
  slowUntil: number;
  status: GameStatus;
  pausedAt: number | null;
  nextMoveAt: number;
  tickMs: number;
  events: GameEvent[];
}

export type RandomSource = () => number;
