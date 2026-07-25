import type { GameConfig } from "./types";

export const DEFAULT_CONFIG: GameConfig = {
  columns: 24,
  rows: 24,
  initialLength: 4,
  initialTickMs: 150,
  minTickMs: 70,
  speedStepMs: 10,
  foodsPerSpeedStep: 5,
  foodsPerObstacleStep: 4,
  obstaclesPerStep: 2,
  maxObstacles: 20,
  foodsPerSpecial: 5,
  specialLifetimeMs: 7_000,
  comboWindowMs: 4_000,
  maxCombo: 5,
  specialSlowMs: 4_000,
  specialSlowBonusMs: 35,
};
