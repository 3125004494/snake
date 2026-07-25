export type GameCommand = "start" | "restart" | "title" | "toggle-pause";

export const gameBus = new EventTarget();

export const sendGameCommand = (command: GameCommand): void => {
  gameBus.dispatchEvent(new CustomEvent<GameCommand>("game-command", { detail: command }));
};
