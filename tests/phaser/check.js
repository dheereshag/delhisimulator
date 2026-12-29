import { isolated } from 'idb-keyval';
import Phaser from 'phaser';
import { DelhiScene } from '../../src/game/DelhiScene.ts';
import { GameBridge } from '../../src/game/bridge.ts';
import { loadGame } from '../../src/game/save.ts';

if (!isolated) throw Error('In-memory storage required');

const canvas = new URLSearchParams(location.search).has('canvas');
const bridge = new GameBridge();
const log = (text) => { document.querySelector('#results').textContent += text + '\n'; };
window.addEventListener('error', (event) => log(event.message));
let runs = 0;
let baseline;

function check(name, ok) {
  if (!ok) throw Error('FAIL ' + name);
  log('PASS ' + name);
}

function checkRestart() {
  const counts = [
    scene.walkers.length, scene.traffic.length, scene.movingShadows.length, scene.children.length,
    scene.scale.listenerCount('resize'), scene.events.listenerCount('render'),
    scene.events.listenerCount('postupdate'), game.textures.getTextureKeys().length,
  ].join('/');
  baseline ??= counts;
  check('stable counts ' + counts, baseline === counts);
}

function checkInput() {
  for (const code of ['MetaLeft', 'MetaRight']) {
    scene.keys.w.isDown = true;
    const event = new KeyboardEvent('keyup', { key: 'Meta', code });
    scene.input.keyboard.emit(Phaser.Input.Keyboard.Events.ANY_KEY_UP, event);
    check(code + ' reset', !scene.keys.w.isDown);
  }
}

function checkParking() {
  const body = scene.scooter.body;
  const at = (x) => scene.physics.overlapRect(x - 9, 325, 18, 4, false, true).includes(body);
  scene.parkScooter(1920, 330);
  check('static tree', at(1920) && !at(190) && body.x === 1910 && body.y === 324);
  scene.parkScooter(190, 330);
  check('return', at(190) && !at(1920));
}

async function checkAlarm() {
  scene.state.minuteOfDay = 544 + runs;
  scene.tick();
  const saved = await loadGame();
  check('alarm checkpoint', saved?.minuteOfDay === 545 + runs && saved.pendingDeductionInr === 1);
}

function checkLighting() {
  scene.state.minuteOfDay = 1200;
  scene.applyTimeOfDay();
  const win = scene.windows[0];
  check('night tint', canvas ? win.texture.key.endsWith(':tinted') : win.tintTopLeft !== 0xffffff);
  scene.state.minuteOfDay = 720;
  scene.applyTimeOfDay();
}

async function run() {
  try {
    log('Run ' + ++runs + (canvas ? ' Canvas' : ' WebGL'));
    checkRestart();
    checkInput();
    checkParking();
    await checkAlarm();
    checkLighting();
    if (runs < 3) return scene.scene.restart();
    game.events.once('destroy', () => check('destroy cleanup', bridge.getCommands() === null));
    game.destroy(true);
  } catch (error) {
    log(error.stack);
  }
}

class TestScene extends DelhiScene {
  create() {
    super.create();
    requestAnimationFrame(run);
  }
}

const scene = new TestScene(bridge, null);
const game = new Phaser.Game({
  type: canvas ? Phaser.CANVAS : Phaser.WEBGL,
  parent: 'stage', width: 410, height: 242, zoom: 2, pixelArt: true,
  audio: { noAudio: true },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
  scene: [scene],
});
