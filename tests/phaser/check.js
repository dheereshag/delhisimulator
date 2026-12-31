import { mountHud } from '../../src/ui/hud.ts';
import { isolated } from 'idb-keyval';
import Phaser from 'phaser';
import { DelhiScene } from '../../src/game/DelhiScene.ts';
import { GameBridge } from '../../src/game/bridge.ts';
import { SHOP_ITEMS } from '../../src/game/config.ts';
import { rupees } from '../../src/game/format.ts';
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
    scene.walkers.length, scene.movingShadows.length, scene.children.length,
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
  check('static tree', at(1920) && !at(190) && body.x === 1910 && body.y === 327);
  scene.parkScooter(190, 330);
  check('return', at(190) && !at(1920));
}

async function checkAlarm() {
  scene.state.minuteOfDay = 544 + runs;
  scene.tick();
  const saved = await loadGame();
  check('alarm checkpoint', saved?.minuteOfDay === 545 + runs);
}

function checkLighting() {
  scene.state.minuteOfDay = 1200;
  scene.applyTimeOfDay();
  const win = scene.windows[0];
  check('night tint', canvas ? win.texture.key.endsWith(':tinted') : win.tintTopLeft !== 0xffffff);
  scene.state.minuteOfDay = 720;
  scene.applyTimeOfDay();
}

function checkVehicle() {
  scene.choose('wake');
  scene.state.minuteOfDay = 600;
  scene.state.zone = 'street';
  scene.parkScooter(884, 320);
  scene.resetPlayer(884, 332);
  scene.state.brokenBelt = true;
  scene.toggleScooter();
  check('belt prevents kick', scene.state.menu.options[0].id === 'push');
  scene.choose('push');
  check('damaged scooter art', scene.player.texture.key.endsWith('-100'));
  scene.interactOutside('mechanic');
  check('workshop quote', scene.state.menu.options.some(item => item.id === 'belt' && item.label.includes(rupees(SHOP_ITEMS.belt.priceInr))));
  scene.choose('belt');
  check('repaired art', !scene.state.brokenBelt && scene.scooter.texture.key === 'scooter');
  scene.state.petrolL = 0;
  scene.toggleScooter();
  check('empty tank prevents kick', scene.state.menu.options[0].id === 'push');
  scene.choose('cancel');
  scene.state.petrolL = 1;
}

const hud = document.createElement('div');
document.body.append(hud); // dialogs only open inside the page
const field = name => hud.querySelector('[data-hud="' + name + '"]');

function checkHud() {
  check('fuel hidden on foot', field('petrol').hidden);
  scene.state.zone = 'room';
  scene.resetPlayer(138, 119);
  scene.placePopups();
  check('pantry at stove', !field('pantry').hidden);
  scene.state.zone = 'street';
  scene.resetPlayer(884, 332);
  scene.placePopups();
  check('pantry hidden outside', field('pantry').hidden);
  const { places } = bridge.getCommands().streetMap();
  check('map landmarks', ['Skyline Tower · Your office', 'ChaiCart', 'Bharat Dispatch', 'MetroMetrics', 'Sector 9 Logistics', 'Motor Works', 'Life Care Hospital', 'Petrol pump', 'Washroom', 'Public library', 'Career Centre'].every(
    name => places.some(place => place.name === name && Number.isFinite(place.x))));
}

/** The computer is a window of the page. It has to be open, and to let him go again. */
function closeComputer(where) {
  const computer = document.querySelector('.pc');
  check(where + ' computer', computer.open);
  computer.close();
}

/** He walks to the basin and takes his time over it. The clock of the systems is wound forward, and the last moment is waited for. */
async function wash(id) {
  scene.choose(id);
  for (let i = 0; i < 300; i++) scene.eachSystem(system => system.update?.(0.05));
  await new Promise(done => setTimeout(done, 600));
}

async function checkNeighborhood() {
  scene.resetPlayer(232, 154);
  scene.updateZone();
  scene.updateTarget();
  check('walk-in washroom', scene.activeTarget?.id === 'washroom');
  scene.interact(scene.activeTarget.id);
  check('every choice has artwork', field('options').querySelectorAll('img').length === scene.state.menu.options.length);
  for (const id of ['brush', 'shower', 'perfume']) await wash(id);
  check('washroom routines', scene.state.hygiene.water === 25);
  if (scene.state.menu) scene.choose('cancel');
  for (const [x, id] of [[512, 'library'], [1104, 'interview']]) {
    scene.resetPlayer(x, 65);
    scene.updateZone();
    scene.updateTarget();
    check(id + ' interaction', scene.activeTarget?.id === id);
    scene.interact(id);
    if (id === 'library') closeComputer('library');
    else scene.choose('cancel');
  }
  scene.command('office:lesson', '0');
  check('study progress', scene.state.career.lessons === 1);
  scene.resetPlayer(884, 332);
}

