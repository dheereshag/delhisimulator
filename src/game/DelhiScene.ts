import Phaser from 'phaser';
import { AudioEngine } from './audio.ts';
import { GameBridge } from './bridge.ts';
import { MAP_COLS, MAP_ROWS, SCRIPT, SIM_RATES, TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from './config.ts';
import {
  CORRIDOR_BOUNDS,
  DOOR_MAIN_GATE_RECT,
  DOOR_ROOM_RECT,
  GULLY_BOUNDS,
  INTERACTABLES,
  PLAYER_BED_POS,
  PLAYER_WAKE_POS,
  POWER_WIRES,
  ROOM_BOUNDS,
  SOLID_WALLS,
  resolveZone,
  type InteractableDef,
} from './map.ts';
import {
  advanceMinutes,
  appendLog,
  applyNap,
  applySnooze,
  buildSnapshot,
  createInitialState,
  syncEnvironment,
} from './simulation.ts';
import { registerGameTextures } from './textures.ts';
import type { FacingDir, SimState } from './types.ts';

interface KeyMap {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  w: Phaser.Input.Keyboard.Key;
  a: Phaser.Input.Keyboard.Key;
  s: Phaser.Input.Keyboard.Key;
  d: Phaser.Input.Keyboard.Key;
  e: Phaser.Input.Keyboard.Key;
  space: Phaser.Input.Keyboard.Key;
}

const WALK_SPEED = 78;
const DEPTH_OVERLAY = 500;
const DEPTH_CEILING = 510;
const DEPTH_UI = 560;

export class DelhiScene extends Phaser.Scene {
  private readonly bridge: GameBridge;
  private readonly audio = new AudioEngine();
  private state: SimState = createInitialState(SCRIPT.alarmStart);

  private keys!: KeyMap;
  private player!: Phaser.Physics.Arcade.Sprite;
  private sleepSprite!: Phaser.GameObjects.Image;
  private phoneSprite!: Phaser.GameObjects.Image;
  private roomDoorSprite!: Phaser.GameObjects.Image;
  private roomDoorBody!: Phaser.Physics.Arcade.StaticBody;
  private mainGateSprite!: Phaser.GameObjects.Image;
  private mainGateBody!: Phaser.Physics.Arcade.StaticBody;
  private lightSwitchSprite!: Phaser.GameObjects.Image;
  private fanSwitchSprite!: Phaser.GameObjects.Image;
  private tubelightSprite!: Phaser.GameObjects.Image;
  private fanSprite!: Phaser.GameObjects.Image;
  private bulbGlow!: Phaser.GameObjects.Rectangle;
  private tubeGlow!: Phaser.GameObjects.Rectangle;
  private windowShaft!: Phaser.GameObjects.Graphics;

  private roomDim!: Phaser.GameObjects.Rectangle;
  private corridorDim!: Phaser.GameObjects.Rectangle;
  private gullyDim!: Phaser.GameObjects.Rectangle;
  private morningOverlay!: Phaser.GameObjects.Rectangle;
  private gullyHaze!: Phaser.GameObjects.Rectangle;

  private promptContainer!: Phaser.GameObjects.Container;
  private promptText!: Phaser.GameObjects.Text;
  private bubbleContainer!: Phaser.GameObjects.Container;
  private bubbleText!: Phaser.GameObjects.Text;
  private bubbleTimer: Phaser.Time.TimerEvent | null = null;
  private snoozeRingTimer: Phaser.Time.TimerEvent | null = null;
  private shakeTimer: Phaser.Time.TimerEvent | null = null;
  private honkTimer: Phaser.Time.TimerEvent | null = null;

  private facing: FacingDir = 'down';
  private activeInteractable: InteractableDef | null = null;
  private fanAngularSpeed = 0;
  private footstepAccum = 0;
  private flickerAccum = 0;
  private phoneAnimAccum = 0;
  private phoneBasePos = { x: 0, y: 0 };

  constructor(bridge: GameBridge) {
    super('DelhiScene');
    this.bridge = bridge;
  }

  create(): void {
    this.state = createInitialState(SCRIPT.alarmStart);
    this.facing = 'down';
    this.fanAngularSpeed = 0;
    this.footstepAccum = 0;
    this.flickerAccum = 0;
    this.phoneAnimAccum = 0;

    registerGameTextures(this);
    this.registerAnimations();

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    this.buildMapTiles();
    this.buildStaticColliders();
    this.buildPropsAndDecor();
    this.buildPlayer();
    this.buildLightingAndAtmosphere();
    this.buildWorldOverlays();
    this.setupCamera();
    this.setupInput();
    this.setupTimers();
    this.bindCommands();

    // Start opening alarm scene
    this.updateZoneOverlays(true);
    this.showBubble(SCRIPT.alarmStart, PLAYER_BED_POS.x + 28, PLAYER_BED_POS.y - 26, 0);
    this.audio.setAlarmRinging(true);
    this.publish();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;

    this.updatePhoneVibration(delta);
    this.updateCeilingFan(dt);
    this.updateTubeLightFlicker(delta);

    if (this.state.phase === 'alarm') {
      if (Phaser.Input.Keyboard.JustDown(this.keys.e) || Phaser.Input.Keyboard.JustDown(this.keys.space)) {
        this.unlockAudio();
        this.handleStopAlarm();
      }
      return;
    }

    if (this.state.phase === 'napping') {
      this.player.setVelocity(0, 0);
      return;
    }

    this.updateMovement(dt);
    this.updatePlayerZone();
    this.updateActiveInteractable();

    if (Phaser.Input.Keyboard.JustDown(this.keys.e) || Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      this.unlockAudio();
      this.handleInteract();
    }
  }

  private registerAnimations(): void {
    const animDefs: Array<{ key: string; start: number; end: number; idle: number }> = [
      { key: 'aman-walk-down', start: 0, end: 2, idle: 0 },
      { key: 'aman-walk-up', start: 3, end: 5, idle: 3 },
      { key: 'aman-walk-left', start: 6, end: 8, idle: 6 },
      { key: 'aman-walk-right', start: 9, end: 11, idle: 9 },
    ];

    for (const def of animDefs) {
      if (!this.anims.exists(def.key)) {
        this.anims.create({
          key: def.key,
          frames: this.anims.generateFrameNumbers('aman', {
            frames: [def.start + 1, def.idle, def.start + 2, def.idle],
          }),
          frameRate: 7,
          repeat: -1,
        });
      }
    }

    if (!this.anims.exists('dog-sleep')) {
      this.anims.create({
        key: 'dog-sleep',
        frames: this.anims.generateFrameNumbers('prop-dog', { start: 0, end: 1 }),
        frameRate: 0.9,
        repeat: -1,
      });
    }
  }

  private buildMapTiles(): void {
    for (let row = 0; row < MAP_ROWS; row++) {
      for (let col = 0; col < MAP_COLS; col++) {
        const x = col * TILE_SIZE + TILE_SIZE / 2;
        const y = row * TILE_SIZE + TILE_SIZE / 2;
        let key = 'tile-roof';

        if (row <= 1 && col <= 15) {
          key = 'tile-wall-cap';
        } else if (row === 2 && col >= 2 && col <= 13) {
          key = (col + row) % 3 === 0 ? 'tile-wall-plaster-1' : 'tile-wall-plaster-0';
        } else if (row === 2 && (col === 1 || col === 14)) {
          key = 'tile-wall-cap';
        } else if (row >= 3 && row <= 9 && col >= 2 && col <= 13) {
          key = (col * 7 + row * 3) % 5 === 0 ? 'tile-terrazzo-1' : 'tile-terrazzo-0';
        } else if (row >= 3 && row <= 10 && (col === 1 || col === 14)) {
          key = 'tile-wall-cap';
        } else if (row === 10 && col >= 2 && col <= 13) {
          key = col === 7 || col === 8 ? 'tile-corridor-0' : 'tile-wall-divider';
        } else if (row === 10 && col >= 15 && col <= 21) {
          key = col % 2 === 0 ? 'tile-wall-plaster-1' : 'tile-wall-plaster-0';
        } else if (row >= 11 && row <= 13 && col >= 2 && col <= 21) {
          key = (col * 5 + row) % 4 === 0 ? 'tile-corridor-1' : 'tile-corridor-0';
        } else if (row >= 11 && row <= 14 && col === 1) {
          key = 'tile-wall-cap';
        } else if (row === 14 && col >= 2 && col <= 21) {
          key = col === 12 || col === 13 ? 'tile-curb' : 'tile-facade';
        } else if (row === 14 && col >= 22) {
          key = 'tile-facade';
        } else if (row === 15) {
          key = 'tile-curb';
        } else if (row >= 16 && row <= 19) {
          key = (col * 3 + row * 5) % 4 === 0 ? 'tile-gully-1' : 'tile-gully-0';
        } else if (row === 20) {
          key = 'tile-opposite-top';
        } else if (row >= 21) {
          key = 'tile-opposite-lower';
        } else {
          key = 'tile-roof';
        }

        const tile = this.add.image(x, y, key).setDepth(0);
        tile.setVertexRoundMode('fullAuto');
      }
    }
  }

  private buildStaticColliders(): void {
    const wallGroup = this.physics.add.staticGroup();

    const addRectCollider = (x: number, y: number, w: number, h: number): Phaser.Physics.Arcade.StaticBody => {
      const zone = this.add.zone(x + w / 2, y + h / 2, w, h);
      this.physics.add.existing(zone, true);
      const body = zone.body as Phaser.Physics.Arcade.StaticBody;
      wallGroup.add(zone);
      return body;
    };

    for (const r of SOLID_WALLS) {
      addRectCollider(r.x, r.y, r.w, r.h);
    }

    for (const item of INTERACTABLES) {
      if (item.collider) {
        addRectCollider(item.collider.x, item.collider.y, item.collider.w, item.collider.h);
      }
    }

    this.roomDoorBody = addRectCollider(
      DOOR_ROOM_RECT.x,
      DOOR_ROOM_RECT.y,
      DOOR_ROOM_RECT.w,
      DOOR_ROOM_RECT.h
    );
    this.mainGateBody = addRectCollider(
      DOOR_MAIN_GATE_RECT.x,
      DOOR_MAIN_GATE_RECT.y,
      DOOR_MAIN_GATE_RECT.w,
      DOOR_MAIN_GATE_RECT.h
    );

    this.data.set('wallGroup', wallGroup);
  }

  private buildPropsAndDecor(): void {
    // --- Room 101 wall fixtures ---
    this.add.image(9.5 * TILE_SIZE, 2.5 * TILE_SIZE, 'window-barred').setDepth(2);
    this.add.image(6.5 * TILE_SIZE, 2.5 * TILE_SIZE, 'prop-calendar').setDepth(2);
    this.add.image(12.4 * TILE_SIZE, 2.5 * TILE_SIZE, 'prop-towel').setDepth(2);
    this.tubelightSprite = this.add.image(8 * TILE_SIZE, 2.08 * TILE_SIZE, 'prop-tubelight').setDepth(3);

    // Diagonal dusty sunlight shaft coming through the barred window
    this.windowShaft = this.add.graphics().setDepth(2.1);
    this.windowShaft.fillStyle(0xf0c988, 0.14);
    this.windowShaft.beginPath();
    this.windowShaft.moveTo(8.5 * TILE_SIZE, 3 * TILE_SIZE);
    this.windowShaft.lineTo(10.5 * TILE_SIZE, 3 * TILE_SIZE);
    this.windowShaft.lineTo(9.4 * TILE_SIZE, 6.4 * TILE_SIZE);
    this.windowShaft.lineTo(7.1 * TILE_SIZE, 6.4 * TILE_SIZE);
    this.windowShaft.closePath();
    this.windowShaft.fillPath();

    // Floor mattress (below player so sleeping/standing transitions look natural)
    this.add.image(3 * TILE_SIZE, 4 * TILE_SIZE, 'prop-mattress').setDepth(2.2);

    // Bedside stool & vibrating phone
    this.add.image(4.55 * TILE_SIZE, 3.55 * TILE_SIZE, 'prop-stool').setDepth(3.1);
    this.phoneBasePos = { x: 4.55 * TILE_SIZE, y: 3.32 * TILE_SIZE };
    this.phoneSprite = this.add
      .image(this.phoneBasePos.x, this.phoneBasePos.y, 'prop-phone-ring')
      .setDepth(3.5);

    // Tall steel almirah
    this.add.image(13.5 * TILE_SIZE, 3.95 * TILE_SIZE, 'prop-almirah').setDepth(4.7 * TILE_SIZE);

    // Corner kitchenette slab + cylinder + water bucket + chappals
    this.add.image(3 * TILE_SIZE, 7.5 * TILE_SIZE, 'prop-stove').setDepth(7.8 * TILE_SIZE);
    this.add.image(2.5 * TILE_SIZE, 8.45 * TILE_SIZE, 'prop-cylinder').setDepth(8.8 * TILE_SIZE);
    this.add.image(12.5 * TILE_SIZE, 8.6 * TILE_SIZE, 'prop-bucket').setDepth(8.9 * TILE_SIZE);
    this.add.image(10.2 * TILE_SIZE, 9.55 * TILE_SIZE, 'prop-chappals').setDepth(2.2);

    // Wall switches flanking the room doorway
    this.lightSwitchSprite = this.add.image(6.45 * TILE_SIZE, 10.35 * TILE_SIZE, 'prop-switch').setDepth(4);
    this.fanSwitchSprite = this.add.image(9.55 * TILE_SIZE, 10.35 * TILE_SIZE, 'prop-switch').setDepth(4);

    // Room door
    this.roomDoorSprite = this.add
      .image(DOOR_ROOM_RECT.x + TILE_SIZE, DOOR_ROOM_RECT.y + TILE_SIZE / 2, 'door-room-closed')
      .setDepth(3);

    // Overhead ceiling fan
    this.fanSprite = this.add
      .image(8 * TILE_SIZE, 6.2 * TILE_SIZE, 'prop-fan')
      .setDepth(DEPTH_CEILING)
      .setAlpha(0.72);

    // --- Corridor Props ---
    this.add.image(2.5 * TILE_SIZE, 11.45 * TILE_SIZE, 'prop-drum').setDepth(11.8 * TILE_SIZE);
    this.add.image(5 * TILE_SIZE, 11.4 * TILE_SIZE, 'prop-shoe-rack').setDepth(11.8 * TILE_SIZE);
    this.add.image(2.35 * TILE_SIZE, 12.6 * TILE_SIZE, 'prop-stairs-hint').setDepth(3);
    this.add.image(18 * TILE_SIZE, 10.5 * TILE_SIZE, 'door-neighbor').setDepth(3);
    this.add.image(20.6 * TILE_SIZE, 10.5 * TILE_SIZE, 'prop-meter').setDepth(3);

    // Main tenement iron gate
    this.mainGateSprite = this.add
      .image(DOOR_MAIN_GATE_RECT.x + TILE_SIZE, DOOR_MAIN_GATE_RECT.y + TILE_SIZE / 2, 'door-gate-closed')
      .setDepth(3);

    // --- Delhi Gully Props ---
    this.add.image(6.2 * TILE_SIZE, 15.85 * TILE_SIZE, 'prop-scooter').setDepth(16.2 * TILE_SIZE);
    const dog = this.add.sprite(16.65 * TILE_SIZE, 15.78 * TILE_SIZE, 'prop-dog').setDepth(16 * TILE_SIZE);
    dog.play('dog-sleep');

    this.add.image(25.8 * TILE_SIZE, 14.95 * TILE_SIZE, 'prop-tapri').setDepth(16.1 * TILE_SIZE);

    // Sagging overhead tangled Delhi power wires
    const wires = this.add.graphics().setDepth(DEPTH_CEILING + 5);
    wires.lineStyle(1, 0x161412, 0.72);
    for (const [x1, y1, x2, y2, sag] of POWER_WIRES) {
      const curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(x1, y1),
        new Phaser.Math.Vector2((x1 + x2) / 2, (y1 + y2) / 2 + sag),
        new Phaser.Math.Vector2(x2, y2)
      );
      curve.draw(wires, 18);
    }
  }

  private buildPlayer(): void {
    // Sleeping sprite resting on the mattress while alarm rings
    this.sleepSprite = this.add.image(PLAYER_BED_POS.x + 6, PLAYER_BED_POS.y + 4, 'aman-sleep').setDepth(2.6);

    // Awake controllable physics sprite (hidden until player gets out of bed)
    this.player = this.physics.add.sprite(PLAYER_WAKE_POS.x, PLAYER_WAKE_POS.y, 'aman', 0);
    this.player.setCollideWorldBounds(true);
    this.player.setVisible(false);
    this.player.setDepth(this.player.y + 10);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(10, 8, false);
    body.setOffset(3, 15);

    const wallGroup = this.data.get('wallGroup') as Phaser.Physics.Arcade.StaticGroup;
    this.physics.add.collider(this.player, wallGroup);
  }

  private buildLightingAndAtmosphere(): void {
    // Tube light cool-white wash inside room
    this.tubeGlow = this.add
      .rectangle(ROOM_BOUNDS.x + ROOM_BOUNDS.w / 2, ROOM_BOUNDS.y + ROOM_BOUNDS.h / 2, ROOM_BOUNDS.w, ROOM_BOUNDS.h, 0xdcf1ff, 0)
      .setDepth(DEPTH_OVERLAY - 2);

    // Bare corridor bulb warm pool
    this.bulbGlow = this.add
      .rectangle(13 * TILE_SIZE, 12.2 * TILE_SIZE, 96, 48, 0xffd07a, 0.08)
      .setDepth(DEPTH_OVERLAY - 2);

    // Cutaway dimming rectangles per zone
    this.roomDim = this.add
      .rectangle(ROOM_BOUNDS.x + ROOM_BOUNDS.w / 2, ROOM_BOUNDS.y + ROOM_BOUNDS.h / 2, ROOM_BOUNDS.w, ROOM_BOUNDS.h, 0x0c0a08, 0)
      .setDepth(DEPTH_OVERLAY);

    this.corridorDim = this.add
      .rectangle(
        CORRIDOR_BOUNDS.x + CORRIDOR_BOUNDS.w / 2,
        CORRIDOR_BOUNDS.y + CORRIDOR_BOUNDS.h / 2,
        CORRIDOR_BOUNDS.w,
        CORRIDOR_BOUNDS.h,
        0x0c0a08,
        0.48
      )
      .setDepth(DEPTH_OVERLAY);

    this.gullyDim = this.add
      .rectangle(GULLY_BOUNDS.x + GULLY_BOUNDS.w / 2, GULLY_BOUNDS.y + GULLY_BOUNDS.h / 2, GULLY_BOUNDS.w, GULLY_BOUNDS.h, 0x0e0b08, 0.36)
      .setDepth(DEPTH_OVERLAY);

    // Dim sleepy morning overlay during alarm
    this.morningOverlay = this.add
      .rectangle(ROOM_BOUNDS.x + ROOM_BOUNDS.w / 2, ROOM_BOUNDS.y + ROOM_BOUNDS.h / 2, ROOM_BOUNDS.w, ROOM_BOUNDS.h, 0x161214, 0.28)
      .setDepth(DEPTH_OVERLAY + 1);

    // Ochre smog haze drifting across the Delhi gully
    this.gullyHaze = this.add
      .rectangle(GULLY_BOUNDS.x + GULLY_BOUNDS.w / 2, 17.5 * TILE_SIZE, GULLY_BOUNDS.w, 6.2 * TILE_SIZE, 0xd8a86a, 0.14)
      .setDepth(DEPTH_CEILING + 2);

    this.add.particles(0, 0, 'particle-smog', {
      emitZone: {
        type: 'random',
        source: new Phaser.Geom.Rectangle(0, 14.5 * TILE_SIZE, WORLD_WIDTH, 5.5 * TILE_SIZE),
      },
      speedX: { min: 7, max: 16 },
      speedY: { min: -2, max: 2 },
      alpha: { start: 0.34, end: 0 },
      scale: { min: 0.7, max: 1.4 },
      lifespan: { min: 3200, max: 5200 },
      frequency: 220,
      maxAliveParticles: 34,
      advance: 3500,
    }).setDepth(DEPTH_CEILING + 3);
  }

  private buildWorldOverlays(): void {
    // In-world [E] interaction prompt badge
    const promptBg = this.add
      .rectangle(0, 0, 120, 14, 0x171411, 0.92)
      .setStrokeStyle(1, 0xdf8e32, 0.95);
    this.promptText = this.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '7px',
        color: '#ffe0a3',
        resolution: 3,
      })
      .setOrigin(0.5);
    this.promptContainer = this.add
      .container(0, 0, [promptBg, this.promptText])
      .setDepth(DEPTH_UI)
      .setVisible(false);
    this.promptContainer.setData('bg', promptBg);

    // Character thought / Hinglish bubble
    const bubbleBg = this.add
      .rectangle(0, 0, 130, 22, 0xf2ead6, 0.96)
      .setStrokeStyle(1, 0x3b2f24, 1);
    this.bubbleText = this.add
      .text(0, 0, '', {
        fontFamily: 'sans-serif',
        fontSize: '7px',
        color: '#1b1612',
        align: 'center',
        wordWrap: { width: 126 },
        resolution: 3,
      })
      .setOrigin(0.5);
    this.bubbleContainer = this.add
      .container(0, 0, [bubbleBg, this.bubbleText])
      .setDepth(DEPTH_UI + 5)
      .setVisible(false);
    this.bubbleContainer.setData('bg', bubbleBg);
  }

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    cam.setBackgroundColor(0x0f0d0b);
    cam.centerOn(ROOM_BOUNDS.x + ROOM_BOUNDS.w / 2, ROOM_BOUNDS.y + ROOM_BOUNDS.h / 2);
  }

  private setupInput(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    const codes = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      up: kb.addKey(codes.UP),
      down: kb.addKey(codes.DOWN),
      left: kb.addKey(codes.LEFT),
      right: kb.addKey(codes.RIGHT),
      w: kb.addKey(codes.W),
      a: kb.addKey(codes.A),
      s: kb.addKey(codes.S),
      d: kb.addKey(codes.D),
      e: kb.addKey(codes.E),
      space: kb.addKey(codes.SPACE),
    };

    const onFirstGesture = (): void => {
      this.unlockAudio();
    };
    this.input.on(Phaser.Input.Events.POINTER_DOWN, onFirstGesture);
    kb.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, onFirstGesture);
  }

  private setupTimers(): void {
    // Live gentle clock tick: 1 real second = 1 game minute while exploring
    this.time.addEvent({
      delay: SIM_RATES.msPerGameMinute,
      loop: true,
      callback: () => {
        if (this.state.phase !== 'exploring') return;
        this.state = advanceMinutes(this.state, 1);
        this.publish();
      },
    });

    // Subtle periodic micro-shake while alarm rings
    this.shakeTimer = this.time.addEvent({
      delay: 1150,
      loop: true,
      callback: () => {
        if (this.state.phase === 'alarm' && this.state.alarmRinging) {
          this.cameras.main.shake(120, 0.0035);
        }
      },
    });

    // Distant Delhi auto/scooter honks while standing in the gully
    this.honkTimer = this.time.addEvent({
      delay: 6800,
      loop: true,
      callback: () => {
        if (this.state.phase === 'exploring' && this.state.zone === 'gully') {
          this.audio.playDistantHonk();
        }
      },
    });
  }

  private bindCommands(): void {
    this.bridge.bindCommands({
      stopAlarm: () => {
        this.unlockAudio();
        this.handleStopAlarm();
      },
      snoozeAlarm: () => {
        this.unlockAudio();
        this.handleSnoozeAlarm();
      },
      interact: () => {
        this.unlockAudio();
        this.handleInteract();
      },
      toggleMute: () => {
        this.unlockAudio();
        const nextMuted = !this.audio.isMuted();
        this.audio.setMuted(nextMuted);
        this.state = { ...this.state, muted: nextMuted };
        this.publish();
      },
    });
  }

  private unlockAudio(): void {
    const unlocked = this.audio.unlock();
    if (unlocked !== this.state.audioUnlocked) {
      this.state = { ...this.state, audioUnlocked: unlocked };
      this.publish();
    }
  }

  private handleStopAlarm(): void {
    if (this.state.phase !== 'alarm') return;

    if (this.snoozeRingTimer) {
      this.snoozeRingTimer.remove();
      this.snoozeRingTimer = null;
    }

    this.audio.setAlarmRinging(false);
    this.audio.playWakeChime();

    this.sleepSprite.setVisible(false);
    this.phoneSprite.setTexture('prop-phone-off');
    this.phoneSprite.setPosition(this.phoneBasePos.x, this.phoneBasePos.y);

    this.player.setPosition(PLAYER_WAKE_POS.x, PLAYER_WAKE_POS.y);
    this.player.setVisible(true);
    this.player.setFrame(0);

    this.tweens.add({
      targets: this.morningOverlay,
      alpha: 0,
      duration: 500,
      ease: 'Sine.easeOut',
    });

    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

    this.state = appendLog(
      {
        ...this.state,
        phase: 'exploring',
        alarmRinging: false,
      },
      SCRIPT.alarmWake
    );
    this.showBubble(SCRIPT.alarmWake, this.player.x, this.player.y - 22, 3200);
    this.publish();
  }

  private handleSnoozeAlarm(): void {
    if (this.state.phase !== 'alarm') return;

    const line = SCRIPT.snoozeLines[this.state.snoozeCount % SCRIPT.snoozeLines.length];
    this.state = applySnooze(this.state, line);
    this.audio.setAlarmRinging(false);
    this.audio.playSnooze();
    this.phoneSprite.setTexture('prop-phone-off');
    this.phoneSprite.setPosition(this.phoneBasePos.x, this.phoneBasePos.y);
    this.showBubble(line, PLAYER_BED_POS.x + 28, PLAYER_BED_POS.y - 26, 1750);
    this.publish();

    if (this.snoozeRingTimer) {
      this.snoozeRingTimer.remove();
    }
    this.snoozeRingTimer = this.time.delayedCall(1900, () => {
      if (this.state.phase !== 'alarm') return;
      this.state = { ...this.state, alarmRinging: true };
      this.phoneSprite.setTexture('prop-phone-ring');
      this.audio.setAlarmRinging(true);
      this.showBubble('Phir se baj gaya alarm!', PLAYER_BED_POS.x + 28, PLAYER_BED_POS.y - 26, 0);
      this.publish();
    });
  }

  private updateMovement(dt: number): void {
    const left = this.keys.left.isDown || this.keys.a.isDown;
    const right = this.keys.right.isDown || this.keys.d.isDown;
    const up = this.keys.up.isDown || this.keys.w.isDown;
    const down = this.keys.down.isDown || this.keys.s.isDown;

    let vx = (right ? 1 : 0) - (left ? 1 : 0);
    let vy = (down ? 1 : 0) - (up ? 1 : 0);

    if (vx !== 0 && vy !== 0) {
      const inv = 1 / Math.SQRT2;
      vx *= inv;
      vy *= inv;
    }

    this.player.setVelocity(vx * WALK_SPEED, vy * WALK_SPEED);
    this.player.setDepth(this.player.y + 10);

    if (vx === 0 && vy === 0) {
      this.player.anims.stop();
      const idleFrame =
        this.facing === 'down' ? 0 : this.facing === 'up' ? 3 : this.facing === 'left' ? 6 : 9;
      this.player.setFrame(idleFrame);
      this.footstepAccum = 0.2;
      return;
    }

    if (Math.abs(vx) > Math.abs(vy)) {
      this.facing = vx < 0 ? 'left' : 'right';
    } else {
      this.facing = vy < 0 ? 'up' : 'down';
    }
    this.player.play(`aman-walk-${this.facing}`, true);

    this.footstepAccum += dt;
    if (this.footstepAccum >= 0.34) {
      this.footstepAccum = 0;
      this.audio.playFootstep(this.state.zone);
    }
  }

  private updatePlayerZone(): void {
    const nextZone = resolveZone(this.player.x, this.player.y + 8);
    if (nextZone === this.state.zone) return;

    this.state = syncEnvironment({ ...this.state, zone: nextZone });
    this.audio.setFanAmbience(this.state.devices.fanOn, nextZone === 'room');
    this.updateZoneOverlays(false);
    this.publish();
  }

  private updateZoneOverlays(immediate: boolean): void {
    const targets = {
      room: this.state.zone === 'room' ? 0 : 0.44,
      corridor: this.state.zone === 'corridor' ? 0 : 0.48,
      gully: this.state.zone === 'gully' ? 0 : 0.36,
    };

    if (immediate) {
      this.roomDim.setAlpha(targets.room);
      this.corridorDim.setAlpha(targets.corridor);
      this.gullyDim.setAlpha(targets.gully);
      this.gullyHaze.setAlpha(this.state.zone === 'gully' ? 0.16 : 0.08);
      return;
    }

    this.tweens.add({ targets: this.roomDim, alpha: targets.room, duration: 280 });
    this.tweens.add({ targets: this.corridorDim, alpha: targets.corridor, duration: 280 });
    this.tweens.add({ targets: this.gullyDim, alpha: targets.gully, duration: 280 });
    this.tweens.add({
      targets: this.gullyHaze,
      alpha: this.state.zone === 'gully' ? 0.16 : 0.08,
      duration: 280,
    });
  }

  private updateActiveInteractable(): void {
    let best: InteractableDef | null = null;
    let bestDist = Infinity;

    for (const item of INTERACTABLES) {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y + 6, item.x, item.y);
      if (dist <= item.radius && dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    }

    this.activeInteractable = best;
    const promptStr = best ? this.getDynamicPrompt(best) : null;

    if (promptStr !== this.state.nearbyPrompt) {
      this.state = { ...this.state, nearbyPrompt: promptStr };
      this.publish();
    }

    if (best && promptStr) {
      this.promptText.setText(promptStr);
      const bg = this.promptContainer.getData('bg') as Phaser.GameObjects.Rectangle;
      bg.setSize(Math.max(66, this.promptText.width + 12), 14);
      const px = Phaser.Math.Clamp(best.x, 56, WORLD_WIDTH - 56);
      const py = Math.max(14, best.y - 18);
      this.promptContainer.setPosition(px, py).setVisible(true);
    } else {
      this.promptContainer.setVisible(false);
    }
  }

  private getDynamicPrompt(item: InteractableDef): string {
    if (item.id === 'room-door') {
      return this.state.devices.roomDoorOpen ? '[E] Darwaza band karo' : '[E] Darwaza kholo';
    }
    if (item.id === 'main-gate') {
      return this.state.devices.mainGateOpen ? '[E] Main gate band karo' : '[E] Main gate kholo';
    }
    if (item.id === 'light-switch') {
      return this.state.devices.lightOn ? '[E] Tubelight band karo' : '[E] Tubelight chalao';
    }
    if (item.id === 'fan-switch') {
      return this.state.devices.fanOn ? '[E] Pankha band karo' : '[E] Pankha chalao';
    }
    return item.prompt;
  }

  private handleInteract(): void {
    if (this.state.phase !== 'exploring' || !this.activeInteractable) return;
    const item = this.activeInteractable;

    switch (item.id) {
      case 'room-door': {
        const open = !this.state.devices.roomDoorOpen;
        this.roomDoorBody.enable = !open;
        this.roomDoorSprite.setTexture(open ? 'door-room-open' : 'door-room-closed');
        this.audio.playDoor(open);
        const text = open ? SCRIPT.roomDoorOpen : SCRIPT.roomDoorClose;
        this.state = appendLog(
          { ...this.state, devices: { ...this.state.devices, roomDoorOpen: open } },
          text
        );
        this.showBubble(open ? 'Charr-charr... khul gaya.' : 'Kundi laga di.', this.player.x, this.player.y - 22, 2200);
        break;
      }
      case 'main-gate': {
        const open = !this.state.devices.mainGateOpen;
        this.mainGateBody.enable = !open;
        this.mainGateSprite.setTexture(open ? 'door-gate-open' : 'door-gate-closed');
        this.audio.playDoor(open);
        const text = open ? SCRIPT.mainGateOpen : SCRIPT.mainGateClose;
        this.state = appendLog(
          { ...this.state, devices: { ...this.state.devices, mainGateOpen: open } },
          text
        );
        this.showBubble(open ? 'Bahar poora dhuaan hai...' : 'Gate band.', this.player.x, this.player.y - 22, 2400);
        break;
      }
      case 'light-switch': {
        const on = !this.state.devices.lightOn;
        this.lightSwitchSprite.setTexture(on ? 'prop-switch-on' : 'prop-switch');
        this.tubelightSprite.setTexture(on ? 'prop-tubelight-on' : 'prop-tubelight');
        this.audio.playSwitch();
        const text = on ? SCRIPT.lightOn : SCRIPT.lightOff;
        this.state = appendLog(
          { ...this.state, devices: { ...this.state.devices, lightOn: on } },
          text
        );
        this.showBubble(on ? 'Flicker kar rahi hai tubelight.' : 'Andhera ho gaya.', this.player.x, this.player.y - 22, 2200);
        break;
      }
      case 'fan-switch': {
        const on = !this.state.devices.fanOn;
        this.fanSwitchSprite.setTexture(on ? 'prop-switch-on' : 'prop-switch');
        this.audio.playSwitch();
        this.audio.setFanAmbience(on, this.state.zone === 'room');
        const text = on ? SCRIPT.fanOn : SCRIPT.fanOff;
        this.state = appendLog(
          syncEnvironment({ ...this.state, devices: { ...this.state.devices, fanOn: on } }),
          text
        );
        this.showBubble(on ? 'Thodi hawa aayi.' : 'Phir garmi lag rahi hai.', this.player.x, this.player.y - 22, 2200);
        break;
      }
      case 'bed': {
        this.takeQuickNap();
        return;
      }
      default: {
        if (item.caption) {
          this.state = appendLog(this.state, item.caption);
        }
        if (item.bubble) {
          this.showBubble(item.bubble, this.player.x, this.player.y - 22, 2600);
        }
        break;
      }
    }

    this.publish();
  }

  private takeQuickNap(): void {
    this.state = appendLog({ ...this.state, phase: 'napping' }, SCRIPT.napStart);
    this.player.setVelocity(0, 0);
    this.player.setVisible(false);
    this.sleepSprite.setVisible(true);
    this.showBubble(SCRIPT.napStart, PLAYER_BED_POS.x + 28, PLAYER_BED_POS.y - 26, 1200);
    this.publish();

    this.cameras.main.fadeOut(450, 12, 10, 8);
    this.time.delayedCall(900, () => {
      this.state = applyNap(this.state, SCRIPT.napEnd);
      this.sleepSprite.setVisible(false);
      this.player.setPosition(PLAYER_WAKE_POS.x, PLAYER_WAKE_POS.y);
      this.player.setVisible(true);
      this.cameras.main.fadeIn(450, 12, 10, 8);
      this.showBubble(SCRIPT.napEnd, this.player.x, this.player.y - 22, 2400);
      this.publish();
    });
  }

  private updatePhoneVibration(delta: number): void {
    if (this.state.phase === 'alarm' && this.state.alarmRinging) {
      this.phoneAnimAccum += delta;
      const pulse = Math.sin(this.phoneAnimAccum * 0.055);
      const jitterX = Math.abs(pulse) > 0.3 ? Math.round(pulse * 1.4) : 0;
      const jitterY = Math.cos(this.phoneAnimAccum * 0.08) > 0.5 ? -1 : 0;
      this.phoneSprite.setPosition(this.phoneBasePos.x + jitterX, this.phoneBasePos.y + jitterY);
    } else {
      this.phoneSprite.setPosition(this.phoneBasePos.x, this.phoneBasePos.y);
    }
  }

  private updateCeilingFan(dt: number): void {
    const targetSpeed = this.state.devices.fanOn ? 320 : 0;
    this.fanAngularSpeed = Phaser.Math.Linear(this.fanAngularSpeed, targetSpeed, Math.min(1, dt * 2.2));
    this.fanSprite.angle += this.fanAngularSpeed * dt;
  }

  private updateTubeLightFlicker(delta: number): void {
    // Subtle bare bulb pulse in corridor
    this.bulbGlow.setAlpha(0.075 + Math.sin(this.time.now * 0.004) * 0.015);

    if (!this.state.devices.lightOn) {
      this.tubeGlow.setAlpha(0);
      this.windowShaft.setAlpha(0.95);
      this.tubelightSprite.setAlpha(1);
      return;
    }

    this.windowShaft.setAlpha(0.55);
    this.flickerAccum += delta;
    if (this.flickerAccum >= 95) {
      this.flickerAccum = 0;
      const dip = Math.random() < 0.06;
      this.tubeGlow.setAlpha(dip ? 0.04 : 0.13);
      this.tubelightSprite.setAlpha(dip ? 0.6 : 1);
    }
  }

  private showBubble(text: string, x: number, y: number, durationMs: number): void {
    if (this.bubbleTimer) {
      this.bubbleTimer.remove();
      this.bubbleTimer = null;
    }

    this.bubbleText.setText(text);
    const bg = this.bubbleContainer.getData('bg') as Phaser.GameObjects.Rectangle;
    const width = Math.min(144, Math.max(76, this.bubbleText.width + 12));
    const height = Math.max(18, this.bubbleText.height + 8);
    bg.setSize(width, height);

    const clampedX = Phaser.Math.Clamp(x, width / 2 + 8, WORLD_WIDTH - width / 2 - 8);
    const clampedY = Math.max(height / 2 + 6, y);
    this.bubbleContainer.setPosition(clampedX, clampedY).setVisible(true);

    if (durationMs > 0) {
      this.bubbleTimer = this.time.delayedCall(durationMs, () => {
        this.bubbleContainer.setVisible(false);
        this.bubbleTimer = null;
      });
    }
  }

  private publish(): void {
    this.bridge.publish(buildSnapshot(this.state));
  }

  private onShutdown(): void {
    this.shakeTimer?.remove();
    this.honkTimer?.remove();
    this.snoozeRingTimer?.remove();
    this.bubbleTimer?.remove();
    this.bridge.unbindCommands();
    this.audio.dispose();
  }
}
