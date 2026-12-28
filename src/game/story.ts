import { Story } from 'inkjs';
import storyJson from '../story/delhi.ink';

const story = new Story(storyJson);

/** Returns the text of a knot in delhi.ink. */
export function line(knot: string): string {
  story.ChoosePathString(knot);
  return (story.Continue() ?? '').trim();
}
