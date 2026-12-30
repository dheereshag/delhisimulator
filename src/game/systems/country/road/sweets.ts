import { applyEffects } from '../../../life/effects.ts';
import { did, everDid } from '../../../life/farm.ts';
import { roadPast, takeSweets } from '../../../life/farm/road.ts';
import type { Figure } from '../figure.ts';
import { Matter, type Land } from '../land.ts';

/** Tony, who has a box, and would like to talk about nothing. */
export class Sweets extends Matter {
  constructor(land: Land) {
    super(land);
    this.talk.offer(
      { who: 'tony', first: true, icon: 'cash', label: 'The box he is holding out', says: 'You are the one with the photographs. I like photographs. I also like people who enjoy a quiet life. Sweet?', when: state => roadPast(state, 'board') && !roadPast(state, 'wait') && !everDid(state, 'sweets'), run: by => this.sweets(by) },
    );
  }

  private sweets(by: Figure): void {
    this.talk.ask(by, 'One box, no reason. Two kilos. From the good shop. You could stop taking pictures for a week. For your health.', [
      { id: 'cash', label: 'Take the box · the case sleeps for 7 days · +6 fun' },
      { id: 'gift', label: 'Carry it straight to the school · +10 fun' },
      { id: 'no', label: 'I have already eaten' },
    ], id => {
      this.world.apply(state => did(state, 'sweets'));
      if (id === 'cash') {
        this.world.apply(takeSweets);
        return this.talk.say(by, 'You see? A reasonable man. We could have built such roads together.');
      }
      this.world.apply(state => applyEffects(state, { fun: id === 'gift' ? 10 : 2, xp: { charm: id === 'gift' ? 8 : 2 } }));
      this.talk.say(by, id === 'gift' ? 'To the school? All of it? They are children. They will only remember who brought it.' : 'So young, and already full. We will see.');
    }, null);
  }
}
