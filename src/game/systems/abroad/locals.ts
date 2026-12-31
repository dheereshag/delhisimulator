import { chaptersHeard, CONTENT, hearChapter, isFriend, isOpen, nextChapter } from '../../life/abroad.ts';
import type { Local } from '../../life/abroad/content.ts';
import { applyEffects } from '../../life/effects.ts';
import { carries, takeOut } from '../../life/journey.ts';
import { doneToday, enjoy } from '../../life/outings/days.ts';
import type { Voice } from '../trips/teller.ts';
import type { Guest } from './guest.ts';

const SWEETS = 'sweets';

/** Talks to whoever lives there. Every story takes more than one visit. */
export function furnishLocals(guest: Guest): void {
  for (const who of CONTENT[guest.land].people) {
    guest.picture.spot({
      id: 'abroad-' + who.id, at: { x: who.at[0], y: who.at[1] + 6 }, radius: 24, speaker: who.name, use: () => meet(guest, who),
      prompt: () => isOpen(who.hours, guest.state) ? `${chaptersHeard(guest.state, who) ? 'Talk to' : 'Say hello to'} ${chaptersHeard(guest.state, who) ? who.name : who.uncle ? 'the uncle from home' : 'somebody'}` : null,
    });
  }
}

function meet(guest: Guest, who: Local): void {
  const from = guest.voice(chaptersHeard(guest.state, who) ? who.name : 'Somebody', who.at);
  const talk = (): void => tell(guest, who, guest.voice(who.name, who.at));
  if (!who.uncle && chaptersHeard(guest.state, who) && carries(guest.state, SWEETS)) {
    return guest.menu(who.name, [
      { id: 'talk', label: 'Talk', run: talk },
      { id: 'sweets', label: 'Give the box of sweets from home', icon: 'ab-present', run: () => sweets(guest, who, from) },
    ], from);
  }
  if (who.uncle) return talk();
  guest.word(from, ['hello', 'sorry'], talk);
}

function tell(guest: Guest, who: Local, from: Voice): void {
  const { world } = guest;
  const next = nextChapter(guest.state, guest.land, who);
  if (next && 'hint' in next) return guest.teller.tell([next.hint], from, () => {});
  if (!next) return small(guest, who, from);
  const { chapter } = next;
  guest.teller.tell(chapter.say, from, () => {
    world.apply(state => hearChapter(state, who, chapter));
    world.audio.cue('quest', { volume: 0.1 });
    const friend = isFriend(world.state, who);
    world.toast(chapter.title, { icon: friend ? 'heart' : 'ab-guide', tone: 'gold', text: friend && who.letters ? `${who.name} has written down my address.` : who.name });
  });
}

function small(guest: Guest, who: Local, from: Voice): void {
  const { state } = guest;
  const id = 'abroad:small:' + who.id;
  const line = who.small[(state.day + Number(doneToday(state, id))) % who.small.length];
  guest.world.apply(s => enjoy(s, id, { fun: 4, xp: { charm: 3 } }));
  guest.teller.tell([line], from, () => {});
}

function sweets(guest: Guest, who: Local, from: Voice): void {
  const { world } = guest;
  world.apply(state => applyEffects(takeOut(state, SWEETS), { fun: 12, xp: { charm: 16 } }));
  world.audio.cue('applause', { volume: 0.08 });
  guest.teller.tell([
    'For me? All the way from your home? … Now I have to sit down.',
    { me: 'They are very sweet.' },
    { '*': `${who.name} eats one, with eyes shut, and says nothing. Then the lid goes on, and the box goes under one arm, and there it stays.` },
    'So this is what it tastes of, where you come from. I had wondered.',
  ], from, () => world.toast('A box of sweets, given away', { icon: 'heart', tone: 'gold', text: `${who.name} will not forget it.` }));
}
