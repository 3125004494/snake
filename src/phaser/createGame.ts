import Phaser from "phaser";
import { GameScene } from "./scenes/GameScene";

export const createGame = (): Phaser.Game =>
  new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game-canvas",
    backgroundColor: "#f7f5ef",
    transparent: false,
    scene: [GameScene],
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: true,
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: "100%",
      height: "100%",
    },
    input: {
      keyboard: false,
      mouse: false,
      touch: false,
    },
  });
