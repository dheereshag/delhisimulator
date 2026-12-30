import type Phaser from 'phaser';
import type { Pix } from '../../../art/pix.ts';
import { CASE, Claw, type Grip } from '../rules/japan.ts';
import type { Act, ActStage } from '../stage.ts';
import { local, painted, steering, type Image, type Steering } from './kit.ts';

const FLOOR = 176;
const RAIL = 66;
const PACE = 62;
const WORDS: Readonly<Record<Grip, string>> = { miss: 'Air', grab: 'It let go', nudge: 'It moved', wrong: 'The wrong way', won: 'It fell' };
const OKADA = ['Do not grab. Everybody grabs.', 'You see the right-hand corner? Push there.', 'She is only a door that sticks.', 'A little further right than you dare.'];

/** Machine eleven, and the man who mends her. */
export class Crane implements Act {
  private readonly claw = new Claw(Math.random);
  private readonly head: Image;
  private readonly prize: Image;
  private readonly cable: Phaser.GameObjects.Graphics;
  private readonly keys: Steering;
  private readonly left: number;
  private x = 20;
  private deep = 0;
  private phase: 'aim' | 'down' | 'up' = 'aim';
  private shown: number = CASE.start;
  private fallen = 0;

  constructor(private readonly stage: ActStage) {
    const { w, h, scene } = stage;
    this.left = Math.round((w - CASE.w) / 2);
    painted(stage, 'crane', w, h, p => this.cabinet(p, w, h), 0).setOrigin(0).setPosition(0, 0);
    this.prize = painted(stage, 'seal', 34, 24, seal, 6);
    this.head = painted(stage, 'claw', 30, 24, clawOf, 8);
    this.cable = scene.add.graphics().setDepth(7);
    local(stage, 'tokyo', 'okada', this.left + CASE.w + 44, h - 14, 20, 6).setScale(2);
    stage.me(this.left - 40, h - 10, 20, 9).setScale(2);
    this.keys = steering(stage);
    stage.press('SPACE E', () => { if (this.phase === 'aim' && !this.claw.over) { this.phase = 'down'; stage.audio.cue('clank', { volume: 0.06 }); } });
    stage.audio.bed('crowd', 0.06);
    stage.say('A seal, asleep on a slice of bread. It must go over the edge on the left.', w / 2, 60, 3.6);
    this.draw();
  }

  private cabinet(p: Pix, w: number, h: number): void {
    const { left } = this;
    p.rect(0, 0, w, h, '#1d1530');
    for (let i = 0; i < 9; i++) p.rect(i * 52 + 8, 20 + i % 3 * 12, 34, h, ['#4a2060', '#203a70', '#60203a'][i % 3], 0.5);
    p.box(left - 12, 30, CASE.w + 24, h - 40, '#d83a86', '#ff8ac0', '#7a1a4a');
    p.rect(left, 44, CASE.w, FLOOR - 24, '#dff2fa');
    p.rect(left, 44, CASE.w, 14, '#8fd0ea');
    for (let i = 0; i < 12; i++) p.oval(left + 9 + i * 15.6, 146 + i % 3 * 3, 8, 7, ['#f4a8bc', '#a8d88a', '#ffd86a', '#a8c8f0'][i % 4], 0.45);
    p.rect(left + CASE.edge, FLOOR, CASE.w - CASE.edge, 4, '#c8d0d4');
    p.rect(left + CASE.edge, FLOOR + 4, CASE.w - CASE.edge, 16, '#8a5ac0');
    p.rect(left, FLOOR + 6, CASE.edge, 14, '#2a1a3a');
    for (let i = 0; i < 5; i++) p.rect(left + 6 + i * 9, FLOOR + 10, 5, 2, '#ffe08a');
    p.box(left + 18, h - 44, 56, 26, '#3a1a3a', '#6a3a6a', '#1a0a1a');
    for (let i = 0; i < 9; i++) p.rect(left + 100 + i * 10, h - 34, 5, 5, i % 2 ? '#ffe08a' : '#ffffff');
    p.line(left + 20, 48, left + 60, 160, '#ffffff', 0.35);
    p.line(left + 25, 48, left + 65, 160, '#ffffff', 0.25);
  }

