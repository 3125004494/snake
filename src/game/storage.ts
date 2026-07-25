const KEYS = {
  highScore: "snake-high-score",
  muted: "snake-muted",
  seenControls: "snake-seen-controls",
} as const;

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The game remains playable when storage is disabled.
  }
};

export const storage = {
  getHighScore: (): number => Number.parseInt(read(KEYS.highScore) ?? "0", 10) || 0,
  setHighScore: (score: number): void => write(KEYS.highScore, String(score)),
  getMuted: (): boolean => read(KEYS.muted) === "true",
  setMuted: (muted: boolean): void => write(KEYS.muted, String(muted)),
  hasSeenControls: (): boolean => read(KEYS.seenControls) === "true",
  markControlsSeen: (): void => write(KEYS.seenControls, "true"),
};
