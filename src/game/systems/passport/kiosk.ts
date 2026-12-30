import type Phaser from 'phaser';
import { AT, YARD } from '../../art/passport/plan.ts';
import { applyEffects } from '../../life/effects.ts';
import { buyFolder, FOLDER_PRICE, happened, holds, papersOf, receive, remember } from '../../life/papers.ts';
import { copyCost, photocopy, photograph, PRICES } from '../../life/papers/folder.ts';
import { OFFICES } from '../../life/papers/offices.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { MenuOption } from '../../types.ts';
import { rupees } from '../../format.ts';
import { DEPTH_GLOW } from '../depth.ts';
import { pass, perform } from '../office/script.ts';
import type { Spot, World } from '../world.ts';
import { deal, heardOut } from './hint.ts';
import { keeper } from './people.ts';

const JAGGI = { at: { x: AT.copies.x, y: AT.copies.y - 16 }, name: 'Jaggi' };
const OPEN = [510, 1200] as const;

type Order = 'photos' | 'copies' | 'typist' | 'folder';

/** Always Right: photographs with ears, photocopies, typing, and one theory about paper. */
export class Kiosk {
  private readonly spot: Spot;
  private readonly man: Phaser.GameObjects.Image;
  /** His head once more in front of the lamp, which would otherwise swallow him. */
  private readonly face: Phaser.GameObjects.Image;

  constructor(private readonly world: World) {
    this.spot = world.addSpot({ id: 'permit:kiosk', at: AT.copies, radius: 17, prompt: 'Always Right: photos, copies, typing', speaker: JAGGI.name, use: () => this.open() });
    const [x, sill] = [YARD.kiosk.x + 4, YARD.kiosk.y - 12];
    this.man = keeper(world, 'jaggi', { x, y: sill }, 17, YARD.kiosk.y + 0.2);
    this.face = keeper(world, 'jaggi', { x, y: sill - 5 }, 12, DEPTH_GLOW).setAlpha(0);
    this.time();
  }

  private get isOpen(): boolean {
    const { minuteOfDay } = this.world.state;
    return minuteOfDay >= OPEN[0] && minuteOfDay < OPEN[1];
  }

  time(): void {
    for (const image of [this.man, this.face]) image.setVisible(this.isOpen);
  }

  light(night: number): void {
    this.face.setAlpha(night * 0.8);
  }

  private open(): void {
    const { world } = this;
    if (heardOut(world, 'permit:copies', JAGGI.at)) return;
    if (!this.isOpen) return world.speak('Closed. A note says: Back at 8:30. Always right.');
    world.menu({ title: 'Photograph, copy, typing, or do you want to stand here because of the fan? Also possible.', options: this.offers() }, id => this[id as Order](), { from: { at: JAGGI.at, speaker: JAGGI.name } });
  }

  private offers(): MenuOption[] {
    const { state } = this.world;
    const has = (price: number): boolean => state.balanceInr < price;
    const copies = copyCost(state);
    const agreed = happened(state, 'agreed') && !holds(state, 'agreement');
    return [
      { id: 'photos', label: `Two photographs, with ears · ${rupees(PRICES.photos)} · 10 min`, disabled: has(PRICES.photos), icon: 'papers-camera' },
      { id: 'copies', label: copies ? `Copies of everything · ${rupees(copies)} · 5 min` : 'Copies · bring something to copy', disabled: !copies || has(copies), icon: 'papers-letter' },
      ...(agreed ? [{ id: 'typist', label: `Have the rent agreement typed · ${rupees(PRICES.typist)} · 25 min`, disabled: has(PRICES.typist), icon: 'papers-pencil' as const }] : []),
      ...(papersOf(state).folder ? [] : [{ id: 'folder', label: `A plastic folder · ${rupees(FOLDER_PRICE)} · keeps rain out`, disabled: has(FOLDER_PRICE), icon: 'papers-folder' as const }]),
    ];
  }

  private photos(): void {
    const { world } = this;
    world.audio.cue('shutter');
    world.scene.cameras.main.flash(200, 255, 255, 255);
    pass(world, state => advanceMinutes(photograph(state), 10), () => {
      world.toast('Two photographs', { text: 'White wall, both ears, no joy. The third one he kept for his own wall.', tone: 'good', icon: 'papers-camera' });
      world.speak('"Ears, first class. Some people come here with hair. I send them away."', 3200);
    });
  }

  private copies(): void {
    const { world } = this;
    world.audio.cue('shutter');
    const done = (words: string) => (): void => {
      world.toast('Photocopies', { text: 'One of everything there is today. Whatever comes later needs copies of its own.', tone: 'good', icon: 'papers-letter' });
      world.speak(words, 3600);
    };
    pass(world, state => advanceMinutes(photocopy(state), 5), () => deal(world, {
      office: 'permit:copies', at: JAGGI.at, complete: true,
      proper: { label: 'Ordinary paper is fine', minutes: 0 },
      push: { label: 'Hold both papers against the sun', lines: [
        { text: 'Both had the same watermark. It was a duck.' }, { text: 'This is... a very good duck. On both. My cousin never mentioned a duck.', by: JAGGI },
      ] },
      correct: 'Ordinary paper. The only paper. Do not look at me like that, the duck told everybody.',
      disarmed: happened(world.state, 'duck'),
      paid: done('"The other paper. Feel it. No? You need a cousin inside to feel it."'),
      properly: done('"As you like. It is your future. It is only a little thin."'),
      refused: () => {
        world.apply(state => remember(state, 'duck'));
        done('"Fine. They are good copies. I am proud of them. Go."')();
      },
      correctly: done('"One of everything. Warm. Hold them against your cheek, everybody does it when they think I am not looking."'),
    }));
  }

  private typist(): void {
    const { world } = this;
    const by = { at: JAGGI.at, name: JAGGI.name };
    pass(world, state => applyEffects(advanceMinutes(receive(state, 'agreement'), 25), { cash: -PRICES.typist }), () => perform(world, [
      { text: 'She has crossed out “tenant” everywhere and written “guest”. I typed “guest”. It is now the most polite contract in Delhi.', by },
      { text: `Room 11, Lane No. 9. ${OFFICES['permit:b'].name} likes a good address.`, by },
    ], () => world.toast('Rent agreement', { text: 'It says where you live. On stamped paper, with one tea ring from somebody else.', tone: 'good', icon: 'papers-letter' })));
  }

  private folder(): void {
    const { world } = this;
    world.apply(buyFolder);
    world.audio.play('cash');
    world.speak('"Waterproof. Tea-proof. Nephew-proof. Thirty rupees, and it will outlive the building."', 3400);
  }

  destroy(): void {
    this.world.removeSpot(this.spot);
  }
}
