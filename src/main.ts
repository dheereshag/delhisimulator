import './style.css';
import { GameBridge } from './game/bridge.ts';
import { createGame } from './game/createGame.ts';
import { mountHud } from './ui/hud.ts';

const bridge = new GameBridge();
const hudRoot = document.getElementById('hud-sidebar');

if (hudRoot) {
  mountHud(hudRoot, bridge);
}

createGame('game-stage', bridge);
