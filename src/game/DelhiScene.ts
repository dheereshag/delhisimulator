import { companies, companyFor } from './companies.ts';
import { workMenu, workChoice } from './work.ts';
import {
  avenues, campuses, campusWalls, deskFor, districtLighting, districtWalls, insideCampus, laptop, parkingDirection, ring, workplaceZone, type Campus,
} from './district.ts';
import { careerChoice, careerMenu, interviewReminder } from './career.ts';
import { hygieneChoice, hygieneMenu, hygienePenalty } from './hygiene.ts';
import { Animal } from './animals.ts';
import { CAR_PAINT } from './art/street.ts';
import { CrossingLights } from './signals.ts';
import { CROSSINGS, crossedStopLine, roadAhead, STOP_OFFSET, waitingAtLight } from './traffic.ts';
import Phaser from 'phaser';
import { borrow, gameOver } from './finance.ts';
import { PERSON_FRAMES } from './art/people.ts';
import { callAmbulance, impact, incidentMenu, resolveIncident, type Incident } from './incidents.ts';
import { available, completeTask, JOBS, type Task } from './jobs.ts';
import { AudioEngine } from './audio.ts';
import { GameBridge } from './bridge.ts';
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
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './config.ts';
import { BURNER_POS, DOORWAYS, resolveZone, SCOOTER_START, WAKE_POS, ZONE_RECTS, type Rect } from './map.ts';
import { deleteSave, restoreState, saveGame, type SaveGame } from './save.ts';
import {
  advanceMinutes,
  applyCollapse,
  applyMeal,
  applySleep,
  applySnooze,
  applyWork,
  buildSnapshot,
  burnPetrol,
  buyItem,
  canBuy,
  canCook,
  createInitialState,
  daylight,
  daysLate,
  fillPetrol,
  formatClock,
  fuelPrice,
  serviceScooter,
  scooterPerformance,
  pushDestination,
  type PushDestination,
  ringingMinute,
  type Fuel,
  hasPower,
  isBedtime,
  isSunday,
  isWorkTime,
  kicksNeeded,
  loadWatts,
  payBribe,
  payChallan,
  payElectricity,
  payRent,
  petrolToBuy,
  recordRedLight,
  refillGas,
  rentOwed,
  unpaidBill,
} from './simulation.ts';
import { line } from './story.ts';
import { registerGameTextures, registerStreetLighting, scooterTexture, tintImage } from './textures.ts';
import type { Devices, FacingDir, MealId, Menu, MenuOption, OutfitId, ShopId, ShopItemId, SimState, ZoneId } from './types.ts';
import { directionOf, personFrame, Walker } from './walkers.ts';

type KeyName = 'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd' | 'e' | 'f' | 'j' | 'h' | 'space' | 'enter' | 'esc';

/** Something E works on: a fixed spot from the map, or a person who may walk about. */
interface Target {
  id: string;
  prompt: string;
  radius: number;
  at: { x: number; y: number };
  visible?: () => boolean;
}

interface Vehicle {
  sprite: Phaser.Physics.Arcade.Image;
  direction: 1 | -1;
  beam: Phaser.GameObjects.Image;
  tail: Phaser.GameObjects.Image;
  cruise: number;
  speed: number;
  blockedFor: number;
  bump: number;
}

const SHOPFRONTS = ['shop-general', 'shop-salon', 'shop-mobile', 'shop-sweets', 'shop-tailor'];

/** Names on the popups of people who talk. */
const SPEAKERS: Record<string, string> = {
  aunty: 'Landlady', boss: 'Boss', priya: 'Priya', rohit: 'Rohit', neha: 'Neha', imran: 'Imran', kavya: 'Kavya',
  uncle: 'Old man', reception: 'Reception', clinic: 'Chemist', general_store: 'Gupta ji', chai_tapri: 'Tea seller',
  sweet_shop: 'Shree Sweets', salon: 'Barber', mobile_shop: 'Raju', tailor: 'Tailor', whiteboard: 'Whiteboard',
  police: 'Traffic police',
};

// Pixels a second, and pixels a second squared
const WALK_SPEED = SPEED.walk * KMH;
const PUSH_SPEED = SPEED.pushScooter * KMH;
const TOP_SPEED = SPEED.scooter * KMH;
const THROTTLE = 260;
const BRAKES = 620;
const ROLLING = 110;
const TRAFFIC_THROTTLE = 160;
/** Slow enough to put a foot down. */
const STEP_OFF_SPEED = 60;
const WORK_MINUTES_PER_TICK = 15;

const DEPTH_CEILING = WORLD_HEIGHT + 100;
const DEPTH_SHADE = DEPTH_CEILING + 100;
const DEPTH_GLOW = DEPTH_SHADE + 10;

const rupees = (amount: number): string => `₹${Math.round(amount).toLocaleString('en-IN')}`;

export class DelhiScene extends Phaser.Scene {
  private readonly bridge: GameBridge;
  private readonly save: SaveGame | null;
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
  private trafficHornCooldown = 0;
  private traffic: Vehicle[] = [];
  private readonly trafficObstacles: Array<{ x: number; y: number; width: number }> = [];
  private litter: Phaser.GameObjects.Image[] = [];

  private fan!: Phaser.GameObjects.Image;
  private flame!: Phaser.GameObjects.Image;
  private pot!: Phaser.GameObjects.Image;
  private sunbeam!: Phaser.GameObjects.Image;
  private officeBeams: Phaser.GameObjects.Image[] = [];
  private festoons!: Phaser.GameObjects.Graphics;
  private shopLights: Phaser.GameObjects.Image[] = [];
  private movingShadows: Array<{ actor: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Image }> = [];
  private smog!: Phaser.GameObjects.Particles.ParticleEmitter;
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
  private stepIn = 0;
  private fanSpeed = 0;
  private phoneHome = { x: 0, y: 0 };
  private speechTimer: Phaser.Time.TimerEvent | null = null;
  /** The power went while something else was being said; tick() mentions it at the next quiet moment. */
  private powerCutUntold = false;
  private onChoose: ((id: string) => void) | null = null;
  /** Whoever the popup hangs over, or null for Aman. */
  private speakerAt: { x: number; y: number } | null = null;
  /** The speed the scooter should have, to notice when something stopped it. */
  private rodeAt = 0;
  private joltIn = 0;
  private animals: Animal[] = [];
  private bulls: Phaser.GameObjects.Image[] = [];
  private bullContact: Phaser.GameObjects.Image | null = null;
  private potholes: Array<{ x: number; y: number }> = [];
  private police!: Phaser.GameObjects.Sprite;
  private previousRoadX = 0;
  private readonly checkpoints = new Map<number, Phaser.GameObjects.Sprite>();

  constructor(bridge: GameBridge, save: SaveGame | null) {
    super('DelhiScene');
    this.bridge = bridge;
    this.save = save;
  }

  preload(): void {
    if (!this.cache.tilemap.exists('delhi')) this.load.tilemapTiledJSON('delhi', 'maps/delhi.json');
    if (!this.textures.exists('tiles')) this.load.image('tiles', 'maps/tiles.png');
  }

  create(): void {
    this.audio = new AudioEngine();
    this.state = this.save ? restoreState(this.save) : createInitialState();

    registerGameTextures(this);
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.buildMap();
    this.buildDistrict();
    this.buildPeople();
    this.buildStreetLife();
    this.buildPlayer();
    this.buildLight();
    this.setupCamera();
    this.setupInput();
    this.setupTimers();
    this.bindCommands();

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
    if (this.state.incident) return this.updateActivity(interact, cancel);
    if (vehicle && this.state.riding && this.state.menu?.options[0]?.id === 'kick') return this.choose('cancel');
    this.animateRoom(dt);
    this.updateTraffic(dt);
    for (const animal of this.animals) animal.update(dt, this.player, this.scooter);
    for (const walker of this.walkers) {
      if (!walker.sprite.visible) continue;
      if (this.state.riding) walker.noticeScooter(this.player, Math.abs(this.rodeAt));
      walker.update(dt, this.player);
    }
    this.updateOfficeDoor();

    this.lookAhead(dt);

    if (this.state.phase !== 'exploring' || this.state.menu) return this.updateActivity(interact, cancel);

    if (this.state.riding && this.checkJunction()) return;
    if (this.checkImpact()) return;
    if (jobs && !this.state.riding && !this.state.pushing) return this.openActivity('home');
    this.updateMovement(dt);
    if (this.state.menu) return;
    this.updateZone();
    this.updateTarget();
    if (vehicle) return this.toggleScooter();
    if (!interact || !this.activeTarget) return;
    if (this.state.riding && Math.abs(this.rodeAt) > STEP_OFF_SPEED) return this.say('too_fast');
    this.learn(this.activeTarget.id);
    this.interact(this.activeTarget.id);
  }

