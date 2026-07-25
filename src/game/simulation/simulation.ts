import { DEFAULT_CONFIG } from "./config";
import type {
  Cell,
  Direction,
  GameConfig,
  GameState,
  InputAction,
  RandomSource,
} from "./types";

const DELTAS: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

const keyOf = (cell: Cell): string => `${cell.x},${cell.y}`;
export const cellsEqual = (a: Cell, b: Cell): boolean => a.x === b.x && a.y === b.y;

const cloneState = (state: GameState): GameState => ({
  ...state,
  snake: state.snake.map((cell) => ({ ...cell })),
  inputQueue: [...state.inputQueue],
  normalFood: { ...state.normalFood, cell: { ...state.normalFood.cell } },
  specialFood: state.specialFood
    ? { ...state.specialFood, cell: { ...state.specialFood.cell } }
    : null,
  obstacles: state.obstacles.map((cell) => ({ ...cell })),
  events: [],
});

const allCells = (config: GameConfig): Cell[] => {
  const cells: Cell[] = [];
  for (let y = 0; y < config.rows; y += 1) {
    for (let x = 0; x < config.columns; x += 1) cells.push({ x, y });
  }
  return cells;
};

export const pickFreeCell = (
  blocked: Cell[],
  config: GameConfig,
  rng: RandomSource,
): Cell | null => {
  const blockedKeys = new Set(blocked.map(keyOf));
  const free = allCells(config).filter((cell) => !blockedKeys.has(keyOf(cell)));
  if (free.length === 0) return null;
  return free[Math.floor(rng() * free.length) % free.length];
};

export const isObstacleLayoutConnected = (
  obstacles: Cell[],
  config: GameConfig = DEFAULT_CONFIG,
): boolean => {
  const blocked = new Set(obstacles.map(keyOf));
  const start = allCells(config).find((cell) => !blocked.has(keyOf(cell)));
  if (!start) return false;

  const visited = new Set([keyOf(start)]);
  const queue = [start];
  while (queue.length > 0) {
    const cell = queue.shift()!;
    for (const delta of Object.values(DELTAS)) {
      const next = { x: cell.x + delta.x, y: cell.y + delta.y };
      const nextKey = keyOf(next);
      if (
        next.x >= 0 &&
        next.x < config.columns &&
        next.y >= 0 &&
        next.y < config.rows &&
        !blocked.has(nextKey) &&
        !visited.has(nextKey)
      ) {
        visited.add(nextKey);
        queue.push(next);
      }
    }
  }

  return visited.size === config.columns * config.rows - blocked.size;
};

const placeFood = (
  state: Pick<GameState, "snake" | "obstacles" | "specialFood">,
  config: GameConfig,
  rng: RandomSource,
): Cell =>
  pickFreeCell(
    [
      ...state.snake,
      ...state.obstacles,
      ...(state.specialFood ? [state.specialFood.cell] : []),
    ],
    config,
    rng,
  ) ?? { x: 0, y: 0 };

export const createInitialState = (
  now = 0,
  rng: RandomSource = Math.random,
  config: GameConfig = DEFAULT_CONFIG,
): GameState => {
  const centerY = Math.floor(config.rows / 2);
  const headX = Math.floor(config.columns / 2) + 1;
  const snake = Array.from({ length: config.initialLength }, (_, index) => ({
    x: headX - index,
    y: centerY,
  }));
  const state: GameState = {
    snake,
    direction: "right",
    inputQueue: [],
    normalFood: { cell: { x: 0, y: 0 }, kind: "normal" },
    specialFood: null,
    obstacles: [],
    score: 0,
    combo: 1,
    normalFoodsEaten: 0,
    lastNormalEatAt: null,
    slowUntil: 0,
    status: "running",
    pausedAt: null,
    nextMoveAt: now + config.initialTickMs,
    tickMs: config.initialTickMs,
    events: [],
  };
  state.normalFood.cell = placeFood(state, config, rng);
  return state;
};

const queueTurn = (state: GameState, direction: Direction): void => {
  if (state.status !== "running" || state.inputQueue.length >= 2) return;
  const reference = state.inputQueue.at(-1) ?? state.direction;
  if (direction === reference || direction === OPPOSITE[reference]) return;
  state.inputQueue.push(direction);
};

const togglePause = (state: GameState, now: number): void => {
  if (state.status === "gameover") return;
  if (state.status === "running") {
    state.status = "paused";
    state.pausedAt = now;
    state.events.push({ type: "paused" });
    return;
  }

  const pausedDuration = now - (state.pausedAt ?? now);
  state.status = "running";
  state.pausedAt = null;
  state.nextMoveAt += pausedDuration;
  if (state.lastNormalEatAt !== null) state.lastNormalEatAt += pausedDuration;
  if (state.specialFood?.expiresAt !== undefined) state.specialFood.expiresAt += pausedDuration;
  if (state.slowUntil > 0) state.slowUntil += pausedDuration;
  state.events.push({ type: "resumed" });
};

