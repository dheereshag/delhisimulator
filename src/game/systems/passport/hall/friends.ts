import { POSE } from '../../../art/landmarks/folk.ts';
import { place, STAND } from '../../../art/passport/plan.ts';
import { happened, met, meet, papersOf, remember, type PersonId } from '../../../life/papers.ts';
import { applyEffects } from '../../../life/effects.ts';
import { stiffen } from '../../../life/rate.ts';
import { helpArrives } from '../../../life/papers/visit.ts';
import { advanceMinutes } from '../../../simulation.ts';
import { perform, type Line } from '../../office/script.ts';
import type { Spot, World } from '../../world.ts';
import { Body } from '../people.ts';
import type { Crowd } from './crowd.ts';

/** What Grover Uncle says about each line of a slip. He has written some of these slips himself. */
const ADVICE: Record<string, string> = {
  'Proof of identity': 'Identity is the card. It lies at the bottom of whatever you never open. A trunk, usually.',
  'Proof of date of birth': 'Date of birth: ask your mother for the school certificate, or the records window outside. The window is nearer. Your mother is nicer.',
  'Proof of present address': 'Address: a rent agreement, or the bank’s passbook. Landladies fear paper. Repair something for her first.',
  'Two photographs, ears visible': 'Photographs, outside, at Always Right. He is right about ears.',
  'Photocopies of everything': 'Copies come last. Always last. Whatever you get after them, copy again.',
  'Photocopies of the new paper as well': 'You got a new paper after the copies. Now there is a paper without a twin. They cannot bear it.',
  'Two papers with the same name on them': 'Read your own name on every page, slowly, as if it belonged to somebody you do not like. One of them is spelt wrong. The bank, I would bet. Ask them again.',
};

/** What she says when she has seen him before, outside in the line. */
const AGAIN = {
  sneha: 'You held my place outside. I told the copier about you.',
  kamla: 'It is you, from the line. I let nobody in front of you afterwards. They were quite afraid.',
} as const;

/** People who are going somewhere too. */
export class Friends {
  private readonly spots: Spot[] = [];
  private readonly grover: Body | null;

  constructor(private readonly world: World, private readonly crowd: Crowd) {
    this.grover = helpArrives(world.state) ? new Body(world, 'grover', place(STAND.grover)).pose(POSE.sit) : null;
    this.add('sneha', crowd.sneha!, 'Sneha', 'the student', () => this.sneha());
    this.add('kamla', crowd.kamla!, 'Kamla', 'the old woman', () => this.kamla());
    if (this.grover) this.add('grover', this.grover, 'Grover Uncle', 'Grover Uncle', () => this.advise());
  }

  private add(id: PersonId, body: Body, speaker: string, who: string, use: () => void): void {
    this.spots.push(this.world.addSpot({ id: `permit:${id}`, at: { x: body.x, y: body.y + 6 }, radius: 17, prompt: `Talk to ${who}`, speaker, use }));
  }

  /** Knowing somebody from the line is not the same as having sat down next to her. */
  private helped(id: 'sneha' | 'kamla'): boolean {
    return happened(this.world.state, 'sat:' + id);
  }

  private greeting(id: 'sneha' | 'kamla', by: Line['by']): Line[] {
    return met(this.world.state, id) ? [{ text: AGAIN[id], by }] : [];
  }

  private sneha(): void {
    const { world } = this;
    const by = { at: this.crowd.sneha!, name: 'Sneha' };
    if (this.helped('sneha')) return world.shout(['Tokyo, robotics, two years. I say it to the wall at night so that it knows.', 'If I get it, I will wave at you from a window. You will not see it. Wave anyway.'][world.state.day % 2], by.at, by.name, 4200);
    perform(world, [
      ...this.greeting('sneha', by),
      { text: 'Fourth attempt. First my photo smiled. Then my signature had grown. Then I had everything, and it was a holiday.', by },
      { text: 'I have a place at a university in Tokyo. They have started to send me postcards of my own empty chair.', by },
    ], () => world.menu({
      title: 'Page two. “Name of father’s mother’s place of birth, if different.” Different from what?',
      options: [
        { id: 'read', label: 'Go through the whole form with her · 10 min', icon: 'papers-letter' },
        { id: 'joke', label: 'Different from everybody else’s, presumably', icon: 'next' },
      ],
    }, id => id === 'read' ? this.help('sneha', by, 'We found it on page three. The question is about the house. It is always about a house.') : world.shout('I wrote exactly that the first time. It counted as a joke. There is a box for those.', by.at, by.name, 4000), { from: { at: by.at, speaker: by.name } }));
  }

  private kamla(): void {
    const { world } = this;
    const by = { at: this.crowd.kamla!, name: 'Kamla' };
    if (this.helped('kamla')) return world.shout(['They say you can see clouds from above. I have only ever told them what I think from below.', 'Will you be on the plane? Sit near me. I will bring food for the driver as well.'][world.state.day % 2], by.at, by.name, 4400);
    perform(world, [
      ...this.greeting('kamla', by),
      { text: 'Seventy-one years, and nobody ever asked me to prove that I was born. I did it so quietly.', by },
      { text: 'My granddaughter is in Tokyo. She has had a baby. The baby does not know that there is a me.', by },
    ], () => world.menu({
      title: 'Son, what does the board say? I left my good glasses at home so that nobody steals them.',
      options: [
        { id: 'sit', label: 'Sit with her and read out the numbers · 10 min', icon: 'papers-chair' },
        { id: 'tell', label: 'Tell her the number', icon: 'next' },
      ],
    }, id => id === 'sit' ? this.help('kamla', by, 'She held on to my sleeve at every number, as if one of them could take off without her.') : world.shout('And what comes after that? And after that? You are right. One at a time.', by.at, by.name, 3800), { from: { at: by.at, speaker: by.name } }));
  }

  private help(id: 'sneha' | 'kamla', by: Line['by'], thought: string): void {
    const { world } = this;
    world.pass(state => applyEffects(stiffen(remember(meet(advanceMinutes(state, 10), id), 'sat:' + id), 1), { fun: 6, xp: { charm: 10 } }), () => {
      perform(world, [{ text: thought }, { text: id === 'kamla' ? 'Good boy. Somebody has ironed you well.' : 'If they ever let me out of this country, I owe you a robot.', by }], () =>
        world.toast(id === 'kamla' ? 'Kamla, first flight' : 'Sneha, fourth attempt', { text: 'You keep meeting people who are going to the same place.', tone: 'gold', icon: 'papers-passport' }));
    });
  }

  private advise(): void {
    const { world } = this;
    const by = { at: this.grover!, name: 'Grover Uncle' };
    const { slip } = papersOf(world.state);
    const first = !met(world.state, 'grover');
    const lines: Line[] = [
      ...(first ? [{ text: 'Thirty-four years behind Counter B. Now I sit in front of it. The chairs are harder, and the people are better.', by }] : []),
      ...(slip.length ? slip.slice(0, 3).map(gap => ({ text: ADVICE[gap] ?? gap, by })) : [{ text: 'Your folder looks good. If he starts to talk about his children, say nothing. He cannot stand it. I trained him.', by }]),
    ];
    perform(world, lines, () => { if (first) world.apply(state => applyEffects(meet(state, 'grover'), { fun: 5 })); });
  }

  destroy(): void {
    for (const spot of this.spots) this.world.removeSpot(spot);
    this.grover?.destroy();
  }
}
