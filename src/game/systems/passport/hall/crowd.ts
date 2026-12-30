import { POSE } from '../../../art/landmarks/folk.ts';
import { CHAIRS, place, SEAT, STAND } from '../../../art/passport/plan.ts';
import type { World } from '../../world.ts';
import { Body, passerby } from '../people.ts';

/** Small plays for a room with twenty-four chairs. The letters are people, and the same letter is the same person. */
const PLAYS: readonly (readonly (readonly [who: 0 | 1 | 2, words: string])[])[] = [
  [[0, 'He told me to come on Tuesday.'], [1, 'Which Tuesday?'], [0, 'He only said Tuesday.']],
  [[0, 'Is this seat taken?'], [1, 'It was. He got married.']],
  [[0, 'My photograph was rejected. Too happy.'], [1, 'Mine was rejected. Too much me.']],
  [[0, 'Mama, are we abroad now?'], [1, 'No. We are at Counter A.']],
  [[0, 'I brought four copies.'], [1, 'They want three.'], [0, 'So I eat one?']],
  [[0, 'What is in the box?'], [1, 'All my old forms. They like to see that you have suffered.']],
  [[0, 'In 2011 this fan turned. I was here.'], [1, 'Grandfather, tell it again.']],
  [[0, 'My name has two Ns. They have given me three.'], [1, 'Keep it. Spelling only gets dearer.']],
  [[0, 'Where are you flying?'], [1, 'My sister’s wedding.'], [0, 'When?'], [1, 'Last month.']],
  [[0, 'Somebody has a samosa.'], [1, 'Nobody has a samosa.'], [2, 'It is a small one.']],
  [[0, 'I only want to change my address.'], [1, 'How long have you been here?'], [0, 'You could write this one.']],
  [[0, 'Number 63! Is there a 63?'], [1, 'He went to feed the parking meter.'], [2, 'I am 64. I say he is dead.']],
];
const EVERY = 7.5;
const LINE = 2.6;
const OVATION = 9;
const NAMES = ['Third row', 'Next chair', 'A voice'] as const;
/** Chairs that stay free, by group and seat. */
const FREE: ReadonlySet<string> = new Set(['1.2', '2.0', '6.1', '4.2', '7.0', '3.1']);

/** Everybody who was here before him, and has got used to it. */
export class Crowd {
  private readonly sitting: Body[] = [];
  readonly sneha: Body | null;
  readonly kamla: Body | null;
  private play: { lines: typeof PLAYS[number]; at: number; cast: Body[] } | null = null;
  private wait = 3;
  private clapping = 0;
  private next: number;

  constructor(private readonly world: World) {
    this.next = world.state.day * 5;
    const { state } = world;
    this.sneha = this.sit('sneha', STAND.sneha, 1);
    this.kamla = this.sit('kamla', STAND.kamla, 1);
    CHAIRS.forEach((_, group) => [0, 1, 2].forEach(seat => {
      if (FREE.has(`${group}.${seat}`) || (seat === 1 && (group === STAND.sneha || group === STAND.kamla))) return;
      this.sitting.push(this.sit(passerby(group * 3 + seat + state.day), group, seat));
    }));
  }

  private sit(look: ConstructorParameters<typeof Body>[1], group: number, seat: number): Body {
    const { x, y } = place(CHAIRS[group]);
    return new Body(this.world, look, { x: x + (seat - 1) * SEAT, y: y - 3 }, y + 0.5).pose(POSE.sit);
  }

  update(dt: number): void {
    const { world } = this;
    this.clap(dt);
    if (!world.free || world.state.speech) return;
    if ((this.wait -= dt) > 0) return;
    if (!this.play) this.begin();
    const { play } = this;
    if (!play) return;
    const [who, words] = play.lines[play.at];
    world.shout(words, play.cast[who], NAMES[who], LINE * 1000);
    this.wait = LINE;
    if (++play.at < play.lines.length) return;
    this.play = null;
    this.wait = EVERY;
  }

  /** Somebody with a loud voice is speaking. */
  hush(): void {
    this.play = null;
    this.wait = 5;
  }

  /** The ones nearest to him, so that he can hear it. */
  private begin(): void {
    const { player } = this.world;
    const cast = [...this.sitting].sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y)).slice(0, 3);
    this.play = { lines: PLAYS[this.next++ % PLAYS.length], at: 0, cast };
  }

  applaud(): void {
    this.clapping = OVATION;
  }

  /** On their feet, up and down, and then the chairs again, which are not as hard as before. */
  private clap(dt: number): void {
    if (this.clapping <= 0) return;
    this.clapping -= dt;
    for (const [i, one] of [...this.sitting, this.sneha!, this.kamla!].entries()) {
      one.pose(this.clapping <= 0 ? POSE.sit : (this.clapping * 3 + i / 3) % 1 < 0.5 ? POSE.clap : POSE.cheer);
    }
  }

  destroy(): void {
    for (const one of [...this.sitting, this.sneha, this.kamla]) one?.destroy();
  }
}
