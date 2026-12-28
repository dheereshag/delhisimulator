import Phaser from 'phaser';
import { AudioEngine } from './audio.ts';
import { GameBridge } from './bridge.ts';
import {
  GAS_REFILL_INR,
  JOB,
  MEALS,
  MS_PER_GAME_MINUTE,
  OFFICE_HOURS,
  OUTFITS,
  RENT,
  SCOOTER,
  SHOP_HOURS,
  SHOP_ITEMS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './config.ts';
import { BED_POS, BURNER_POS, DESK_POS, DOORWAYS, resolveZone, SCOOTER_START, WAKE_POS, ZONE_RECTS, type Rect } from './map.ts';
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
  canCook,
  createInitialState,
  daylight,
  daysLate,
  fillPetrol,
  hasPower,
  isBedtime,
  isWorkTime,
  kicksNeeded,
  loadWatts,
  payElectricity,
  payRent,
  petrolToBuy,
  refillGas,
  rentOwed,
  unpaidBill,
} from './simulation.ts';
import { line } from './story.ts';
import { registerGameTextures } from './textures.ts';
import type { Devices, FacingDir, MealId, Menu, OutfitId, ShopItemId, SimState, ZoneId } from './types.ts';
import { directionOf, personFrame, Walker } from './walkers.ts';

type KeyName = 'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd' | 'e' | 'space' | 'esc';

/** Something E works on: a fixed spot from the map, or a person who may walk about. */
interface Target {
  id: string;
  prompt: string;
  radius: number;
  at: { x: number; y: number };
  visible?: () => boolean;
}

interface Vehicle {
  sprite: Phaser.GameObjects.Image;
  direction: 1 | -1;
  honkIn: number;
}

const SHOPFRONTS = ['shop-general', 'shop-salon', 'shop-mobile', 'shop-sweets', 'shop-clinic', 'shop-tailor'];

/** Names on the popups of people who talk. */
const SPEAKERS: Record<string, string> = {
  aunty: 'Landlady', boss: 'Boss', priya: 'Priya', rohit: 'Rohit', neha: 'Neha', imran: 'Imran', kavya: 'Kavya',
  uncle: 'Old man', reception: 'Reception', clinic: 'Chemist', general_store: 'Gupta ji', chai_tapri: 'Tea seller',
  sweet_shop: 'Shree Sweets', salon: 'Barber', mobile_shop: 'Raju', tailor: 'Tailor', whiteboard: 'Whiteboard',
};

const WALK_SPEED = 78;
const RIDE_SPEED = 190;
const PUSH_SPEED = 36;
const TRAFFIC_SPEED = 72;
const WORK_MINUTES_PER_TICK = 15;

// Everything standing is sorted by where its feet are (0 to 480); these sit above that.
const DEPTH_CEILING = 600;
const DEPTH_SHADE = 700;
const DEPTH_GLOW = 710;

const rupees = (amount: number): string => `₹${Math.round(amount).toLocaleString('en-IN')}`;

export class DelhiScene extends Phaser.Scene {
  private readonly bridge: GameBridge;
  private readonly save: SaveGame | null;
  private readonly audio = new AudioEngine();
  private state: SimState = createInitialState();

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
  private staff: Phaser.GameObjects.Sprite[] = [];
  private vendor!: Phaser.GameObjects.Sprite;
  /** People who stay on one spot, solid while they are there. */
  private standing: Array<{ sprite: Phaser.GameObjects.Sprite; body: Phaser.Physics.Arcade.StaticBody }> = [];
  private traffic: Vehicle[] = [];
  private litter: Phaser.GameObjects.Image[] = [];

  private fan!: Phaser.GameObjects.Image;
  private flame!: Phaser.GameObjects.Image;
  private pot!: Phaser.GameObjects.Image;
  private sunbeam!: Phaser.GameObjects.Graphics;
  private smog!: Phaser.GameObjects.Particles.ParticleEmitter;
  private night!: Record<ZoneId, Phaser.GameObjects.Graphics>;
  private away!: Record<ZoneId, Phaser.GameObjects.Graphics>;
  private lamps: Phaser.GameObjects.Image[] = [];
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
  private hasWalked = false;

