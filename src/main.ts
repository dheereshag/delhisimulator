import './style.css';
import Phaser from 'phaser';
import { GameBridge } from './game/bridge.ts';
import { createGame } from './game/createGame.ts';
import { loadGame } from './game/save.ts';
import { mountHud } from './ui/hud.ts';

const bridge = new GameBridge();
const hudRoot = document.getElementById('hud');

const unmount = hudRoot && mountHud(hudRoot, bridge);
const game = createGame('game-stage', bridge, await loadGame());
if (unmount) game.events.once(Phaser.Core.Events.DESTROY, unmount);
