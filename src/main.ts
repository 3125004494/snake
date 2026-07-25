import "./styles.css";
import { createGame } from "./phaser/createGame";
import { renderLayout } from "./ui/layout";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("App root is missing");

renderLayout(root);
createGame();
