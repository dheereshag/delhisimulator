import type Phaser from 'phaser';
import { place } from '../../art/gali/plan.ts';
import { seasonOf } from '../../calendar.ts';
import { digging, keeps, TIERS, waterList } from '../../life/lane.ts';
import { BAYS } from '../../life/stand.ts';
import type { SimState } from '../../types.ts';
import { powerCut } from '../../weather.ts';
import type { World } from '../world.ts';
import { LANE_ATLAS } from './actor.ts';
import { inClass } from './routine.ts';

interface Trace { thing: string; x: number; y: number; ground?: boolean; /** Out at the stand, and not in the lane. */ city?: boolean; when: (state: SimState) => boolean }

const SLATE = { x: 547, y: 162 } as const;

const digs = ({ day }: SimState): boolean => digging(day);
const inSeason = (id: string) => ({ day }: SimState): boolean => seasonOf(day).id === id;
const late = ({ minuteOfDay }: SimState): boolean => minuteOfDay >= 1260 || minuteOfDay < 390;

/** What living here has left behind, on the lane and on its walls. The first one gets a face. */
const TRACES: readonly Trace[] = [
  { thing: 'portrait:0', x: 292, y: 129, ground: true, when: state => keeps(state, 'photo') },
  { thing: 'chalked:0', x: (BAYS[0].x + BAYS[1].x) / 2, y: 323, city: true, ground: true, when: ({ life }) => life.gali.respect >= TIERS[1].at },
  { thing: 'tyre-mark:0', x: 208, y: 174, ground: true, when: state => keeps(state, 'tyre') },
  // Whatever is only out for some of the year, or some of the night.
  { thing: 'blackboard:0', x: 544, y: 190, when: ({ day, minuteOfDay }) => inClass(day, minuteOfDay) },
  { thing: 'ladder:0', x: 412, y: 152, when: state => state.life.gali.respect >= TIERS[2].at && !keeps(state, 'bulb') },
  { thing: 'cone:0', x: 666, y: 194, when: digs }, { thing: 'cone:0', x: 714, y: 200, when: digs },
  { thing: 'cot:0', x: 408, y: 167, when: state => inSeason('summer')(state) && late(state) },
  { thing: 'brazier:0', x: 936, y: 174, when: state => inSeason('winter')(state) && late(state) },
];
/** One candle each. The telephone in the middle needs none. */
const CANDLES: readonly Trace[] = ([[204, 158], [308, 158], [388, 158], [529, 162], [610, 194], [656, 161], [786, 160]] as const)
  .map(([x, y]) => ({ thing: 'candle:0', x, y, when: ({ day, minuteOfDay }) => powerCut(day, minuteOfDay) }));
/** The part of him that fits in a frame: no legs, which he prefers. */
const FACE = { left: 4, top: 1, w: 8, h: 9 } as const;

export class Kept {
  private readonly traces: Array<Trace & { image: Phaser.GameObjects.Image }>;
  private readonly face: Phaser.GameObjects.Image;

  constructor(private readonly world: World) {
    this.traces = [...TRACES, ...CANDLES].map(trace => {
      const { x, y } = trace.city ? trace : place(trace);
      return { ...trace, image: world.scene.add.image(x, y, LANE_ATLAS, trace.thing).setOrigin(0.5, 1).setDepth(trace.ground ? 2.3 : y) };
    });
    const { x, y } = place(TRACES[0]);
    this.face = world.scene.add.image(x, y - 8, world.player.texture.key).setDepth(2.1);
    world.addSpot({ id: 'gali-slate', radius: 14, at: place(SLATE), prompt: 'Read the water list', use: () => this.read() });
    this.settle();
  }

  private read(): void {
    const { place: turn, of, name, next } = waterList(this.world.state);
    const respect = Math.round(this.world.state.life.gali.respect);
    const more = next ? `At ${next.at} you are ${next.name}. ${next.gives}.` : 'There is nobody above you except Kanta.';
    this.world.toast(`Lane No. 9 · ${name}`, { text: `Number ${turn} of ${of} for water. Respect ${respect} of 100. ${more}` });
  }

  settle(): void {
    for (const { when, image } of this.traces) image.setVisible(when(this.world.state));
    const { face, world: { player } } = this;
    face.setVisible(this.traces[0].image.visible);
    if (!face.visible) return;
    const [w, h] = [player.frame.width, player.frame.height];
    face.setTexture(player.texture.key).setCrop(FACE.left, FACE.top, FACE.w, FACE.h).setOrigin((FACE.left + FACE.w / 2) / w, (FACE.top + FACE.h / 2) / h);
  }
}
