import '../goals/goals.css';
import { LEARNT_BY, SKILL_ICONS, SKILL_IDS, towards, worthOf } from '../../game/life/quests/skills.ts';
import { level, MAX_LEVEL, SKILLS, type SkillId } from '../../game/life/skills.ts';
import type { SimState } from '../../game/types.ts';
import { el, icon } from '../dom.ts';
import type { PhoneApp } from './app.ts';

const COLORS: Record<SkillId, string> = { riding: '#c7792a', fitness: '#c5483a', cooking: '#8a7a22', charm: '#b3487a', smarts: '#2f6fa0' };

/** Nine steps between the first level and the last. */
function steps(now: number, share: number): HTMLElement {
  const row = el('div', 'goal-skill-steps', ...Array.from({ length: MAX_LEVEL - 1 }, (_, i) => {
    const step = el('i');
    step.style.setProperty('--part', `${Math.round(100 * (i < now - 1 ? 1 : i === now - 1 ? share : 0))}%`);
    return step;
  }));
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `Level ${now} of ${MAX_LEVEL}`);
  return row;
}

function skill(state: SimState, id: SkillId): HTMLElement {
  const now = level(state, id);
  const { share, missing } = towards(state, id);
  const line = el('section', 'goal-skill', el('span', 'goal-skill-level', String(now)),
    el('div', '', el('div', 'flex items-center gap-1.5', icon(SKILL_ICONS[id], 'size-5'), el('b', 'text-sm', SKILLS[id].label)), steps(now, share),
      now > 1 && el('div', 'truncate', `Now: ${worthOf(id, now)}`), now < MAX_LEVEL ? el('div', 'truncate', el('b', '', `${missing} to level ${now + 1}: `), worthOf(id, now + 1)) : el('div', '', 'There is nothing left to teach you. Teach somebody.'),
      el('div', 'truncate text-ink/75', LEARNT_BY[id])));
  line.style.setProperty('--skill', COLORS[id]);
  return line;
}

export const skillsApp: PhoneApp = {
  id: 'skills', name: 'Skills', icon: 'q-skills', color: '#dcd0ea',
  render: ({ state }) => el('div', 'px-3 pb-3', ...SKILL_IDS.map(id => skill(state, id)), el('p', 'goal-note pt-2', 'Everything is learnt a quarter faster in good spirits.')),
};
