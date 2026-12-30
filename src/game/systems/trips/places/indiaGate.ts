import type Phaser from 'phaser';
import { festivalOn } from '../../../calendar.ts';
import { doneToday } from '../../../life/outings/days.ts';
import { reunion, REUNION, reunite } from '../../../life/outings/letter.ts';
import { owns, SELLERS } from '../../../life/outings/wares.ts';
import type { Host } from '../host.ts';
import { onMap } from '../ground.ts';
import { atlasOf } from '../view.ts';
import type { Point } from '../../world.ts';
import { localPerson } from './everywhere.ts';

const between = (hour: number, from: number, to: number): boolean => hour >= from && hour < to;

function studio(host: Host): void {
  const man = host.voice('Lucky, photographer', 432, 226);
  const mine = { id: 'my-portrait', minutes: 10, effects: { cash: -100, fun: 14 } };
  const own = (): void => host.deed(mine, host.friend ? `${host.friend.name} blinked. I am looking at ${host.friend.name}, who is blinking. It is the best picture that has ever been taken of either of us.` : 'In the picture I am holding up India Gate with one finger. It is slightly to the left of the finger. We are both trying.');
  const family = (): void => host.play('portrait', { minutes: 15, most: quality => ({ fun: 8 + Math.round(quality * 14), xp: { charm: 8 + Math.round(quality * 22) }, cash: Math.round(quality * 70) }) }, quality =>
    host.world.shout(quality > 0.75 ? 'All five! With eyes! I have done this for twelve years, and I have it four times.' : quality > 0.4 ? 'The grandmother is good. We can tell them that it is about the grandmother.' : 'A very good picture of a dog. It was not their dog.', man.at, man.name, 4600));
  host.spot('studio', () => between(host.hour, 10, 21.5) ? 'You and the arch' : null, { x: 418, y: 226 }, () => host.menu('Photo, sir? Or can you hold a camera? My arm has gone to sleep, and I have a family of five over there.', [
    { id: 'family', icon: 'snapshot', label: 'Take the family of five · 15 min', run: family },
    { id: 'mine', icon: 'postcard', disabled: !host.canPay(100), label: host.label('Have my own taken', mine), run: own },
  ], man), 30);
}

function toys(host: Host): void {
  const pappu = host.voice('Pappu', 826, 246);
  const fly = (): void => {
    host.spend(50);
    host.play('flyer', { minutes: 10, most: quality => ({ fun: 8 + Math.round(quality * 18), energy: -4, xp: { fitness: 6 } }) }, quality =>
      host.world.shout(quality > 0.7 ? 'You catch like somebody who owes money! Take it, take it, it is yours.' : quality > 0.35 ? 'Two in the hand, one in a family from Jaipur. They were very nice about it.' : 'It is in the tree. There are dozens in the tree. We call it the Christmas tree.', pappu.at, pappu.name, 4600));
  };
  const globe = (): void => host.haggle(SELLERS.globe, pappu, (sold) => {
    if (!sold) return;
    host.spend(sold.price);
    host.deed({ id: 'haggle:globe', minutes: 10, effects: { fun: 6 + Math.round(sold.skill * 12), xp: { charm: 10 + Math.round(sold.skill * 30) } } }, '', () => host.souvenir());
  });
  host.spot('toys', () => between(host.hour, 12, 23.5) ? 'Toys that light up' : null, { x: 800, y: 248 }, () => host.menu('It flies, it shines, it comes down! Mostly here!', [
    { id: 'fly', icon: 'flyer', disabled: !host.canPay(50) || !between(host.hour, 17.75, 23.25), label: between(host.hour, 17.75, 23.25) ? 'Shoot one into the sky · ₹50 · 10 min' : 'Shoot one into the sky · after dark', run: fly },
    ...(owns(host.state, 'indiagate') ? [] : [{ id: 'globe', icon: 'gift-globe' as const, label: 'What does the snow globe cost?', run: globe }]),
  ], pappu), 30);
}

function swans(host: Host): void {
  const swan = { id: 'swan', minutes: 30, effects: { cash: -80, fun: 20, energy: -6, xp: { fitness: 12 } } };
  const alone = ['A swan for two, with one person in it, goes in circles. I went in circles. After a while it was on purpose.', 'A real duck swam beside me the whole way. It never said anything about it.'];
  host.spot('swans', () => between(host.hour, 10, 19) ? host.label('A swan with pedals', swan) : null, { x: 966, y: 196 }, () => {
    if (!host.canPay(80)) return host.world.speak('Eighty rupees for half an hour of swan. I shall watch the swans.');
    host.world.audio.cue('splash', { volume: 0.1 });
    host.deed(swan, host.friend ? `${host.friend.name} pedalled. I pedalled. We did not go to the same place. Under the bridge we agreed on it, and laughed until the swan man called our number.` : alone[host.state.day % alone.length]);
  }, 26);
}

/** Thirteen thousand of them. */
function names(host: Host): void {
  const read = { id: 'names', minutes: 15, effects: { fun: 4, xp: { smarts: 14 } } };
  const words = ['They are all the way up, higher than anybody can read. Somebody cut them anyway, just as carefully.', 'I looked for my own surname. There were eleven. I stood there for each of them, a little.', 'A child asked how long it takes to say them all. The guard said: half a day. He has done it once, on a night shift, aloud.'];
  host.spot('names', () => host.label('Read the names', read), { x: 500, y: 206 }, () => host.deed(read, words[host.state.day % words.length]), 22);
}