function checkDistrict() {
  const prior = scene.state;
  for (const [i, { campus, door }] of scene.sites.entries()) {
    const { x, y, id } = campus;
    scene.state = { ...prior, minuteOfDay: 720, career: {
      ...prior.career, rank: i < 2 ? 1 : 2, company: id,
    }};
    scene.resetPlayer(x + 160, y + 175);
    scene.updateOfficeDoor();
    check(id + ' badge', !door.enable && scene.sites.filter(s => !s.door.enable).length === 1);
    scene.resetPlayer(x + 220, y + 105);
    scene.updateZone();
    scene.updateTarget();
    check(id + ' workplace', scene.state.zone === 'office' && scene.activeTarget?.id === 'desk');
    scene.interact('desk');
    closeComputer(id);
    scene.command('office:sit');
    check(id + ' desk', scene.player.x === x + 220 && scene.player.y === y + 101);
    scene.stopWork('work_stop');
    scene.takeScooter('riding');
    scene.resetPlayer(x + 160, y + 190);
    scene.toggleScooter();
    check(id + ' restricted entrance', scene.state.riding);
    scene.resetPlayer(x + 50, y + 190);
    scene.toggleScooter();
    check(id + ' parking bay', !scene.state.riding && scene.scooter.x === x + 50);
  }
  scene.state = prior;
  scene.parkScooter(884, 320);
  scene.resetPlayer(72, 144);
  scene.updateZone();
  scene.updateTarget();
  check('home laptop', scene.activeTarget?.id === 'laptop');
  scene.interact('laptop');
  closeComputer('home');
  scene.state = prior;
  scene.resetPlayer(884, 332);
}

/** A question answers to no key until it has been on the screen for a moment. */
async function checkMenuKeys() {
  const press = key => {
    scene.keys[key]._justDown = true;
    scene.update(0, 16);
  };
  for (const key of ['enter', 'space', 'e']) {
    scene.world.menu({ title: 'Which one?', options: [{ id: 'one', label: 'One' }] }, () => {});
    press(key);
    check(key + ' too early answers nothing', !!scene.state.menu);
    await new Promise(done => setTimeout(done, 450));
    press(key);
    check(key + ' selects one option', !scene.state.menu);
  }
}

function checkRide() {
  scene.takeScooter('riding');
  const speedAfter = () => {
    scene.motion = { ...scene.motion, heading: 0, vx: 100, vy: 0 };
    scene.ride(1, 0, 0.1);
    return Math.hypot(scene.motion.vx, scene.motion.vy);
  };
  scene.keys.space.isDown = true;
  check('brake overrides throttle', speedAfter() < 80);
  const signal = scene.crossingLights.signals[0];
  signal.light = 'red';
  scene.resetPlayer(signal.x - 40, 365);
  check('manual brakes at red', speedAfter() < 80);
  scene.keys.space.isDown = false;
  check('rider can jump red', speedAfter() > 100);
  scene.previousRoadX = signal.x - 40;
  scene.state.helmet = false;
  scene.state.learned.push('no-helmet');
  scene.resetPlayer(signal.x - 30, 365);
  check('fixed helmet checkpoint', scene.checkJunction() && scene.state.menu.options.some(o => o.id === 'challan'));
  scene.choose('challan');
  scene.state.helmet = true;
  scene.resetPlayer(884, 320);
  scene.state.minuteOfDay = 1200;
  scene.state.brokenLamp = true;
  scene.ride(1, 0, 0.1);
  check('broken headlamp stays dark', scene.headlight.alpha === 0);
  scene.state.brokenLamp = false;
  scene.state.petrolL = 0.000001;
  scene.ride(1, 0, 0.1);
  check('ran dry mid-ride', !scene.state.riding && scene.state.menu.options[0].id === 'push');
  scene.choose('cancel');
  scene.state.petrolL = 1;
}

function checkFall() {
  scene.takeScooter('riding');
  check('fuel on scooter', !field('petrol').hidden);
  scene.startIncident('bull');
  check('fall without menu', !scene.state.menu && scene.state.incident.fell && field('petrol').hidden);
  return new Promise((resolve, reject) => {
    scene.time.delayedCall(2650, () => {
      try {
        check('automatic recovery', !scene.state.incident && !scene.physics.world.isPaused && scene.player.angle === 0);
        check('clear dismount', !scene.physics.overlap(scene.player, scene.scooter));
        const x = scene.player.x;
        scene.keys.d.isDown = true;
        scene.time.delayedCall(220, () => {
          scene.keys.d.isDown = false;
          if (scene.player.x <= x) return reject(Error('FAIL walking after fall'));
          check('walking after fall', true);
          resolve();
        });
      } catch (error) {
        reject(error);
      }
    });
  });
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
    const unmount = mountHud(hud, bridge);
    checkVehicle();
    checkHud();
    await checkNeighborhood();
    checkDistrict();
    await checkMenuKeys();
    checkRide();
    const start = scene.animals.map(({ image }) => image.x);
    await checkFall();
    check('moving animal and collider', scene.animals.some(({ image, body }, i) =>
      start[i] !== image.x && Math.abs(image.x - body.center.x) < 0.001));
    unmount();
    hud.remove();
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
