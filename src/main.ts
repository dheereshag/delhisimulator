import './style.css';
import { GameBridge } from './game/bridge.ts';
import { createGame } from './game/createGame.ts';
import { loadGame } from './game/save.ts';
import { mountHud } from './ui/hud.ts';

const bridge = new GameBridge();
const hudRoot = document.getElementById('hud');

if (hudRoot) {
  mountHud(hudRoot, bridge);
}

createGame('game-stage', bridge, await loadGame());