  private updateActivity(interact: boolean, cancel: boolean): void {
    this.player.setVelocity(0, 0);
    this.rodeAt = 0;
    if (this.state.menu) {
      const { up, w, down, s } = this.keys;
      const step = [down, s].some(Phaser.Input.Keyboard.JustDown) ? 1 : [up, w].some(Phaser.Input.Keyboard.JustDown) ? -1 : 0;
      if (step !== 0) this.moveChoice(step);
      else if (interact) this.choose(this.state.menu.options[this.state.menuIndex].id);
      else if (cancel) this.choose('cancel');
    } else if (this.state.phase === 'working') {
      this.player.setFrame(12 + (Math.floor(this.time.now / 220) % 2));
      if (interact) {
        this.learn('stopping');
        this.stopWork('work_stop');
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
      if (name !== 'dog' && name !== 'cow' && name !== 'street-south') this.addWall([x, y, width, height]);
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
      at: this.animals.find(({ image }) => image.x === x && image.texture.key === (name === 'stray_dog' ? 'dog' : name))?.image ?? { x, y },
      visible: name === 'washroom' ? () => this.player.x >= 198 && this.player.x <= 266 &&
        this.player.y >= 128 && this.player.y <= 200 :
        name === 'reception' || name === 'meeting' ? () => isWorkTime(this.state) : undefined,
    }));

