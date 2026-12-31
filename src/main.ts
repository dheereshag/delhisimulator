import './style.css';
import Phaser from 'phaser';
import { GameBridge } from './game/bridge.ts';
import { createGame } from './game/createGame.ts';
import { loadGame } from './game/save.ts';
import { mountHud } from './ui/hud.ts';
import { showTitle } from './ui/title.ts';

const bridge = new GameBridge();
const hudRoot = document.getElementById('hud');

const unmount = hudRoot && mountHud(hudRoot, bridge);
// Playtests go straight to the street.
const { save, draft } = location.hash === '#play' ? { save: await loadGame(), draft: null } : await showTitle();
const game = createGame('game-stage', bridge, save, draft);
if (unmount) game.events.once(Phaser.Core.Events.DESTROY, unmount);
// Lets playtests and the browser console reach the running scene. Stripped from production builds, unless one is made for a playtest.
if (import.meta.env.DEV || import.meta.env.MODE === 'playtest') Object.assign(window, { delhi: game });
