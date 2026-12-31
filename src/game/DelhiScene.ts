import { buildingOf, companies, companyFor, jobOn } from './companies.ts';
import { aroundCorner } from './corners.ts';
import { idle, skipTo } from './work.ts';
import {
  campuses, campusWalls, deskFor, districtLighting, districtWalls, insideCampus, laptop, parkingDirection, ring, workplaceZone, type Campus,
} from './district.ts';
import { interviewReminder } from './career.ts';
import { buyToiletry, hygienePenalty, toiletries } from './hygiene.ts';
import { Animal } from './animals.ts';
import { headingsOf, poseFrame } from './art/garage/sheets.ts';
import type { RidePose } from './art/rider.ts';
import { headingFrame, endOf } from './art/voxel.ts';
import { Fleet, touches } from './drivers.ts';
import { airborne, bounced, glanced, jolted, machineOf, parkedAt, poseOf, ride, slid, speedOf, TOP_SPEED, turnTo, type Bump, type Motion } from './riding.ts';
import { MUSICAL_HORN, nudgedLine } from './roadTalk.ts';
import { CrossingLights } from './signals.ts';
import { crossedBreaker, potholeAt, POTHOLES, roadsUnder, surfaceAt, type Surface } from './surface.ts';
import { cullOffScreen } from './culling.ts';
import { CROSSINGS, crossedStopLine, STOP_OFFSET } from './traffic.ts';
import Phaser from 'phaser';
import { gameOver } from './finance.ts';
import { local, wayOut } from './art/gali/plan.ts';
import { HERO_BODY } from './art/hero.ts';
import { PERSON_FRAMES } from './art/people.ts';
import { callAmbulance, impact, incidentMenu, knockOf, lucky, resolveIncident, type Incident } from './incidents.ts';
import { available, completeTask, JOBS, type Task } from './jobs.ts';
import { AudioEngine } from './audio.ts';
import { GameBridge, type Tone } from './bridge.ts';
import {
  GAS_REFILL_INR,
  KMH,
  MEALS,
  MS_PER_GAME_MINUTE,
  OFFICE_HOURS,
  OUTFITS,
  POLICE,
  RENT,
  SCOOTER,
  SHOP_HOURS,
  SHOPS,
  SHOP_ITEMS,
  SPEED,
  WORLD_WIDTH,
  WORLD_HEIGHT,
} from './config.ts';
import { dwellingOf, frontOf, type Dwelling } from './art/homes/plan.ts';
import { BURNER_POS, DOORWAYS, resolveZone, WAKE_POS, ZONE_RECTS, type Rect } from './map.ts';
import { rupees } from './format.ts';
import { lightAt, type Light } from './light.ts';
import { beginLife, gettingGoing, kickLuck, liftOf, pace, padding, turbaned, walk, type Draft } from './life/body.ts';
import { fieldsOf } from './life/farm.ts';
import { burden } from './life/farm/water.ts';
import { owns } from './life/flat.ts';
import { boarding, currentOwned, inCar, kickStarted, serviceBill, silent, tankOf, voiceOf, wheelsOf } from './life/garage.ts';
import { awakeEarly, wakingUp } from './life/flights/alarm.ts';
import { KERBSIDE } from './life/garage/rooms.ts';
import { bayFor, FACING_ROAD } from './life/stand.ts';
import { ROOMS } from './life/enclave.ts';
import { wardrobe } from './life/enclave/wardrobe.ts';
import { taught } from './life/quests/firstDays.ts';
import { track } from './life/stats.ts';
import { tired } from './life/needs.ts';
import { dayOff, onLeave } from './life/office/leave.ts';
import type { MinigameId, MinigameResult, MinigameStart } from './minigames/base.ts';
import { minigames } from './minigames/index.ts';
import { Patience } from './patience.ts';
import { centred, focusOn } from './view.ts';
import { airAt, overheadAt, PLACES, SCOOTER_START, stageAt, STAGES, TOTAL_HEIGHT, viewBounds } from './places.ts';
import { deleteSave, restoreState, saveGame, toSave, type SaveGame } from './save.ts';
import { atLeast, later, listen, say, SILENCE, silenced, type Floor, type Weight } from './speech.ts';
import { BOULEVARD } from './city/boulevard.ts';
import { strangers } from './systems/bystanders.ts';
import { DEPTH_CEILING, DEPTH_GLOW, DEPTH_SHADE } from './systems/depth.ts';
import { offersFlower } from './systems/flowers/offer.ts';
import { createSystems } from './systems/index.ts';
import type { MenuExtras, Point, Spot, System, World } from './systems/world.ts';
import {
  absoluteMinute,
  advanceMinutes,
  applyCollapse,
  applyMeal,
  applySleep,
  applySnooze,
  buildSnapshot,
  burnPetrol,
  buyItem,
  canBuy,
  canCook,
  connected,
  createInitialState,
  daylight,
  daysLate,
  fillPetrol,
  fuelPrice,
  serviceScooter,
  pushDestination,
  type PushDestination,
  ringingMinute,
  type Fuel,
  FUELS,
  hasPower,
  isBedtime,
  isSunday,
  isWorkTime,
  keyWithheld,
  kicksNeeded,
  loadWatts,
  payBribe,
  payChallan,
  payElectricity,
  paidAhead,
  payRent,
  petrolToBuy,
  recordRedLight,
  refillGas,
  rentOwed,
  unpaidBill,
  formatClock,
} from './simulation.ts';
import { line } from './story.ts';
import { registerGameTextures, registerStreetLighting, scooterTexture, tintImage } from './textures.ts';
import type { Devices, FacingDir, MealId, Menu, MenuOption, OutfitId, ShopId, ShopItemId, SimState, ZoneId } from './types.ts';
import { directionOf, personFrame, Walker } from './walkers.ts';
import { skyAround } from './life/abroad/sky.ts';
import { powerCut } from './weather.ts';

type KeyName = 'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd' | 'e' | 'f' | 'j' | 'h' | 'space' | 'enter' | 'esc';

/** Something E works on: a fixed spot from the map, or a person who may walk about. */
interface Target {
  id: string;
  prompt: Spot['prompt'];
  radius: number;
  at: { x: number; y: number };
  visible?: () => boolean;
  /** Set on spots that belong to a system, which handles them itself. */
  use?: () => void;
  riding?: boolean;
  first?: boolean;
  speaker?: string;
}

/** Milliseconds after a key or a scene in the dark in which words count as the answer to it. */
const ANSWERED = 450;
/** Milliseconds for which the picture goes away when time jumps. */
const DARK = 1000;
const DARK_LONGEST = 2400;
/** Keys that only move him ask nothing of anybody. */
const STEERING = /^(Key[WASDH]|Arrow|Space|Shift)/;
/** A telephone rings beside whatever else he could do, and has a key of its own. */
const CALL = 'mission-call';

/** Puts a spot marked `first` before all the others in reach. Larger than any reach squared. */
const AHEAD = 1e6;

const SHOPFRONTS = ['shop-general', 'shop-salon', 'shop-mobile', 'shop-sweets', 'shop-tailor'];

/** Names on the popups of people who talk. */
const SPEAKERS: Record<string, string> = {
  aunty: 'Sushma aunty', boss: 'Boss', priya: 'Priya', rohit: 'Rohit', neha: 'Neha', imran: 'Imran', kavya: 'Kavya',
  uncle: 'Mishra uncle', reception: 'Reception', clinic: 'Chemist', general_store: 'Mr. Gupta', chai_tapri: 'Raghu',
  sweet_shop: 'Shree Sweets', salon: 'Barber', mobile_shop: 'Raju', tailor: 'Tailor', whiteboard: 'Whiteboard',
  police: 'Traffic police',
};

// Pixels a second, and pixels a second squared
const WALK_SPEED = SPEED.walk * KMH;
const PUSH_SPEED = SPEED.pushScooter * KMH;
/** Slow enough to put a foot down. */
const STEP_OFF_SPEED = 60;
/** Anybody touched slower than this only complains. */
const NUDGE_SPEED = 70;
/** How fast the front wheel finds its way round a corner. */
const CORNER_SLIP = 110;
/** Faster than this he keeps both hands on the handlebar, whoever is ringing. */
const ROLLING = 6;
/** Seconds after a knock before another small one counts. For the first half he is busy holding on. */
const DAZED = 0.3;
/** From lifting the foot to knowing whether it was worth it. */
const KICK_MS = 600;
/** Written down once he has put the helmet on by himself. */
const HELMET_HABIT = 'helmet-habit';
/** Faster than this he is riding past a car park, not looking for it. */
const PASSING = 120;
/** Milliseconds in which a bull remembers that it has just let him off. */
const BULL_PATIENCE = 6000;
const BULL_WARNINGS = [
  'He moved his head by one inch. I understood everything.', 'Sorry, sir. Your footpath, sir.', 'He breathed on me. That was the polite version.',
] as const;
const UNWASHED = [
  'Reception just opened a window. In Delhi. Take the hint.', 'The guard held the door for me from as far away as the door allows.',
  'Everybody took the stairs. I had the whole lift.', 'Somebody has lit the good incense. It is not a festival.', 'Reception asked if I had come by goat. She meant it kindly.',
] as const;
/** How much room things take: half their length for a stop line, their body in physics, his reach, and the step off. */
const ROOM = {
  scooter: { half: 13, body: [16, 8], reach: 26, step: [18, 12], lamp: [11, 11] },
  car: { half: 25, body: [30, 14], reach: 40, step: [32, 20], lamp: [24, 7] },
} as const;
const WORK_MINUTES_PER_TICK = 15;


export class DelhiScene extends Phaser.Scene {
  private readonly bridge: GameBridge;
  private save: SaveGame | null;
  /** Who he said he was when he moved in. */
  private readonly draft: Draft | null;
  private audio!: AudioEngine;
  private state!: SimState;

  private keys!: Record<KeyName, Phaser.Input.Keyboard.Key>;
  private map!: Phaser.Tilemaps.Tilemap;
  private walls!: Phaser.Physics.Arcade.StaticGroup;
  private doors!: Record<keyof typeof DOORWAYS, Phaser.Physics.Arcade.StaticBody>;
  private player!: Phaser.Physics.Arcade.Sprite;
  private scooter!: Phaser.Physics.Arcade.Image;
  /** Map props by name, or by their `key` property where one name is used more than once. */
  private readonly props = new Map<string, Phaser.GameObjects.Image>();
  private targets: Target[] = [];
  private activeTarget: Target | null = null;
  private walkers: Walker[] = [];
  private sites: { campus: Campus; door: Phaser.Physics.Arcade.StaticBody; staff: Phaser.GameObjects.Sprite }[] = [];
  private staff: Phaser.GameObjects.Sprite[] = [];
  private vendor!: Phaser.GameObjects.Sprite;
  /** People who stay on one spot, solid while they are there. */
  private standing: Array<{ sprite: Phaser.GameObjects.Sprite; body: Phaser.Physics.Arcade.StaticBody }> = [];
  private crossingLights!: CrossingLights;
  private hornCooldown = 0;
  private fleet!: Fleet;
  private litter: Phaser.GameObjects.Image[] = [];

  private fan!: Phaser.GameObjects.Image;
  private flame!: Phaser.GameObjects.Image;
  private pot!: Phaser.GameObjects.Image;
  private sunbeam!: Phaser.GameObjects.Image;
  private officeBeams: Phaser.GameObjects.Image[] = [];
  private festoons!: Phaser.GameObjects.Graphics;
  private shopLights: Phaser.GameObjects.Image[] = [];
  private movingShadows: Array<{ actor: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Image }> = [];
  private night!: Record<ZoneId, Phaser.GameObjects.Graphics>;
  private away!: Record<ZoneId, Phaser.GameObjects.Graphics>;
  private windows: Phaser.GameObjects.Image[] = [];
  private lamps: Phaser.GameObjects.Image[] = [];
  private streetShadows!: Phaser.GameObjects.Image;
  private streetLights!: Phaser.GameObjects.Image;
  private goldenHour!: Phaser.GameObjects.Image;
  private teaSteam!: Phaser.GameObjects.Particles.ParticleEmitter;
  private tubeGlow!: Phaser.GameObjects.Image;
  private headlight!: Phaser.GameObjects.Image;

  private facing: FacingDir = 'down';
  private walkedFor = 0;
  /** Where he heard his last step. */
  private footprint: Point = { x: 0, y: 0 };
  private stepIn = 0;
  private fanSpeed = 0;
  private phoneHome = { x: 0, y: 0 };
  /** Where he lives now, or null while that is Room 11. */
  private dwelling: Dwelling | null = null;
  /** What is being said, and what is waiting to be. */
  private floor: Floor<Point> = SILENCE;
  /** Milliseconds this street has been awake. A minigame or a window over it does not use up what somebody is saying. */
  private talked = 0;
  /** The player has done something, so the next words are the answer to it. */
  private pressedAt = -ANSWERED;
  /** The power went while something else was being said; tick() mentions it at the next quiet moment. */
  private powerCutUntold = false;
  private readonly patience = new Patience();
  private onChoose: ((id: string) => void) | null = null;
  /** Whoever the popup hangs over, or null for Aman. */
  private speakerAt: { x: number; y: number } | null = null;
  /** How the scooter should be moving, to notice when something stopped it. */
  private motion = parkedAt(0);
  /** How fast a corner is leading him aside. */
  private slip: Point = { x: 0, y: 0 };
  private wheels: Point & { surface: Surface } = { x: 0, y: 0, surface: 'road' };
  /** Seconds the scooter hangs still after a hard knock, which is what makes it feel hard. */
  private hold = 0;
  private dazed = 0;
  private rolled = 0;
  /** How much a headlamp shows: 1 at night and in thick fog. */
  private dark = 0;
  /** The engine starts without kicking until this minute. */
  private warmUntil = 0;
  /** The day he last answered the question about the helmet. */
  private helmetDay = 0;
  private joltIn = 0;
  private animals: Animal[] = [];
  private bulls: Phaser.GameObjects.Image[] = [];
  private bullContact: Phaser.GameObjects.Image | null = null;
  /** When a bull last let him off. */
  private warnedAt = -BULL_PATIENCE;
  private police!: Phaser.GameObjects.Sprite;
  private previousRoadX = 0;
  private world!: World;
  /** A system has both his hands for a moment. */
  private occupied = false;
  /** Time is passing behind a black screen, and no key may begin or buy anything. */
  private fading = false;
  private seat: Point = { x: 0, y: 0 };
  /** Where he was in the city before he went inside. */
  private wentIn: Point | null = null;
  private systems: System[] = [];
  private minigame: MinigameId | null = null;
  /** Where the camera's bounds were last set for. */
  private framed: Point = { x: 0, y: 0 };
  private readonly checkpoints = new Map<number, Phaser.GameObjects.Sprite>();

  constructor(bridge: GameBridge, save: SaveGame | null, draft: Draft | null) {
    super('DelhiScene');
    this.bridge = bridge;
    this.save = save;
    this.draft = draft;
  }

  preload(): void {
    if (!this.cache.tilemap.exists('delhi')) this.load.tilemapTiledJSON('delhi', 'maps/delhi.json');
    if (!this.textures.exists('tiles')) this.load.image('tiles', 'maps/tiles.png');
  }

  create(): void {
    this.audio = new AudioEngine();
    this.state = this.save ? restoreState(this.save) : this.draft ? beginLife(createInitialState(), this.draft) : createInitialState();

    registerGameTextures(this, this.state);
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, TOTAL_HEIGHT);
    this.dwelling = dwellingOf(this.state.life.property.home);
    this.buildMap();
    this.buildDistrict();
    this.moveBelongings();
    this.buildPeople();
    this.buildStreetLife();
    this.buildPlayer();
    this.buildLight();
    this.setupCamera();
    this.setupInput();
    this.setupTimers();
    this.bindCommands();
    this.world = this.createWorld();
    this.systems = createSystems(this.world);
    this.eachSystem(system => system.create?.());

    this.audio.setMuted(this.state.muted);
    this.applyDevices();
    this.applyTimeOfDay();
    this.scatterLitter();
    this.resumePlayer();
    this.publish();