    this.targets.push({ id: 'sabzi', prompt: '[E] Buy groceries', radius: 26, at: this.prop('veg-cart') });
    const phone = this.prop('phone');
    this.phoneHome = { x: phone.x, y: phone.y };
    this.fan = this.add.image(104, 124, 'fan', 0).setDepth(DEPTH_CEILING).setAlpha(0.8);
    this.flame = this.add.image(BURNER_POS.x, BURNER_POS.y, 'flame', 0).setOrigin(0.5, 1).setDepth(111).setVisible(false);
    this.pot = this.add.image(BURNER_POS.x, BURNER_POS.y - 1, 'pot', 0).setOrigin(0.5, 1).setDepth(112).setVisible(false);
  }

  private buildProps(): void {
    // Flat props lie on the floor or hang on a wall, so everyone walks in front of them.
    this.objects('props').forEach(({ name, x, y, props }, index) => {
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
    this.add.image(laptop.x, laptop.y, 'laptop', 0).setOrigin(0).setDepth(laptop.y + 26);
    this.addWall([laptop.x + 2, laptop.y + 17, 34, 10]);
    this.targets.push({ id: 'laptop', at: { x: laptop.x + 19, y: laptop.y + 14 }, radius: 16, prompt: '[E] Laptop · Study' });
    for (const wall of districtWalls()) this.addWall(wall);
    for (const campus of campuses) this.buildCampus(campus);
    this.lineBoulevard();
  }

  private lineBoulevard(): void {
    for (let i = 0; i < 72; i++) {
      const angle = i * Math.PI / 36;
      const radius = ring.radius + (i % 2 ? 72 : -70);
      const x = Math.round(ring.x + Math.cos(angle) * radius);
      const y = Math.round(ring.y + Math.sin(angle) * radius);
      if (Math.abs(x - ring.x) < 68 || avenues.some(row => Math.abs(y - row) < 66)) continue;
      if (campuses.some(c => x >= c.x - 25 && x <= c.x + 345 && y >= c.y && y < c.y + 244)) continue;
      const key = i % 4 === 0 ? 'street-light' : i % 3 === 0 ? 'bush' : 'tree';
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
      { id: 'desk', at: deskFor(id), radius: 24, prompt: '[E] Engineering desk', visible: inside },
      { id: 'meeting', at: { x: x + 86, y: y + 112 }, radius: 23, prompt: '[E] Meeting', visible: () => inside() && isWorkTime(this.state) },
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
    this.buildTraffic();
    this.drawWires();
    this.police = this.add.sprite(0, 0, 'person-police', 0).setOrigin(0.5, 1).setVisible(false);
  }

  private buildRoadHazards(): void {
    this.potholes = this.objects('props').filter(({ name }) => name === 'pothole');
    for (const [x, y] of [[410, 365], [846, 414], [1370, 365], [1702, 414], [1980, 365]]) {
      this.add.image(x, y, 'pothole').setOrigin(0.5, 1).setDepth(2);
      this.potholes.push({ x, y });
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

  private buildTraffic(): void {
    let paint = 0;
    // Traffic keeps left: the near lane goes east, the far lane goes west.
    for (const [key, x, direction] of [
      ['car', 120, 1], ['auto', 840, 1], ['car', 1460, 1], ['auto', 2100, 1],
      ['auto', 40, -1], ['car', 700, -1], ['auto', 1500, -1], ['car', 2170, -1],
    ] as const) {
      const y = direction > 0 ? 362 : 410;
      const sprite = this.physics.add.image(x, y, key, 0).setOrigin(0.5, 1).setFlipX(direction < 0).setDepth(y).setImmovable(true);
      if (key === 'car') sprite.setFrame(paint++ % CAR_PAINT.length);
      sprite.body.setSize(sprite.width - 2, 8, false).setOffset(1, sprite.height - 9);
      this.trafficObstacles.push(sprite);
      const beam = this.beam(x + direction * (sprite.width / 2 - 2), y - 9, direction < 0);
      const tail = this.add.image(x, y, 'tail').setDepth(DEPTH_GLOW).setBlendMode(Phaser.BlendModes.ADD);
      this.traffic.push({ sprite, direction, beam, tail, cruise: this.cruiseSpeed(key), speed: 0, blockedFor: 0, bump: 0 });
    }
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
    this.scooter = this.physics.add.staticImage(parked.x, parked.y, 'scooter', 0).setOrigin(0.5, 1);
    const body = this.scooter.body as Phaser.Physics.Arcade.StaticBody;
    body.setSize(20, 5, false).setOffset(this.scooter.width / 2 - 10, this.scooter.height - 6);
    this.parkScooter(parked.x, parked.y);

    this.player = this.physics.add.sprite(WAKE_POS.x, WAKE_POS.y, `aman-${this.state.outfit}`, 0).setOrigin(0.5, 1);
    this.player.setCollideWorldBounds(true).setVisible(false);
    this.player.body!.setSize(10, 8, false);
    this.player.body!.setOffset(3, 15);
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, this.scooter);
    this.physics.add.collider(this.player, this.traffic.map(({ sprite }) => sprite));
  }

  private parkScooter(x: number, y: number): void {
    this.scooter.setTexture(scooterTexture(this, this.state, 'parked'), 0).setDepth(y).setVisible(true);
    const body = this.scooter.body as Phaser.Physics.Arcade.StaticBody;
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
      const width = actor.displayWidth;
      const shadow = this.add.image(actor.x - 2, actor.y, 'shadow').setDepth(3)
        .setDisplaySize(width + 4, Math.min(14, width * 0.25 + 3)).setAlpha(0.78);
      if (moving) this.movingShadows.push({ actor, shadow });
    }
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.followShadows, this);
    this.followShadows();
  }

  private followShadows(): void {
    for (const { actor, shadow } of this.movingShadows) {
      if (shadow.visible !== actor.visible) shadow.setVisible(actor.visible);
      if (shadow.x !== actor.x - 1 || shadow.y !== actor.y - 1) shadow.setPosition(actor.x - 1, actor.y - 1);
      if (actor === this.player) shadow.displayWidth = actor.displayWidth + 3;
    }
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
    this.sunbeam = this.add.image(56, 88, 'sunlight').setOrigin(0).setDepth(DEPTH_CEILING - 1);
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
        const extra = zone === 'office' || zone === 'street' ? district[zone] : [];
        for (const [x, y, w, h] of [...ZONE_RECTS[zone], ...extra]) graphics.fillRect(x, y, w, h);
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

    this.tubeGlow = this.glow(60, 73, 1).setScale(0.55, 0.26);
    this.buildAtmosphere();
    this.buildSmog();
  }

  private buildAtmosphere(): void {
    const { x, y } = this.prop('tea-stall');
    this.teaSteam = this.add.particles(x - 9, y - 21, 'smog', {
      speedX: { min: -3, max: 4 }, speedY: { min: -11, max: -7 },
      scale: { start: 0.45, end: 1.8 }, alpha: { start: 0.68, end: 0 },
      lifespan: 1350, frequency: 140, maxAliveParticles: 10,
    }).setDepth(y + 1).setBlendMode(Phaser.BlendModes.ADD);

    const edges = this.add.image(0, 0, 'vignette').setOrigin(0).setScrollFactor(0).setDepth(DEPTH_GLOW + 1);
    this.goldenHour = this.add.image(0, 0, 'sunset').setOrigin(0).setScrollFactor(0).setDepth(DEPTH_SHADE + 1);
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

  private buildSmog(): void {
    // Drifting smog, fixed to the screen and only shown on the street
    const smogArea = new Phaser.Geom.Rectangle(-40, 0, this.scale.width + 40, this.scale.height);
    const resize = (): void => { smogArea.width = this.scale.width + 40; smogArea.height = this.scale.height; };
    this.onResize(resize);
    this.smog = this.add
      .particles(0, 0, 'smog', {
        emitZone: { type: 'random', source: smogArea },
        speedX: { min: 7, max: 16 },
        speedY: { min: -2, max: 2 },
        alpha: { start: 0.4, end: 0 },
        lifespan: { min: 3200, max: 5200 },
        frequency: 70,
        maxAliveParticles: 70,
        advance: 3500,
      })
      .setDepth(DEPTH_SHADE - 1)
      .setScrollFactor(0);
  }

  private setupCamera(): void {
    const camera = this.cameras.main;
    camera.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    camera.startFollow(this.player, true, 0.14, 0.14);
    camera.centerOn(this.save?.x ?? WAKE_POS.x, this.save?.y ?? WAKE_POS.y);
  }

  private setupInput(): void {
    const keyboard = this.input.keyboard!;
    const { UP, DOWN, LEFT, RIGHT, W, A, S, D, E, F, H, J, SPACE, ENTER, ESC } = Phaser.Input.Keyboard.KeyCodes;
    this.keys = keyboard.addKeys(
      { up: UP, down: DOWN, left: LEFT, right: RIGHT, w: W, a: A, s: S, d: D, e: E, f: F, h: H, j: J, space: SPACE, enter: ENTER, esc: ESC }
    ) as Record<KeyName, Phaser.Input.Keyboard.Key>;

    keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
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
      main_gate: 'Home', office_door: companies.base.name, petrol_pump: 'Petrol pump',
      washroom: 'Washroom', library: 'Public library', interview: 'Career Centre',
    };
    for (const { id } of campuses) names[id] = companies[id].name;
    const employer = companyFor(this.state);
    names[employer.id === 'base' ? 'office_door' : employer.id] += ' · Your office';
    for (const [id, shop] of Object.entries(SHOPS)) names[id] = shop.name.split(' · ')[0];
    return Object.entries(names).map(([id, name]) => {
      const { x, y } = this.targets.find(target => target.id === id)!.at;
      return { name, x, y };
    }).sort((a, b) => a.x - b.x);
  }

  private bindCommands(): void {
    const keyboard = this.input.keyboard!;
    this.bridge.bindCommands({
      ambulance: () => this.requestAmbulance(),
      streetMap: () => ({
        player: { x: this.player.x, y: this.player.y },
        scooter: this.scooter.visible ? { x: this.scooter.x, y: this.scooter.y } : { x: this.player.x, y: this.player.y },
        places: this.mapPlaces(),
      }),
      borrow: (bank) => {
        this.state = borrow(this.state, bank);
        this.publish();
        this.autosave();
      },
      toggleMute: () => {
        this.setState({ muted: !this.state.muted });
        this.autosave(); // heard once the settings window closes
      },
      newGame: () => {
        this.scene.pause(); // stops autosave from writing the save back
        void deleteSave().then(() => window.location.reload());
      },
      chooseOption: (id) => this.choose(id),
      setPaused: (paused) => {
        if (gameOver(this.state)) return;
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
    else if (before.phase === 'working') this.state = applyWork(before, WORK_MINUTES_PER_TICK);
    else return;

    this.afterTime(before);
    if (gameOver(this.state)) return this.publish();
    if (this.state.health <= 0) return this.collapse();
    const reminder = interviewReminder(this.state, before);
    if (this.state.health < 20 && before.health >= 20) this.say('low_health');
    else if (reminder && !this.state.speech) this.speak(reminder, 4500);
    if (this.powerCutUntold && !this.state.speech && ['room', 'corridor'].includes(this.state.zone)) {
      this.powerCutUntold = false;
      if (!hasPower(this.state)) this.say('power_cut');
    }
    if (this.state.phase === 'working' && !isWorkTime(this.state)) this.stopWork('work_done');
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
      this.speak(`Red light · E-challan −₹${due}. The camera never blinks.`, 3800);
      this.audio.play('cash');
    }
    if (this.state.lastCredit !== before.lastCredit) this.audio.play('cash');
    if (hasPower(before) && !hasPower(this.state)) {
      this.applyDevices();
      this.powerCutUntold = true;
    }
    this.applyTimeOfDay();
  }

  private autosave(): void {
    const { riding, pushing } = this.state;
    void saveGame(this.state, pushing ? this.stepOffPoint() : this.player, riding || pushing ? this.player : this.scooter);
  }

  private applyTimeOfDay(): void {
    const { minuteOfDay, devices } = this.state;
    const day = daylight(minuteOfDay);
    const lit = devices.lightOn && hasPower(this.state);
    const inRoom = lit ? 1 : day * (devices.curtainsOpen ? 1 : 0.45);
    const employer = companyFor(this.state);
    const officeOpen = this.officeOpen() || isWorkTime(this.state) || (this.state.zone === 'office' &&
      this.within({ open: employer.startMinute - 60, close: employer.endMinute + 60 }));

    this.night.room.setAlpha(0.62 * (1 - inRoom));
    this.night.corridor.setAlpha(0.3 * (1 - day));
    this.night.street.setAlpha(0.46 * (1 - day));
    this.night.office.setAlpha(officeOpen ? 0 : 0.6);
    this.updateLighting(day, devices.curtainsOpen);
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

  private updateLighting(day: number, curtainsOpen: boolean): void {
    const { minuteOfDay } = this.state;
    const morning = minuteOfDay < 720;
    const warmth = Math.max(0, 1 - Math.abs(minuteOfDay - (morning ? 405 : 1060)) / 96);
    this.goldenHour.setFlipX(!morning).setAlpha(warmth * (morning ? 0.55 : 0.88));
    this.streetShadows.setAlpha(day * 0.34);
    this.streetLights.setAlpha(1 - day);
    this.festoons.setAlpha(this.within(SHOP_HOURS) ? 1 - day : 0);
    this.sunbeam.setAlpha(curtainsOpen ? day * 0.82 : 0);
    this.sunbeam.setFlipX(minuteOfDay >= 720).setX(minuteOfDay >= 720 ? 82 : 56);
    this.officeBeams.forEach((beam) => beam.setAlpha(day * 0.35));
    this.lamps.forEach((lamp) => lamp.setAlpha(0.66 * (1 - day)));
    this.shopLights.forEach((light) => light.setAlpha(this.within(SHOP_HOURS) ? 0.58 * (1 - day) : 0));
    this.traffic.forEach(({ beam }) => beam.setAlpha(0.72 * (1 - day)));

    const dark = Phaser.Display.Color.ValueToColor(0x26305a);
    const { r, g, b } = Phaser.Display.Color.Interpolate.ColorWithColor(dark, Phaser.Display.Color.ValueToColor(0xffffff), 100, day * 100);
    const sky = Phaser.Display.Color.GetColor(r, g, b);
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
    this.player.setVisible(false).setPosition(WAKE_POS.x, WAKE_POS.y);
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
    this.leaveBed(WAKE_POS);
    this.state = { ...this.state, phase: 'exploring', alarmRinging: false };
    const reminder = interviewReminder(this.state);
    if (reminder) return this.speak(reminder, 4800);
    if (!this.state.learned.includes('career')) {
      this.learn('career');
      this.speak('Goal · Become operations lead. J for jobs, M for the map.', 4800);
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
  }

  private sleep(): void {
    this.state = { ...this.state, phase: 'sleeping' };
    this.player.setVisible(false);
    this.prop('bed').setFrame(1);
    this.say(isBedtime(this.state.minuteOfDay) ? 'sleep_start' : 'nap_start', 1200);
    const pending = this.state.pendingDeductionInr;
    this.fadeThrough(applySleep, () => {
      if (this.state.phase === 'alarm') return this.startAlarm();
      this.leaveBed(WAKE_POS);
      const missed = this.state.pendingDeductionInr - pending;
      if (missed > 0) this.speak(`Slept through work. ₹${missed} off my next wages.`, 3200);
      else this.say('nap_end');
    });
  }

  private collapse(): void {
    if (this.state.riding || this.state.pushing) {
      this.dismount();
      this.parkScooter(SCOOTER_START.x, SCOOTER_START.y); // someone wheels it home, out of the traffic
    }
    this.state = { ...this.state, phase: 'sleeping' };
    this.audio.setLoop('typing', 0);
    this.fadeThrough(applyCollapse, () => {
      this.leaveBed(WAKE_POS);
      this.showZone(); // applyCollapse already moved him to the room
      this.say('collapse', 5000);
    });
  }

  /** Fades to black, lets the time pass, then fades back in. */
  private fadeThrough(change: (state: SimState) => SimState, then: () => void): void {
    this.publish();
    this.cameras.main.fadeOut(500, 12, 10, 8);
    this.time.delayedCall(1000, () => {
      const before = this.state;
      this.state = change(before);
      this.afterTime(before);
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
    const pace = pushing ? PUSH_SPEED : WALK_SPEED;
    direction.normalize().scale(this.state.brokenLeg ? pace * 0.45 : pace);
    this.player.setVelocity(direction.x, direction.y);
    this.walkedFor = moving ? this.walkedFor + dt : 0;
    if (pushing) {
      if (direction.x !== 0) this.player.setFlipX(direction.x < 0);
      this.player.setFrame(Math.floor(this.walkedFor * 4) % 2);
    } else {
      if (moving) this.facing = directionOf(direction.x, direction.y);
      this.player.setFrame(personFrame(this.facing, this.walkedFor));
    }
    this.stepIn = moving ? this.stepIn - dt : 0.14;
    if (this.stepIn <= 0) {
      this.stepIn = 0.34;
      this.audio.playFootstep(this.state.zone);
    }
  }

  /** The road runs horizontally. Counter-steer to slow down before changing direction. */
  private ride(throttle: number, steer: number, dt: number): void {
    const { velocity } = this.player.body!;
    const braking = this.keys.space.isDown;
    if (braking) throttle = 0;
    const speed = this.scooterSpeed(velocity.x, throttle, dt);
    const { x, y } = this.player;
    const drift = braking ? 0 : steer * this.steeringSpeed(x, y, speed);
    this.player.setVelocity(speed, Phaser.Math.Linear(velocity.y, drift, Math.min(1, dt * 9)));
    this.rodeAt = speed;
    const fast = velocity.length();
    this.player.setFrame(fast > 8 ? Math.floor(this.time.now / (fast > 150 ? 70 : 140)) % 2 : 0);

    this.state = burnPetrol(this.state, velocity.length() * dt);
    if (this.state.petrolL <= 0) {
      this.dismount();
      this.autosave();
      return this.offerPush('petrol_pump');
    }
    this.audio.runEngine(fast / TOP_SPEED, throttle !== 0);

    const left = this.player.flipX;
    this.headlight.setFlipX(left).setOrigin(left ? 1 : 0, 0.5).setPosition(x + (left ? -10 : 10), y - 12);
    this.headlight.setAlpha(this.state.brokenLamp ? 0 : 0.7 * (1 - daylight(this.state.minuteOfDay)));

  }

  private steeringSpeed(x: number, y: number, speed: number): number {
    if (y > 416) return 215 * scooterPerformance(this.state).speed;
    if (Math.abs(x - ring.x) < 60 || CROSSINGS.some(lane => Math.abs(lane - x) <= 16)) return 100;
    return 24 + Math.abs(speed) * 0.3;
  }

  private updateHorn(dt: number): void {
    this.hornCooldown -= dt;
    if (!Phaser.Input.Keyboard.JustDown(this.keys.h) || this.hornCooldown > 0) return;
    if (!this.state.riding || this.state.phase !== 'exploring' || this.state.menu) return;
    this.hornCooldown = 0.7;
    this.audio.beep();
    for (const walker of this.walkers) walker.hearHorn(this.player);
  }

  private scooterSpeed(speed: number, throttle: number, dt: number): number {
    const braking = this.keys.space.isDown || throttle * speed < 0;
    if (throttle !== 0 && !braking && this.state.petrolL > 0) {
      const performance = scooterPerformance(this.state);
      const limit = TOP_SPEED * performance.speed;
      const pull = THROTTLE * performance.torque * (1.1 - Math.abs(speed) / limit);
      speed = Phaser.Math.Clamp(speed + throttle * pull * dt, -limit, limit);
      this.player.setFlipX(throttle < 0);
    } else {
      speed = this.slowDown(speed, braking ? BRAKES : ROLLING, dt);
    }

    this.joltIn -= dt;
    const { x, y } = this.player;
    if (this.joltIn <= 0 && Math.abs(speed) > 65 && this.onPothole(x, y)) {
      this.joltIn = 0.32;
      this.state = { ...this.state, wear: Math.min(100, this.state.wear + (Math.abs(speed) > 200 ? 6 : 2)) };
      speed *= 0.5;
      this.cameras.main.shake(180, 0.006);
      this.audio.play('thud');
      this.say('pothole');
    }
    return speed;
  }

  private slowDown(speed: number, by: number, dt: number): number {
    return Math.sign(speed) * Math.max(0, Math.abs(speed) - by * dt);
  }

  private nearBull(): Phaser.GameObjects.Image | undefined {
    const { x, y } = this.player;
    const reach = this.state.riding || this.state.pushing ? 27 : 21;
    return this.bulls.find((bull) => Math.abs(bull.x - x) <= reach && Math.abs(bull.y - y) <= 10);
  }

  private checkImpact(): boolean {
    const { x } = this.player;
    const bull = this.nearBull();
    if (!bull) this.bullContact = null;
    if (bull && bull !== this.bullContact) {
      this.bullContact = bull;
      bull.setFlipX(x < bull.x);
      this.tweens.add({ targets: bull, angle: bull.flipX ? -14 : 14, duration: 130, yoyo: true });
      return this.startIncident('bull');
    }
    if (!this.state.riding) return false;
    const speed = this.player.body!.velocity;
    if (Math.max(Math.abs(this.rodeAt), speed.length()) > 12 && this.hitsPedestrian()) return this.startIncident('pedestrian');
    if (Math.abs(this.rodeAt) - Math.abs(speed.x) > 130) return this.startIncident('crash');
    return false;
  }

  private hitsPedestrian(): boolean {
    const { x, y } = this.player;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const lastX = body.prev.x + body.halfWidth;
    for (const { sprite } of this.walkers) {
      if (!sprite.visible || Math.abs(sprite.y - y) > 8) continue;
      if (sprite.x >= Math.min(x, lastX) - 15 && sprite.x <= Math.max(x, lastX) + 15) return true;
    }
    return false;
  }

  private startIncident(kind: Incident['kind']): true {
    this.cameras.main.shake(200, 0.008);
    this.audio.play('thud');
    const before = this.state;
    this.state = { ...impact(before, kind, this.rodeAt), prompt: null, speech: null };
    const facingLeft = this.player.flipX;
    if (before.riding || before.pushing) this.dismount();
    this.physics.world.pause();
    this.player.setVelocity(0, 0);
    this.rodeAt = 0;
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
      const docked = this.state.pendingDeductionInr - before.pendingDeductionInr;
      if (this.state.incident.stage === 'jail' && docked > 0) this.bossCall(docked);
      else this.showIncident();
      return this.autosave();
    }
    this.physics.world.resume();
    this.bullContact = this.nearBull() ?? null;
    this.state = { ...this.state, prompt: null };
    if (this.state.health <= 0) return this.collapse();
    this.publish();
    this.autosave();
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
    const days = this.state.incident!.days;
    const message = days === 1 ? 'Aman, where are you? HR marked you absent.' : 'Another missed shift. I need a return date.';
    this.audio.play('snooze');
    this.openMenu({
      title: `Boss calling · “${message} ₹${docked} off your next wages.”`,
      options: [{ id: 'hangup', label: 'End call · Back to lockup' }],
    }, () => this.showIncident(), { cancel: null });
  }

  /** Shows more of the road in front the faster he goes. */
  private lookAhead(dt: number): void {
    const offset = this.cameras.main.followOffset;
    offset.x = Phaser.Math.Linear(offset.x, this.state.riding ? -this.player.body!.velocity.x * 0.35 : 0, Math.min(1, dt * 3));
  }

  private toggleScooter(): void {
    if (this.state.riding || this.state.pushing) {
      if (this.player.body!.velocity.length() > STEP_OFF_SPEED) return this.say('too_fast');
      const hint = parkingDirection(this.player.x, this.player.y);
      if (hint) return this.speak('Security says no parking here. ' + hint, 2000);
      this.dismount();
      this.autosave();
      return;
    }
    if (Phaser.Math.Distance.BetweenPoints(this.player, this.scooter) >= 26) return;
    const destination = pushDestination(this.state);
    if (destination) return this.offerPush(destination);
    this.askHelmet();
  }

  private offerPush(destination: PushDestination): void {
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
        this.state = { ...this.state, helmet: id === 'wear' };
        this.takeScooter('riding');
        this.startScooter();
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
    this.askKick('scooter_on', 1, kicksNeeded(Math.random(), this.state.wear));
  }

  private askKick(knot: string, kick: number, needed: number): void {
    this.player.setFrame(0);
    this.openMenu(
      { title: line(knot), options: [{ id: 'kick', label: kick === 1 ? 'Kick it' : kick < 4 ? 'Kick again' : 'Kick with feelings', icon: 'boot' }] },
      () => this.kick(kick, needed),
      { cancel: 'Give up, get off', onCancel: () => this.dismount() }
    );
  }

  private kick(kick: number, needed: number): void {
    this.setState({ phase: 'kicking', speech: null });
    this.player.setFrame(2);
    this.time.delayedCall(170, () => {
      this.player.setFrame(3);
      this.audio.play('kick');
    });
    this.time.delayedCall(850, () => {
      this.setState({ phase: 'exploring' });
      if (kick < needed) return this.askKick(kick < 3 ? 'kick_failed' : 'kick_failed_again', kick + 1, needed);
      this.player.setFrame(0);
      this.audio.play('engineStart');
      this.audio.runEngine(0, false);
      this.setState({ mood: kick === 1 ? 'happy' : kick === SCOOTER.maxKicks ? 'annoyed' : 'okay' });
      this.say(kick === 1 ? 'kick_first' : kick === SCOOTER.maxKicks ? 'kick_finally' : 'kick_started');
    });
  }

  /** He either sits on the scooter or walks beside it; both ways they move as one. */
  private takeScooter(how: 'riding' | 'pushing'): void {
    this.state = { ...this.state, riding: how === 'riding', pushing: how === 'pushing', prompt: null };
    this.rodeAt = 0;
    this.previousRoadX = this.scooter.x;
    this.scooter.setVisible(false).body!.enable = false;
    this.player.setTexture(scooterTexture(this, this.state, how), 0);
    this.player.body!.setSize(22, 8, false);
    this.player.body!.setOffset((this.player.width - 22) / 2, 19);
    this.resetPlayer(this.scooter.x, this.scooter.y);
    this.publish();
  }

  private dismount(): void {
    this.state = { ...this.state, riding: false, pushing: false };
    this.audio.setLoop('engine', 0);
    this.headlight.setAlpha(0);
    this.parkScooter(this.player.x, this.player.y);
    const { x, y } = this.stepOffPoint();
    this.facing = 'down';
    this.player.setVelocity(0, 0).setFlipX(false).setTexture(`aman-${this.state.outfit}`, 0);
    this.player.body!.setSize(10, 8, false);
    this.player.body!.setOffset(3, 15);
    this.rodeAt = 0;
    this.resetPlayer(x, y);
    this.publish();
  }

  private resetPlayer(x: number, y: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.reset(x, y);
    body.updateFromGameObject();
    this.player.setDepth(y);
  }

  /** Next to the scooter: towards the camera if there is room, or else behind it or at either end. */
  private stepOffPoint(): { x: number; y: number } {
    const { x, y } = this.player;
    for (let extra = 0; extra < WORLD_WIDTH; extra += 6) {
      const dx = 18 + extra;
      const dy = 12 + extra;
      for (const [sx, sy] of [[x, y + dy], [x, y - dy], [x - dx, y], [x + dx, y],
        [x - dx, y + dy], [x + dx, y + dy], [x - dx, y - dy], [x + dx, y - dy]]) {
        if (this.clearFooting(sx, sy)) return { x: sx, y: sy };
      }
    }
    return WAKE_POS;
  }

  private clearFooting(x: number, y: number): boolean {
    if (x < 5 || x > WORLD_WIDTH - 5 || y < 10 || y > WORLD_HEIGHT) return false;
    if (resolveZone(x, y) !== resolveZone(this.player.x, this.player.y)) return false;
    if (this.traffic.some(({ sprite }) => Math.abs(sprite.x - x) < sprite.width / 2 + 7 && Math.abs(sprite.y - y) < 12)) return false;
    if (this.bulls.some((bull) => Math.abs(bull.x - x) <= 23 && Math.abs(bull.y - y) <= 12)) return false;
    return !this.walls.getChildren().some((wall) => {
      const body = wall.body as Phaser.Physics.Arcade.StaticBody;
      return body.enable && x - 6 < body.right && x + 6 > body.x && y - 10 < body.bottom && y > body.y;
    });
  }

  // --- Traffic police ---

  private checkJunction(): boolean {
    const { x, y, width } = this.player;
    const signal = crossedStopLine(this.crossingLights.signals, this.previousRoadX, x, y, width / 2);
    this.previousRoadX = x;
    if (!signal) return false;
    if (signal.light === 'red') {
      this.state = recordRedLight(this.state, Math.random());
      this.autosave();
    }
    if (this.state.helmet || this.state.challanDay === this.state.day) return false;
    this.player.setVelocity(0, 0);
    this.rodeAt = 0;
    this.audio.runEngine(0, false);
    this.audio.play('whistle');
    this.activeTarget = { id: 'police', prompt: '', radius: 0, at: this.checkpoints.get(signal.x)! };
    this.helmetFine();
    return true;
  }

  private helmetFine(): void {
    this.openMenu(
      {
        title: line('police_stop'),
        options: [
          { id: 'bribe', label: `"Tea money" · ${rupees(POLICE.bribeInr)}`, icon: 'cash', disabled: this.state.balanceInr < POLICE.bribeInr },
          { id: 'challan', label: `Honest challan · ${rupees(POLICE.challanInr)}`, icon: 'challan' },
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
    const zone = workplaceZone(this.player.x, this.player.y, companyFor(this.state).id);
    if (zone === this.state.zone) return;
    this.state = { ...this.state, zone };
    if (zone === 'office' && !isSunday(this.state.day) && this.state.arrivedAt === null) {
      this.state = { ...this.state, arrivedAt: this.state.minuteOfDay };
      if (hygienePenalty(this.state) >= 2) this.speak('Reception just opened a window. In Delhi. Take the hint.', 3200);
      else this.speak(companyFor(this.state).culture, 3300);
    }
    this.showZone();
    this.publish();
  }

  /** Lights up the place he is in, dims the others, and matches the sound and smog to it. */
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

  private onPothole(x: number, y: number): boolean {
    for (const hole of this.potholes) {
      if (Math.abs(hole.x - x) < 12 && Math.abs(hole.y - 3 - y) < 8) return true;
    }
    return false;
  }

  private bumpTraffic(vehicle: Vehicle, dt: number): void {
    const { sprite, direction } = vehicle;
    if (vehicle.bump <= 0 && vehicle.speed > 80 && this.onPothole(sprite.x, sprite.y)) {
      vehicle.speed *= 0.52;
      vehicle.bump = 0.28;
    }
    if (vehicle.bump > 0) {
      vehicle.bump = Math.max(0, vehicle.bump - dt);
      sprite.setAngle(Math.sin(vehicle.bump * 45) * vehicle.bump * 13 * direction);
    }
  }

  private cruiseSpeed(key: string): number {
    const [slow, fast] = key === 'car' ? SPEED.car : SPEED.auto;
    return Phaser.Math.FloatBetween(slow, fast) * KMH;
  }

  private updateDriver(vehicle: Vehicle, dt: number): void {
    const { sprite, direction, speed, cruise } = vehicle;
    const { limit, blocker } = roadAhead(sprite, direction, speed, this.trafficObstacles, this.crossingLights.signals);
    vehicle.speed = Math.min(speed + TRAFFIC_THROTTLE * dt, cruise, limit);
    const blocked = blocker === this.player && vehicle.speed < 20 &&
      !waitingAtLight(this.player, direction, this.crossingLights.signals);
    vehicle.blockedFor = blocked ? vehicle.blockedFor + dt : 0;
    if (vehicle.blockedFor >= 1.2 && this.trafficHornCooldown <= 0) {
      this.audio.playHonk();
      this.trafficHornCooldown = 10;
    }
  }

  /** Everyone drives as fast as they can still stop behind whatever is next in their lane. */
  private updateTraffic(dt: number): void {
    this.crossingLights.update(dt, this.player);
    this.trafficHornCooldown -= dt;
    const obstacles = this.trafficObstacles;
    obstacles.length = this.traffic.length;
    if (this.state.zone === 'street') obstacles.push(this.player);
    for (const thing of [this.scooter, this.police]) if (thing.visible) obstacles.push(thing);

    for (const vehicle of this.traffic) {
      const { sprite, direction } = vehicle;
      const previousSpeed = vehicle.speed;
      this.updateDriver(vehicle, dt);
      this.bumpTraffic(vehicle, dt);
      sprite.setVelocityX(vehicle.speed * direction);

      if (sprite.texture.key === 'auto' && vehicle.speed > 5) sprite.setFrame(Math.floor(this.time.now / 90) % 2);
      if (direction > 0 ? sprite.x > WORLD_WIDTH + 60 : sprite.x < -60) {
        sprite.body!.reset(direction > 0 ? -60 : WORLD_WIDTH + 60, sprite.y);
        vehicle.cruise = this.cruiseSpeed(sprite.texture.key);
      }
      this.updateVehicleLights(vehicle, previousSpeed);
    }
  }

  private updateVehicleLights({ sprite, beam, tail, direction, speed }: Vehicle, previousSpeed: number): void {
    const front = direction * (sprite.width / 2 - 2);
    beam.setPosition(sprite.x + front, sprite.y - 9);
    tail.setPosition(sprite.x - front, sprite.y - 10);
    const braking = speed < previousSpeed || speed < 2;
    tail.setAlpha(braking ? 0.95 : beam.alpha * 0.55);
  }

  /** The glass doors slide open by themselves during office hours, and always from the inside. */
  private updateOfficeDoor(): void {
    const employer = companyFor(this.state).id;
    for (const { campus, door } of this.sites) {
      const inside = insideCampus(campus, this.player.x, this.player.y);
      const leaving = !door.enable && Math.abs(this.player.x - campus.x - 160) < 17 &&
        this.player.y >= campus.y + 148 && this.player.y < campus.y + 171;
      const shift = companies[campus.id];
      const hours = this.within({ open: shift.startMinute - 60, close: shift.endMinute + 60 });
      const allowed = employer === campus.id && hours && !isSunday(this.state.day);
      door.enable = this.state.riding || this.state.pushing || (!inside && !leaving && !allowed);
    }
    const [x, y, w, h] = DOORWAYS.office;
    const near = Math.abs(this.player.x - (x + w / 2)) < 34 && this.player.y > y - 26 && this.player.y < y + h + 34;
    const leaving = this.player.y < y + h + 10 && !this.doors.office.enable;
    const open = near && !this.state.riding && !this.state.pushing && (resolveZone(this.player.x, this.player.y) === 'office' || leaving || (employer === 'base' && this.officeOpen()));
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
      if ((riding || pushing) && target.id !== 'petrol_pump' && target.id !== 'mechanic') continue;
      const dx = this.player.x - target.at.x;
      const dy = this.player.y - target.at.y;
      const distanceSquared = dx * dx + dy * dy;
      if (distanceSquared > target.radius ** 2 || distanceSquared >= bestDistanceSquared) continue;
      if (target.visible?.() !== false && this.promptFor(target)) {
        best = target;
        bestDistanceSquared = distanceSquared;
      }
    }

    return best;
  }

  private updateTarget(): void {
    const { riding, learned } = this.state;
    const best = this.nearestTarget();
    this.activeTarget = best;
    // Keep the pump visible to riders even after their first visit.
    let prompt: string | null = null;
    if (best && (best.id === 'petrol_pump' || best.id === 'meeting' || Object.hasOwn(SHOPS, best.id))) prompt = this.promptFor(best);
    else if (!riding) {
      if (!learned.includes('walking')) prompt = 'WASD or arrow keys to walk';
      else if (best) prompt = learned.includes(best.id) ? '[E]' : this.promptFor(best);
    }
    if (!riding && !this.state.pushing && Phaser.Math.Distance.BetweenPoints(this.player, this.scooter) < 26) {
      const action = pushDestination(this.state) ? '[F] Push' : '[F] Scooter';
      prompt = prompt ? prompt + ' · ' + action : action;
    }
    if (this.state.pushing && !best) {
      const destination = pushDestination(this.state);
      prompt = destination ? this.pushDirections(destination) : '[F] Park';
    }
    if (riding || this.state.pushing) {
      const direction = parkingDirection(this.player.x, this.player.y);
      if (direction !== undefined) prompt = direction ?? '[F] Park';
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

  private promptFor({ id, prompt }: Target): string | null {
    if (id === 'phone') return '[E] Careers & inbox';
    if (id === 'clinic') return '[E] Life Care Hospital · Open 24h';
    if (id === 'meeting') return '[E] Client meeting · Earn bonus';
    if (id === 'general_store' && this.within(SHOP_HOURS)) return '[E] Groceries & paid errands';
    if (Object.hasOwn(SHOPS, id)) return this.within(SHOP_HOURS) ? prompt : `${prompt} (closed)`;
    const { devices, minuteOfDay } = this.state;
    switch (id) {
      case 'room_door':
        return devices.roomDoorOpen ? '[E] Close door' : '[E] Open door';
      case 'main_gate':
        return devices.mainGateOpen ? '[E] Close gate' : '[E] Open gate';
      case 'light_switch':
        return devices.lightOn ? '[E] Turn off tube light' : '[E] Turn on tube light';
      case 'fan_switch':
        return devices.fanOn ? '[E] Turn off fan' : '[E] Turn on fan';
      case 'purifier':
        return devices.purifierOn ? '[E] Turn off air purifier' : '[E] Turn on air purifier';
      case 'window':
        return devices.curtainsOpen ? '[E] Close curtains' : '[E] Open curtains';
      case 'bed':
        return isBedtime(minuteOfDay) ? '[E] Sleep until 7 AM' : '[E] Nap for an hour';
      case 'office_door':
        return this.officeOpen() && companyFor(this.state).id === 'base' ? null : prompt;
      case 'petrol_pump':
        return '[E] Fuel & service';
      default:
        return prompt;
    }
  }

  private interact(id: string): void {
    switch (id) {
      case 'room_door':
        return this.toggleDoor('roomDoorOpen', DOORWAYS.room);
      case 'main_gate':
        return this.toggleDoor('mainGateOpen', DOORWAYS.gate);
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
    const campus = campuses.find(c => c.id === id);
    if (campus) return this.securityDesk(companies[campus.id]);
    if (id === 'mechanic') {
      if (this.state.riding || this.state.pushing) this.dismount();
      if (Phaser.Math.Distance.BetweenPoints(this.scooter, this.prop('mechanic')) > 44) {
        return this.speak('Bring the scooter to Motor Works for a quote.', 2600);
      }
    }
    if (Object.hasOwn(SHOPS, id)) return this.openShop(id as ShopId);
    switch (id) {
      case 'washroom':
        return this.openActivity('washroom');
      case 'laptop':
        if (!hasPower(this.state)) return this.say('no_power');
        return this.openActivity('study');
      case 'library':
        return this.openActivity('study');
      case 'interview':
        return this.openActivity('interview');
      case 'phone':
        return this.openActivity('home');
      case 'meeting':
        return this.offerWork(true);
      case 'petrol_pump':
        return this.openPetrolPump();
      case 'office_door':
        return this.securityDesk(companies.base);
      case 'desk':
        return this.openWork('desk');
      case 'boss':
        return this.talkToBoss();
      default:
        return this.say(id, 3400);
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

  private toggleDoor(name: 'roomDoorOpen' | 'mainGateOpen', [, y, , h]: Rect): void {
    const open = !this.state.devices[name];
    const inDoorway = this.player.y - 1 > y + 1 && this.player.y - 9 < y + h - 1;
    if (!open && inDoorway) return this.say('door_blocked');
    this.audio.play(open ? 'doorOpen' : 'doorClose');
    if (name === 'roomDoorOpen') this.setDevice(name, open ? 'room_door_open' : 'room_door_close');
    else this.setDevice(name, open ? 'main_gate_open' : 'main_gate_close');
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
    this.tubeGlow.setAlpha(lightOn && power ? 0.48 : 0);
    this.prop('tubelight').setFrame(Number(lightOn && power));
    this.prop('purifier').setFrame(Number(purifierOn && power));
    this.prop('curtains').setFrame(Number(curtainsOpen));

    const inRoom = this.state.zone === 'room';
    const outside = this.state.zone === 'corridor' ? 0.25 : 0;
    this.audio.setLoop('fan', fanOn && power ? 0.031 * (inRoom ? 1 : outside) : 0);
    this.audio.setLoop('purifier', purifierOn && power ? 0.02 * (inRoom ? 1 : outside) : 0);
    this.smog?.setVisible(this.state.zone === 'street');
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
    { cancel = 'Never mind', onCancel = () => {} }: { cancel?: string | null; onCancel?: () => void } = {}
  ): void {
    this.onChoose = (id) => (id === 'cancel' ? onCancel() : onChoose(id));
    // A walking key still held down must not move the highlight.
    for (const key of [this.keys.up, this.keys.w, this.keys.down, this.keys.s]) Phaser.Input.Keyboard.JustDown(key);
    const options = cancel === null ? menu.options : [...menu.options, { id: 'cancel', label: cancel, icon: 'no' as const }];
    const { text, speaker } = this.voice(menu.title);
    this.setState({
      menu: { title: text, options },
      menuIndex: options.findIndex((option) => !option.disabled),
      speech: null,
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
        title: 'Four outfits. One of them clean.',
        options: Object.entries(OUTFITS).map(([id, { label }]) => ({
          id,
          label: id === this.state.outfit ? `${label} (wearing)` : label,
          disabled: id === this.state.outfit,
          icon: id as OutfitId,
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
        title: groceries === 0 ? 'Pantry empty. Try the general store or sabzi cart, 8 AM–9 PM.' : `Chef Aman presents. Gas ${Math.round(gasPercent)}%, food for ${groceries} ${groceries === 1 ? 'meal' : 'meals'}`,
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
      : daysLate(this.state) > RENT.graceDays ? 'switched off by the landlady' : 'supply cut';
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
    const owed = rentOwed(this.state);
    this.openMenu(
      {
        title: day > rentDueDay
          ? `"You are ${day - rentDueDay} days late. ${rupees(RENT.lateFeePerDayInr)} more for each one."`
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

  private openActivity(page: string): void {
    const care = page === 'washroom' || page === 'store';
    const menu = care ? hygieneMenu(this.state, page) : careerMenu(this.state, page);
    this.openMenu(menu, id => {
      const before = this.state;
      const result = care ? hygieneChoice(before, page, id) : careerChoice(before, page, id);
      this.state = result.state;
      this.afterTime(before);
      if (gameOver(this.state)) return this.publish();
      if (this.state.health <= 0) return this.collapse();
      if (page === 'store') this.audio.play('cash');
      this.autosave();
      if (result.page) this.openActivity(result.page);
      else if (result.message) this.speak(result.message, 4200);
      else this.publish();
    });
  }

  private openShop(shop: ShopId): void {
    if (shop !== 'clinic' && !this.within(SHOP_HOURS)) return this.say('shop_closed');
    const { name, items } = SHOPS[shop];
    this.openMenu(
      {
        title: `${name} · Restocks each morning`,
        options: [
          ...items.map((id) => this.shopOption(shop, id)),
          ...(shop === 'general_store' ? [
            { id: 'toiletries', label: 'Toiletries', icon: 'gel' as const },
            { id: 'gig', label: 'Earn cash · Ask about errands', icon: 'cash' as const },
          ] : []),
        ],
      },
      (id) => {
        if (id === 'toiletries') return this.openActivity('store');
        if (id === 'gig') return this.offerWork(false);
        const before = this.state;
        this.state = buyItem(before, shop, id as ShopItemId);
        if (shop === 'mechanic') this.scooter.setTexture(scooterTexture(this, this.state, 'parked'), 0);
        if (before.outfit !== this.state.outfit) this.player.setTexture(`aman-${this.state.outfit}`, 0);
        this.afterTime(before);
        this.audio.play('cash');
        if (this.state.health <= 0) return this.collapse();
        this.say(`bought_${id}`);
        this.autosave();
      }
    );
  }

  private openPetrolPump(): void {
    if (!this.state.riding && !this.state.pushing) return this.say('petrol_walk');
    const { petrolL, wear, balanceInr, fuelStock } = this.state;
    if (this.state.riding && petrolL > 0) this.audio.runEngine(0, false);
    const grades: Fuel[] = ['Regular', 'XP95'];
    this.openMenu(
      {
        title: `Pump & workshop · ${petrolL.toFixed(2)}/${SCOOTER.tankL} L · ${Math.round(wear)}% wear. Service restores mileage and easier starts.`,
        options: [
          ...grades.map((id) => ({
            id, icon: 'petrol' as const, disabled: petrolToBuy(this.state, id) < 0.005,
            label: `${id} · ${rupees(fuelPrice(id))}/L · ${fuelStock[id] < 0.005 ? 'Sold out' : `${fuelStock[id].toFixed(2)} L left`}`,
          })),
          { id: 'service', label: `Service · ${rupees(SCOOTER.serviceInr)} · ${SCOOTER.serviceMinutes} min`, disabled: !wear || balanceInr < SCOOTER.serviceInr },
          { id: 'park', label: 'Park here' },
        ],
      },
      (id) => {
        if (id === 'park') return this.dismount();
        if (id !== 'service') return this.chooseFuel(id as Fuel);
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

  private chooseFuel(fuel: Fuel): void {
    const litres = petrolToBuy(this.state, fuel);
    const price = fuelPrice(fuel);
    this.openMenu(
      {
        title: `${fuel} · ${rupees(price)}/L${fuel === 'XP95' ? ' · Pure XP95 gives +25% torque and +15% top speed. Blends scale with XP95 content.' : ''}`,
        options: [
          { id: 'litre', label: `1 L · ${rupees(price)}`, disabled: litres < 1, icon: 'petrol' },
          { id: 'fill', label: `Add ${litres.toFixed(2)} L · ${rupees(litres * price)}`, icon: 'petrol' },
        ],
      },
      (id) => {
        const ranDry = this.state.petrolL <= 0;
        this.state = fillPetrol(this.state, id === 'litre' ? 1 : undefined, fuel);
        this.audio.play('cash');
        if (this.state.pushing) {
          this.dismount();
          if (!pushDestination(this.state)) this.askHelmet();
        } else if (ranDry) this.startScooter();
        else this.say(this.state.petrolL >= SCOOTER.tankL ? 'petrol_filled' : 'petrol_some');
        this.autosave();
      },
      { cancel: 'Back', onCancel: () => this.openPetrolPump() }
    );
  }

  // --- Work ---

  private offerWork(office: boolean): void {
    const tasks: Task[] = office ? ['pitch', 'notes'] : ['crates', 'orders'];
    const done = (office ? this.state.meetingDay : this.state.gigDay) === this.state.day;
    const title = office ? 'Client meeting · Finish by ' + formatClock(companyFor(this.state).endMinute) : 'Gupta ji needs help · Finish by 9 PM';
    this.openMenu({
      title: done ? 'Already done today. Come back tomorrow.' : title,
      options: tasks.map((id) => {
        const { label, minutes, pay } = JOBS[id];
        return { id, label: `${label} · ${minutes} min · +₹${pay}`, disabled: !available(this.state, id) };
      }),
    }, (id) => {
      const before = this.state;
      this.state = completeTask(before, id as Task);
      this.afterTime(before);
      if (!office) this.audio.play('cash');
      if (this.state.health <= 0) return this.collapse();
      this.say(office ? 'presentation' : 'errand');
      this.autosave();
    });
  }

  private securityDesk(site: typeof companies[keyof typeof companies]): void {
    const employer = companyFor(this.state);
    if (site.id !== employer.id) return this.speak('Wrong badge. You work at ' + employer.name + '. Check M.', 3400);
    this.speak(site.name + ' · Mon–Sat · ' + formatClock(site.startMinute) + '–' + formatClock(site.endMinute), 3400);
  }

  private openWork(page: string): void {
    this.openMenu(workMenu(this.state, page), id => {
      const before = this.state;
      const result = workChoice(before, page, id);
      if (result.routine) return this.startWork();
      if (result.page) return this.openWork(result.page);
      this.state = result.state;
      this.afterTime(before);
      if (gameOver(this.state)) return this.publish();
      if (this.state.health <= 0) return this.collapse();
      this.autosave();
      if (result.message) this.speak(result.message, 4200);
      else this.publish();
    });
  }

  private startWork(): void {
    if (!isWorkTime(this.state)) return this.say(isSunday(this.state.day) ? 'sunday' : 'work_closed');
    this.state = { ...this.state, phase: 'working', prompt: this.state.learned.includes('stopping') ? '[E]' : '[E] Stop working' };
    const desk = deskFor(companyFor(this.state).id);
    this.resetPlayer(desk.x, desk.y);
    this.player.setFrame(12);
    this.audio.setLoop('typing', 0.03);
    this.say('work_start');
  }

  private stopWork(knot: 'work_stop' | 'work_done'): void {
    this.state = { ...this.state, phase: 'exploring' };
    this.audio.setLoop('typing', 0);
    this.facing = 'down';
    const desk = deskFor(companyFor(this.state).id);
    this.resetPlayer(desk.x, desk.y + 14);
    this.say(knot);
  }

  private talkToBoss(): void {
    const { outfit, arrivedAt, workedToday } = this.state;
    if (outfit !== 'formal') return this.say('boss_outfit', 3400);
    if (workedToday >= 240) return this.say('boss_praise', 3400);
    if (arrivedAt !== null && arrivedAt > companyFor(this.state).lateMinute) return this.say('boss_late', 3400);
    this.say('boss_hello', 3400);
  }

  // --- Telling the HUD ---

  /** Pops up a line from the ink story. */
  private say(knot: string, durationMs = 2600): void {
    this.speak(line(knot), durationMs);
  }

  private speak(words: string, durationMs: number): void {
    const { text, speaker } = this.voice(words);
    this.speechTimer?.remove();
    this.speechTimer = this.time.delayedCall(durationMs, () => this.setState({ speech: null }));
    this.setState({ speech: text, speaker });
  }

  /** A line in quotes is spoken by whoever or whatever Aman is facing; anything else is his own thought. */
  private voice(words: string): { text: string; speaker: string | null } {
    const target = /^".*"$/.test(words) ? this.activeTarget : null;
    this.speakerAt = target && (target.id === 'chai_tapri' ? this.vendor : target.at instanceof Phaser.GameObjects.Sprite ? target.at : { x: target.at.x, y: target.at.y - 12 });
    return { text: target ? words.replace(/^"|"$/g, '') : words, speaker: target && (SPEAKERS[target.id] ?? null) };
  }

  /** Tells the HUD where heads and feet are on the screen. */
  private placePopups(): void {
    const { worldView } = this.cameras.main;
    const { zoom } = this.scale;
    const inBed = this.state.phase === 'alarm' || this.state.phase === 'sleeping';
    const at = inBed ? this.phoneHome : this.speakerAt ?? this.player;
    const height = inBed ? 8 : !this.speakerAt && (this.state.riding || this.state.pushing) ? 26 : 23;
    // He has gone; nobody hears the rest.
    if (this.speakerAt && this.state.speech && !worldView.contains(at.x, at.y)) this.setState({ speech: null });
    // The bare E sits on the thing it works; instructions follow Aman.
    const marked = this.state.prompt === '[E]' && this.state.phase === 'exploring' && this.activeTarget ? this.activeTarget.at : this.player;
    // Choices open on the far side of whatever he is using, or of whoever is talking.
    const away = this.speakerAt ? at.x - this.player.x : inBed || !this.activeTarget ? 0 : this.player.x - this.activeTarget.at.x;
    this.bridge.onAnchors?.({
      x: (at.x - worldView.x) * zoom,
      headY: (at.y - height - worldView.y) * zoom,
      feetY: (at.y - worldView.y) * zoom,
      worldX: this.player.x,
      worldY: this.player.y,
      inKitchen: this.state.zone === 'room' && this.player.visible && this.player.x >= 116 &&
        this.player.x <= 154 && this.player.y <= 138,
      promptX: (marked.x - worldView.x) * zoom,
      promptY: (marked.y - worldView.y) * zoom,
      beside: inBed || this.state.menu !== null || this.state.phase === 'cooking',
      side: inBed ? 1 : Math.abs(away) < 3 ? 0 : Math.sign(away),
      reach: (this.state.riding && !this.speakerAt ? 15 : 9) * zoom,
    });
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
    this.bridge.publish(buildSnapshot(this.state));
  }

  private onShutdown(): void {
    this.events.off(Phaser.Scenes.Events.DESTROY, this.onShutdown, this);
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
    this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.followShadows, this);
    this.events.off(Phaser.Scenes.Events.RENDER, this.placePopups, this);
    this.bridge.unbindCommands();
    this.audio.dispose();
    this.clearSceneReferences();
  }

  /** Scene instances survive a stop, but their display objects and timers do not. */
  private clearSceneReferences(): void {
    this.props.clear();
    for (const list of [this.walkers, this.sites, this.staff, this.standing, this.traffic, this.trafficObstacles,
      this.litter, this.officeBeams, this.shopLights, this.movingShadows, this.windows, this.lamps,
      this.animals, this.bulls, this.potholes, this.targets]) {
      list.length = 0;
    }
    this.activeTarget = null;
    this.speakerAt = null;
    this.onChoose = null;
    this.bullContact = null;
    this.speechTimer = null;
    this.hornCooldown = 0;
    this.trafficHornCooldown = 0;
    this.fanSpeed = 0;
    this.walkedFor = 0;
    this.stepIn = 0;
    this.rodeAt = 0;
    this.joltIn = 0;
    this.checkpoints.clear();
    this.facing = 'down';
    this.powerCutUntold = false;
  }
}