  constructor(bridge: GameBridge, save: SaveGame | null) {
    super('DelhiScene');
    this.bridge = bridge;
    this.save = save;
  }

  preload(): void {
    this.load.tilemapTiledJSON('delhi', 'maps/delhi.json');
    this.load.image('tiles', 'maps/tiles.png');
  }

  create(): void {
    this.state = this.save ? restoreState(this.save) : createInitialState();

    registerGameTextures(this);
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.buildMap();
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
    if (this.save) {
      this.leaveBed(this.save);
      if (this.state.riding) {
        this.mount();
        this.startScooter(); // the engine is off after a break
      }
    } else {
      this.startAlarm();
    }
    this.publish();

    this.events.on(Phaser.Scenes.Events.RENDER, this.placePopups, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 100) / 1000;
    const interact = Phaser.Input.Keyboard.JustDown(this.keys.e) || Phaser.Input.Keyboard.JustDown(this.keys.space);
    const cancel = Phaser.Input.Keyboard.JustDown(this.keys.esc);

    this.animateRoom(dt);
    this.updateTraffic(dt);
    for (const walker of this.walkers) if (walker.sprite.visible) walker.update(dt, this.player);
    this.updateOfficeDoor();

    if (this.state.phase !== 'exploring' || this.state.menu) {
      this.player.setVelocity(0, 0);
      this.audio.setLoop('engine', 0);
      if (this.state.menu) {
        const { up, w, down, s } = this.keys;
        const step = [down, s].some(Phaser.Input.Keyboard.JustDown) ? 1 : [up, w].some(Phaser.Input.Keyboard.JustDown) ? -1 : 0;
        if (step !== 0) this.moveChoice(step);
        else if (interact) this.choose(this.state.menu.options[this.state.menuIndex].id);
        else if (cancel) this.choose('cancel');
      } else if (this.state.phase === 'working') {
        this.player.setFrame(12 + (Math.floor(this.time.now / 220) % 2));
        if (interact) this.stopWork('work_stop');
      }
      return;
    }

    this.updateMovement(dt);
    this.updateZone();
    this.updateTarget();
    if (interact && this.activeTarget) this.interact(this.activeTarget.id);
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
    for (const { x, y, width, height } of this.objects('walls')) this.addWall([x, y, width, height]);
    this.doors = {
      room: this.addWall(DOORWAYS.room),
      gate: this.addWall(DOORWAYS.gate),
      office: this.addWall(DOORWAYS.office),
    };

    // Flat props lie on the floor or hang on a wall, so everyone walks in front of them.
    this.objects('props').forEach(({ name, x, y, props }, index) => {
      const depth = props.flat ? 1 + index / 1000 : y + ((props.lift as number) ?? 0);
      const image = this.add.image(x, y, name, 0).setOrigin(0.5, 1).setDepth(depth);
      this.props.set((props.key as string) ?? name, image);
      if (name === 'street-light') {
        this.lamps.push(this.glow(x + 5, y - 40, 1.1));
      }
    });

    this.targets = this.objects('interactables').map(({ name, x, y, props }) => ({
      id: name,
      prompt: props.prompt as string,
      radius: props.radius as number,
      at: { x, y },
      visible: name === 'reception' || name === 'meeting' ? () => isWorkTime(this.state.minuteOfDay) : undefined,
    }));

    const phone = this.prop('phone');
    this.phoneHome = { x: phone.x, y: phone.y };
    this.fan = this.add.image(104, 124, 'fan', 0).setDepth(DEPTH_CEILING).setAlpha(0.8);
    this.flame = this.add.image(BURNER_POS.x, BURNER_POS.y, 'flame', 0).setOrigin(0.5, 1).setDepth(111).setVisible(false);
    this.pot = this.add.image(BURNER_POS.x, BURNER_POS.y - 1, 'pot', 0).setOrigin(0.5, 1).setDepth(112).setVisible(false);
  }

