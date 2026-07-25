export { DEFAULT_CONFIG } from "./config";
export {
  cellsEqual,
  createInitialState,
  isObstacleLayoutConnected,
  pickFreeCell,
  step,
} from "./simulation";
export type {
  Cell,
  Direction,
  Food,
  FoodKind,
  GameConfig,
  GameEvent,
  GameState,
  GameStatus,
  InputAction,
  RandomSource,
} from "./types";
