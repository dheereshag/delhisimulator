import type { MorningId } from '../../../life/lane.ts';

/** What Kanta sends word of, once he is one of theirs. */
export const NEWS: Record<MorningId, string> = {
  gate: 'Somebody has parked across your gate.', facing: 'Two scooters are face to face by the parlour.', locked: 'Ashok and Alok have locked handlebars. The scooters, I mean.',
  tanker: 'The water tanker is at the front, and so is everybody.', pipe: 'The pipe has burst by the iron stairs.', cricket: 'There is a match on in the square.',
  drain: 'The new ball is in the drain. They will ask you.', tent: 'They are putting a wedding roof up over the square.', cook: 'The wedding cook has a fire going in the middle of everything.',
  cement: 'Alok has laid cement by the tailor. Do not touch it. Do not look at it.', cow: 'A cow is lying down by the phone shop.', buffalo: 'Curly has come out backwards.',
  cylinder: 'The gas man is rolling a cylinder up the lane.', wires: 'A wire is down after the storm. Wait for Om Prakash.', flood: 'It is over the knees by the tap. I have laid bricks.',
  sewer: 'The crew has the drain open by the turning. One board.', handcart: 'A cart and the rickshaw have met at the turning. Nobody is reversing.',
  sari: 'Silk drying at face height, by the parlour.', pups: 'You have puppies on your scooter.', cot: 'Lovely has bought a bed. It has to go up the stairs.', school: 'All of them are late for school at once.',
  ticket: 'Harbans has put his cap on. Have your ticket ready.', fog: 'You cannot see your hand. Go by ear.', pump: 'Alok is mending the pump by the barber.', nothing: 'Nothing in the way today. I have looked twice.',
};