  private prop(name: string): Phaser.GameObjects.Image {
    return this.props.get(name)!;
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
    for (const name of ['dog', 'cow']) {
      const animals = this.children.list.filter(
        (child): child is Phaser.GameObjects.Image => child instanceof Phaser.GameObjects.Image && child.texture.key === name
      );
      this.time.addEvent({
        delay: 900,
        loop: true,
        callback: () => animals.forEach((animal) => animal.setFrame(Math.random() < 0.4 ? 1 : 0)),
      });
    }

    // Traffic keeps left: the near lane goes east, the far lane goes west.
    for (const [key, x, direction] of [['auto', 500, 1], ['auto', 1700, 1], ['car', 1100, -1], ['car', 2200, -1]] as const) {
      const sprite = this.add.image(x, direction > 0 ? 362 : 410, key, 0).setOrigin(0.5, 1).setFlipX(direction < 0);
      this.traffic.push({ sprite: sprite.setDepth(sprite.y), direction, honkIn: 0 });
    }

    // Sagging power lines from pole to pole
    const poles = this.objects('props').filter(({ name }) => name === 'power-pole').map(({ x }) => x);
    const wires = this.add.graphics().setDepth(DEPTH_CEILING);
    wires.lineStyle(1, 0x1d1719, 0.75);
    poles.slice(1).forEach((x2, i) => {
      for (const [dx, sag] of [[-9, 26], [0, 34], [9, 22]]) {
        const x1 = poles[i];
        new Phaser.Curves.QuadraticBezier(
          new Phaser.Math.Vector2(x1 + dx, 228),
          new Phaser.Math.Vector2((x1 + x2) / 2, 228 + sag),
          new Phaser.Math.Vector2(x2 + dx, 228)
        ).draw(wires, 24);
      }
    });
  }

  /** Fresh rubbish in new places every day. */
  private scatterLitter(): void {
    this.litter.forEach((piece) => piece.destroy());
    const random = new Phaser.Math.RandomDataGenerator([`day-${this.state.day}`]);
    this.litter = Array.from({ length: 90 }, () => {
      const [top, bottom] = random.pick([[308, 332], [308, 332], [338, 414], [424, 446]]);
      return this.add
        .image(random.between(6, WORLD_WIDTH - 6), random.between(top, bottom), 'litter', random.between(0, 5))
        .setDepth(2)
        .setFlipX(random.frac() < 0.5);
    });
  }

