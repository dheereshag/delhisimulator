import { applyEffects, type Effects } from '../../../life/effects.ts';
import { note, once } from '../../../life/flights/state.ts';
import { perform } from '../../office/script.ts';
import { says } from '../people.ts';
import type { Aboard, Beat } from './beat.ts';

interface Turn { says: string; options: readonly { label: string; answer: string; effects?: Effects }[] }
/** Without a name it is whoever sits beside him. */
interface Story { id: string; name: string | null; turns: readonly Turn[]; end: string; effects: Effects }

/** Mr Pinto has repaired lifts for thirty-one years. He gets one chapter further every time they meet. */
const STORIES: readonly Story[] = [
  {
    id: 'pinto1', name: null,
    turns: [
      { says: 'First time?', options: [{ label: 'Can you see it?', answer: 'You have read the safety card three times. Nobody has read it since 1994.' }, { label: 'I fly constantly', answer: 'Then you know that this is the tray, and not the window.' }] },
      { says: 'I repair lifts. Thirty-one years. This is the only one that I do not have to look after.', options: [{ label: 'Does it hold?', answer: 'Everything holds, if somebody who is not in a hurry has looked at it that morning.' }, { label: 'What breaks most often?', answer: 'Doors. It is always the doors. People do not want to wait for them.' }] },
    ],
    end: 'That morning I had seen a man with a torch walk round the plane and kick a tyre. I believed in him completely after that.', effects: { fun: 6, xp: { smarts: 5, charm: 3 } },
  },
  {
    id: 'pinto2', name: null,
    turns: [
      { says: 'You again. The tall one with the elbow. I am going to see my granddaughter. She is four, and she only knows me flat, from a screen.', options: [{ label: 'What will you say first?', answer: 'I have practised. “Hello.” It is not much, but I have practised it.' }, { label: 'Are you nervous?', answer: 'I have hung in a shaft on one cable. That was a Tuesday. This is different.' }] },
      { says: 'What if she looks behind me, for the edge of the phone?', options: [{ label: 'Then you go round the back as well', answer: 'Ha. That is good. I will take that.' }, { label: 'She will know your voice', answer: 'My voice. Yes. That has always been in three dimensions.' }] },
    ],
    end: 'At the other end she ran past two hundred people. He forgot the hello.', effects: { fun: 9, hp: 2, xp: { charm: 6 } },
  },
  {
    id: 'farida', name: 'Farida, row 15',
    turns: [
      { says: 'Forgive the feet. She is five, and she has been in the air for longer than she has ever sat still.', options: [{ label: 'They are very small feet', answer: 'They add up.' }, { label: 'Where are you two going?', answer: 'Home. My husband has painted her room. He sends pictures of the paint. It is a very nervous yellow.' }] },
      { says: 'We have lived in two places for three years. On Thursday it stops. I am so happy that I cannot find anything.', options: [{ label: 'What are you looking for?', answer: 'Her other shoe. My ring. The word for this.' }, { label: 'Give me something to hold', answer: 'Hold this. It is a sandwich from Tuesday. No, do not look at it.' }] },
    ],
    end: 'She fell asleep in the middle of a sentence, with the shoe in her hand. I held the sandwich until the sea was over.', effects: { fun: 9, xp: { charm: 7 } },
  },
  {
    id: 'sky', name: null,
    turns: [
      { says: 'Do you know what I like? Nobody can call. There is nothing in the world that I could repair now.', options: [{ label: 'What do you do with that?', answer: 'This. I look at the seat in front of me and I am off duty.' }, { label: 'I miss my phone already', answer: 'Put your thumb on the armrest. My half. It helps.' }] },
    ],
    end: 'We did nothing for an hour, both of us, and very thoroughly.', effects: { fun: 6, energy: 6 },
  },
];

const storyFor = ({ world }: Aboard): Story => STORIES.find(({ id }) => !once(world.state, id)) ?? STORIES[3];

/** Two people who will never meet again, and therefore tell each other everything. */
export class Talk implements Beat {
  private readonly story: Story;
  private over = false;

  constructor(private readonly aboard: Aboard, private readonly done: () => void) {
    this.story = storyFor(aboard);
    this.turn(0);
  }

  private turn(at: number): void {
    if (this.over) return;
    const { aboard: { world, neighbour, child, beside }, story: { turns, name: called } } = this;
    const [who, name] = called ? [child, called] : [neighbour, beside];
    const turn = turns[at];
    if (!turn) return this.end();
    world.menu({ title: turn.says, options: turn.options.map(({ label }, i) => ({ id: String(i), label })) }, choice => {
      const { answer, effects } = turn.options[Number(choice)];
      if (effects) world.apply(state => applyEffects(state, effects));
      perform(world, [says(who, name)(answer)], () => this.turn(at + 1));
    }, { cancel: null, from: { at: who, speaker: name } });
  }

  private end(): void {
    const { aboard: { world }, story: { end, effects, id } } = this;
    perform(world, [{ text: end }], () => {
      world.apply(state => note(applyEffects(state, effects), id));
      this.done();
    });
  }

  destroy(): void {
    this.over = true;
  }
}
