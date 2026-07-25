import type { Direction, InputAction } from "../simulation";

const KEY_DIRECTIONS: Record<string, Direction | undefined> = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
};

export class InputController {
  private readonly queue: InputAction[] = [];
  private pointerStart: { x: number; y: number } | null = null;
  private readonly onFirstDirection: () => void;

  constructor(playfield: HTMLElement, onFirstDirection: () => void) {
    this.onFirstDirection = onFirstDirection;
    window.addEventListener("keydown", this.handleKeydown, { passive: false });
    playfield.addEventListener("pointerdown", this.handlePointerDown);
    playfield.addEventListener("pointerup", this.handlePointerUp);

    document.querySelectorAll<HTMLButtonElement>("[data-direction]").forEach((button) => {
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        const direction = button.dataset.direction as Direction;
        this.enqueueDirection(direction);
      });
    });
  }

  drain(): InputAction[] {
    return this.queue.splice(0);
  }

  enqueue(action: InputAction): void {
    this.queue.push(action);
  }

  private enqueueDirection(direction: Direction): void {
    this.queue.push({ type: "turn", direction });
    this.onFirstDirection();
  }

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    const direction = KEY_DIRECTIONS[event.code];
    if (direction) {
      event.preventDefault();
      this.enqueueDirection(direction);
      return;
    }
    if (event.code === "Space" || event.code === "KeyP" || event.code === "Escape") {
      event.preventDefault();
      this.queue.push({ type: "toggle-pause" });
    }
  };

  private readonly handlePointerDown = (event: PointerEvent): void => {
    this.pointerStart = { x: event.clientX, y: event.clientY };
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
    if (!this.pointerStart) return;
    const dx = event.clientX - this.pointerStart.x;
    const dy = event.clientY - this.pointerStart.y;
    this.pointerStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    this.enqueueDirection(
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up",
    );
  };
}