  update(dt: number): void {
    const { stage, claw } = this;
    if (this.phase === 'aim' && !claw.over) this.x = Math.max(14, Math.min(CASE.w - 14, this.x + this.keys.x() * PACE * dt));
    if (this.phase === 'down' && (this.deep += dt * 1.5) >= 1) {
      this.phase = 'up';
      this.happen(claw.drop(this.x));
    }
    if (this.phase === 'up' && (this.deep -= dt * 1.2) <= 0) [this.deep, this.phase] = [0, 'aim'];
    this.shown += (claw.prize - this.shown) * Math.min(1, dt * 5);
    if (claw.won) this.fallen += dt;
    if (claw.over && this.phase === 'aim') stage.end({ quality: claw.quality, score: Math.round(claw.quality * 100), words: claw.won ? 'The seal is mine' : 'She keeps it' });
    this.draw();
  }

  private happen(grip: Grip): void {
    const { stage, claw } = this;
    stage.shout(WORDS[grip], grip === 'won' ? 'gold' : grip === 'nudge' ? 'good' : 'info');
    stage.audio.cue(grip === 'won' ? 'level-up' : grip === 'miss' ? 'whoosh' : 'pop', { volume: 0.1 });
    if (claw.misses && grip !== 'nudge' && grip !== 'won') stage.say(OKADA[(claw.misses - 1) % OKADA.length], this.left + CASE.w + 30, stage.h - 66, 3.2);
  }

  private draw(): void {
    const { left, x, deep, claw, cable } = this;
    const y = RAIL + 24 + deep * (FLOOR - RAIL - 34);
    this.head.setPosition(Math.round(left + x), Math.round(y)).setAngle(this.phase === 'aim' ? this.keys.x() * -5 : 0);
    cable.clear().fillStyle(0x4a505c, 1).fillRect(left, RAIL - 12, CASE.w, 3).fillRect(Math.round(left + x), RAIL - 10, 1, Math.max(1, Math.round(y - 24 - RAIL + 12)));
    const over = Math.max(0, 1 - (this.shown - CASE.edge) / 26);
    this.prize.setPosition(Math.round(left + this.shown), Math.round(FLOOR + Math.min(20, this.fallen * this.fallen * 160))).setAngle(claw.won ? -Math.min(70, this.fallen * 200) : -over * 9);
  }

  view(): ReturnType<Act['view']> {
    return { title: 'Machine eleven', stats: [['Goes left', String(this.claw.tries)], ['To the edge', `${Math.max(0, Math.round((this.claw.prize - CASE.edge) / 4))} cm`]], hint: 'Left and right: move the claw · Space: let it down' };
  }
}

function seal(p: Pix): void {
  p.rect(1, 14, 32, 9, '#e8b878');
  p.rect(2, 13, 30, 8, '#fff0d0');
  p.oval(17, 11, 13, 6, '#c8d4dc');
  p.oval(8, 9, 6, 5, '#dfe8ee');
  p.oval(30, 12, 2, 3, '#a8b8c4');
  p.rect(5, 9, 2, 1, '#23262e');
  p.rect(9, 9, 2, 1, '#23262e');
  p.rect(7, 11, 2, 1, '#23262e');
  // The loop of the label: whoever has eyes looks here
  p.rect(27, 5, 5, 6, '#ffe08a');
  p.rect(28, 6, 3, 1, '#d8342c');
}

function clawOf(p: Pix): void {
  p.box(9, 0, 12, 8, '#e8c04a', '#fff0a0', '#9a7420');
  for (const side of [-1, 1]) {
    p.line(15 + side * 5, 8, 15 + side * 12, 14, '#c8d0d4');
    p.line(15 + side * 12, 14, 15 + side * 7, 23, '#c8d0d4');
    p.line(15 + side * 13, 14, 15 + side * 8, 23, '#8d959c');
  }
}
