import type Phaser from 'phaser';
import { MISSION_PROPS, missionProps } from '../../art/missions.ts';
import { dusk } from '../../city/hours.ts';
import { ARC_IDS, ARCS, CALLERS, choiceIn, echoes, echoLine, endingOf, hearEcho, isDone, MISSION_IDS, missionsOf, planOf, type ArcId, type MissionId } from '../../life/missions.ts';
import { message } from '../../life/social.ts';
import { DEPTH_GLOW } from '../depth.ts';
import { Actor, type Look } from '../encounters/actor.ts';
import { readingTime } from '../gig/lines.ts';
import type { Point, Spot, World } from '../world.ts';
import { lane, village, wayOut } from './kit.ts';

type Image = Phaser.GameObjects.Image;

interface Mark { art: string; at: Point; frame?: number; flat?: boolean; high?: number; glow?: number; look: string; words: string; other?: Readonly<Record<string, { art: string; frame?: number }>> }

/** What each of them has left in the world. It is there for as long as the city is. */
export const LEFT: Record<MissionId, Mark> = {
  chairs: { art: 'stool', at: { x: 792, y: 338 }, look: 'Look at the stool', words: 'It has my name on it. Raghu has spelled it “YOU”, so that nobody can argue.' },
  form: { art: 'frame', at: { x: 128, y: 1262 }, look: 'Look at the frame', words: 'Form 11-B, abolished. It has a tea ring where the seal would be. It looks better than the seal.' },
  reverse: { art: 'mirror', at: lane(900, 574), look: 'Look in the mirror', words: 'I can see round the corner, and also what I look like when I do it.' },
  fridge: { art: 'fridge', at: { x: 868, y: 1880 }, look: 'Open the shared fridge', words: 'Four floors, one shelf each. Somebody has labelled an onion.' },
  list: { art: 'plant', at: { x: 1424, y: 1024 }, look: 'Look at the plant', words: 'Priya’s plant. The label says, “Water me. I will not remind you.” She would have.' },
  friday: { art: 'notice', at: { x: 1470, y: 1024 }, look: 'Read the college notice', words: 'Forty-one faces. Guddi is in the back row, and the only one looking at whoever took the picture.' },
  bus: { art: 'shelter', at: village(1300, 652), glow: 1.4, look: 'Look at the bus shelter', words: 'The light works. Somebody has already written on the bench that somebody loves somebody.' },
  metres: { art: 'slab', at: { x: 598, y: 1052 }, flat: true, look: 'Look at the footpath', words: 'Four metres, slightly paler than the rest. I have walked them more often than I needed to.' },
  weddings: { art: 'lights', at: { x: 1546, y: 1196 }, high: 16, look: 'Look at the lights', words: 'Nobody has taken them down. Two families each believe that it was the other.' },
  buyer: { art: 'honest', at: { x: 962, y: 1880 }, look: 'Read the board', words: 'He has added the line about the wall in his own hand. He says that sales have not suffered. He sounds surprised.' },
  fuse: { art: 'lamp', at: lane(752, 384), glow: 1.5, look: 'Look at the lamp', words: 'There was never one here before. The committee thinks that the electricity board did it. The board thinks so as well.' },
  shirt: { art: 'cards', at: { x: 1336, y: 1024 }, look: 'Look at the board', words: 'My card is the yellow one. Under “Strengths” it says “Arrived”.' },
  kilos: { art: 'postcard', at: lane(906, 526), high: 14, look: 'Read the postcard', words: 'A mountain, very white. On the back, in Leela’s writing: “It is quiet. I am getting used to it. Do not tell my aunt.”' },
  umbrella: { art: 'hook', at: { x: 1186, y: 1024 }, look: 'Look at the umbrella', words: 'It is a different one every week. It is always the same umbrella.' },
  guddi: { art: 'drawing', at: lane(148, 150), high: 14, look: 'Look at the drawing', words: 'My window, my gate, and a balcony that is not there. She has drawn me on it. I am waving.' },
  buffalo: { art: 'well', at: village(1712, 800), frame: 1, look: 'Look into the well', words: 'It is further down than I thought, and there is a piece of sky in it.', other: { kept: { art: 'well', frame: 0 } } },
  logout: { art: 'bench', at: { x: 1036, y: 1352 }, look: 'Sit on the riders’ bench', words: 'Orange, and only slightly uneven. Ten rupees more, for four weeks, and a place to sit that nobody can cancel.' },
  tickets: { art: 'register', at: { x: 224, y: 1292 }, look: 'Read the register', words: 'One line corrected in red, with initials. In thirty-four years, Savitri says, this is the third.' },
  election: { art: 'poster', at: lane(230, 151), high: 14, look: 'Look at the poster', words: 'It says “WATER” or “ORDER”, depending on who won, and the smile has survived two rains.', other: { parking: { art: 'poster', frame: 1 } } },
  registry: { art: 'plate', at: lane(98, 151), high: 18, look: 'Read the brass plate', words: 'SUSHMA. No husband, no house number. The postman asked whether that was enough. She asked whether he was.' },
};

/** Where whoever comes back days later is standing. */
const MEETS: Partial<Record<MissionId, Point>> = {
  chairs: { x: 942, y: 816 }, form: { x: 196, y: 1296 }, reverse: lane(866, 552), fridge: { x: 846, y: 1890 }, bus: village(1340, 660), metres: { x: 640, y: 1044 },
  weddings: { x: 1530, y: 1176 }, buyer: { x: 990, y: 1890 }, fuse: lane(726, 380), umbrella: { x: 1206, y: 1046 }, buffalo: village(1676, 806), logout: { x: 1030, y: 1336 }, tickets: { x: 250, y: 1306 }, guddi: lane(170, 166), election: lane(256, 166), registry: lane(80, 172),
};

