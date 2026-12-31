import { place, WINDOWS } from '../../../art/passport/plan.ts';
import { complaintFor, settle } from '../../../life/papers/complaints.ts';
import { rupees } from '../../../format.ts';
import { perform, type Line } from '../../office/script.ts';
import type { World } from '../../world.ts';
import type { Body } from '../people.ts';
import type { Crowd } from './crowd.ts';

export interface Cast { tuteja: Body; sahay: Body; crowd: Crowd; /** The room is painted again, with a fan that turns. */ renew: () => void }

/** A week, three sheets of paper and ten rupees later. */
export function reckoning(world: World, { tuteja, sahay, crowd, renew }: Cast): void {
  const him = { at: tuteja, name: 'Mr. S. K. Tuteja' };
  const her = { at: sahay, name: 'Mrs. Sahay' };
  const room = { at: place({ x: 236, y: 180 }), name: 'The whole hall' };
  const paid = complaintFor(world.state, 'permit:b')?.paid ?? 0;
  const confess: Line[] = [
    { text: 'The hall went quiet. In this building that is a kind of alarm.' },
    { text: 'You wrote: who has my file, and since when. Seven words. They were read out upstairs. To me. Standing.', by: him },
    { text: 'They asked me for the answer. I said, I have it. Since always. I have everybody’s. I heard how it sounded.', by: him },
  ];
  const changed: Line[] = [
    { text: 'IT TURNS!', by: room },
    { text: 'The fan had been waiting for a signature since 2009. It was in his drawer. So was mine.' },
    { text: 'I am at Enquiries now. People ask, and I have to know. This morning I helped seventeen of them. One gave me a guava. I wrote a receipt for the guava.', by: him },
    { text: paid ? `Here. ${rupees(paid)}, less nothing. Please sign that I gave it back. I would like to have that on paper.` : 'You never gave me anything. I looked it up. So I would like to give you something. Sit. You are next.', by: him },
  ];
  const close: Line[] = [
    { text: 'Thirty-one years I have kept my door open so that I would hear it, if it ever happened.', by: her },
    { text: 'She shook my hand. Then she went back in, because somebody’s number had come up, and that is how she celebrates.' },
  ];
  const { x, y } = place({ x: 300, y: 158 });
  world.teleport(x, y);
  perform(world, confess, () => {
    renew();
    world.audio.cue('whoosh', { volume: 0.2, rate: 0.5 });
    // She sets out as soon as the fan turns, and he waits for her even if he has skipped everybody else.
    const arrived = new Promise<void>(resolve => sahay.go([place({ x: 500, y: 214 }), place({ x: 422, y: 214 }), place({ x: 422, y: 164 }), place({ x: 322, y: 160 })], resolve));
    perform(world, changed, () => {
      world.apply(state => settle(state, 'permit:b'));
      crowd.applaud();
      world.audio.cue('applause', { volume: 0.25 });
      world.occupy(true);
      void arrived.then(() => perform(world, close, () => farewell(world, sahay)));
    });
  });
}

function farewell(world: World, sahay: Body): void {
  sahay.go([place({ x: 422, y: 164 }), place({ x: 422, y: 214 }), place({ x: 500, y: 214 }), place({ x: 552, y: 170 }), place({ x: WINDOWS.C.x, y: WINDOWS.C.y - 18 })], () => sahay.face('down'));
  world.toast('Ask for your receipt', { text: 'It is painted on the wall now. Counter B is correct for four weeks, and everybody knows who asked.', tone: 'gold', icon: 'papers-stamp' });
}