const addObstacles = (
  state: GameState,
  count: number,
  config: GameConfig,
  rng: RandomSource,
): number => {
  let added = 0;
  let attempts = 0;
  const head = state.snake[0];
  while (added < count && attempts < 300) {
    attempts += 1;
    const blocked = [
      ...state.snake,
      ...state.obstacles,
      state.normalFood.cell,
      ...(state.specialFood ? [state.specialFood.cell] : []),
    ];
    const candidate = pickFreeCell(blocked, config, rng);
    if (!candidate) break;
    if (Math.abs(candidate.x - head.x) + Math.abs(candidate.y - head.y) <= 2) continue;
    const proposed = [...state.obstacles, candidate];
    if (!isObstacleLayoutConnected(proposed, config)) continue;
    state.obstacles.push(candidate);
    added += 1;
  }
  return added;
};

const spawnSpecial = (
  state: GameState,
  now: number,
  config: GameConfig,
  rng: RandomSource,
): void => {
  const cell = pickFreeCell(
    [...state.snake, ...state.obstacles, state.normalFood.cell],
    config,
    rng,
  );
  if (!cell) return;
  state.specialFood = {
    cell,
    kind: "special",
    expiresAt: now + config.specialLifetimeMs,
  };
  state.events.push({ type: "special-spawned" });
};

const expireTimedState = (state: GameState, now: number, config: GameConfig): void => {
  if (state.specialFood?.expiresAt !== undefined && now >= state.specialFood.expiresAt) {
    state.specialFood = null;
    state.events.push({ type: "special-expired" });
  }
  if (state.lastNormalEatAt !== null && now - state.lastNormalEatAt > config.comboWindowMs) {
    state.combo = 1;
  }
};

const finishGame = (
  state: GameState,
  reason: "wall" | "self" | "obstacle",
): GameState => {
  state.status = "gameover";
  state.inputQueue = [];
  state.events.push({ type: "gameover", reason });
  return state;
};

const moveOnce = (
  state: GameState,
  now: number,
  config: GameConfig,
  rng: RandomSource,
): GameState => {
  const nextDirection = state.inputQueue.shift();
  if (nextDirection) state.direction = nextDirection;
  const delta = DELTAS[state.direction];
  const nextHead = {
    x: state.snake[0].x + delta.x,
    y: state.snake[0].y + delta.y,
  };
  if (
    nextHead.x < 0 ||
    nextHead.x >= config.columns ||
    nextHead.y < 0 ||
    nextHead.y >= config.rows
  ) return finishGame(state, "wall");

  const ateNormal = cellsEqual(nextHead, state.normalFood.cell);
  const ateSpecial = state.specialFood ? cellsEqual(nextHead, state.specialFood.cell) : false;
  const selfCollisionBody = ateNormal ? state.snake : state.snake.slice(0, -1);
  if (selfCollisionBody.some((cell) => cellsEqual(cell, nextHead))) {
    return finishGame(state, "self");
  }
  if (state.obstacles.some((cell) => cellsEqual(cell, nextHead))) {
    return finishGame(state, "obstacle");
  }

  state.snake.unshift(nextHead);
  if (!ateNormal) state.snake.pop();

  if (ateNormal) {
    const chained =
      state.lastNormalEatAt !== null && now - state.lastNormalEatAt <= config.comboWindowMs;
    state.combo = chained ? Math.min(state.combo + 1, config.maxCombo) : 1;
    const points = 10 * state.combo;
    state.score += points;
    state.normalFoodsEaten += 1;
    state.lastNormalEatAt = now;
    state.tickMs = Math.max(
      config.minTickMs,
      config.initialTickMs -
        Math.floor(state.normalFoodsEaten / config.foodsPerSpeedStep) * config.speedStepMs,
    );
    state.normalFood.cell = placeFood(state, config, rng);
    state.events.push({ type: "ate-normal", points, combo: state.combo });

    if (state.normalFoodsEaten % config.foodsPerObstacleStep === 0) {
      const capacity = config.maxObstacles - state.obstacles.length;
      const added = addObstacles(
        state,
        Math.min(config.obstaclesPerStep, capacity),
        config,
        rng,
      );
      if (added > 0) state.events.push({ type: "obstacles-added", count: added });
    }
    if (state.normalFoodsEaten % config.foodsPerSpecial === 0 && !state.specialFood) {
      spawnSpecial(state, now, config, rng);
    }
  }

  if (ateSpecial) {
    const points = 50 * state.combo;
    state.score += points;
    state.specialFood = null;
    state.slowUntil = now + config.specialSlowMs;
    state.events.push({ type: "ate-special", points });
  }

  state.events.push({ type: "moved" });
  const effectiveTick = state.tickMs + (now < state.slowUntil ? config.specialSlowBonusMs : 0);
  state.nextMoveAt = now + effectiveTick;
  return state;
};

export const step = (
  previous: GameState,
  actions: InputAction[],
  now: number,
  rng: RandomSource = Math.random,
  config: GameConfig = DEFAULT_CONFIG,
): GameState => {
  const state = cloneState(previous);
  for (const action of actions) {
    if (action.type === "turn") queueTurn(state, action.direction);
    else togglePause(state, now);
  }
  if (state.status !== "running") return state;

  expireTimedState(state, now, config);
  if (now < state.nextMoveAt) return state;
  return moveOnce(state, now, config, rng);
};
