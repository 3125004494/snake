import { describe, expect, it } from "vitest";
import {
  DEFAULT_CONFIG,
  createInitialState,
  isObstacleLayoutConnected,
  pickFreeCell,
  step,
  type GameConfig,
  type GameState,
  type RandomSource,
} from "../src/game/simulation";

const fixed = (value = 0): RandomSource => () => value;
const atNextMove = (state: GameState): number => state.nextMoveAt;

describe("snake simulation", () => {
  it("moves one cell on each due tick", () => {
    const state = createInitialState(0, fixed());
    const next = step(state, [], atNextMove(state), fixed());
    expect(next.snake[0]).toEqual({ x: state.snake[0].x + 1, y: state.snake[0].y });
    expect(next.snake).toHaveLength(DEFAULT_CONFIG.initialLength);
  });

  it("rejects direct reversal and buffers two legal turns", () => {
    const state = createInitialState(0, fixed());
    const queued = step(
      state,
      [
        { type: "turn", direction: "left" },
        { type: "turn", direction: "up" },
        { type: "turn", direction: "left" },
        { type: "turn", direction: "down" },
      ],
      1,
      fixed(),
    );
    expect(queued.inputQueue).toEqual(["up", "left"]);
    const first = step(queued, [], queued.nextMoveAt, fixed());
    expect(first.direction).toBe("up");
    expect(first.inputQueue).toEqual(["left"]);
    const second = step(first, [], first.nextMoveAt, fixed());
    expect(second.direction).toBe("left");
  });

  it("grows, scores, and builds combo when normal food is eaten", () => {
    const state = createInitialState(0, fixed());
    state.normalFood.cell = { x: state.snake[0].x + 1, y: state.snake[0].y };
    const first = step(state, [], atNextMove(state), fixed(0.5));
    expect(first.snake).toHaveLength(DEFAULT_CONFIG.initialLength + 1);
    expect(first.score).toBe(10);
    expect(first.combo).toBe(1);

    first.normalFood.cell = { x: first.snake[0].x + 1, y: first.snake[0].y };
    const second = step(first, [], atNextMove(first), fixed(0.5));
    expect(second.score).toBe(30);
    expect(second.combo).toBe(2);
  });

  it("resets combo after the four-second window", () => {
    const state = createInitialState(0, fixed());
    state.combo = 4;
    state.lastNormalEatAt = 100;
    state.nextMoveAt = 10_000;
    const next = step(state, [], 4_101, fixed());
    expect(next.combo).toBe(1);
  });

  it("detects wall, self, and obstacle collisions", () => {
    const wall = createInitialState(0, fixed());
    wall.snake = [{ x: DEFAULT_CONFIG.columns - 1, y: 5 }, { x: 22, y: 5 }];
    expect(step(wall, [], atNextMove(wall), fixed()).events).toContainEqual({
      type: "gameover",
      reason: "wall",
    });

    const self = createInitialState(0, fixed());
    self.snake = [
      { x: 3, y: 3 },
      { x: 3, y: 4 },
      { x: 4, y: 4 },
      { x: 4, y: 3 },
      { x: 5, y: 3 },
    ];
    self.direction = "down";
    expect(step(self, [], atNextMove(self), fixed()).events).toContainEqual({
      type: "gameover",
      reason: "self",
    });

    const obstacle = createInitialState(0, fixed());
    obstacle.obstacles = [{ x: obstacle.snake[0].x + 1, y: obstacle.snake[0].y }];
    expect(step(obstacle, [], atNextMove(obstacle), fixed()).events).toContainEqual({
      type: "gameover",
      reason: "obstacle",
    });
  });

  it("never places food on blocked cells", () => {
    const config: GameConfig = { ...DEFAULT_CONFIG, columns: 3, rows: 2 };
    const blocked = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ];
    expect(pickFreeCell(blocked, config, fixed())).toEqual({ x: 2, y: 1 });
  });

  it("caps speed and obstacles while preserving connected free space", () => {
    let state = createInitialState(0, fixed(0.37));
    state.normalFoodsEaten = 49;
    state.tickMs = 70;
    state.obstacles = Array.from({ length: 20 }, (_, index) => ({ x: index, y: 0 }));
    state.normalFood.cell = { x: state.snake[0].x + 1, y: state.snake[0].y };
    state = step(state, [], atNextMove(state), fixed(0.41));
    expect(state.tickMs).toBe(DEFAULT_CONFIG.minTickMs);
    expect(state.obstacles).toHaveLength(DEFAULT_CONFIG.maxObstacles);
    expect(isObstacleLayoutConnected(state.obstacles)).toBe(true);
  });

  it("spawns, expires, and rewards special food with a slow effect", () => {
    let state = createInitialState(0, fixed(0.61));
    state.normalFoodsEaten = 4;
    state.normalFood.cell = { x: state.snake[0].x + 1, y: state.snake[0].y };
    state = step(state, [], atNextMove(state), fixed(0.73));
    expect(state.specialFood).not.toBeNull();

    state.specialFood = {
      kind: "special",
      cell: { x: state.snake[0].x + 1, y: state.snake[0].y },
      expiresAt: state.nextMoveAt + 7_000,
    };
    state.normalFood.cell = { x: 0, y: 0 };
    const rewarded = step(state, [], atNextMove(state), fixed());
    expect(rewarded.specialFood).toBeNull();
    expect(rewarded.slowUntil).toBeGreaterThan(rewarded.nextMoveAt);
    expect(rewarded.score).toBeGreaterThan(state.score);

    const expiring = createInitialState(0, fixed());
    expiring.specialFood = { kind: "special", cell: { x: 2, y: 2 }, expiresAt: 20 };
    expiring.nextMoveAt = 100;
    const expired = step(expiring, [], 20, fixed());
    expect(expired.specialFood).toBeNull();
    expect(expired.events).toContainEqual({ type: "special-expired" });
  });

  it("is deterministic with the same state, actions, time, and random source", () => {
    const initial = createInitialState(0, fixed(0.42));
    initial.normalFood.cell = { x: initial.snake[0].x + 1, y: initial.snake[0].y };
    const first = step(initial, [], initial.nextMoveAt, fixed(0.22));
    const second = step(initial, [], initial.nextMoveAt, fixed(0.22));
    expect(first).toEqual(second);
  });
});
