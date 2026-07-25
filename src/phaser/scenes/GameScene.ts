import Phaser from "phaser";
import { AudioManager } from "../../game/audio/AudioManager";
import { gameBus, type GameCommand } from "../../game/events";
import { InputController } from "../../game/input/InputController";
import {
  DEFAULT_CONFIG,
  createInitialState,
  step,
  type Cell,
  type GameEvent,
  type GameState,
  type InputAction,
} from "../../game/simulation";
import { storage } from "../../game/storage";
import { GameUI } from "../../ui/GameUI";

const COLORS = {
  grid: 0xe6e2d8,
  border: 0xd2cdc0,
  snake: 0x2e725b,
  head: 0x154c3d,
  food: 0xe76f51,
  special: 0xe9ad34,
  obstacle: 0x667085,
};

export class GameScene extends Phaser.Scene {
  private state!: GameState;
  private graphics!: Phaser.GameObjects.Graphics;
  private inputController!: InputController;
  private ui!: GameUI;
  private audio!: AudioManager;
  private highScore = 0;
  private muted = false;
  private mode: "title" | "playing" = "title";

  constructor() {
    super("game");
  }

  create(): void {
    this.graphics = this.add.graphics();
    this.highScore = storage.getHighScore();
    this.muted = storage.getMuted();
    this.audio = new AudioManager(this.muted);
    this.ui = new GameUI(() => this.toggleMute(), () => this.audio.playButton());
    const playfield = document.querySelector<HTMLElement>("[data-testid='playfield']");
    if (!playfield) throw new Error("Playfield is missing");
    this.inputController = new InputController(playfield, () => this.dismissHint());
    this.state = createInitialState(this.time.now);
    this.ui.update(this.state, this.highScore);
    this.ui.setMuted(this.muted);
    this.ui.setHintVisible(false);
    gameBus.addEventListener("game-command", this.handleCommand as EventListener);
    document.addEventListener("visibilitychange", this.handleVisibility);
    this.scale.on(Phaser.Scale.Events.RESIZE, () => this.draw());
    this.draw();
  }

  update(time: number): void {
    const actions = this.inputController.drain();
    if (this.mode !== "playing") return;
    this.applyStep(actions, time);
  }

  private applyStep(actions: InputAction[], time: number): void {
    this.state = step(this.state, actions, time);
    this.processEvents(this.state.events);
    if (this.state.score > this.highScore) {
      this.highScore = this.state.score;
      storage.setHighScore(this.highScore);
    }
    this.ui.update(this.state, this.highScore);
    this.draw();
  }

  private processEvents(events: GameEvent[]): void {
    for (const event of events) {
      this.audio.playEvent(event);
      if (event.type === "ate-normal") this.ui.flash("normal");
      if (event.type === "ate-special") this.ui.flash("special");
      if (event.type === "gameover") {
        this.ui.flash("danger");
        this.ui.showOverlay("gameover");
      }
      if (event.type === "paused") this.ui.showOverlay("paused");
      if (event.type === "resumed") this.ui.showOverlay(null);
    }
  }

  private startGame(): void {
    this.mode = "playing";
    this.state = createInitialState(this.time.now);
    this.ui.showOverlay(null);
    this.ui.setHintVisible(!storage.hasSeenControls());
    this.ui.update(this.state, this.highScore);
    this.draw();
  }

  private returnToTitle(): void {
    this.mode = "title";
    this.state = createInitialState(this.time.now);
    this.ui.showOverlay("title");
    this.ui.setHintVisible(false);
    this.ui.update(this.state, this.highScore);
    this.draw();
  }

  private dismissHint(): void {
    if (storage.hasSeenControls()) return;
    storage.markControlsSeen();
    this.ui.setHintVisible(false);
  }

  private toggleMute(): void {
    this.muted = !this.muted;
    storage.setMuted(this.muted);
    this.audio.setMuted(this.muted);
    this.ui.setMuted(this.muted);
  }

  private readonly handleCommand = (event: CustomEvent<GameCommand>): void => {
    if (event.detail === "start" || event.detail === "restart") this.startGame();
    if (event.detail === "title") this.returnToTitle();
    if (event.detail === "toggle-pause" && this.mode === "playing") {
      this.applyStep([{ type: "toggle-pause" }], this.time.now);
    }
  };

  private readonly handleVisibility = (): void => {
    if (document.hidden && this.mode === "playing" && this.state.status === "running") {
      this.applyStep([{ type: "toggle-pause" }], this.time.now);
    }
  };

  private draw(): void {
    if (!this.graphics || !this.state) return;
    const width = this.scale.width;
    const height = this.scale.height;
    const cellSize = Math.min(width / DEFAULT_CONFIG.columns, height / DEFAULT_CONFIG.rows);
    const boardWidth = cellSize * DEFAULT_CONFIG.columns;
    const boardHeight = cellSize * DEFAULT_CONFIG.rows;
    const offsetX = (width - boardWidth) / 2;
    const offsetY = (height - boardHeight) / 2;
    const padding = Math.max(1.5, cellSize * 0.12);

    this.graphics.clear();
    this.graphics.lineStyle(1, COLORS.grid, 0.72);
    for (let column = 0; column <= DEFAULT_CONFIG.columns; column += 1) {
      const x = offsetX + column * cellSize;
      this.graphics.lineBetween(x, offsetY, x, offsetY + boardHeight);
    }
    for (let row = 0; row <= DEFAULT_CONFIG.rows; row += 1) {
      const y = offsetY + row * cellSize;
      this.graphics.lineBetween(offsetX, y, offsetX + boardWidth, y);
    }
    this.graphics.lineStyle(2, COLORS.border, 1);
    this.graphics.strokeRoundedRect(offsetX, offsetY, boardWidth, boardHeight, cellSize * 0.25);

    for (const obstacle of this.state.obstacles) {
      this.drawCell(obstacle, COLORS.obstacle, cellSize, offsetX, offsetY, padding * 1.2, 0.18);
    }
    this.drawFood(this.state.normalFood.cell, COLORS.food, cellSize, offsetX, offsetY, false);
    if (this.state.specialFood) {
      this.drawFood(this.state.specialFood.cell, COLORS.special, cellSize, offsetX, offsetY, true);
    }
    for (let index = this.state.snake.length - 1; index >= 0; index -= 1) {
      this.drawCell(
        this.state.snake[index],
        index === 0 ? COLORS.head : COLORS.snake,
        cellSize,
        offsetX,
        offsetY,
        padding,
        0.32,
      );
    }
  }

  private drawCell(
    cell: Cell,
    color: number,
    cellSize: number,
    offsetX: number,
    offsetY: number,
    padding: number,
    radiusRatio: number,
  ): void {
    const size = cellSize - padding * 2;
    this.graphics.fillStyle(color, 1);
    this.graphics.fillRoundedRect(
      offsetX + cell.x * cellSize + padding,
      offsetY + cell.y * cellSize + padding,
      size,
      size,
      size * radiusRatio,
    );
  }

  private drawFood(
    cell: Cell,
    color: number,
    cellSize: number,
    offsetX: number,
    offsetY: number,
    special: boolean,
  ): void {
    const x = offsetX + (cell.x + 0.5) * cellSize;
    const y = offsetY + (cell.y + 0.5) * cellSize;
    this.graphics.fillStyle(color, 1);
    this.graphics.fillCircle(x, y, cellSize * (special ? 0.34 : 0.28));
    if (special) {
      this.graphics.lineStyle(Math.max(1, cellSize * 0.07), color, 0.35);
      this.graphics.strokeCircle(x, y, cellSize * 0.43);
    }
  }
}
