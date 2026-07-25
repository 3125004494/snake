import type { GameState } from "../game/simulation";
import { sendGameCommand } from "../game/events";

type OverlayName = "title" | "paused" | "gameover";

export class GameUI {
  private readonly score = this.query<HTMLElement>("[data-testid='score']");
  private readonly highScore = this.query<HTMLElement>("[data-testid='high-score']");
  private readonly combo = this.query<HTMLElement>("[data-testid='combo']");
  private readonly finalScore = this.query<HTMLElement>("[data-testid='final-score']");
  private readonly hint = this.query<HTMLElement>("[data-testid='control-hint']");
  private readonly muteButton = this.query<HTMLButtonElement>("[data-action='mute']");
  private readonly pauseButton = this.query<HTMLButtonElement>("[data-action='pause']");
  private readonly onMute: () => void;
  private readonly onButton: () => void;

  constructor(onMute: () => void, onButton: () => void) {
    this.onMute = onMute;
    this.onButton = onButton;
    document.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((button) => {
      button.addEventListener("click", () => this.handleAction(button.dataset.action ?? ""));
    });
  }

  update(state: GameState, highScore: number): void {
    this.score.textContent = String(state.score);
    this.highScore.textContent = String(highScore);
    this.combo.textContent = `×${state.combo}`;
    this.combo.parentElement?.classList.toggle("is-hot", state.combo > 1);
    this.pauseButton.textContent = state.status === "paused" ? "▶" : "Ⅱ";
    this.pauseButton.setAttribute("aria-label", state.status === "paused" ? "继续游戏" : "暂停游戏");
    if (state.status === "gameover") this.finalScore.textContent = String(state.score);
  }

  showOverlay(name: OverlayName | null): void {
    document.querySelectorAll<HTMLElement>("[data-overlay]").forEach((overlay) => {
      overlay.classList.toggle("is-visible", overlay.dataset.overlay === name);
    });
  }

  setMuted(muted: boolean): void {
    this.muteButton.textContent = muted ? "♩" : "♫";
    this.muteButton.classList.toggle("is-muted", muted);
    this.muteButton.setAttribute("aria-label", muted ? "开启声音" : "静音");
  }

  setHintVisible(visible: boolean): void {
    this.hint.classList.toggle("is-visible", visible);
  }

  flash(kind: "normal" | "special" | "danger"): void {
    document.body.dataset.flash = kind;
    window.setTimeout(() => delete document.body.dataset.flash, 180);
  }

  private handleAction(action: string): void {
    this.onButton();
    if (action === "mute") {
      this.onMute();
      return;
    }
    if (action === "pause" || action === "resume") sendGameCommand("toggle-pause");
    if (action === "start") sendGameCommand("start");
    if (action === "restart") sendGameCommand("restart");
    if (action === "title") sendGameCommand("title");
  }

  private query<T extends Element>(selector: string): T {
    const element = document.querySelector<T>(selector);
    if (!element) throw new Error(`Missing UI element: ${selector}`);
    return element;
  }
}
