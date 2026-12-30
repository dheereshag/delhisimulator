import type { SimState } from '../../types.ts';
import type { Point, World } from '../world.ts';

/** One line of a scene. Without a speaker it is his own thought. */
export interface Line { text: string; by?: { at: Point; name: string } }

const pause = (text: string): number => Math.min(5200, 1300 + text.length * 42);

/** Both keys that mean "go on". */
const GO_ON = ['keydown-E', 'keydown-ENTER'] as const;

/** Listens until the returned function is called. */
export function onGoOn(world: World, press: (event: KeyboardEvent) => void): () => void {
  const { keyboard } = world.scene.input;
  for (const key of GO_ON) keyboard?.on(key, press);
  return () => { for (const key of GO_ON) keyboard?.off(key, press); };
}

/** People saying things one after another. He stands still, and E hurries them along. */
export function perform(world: World, lines: readonly Line[], then: () => void): void {
  const { time } = world.scene;
  let at = -1;
  let timer: Phaser.Time.TimerEvent | null = null;
  let deaf = (): void => {};
  world.occupy(true);
  // The key that ends the last line must not also answer the question that follows.
  const end = (): void => {
    deaf();
    time.delayedCall(150, () => {
      world.occupy(false);
      then();
    });
  };
  const next = (): void => {
    timer?.remove();
    const line = lines[++at];
    if (!line) return end();
    if (line.by) world.shout(line.text, line.by.at, line.by.name, pause(line.text));
    else world.speak(line.text, pause(line.text));
    timer = time.delayedCall(pause(line.text), next);
  };
  const hurry = ({ repeat }: KeyboardEvent): void => {
    if (!repeat) next();
  };
  // The key that started the scene must not skip its first line.
  time.delayedCall(250, () => { if (at < lines.length) deaf = onGoOn(world, hurry); });
  next();
}

/** Time goes by in the dark. He stands still for it, so that E does not start something else. */
export function pass(world: World, change: (state: SimState) => SimState, then: () => void): void {
  world.occupy(true);
  world.pass(change, () => {
    world.occupy(false);
    then();
  });
}