  private buildPlayer(): void {
    const parked = this.save?.scooter ?? SCOOTER_START;
    this.scooter = this.physics.add.staticImage(parked.x, parked.y, 'scooter', 0).setOrigin(0.5, 1);
    this.parkScooter(parked.x, parked.y);

    this.player = this.physics.add.sprite(WAKE_POS.x, WAKE_POS.y, `aman-${this.state.outfit}`, 0).setOrigin(0.5, 1);
    this.player.setCollideWorldBounds(true).setVisible(false);
    this.player.body!.setSize(10, 8, false);
    this.player.body!.setOffset(3, 15);
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, this.scooter);
  }

  private parkScooter(x: number, y: number): void {
    this.scooter.setPosition(x, y).setDepth(y).setVisible(true);
    const body = this.scooter.body as Phaser.Physics.Arcade.StaticBody;
    body.enable = true;
    body.setSize(20, 5, false);
    body.position.set(x - 10, y - 6);
    body.updateCenter();
  }

  private glow(x: number, y: number, scale: number): Phaser.GameObjects.Image {
    return this.add.image(x, y, 'glow').setScale(scale).setDepth(DEPTH_GLOW).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
  }

  private buildLight(): void {
    const shade = (color: number): Record<ZoneId, Phaser.GameObjects.Graphics> => {
      const one = (zone: ZoneId): Phaser.GameObjects.Graphics => {
        const graphics = this.add.graphics().setDepth(DEPTH_SHADE).setAlpha(0);
        graphics.fillStyle(color, 1);
        for (const [x, y, w, h] of ZONE_RECTS[zone]) graphics.fillRect(x, y, w, h);
        return graphics;
      };
      return { room: one('room'), corridor: one('corridor'), street: one('street'), office: one('office') };
    };
    this.night = shade(0x0b1030);
    this.away = shade(0x14100f);
    for (const [zone, graphics] of Object.entries(this.away)) graphics.setAlpha(this.awayAlpha(zone as ZoneId));

    this.sunbeam = this.add.graphics().setDepth(DEPTH_CEILING - 1);
    this.sunbeam.fillStyle(0xffe0a0, 0.16);
    this.sunbeam.fillPoints([[92, 96], [118, 96], [104, 142], [74, 142]].map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);

    this.headlight = this.glow(0, 0, 0.9);

    // Drifting smog, fixed to the screen and only shown on the street
    const smogArea = new Phaser.Geom.Rectangle(-40, 0, this.scale.width + 40, WORLD_HEIGHT);
    this.scale.on(Phaser.Scale.Events.RESIZE, () => (smogArea.width = this.scale.width + 40));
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
    const { UP, DOWN, LEFT, RIGHT, W, A, S, D, E, SPACE, ESC } = Phaser.Input.Keyboard.KeyCodes;
    this.keys = keyboard.addKeys(
      { up: UP, down: DOWN, left: LEFT, right: RIGHT, w: W, a: A, s: S, d: D, e: E, space: SPACE, esc: ESC }
    ) as Record<KeyName, Phaser.Input.Keyboard.Key>;

    keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const option = this.state.menu?.options[Number(event.key) - 1];
      if (option) this.choose(option.id);
    });
    // macOS sends no keyup for letters released while Cmd is held, which would leave him walking.
    keyboard.on('keyup-META', () => keyboard.resetKeys());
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
    this.time.addEvent({
      delay: 6800,
      loop: true,
      callback: () => {
        if (this.state.phase === 'exploring' && this.state.zone === 'street') this.audio.playHonk();
      },
    });
  }

  private bindCommands(): void {
    const keyboard = this.input.keyboard!;
    this.bridge.bindCommands({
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
    if (before.menu) return;
    if (before.phase === 'exploring') this.state = advanceMinutes(before, 1);
    else if (before.phase === 'working') this.state = applyWork(before, WORK_MINUTES_PER_TICK);
    else return;

    this.afterTime(before);
    if (this.state.health <= 0) return this.collapse();
    if (this.state.health < 20 && before.health >= 20) this.say('low_health');
    if (this.powerCutUntold && !this.state.speech && ['room', 'corridor'].includes(this.state.zone)) {
      this.powerCutUntold = false;
      if (!hasPower(this.state)) this.say('power_cut');
    }
    if (this.state.phase === 'working' && !isWorkTime(this.state.minuteOfDay)) this.stopWork('work_done');
    this.publish();
    this.autosave();
  }

  /** Brings the world up to date after any amount of time has passed. */
  private afterTime(before: SimState): void {
    if (this.state.day !== before.day) this.scatterLitter();
    if (hasPower(before) && !hasPower(this.state)) {
      this.applyDevices();
      this.powerCutUntold = true;
    }
    this.applyTimeOfDay();
  }

  private autosave(): void {
    void saveGame(this.state, this.player, this.state.riding ? this.player : this.scooter);
  }

  private applyTimeOfDay(): void {
    const { minuteOfDay, devices } = this.state;
    const day = daylight(minuteOfDay);
    const lit = devices.lightOn && hasPower(this.state);
    const inRoom = lit ? 1 : day * (devices.curtainsOpen ? 1 : 0.45);
    const officeOpen = this.within(OFFICE_HOURS);

    this.night.room.setAlpha(0.62 * (1 - inRoom));
    this.night.corridor.setAlpha(0.3 * (1 - day));
    this.night.street.setAlpha(0.56 * (1 - day));
    this.night.office.setAlpha(officeOpen ? 0 : 0.6);
    this.sunbeam.setAlpha(devices.curtainsOpen ? day : 0);
    this.lamps.forEach((lamp) => lamp.setAlpha(0.75 * (1 - day)));

    const dark = Phaser.Display.Color.ValueToColor(0x26305a);
    const { r, g, b } = Phaser.Display.Color.Interpolate.ColorWithColor(dark, Phaser.Display.Color.ValueToColor(0xffffff), 100, day * 100);
    const sky = Phaser.Display.Color.GetColor(r, g, b);
    for (const child of this.children.list) {
      if (child instanceof Phaser.GameObjects.Image && ['window-view', 'office-window'].includes(child.texture.key)) child.setTint(sky);
    }

    const working = isWorkTime(minuteOfDay);
    for (const person of this.staff) person.setVisible(working);
    this.vendor.setVisible(this.within(SHOP_HOURS));
    for (const { sprite, body } of this.standing) body.enable = sprite.visible;
    for (const name of SHOPFRONTS) this.prop(name).setTexture(this.within(SHOP_HOURS) ? name : `${name}-shut`, 0);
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
    const options = [{ id: 'wake', label: 'Get up' }, { id: 'snooze', label: 'Snooze for 10 minutes' }];
    this.openMenu({ title: line(knot), options }, (id) => (id === 'wake' ? this.stopAlarm() : this.snoozeAlarm()), { cancel: null });
  }

  private stopAlarm(): void {
    this.audio.setAlarmRinging(false);
    this.audio.play('wake');
    this.leaveBed(WAKE_POS);
    this.state = { ...this.state, phase: 'exploring', alarmRinging: false };
    this.say('alarm_wake');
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
    this.fadeThrough(applySleep, () => {
      if (this.state.phase === 'alarm') return this.startAlarm();
      this.leaveBed(WAKE_POS);
      this.say('nap_end');
    });
  }

  private collapse(): void {
    if (this.state.riding) this.dismount();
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
    ).normalize();
    const moving = direction.length() > 0;
    this.player.setDepth(this.player.y);
    this.hasWalked ||= moving;

    if (this.state.riding) {
      const speed = this.state.petrolL > 0 ? RIDE_SPEED : PUSH_SPEED;
      this.ride(direction.scale(speed), moving, dt);
      return;
    }

    this.player.setVelocity(direction.x * WALK_SPEED, direction.y * WALK_SPEED);
    if (moving) this.facing = directionOf(direction.x, direction.y);
    this.walkedFor = moving ? this.walkedFor + dt : 0;
    this.player.setFrame(personFrame(this.facing, this.walkedFor));
    this.stepIn = moving ? this.stepIn - dt : 0.14;
    if (this.stepIn <= 0) {
      this.stepIn = 0.34;
      this.audio.playFootstep(this.state.zone);
    }
  }

  private ride(target: Phaser.Math.Vector2, moving: boolean, dt: number): void {
    const velocity = this.player.body!.velocity;
    const ease = Math.min(1, dt * 5);
    this.player.setVelocity(
      Phaser.Math.Linear(velocity.x, target.x, ease),
      Phaser.Math.Linear(velocity.y, target.y, ease)
    );
    const speed = this.player.body!.velocity.length();
    if (target.x !== 0) this.player.setFlipX(target.x < 0);
    this.player.setFrame(speed > 8 ? Math.floor(this.time.now / 70) % 2 : 0);

    const hadPetrol = this.state.petrolL > 0;
    if (hadPetrol) this.state = burnPetrol(this.state, speed * dt);
    if (hadPetrol && this.state.petrolL <= 0) this.say('petrol_empty');
    this.audio.setLoop('engine', this.state.petrolL <= 0 ? 0 : moving ? 0.05 : 0.025);
    this.audio.setEngineRate(0.8 + speed / RIDE_SPEED);

    const ahead = this.player.flipX ? -40 : 40;
    this.headlight.setPosition(this.player.x + ahead, this.player.y - 6);
    this.headlight.setAlpha(0.7 * (1 - daylight(this.state.minuteOfDay)));
  }

  /** He gets on, and then has to kick the old engine into life. An empty tank can only be pushed. */
  private startScooter(): void {
    if (this.state.petrolL <= 0) return this.say('petrol_empty');
    this.askKick('scooter_on', 1, kicksNeeded(Math.random()));
  }

  private askKick(knot: string, kick: number, needed: number): void {
    this.player.setFrame(0);
    this.openMenu(
      { title: line(knot), options: [{ id: 'kick', label: kick === 1 ? 'Kick-start it' : 'Kick again' }] },
      () => this.kick(kick, needed),
      { cancel: 'Get off', onCancel: () => this.dismount() }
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
      if (kick < needed) return this.askKick(kick < 5 ? 'kick_failed' : 'kick_failed_again', kick + 1, needed);
      this.player.setFrame(0);
      this.audio.play('engineStart');
      this.setState({ mood: kick === 1 ? 'happy' : kick > 5 ? 'annoyed' : 'okay' });
      this.say(kick === 1 ? 'kick_first' : kick > 5 ? 'kick_finally' : 'kick_started');
    });
  }

  private mount(): void {
    this.state = { ...this.state, riding: true };
    this.scooter.setVisible(false).body!.enable = false;
    this.player.setPosition(this.scooter.x, this.scooter.y).setTexture(`ride-${this.state.outfit}`, 0);
    this.player.body!.setSize(22, 8, false);
    this.player.body!.setOffset(3, 19);
  }

  private dismount(): void {
    this.state = { ...this.state, riding: false };
    this.audio.setLoop('engine', 0);
    this.headlight.setAlpha(0);
    const { x, y } = this.player;
    this.parkScooter(x, y);
    this.facing = 'down';
    this.player.setVelocity(0, 0).setFlipX(false).setTexture(`aman-${this.state.outfit}`, 0);
    this.player.body!.setSize(10, 8, false);
    this.player.body!.setOffset(3, 15);
    // Step off towards the camera, or away from it if something is in the way.
    const [left, top] = [x - 5, y + 1];
    const blocked = this.walls.getChildren().some((wall) => {
      const body = wall.body as Phaser.Physics.Arcade.StaticBody;
      return body.enable && left < body.right && left + 10 > body.x && top < body.bottom && top + 8 > body.y;
    });
    this.player.setPosition(x, blocked ? y - 9 : y + 10);
  }

  private updateZone(): void {
    const zone = resolveZone(this.player.x, this.player.y);
    if (zone === this.state.zone) return;
    this.state = { ...this.state, zone };
    if (zone === 'office' && this.state.arrivedAt === null) {
      this.state = { ...this.state, arrivedAt: this.state.minuteOfDay };
      this.say('office_hello');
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

  private updateTraffic(dt: number): void {
    for (const vehicle of this.traffic) {
      const { sprite, direction } = vehicle;
      const gap = (this.player.x - sprite.x) * direction;
      const inTheWay = this.state.zone === 'street' && gap > 0 && gap < 58 && Math.abs(this.player.y - sprite.y) < 16;
      const queue = this.traffic.some((other) => {
        const ahead = (other.sprite.x - sprite.x) * direction;
        return other.direction === direction && ahead > 0 && ahead < 70;
      });
      vehicle.honkIn -= dt;
      if (inTheWay && vehicle.honkIn <= 0) {
        vehicle.honkIn = 2.5;
        this.audio.playHonk();
      }
      if (inTheWay || queue) continue;
      sprite.x += direction * TRAFFIC_SPEED * dt;
      if (sprite.texture.key === 'auto') sprite.setFrame(Math.floor(this.time.now / 90) % 2);
      if (sprite.x > WORLD_WIDTH + 60) sprite.x = -60;
      if (sprite.x < -60) sprite.x = WORLD_WIDTH + 60;
    }
  }

  /** The glass doors slide open by themselves during office hours, and always from the inside. */
  private updateOfficeDoor(): void {
    const [x, y, w, h] = DOORWAYS.office;
    const near = Math.abs(this.player.x - (x + w / 2)) < 34 && this.player.y > y - 26 && this.player.y < y + h + 34;
    const leaving = this.player.y < y + h + 10 && !this.doors.office.enable;
    const open = near && !this.state.riding && (this.state.zone === 'office' || leaving || this.within(OFFICE_HOURS));
    if (this.doors.office.enable !== open) return;
    this.doors.office.enable = !open;
    this.prop('glass-door').setFrame(open ? 1 : 0);
    if (this.player.visible) this.audio.play(open ? 'doorOpen' : 'doorClose');
  }

  // --- Interacting ---

  private updateTarget(): void {
    let best: Target | null = null;
    let bestDistance = Infinity;
    for (const target of this.targets) {
      if (target.visible?.() === false || (this.state.riding && target.id !== 'petrol_pump')) continue;
      const distance = Phaser.Math.Distance.BetweenPoints(this.player, target.at);
      if (distance <= target.radius && distance < bestDistance && this.promptFor(target)) {
        best = target;
        bestDistance = distance;
      }
    }

    if (this.state.riding) {
      best ??= { id: 'scooter_off', prompt: '[E] Get off the scooter', radius: 0, at: this.player };
    } else if (
      // The scooter wins over the open gate: parked right outside, it could otherwise lock him in.
      Phaser.Math.Distance.BetweenPoints(this.player, this.scooter) < (best?.id === 'main_gate' && this.state.devices.mainGateOpen ? 24 : Math.min(24, bestDistance))
    ) {
      best = { id: 'scooter_on', prompt: '[E] Ride the scooter', radius: 0, at: this.scooter };
    }

    this.activeTarget = best;
    const prompt = this.state.day === 1 && !this.hasWalked ? 'WASD or arrow keys to walk' : best && this.promptFor(best);
    if (prompt !== this.state.prompt) this.setState({ prompt });
  }

  private promptFor({ id, prompt }: Target): string | null {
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
        return this.within(OFFICE_HOURS) ? null : prompt;
      case 'general_store':
      case 'chai_tapri':
      case 'salon':
      case 'mobile_shop':
      case 'sweet_shop':
      case 'tailor':
        return this.within(SHOP_HOURS) ? prompt : `${prompt} (closed)`;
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
      case 'general_store':
        return this.openShop('"What do you need today?"', ['groceries', 'samosa']);
      case 'chai_tapri':
        return this.openShop('"One tea, extra ginger?"', ['tea', 'samosa']);
      case 'sweet_shop':
        return this.openShop('"Samosas are just out of the pan!"', ['samosa']);
      case 'salon':
      case 'mobile_shop':
      case 'tailor':
        return this.say(this.within(SHOP_HOURS) ? id : 'shop_closed', 3400);
      case 'petrol_pump':
        return this.openPetrolPump();
      case 'scooter_on':
        this.mount();
        return this.startScooter();
      case 'scooter_off':
        this.dismount();
        return this.say('scooter_off');
      case 'office_door':
        return this.say('office_closed');
      case 'desk':
        return this.startWork();
      case 'clinic':
        return this.say(this.within(SHOP_HOURS) ? 'clinic' : 'clinic_closed');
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
    const options = cancel === null ? menu.options : [...menu.options, { id: 'cancel', label: cancel }];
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
        title: 'Wardrobe',
        options: Object.entries(OUTFITS).map(([id, { label, shirt, pants }]) => ({
          id,
          label: id === this.state.outfit ? `${label} (wearing)` : label,
          disabled: id === this.state.outfit,
          swatch: [shirt, pants],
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
    }));
    this.openMenu(
      {
        title: `Stove · gas ${Math.round(gasPercent)}% · groceries for ${groceries} ${groceries === 1 ? 'meal' : 'meals'}`,
        options: [...options, { id: 'refill', label: `New gas cylinder · ${rupees(GAS_REFILL_INR)}`, disabled: balanceInr < GAS_REFILL_INR }],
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
        options: [{ id: 'pay', label: bill > 0 ? `Pay the bill · ${rupees(bill)}` : 'Nothing to pay', disabled: bill <= 0 || balanceInr < bill }],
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
        options: [{ id: 'pay', label: `Pay the rent · ${rupees(owed)}`, disabled: balanceInr < owed }],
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

  private openShop(title: string, items: ShopItemId[]): void {
    if (!this.within(SHOP_HOURS)) return this.say('shop_closed');
    this.openMenu(
      {
        title,
        options: items.map((id) => {
          const { label, priceInr, hp } = SHOP_ITEMS[id];
          return { id, label: `${label} · ${rupees(priceInr)}${hp > 0 ? ` · +${hp} HP` : ''}`, disabled: this.state.balanceInr < priceInr };
        }),
      },
      (id) => {
        this.state = buyItem(this.state, id as ShopItemId);
        this.audio.play('cash');
        this.say(`bought_${id}`);
      }
    );
  }

  private openPetrolPump(): void {
    if (!this.state.riding) return this.say('petrol_walk');
    const litres = petrolToBuy(this.state);
    this.openMenu(
      {
        title: `Petrol · ${rupees(SCOOTER.petrolInrPerL)} a litre · ${this.state.petrolL.toFixed(1)} of ${SCOOTER.tankL} L in the tank`,
        options: [
          { id: 'litre', label: `1 L · ${rupees(SCOOTER.petrolInrPerL)}`, disabled: litres < 1 },
          { id: 'fill', label: `Fill ${litres.toFixed(1)} L · ${rupees(litres * SCOOTER.petrolInrPerL)}`, disabled: litres < 0.05 },
        ],
      },
      (id) => {
        const ranDry = this.state.petrolL <= 0;
        this.state = fillPetrol(this.state, id === 'litre' ? 1 : undefined);
        this.audio.play('cash');
        if (ranDry) this.startScooter();
        else this.say('petrol_filled');
      }
    );
  }

  // --- Work ---

  private startWork(): void {
    if (!isWorkTime(this.state.minuteOfDay)) return this.say('work_closed');
    this.state = { ...this.state, phase: 'working', prompt: '[E] Stop working' };
    this.player.setPosition(DESK_POS.x, DESK_POS.y).setDepth(DESK_POS.y).setFrame(12);
    this.audio.setLoop('typing', 0.03);
    this.say('work_start');
  }

  private stopWork(knot: 'work_stop' | 'work_done'): void {
    this.state = { ...this.state, phase: 'exploring' };
    this.audio.setLoop('typing', 0);
    this.facing = 'down';
    this.player.setPosition(DESK_POS.x, DESK_POS.y + 14);
    this.say(knot);
  }

  private talkToBoss(): void {
    const { outfit, arrivedAt, workedToday } = this.state;
    if (outfit !== 'formal') return this.say('boss_outfit', 3400);
    if (workedToday >= 240) return this.say('boss_praise', 3400);
    if (arrivedAt !== null && arrivedAt > JOB.lateMinute) return this.say('boss_late', 3400);
    this.say('boss_hello', 3400);
  }

  // --- Telling the HUD ---

  /** Pops up a line from the ink story. */
  private say(knot: string, durationMs = 2600): void {
    const { text, speaker } = this.voice(line(knot));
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
    const at = this.speakerAt ?? (inBed ? BED_POS : this.player);
    const height = !this.speakerAt && inBed ? 30 : !this.speakerAt && this.state.riding ? 28 : 23;
    this.bridge.onAnchors?.({
      x: (at.x - worldView.x) * zoom,
      headY: (at.y - height - worldView.y) * zoom,
      feetY: (at.y - worldView.y) * zoom,
      playerX: (this.player.x - worldView.x) * zoom,
      playerY: (this.player.y - worldView.y) * zoom,
      below: Number(this.prop('wardrobe').frame.name) === 1,
    });
  }

  private setState(change: Partial<SimState>): void {
    this.state = { ...this.state, ...change };
    this.publish();
  }

  private publish(): void {
    this.bridge.publish(buildSnapshot(this.state));
  }

  private onShutdown(): void {
    this.bridge.unbindCommands();
    this.audio.dispose();
  }
}