    this.events.on(Phaser.Scenes.Events.RENDER, this.placePopups, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.onShutdown, this);
  }

  private resumePlayer(): void {
    if (gameOver(this.state)) return;
    if (this.save) {
      this.leaveBed(this.save);
      if (!this.state.riding && Math.abs(this.player.x - this.scooter.x) < 15 && Math.abs(this.player.y - this.scooter.y) < 9) {
        const { x, y } = this.stepOffPoint();
        this.resetPlayer(x, y);
      }
      this.bullContact = this.nearBull() ?? null;
      if (this.state.incident) return this.showIncident();
      if (this.state.riding) {
        this.takeScooter('riding');
        this.startScooter(); // the engine is off after a break
      }
    } else {
      this.startAlarm();
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 100) / 1000;
    // Consume every edge, including brakes pressed before a menu opens.
    const e = Phaser.Input.Keyboard.JustDown(this.keys.e);
    const enter = Phaser.Input.Keyboard.JustDown(this.keys.enter);
    const space = Phaser.Input.Keyboard.JustDown(this.keys.space);
    const interact = e || (!!this.state.menu && (enter || space));
    const vehicle = Phaser.Input.Keyboard.JustDown(this.keys.f);
    const jobs = Phaser.Input.Keyboard.JustDown(this.keys.j);
    const cancel = Phaser.Input.Keyboard.JustDown(this.keys.esc);

    this.updateHorn(dt);
    this.updateSpeech(delta);
    this.eachSystem(system => system.update?.(dt));
    if (this.state.incident) return this.updateActivity(interact, cancel);
    if (vehicle && this.state.riding && this.state.menu?.options[0]?.id === 'kick') return this.choose('cancel');
    this.animateRoom(dt);
    this.crossingLights.update(dt, this.player);
    for (const animal of this.animals) animal.update(dt, this.player, this.scooter);
    for (const walker of this.walkers) {
      if (!walker.sprite.visible) continue;
      if (this.state.riding) walker.noticeScooter(this.rider(), speedOf(this.motion));
      walker.update(dt, this.player);
    }
    this.updateOfficeDoor();

    this.lookAhead(dt);

    if (this.state.phase !== 'exploring' || this.state.menu || this.occupied || this.fading) return this.updateActivity(interact, cancel);

    if (this.state.riding && this.checkJunction()) return;
    if (this.checkImpact()) return;
    if (jobs && !this.state.riding && !this.state.pushing) return void this.command('office:phone');
    this.updateMovement(dt);
    if (this.state.menu) return;
    this.updateZone();
    this.updateTarget();
    if (vehicle) return this.toggleScooter();
    if (!interact || !this.activeTarget) return;
    if (this.state.riding && speedOf(this.motion) > STEP_OFF_SPEED) return this.say('too_fast');
    const { activeTarget } = this;
    if (activeTarget.use) return offersFlower(this, { ...activeTarget, use: activeTarget.use }) ? undefined : activeTarget.use();
    this.learn(this.activeTarget.id);
    this.interact(this.activeTarget.id);
  }

  private updateActivity(interact: boolean, cancel: boolean): void {
    this.halt();
    if (this.state.menu) {
      const { up, w, down, s } = this.keys;
      const step = [down, s].some(Phaser.Input.Keyboard.JustDown) ? 1 : [up, w].some(Phaser.Input.Keyboard.JustDown) ? -1 : 0;
      if (step !== 0) this.moveChoice(step);
      else if (interact && this.patience.hears(performance.now())) this.choose(this.state.menu.options[this.state.menuIndex].id);
      else if (cancel) this.choose('cancel');
    } else if (this.state.phase === 'working') {
      this.player.setFrame(12 + (Math.floor(this.time.now / 220) % 2));
      if (interact) {
        this.learn('stopping');
        this.stopWork('work_stop');
      }
    }
  }

  /** Hands something to whichever system knows it. False when none does. */
  private command(action: string, arg?: string): boolean {
    return this.systems.some(system => system.command?.(action, arg));
  }

  /** Phaser's loop dies for good on an uncaught error, so a feature that throws is dropped and the street goes on. */
  private eachSystem(call: (system: System) => void): void {
    for (const system of this.systems) {
      try {
        call(system);
      } catch (error) {
        console.error(error);
        this.systems = this.systems.filter(other => other !== system);
      }
    }
  }

  // --- Building the world ---

  private objects(layer: string): Array<{ name: string; x: number; y: number; width: number; height: number; props: Record<string, unknown> }> {
    return this.map.getObjectLayer(layer)!.objects.map((object) => ({
      name: object.name,
      x: object.x!,
      y: object.y!,
      width: object.width ?? 0,
      height: object.height ?? 0,
      props: Object.fromEntries(
        ((object.properties ?? []) as Array<{ name: string; value: unknown }>).map(({ name, value }) => [name, value])
      ),
    }));
  }

  private addWall([x, y, w, h]: Rect): Phaser.Physics.Arcade.StaticBody {
    const zone = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.walls.add(zone);
    return zone.body as unknown as Phaser.Physics.Arcade.StaticBody;
  }

  private buildMap(): void {
    this.map = this.make.tilemap({ key: 'delhi' });
    this.map.createLayer('ground', this.map.addTilesetImage('tiles')!)!.setDepth(0);

    this.walls = this.physics.add.staticGroup();
    for (const { name, x, y, width, height } of this.objects('walls')) {
      if (!['dog', 'cow', 'cone', 'street-south'].includes(name)) this.addWall([x, y, width, height]);
    }
    this.doors = {
      room: this.addWall(DOORWAYS.room),
      gate: this.addWall(DOORWAYS.gate),
      office: this.addWall(DOORWAYS.office),
    };

    this.add.image(0, 0, 'surfaces').setOrigin(0).setDepth(0.75);
    this.buildProps();
    this.add.image(192, 96, 'washroom', 0).setOrigin(0).setDepth(1);
    this.targets = this.objects('interactables').map(({ name, x, y, props }) => ({
      id: name,
      prompt: props.prompt as string,
      radius: props.radius as number,
      // The boss walks past the desk, and the work on it goes before him.
      first: name === 'desk',
      at: this.animals.find(({ image }) => image.x === x && image.texture.key === (name === 'stray_dog' ? 'dog' : name))?.image ?? { x, y },
      visible: name === 'washroom' && !this.dwelling ? () => this.player.x >= 198 && this.player.x <= 266 &&
        this.player.y >= 128 && this.player.y <= 200 :
        name === 'reception' || name === 'meeting' ? () => isWorkTime(this.state) : undefined,
    }));

    this.targets.push({ id: 'sabzi', prompt: '[E] Buy groceries', radius: 26, at: this.prop('veg-cart') });
    const fan = this.dwelling?.fan ?? { x: 104, y: 124 };
    const burner = this.dwelling?.burner ?? BURNER_POS;
    this.fan = this.add.image(fan.x, fan.y, 'fan', 0).setDepth(DEPTH_CEILING).setAlpha(0.8);
    this.flame = this.add.image(burner.x, burner.y, 'flame', 0).setOrigin(0.5, 1).setDepth(burner.y + 17).setVisible(false);
    this.pot = this.add.image(burner.x, burner.y - 1, 'pot', 0).setOrigin(0.5, 1).setDepth(burner.y + 18).setVisible(false);
  }

  /** Everything that stands in Room 11 on the map stands in his own rooms once he has moved. */
  private moveBelongings(): void {
    const { dwelling } = this;
    for (const [name, { x, y, depth }] of Object.entries(dwelling?.props ?? {})) {
      const prop = this.prop(name);
      prop.setPosition(x, y).setDepth(depth ?? (prop.depth < 2 ? prop.depth : y));
    }
    for (const target of this.targets) {
      const place = dwelling?.targets[target.id];
      if (place) Object.assign(target, { at: { x: place.x, y: place.y }, radius: place.radius ?? target.radius });
    }
    for (const wall of dwelling?.walls ?? []) this.addWall(wall);
    const { x, y } = this.prop('phone');
    this.phoneHome = { x, y };
  }

  private get wakePoint(): Point {
    return this.dwelling?.wake ?? WAKE_POS;
  }

  private buildProps(): void {
    // Flat props lie on the floor or hang on a wall, so everyone walks in front of them.
    this.objects('props').forEach(({ name, x, y, props }, index) => {
      if (name === 'cone') return; // stands with the others in knockables.ts, where it can be knocked over
      const depth = props.flat ? 1 + index / 1000 : y + ((props.lift as number) ?? 0);
      const image = this.add.image(x, y, name, 0).setOrigin(0.5, 1).setDepth(depth);
      this.props.set((props.key as string) ?? name, image);
      if (name === 'window-view' || name === 'office-window') this.windows.push(image);
      if (name === 'dog' || name === 'cow') this.addAnimal(image, name === 'dog' ? 12 : 22, name === 'dog' ? 4 : 7);
      if (name === 'street-light') {
        this.lamps.push(this.glow(x + 5, y - 67, 0.56));
      }
    });
  }

  private prop(name: string): Phaser.GameObjects.Image {
    return this.props.get(name)!;
  }

  private buildDistrict(): void {
    const desk = this.dwelling?.laptop ?? laptop;
    this.props.set('laptop', this.add.image(desk.x, desk.y, 'laptop', 0).setOrigin(0).setDepth(desk.y + 26));
    if (!this.dwelling) this.addWall([laptop.x + 2, laptop.y + 17, 34, 10]);
    this.targets.push({ id: 'laptop', at: { x: laptop.x + 19, y: laptop.y + 14 }, radius: 16, prompt: '[E] Laptop · Study' });
    for (const wall of districtWalls()) this.addWall(wall);
    for (const campus of campuses) this.buildCampus(campus);
    this.lineBoulevard();
  }

  private lineBoulevard(): void {
    for (const { key, x, y } of BOULEVARD) {
      this.add.image(x, y, key, 0).setOrigin(0.5, 1).setDepth(y);
      this.addWall([x - 5, y - 6, 10, 6]);
      if (key === 'street-light') this.lamps.push(this.glow(x + 5, y - 67, 0.56));
    }
  }

  private buildCampus(campus: Campus): void {
    const { x, y, id } = campus;
    this.add.image(x, y, id, 0).setOrigin(0).setDepth(1);
    for (const wall of campusWalls(campus)) this.addWall(wall);
    const door = this.addWall([x + 144, y + 148, 32, 12]);
    const staff = this.add.sprite(x + 86, y + 93, 'person-receptionist', 0).setOrigin(0.5, 1).setDepth(y + 93);
    this.sites.push({ campus, door, staff });
    const inside = () => insideCampus(campus, this.player.x, this.player.y) && companyFor(this.state).id === id;
    this.targets.push(
      { id: 'desk', at: deskFor(id), radius: 24, first: true, prompt: '[E] Engineering desk', visible: inside },
      { id, at: { x: x + 160, y: y + 174 }, radius: 24, prompt: '[E] ' + companies[id].name, visible: () => door.enable },
    );
  }

  private buildPeople(): void {
    for (const { name, x, y, props } of this.objects('people')) {
      const sprite = this.add.sprite(x, y, `person-${name}`, props.seated ? 12 : 0).setOrigin(0.5, 1).setDepth(y);
      if (props.shift) this.staff.push(sprite);
      if (name === 'vendor') this.vendor = sprite;
      if (props.seated) this.addWall([x - 5, y - 2, 10, 8]);
      else if (!props.path) this.standing.push({ sprite, body: this.addWall([x - 5, y - 8, 10, 7]) });
      if (props.seated) {
        this.add.image(x, y + 6, 'chair', 0).setOrigin(0.5, 1).setDepth(y + 1);
        this.time.addEvent({
          delay: 180 + (x % 90),
          loop: true,
          callback: () => sprite.setFrame(Math.random() < 0.6 ? 25 - Number(sprite.frame.name) : 12),
        });
      }
      if (props.path) this.walkers.push(new Walker(sprite, props.path as string));
      if (props.prompt) {
        this.targets.push({ id: name, prompt: props.prompt as string, radius: 26, at: sprite, visible: () => sprite.visible });
      }
    }
  }

  private buildStreetLife(): void {
    registerStreetLighting(this, this.objects('props'));
    this.streetShadows = this.add.image(0, 240, 'street-shadows').setOrigin(0).setDepth(2.5);
    this.streetLights = this.add.image(0, 96, 'night-street').setOrigin(0).setDepth(DEPTH_GLOW).setBlendMode(Phaser.BlendModes.ADD);
    this.buildRoadHazards();
    this.buildMarket();
    this.crossingLights = new CrossingLights(this, DEPTH_GLOW);
    for (const signal of this.crossingLights.signals) {
      const x = signal.x;
      const officer = this.add.sprite(x - STOP_OFFSET - 13, 332, 'person-police', 0).setOrigin(0.5, 1).setDepth(332);
      this.checkpoints.set(x, officer);
      const sprite = this.add.sprite(x, 334, 'person-student', 0).setOrigin(0.5, 1).setDepth(334);
      this.walkers.push(new Walker(sprite, `${x},424 ${x},334`, signal));
    }
    this.fleet = new Fleet();
    this.drawWires();
    this.police = this.add.sprite(0, 0, 'person-police', 0).setOrigin(0.5, 1).setVisible(false);
  }

  private buildRoadHazards(): void {
    const painted = this.objects('props').filter(({ name }) => name === 'pothole');
    for (const { x, y } of POTHOLES) {
      if (!painted.some(hole => hole.x === x && hole.y === y)) this.add.image(x, y, 'pothole').setOrigin(0.5, 1).setDepth(2);
    }
    for (const [x, y] of [[465, 324], [880, 442], [1510, 442]]) {
      const bull = this.add.image(x, y, 'bull', 0).setOrigin(0.5, 1).setDepth(y).setFlipX(x === 880);
      this.bulls.push(bull);
      this.addAnimal(bull, 30, 7);
      this.targets.push({ id: 'bull', prompt: '[E] Look at bull', radius: 22, at: bull });
    }
  }

  private buildMarket(): void {
    const workshop = this.add.image(884, 303, 'mechanic', 0).setOrigin(0.5, 1).setDepth(303);
    this.props.set('mechanic', workshop);
    this.addWall([851, 258, 66, 45]);
    this.targets.push({ id: 'mechanic', prompt: '[E] Motor Works · Scooter repairs', radius: 36, at: workshop });

    // A second row of flats behind the market and the forecourt.
    for (let x = 320; x < 1740; x += 86) {
      const flat = this.add.image(x, 233 + x % 31, x % 4 ? 'flats-b' : 'flats-a', 0)
        .setOrigin(0.5, 1).setDepth(0.5);
      tintImage(flat, 0xb4a28c);
    }
  }

  private addAnimal(image: Phaser.GameObjects.Image, width: number, height: number): void {
    const body = this.addWall([image.x - width / 2, image.y - height, width, height]);
    this.animals.push(new Animal(image, body));
  }

  private drawWires(): void {
    const poles = this.objects('props').filter(({ name }) => name === 'power-pole').map(({ x }) => x);
    const wires = this.add.graphics().setDepth(DEPTH_CEILING);
    wires.lineStyle(1, 0x1d1719, 0.75);
    for (const x of poles) {
      // Service drops crisscross the trunk cables and loop around the junction box.
      for (const dx of [-101, -52, 61, 147]) {
        new Phaser.Curves.QuadraticBezier(
          new Phaser.Math.Vector2(x, 243),
          new Phaser.Math.Vector2(x + dx / 2, 258 + dx % 11),
          new Phaser.Math.Vector2(x + dx, dx > 0 ? 201 : 220)
        ).draw(wires, 14);
      }
      for (let r = 4; r < 7; r++) wires.strokeCircle(x - 6, 249, r);
    }
    poles.slice(1).forEach((x2, i) => {
      for (const [dx, sag] of [[-9, 26], [0, 34], [9, 22], [6, 49], [-5, 38]]) {
        const x1 = poles[i];
        new Phaser.Curves.QuadraticBezier(
          new Phaser.Math.Vector2(x1 + dx, 228),
          new Phaser.Math.Vector2((x1 + x2) / 2, 228 + sag),
          new Phaser.Math.Vector2(x2 - dx, 228 + dx)
        ).draw(wires, 24);
      }
    });
  }

  /** Fresh rubbish in new places every day. */
  private scatterLitter(): void {
    this.litter.forEach((piece) => piece.destroy());
    const random = new Phaser.Math.RandomDataGenerator([`day-${this.state.day}`]);
    this.litter = Array.from({ length: 110 }, (_, i) => {
      const [top, bottom] = random.pick([[308, 332], [308, 332], [338, 414], [424, 446]]);
      return this.add
        .image(i < 60 ? random.pick([362, 576, 694, 1140, 1360, 1700]) + random.between(-27, 27) : random.between(6, WORLD_WIDTH - 6),
          i < 60 ? random.between(306, 322) : random.between(top, bottom), 'litter', random.between(0, 5))
        .setDepth(2)
        .setFlipX(random.frac() < 0.5);
    });
  }

  private buildPlayer(): void {
    const parked = this.save?.scooter ?? SCOOTER_START;
    this.scooter = this.physics.add.staticImage(parked.x, parked.y, scooterTexture(this, this.state, 'parked'), 0);
    if (parked.x === SCOOTER_START.x && parked.y === SCOOTER_START.y) this.motion = parkedAt(FACING_ROAD);
    this.parkScooter(parked.x, parked.y);

    this.player = this.physics.add.sprite(this.wakePoint.x, this.wakePoint.y, `aman-${this.state.outfit}`, 0).setOrigin(0.5, 1);
    this.player.setCollideWorldBounds(true).setVisible(false);
    this.player.body!.setSize(10, 8, false);
    this.player.body!.setOffset(...HERO_BODY);
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, this.scooter);
  }

  private parkScooter(x: number, y: number, fallen = false): void {
    const { heading } = this.motion;
    const car = inCar(this.state);
    const headings = headingsOf(this.state);
    const frame = headingFrame(heading, headings) + (fallen && !car ? headings : 0);
    this.scooter.setTexture(scooterTexture(this, this.state, 'parked'), frame).setDepth(y).setVisible(true);
    const body = this.scooter.body as Phaser.Physics.Arcade.StaticBody;
    const [w, h] = car ? [20 + 26 * Math.abs(Math.cos(heading)), 12 + 12 * Math.abs(Math.sin(heading))] : [20, 6];
    body.setSize(w, h, false).setOffset(this.scooter.displayOriginX - w / 2, this.scooter.displayOriginY - h / 2);
    body.enable = true;
    body.reset(x, y);
  }

  private beam(x: number, y: number, left: boolean): Phaser.GameObjects.Image {
    return this.add.image(x, y, 'beam').setFlipX(left).setOrigin(left ? 1 : 0, 0.5)
      .setDepth(DEPTH_GLOW).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
  }

  private glow(x: number, y: number, scale: number): Phaser.GameObjects.Image {
    return this.add.image(x, y, 'glow').setScale(scale).setDepth(DEPTH_GLOW).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
  }

  private buildShadows(): void {
    const solid = new Set(['car', 'auto', 'cow', 'dog', 'bull', 'bush', 'tree', 'trash-bin', 'veg-cart', 'tea-stall',
      'plant', 'sofa', 'coffee-table', 'water-cooler', 'pantry', 'cubicle', 'chair', 'meeting-table', 'boss-desk',
      'reception-desk', 'wardrobe', 'bed', 'side-table', 'purifier', 'bucket', 'kitchen', 'shoe-rack', 'water-tank']);
    for (const actor of [...this.children.list]) {
      if (!(actor instanceof Phaser.GameObjects.Sprite || actor instanceof Phaser.GameObjects.Image)) continue;
      const moving = actor instanceof Phaser.GameObjects.Sprite || actor === this.scooter || actor.body ||
        this.animals.some(({ image }) => image === actor);
      if (!moving && !solid.has(actor.texture.key)) continue;
      this.addShadow(actor, !!moving);
    }
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.followShadows, this);
    this.followShadows();
  }

  private addShadow(actor: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, moving: boolean): void {
    const width = actor.displayWidth;
    const shadow = this.add.image(actor.x - 2, actor.y, 'shadow').setDepth(3)
      .setDisplaySize(width + 4, Math.min(14, width * 0.25 + 3)).setAlpha(0.78);
    if (!moving) return;
    const entry = { actor, shadow };
    this.movingShadows.push(entry);
    actor.once(Phaser.GameObjects.Events.DESTROY, () => {
      const index = this.movingShadows.indexOf(entry);
      if (index >= 0) this.movingShadows.splice(index, 1);
      shadow.destroy();
    });
  }

  private followShadows(): void {
    for (const { actor, shadow } of this.movingShadows) {
      if (shadow.visible !== actor.visible) shadow.setVisible(actor.visible);
      if (shadow.x !== actor.x - 1 || shadow.y !== actor.y - 1) shadow.setPosition(actor.x - 1, actor.y - 1);
      if (actor === this.player || actor === this.scooter) this.fitShadow(shadow, actor);
    }
  }

  /** A scooter is long from the side and narrow from the front, and its shadow stays on the road when it hops. */
  private fitShadow(shadow: Phaser.GameObjects.Image, actor: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite): void {
    const onScooter = actor === this.scooter || this.state.riding || this.state.pushing;
    const { heading, height } = this.motion;
    const [narrow, longer] = inCar(this.state) ? [30, 34] : [17, 15];
    const width = onScooter ? narrow + longer * Math.abs(Math.cos(heading)) - height * 0.6 : actor === this.player ? 17 + 2 * padding(this.state) : actor.displayWidth + 3;
    shadow.setDisplaySize(width, onScooter ? (inCar(this.state) ? 20 : 9) : shadow.displayHeight);
    if (onScooter) shadow.y = actor.y + 1;
  }

  private buildFestoonLights(): void {
    const lights = this.add.graphics().setDepth(DEPTH_GLOW);
    const colors = [0xff9c42, 0xff526b, 0xffdd67, 0x65ede0];
    for (const name of SHOPFRONTS) {
      const shop = this.prop(name);
      const left = shop.x - shop.width / 2;
      for (let i = 0; i < 11; i++) {
        const x = Math.round(left + 5 + (shop.width - 10) * i / 10);
        const y = shop.y - 56 + Math.round(4 * Math.sin(Math.PI * i / 10));
        const color = colors[i % colors.length];
        lights.fillStyle(color, 0.15).fillCircle(x, y, 4);
        lights.fillStyle(color, 0.92).fillRect(x - 1, y - 1, 2, 2);
        lights.fillStyle(0xfff8d6).fillRect(x, y, 1, 1);
      }
    }
    this.festoons = lights;
  }

  private buildWindowLights(): void {
    this.buildFestoonLights();
    const beam = this.dwelling?.beam ?? { x: 56, y: 88 };
    this.sunbeam = this.add.image(beam.x, beam.y, 'sunlight').setOrigin(0).setDepth(DEPTH_CEILING - 1);
    for (const window of this.windows) {
      if (window.texture.key !== 'office-window') continue;
      const beam = this.add.image(window.x - 49, window.y, 'sunlight').setOrigin(0)
        .setDepth(DEPTH_CEILING - 1).setBlendMode(Phaser.BlendModes.ADD);
      this.officeBeams.push(tintImage(beam, 0xadfaff));
    }
    for (const name of [...SHOPFRONTS, 'shop-clinic']) {
      const { x, y } = this.prop(name);
      const tint = ['shop-salon', 'shop-mobile', 'shop-clinic'].includes(name) ? 0x77dfff : 0xffb774;
      const sign = tintImage(this.glow(x - 7, y - 40, 1).setScale(1.2, 0.34), tint);
      const spill = tintImage(this.glow(x - 7, y, 1).setScale(1, 0.52), tint);
      (name === 'shop-clinic' ? this.lamps : this.shopLights).push(sign, spill);
    }
  }

  private buildLight(): void {
    const district = districtLighting();
    const shade = (color: number): Record<ZoneId, Phaser.GameObjects.Graphics> => {
      const one = (zone: ZoneId): Phaser.GameObjects.Graphics => {
        const graphics = this.add.graphics().setDepth(DEPTH_SHADE).setAlpha(0);
        graphics.fillStyle(color, 1);
        const extra = zone === 'office' || zone === 'street' ? district[zone] : zone === 'room' && this.dwelling ? [STAGES[this.dwelling.stage].rect] : [];
        const stages = zone === 'street' ? Object.entries(STAGES).filter(([id]) => id !== 'hall' && id !== 'gym' && id !== 'airport' && id !== 'cabin' && id !== this.dwelling?.stage).map(([, { rect }]) => rect) : [];
        for (const [x, y, w, h] of [...ZONE_RECTS[zone], ...extra, ...stages]) graphics.fillRect(x, y, w, h);
        return graphics;
      };
      return { room: one('room'), corridor: one('corridor'), street: one('street'), office: one('office') };
    };
    this.night = shade(0x0b1030);
    this.away = shade(0x14100f);
    for (const [zone, graphics] of Object.entries(this.away)) graphics.setAlpha(this.awayAlpha(zone as ZoneId));

    this.buildShadows();
    this.buildWindowLights();
    this.headlight = this.beam(0, 0, false);

    const tube = this.dwelling?.tube ?? { x: 60, y: 73 };
    this.tubeGlow = this.glow(tube.x, tube.y, 1).setScale(0.55, 0.26);
    this.buildAtmosphere();
  }

  private buildAtmosphere(): void {
    const { x, y } = this.prop('tea-stall');
    this.teaSteam = this.add.particles(x - 9, y - 21, 'smog', {
      speedX: { min: -3, max: 4 }, speedY: { min: -11, max: -7 },
      scale: { start: 0.45, end: 1.8 }, alpha: { start: 0.68, end: 0 },
      lifespan: 1350, frequency: 140, maxAliveParticles: 10,
    }).setDepth(y + 1).setBlendMode(Phaser.BlendModes.ADD);

    const edges = this.add.image(0, 0, 'vignette').setOrigin(0).setScrollFactor(0).setDepth(DEPTH_GLOW + 1);
    // With WebGL the weather system paints low sun itself, light shafts and all.
    this.goldenHour = this.add.image(0, 0, 'sunset').setOrigin(0).setScrollFactor(0).setDepth(DEPTH_SHADE + 1)
      .setVisible(this.renderer.type !== Phaser.WEBGL);
    const resize = (): void => {
      edges.setDisplaySize(this.scale.width, this.scale.height);
      this.goldenHour.setDisplaySize(this.scale.width, this.scale.height);
    };
    resize();
    this.onResize(resize);
  }

  private onResize(resize: () => void): void {
    this.scale.on(Phaser.Scale.Events.RESIZE, resize);
    const remove = (): void => {
      this.scale.off(Phaser.Scale.Events.RESIZE, resize);
      this.events.off(Phaser.Scenes.Events.SHUTDOWN, remove);
      this.events.off(Phaser.Scenes.Events.DESTROY, remove);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, remove);
    this.events.once(Phaser.Scenes.Events.DESTROY, remove);
  }

  private setupCamera(): void {
    const camera = this.cameras.main;
    cullOffScreen(this.cameras);
    this.frameCamera(this.save?.x ?? this.wakePoint.x, this.save?.y ?? this.wakePoint.y);
    this.onResize(() => this.boundCamera());
    camera.startFollow(this.player, true, 0.14, 0.14);
    camera.centerOn(this.save?.x ?? this.wakePoint.x, this.save?.y ?? this.wakePoint.y);
  }

  private setupInput(): void {
    const keyboard = this.input.keyboard!;
    const { UP, DOWN, LEFT, RIGHT, W, A, S, D, E, F, H, J, SPACE, ENTER, ESC } = Phaser.Input.Keyboard.KeyCodes;
    this.keys = keyboard.addKeys(
      { up: UP, down: DOWN, left: LEFT, right: RIGHT, w: W, a: A, s: S, d: D, e: E, f: F, h: H, j: J, space: SPACE, enter: ENTER, esc: ESC }
    ) as Record<KeyName, Phaser.Input.Keyboard.Key>;

    keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (!STEERING.test(event.code)) this.pressedAt = this.time.now;
      const option = this.state.menu?.options[Number(event.key) - 1];
      if (option) this.choose(option.id);
    });
    // macOS sends no keyup for letters released while Cmd is held, which would leave him walking.
    keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_UP, (event: KeyboardEvent) => {
      if (event.key === 'Meta') keyboard.resetKeys();
    });
  }

  private setupTimers(): void {
    this.time.addEvent({ delay: MS_PER_GAME_MINUTE, loop: true, callback: () => this.tick() });
    this.time.addEvent({
      delay: 1150,
      loop: true,
      callback: () => {
        if (this.state.phase === 'alarm' && this.state.alarmRinging) this.cameras.main.shake(120, 0.0035);
      },
    });
  }

  private mapPlaces(): { name: string; x: number; y: number }[] {
    const names: Record<string, string> = {
      main_gate: 'Lane No. 9 · Home', office_door: companies.base.name, petrol_pump: 'Petrol pump',
      washroom: 'Washroom', library: 'Public library', interview: 'Career Centre',
    };
    for (const { id } of campuses) names[id] = companies[id].name;
    const { company } = jobOn(this.state);
    if (company) names[buildingOf(company) === 'base' ? 'office_door' : buildingOf(company)] += ' · Your office';
    for (const [id, shop] of Object.entries(SHOPS)) names[id] = shop.name.split(' · ')[0];
    const places = Object.values(PLACES).map(({ name, door: { x, y } }) => ({ name, x, y }));
    return Object.entries(names).map(([id, name]) => {
      const { x, y } = this.targets.find(target => target.id === id)!.at;
      return { name, x, y };
    }).concat(places).sort((a, b) => a.x - b.x);
  }

  private bindCommands(): void {
    const keyboard = this.input.keyboard!;
    let asked = { frame: -1, paused: false };
    this.bridge.bindCommands({
      answer: () => this.answerCall(),
      ambulance: () => this.requestAmbulance(),
      streetMap: () => ({
        player: this.onMap,
        scooter: this.scooter.visible ? { x: this.scooter.x, y: this.scooter.y } : this.onMap,
        places: this.mapPlaces(),
        fields: fieldsOf(this.state),
      }),
      toggleMute: () => {
        this.setState({ muted: !this.state.muted });
        this.autosave(); // heard once the settings window closes
      },
      newGame: () => {
        this.scene.pause(); // stops autosave from writing the save back
        void deleteSave().then(() => window.location.reload());
      },
      chooseOption: (id) => this.choose(id),
      run: (action, arg) => { this.command(action, arg); },
      setPaused: (paused) => {
        if (gameOver(this.state) || this.minigame) return;
        // Phaser obeys with the next frame. Two sheets that open in the same one would ask twice.
        const { frame } = this.game.loop;
        if (paused === (asked.frame === frame ? asked.paused : this.scene.isPaused())) return;
        asked = { frame, paused };
        if (paused) {
          this.audio.setMuted(true);
          keyboard.disableGlobalCapture(); // so the settings window gets every key
          this.scene.pause();
        } else {
          this.audio.setMuted(this.state.muted);
          keyboard.enableGlobalCapture();
          keyboard.resetKeys();
          this.scene.resume();
        }
      },
    });
  }

  // --- The clock ---

  private tick(): void {
    const before = this.state;
    if (gameOver(before)) return;
    if (before.phase === 'alarm' && before.alarmRinging) {
      this.state = ringingMinute(before);
      this.afterTime(before);
      if (!gameOver(this.state)) this.autosave();
      this.publish();
      return;
    }
    if (before.menu || before.incident) return;
    if (before.phase === 'exploring') this.state = advanceMinutes(before, 1);
    else if (before.phase === 'working') this.state = idle(before, Math.max(1, Math.min(WORK_MINUTES_PER_TICK, skipTo(before) - before.minuteOfDay)));
    else return;

    this.afterTime(before);
    if (gameOver(this.state)) return this.publish();
    if (this.state.health <= 0) return this.collapse();
    const reminder = interviewReminder(this.state, before);
    if (this.state.health < 20 && before.health >= 20) this.say('low_health');
    else if (reminder && !this.state.speech) this.speak(reminder, 4500);
    if (this.powerCutUntold && !this.state.speech && ['room', 'corridor'].includes(this.state.zone)) {
      this.powerCutUntold = false;
      if (!connected(this.state)) this.say('power_cut');
    }
    if (this.state.phase === 'working' && !isWorkTime(this.state)) this.stopWork('work_done');
    else if (before.phase === 'working' && skipTo(before) <= this.state.minuteOfDay) this.stopWork('work_stop');
    this.publish();
    this.autosave();
  }

  /** Brings the world up to date after any amount of time has passed. */
  private afterTime(before: SimState): void {
    if (this.state.day !== before.day) {
      this.scatterLitter();
      if (this.state.phase === 'exploring') this.updateZone();
    }
    if (this.state.cameraFines > before.cameraFines) {
      const due = (this.state.cameraFines - before.cameraFines) * POLICE.redLightInr;
      this.speak(`Red light · Fine by post, −₹${due}. The camera never blinks.`, 3800);
      this.audio.play('cash');
    }
    if (this.state.lastCredit !== before.lastCredit) this.audio.play('cash');
    if (this.state.day !== before.day || this.state.minuteOfDay !== before.minuteOfDay) {
      this.eachSystem(system => system.time?.(before));
    }
    if (hasPower(before) !== hasPower(this.state)) this.applyDevices();
    if (connected(before) && !connected(this.state)) this.powerCutUntold = true;
    this.applyTimeOfDay();
    this.dressRider();
  }

  private autosave(): void {
    const { riding, pushing } = this.state;
    void saveGame(this.state, pushing ? this.stepOffPoint() : this.player, riding || pushing ? this.player : this.scooter);
  }

  private applyTimeOfDay(): void {
    const { minuteOfDay, devices } = this.state;
    const sky = skyAround(stageAt(this.player.x, this.player.y), overheadAt(this.player.x, this.player.y), this.state.day, minuteOfDay, airAt(this.player.x, this.player.y));
    const light = lightAt(this.state.day, minuteOfDay, sky);
    const { day } = light;
    const lit = devices.lightOn && hasPower(this.state);
    const inRoom = lit ? 1 : day * (devices.curtainsOpen ? 1 : 0.45);
    const employer = companyFor(this.state);
    const officeOpen = this.officeOpen() || isWorkTime(this.state) || (this.state.zone === 'office' &&
      this.within({ open: employer.startMinute - 60, close: employer.endMinute + 60 }));

    this.night.room.setAlpha(0.62 * (1 - inRoom));
    this.night.corridor.setAlpha(0.3 * (1 - day));
    this.night.street.setAlpha((powerCut(this.state.day, minuteOfDay) ? 0.66 : 0.48) * (1 - day));
    this.night.office.setAlpha(officeOpen ? 0 : 0.6);
    this.updateLighting(light, devices.curtainsOpen);
    this.eachSystem(system => system.light?.(day));
    const weekday = !isSunday(this.state.day);
    const working = weekday && minuteOfDay >= companies.base.startMinute && minuteOfDay < companies.base.endMinute;
    for (const { campus, staff } of this.sites) {
      const company = companies[campus.id];
      staff.setVisible(weekday && minuteOfDay >= company.startMinute && minuteOfDay < company.endMinute);
    }
    for (const person of this.staff) person.setVisible(working);
    this.vendor.setVisible(this.within(SHOP_HOURS));
    this.teaSteam.emitting = this.vendor.visible;
    for (const { sprite, body } of this.standing) body.enable = sprite.visible;
    for (const name of SHOPFRONTS) this.prop(name).setTexture(this.within(SHOP_HOURS) ? name : `${name}-shut`, 0);
  }

  /** `lamps` is how brightly the street lights itself: all night, and in fog and storms. Load-shedding puts it out. */
  private updateLighting({ day, lamps, sun, gold, sky }: Light, curtainsOpen: boolean): void {
    const afternoon = this.state.minuteOfDay >= 720;
    const mains = powerCut(this.state.day, this.state.minuteOfDay) ? 0 : lamps;
    const open = this.within(SHOP_HOURS) ? mains : 0;
    this.goldenHour.setFlipX(!afternoon).setAlpha(gold * (afternoon ? 0.88 : 0.55));
    this.streetShadows.setAlpha(0.08 * day + 0.28 * sun);
    this.streetLights.setAlpha(mains);
    this.festoons.setAlpha(open);
    this.sunbeam.setAlpha(curtainsOpen ? sun * 0.82 : 0);
    this.sunbeam.setFlipX(afternoon).setX((this.dwelling?.beam.x ?? 56) + (afternoon ? 26 : 0));
    this.officeBeams.forEach((beam) => beam.setAlpha(sun * 0.35));
    this.lamps.forEach((lamp) => lamp.setAlpha(0.66 * mains));
    this.shopLights.forEach((light) => light.setAlpha(0.58 * open));
    this.dark = lamps;
    for (const window of this.windows) tintImage(window, sky);
  }

  private officeOpen(): boolean {
    return !isSunday(this.state.day) && this.within(OFFICE_HOURS);
  }

  private within({ open, close }: { open: number; close: number }): boolean {
    return this.state.minuteOfDay >= open && this.state.minuteOfDay < close;
  }

  // --- Sleeping, the alarm and collapsing ---

  private startAlarm(): void {
    this.player.setVisible(false).setPosition(this.wakePoint.x, this.wakePoint.y);
    this.prop('bed').setFrame(1);
    this.prop('phone').setFrame(1);
    this.audio.setAlarmRinging(true);
    this.askAlarm('alarm_start');
  }

  private askAlarm(knot: string): void {
    const options: MenuOption[] = [
      { id: 'wake', label: 'Fine. Get up', icon: 'sun' },
      { id: 'snooze', label: '10 more minutes', icon: 'snooze' },
    ];
    this.openMenu({ title: line(knot), options }, (id) => (id === 'wake' ? this.stopAlarm() : this.snoozeAlarm()), { cancel: null });
  }

  private stopAlarm(): void {
    this.audio.setAlarmRinging(false);
    this.audio.play('wake');
    this.leaveBed(this.wakePoint);
    this.state = { ...this.state, phase: 'exploring', alarmRinging: false };
    const reminder = interviewReminder(this.state);
    if (reminder) return this.speak(reminder, 4800);
    const arrived = !this.state.learned.includes('career') && this.state.day === 1;
    this.learn('career');
    if (arrived) {
      this.speak('Day one. A tin trunk, a key, and ₹6,000. Let us see what is outside.', 4800);
    } else this.say('alarm_wake');
  }

  private snoozeAlarm(): void {
    const before = this.state;
    this.state = applySnooze(before);
    this.afterTime(before);
    this.audio.setAlarmRinging(false);
    this.audio.play('snooze');
    this.prop('phone').setFrame(0);
    this.say('alarm_snooze', 1750);
    this.autosave();
    this.time.delayedCall(1900, () => {
      this.state = { ...this.state, alarmRinging: true };
      this.prop('phone').setFrame(1);
      this.audio.setAlarmRinging(true);
      this.askAlarm('alarm_again');
    });
  }

  private leaveBed({ x, y }: { x: number; y: number }): void {
    this.prop('bed').setFrame(0);
    this.prop('phone').setFrame(0);
    this.facing = 'down';
    this.player.setPosition(x, y).setVisible(true).setFrame(0).setDepth(y);
    this.frameCamera(x, y);
  }

  /** Keeps the camera inside the city, or inside the one stage he is standing on. */
  private frameCamera(x: number, y: number): void {
    this.framed = { x, y };
    const stage = stageAt(x, y);
    const [, , w, h] = stage ? STAGES[stage].rect : [];
    focusOn(w && h ? { w, h } : null);
    this.boundCamera();
  }

  private boundCamera(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBounds(...centred(viewBounds(this.framed.x, this.framed.y), width, height));
  }

  private sleep(): void {
    this.state = { ...this.state, phase: 'sleeping' };
    this.player.setVisible(false);
    this.prop('bed').setFrame(1);
    const night = isBedtime(this.state.minuteOfDay);
    this.say(night ? 'sleep_start' : 'nap_start', 1200);
    const pending = this.state.pendingDeductionInr;
    this.fadeThrough(applySleep, () => {
      if (this.state.phase === 'alarm') return this.startAlarm();
      this.leaveBed(this.wakePoint);
      const missed = Math.round(this.state.pendingDeductionInr - pending);
      if (missed > 0) this.speak(`Slept through work. ₹${missed} off my next wages.`, 3200);
      else if (night) this.speak(awakeEarly(this.state), 4200);
      else this.say('nap_end');
    });
  }

  private collapse(): void {
    if (this.state.phase === 'sleeping') return; // he is lying down already
    if (this.state.riding || this.state.pushing) {
      this.dismount();
      const home = this.dwelling ? frontOf(this.state).kerb : inCar(this.state) ? KERBSIDE : SCOOTER_START;
      if (home === SCOOTER_START) this.motion = parkedAt(FACING_ROAD);
      this.parkScooter(home.x, home.y); // someone wheels it home, out of the traffic
    }
    this.state = { ...this.state, phase: 'sleeping', menu: null };
    this.audio.setLoop('typing', 0);
    this.fadeThrough(applyCollapse, () => {
      this.leaveBed(this.wakePoint);
      this.showZone(); // applyCollapse already moved him to the room
      this.say('collapse', 5000);
    });
  }

  /** Fades to black, lets the time pass, then fades back in. */
  private fadeThrough(change: (state: SimState) => SimState, then: () => void): void {
    this.publish();
    this.fading = true;
    // Whatever he says as he drops off is still there to be read in the dark.
    const dark = Math.max(DARK, Math.min(DARK_LONGEST, atLeast(this.state.speech ?? '')));
    this.cameras.main.fadeOut(500, 12, 10, 8);
    this.time.delayedCall(dark, () => {
      this.fading = false;
      const before = this.state;
      this.state = change(before);
      this.afterTime(before);
      this.pressedAt = this.time.now;
      then();
      this.cameras.main.centerOn(this.player.x, this.player.y).fadeIn(500, 12, 10, 8);
      this.publish();
      this.autosave();
    });
  }

  // --- Moving about ---

  private updateMovement(dt: number): void {
    const { keys } = this;
    const direction = new Phaser.Math.Vector2(
      Number(keys.right.isDown || keys.d.isDown) - Number(keys.left.isDown || keys.a.isDown),
      Number(keys.down.isDown || keys.s.isDown) - Number(keys.up.isDown || keys.w.isDown)
    );
    const moving = direction.length() > 0;
    if (this.player.depth !== this.player.y) this.player.setDepth(this.player.y);
    if (moving) this.learn('walking');
    if (this.state.riding) return this.ride(direction.x, direction.y, dt);

    const { pushing } = this.state;
    const stride = pace(this.state) * burden(this.state) * gettingGoing(this.state, this.walkedFor) * (tired(this.state) ? 0.8 : 1) * (this.state.brokenLeg ? 0.45 : 1);
    const speed = (pushing ? PUSH_SPEED : WALK_SPEED) * stride;
    direction.normalize().scale(speed);
    const aside = aroundCorner(direction, (dx, dy) => this.fits(dx, dy, !direction.x)) * speed;
    this.player.setVelocity(direction.x || aside, direction.y || aside);
    this.walkedFor = moving ? this.walkedFor + dt : 0;
    if (pushing) {
      const { heading } = this.motion;
      const way = moving ? Math.atan2(direction.y, direction.x) : heading;
      this.motion = parkedAt(heading + turnTo(heading, way) * Math.min(1, dt * 7));
      this.player.setFrame(Math.floor(this.walkedFor * 4) % 2 * headingsOf(this.state) + headingFrame(heading, headingsOf(this.state)));
    } else {
      if (moving) this.facing = directionOf(direction.x, direction.y);
      this.player.setFrame(personFrame(this.facing, this.walkedFor));
    }
    this.stepIn = moving ? this.stepIn - dt : 0.14;
    if (this.stepIn <= 0) {
      this.stepIn = 0.34;
      // Leaning on a wall is not a walk, and neither is being put down somewhere else.
      this.state = walk(this.state, Math.min(speed * 0.34, Phaser.Math.Distance.BetweenPoints(this.player, this.footprint)));
      this.footprint = { x: this.player.x, y: this.player.y };
      this.audio.playFootstep(this.state.zone);
    }
  }

  /**
   * Whether no wall is in his way that many pixels from where he stands. The wall that he leans on in front does
   * not count, a wall that he touches with a shoulder does.
   */
  private fits(dx: number, dy: number, upright: boolean): boolean {
    const { x, y, width, height } = this.player.body!;
    const [slimX, slimY] = upright ? [0, 0.2] : [0.2, 0];
    return this.physics.overlapRect(x + dx + slimX, y + dy + slimY, width - 2 * slimX, height - 2 * slimY, false, true)
      .every(body => !body.enable);
  }

  /** Keys in, momentum out. The rules are in riding.ts. */
  private ride(x: number, y: number, dt: number): void {
    if ((this.hold -= dt) > 0) return void this.player.setVelocity(0, 0);
    this.dazed -= dt;
    const controls = this.dazed > DAZED / 2 ? { x: 0, y: 0, brake: false } : { x, y, brake: this.keys.space.isDown };
    const surface = surfaceAt(this.player.x, this.player.y);
    const roads = roadsUnder(this.player.x, this.player.y);
    const moved = ride(this.motion, controls, machineOf(this.state), { surface, roads }, dt);
    this.motion = this.feelRoad(moved, surface, dt);
    const { vx, vy, throttle } = this.motion;
    const speed = speedOf(this.motion);
    const past = this.slip = this.pastCorner();
    this.player.setVelocity(vx + past.x, vy + past.y);
    this.rolled += speed * dt;
    this.drawRider(poseOf(this.motion, this.rolled));
    this.shineHeadlight();
    this.audio.runEngine(speed / TOP_SPEED, throttle, voiceOf(this.state));

    this.state = burnPetrol(this.state, speed * dt);
    if (this.state.petrolL > 0) return;
    this.dismount();
    this.autosave();
    this.offerPush('petrol_pump');
  }

  /** A corner that catches a few pixels of the wheel turns it aside, and does not stop him. */
  private pastCorner(): Point {
    const { vx, vy } = this.motion;
    const level = Math.abs(vx) > Math.abs(vy);
    if (Math.max(Math.abs(vx), Math.abs(vy)) < 12) return { x: 0, y: 0 };
    const aside = aroundCorner({ x: level ? vx : 0, y: level ? 0 : vy }, (dx, dy) => this.fits(dx, dy, !level)) * CORNER_SLIP;
    // Whoever steers along a wall already knows which way he wants to go.
    if (aside * (level ? vy : vx) < 0) return { x: 0, y: 0 };
    return level ? { x: 0, y: aside } : { x: aside, y: 0 };
  }

  /** Holes, humps and kerbs under the wheels. */
  private feelRoad(motion: Motion, surface: Surface, dt: number): Motion {
    const { x, y } = this.player;
    const kerb = surface !== this.wheels.surface && [surface, this.wheels.surface].sort().join() === 'paving,road';
    const bump = potholeAt(x, y) ? 'pothole' : crossedBreaker(this.wheels, { x, y }) ? 'breaker' : kerb ? 'kerb' : null;
    this.wheels = { x, y, surface };
    this.joltIn -= dt;
    if (!bump || this.joltIn > 0) return motion;
    const { motion: after, jolt } = jolted(motion, bump);
    if (jolt) this.feelJolt(bump, jolt);
    return after;
  }

  private feelJolt(bump: Bump, jolt: number): void {
    this.joltIn = 0.32;
    const worn = bump === 'pothole' ? 0.5 + jolt : 0;
    this.state = { ...this.state, wear: Math.min(100, this.state.wear + worn) };
    this.cameras.main.shake(90 + 120 * jolt, 0.002 + 0.004 * jolt);
    this.audio.play('thud');
    this.events.emit('ride:jolt', jolt, bump);
  }

  /** A hop lifts the picture off its shadow and leaves the body on the road. */
  private drawRider(pose: RidePose): void {
    const { heading, height } = this.motion;
    const { player } = this;
    player.setFrame(poseFrame(this.state, pose, heading));
    player.displayOriginY += Math.round(height);
    const [w, h] = this.room.body;
    player.body!.setOffset(player.displayOriginX - w / 2, player.displayOriginY - h * 0.62);
  }

  private shineHeadlight(): void {
    const { heading, height } = this.motion;
    const [length, raised] = this.room.lamp;
    const [lampX, lampY] = endOf(heading, length);
    const leds = owns(this.state, 'leds') || !kickStarted(this.state);
    this.headlight.setPosition(this.player.x + lampX, this.player.y + lampY - raised - height).setRotation(heading)
      .setScale((leds ? 1.4 : 1) * (1 - 0.2 * Math.abs(Math.sin(heading))), leds ? 1.35 : 1)
      .setAlpha(this.state.brokenLamp ? 0 : (leds ? 1 : 0.7) * this.dark);
  }

  /** What pedestrians look at to decide whether to jump. */
  private rider(): { x: number; y: number; flipX: boolean } {
    return { x: this.player.x, y: this.player.y, flipX: Math.cos(this.motion.heading) < 0 };
  }

  private halt(): void {
    this.player.setVelocity(0, 0);
    if (speedOf(this.motion) === 0 && !airborne(this.motion)) return;
    this.motion = parkedAt(this.motion.heading);
    if (this.state.riding) this.drawRider('foot-down');
  }

  private updateHorn(dt: number): void {
    this.hornCooldown -= dt;
    if (!Phaser.Input.Keyboard.JustDown(this.keys.h) || this.hornCooldown > 0) return;
    if (!this.state.riding || this.state.phase !== 'exploring' || this.state.menu) return;
    const musical = owns(this.state, 'horn') && kickStarted(this.state);
    this.hornCooldown = musical ? 1.8 : 0.7;
    if (musical) for (const [at, rate] of MUSICAL_HORN) this.time.delayedCall(at * 1000, () => this.audio.beep(rate));
    else this.audio.beep(this.hornNote());
    this.events.emit('ride:horn');
    for (const walker of this.walkers) walker.hearHorn(this.rider());
    this.fleet.makeWay(this.player, this.motion.heading);
  }

  private get room(): typeof ROOM[keyof typeof ROOM] {
    return inCar(this.state) ? ROOM.car : ROOM.scooter;
  }

  /** The dearer the car, the lower it speaks. */
  private hornNote(): number {
    const { model } = wheelsOf(this.state);
    return model.wheels === 4 ? 1.05 - 0.07 * model.status : 1.45;
  }

  private nearBull(): Phaser.GameObjects.Image | undefined {
    const { x, y } = this.player;
    const reach = this.state.riding || this.state.pushing ? 27 : 21;
    return this.bulls.find((bull) => Math.abs(bull.x - x) <= reach && Math.abs(bull.y - y) <= 10);
  }

  /** On foot the first touch is a warning. Whoever comes back for more within a few seconds has asked for it. */
  private bullWarns(): boolean {
    const { riding, pushing } = this.state;
    if (riding || pushing || this.time.now - this.warnedAt < BULL_PATIENCE) return false;
    this.warnedAt = this.time.now;
    this.speak(BULL_WARNINGS[this.state.day % BULL_WARNINGS.length], 2600);
    return true;
  }

  private checkImpact(): boolean {
    const { x } = this.player;
    const bull = this.nearBull();
    if (!bull) this.bullContact = null;
    if (bull && bull !== this.bullContact) {
      this.bullContact = bull;
      bull.setFlipX(x < bull.x);
      this.tweens.add({ targets: bull, angle: bull.flipX ? -14 : 14, duration: 130, yoyo: true });
      if (this.bullWarns()) return false;
      return this.startIncident('bull');
    }
    if (!this.state.riding || this.hold > 0) return false;
    if (this.meetWalker()) return true;
    // The physics step takes away the speed that went into a wall.
    const { velocity } = this.player.body!;
    const [lostX, lostY] = [this.motion.vx - velocity.x, this.motion.vy - velocity.y];
    const lost = Math.hypot(lostX, lostY);
    if (lost <= 1) return false;
    // Being led round a corner is not running into it.
    return !this.slip.x && !this.slip.y && this.knock(-lostX / lost, -lostY / lost, lost);
  }

  /** Something solid pushes back along (nx, ny). Tells whether it ended in an incident. */
  private knock(nx: number, ny: number, closing: number): boolean {
    const how = knockOf(closing);
    // Leaning on something is not hitting it again and again.
    if (how === 'graze' || (how === 'bump' && this.dazed > 0)) {
      this.motion = slid(this.motion, nx, ny, closing);
      return this.scrape(nx, ny);
    }
    const along = glanced(this.motion, nx, ny, closing);
    if (along) {
      this.motion = along;
      return this.scrape(nx, ny);
    }
    const strength = Math.min(1, closing / TOP_SPEED);
    this.events.emit('ride:crash', strength, nx, ny);
    // In a car it is the car that falls apart.
    if (how === 'fall' && !inCar(this.state)) return this.startIncident('crash', closing);
    this.motion = bounced(this.motion, nx, ny, closing);
    this.hold = 0.03 + 0.09 * strength;
    this.dazed = DAZED;
    this.cameras.main.shake(100 + 200 * strength, 0.003 + 0.007 * strength);
    this.audio.play('thud');
    if (how !== 'bump') this.state = { ...this.state, wear: Math.min(100, this.state.wear + 2) };
    return false;
  }

  private scrape(nx: number, ny: number): false {
    this.events.emit('ride:scrape', speedOf(this.motion) / TOP_SPEED, nx, ny);
    return false;
  }

  /** Crawling into somebody earns a telling-off, and anything faster an incident. */
  private meetWalker(): boolean {
    const speed = speedOf(this.motion);
    if (speed <= 12) return false;
    const { vx, vy } = this.motion;
    const people = [...this.walkers.map(({ sprite }) => sprite).filter(({ visible }) => visible), ...strangers(this)];
    const met = people.find(person => this.sweeps(person) && (person.x - this.player.x) * vx + (person.y - this.player.y) * vy > 0);
    if (!met) return false;
    if (speed >= NUDGE_SPEED) return this.startIncident('pedestrian');
    this.halt();
    this.shout(nudgedLine(Math.random()), met, 'Pedestrian');
    return false;
  }

  /** Whether he rode over a spot since the last frame. */
  private sweeps({ x, y }: Point): boolean {
    const { center, prev, halfWidth, halfHeight } = this.player.body as Phaser.Physics.Arcade.Body;
    const [fromX, fromY] = [prev.x + halfWidth, prev.y + halfHeight];
    return x >= Math.min(center.x, fromX) - 13 && x <= Math.max(center.x, fromX) + 13 &&
      y >= Math.min(center.y, fromY) - 7 && y <= Math.max(center.y, fromY) + 7;
  }

  private startIncident(kind: Incident['kind'], speed = speedOf(this.motion)): true {
    this.cameras.main.shake(200, 0.008);
    this.audio.play('thud');
    const before = this.state;
    this.state = { ...lucky(before, impact(before, kind, speed)), prompt: null };
    this.hush();
    const facingLeft = Math.cos(this.motion.heading) < 0;
    if (before.riding || before.pushing) {
      this.dismount();
      this.parkScooter(this.scooter.x, this.scooter.y, this.state.incident!.fell);
    }
    this.physics.world.pause();
    this.player.setVelocity(0, 0);
    this.autosave();
    const damage = this.newDamage(before);
    if (damage) this.setState({ prompt: damage });
    else this.publish();
    if (this.state.incident!.fell) this.recoverBalance(facingLeft);
    else if (damage && this.state.incident!.stage === 'recovery') this.time.delayedCall(1200, () => this.showIncident());
    else this.showIncident();
    return true;
  }

  private newDamage(before: SimState): string {
    const parts = [];
    if (!before.brokenBelt && this.state.brokenBelt) parts.push('drive belt');
    if (!before.brokenLamp && this.state.brokenLamp) parts.push('headlamp');
    if (!before.brokenMirror && this.state.brokenMirror) parts.push('mirror');
    if (!before.brokenPhone && this.state.brokenPhone) parts.push('phone');
    if (!before.brokenLeg && this.state.brokenLeg) parts.push('leg');
    return parts.length ? 'Broken · ' + parts.join(', ') : '';
  }

  private recoverBalance(left: boolean): void {
    const sign = left ? -1 : 1;
    this.player.setFlipX(left).setFrame(9);
    this.tweens.chain({
      targets: this.player,
      tweens: [
        { angle: 78 * sign, duration: 240, ease: 'Quad.easeIn' },
        { angle: 28 * sign, delay: 580, duration: 400, ease: 'Sine.easeInOut',
          onStart: () => this.player.setFrame(PERSON_FRAMES) },
        { angle: 8 * sign, delay: 180, duration: 320, ease: 'Sine.easeInOut',
          onStart: () => this.player.setFrame(PERSON_FRAMES + 1) },
        { angle: 0, duration: 210, ease: 'Sine.easeOut' },
      ],
      onComplete: () => {
        this.player.setFlipX(false).setFrame(0);
        this.showIncident();
      },
    });
  }

  private showIncident(): void {
    const menu = incidentMenu(this.state);
    this.physics.world.pause();
    const stage = this.state.incident!.stage;
    this.activeTarget = null;
    this.tweens.killTweensOf(this.police);
    this.police.setVisible(stage === 'police');
    if (!menu) return this.chooseIncident('leave');
    if (stage === 'police') {
      this.audio.play('whistle');
      const { x, y } = this.player;
      const direction = x < WORLD_WIDTH / 2 ? 1 : -1;
      this.police.setPosition(x + direction * 75, y).setAlpha(1).setDepth(y + 1).setFrame(direction > 0 ? 6 : 9);
      this.tweens.add({ targets: this.police, x: x + direction * 19, duration: 550 });
    }
    this.openMenu(menu, (id) => this.chooseIncident(id), { cancel: null });
  }

  private chooseIncident(id: string): void {
    const before = this.state;
    this.state = resolveIncident(before, id);
    if (this.state.balanceInr < before.balanceInr) this.audio.play('cash');
    this.afterTime(before);
    if (gameOver(this.state)) return this.publish();
    if (this.state.incident) {
      const docked = Math.round(this.state.pendingDeductionInr - before.pendingDeductionInr);
      if (docked > 0 && this.newlyMissed(before)) this.bossCall(docked);
      else this.showIncident();
      return this.autosave();
    }
    this.physics.world.resume();
    this.bullContact = this.nearBull() ?? null;
    this.parkScooter(this.scooter.x, this.scooter.y);
    this.state = { ...this.state, prompt: null };
    if (this.state.health <= 0) return this.collapse();
    this.publish();
    this.autosave();
  }

  /** The boss rings once when he is taken along, and once for each night. */
  private newlyMissed({ incident }: SimState): boolean {
    const now = this.state.incident!;
    return now.stage === 'jail' && (incident?.stage !== 'jail' || now.days > incident.days);
  }

  /** Picks up, if somebody is ringing and he has a hand for it. */
  private answerCall(): boolean {
    const call = this.targets.find(({ id }) => id === CALL);
    if (!call || !this.world.free || this.world.speed > ROLLING) return false;
    this.pressedAt = this.time.now;
    this.halt();
    call.use!();
    return true;
  }

  private requestAmbulance(): void {
    const before = this.state;
    this.state = callAmbulance(before);
    if (this.state === before) return;
    this.afterTime(before);
    this.resetPlayer(1226, 322);
    this.showZone();
    this.cameras.main.centerOn(this.player.x, this.player.y);
    this.autosave();
    if (gameOver(this.state)) return this.publish();
    this.openShop('clinic');
  }

  private bossCall(docked: number): void {
    const message = this.state.incident!.days > 1 ? 'Another missed shift. I need a return date.' : 'Aman, where are you? The office marked you absent.';
    this.audio.play('snooze');
    this.openMenu({
      title: `Boss calling · “${message} ₹${docked} off your next wages.”`,
      options: [{ id: 'hangup', label: 'End call · Back to lockup' }],
    }, () => this.showIncident(), { cancel: null });
  }

  /** Shows more of the road in front the faster he goes. */
  private lookAhead(dt: number): void {
    const { followOffset } = this.cameras.main;
    const { vx, vy } = this.motion;
    const quick = Math.min(1, dt * 3);
    followOffset.x += (-vx * 0.33 - followOffset.x) * quick;
    followOffset.y += (-vy * 0.2 - followOffset.y) * quick;
  }

  private toggleScooter(): void {
    if (this.state.riding || this.state.pushing) {
      if (this.player.body!.velocity.length() > STEP_OFF_SPEED) return this.say('too_fast');
      const hint = parkingDirection(this.player.x, this.player.y);
      if (hint) return this.speak('Security says no parking here. ' + hint, 2000);
      this.rollIntoBay();
      this.dismount();
      this.autosave();
      return;
    }
    if (Phaser.Math.Distance.BetweenPoints(this.player, this.scooter) >= this.room.reach) return;
    const destination = pushDestination(this.state);
    if (destination) return this.offerPush(destination);
    this.getOn();
  }

  /** Near the stand he does not have to aim. */
  private rollIntoBay(): void {
    const bay = bayFor(this.state, this.player);
    if (!bay) return;
    this.player.setPosition(bay.x, bay.y);
    this.motion = parkedAt(FACING_ROAD);
  }

  /** Asked about the helmet until he has made a habit of it, and spared the kicking while the engine is still warm. */
  private getOn(): void {
    if (keyWithheld(this.state)) return this.speak('Sushma aunty has the scooter key. She will swap it for the rent.', 3200);
    if (turbaned(this.state)) this.state = { ...this.state, helmet: true };
    else if (this.asksHelmet()) return this.askHelmet();
    this.rideOff();
  }

  private rideOff(): void {
    this.takeScooter('riding');
    if (this.engineWarm() && kickStarted(this.state)) this.startEngine();
    else this.startScooter();
  }

  /** Whoever has once put it on does so every day. Whoever leaves it off has to say so every day. */
  private asksHelmet(): boolean {
    const { helmet, learned, day } = this.state;
    return this.helmetDay !== day && !inCar(this.state) && !(helmet && learned.includes(HELMET_HABIT));
  }

  private wearHelmet(helmet: boolean): void {
    this.state = { ...this.state, helmet };
    this.helmetDay = this.state.day;
    if (helmet) this.learn(HELMET_HABIT);
  }

  private startEngine(): void {
    if (!silent(this.state)) this.audio.play('engineStart');
    this.audio.runEngine(0, false, voiceOf(this.state));
    this.events.emit('ride:start');
  }

  private engineWarm(): boolean {
    return absoluteMinute(this.state) < this.warmUntil;
  }

  private offerPush(destination: PushDestination): void {
    // Nobody pushes a car, or a dead battery, across Delhi.
    if (inCar(this.state) || (silent(this.state) && destination === 'petrol_pump')) return void this.events.emit('ride:stuck', destination);
    const title = destination === 'mechanic' ? 'Drive belt snapped' : destination === 'clinic' ? 'Fractured leg' : 'Tank empty';
    const name = destination === 'mechanic' ? 'Motor Works' : destination === 'clinic' ? 'Life Care Hospital' : 'petrol pump';
    this.openMenu({ title, options: [{ id: 'push', label: 'Push to ' + name }] }, () => this.takeScooter('pushing'));
  }

  private askHelmet(): void {
    this.openMenu(
      {
        title: line('helmet_ask'),
        options: [
          { id: 'wear', label: 'Wear the helmet', icon: 'helmet' },
          { id: 'push', label: 'Push by hand · Engine off' },
          { id: 'skip', label: 'Skip it. Hair looks great', icon: 'hair' },
        ],
      },
      (id) => {
        if (id === 'push') return this.takeScooter('pushing');
        this.wearHelmet(id === 'wear');
        this.rideOff();
      }
    );
  }

  /** He gets on, and then has to kick the old engine into life. An empty tank will not start. */
  private startScooter(): void {
    const destination = pushDestination(this.state);
    if (destination) {
      this.dismount();
      return this.offerPush(destination);
    }
    if (owns(this.state, 'selfstart') || !kickStarted(this.state)) return this.startEngine();
    this.askKick('scooter_on', 1, kicksNeeded(Math.random() * kickLuck(this.state), this.state.wear));
  }

  private askKick(knot: string, kick: number, needed: number): void {
    this.drawRider('foot-down');
    this.openMenu(
      { title: line(knot), options: [
        { id: 'kick', label: kick === 1 ? 'Kick it' : kick < SCOOTER.maxKicks ? 'Kick again' : 'Kick with feelings', icon: 'boot' },
        ...(kick === 1 ? this.beforeKicking() : []),
      ] },
      (id) => {
        if (id === 'kick') return this.kick(kick, needed);
        if (id === 'push') return this.pushInstead();
        this.wearHelmet(id === 'wear');
        this.dressRider();
        this.askKick(knot, kick, needed);
      },
      { cancel: 'Give up, get off', onCancel: () => this.dismount() }
    );
  }

  /** What the question about the helmet used to be for, now that nobody asks it every day. */
  private beforeKicking(): MenuOption[] {
    const { helmet } = this.state;
    const headgear: MenuOption = helmet ? { id: 'skip', label: 'Take the helmet off', icon: 'hair' } : { id: 'wear', label: 'Wear the helmet', icon: 'helmet' };
    return [...(turbaned(this.state) ? [] : [headgear]), { id: 'push', label: 'Push by hand · Engine off' }];
  }

  private pushInstead(): void {
    this.dismount();
    this.takeScooter('pushing');
  }

  private kick(kick: number, needed: number): void {
    this.hush();
    this.setState({ phase: 'kicking' });
    this.drawRider('kick-up');
    // Somebody may have taken him off the scooter meanwhile, such as a yellow boot on its wheel.
    this.time.delayedCall(170, () => {
      if (!this.state.riding) return;
      this.drawRider('kick-down');
      this.audio.play('kick');
    });
    this.time.delayedCall(KICK_MS, () => {
      if (!this.state.riding) return;
      this.setState({ phase: 'exploring' });
      if (kick < needed) return this.askKick(kick < 2 ? 'kick_failed' : 'kick_failed_again', kick + 1, needed);
      this.drawRider('foot-down');
      this.startEngine();
      this.setState({ mood: kick === 1 ? 'happy' : kick === SCOOTER.maxKicks ? 'annoyed' : 'okay' });
      this.say(kick === 1 ? 'kick_first' : kick === SCOOTER.maxKicks ? 'kick_finally' : 'kick_started');
    });
  }

  /** He either sits on the scooter or walks beside it; both ways they move as one. */
  private takeScooter(how: 'riding' | 'pushing'): void {
    this.state = { ...this.state, riding: how === 'riding', pushing: how === 'pushing', prompt: null };
    const { x, y } = this.scooter;
    this.previousRoadX = x;
    this.wheels = { x, y, surface: surfaceAt(x, y) };
    this.scooter.setVisible(false).body!.enable = false;
    const [w, h] = this.room.body;
    this.player.setFlipX(false).body!.setSize(w, h, false);
    this.dressRider();
    this.resetPlayer(x, y);
    this.bullContact = this.nearBull() ?? null; // a bull beside the scooter lets him get on
    this.publish();
  }

  /** Matches the picture to the state of the scooter, his clothes and the sky. */
  private dressRider(): void {
    const { riding, pushing } = this.state;
    if (!riding && !pushing) return;
    const key = scooterTexture(this, this.state, riding ? 'riding' : 'pushing');
    if (this.player.texture.key === key) return;
    this.player.setTexture(key, 0);
    this.drawRider(riding ? poseOf(this.motion, this.rolled) : 'level');
  }

  /** Nobody kicks a scooter that he is standing next to. */
  private stopKicking(): void {
    const { phase, menu } = this.state;
    if (phase === 'kicking') this.state = { ...this.state, phase: 'exploring' };
    if (menu?.options[0]?.id === 'kick') this.state = { ...this.state, menu: null };
  }

  private dismount(): void {
    if (this.state.riding) this.warmUntil = absoluteMinute(this.state) + SCOOTER.warmMinutes;
    this.state = { ...this.state, riding: false, pushing: false };
    this.stopKicking();
    this.audio.setLoop('engine', 0);
    this.headlight.setAlpha(0);
    this.motion = parkedAt(this.motion.heading);
    this.hold = 0;
    this.parkScooter(this.player.x, this.player.y);
    const { x, y } = this.stepOffPoint();
    this.facing = 'down';
    this.player.setVelocity(0, 0).setTexture(`aman-${this.state.outfit}`, 0).setOrigin(0.5, 1);
    this.player.body!.setSize(10, 8, false);
    this.player.body!.setOffset(...HERO_BODY);
    this.resetPlayer(x, y);
    this.publish();
  }

  private resetPlayer(x: number, y: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    // Speed left over from where he was would look like a crash.
    this.motion = parkedAt(this.motion.heading);
    body.reset(x, y);
    body.updateFromGameObject();
    // reset() forgets the offset, and Phaser would move him by it at the end of this frame.
    body.prev.copy(body.position);
    body.prevFrame.copy(body.position);
    this.player.setDepth(y);
    this.frameCamera(x, y);
  }

  /** Next to the scooter: towards the camera if there is room, or else behind it or at either end. */
  private stepOffPoint(): { x: number; y: number } {
    const { x, y } = this.player;
    for (let extra = 0; extra < WORLD_WIDTH; extra += 6) {
      const dx = this.room.step[0] + extra;
      const dy = this.room.step[1] + extra;
      for (const [sx, sy] of [[x, y + dy], [x, y - dy], [x - dx, y], [x + dx, y],
        [x - dx, y + dy], [x + dx, y + dy], [x - dx, y - dy], [x + dx, y - dy]]) {
        if (this.clearFooting(sx, sy)) return { x: sx, y: sy };
      }
    }
    return this.wakePoint;
  }

  private clearFooting(x: number, y: number): boolean {
    if (x < 5 || x > WORLD_WIDTH - 5 || y < 10 || y > TOTAL_HEIGHT) return false;
    if (resolveZone(x, y) !== resolveZone(this.player.x, this.player.y)) return false;
    if (this.fleet.vehicles.some(vehicle => touches(vehicle, x, y, 6))) return false;
    if (this.bulls.some((bull) => Math.abs(bull.x - x) <= 23 && Math.abs(bull.y - y) <= 12)) return false;
    return !this.walls.getChildren().some((wall) => {
      const body = wall.body as Phaser.Physics.Arcade.StaticBody;
      return body.enable && x - 6 < body.right && x + 6 > body.x && y - 10 < body.bottom && y > body.y;
    });
  }

  // --- Traffic police ---

  private checkJunction(): boolean {
    const { x, y } = this.player;
    const signal = crossedStopLine(this.crossingLights.signals, this.previousRoadX, x, y, this.room.half);
    this.previousRoadX = x;
    if (!signal) return false;
    if (signal.light === 'red') this.runRedLight();
    this.events.emit('ride:junction');
    if (this.state.helmet || inCar(this.state) || this.state.challanDay === this.state.day) return false;
    if (this.letOff('no-helmet', 'The constable taps his own helmet and lets you go. Tomorrow he will not be so kind.')) return false;
    this.halt();
    this.audio.runEngine(0, false);
    this.audio.play('whistle');
    this.activeTarget = { id: 'police', prompt: '', radius: 0, at: this.checkpoints.get(signal.x)! };
    this.helmetFine();
    return true;
  }

  private runRedLight(): void {
    this.state = track(this.state, 'redLights');
    if (!this.letOff('red-light', `That light was red. The camera let you off once. Next time it is ${rupees(POLICE.redLightInr)}.`)) {
      this.state = recordRedLight(this.state, Math.random());
    }
    this.autosave();
  }

  /** The first offence of each kind is a lesson, not a fine. */
  private letOff(id: string, words: string): boolean {
    if (this.state.learned.includes(id)) return false;
    this.learn(id);
    this.audio.play('whistle');
    this.speak(words, 3800);
    return true;
  }

  private helmetFine(): void {
    this.openMenu(
      {
        title: line('police_stop'),
        options: [
          { id: 'bribe', label: `"Tea money" · ${rupees(POLICE.bribeInr)}`, icon: 'cash', disabled: this.state.balanceInr < POLICE.bribeInr },
          { id: 'challan', label: `Pay the fine, get a receipt · ${rupees(POLICE.challanInr)}`, icon: 'challan' },
        ],
      },
      (id) => {
        this.state = id === 'bribe' ? payBribe(this.state) : payChallan(this.state);
        this.audio.play('cash');
        this.say(id === 'bribe' ? 'police_bribe' : 'police_challan', 4200);
        this.autosave();
      },
      { cancel: null }
    );
  }

  private updateZone(): void {
    const upstairs = this.state.life.office.room === 'floor' && stageAt(this.player.x, this.player.y) === 'hall';
    const zone = upstairs ? 'office' : this.dwelling && stageAt(this.player.x, this.player.y) === this.dwelling.stage ? 'room' : workplaceZone(this.player.x, this.player.y, companyFor(this.state).id);
    if (zone === this.state.zone) return;
    this.state = { ...this.state, zone };
    if (zone === 'office' && !onLeave(this.state) && this.state.arrivedAt === null) {
      this.state = { ...this.state, arrivedAt: this.state.minuteOfDay };
      if (hygienePenalty(this.state) >= 2) this.speak(UNWASHED[this.state.day % UNWASHED.length], 3200);
      this.command('office:arrive');
    }
    this.showZone();
    this.publish();
  }

  /** Lights up the place he is in, dims the others, and matches the sound to it. */
  private showZone(): void {
    for (const [name, graphics] of Object.entries(this.away)) {
      this.tweens.add({ targets: graphics, alpha: this.awayAlpha(name as ZoneId), duration: 280 });
    }
    this.applyDevices();
  }

  /** Places he is not in are dimmed. */
  private awayAlpha(zone: ZoneId): number {
    if (zone === this.state.zone) return 0;
    return zone === 'street' ? 0.4 : 0.5;
  }

  /** The glass doors slide open by themselves during office hours, and always from the inside. */
  private updateOfficeDoor(): void {
    const { company } = jobOn(this.state);
    const building = company && buildingOf(company);
    const { startMinute, endMinute } = companyFor(this.state);
    const hours = !dayOff(this.state) && this.within({ open: startMinute - 60, close: endMinute + 60 });
    for (const { campus, door } of this.sites) {
      const inside = insideCampus(campus, this.player.x, this.player.y);
      const leaving = !door.enable && Math.abs(this.player.x - campus.x - 160) < 17 &&
        this.player.y >= campus.y + 148 && this.player.y < campus.y + 171;
      const allowed = building === campus.id && hours;
      door.enable = this.state.riding || this.state.pushing || (!inside && !leaving && !allowed);
    }
    const [x, y, w, h] = DOORWAYS.office;
    const near = Math.abs(this.player.x - (x + w / 2)) < 34 && this.player.y > y - 26 && this.player.y < y + h + 34;
    const leaving = this.player.y < y + h + 10 && !this.doors.office.enable;
    const open = near && !this.state.riding && !this.state.pushing && (resolveZone(this.player.x, this.player.y) === 'office' || leaving || (building === 'base' && (hours || this.officeOpen())));
    if (this.doors.office.enable !== open) return;
    this.doors.office.enable = !open;
    this.prop('glass-door').setFrame(open ? 1 : 0);
    if (this.player.visible) this.audio.play(open ? 'doorOpen' : 'doorClose');
  }

  // --- Interacting ---

  private nearestTarget(): Target | null {
    const { riding, pushing } = this.state;
    let best: Target | null = null;
    let bestDistanceSquared = Infinity;
    for (const target of this.targets) {
      if ((riding || pushing) && !target.riding && target.id !== 'petrol_pump' && target.id !== 'mechanic') continue;
      const dx = this.player.x - target.at.x;
      const dy = this.player.y - target.at.y;
      const farSquared = dx * dx + dy * dy;
      if (farSquared > target.radius ** 2) continue;
      const distanceSquared = target.id === CALL ? AHEAD : this.comesFirst(target) ? farSquared - AHEAD : farSquared;
      if (distanceSquared > bestDistanceSquared) continue;
      // What a system puts in the same place comes before what the map has there.
      if (distanceSquared === bestDistanceSquared && !target.use) continue;
      if (target.visible?.() !== false && this.promptFor(target)) {
        best = target;
        bestDistanceSquared = distanceSquared;
      }
    }

    return best;
  }

  /** At night he wants the bed, not the phone or the switch beside it. */
  private comesFirst({ id, first }: Target): boolean {
    return !!first || (id === 'bed' && isBedtime(this.state.minuteOfDay));
  }

  private updateTarget(): void {
    const { riding, learned, zone } = this.state;
    const best = this.nearestTarget();
    this.activeTarget = best;
    // Keep the pump visible to riders even after their first visit.
    let prompt: string | null = null;
    if (best && (best.use || best.id === 'petrol_pump' || best.id === 'mechanic')) prompt = this.promptFor(best);
    else if (!riding) {
      if (!learned.includes('walking') && zone === 'room' && !best) prompt = 'WASD or arrow keys to walk';
      else if (best) prompt = this.promptFor(best);
    }
    if (!riding && !this.state.pushing && Phaser.Math.Distance.BetweenPoints(this.player, this.scooter) < this.room.reach) {
      const action = pushDestination(this.state) && !inCar(this.state) ? '[F] Push' : `[F] ${boarding(this.state)}`;
      prompt = prompt ? prompt + ' · ' + action : action;
    }
    if (this.state.pushing && !best) {
      const destination = pushDestination(this.state);
      prompt = destination ? this.pushDirections(destination) : '[F] Park';
    }
    if ((riding && !best?.use) || this.state.pushing) {
      const direction = parkingDirection(this.player.x, this.player.y);
      if (direction !== undefined && speedOf(this.motion) < PASSING) prompt = direction ?? '[F] Park';
      if (!best?.use && bayFor(this.state, this.player)) prompt = '[F] Leave it at the stand';
    }
    if (prompt !== this.state.prompt) this.setState({ prompt });
  }

  private pushDirections(id: PushDestination): string {
    const { x, y } = this.targets.find((target) => target.id === id)!.at;
    const arrow = this.pushArrow(x, y);
    const label = id === 'mechanic' ? 'Motor Works' : id === 'clinic' ? 'Hospital' : 'Petrol pump';
    return arrow + ' ' + label + ' · [F] Park';
  }

  private pushArrow(x: number, y: number): string {
    const { x: px, y: py } = this.player;
    if (stageAt(px, py) === 'gali') return wayOut(local(this.player));
    if (py > ring.gate) {
      if (Math.abs(px - ring.x) < 45) return '↑';
      const blocking = campuses.find(c => py > c.y && py < c.y + 160 && (px < c.x || px > c.x + 320) &&
        Math.sign(c.x - ring.x) === Math.sign(px - ring.x) && Math.abs(px - ring.x) > Math.abs(c.x + 160 - ring.x));
      if (blocking) return '↓';
      return px < ring.x ? '→' : '←';
    }
    if (py < 310 && CROSSINGS.some(lane => Math.abs(lane - px) <= 10)) return '↓';
    if (py <= 102) {
      const [west, east] = CROSSINGS;
      const via = (lane: number) => Math.abs(px - lane) + Math.abs(x - lane);
      return (via(west) <= via(east) ? west : east) < px ? '←' : '→';
    }
    if (Math.abs(x - px) > 20) return x < px ? '←' : '→';
    return y < py ? '↑' : '↓';
  }

  private learn(id: string): void {
    if (!this.state.learned.includes(id)) this.state = { ...this.state, learned: [...this.state.learned, id] };
  }

  private promptFor({ id, prompt: text, use }: Target): string | null {
    const prompt = typeof text === 'function' ? text() : text;
    if (use) return prompt && (id === CALL ? '[E or P] ' : '[E] ') + prompt;
    if (id === 'phone') return '[E] Work & letters';
    if (id === 'clinic') return '[E] Life Care Hospital · Open 24h';
    if (id === 'general_store' && this.within(SHOP_HOURS)) return '[E] Groceries & paid errands';
    if (Object.hasOwn(SHOPS, id)) return this.within(SHOP_HOURS) ? prompt : `${prompt} (closed)`;
    const { devices, minuteOfDay } = this.state;
    switch (id) {
      case 'room_door':
        return devices.roomDoorOpen ? '[E] Close door' : '[E] Open door';
      case 'main_gate':
        // The map has a second one on the street side, from before there was a lane in between.
        return this.state.zone === 'corridor' ? '[E] Go out' : null;
      case 'light_switch':
        return devices.lightOn ? '[E] Turn off the bulb' : '[E] Turn on the bulb';
      case 'fan_switch':
        return devices.fanOn ? '[E] Turn off fan' : '[E] Turn on fan';
      case 'purifier':
        return devices.purifierOn ? '[E] Turn off air purifier' : '[E] Turn on air purifier';
      case 'window':
        return devices.curtainsOpen ? '[E] Close curtains' : '[E] Open curtains';
      case 'bed':
        // Whoever keeps pressing E after the alarm must not sleep through his first morning.
        if (!isBedtime(minuteOfDay) && !taught(this.state, 'out')) return null;
        return isBedtime(minuteOfDay) ? `[E] Sleep until ${formatClock(wakingUp(this.state).minute)}` : '[E] Nap for an hour';
      case 'office_door':
        return this.doors.office.enable ? prompt : null;
      case 'petrol_pump':
        return '[E] Fuel & service';
      default:
        return prompt;
    }
  }

  private interact(id: string): void {
    switch (id) {
      case 'room_door':
        return this.toggleRoomDoor();
      case 'main_gate':
        return void this.command('gali:out');
      case 'light_switch':
        return this.toggleDevice('lightOn', this.state.devices.lightOn ? 'light_off' : 'light_on');
      case 'fan_switch':
        return this.toggleDevice('fanOn', this.state.devices.fanOn ? 'fan_off' : 'fan_on');
      case 'purifier':
        return this.toggleDevice('purifierOn', this.state.devices.purifierOn ? 'purifier_off' : 'purifier_on');
      case 'window':
        return this.setDevice('curtainsOpen', this.curtainLine());
      case 'bed':
        return this.sleep();
      case 'wardrobe':
        return this.openWardrobe();
      case 'stove':
        return this.openStove();
      case 'meter_box':
        return this.openMeter();
      case 'aunty':
        return this.openRent();
      default:
        return this.interactOutside(id);
    }
  }

  private interactOutside(id: string): void {
    if (id === 'mechanic') {
      if (this.state.riding || this.state.pushing) this.dismount();
      if (Phaser.Math.Distance.BetweenPoints(this.scooter, this.prop('mechanic')) > 44) {
        return this.speak('Bring the scooter to Motor Works for a quote.', 2600);
      }
    }
    if (Object.hasOwn(SHOPS, id)) return this.openShop(id as ShopId);
    switch (id) {
      case 'washroom':
        return void this.command('washroom:open');
      case 'laptop':
        if (!hasPower(this.state)) return this.say('no_power');
        return void this.command('office:use', id);
      case 'petrol_pump':
        return this.openPetrolPump();
      default:
        if (!this.command('office:use', id)) this.say(id, 3400);
    }
  }

  private setDevice(name: keyof Devices, knot: string): void {
    const { devices } = this.state;
    this.state = { ...this.state, devices: { ...devices, [name]: !devices[name] } };
    this.applyDevices();
    this.applyTimeOfDay();
    this.say(knot);
  }

  private curtainLine(): string {
    if (this.state.devices.curtainsOpen) return 'curtains_close';
    return daylight(this.state.minuteOfDay) > 0.5 ? 'curtains_open' : 'curtains_night';
  }

  private toggleDevice(name: 'lightOn' | 'fanOn' | 'purifierOn', knot: string): void {
    this.audio.play('switch');
    this.setDevice(name, hasPower(this.state) ? knot : 'no_power');
  }

  private toggleRoomDoor(): void {
    const open = !this.state.devices.roomDoorOpen;
    const [, y, , h] = DOORWAYS.room;
    const inDoorway = this.player.y - 1 > y + 1 && this.player.y - 9 < y + h - 1;
    if (!open && inDoorway) return this.say('door_blocked');
    this.audio.play(open ? 'doorOpen' : 'doorClose');
    this.setDevice('roomDoorOpen', open ? 'room_door_open' : 'room_door_close');
  }

  private applyDevices(): void {
    const { fanOn, lightOn, purifierOn, curtainsOpen, roomDoorOpen, mainGateOpen } = this.state.devices;
    const power = hasPower(this.state);
    this.doors.room.enable = !roomDoorOpen;
    this.doors.gate.enable = !mainGateOpen;
    this.prop('door-room').setFrame(Number(roomDoorOpen));
    this.prop('main-gate').setFrame(Number(mainGateOpen));
    this.prop('light-switch').setFrame(Number(lightOn));
    this.prop('fan-switch').setFrame(Number(fanOn));
    this.tubeGlow.setAlpha(lightOn && power && this.state.zone !== 'street' ? 0.48 : 0);
    this.prop('tubelight').setFrame(Number(lightOn && power));
    this.prop('purifier').setFrame(Number(purifierOn && power));
    this.prop('curtains').setFrame(Number(curtainsOpen));

    const inRoom = this.state.zone === 'room';
    const outside = this.state.zone === 'corridor' ? 0.25 : 0;
    this.audio.setLoop('fan', fanOn && power ? 0.031 * (inRoom ? 1 : outside) : 0);
    this.audio.setLoop('purifier', purifierOn && power ? 0.02 * (inRoom ? 1 : outside) : 0);
  }

  private animateRoom(dt: number): void {
    const ringing = this.state.phase === 'alarm' && this.state.alarmRinging;
    this.prop('phone').x = this.phoneHome.x + (ringing ? Math.round(Math.sin(this.time.now * 0.055)) : 0);

    const spinning = this.state.devices.fanOn && hasPower(this.state);
    this.fanSpeed = Phaser.Math.Linear(this.fanSpeed, spinning ? 520 : 0, Math.min(1, dt * 1.6));
    this.fan.angle += this.fanSpeed * dt;

    // The meter's light blinks faster under a heavier load.
    const watts = loadWatts(this.state);
    this.prop('meter').setFrame(watts > 0 && Math.floor((this.time.now * watts) / 60000) % 2 ? 1 : 0);
    if (this.flame.visible) this.flame.setFrame(Math.floor(this.time.now / 110) % 2);
  }

  // --- Menus ---

  /** Pops up choices over Aman, or over whoever he is talking to when the title is a quote. */
  private openMenu(
    menu: Menu,
    onChoose: (id: string) => void,
    { cancel = 'Never mind', onCancel = () => {}, sated = false }: { cancel?: string | null; onCancel?: () => void; sated?: boolean } = {}
  ): void {
    this.onChoose = (id) => (id === 'cancel' ? onCancel() : onChoose(id));
    // A walking key still held down must not move the highlight.
    for (const key of [this.keys.up, this.keys.w, this.keys.down, this.keys.s]) Phaser.Input.Keyboard.JustDown(key);
    const options = cancel === null ? menu.options : [...menu.options, { id: 'cancel', label: cancel, icon: 'no' as const }];
    // Kicking the scooter is meant to be hammered.
    if (options[0].id !== 'kick') this.patience.ask(performance.now());
    const { text, speaker, at } = this.voice(menu.title);
    this.hush();
    this.speakerAt = at;
    this.setState({
      menu: { title: text, options },
      // He has what he came for, so the next E leaves instead of buying the same again.
      menuIndex: sated ? options.length - 1 : options.findIndex((option) => !option.disabled),
      speaker,
    });
  }

  private moveChoice(step: number): void {
    const { options } = this.state.menu!;
    let menuIndex = this.state.menuIndex;
    do menuIndex = (menuIndex + step + options.length) % options.length;
    while (options[menuIndex].disabled);
    this.setState({ menuIndex });
  }

  private choose(id: string): void {
    if (gameOver(this.state)) return;
    const option = this.state.menu?.options.find((candidate) => candidate.id === id);
    if (!option || option.disabled) return;
    this.prop('wardrobe').setFrame(0);
    this.pressedAt = this.time.now;
    this.setState({ menu: null });
    this.onChoose!(id);
  }

  private openWardrobe(): void {
    this.audio.play('doorOpen');
    this.prop('wardrobe').setFrame(1);
    this.player.x = this.prop('wardrobe').x - 24; // out of the way of the clothes
    this.facing = 'up';
    this.player.setFrame(personFrame('up', 0));
    this.openMenu(
      {
        title: `${wardrobe(this.state).length} outfits. One of them clean.`,
        options: wardrobe(this.state).map(id => ({
          id,
          label: id === this.state.outfit ? `${OUTFITS[id].label} (wearing)` : OUTFITS[id].label,
          disabled: id === this.state.outfit,
          icon: id,
        })),
      },
      (id) => {
        this.state = { ...this.state, outfit: id as OutfitId };
        this.facing = 'down';
        this.player.setTexture(`aman-${id}`, 0);
        this.audio.play('doorClose');
        this.say('wear');
      }
    );
  }

  private openStove(): void {
    const { gasPercent, groceries, balanceInr } = this.state;
    const options = Object.entries(MEALS).map(([id, meal]) => ({
      id,
      label: `${meal.label} · ${meal.minutes} min · +${meal.hp} HP`,
      disabled: !canCook(this.state, id as MealId),
      icon: id as MealId,
    }));
    this.openMenu(
      {
        title: groceries === 0 ? 'Pantry empty. Try the general store or the vegetable cart, 8 AM–9 PM.' : `Chef Aman presents. Gas ${Math.round(gasPercent)}%, food for ${groceries} ${groceries === 1 ? 'meal' : 'meals'}`,
        options: [...options, { id: 'refill', label: `New gas cylinder · ${rupees(GAS_REFILL_INR)}`, disabled: balanceInr < GAS_REFILL_INR, icon: 'gas' }],
      },
      (id) => {
        if (id !== 'refill') return this.cook(id as MealId);
        this.state = refillGas(this.state);
        this.audio.play('cash');
        this.say('gas_filled');
      }
    );
  }

  private cook(meal: MealId): void {
    this.state = { ...this.state, phase: 'cooking' };
    this.facing = 'up';
    this.player.setFrame(personFrame('up', 0));
    this.flame.setVisible(true);
    this.pot.setVisible(true);
    this.audio.setLoop('cooking', 0.05);
    this.say('cook_start');
    this.time.delayedCall(2600, () => {
      const before = this.state;
      this.state = { ...applyMeal(before, meal), phase: 'exploring' };
      this.flame.setVisible(false);
      this.pot.setVisible(false);
      this.audio.setLoop('cooking', 0);
      this.say(meal === 'tea' ? 'tea_made' : 'cook_done');
      this.afterTime(before);
      this.autosave();
    });
  }

  private openMeter(): void {
    const { devices, meterUnits, balanceInr } = this.state;
    const bill = unpaidBill(this.state);
    const powered = hasPower(this.state);
    const running = [devices.fanOn && 'fan', devices.lightOn && 'light', devices.purifierOn && 'purifier'].filter(Boolean);
    const load = powered ? `${loadWatts(this.state)} W${running.length > 0 ? ` (${running.join(', ')})` : ''}`
      : daysLate(this.state) > RENT.graceDays ? 'switched off until the rent is paid' : 'supply cut';
    this.openMenu(
      {
        title: `Meter ${meterUnits.toFixed(2)} units · ${load}`,
        options: [{ id: 'pay', label: bill > 0 ? `Pay the bill · ${rupees(bill)}` : 'Nothing to pay', disabled: bill <= 0 || balanceInr < bill, icon: 'power' }],
      },
      () => {
        this.state = payElectricity(this.state);
        this.audio.play('cash');
        this.applyDevices();
        this.applyTimeOfDay();
        this.say(!powered && hasPower(this.state) ? 'power_back' : 'bill_paid');
      }
    );
  }

  private openRent(): void {
    const { rentDueDay, day, balanceInr } = this.state;
    if (paidAhead(this.state)) return this.speak(`"You have paid until day ${rentDueDay}. Come from day ${rentDueDay - RENT.earlyDays}. If I take it sooner, I spend it sooner."`, 4200);
    const owed = rentOwed(this.state);
    this.openMenu(
      {
        title: day > rentDueDay
          ? `"You are ${day - rentDueDay} ${day - rentDueDay === 1 ? 'day' : 'days'} late. ${rupees(RENT.lateFeePerDayInr)} more for each one, up to ${RENT.lateDaysMost}."`
          : `"Rent is due on day ${rentDueDay}. Today is day ${day}."`,
        options: [{ id: 'pay', label: `Pay the rent · ${rupees(owed)}`, disabled: balanceInr < owed, icon: 'cash' }],
      },
      () => {
        this.state = payRent(this.state);
        this.audio.play('cash');
        this.applyDevices();
        this.applyTimeOfDay();
        this.say('rent_paid');
      }
    );
  }

  private shopOption(shop: ShopId, id: ShopItemId): MenuOption {
    const { label, priceInr, hp, icon, minutes } = SHOP_ITEMS[id];
    const left = this.state.stock[shop][id];
    const stock = left ? `${left} left` : 'Sold out';
    return {
      id, icon, disabled: !canBuy(this.state, shop, id),
      label: `${label} · ${rupees(priceInr)} · ${minutes} min${hp ? ` · +${hp} HP` : ''} · ${stock}`,
    };
  }

  private openToiletries(sated = false): void {
    this.openMenu(toiletries(this.state), id => {
      this.applyChange(state => buyToiletry(state, id));
      this.audio.play('cash');
      if (this.state.health > 0 && !gameOver(this.state)) this.openToiletries(true);
    }, sated ? { cancel: 'That is all', sated } : {});
  }

  /** `title` is what he has to say about the last thing he bought here. */
  private openShop(shop: ShopId, title?: string): void {
    if (shop !== 'clinic' && !this.within(SHOP_HOURS)) return title ? this.speak(title, 2600) : this.say('shop_closed');
    const { name, items } = SHOPS[shop];
    this.openMenu(
      {
        title: title ?? `${name} · Restocks each morning`,
        options: [
          ...items.map((id) => this.shopOption(shop, id)),
          ...(shop === 'general_store' ? [
            { id: 'toiletries', label: 'Toiletries', icon: 'gel' as const },
            { id: 'gig', label: 'Earn cash · Ask about errands', icon: 'cash' as const },
          ] : []),
          ...(shop === 'chai_tapri' ? [{ id: 'help', label: 'Help Raghu with the rush', icon: 'cash' as const }] : []),
        ],
      },
      (id) => {
        if (id === 'toiletries') return this.openToiletries();
        if (id === 'gig') return this.offerErrand();
        if (id === 'help') return void this.command('stall:help');
        const before = this.state;
        this.state = buyItem(before, shop, id as ShopItemId);
        if (shop === 'mechanic' && this.scooter.visible) this.parkScooter(this.scooter.x, this.scooter.y);
        if (before.outfit !== this.state.outfit) this.player.setTexture(`aman-${this.state.outfit}`, 0);
        this.afterTime(before);
        this.audio.play('cash');
        if (this.state.health <= 0) return this.collapse();
        this.autosave();
        this.stayAt(shop, line(`bought_${id}`));
      },
      title ? { cancel: 'That is all', sated: true } : {}
    );
  }

  /** The counter stays open for the next thing, unless something has happened in the meantime or there is nothing left to buy. */
  private stayAt(shop: ShopId, words: string): void {
    const more = SHOPS[shop].items.some(id => canBuy(this.state, shop, id));
    if (more && this.world.free) return this.openShop(shop, words);
    this.speak(words, 2600);
  }

  private openPetrolPump(): void {
    if (!this.state.riding && !this.state.pushing) return this.say('petrol_walk');
    if (this.events.emit('ride:pump') && this.state.menu) return;
    const { petrolL, wear, balanceInr } = this.state;
    if (this.state.riding && petrolL > 0) this.audio.runEngine(0, false);
    const grades: Fuel[] = ['Regular', 'XP95'];
    const service = serviceBill(currentOwned(this.state));
    this.openMenu(
      {
        title: `Pump & workshop · ${petrolL.toFixed(2)}/${tankOf(this.state)} L · ${Math.round(wear)}% wear. Service restores mileage and easier starts.`,
        options: [
          ...grades.map((id) => this.fuelOption(id)),
          { id: 'litre', icon: 'petrol', label: `Only 1 L · ${FUELS.Regular} · ${rupees(fuelPrice('Regular'))}`, disabled: petrolToBuy(this.state, 'Regular') < 1 },
          { id: 'service', label: `Service · ${rupees(service.cost)} · ${service.minutes} min`, disabled: !wear || balanceInr < service.cost },
          { id: 'park', label: 'Park here' },
        ],
      },
      (id) => {
        if (id === 'park') return this.dismount();
        if (id === 'litre') return this.fuelUp('Regular', 1);
        if (id !== 'service') return this.fuelUp(id as Fuel);
        const before = this.state;
        this.state = serviceScooter(before);
        this.afterTime(before);
        this.audio.play('cash');
        this.autosave();
        if (this.state.health <= 0) return this.collapse();
        this.openPetrolPump();
      }
    );
  }

  /** As much as the tank, the pump and his pocket allow. */
  private fuelOption(id: Fuel): MenuOption {
    const litres = petrolToBuy(this.state, id);
    const price = `${rupees(fuelPrice(id))}/L`;
    const why = this.state.fuelStock[id] < 0.005 ? 'Sold out' : 'None needed';
    const words = litres < 0.005 ? why : `${litres.toFixed(2)} L for ${rupees(litres * fuelPrice(id))}`;
    return { id, icon: 'petrol', disabled: litres < 0.005, label: `Fill up · ${FUELS[id]} · ${price}${id === 'XP95' ? ', pulls harder' : ''} · ${words}` };
  }

  private fuelUp(fuel: Fuel, litres?: number): void {
    const ranDry = this.state.petrolL <= 0;
    this.state = fillPetrol(this.state, litres, fuel);
    this.audio.play('cash');
    if (this.state.pushing) {
      this.dismount();
      if (!pushDestination(this.state)) this.getOn();
    } else if (ranDry) this.startScooter();
    else this.say(this.state.petrolL >= tankOf(this.state) - 0.01 ? 'petrol_filled' : 'petrol_some');
    this.autosave();
  }

  // --- Work ---

  private offerErrand(): void {
    const tasks: Task[] = ['crates', 'orders'];
    const done = this.state.gigDay === this.state.day;
    this.openMenu({
      title: done ? 'Already done today. Come back tomorrow.' : 'Mr. Gupta needs help · Finish by 9 PM',
      options: tasks.map((id) => {
        const { label, minutes, pay } = JOBS[id];
        return { id, label: `${label} · ${minutes} min · +₹${pay}`, disabled: !available(this.state, id) };
      }),
    }, (id) => {
      const before = this.state;
      this.state = completeTask(before, id as Task);
      this.afterTime(before);
      this.audio.play('cash');
      if (this.state.health <= 0) return this.collapse();
      this.say('errand');
      this.autosave();
    });
  }

  private startWork(seat: Point): void {
    this.seat = seat;
    this.state = { ...this.state, phase: 'working', prompt: '[E] Stop working' };
    this.resetPlayer(seat.x, seat.y);
    this.player.setFrame(12);
    this.audio.setLoop('typing', 0.03);
    this.say('work_start');
  }

  private stopWork(knot: 'work_stop' | 'work_done'): void {
    this.state = { ...this.state, phase: 'exploring' };
    this.audio.setLoop('typing', 0);
    this.facing = 'down';
    this.resetPlayer(this.seat.x, this.seat.y + 14);
    this.say(knot);
  }

  // --- What systems can do ---

  private createWorld(): World {
    const scene = this;
    const world: World = {
      scene, audio: this.audio, player: this.player, scooter: this.scooter, walls: this.walls,
      get state() { return scene.state; },
      get free() { return scene.state.phase === 'exploring' && !scene.occupied && !scene.fading && !scene.state.menu && !scene.state.incident && !gameOver(scene.state); },
      get speed() { return speedOf(scene.motion); },
      get motion() { return scene.motion; },
      get signals() { return scene.crossingLights.signals; },
      traffic: this.fleet,
      apply: (change) => this.applyChange(change),
      pass: (change, then = () => {}) => this.fadeThrough(change, then),
      speak: (words, ms = 3000) => this.speak(words, ms),
      shout: (words, at, speaker, ms) => this.shout(words, at, speaker, ms),
      knock: (nx, ny, closing) => this.knock(nx, ny, closing),
      menu: (menu, onChoose, extras: MenuExtras = {}) => {
        this.openMenu(menu, onChoose, extras);
        if (!extras.from) return;
        this.speakerAt = extras.from.at;
        this.setState({ speaker: extras.from.speaker });
      },
      prop: (name) => this.props.get(name),
      addSpot: (spot) => { this.targets.push(spot); return spot; },
      removeSpot: (spot) => this.removeSpot(spot),
      addWall: (rect) => this.addWall(rect),
      removeWall: (body) => {
        // While the scene shuts down, Phaser has already cleared the walls away.
        if (this.walls.children) this.walls.remove(body.gameObject as Phaser.GameObjects.Zone, true, true);
      },
      shadow: (actor, moving = false) => this.addShadow(actor, moving),
      glow: (x, y, scale, options = {}) => this.addLamp(x, y, scale, options),
      teleport: (x, y) => this.teleport(x, y),
      rideTo: (x, y) => {
        this.teleport(x, y);
        this.wheels = { x, y, surface: surfaceAt(x, y) };
      },
      occupy: (busy) => {
        this.occupied = busy;
        if (busy && this.state.prompt) this.setState({ prompt: null });
      },
      sit: (at) => this.startWork(at),
      park: (x, y, heading = this.motion.heading) => {
        this.motion = parkedAt(heading);
        this.parkScooter(x, y);
      },
      mount: () => { if (!this.state.riding && !this.state.pushing) this.toggleScooter(); },
      dress: () => this.dressRider(),
      dismount: () => { if (this.state.riding || this.state.pushing) this.dismount(); },
      toast: (title, options = {}) => this.bridge.emit({ type: 'toast', title, ...options }),
      float: (text, tone, at = this.player) => this.floatText(text, tone, at),
      track: (id, item) => this.bridge.emit({ type: 'track', id, item }),
      hud: (event) => this.bridge.emit(event),
      play: (id, options, done) => this.playMinigame(id, options, done),
      settle: (change, at) => this.settle(change, at),
    };
    return world;
  }

  /** Moving house: the whole street is built again around the place where he lives now. */
  private settle(change: (state: SimState) => SimState, at: Point): void {
    this.state = change(this.state);
    this.dwelling = dwellingOf(this.state.life.property.home);
    this.save = toSave({ ...this.state, zone: this.dwelling && stageAt(at.x, at.y) === this.dwelling.stage ? 'room' : resolveZone(at.x, at.y), riding: false, pushing: false, menu: null }, at, this.scooter);
    void saveGame(this.state, at, this.scooter);
    this.scene.restart();
  }

  private applyChange(change: (state: SimState) => SimState): void {
    const before = this.state;
    this.state = change(before);
    if (this.state === before) return;
    this.afterTime(before);
    if (gameOver(this.state)) return this.publish();
    if (this.state.health <= 0) return this.collapse();
    this.publish();
    this.autosave();
  }

  private removeSpot(spot: Spot): void {
    this.targets = this.targets.filter(target => target !== spot);
    if (this.activeTarget === spot) this.activeTarget = null;
  }

  private addLamp(x: number, y: number, scale: number, { tint, always }: { tint?: number; always?: boolean }): Phaser.GameObjects.Image {
    const lamp = this.glow(x, y, scale);
    if (!always) this.lamps.push(lamp);
    return tint === undefined ? lamp : tintImage(lamp, tint);
  }

  /** Rooms are drawn far away from the building they are in, so indoors the map shows the door he went in by. */
  private get onMap(): Point {
    const { x, y } = this.player;
    return overheadAt(x, y) === 'roof' && this.wentIn ? this.wentIn : { x, y };
  }

  private teleport(x: number, y: number): void {
    if (this.player.y <= WORLD_HEIGHT) this.wentIn = { x: this.player.x, y: this.player.y };
    this.resetPlayer(x, y);
    this.previousRoadX = x;
    this.updateZone();
    this.cameras.main.centerOn(x, y);
  }

  private floatText(text: string, tone: Tone | undefined, at: Point): void {
    const { worldView } = this.cameras.main;
    const { zoom } = this.scale;
    this.bridge.emit({ type: 'float', text, tone, x: (at.x - worldView.x) * zoom, y: (at.y - 26 - worldView.y) * zoom });
  }

  /** The street sleeps, clock and all, until the game hands back a result. */
  private playMinigame(id: MinigameId, options: Record<string, unknown>, done: (result: MinigameResult) => void): void {
    const Game = minigames[id];
    if (!Game || this.minigame) return;
    if (!this.game.scene.getScene(id)) this.game.scene.add(id, new Game(), false);
    this.minigame = id;
    this.player.setVelocity(0, 0);
    this.hush();
    this.setState({ prompt: null });
    this.audio.quiet();
    const start: MinigameStart = {
      bridge: this.bridge, audio: this.audio, state: this.state, options,
      done: (result) => {
        this.scene.stop(id);
        this.frameCamera(this.player.x, this.player.y);
        this.scene.wake();
        this.minigame = null;
        this.input.keyboard!.resetKeys();
        this.cameras.main.fadeIn(260, 12, 10, 8);
        this.applyDevices();
        this.pressedAt = this.time.now;
        done(result);
      },
    };
    focusOn('game');
    this.scene.launch(id, start);
    this.scene.sleep();
  }

  // --- Telling the HUD ---

  /** Pops up a line from the ink story. */
  private say(knot: string, durationMs = 2600): void {
    this.speak(line(knot), durationMs);
  }

  private speak(words: string, durationMs: number): void {
    const { text, speaker, at } = this.voice(words);
    this.hear(text, at, speaker, durationMs, 'thought');
  }

  /** Somebody else has something to say, wherever they are. */
  private shout(words: string, at: Point, speaker: string, durationMs = 2600): void {
    this.hear(words, at, speaker, durationMs, 'aside');
  }

  /** Gives somebody the word, now or when the last line has been read. Whoever says nothing asks for silence. */
  private hear(words: string, at: Point | null, speaker: string | null, ms: number, weight: Weight): void {
    if (!words) return this.hush();
    const now = this.talked;
    const answer = this.occupied || this.time.now - this.pressedAt < ANSWERED;
    const line = { words, at, speaker, ms, weight: answer ? 'answer' as const : weight };
    if (this.state.menu) this.floor = later(this.floor, line, now);
    else this.voiceFloor(say(this.floor, line, now));
  }

  /** A menu hangs in the same place, so nobody begins while one is open. */
  private updateSpeech(ms: number): void {
    this.talked += ms;
    if (!this.state.menu) this.voiceFloor(listen(this.floor, this.talked));
  }

  private voiceFloor(floor: Floor<Point>): void {
    const { now } = this.floor;
    this.floor = floor;
    if (floor.now === now) return;
    if (!floor.now) return this.setState({ speech: null });
    this.speakerAt = floor.now.at;
    this.setState({ speech: floor.now.words, speaker: floor.now.speaker });
  }

  private hush(): void {
    this.floor = silenced(this.floor);
    if (this.state.speech) this.setState({ speech: null });
  }

  /** A line in quotes is spoken by whoever or whatever Aman is facing; anything else is his own thought. */
  private voice(words: string): { text: string; speaker: string | null; at: Point | null } {
    const target = /^".*"$/.test(words) ? this.activeTarget : null;
    if (!target) return { text: words, speaker: null, at: null };
    const at = target.id === 'chai_tapri' ? this.vendor : target.at instanceof Phaser.GameObjects.Sprite ? target.at : { x: target.at.x, y: target.at.y - 12 };
    return { text: words.replace(/^"|"$/g, ''), speaker: target.speaker ?? SPEAKERS[target.id] ?? null, at };
  }

  /** Tells the HUD where heads and feet are on the screen. */
  private placePopups(): void {
    const { worldView } = this.cameras.main;
    const { zoom } = this.scale;
    const inBed = this.state.phase === 'alarm' || this.state.phase === 'sleeping';
    const at = inBed ? this.phoneHome : this.speakerAt ?? this.player;
    const height = inBed ? 8 : !this.speakerAt && (this.state.riding || this.state.pushing) ? 33 : 23;
    const lift = inBed || this.speakerAt ? 0 : liftOf(this.state);
    // He has gone; nobody hears the rest.
    if (this.floor.now?.at && !this.state.menu && !worldView.contains(at.x, at.y)) this.voiceFloor({ ...this.floor, now: null });
    // The bare E sits on the thing it works; instructions follow Aman.
    const marked = this.state.prompt === '[E]' && this.state.phase === 'exploring' && this.activeTarget ? this.activeTarget.at : this.player;
    // Choices open on the far side of whatever he is using, or of whoever is talking.
    const away = this.speakerAt ? at.x - this.player.x : inBed || !this.activeTarget ? 0 : this.player.x - this.activeTarget.at.x;
    this.bridge.onAnchors?.({
      x: (at.x - worldView.x) * zoom,
      headY: (at.y - height - lift - worldView.y) * zoom,
      feetY: (at.y - worldView.y) * zoom,
      worldX: this.player.x,
      worldY: this.player.y,
      inKitchen: this.state.zone === 'room' && this.player.visible && this.atTheStove(),
      promptX: (marked.x - worldView.x) * zoom,
      promptY: (marked.y - worldView.y) * zoom,
      beside: inBed || this.state.menu !== null || this.state.phase === 'cooking',
      side: inBed ? 1 : Math.abs(away) < 3 ? 0 : Math.sign(away),
      reach: (this.state.riding && !this.speakerAt ? 15 : 9) * zoom,
    });
  }

  private atTheStove(): boolean {
    const [left, top, w, h] = this.dwelling?.kitchen ?? [116, 96, 38, 42];
    const { x, y } = this.player;
    return x >= left && x <= left + w && y >= top && y <= top + h;
  }

  private setState(change: Partial<SimState>): void {
    this.state = { ...this.state, ...change };
    this.publish();
  }

  private publish(): void {
    if (gameOver(this.state)) {
      this.audio.setMuted(true);
      this.scene.pause();
      this.autosave();
    }
    const snapshot = buildSnapshot(this.state);
    const stage = this.stageName();
    this.bridge.publish(stage ? { ...snapshot, zoneLabel: stage } : snapshot);
  }

  /** What the room of the moment is called. A floor upstairs goes by the name of the company. */
  private stageName(): string | null {
    const stage = stageAt(this.player.x, this.player.y);
    if (!stage || this.state.zone === 'office') return null;
    const { office, enclave } = this.state.life;
    if (stage === 'hall' && enclave.room) return ROOMS[enclave.room];
    return office.room === 'interview' ? 'Career Centre' : STAGES[stage].name;
  }

  private onShutdown(): void {
    this.events.off(Phaser.Scenes.Events.DESTROY, this.onShutdown, this);
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
    this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.followShadows, this);
    this.events.off(Phaser.Scenes.Events.RENDER, this.placePopups, this);
    this.eachSystem(system => system.destroy?.());
    this.systems = [];
    this.minigame = null;
    this.bridge.unbindCommands();
    this.audio.dispose();
    this.clearSceneReferences();
  }

  /** Scene instances survive a stop, but their display objects and timers do not. */
  private clearSceneReferences(): void {
    this.props.clear();
    for (const list of [this.walkers, this.sites, this.staff, this.standing, this.litter, this.officeBeams, this.shopLights,
      this.movingShadows, this.windows, this.lamps, this.animals, this.bulls, this.targets]) {
      list.length = 0;
    }
    this.activeTarget = null;
    this.speakerAt = null;
    this.onChoose = null;
    this.bullContact = null;
    this.floor = SILENCE;
    this.pressedAt = -ANSWERED;
    this.occupied = false;
    this.fading = false;
    this.hornCooldown = 0;
    this.fanSpeed = 0;
    this.walkedFor = 0;
    this.stepIn = 0;
    this.motion = parkedAt(0);
    this.hold = 0;
    this.joltIn = 0;
    this.checkpoints.clear();
    this.facing = 'down';
    this.powerCutUntold = false;
    this.wentIn = null;
  }
}
