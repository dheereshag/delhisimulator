import { patchStay } from '../../life/abroad.ts';
import { officeRings } from '../../life/abroad/home.ts';
import { applyEffects } from '../../life/effects.ts';
import { hasSim } from '../../life/flights.ts';
import type { Beat } from '../../life/outings/letter.ts';
import { advanceMinutes } from '../../simulation.ts';
import { pass } from '../trips/pass.ts';
import type { Guest } from './guest.ts';

const OPENING: readonly Beat[] = [
  'I know that you are on leave. I would never disturb you on leave. Are you near a computer?',
  { me: 'I am near a mountain of other things.' },
  'It is only the file. The one called “final”. There are four of them, and one is called “final_really”.',
];

/** On one working day of the trip somebody in Delhi cannot find a file. */
export function officeCall(guest: Guest): void {
  const { world, country, state } = guest;
  if (!hasSim(state) || !state.career.company || !officeRings(state, country)) return;
  world.apply(s => patchStay(s, { office: true }));
  world.audio.cue('phone', { volume: 0.12 });
  const from = { name: 'The office', at: world.player };
  guest.teller.tell(OPENING, from, () => guest.menu('They are waiting, and you can hear them doing it', [
    { id: 'tell', label: '“It is final_really. It is always final_really”', run: () => guest.teller.tell(['… It is. How did you know? Enjoy your leave. We have not called.'], from, () => world.apply(s => applyEffects(s, { fun: 4, friends: { boss: 4 } }))) },
    { id: 'help', label: 'Sit down for an hour and mend it · 60 min', run: () => pass(world, s => applyEffects(advanceMinutes(s, 60), { fun: -6, friends: { boss: 14 }, xp: { smarts: 10 } }), () => guest.say('An hour on a kerb, abroad, mending a table. He said “you are a star”. There are stars here too. I have not looked at them yet.')) },
    { id: 'leave', label: '“I cannot hear you. It is the time zones”', run: () => {
      world.apply(s => applyEffects(s, { fun: 8, friends: { boss: -6 } }));
      guest.say('I have put it back into my pocket. It rang once more, for form’s sake.');
    } },
  ], from, null));
}