/** The three longer stories leave something as well, by how they ended. */
const ENDINGS: Record<ArcId, { at: Point; art: string }> = {
  trust: { at: { x: 270, y: 1300 }, art: 'stamps' }, ambition: { at: { x: 1540, y: 1022 }, art: 'megaphone' }, home: { at: lane(66, 150), art: 'doorlamp' },
};

/** What the missions have left behind, and whoever turns up days later to say how it went on. */
export class Marks {
  private readonly images = new Map<string, Image[]>();
  private readonly spots = new Map<string, Spot>();
  private readonly lamps: Image[] = [];
  private readonly visitors = new Map<MissionId, Actor>();
  private seen: unknown;
  private day = 0;

  constructor(private readonly world: World) {}

  update(dt: number): void {
    const { state } = this.world;
    for (const visitor of this.visitors.values()) visitor.update(dt);
    const missions = missionsOf(state);
    if (missions === this.seen && state.day === this.day) return;
    [this.seen, this.day] = [missions, state.day];
    for (const id of MISSION_IDS) if (isDone(state, id)) this.leave(id);
    for (const arc of ARC_IDS) if (endingOf(state, arc)) this.crown(arc);
    this.receive();
  }

  private stand(key: string, art: string, { x, y }: Point, { frame = 0, flat = false, high = 0 } = {}): void {
    const { scene } = this.world;
    const image = scene.add.image(x, y - high, MISSION_PROPS, `${art}:${frame}`).setOrigin(0.5, 1).setDepth(flat ? 2.4 : y);
    const mine = [image];
    if (missionProps[art].lit) mine.push(scene.add.image(x, y - high, MISSION_PROPS, art + ':lit:0').setOrigin(0.5, 1).setDepth(DEPTH_GLOW).setAlpha(dusk(this.world.state)));
    this.lamps.push(...mine.slice(1));
    this.images.set(key, mine);
  }

  private leave(id: MissionId): void {
    if (this.images.has(id)) return;
    const { art, frame, at, look, words, other, glow, ...how } = LEFT[id];
    const shown = other?.[choiceIn(this.world.state, id) ?? ''] ?? { art, frame };
    this.stand(id, shown.art, at, { ...how, frame: shown.frame });
    if (glow) this.images.get(id)!.push(this.world.glow(at.x + 6, at.y - 34, glow));
    this.spots.set(id, this.world.addSpot({ id: 'mark-' + id, prompt: look, radius: 24, at: { x: at.x, y: at.y + 6 }, use: () => this.world.speak(words, readingTime(words)) }));
  }

  private crown(arc: ArcId): void {
    if (this.images.has(arc)) return;
    const { at, art } = ENDINGS[arc];
    this.stand(arc, art, at, { frame: art === 'doorlamp' ? 1 : 0 });
    const { title, lines } = ARCS[arc].endings[endingOf(this.world.state, arc)!];
    this.spots.set(arc, this.world.addSpot({ id: 'mark-' + arc, prompt: `Remember how it ended · ${title}`, radius: 22, at: { x: at.x, y: at.y + 6 }, use: () => this.world.hud({ type: 'card', card: { title, kicker: ARCS[arc].title, lines: [...lines], icon: 'respect', tone: 'gold', button: 'Go on' } }) }));
  }

  // --- Days later ---

  private receive(): void {
    const { world } = this;
    for (const id of echoes(world.state)) {
      if (this.visitors.has(id) || this.spots.has('echo-' + id)) continue;
      const at = MEETS[id];
      if (at) this.visit(id, at);
      else this.write(id);
    }
  }

  /** From far away, or from an office: it comes by telephone. */
  private write(id: MissionId): void {
    const { world } = this;
    const from = CALLERS[planOf(id).caller].name;
    const words = echoLine(world.state, id);
    world.apply(state => message(hearEcho(state, id), from, words));
    world.toast(`${from} has written`, { text: `About “${planOf(id).title}”`, icon: 'mail' });
    world.audio.cue('message');
  }

  private visit(id: MissionId, at: Point): void {
    const { world } = this;
    const who = new Actor(world, planOf(id).echo.by as Look, at, planOf(id).echo.name, 'stand');
    this.visitors.set(id, who);
    this.spots.set('echo-' + id, world.addSpot({
      id: 'echo-' + id, radius: 34, first: true, at: who, speaker: who.name, prompt: `${who.name} · about “${planOf(id).title}”`,
      use: () => this.hear(id, who),
    }));
  }

  private hear(id: MissionId, who: Actor): void {
    const { world } = this;
    const words = echoLine(world.state, id);
    world.shout(words, who, who.name, readingTime(words));
    who.speak(1800);
    world.audio.cue('quest', { volume: 0.08 });
    world.apply(state => hearEcho(state, id));
    if (planOf(id).echo.respect) world.float('+ respect', 'gold');
    world.removeSpot(this.spots.get('echo-' + id)!);
    world.scene.time.delayedCall(readingTime(words) + 1500, () => who.walk(wayOut(world, who), 40, () => this.fade(id, who)));
  }

  private fade(id: MissionId, { body }: Actor): void {
    this.world.scene.tweens.add({ targets: body, alpha: 0, duration: 500, onComplete: () => this.dismiss(id) });
  }

  private dismiss(id: MissionId): void {
    this.visitors.get(id)?.destroy();
    this.visitors.delete(id);
  }

  relight(): void {
    for (const lamp of this.lamps) lamp.setAlpha(dusk(this.world.state));
  }

  destroy(): void {
    for (const id of [...this.visitors.keys()]) this.dismiss(id);
    for (const spot of this.spots.values()) this.world.removeSpot(spot);
    for (const image of [...this.images.values()].flat()) image.destroy();
  }
}
