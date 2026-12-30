import type { LocalId } from '../../../life/outings/letter.ts';
import { chapterFor, hear, letterStep, LOCALS, SMALL_TALK } from '../../../life/outings/letter.ts';
import { shareDay } from '../../../life/outings/company.ts';
import { doneToday } from '../../../life/outings/days.ts';
import { TRIPS } from '../../../life/outings/places.ts';
import { buyPostcard, canPost, hasPostcard, POSTCARD, postToMaa } from '../../../life/outings/wares.ts';
import { present } from '../troupe.ts';
import { SEATS } from '../ground.ts';
import type { Choice, Host } from '../host.ts';
import type { Point } from '../../world.ts';

const RACKS: Readonly<Record<Host['place'], Point>> = {
  chandni: { x: 116, y: 178 }, indiagate: { x: 166, y: 224 }, cp: { x: 196, y: 218 }, hauzkhas: { x: 192, y: 220 }, dillihaat: { x: 206, y: 212 },
};

/** Views to buy, and a red box to put them into. */
export function cardRack(host: Host): void {
  const { place, world } = host;
  const buy: Choice = {
    id: 'buy', icon: 'postcard', label: `“${TRIPS[place].postcard}” · ₹${POSTCARD}`, disabled: !host.canPay(POSTCARD), run: () => {
      world.apply(state => buyPostcard(state, place));
      world.audio.cue('coin');
      world.toast('A postcard', { icon: 'postcard', text: 'They come in pairs: one to keep, one to send.' });
      open();
    },
  };
  const send: Choice = {
    id: 'send', icon: 'postcard', label: 'Post one to Mum · ₹10 · 5 min', run: () => {
      world.audio.cue('stamp');
      host.deed({ id: 'post:' + place, minutes: 5, effects: { fun: 8 } }, 'I wrote that I am well, that I am eating, and that I am wearing a scarf. Two of these are true.');
      world.apply(state => postToMaa(state, place));
    },
  };
  function open(): void {
    const { state } = host;
    const choices = [...(hasPostcard(state, place) ? [] : [{ ...buy, disabled: !host.canPay(POSTCARD) }]), ...(canPost(state, place) ? [send] : [])];
    if (!choices.length) return world.speak('I have this one, and so does Mum. The rack has nothing left to say to me.');
    host.menu('Views of the place I am standing in. In all of them the weather is better.', choices);
  }
  host.spot('cards', 'Postcards', RACKS[place], open, 20);
}

/** Sit, look, and let twenty minutes go by without doing anything about it. */
export function seats(host: Host): void {
  for (const [i, { x, y, view }] of SEATS[host.place].entries()) {
    const deed = { id: 'seat:' + host.place, minutes: 20, effects: { fun: 8, energy: 5, hp: 2 } };
    host.spot('seat-' + i, () => `Sit and look · 20 min${doneToday(host.state, deed.id) ? '' : ' · +8 fun'}`, { x, y: y + 8 }, () => host.deed(deed, view, () => {
      if (!host.friend) return;
      host.world.scene.time.delayedCall(2600, () => {
        host.friend?.comment();
        host.world.apply(shareDay);
      });
    }), 20);
  }
}

/** The one person here who will know his name one day. */
export function localPerson(host: Host, id: LocalId, group: string, at: Point, more: () => readonly Choice[] = () => []): void {
  const { world } = host;
  const { name } = LOCALS[id];
  const voice = host.voice(name, at.x, at.y);
  const listen = (): void => {
    const chapter = chapterFor(host.state, id);
    if (!chapter) {
      const lines = SMALL_TALK[id];
      return world.shout(lines[(host.state.day + letterStep(host.state)) % lines.length], voice.at, name, 5200);
    }
    host.teller.tell(chapter.say, voice, () => {
      world.apply(state => hear(state, id));
      world.toast(chapter.title, { icon: chapter.step ? 'postcard' : 'message', tone: chapter.step ? 'gold' : 'good', text: chapter.next ?? `${name} told you something. +${chapter.step ? 14 : 8} fun` });
    });
  };
  const here = (): boolean => present(host.place, group, host.state.day, host.hour, host.site.street.sky.rain);
  host.spot(id, () => here() ? `${chapterFor(host.state, id) ? 'Listen to' : 'Talk to'} ${name}` : null, { x: at.x, y: at.y + 6 }, () => {
    const extra = more();
    if (!extra.length) return listen();
    host.menu('What will it be?', [{ id: 'listen', icon: 'message', label: chapterFor(host.state, id) ? 'Listen' : 'How are things?', run: listen }, ...extra], voice);
  }, 24);
}