/** At the hour when the floodlights come on, for whoever is not looking at his phone. */
function lampLighting(host: Host): () => void {
  let before = host.hour;
  return () => {
    const { hour } = host;
    const now = before < 18.25 && hour >= 18.25 && hour < 18.6;
    before = hour;
    if (!now || !host.world.free) return;
    host.world.audio.play('switch');
    host.world.speak('And there it goes. First the feet, then the arch, then a noise from four hundred people that is not a word in any language.', 7000);
    host.secret('lamps', 'Six fifteen', 'You were standing there when the lights came on at India Gate.', { fun: 18, xp: { charm: 15 } });
  };
}

const COUPLE = { x: 582, y: 215 } as const;

/** Two people on a bench, on every evening from the right one onwards. */
class Reunited {
  private images: Phaser.GameObjects.Image[] = [];

  constructor(private readonly host: Host) {
    const meera = host.voice('Meera', COUPLE.x + 9, COUPLE.y);
    const arun = host.voice('Arun', COUPLE.x - 9, COUPLE.y);
    host.spot('couple', () => !this.images.length ? null : reunion(host.state) === 'now' ? 'Two people and a balloon' : 'Arun and Meera', { x: COUPLE.x, y: COUPLE.y + 10 }, () => {
      if (reunion(host.state) !== 'now') return host.world.shout(['He is telling me about 1992. We are nearly at May.', 'She says that I talk too much. I have some catching up to do.'][host.state.day % 2], (host.state.day % 2 ? arun : meera).at, host.state.day % 2 ? arun.name : meera.name, 4600);
      this.makeRoom(arun.at);
      host.teller.tell(REUNION, meera, () => {
        host.world.apply(reunite);
        host.world.hud({ type: 'card', card: { title: 'Delivered', kicker: 'The letter from 1991', lines: ['To Meera, who dances. Thirty-four years, five people, one metro card.', 'Naseem will want to know. So will the ducks.'], icon: 'postcard', tone: 'gold', button: 'Go for the train' } });
        this.refresh();
      }, [arun]);
    }, 30);
    this.refresh();
  }

  /** He steps aside, far enough that his words do not hide them either. */
  private makeRoom({ x }: Point): void {
    const { player, scene } = this.host.world;
    scene.tweens.add({ targets: player, x: x - 66, duration: 700, ease: 'Sine.easeInOut' });
  }

  /** After that evening they come back on Sundays and on festivals. */
  private get here(): boolean {
    const { state, hour } = this.host;
    const stage = reunion(state);
    return stage === 'now' || (stage === 'done' && between(hour, 17, 22.5) && (state.day % 7 === 0 || !!festivalOn(state.day) || doneToday(state, 'reunion')));
  }

  refresh(): void {
    const { here } = this;
    if (here === this.images.length > 0) return;
    for (const image of this.images.splice(0)) image.destroy();
    if (!here) return;
    const { scene } = this.host.world;
    const at = onMap('indiagate', COUPLE);
    const add = (frame: string, dx: number, dy: number): Phaser.GameObjects.Image => scene.add.image(at.x + dx, at.y + dy, atlasOf('indiagate'), frame).setOrigin(0.5, 1).setDepth(at.y + 1);
    this.images = [add('arun:12', -9, -4), add('meera:12', 9, -4), add('blue-balloon:0', 1, -18)];
  }

  destroy(): void {
    for (const image of this.images) image.destroy();
  }
}

export function indiaGate(host: Host): { update(): void; destroy(): void } {
  const balloon = { id: 'balloon', minutes: 5, effects: { cash: -30, fun: 12 } };
  const gifts = ['I gave it to the first child who looked at it. She looked at me as if I had given her the sky, and then walked into a lamp post.', 'It was yellow. I let go of it. Four people said “oh”, and then so did I.', 'I tied it to the bench. Let somebody have a good evening without knowing why.'];
  localPerson(host, 'harpal', 'harpal', { x: 752, y: 232 }, () => [{ id: 'balloon', icon: 'flyer', disabled: !host.canPay(30), label: host.label('One balloon', balloon), run: () => host.deed(balloon, gifts[host.state.day % gifts.length]) }]);
  for (const add of [studio, toys, swans, names]) add(host);
  const ice = host.voice('The ice cream man', 214, 214);
  const corn = host.voice('The corn man', 660, 214);
  host.spot('ice', () => between(host.hour, 11, 23) ? 'Ice cream' : null, { x: 214, y: 230 }, () => host.eat('ice', host.state.life.outings.rides % 2 ? 'Orange, or butterscotch? There are only two kinds of people.' : 'In winter it is better. In winter it is yours, and not the sun’s.', ice), 24);
  host.spot('corn', () => between(host.hour, 14, 23) ? 'Hot corn' : null, { x: 660, y: 230 }, () => host.eat('corn', 'Lime? Chilli? Salt? Say yes, it is one word.', corn), 24);
  const couple = new Reunited(host);
  const watch = lampLighting(host);
  return {
    update: () => {
      couple.refresh();
      watch();
    },
    destroy: () => couple.destroy(),
  };
}
