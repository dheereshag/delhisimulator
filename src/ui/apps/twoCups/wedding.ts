import { rupees } from '../../../game/format.ts';
import { weekday } from '../../../game/calendar.ts';
import { figureOf } from '../../../game/life/body.ts';
import { weddingPhoto } from '../../../game/art/dating/photograph.ts';
import { FRIENDS, type FriendId } from '../../../game/life/social.ts';
import { womanOf } from '../../../game/life/dating/people.ts';
import { datingOf, type Wedding } from '../../../game/life/dating/state.ts';
import { abroadOn, cannotInvite, groomIn, jobOf, jobsFor, LONGEST, mayHelp, NOTICE, SIZES, weddingDay, type Size } from '../../../game/life/dating/wedding.ts';
import { spotOf } from '../../../game/life/stories/spots.ts';
import { formatClock } from '../../../game/simulation.ts';
import { el } from '../../dom.ts';
import { sprite } from '../../home/picture.ts';
import { choice, press, type Context } from './parts.ts';

function days({ state, run }: Context, wedding: Wedding): HTMLElement {
  const pick = el('select', '');
  pick.dataset.key = 'day';
  for (let day = state.day + NOTICE; day <= state.day + LONGEST; day++) {
    const away = abroadOn(state, day);
    const option = el('option', '', `${weekday(day)}, in ${day - state.day} days${away ? ' · you are abroad' : ''}`);
    option.value = String(day);
    option.disabled = away;
    option.selected = day === weddingDay(state, wedding);
    pick.append(option);
  }
  pick.addEventListener('change', () => run('dating:day', pick.value));
  return el('label', 'cups-job', 'The day', pick);
}

function jobs({ state, run }: Context, wedding: Wedding): HTMLElement[] {
  return jobsFor(wedding.size).map(id => {
    const pick = el('select', '', el('option', '', 'Nobody yet'));
    pick.dataset.key = 'job:' + id;
    for (const friend of mayHelp(state, id, wedding.who)) {
      const option = el('option', '', FRIENDS[friend]);
      option.value = friend;
      option.selected = wedding.jobs[id] === friend;
      pick.append(option);
    }
    pick.disabled = !!wedding.paid;
    pick.addEventListener('change', () => run('dating:job', `${id}|${pick.value}`));
    return el('label', 'cups-job', jobOf(id).name, pick);
  });
}

const where = ({ size, day }: Wedding): string => `${weekday(day)}, day ${day}, at ${formatClock(SIZES[size].hour * 60)}, ${spotOf(SIZES[size].at).name}`;

function planning(context: Context, wedding: Wedding): HTMLElement[] {
  const { state, run } = context;
  const why = cannotInvite(state);
  const { half } = SIZES[wedding.size];
  if (wedding.paid) return [
    el('h2', '', `${womanOf(wedding.who).name} and you`), el('p', 'cups-plan', `The cards are out. ${where(wedding)}.`),
    el('h3', '', 'Who does what'), ...jobsFor(wedding.size).map(id => el('div', 'cups-job', jobOf(id).name, el('b', '', FRIENDS[wedding.jobs[id] as FriendId] ?? ''))),
  ];
  return [
    el('h2', '', `${womanOf(wedding.who).name} and you`), el('p', '', 'She pays the other half. No size is better than another, and she has said so twice.'),
    ...(Object.keys(SIZES) as Size[]).map(size => {
      const button = choice(size === 'court' ? 'dt-cups' : size === 'garden' ? 'dt-stars' : 'fest-drum', `${SIZES[size].name} · ${rupees(SIZES[size].half)}`, SIZES[size].about, () => run('dating:size', size));
      if (size === wedding.size) button.style.background = '#cfdfe4';
      button.ariaPressed = String(size === wedding.size);
      return button;
    }),
    days(context, wedding), el('h3', '', 'Who does what'), ...jobs(context, wedding),
    press('cups-main', () => run('dating:invite'), [why ?? `Send the cards · ${rupees(half)}`], !!why),
  ];
}

export function weddingPage(context: Context): HTMLElement[] {
  const { state } = context;
  const { wedding, married } = datingOf(state);
  if (wedding) return planning(context, wedding);
  if (!married) return [];
  const { who, size, day } = married;
  return [
    el('h2', '', `${womanOf(who).name} and you`),
    sprite(`wedding-${who}-${size}`, () => weddingPhoto(who, { ...figureOf(state), outfit: groomIn(state) }, SIZES[size as Size].set, day), 1.5),
    el('p', '', `${weekday(day)}, day ${day}. ${SIZES[size as Size].name}.`), el('p', '', `“${womanOf(who).vow}”`),
  ];
}
