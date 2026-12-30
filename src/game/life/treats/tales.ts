/** Three questions children always ask, and three answers to each. */
export const PARTS = [
  { ask: 'Who is it about?', options: [
    { id: 'elephant', label: 'An elephant who was afraid of stairs', line: 'Once there was an elephant who was afraid of stairs.' },
    { id: 'bus', label: 'A bus that wanted to see the sea', line: 'Once there was a city bus that wanted to see the sea.' },
    { id: 'aunt', label: 'An aunt who could hear lies', line: 'Once there was an aunt who could hear a lie through two walls.' },
  ] },
  { ask: 'And then? What happened?', options: [
    { id: 'moon', label: 'The moon got stuck in a tree', line: 'One night the moon got stuck in a tree, and nobody else was awake.' },
    { id: 'king', label: 'A king lost his spectacles', line: 'Then a king lost his spectacles and signed the wrong war.' },
    { id: 'mango', label: 'All the mangoes went on strike', line: 'Then all the mangoes went on strike, and it was June.' },
  ] },
  { ask: 'How does it end?', options: [
    { id: 'nap', label: 'With a very long nap', line: 'And when it was over, everybody slept for a week, even the clock.' },
    { id: 'feast', label: 'With a feast for the whole street', line: 'And there was a feast, and the whole street came, and nobody washed up alone.' },
    { id: 'secret', label: 'With a secret nobody tells', line: 'And there is one thing nobody was ever told. It is under this slide.' },
  ] },
] as const;

export const TALES = PARTS.reduce((all, { options }) => all * options.length, 1);

/** What small people say about it. The first word that fits. */
const SAID: Record<string, string> = {
  'elephant-moon': 'But he climbed? He climbed the tree? Elephants cannot… oh.', 'bus-mango': 'Did the mangoes take the bus? They should take the bus.', 'aunt-king': 'So she heard it! She heard he could not see!',
  secret: 'Where under the slide? Which side?', feast: 'Was there cake? You did not say if there was cake.', nap: 'Even the clock! Even the CLOCK!',
};
export function reaction([who, what, end]: readonly string[]): string {
  return SAID[`${who}-${what}`] ?? SAID[end];
}
