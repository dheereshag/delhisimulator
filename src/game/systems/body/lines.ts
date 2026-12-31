import type { BuildId } from '../../life/body.ts';
import type { FaceId, HairId } from '../../life/look.ts';

/** What he says to himself the morning he sees it. About himself, and never about anybody else's body. */
export const CHANGED: Record<BuildId, readonly string[]> = {
  lean: ['My belt has a new hole. I made it with a compass.', 'The mirror has room for somebody else now.'],
  regular: ['Back to the size the shirt shop calls normal.', 'I look like the photo on my ID again. Same shirt, too.'],
  fit: ['I went up the stairs just now and arrived with breath to spare.', 'There is a line on my stomach. I checked. It isn’t from the bedsheet.'],
  athletic: ['The sleeves are full. For once it isn’t the washing.', 'I opened a jam jar without a speech.'],
  soft: ['The sofa and I have started to agree on things.', 'I sat down and my shirt sat down a moment later.'],
  sturdy: ['I leaned on the scooter and the scooter moved.', 'Sturdy. That is what they say about good tables.'],
  powerful: ['The door handle came off this morning. I only said hello to it.', 'I take up a doorway. It looks good on the doorway too.'],
  big: ['There is more of me. All of it had a nice time.', 'The mirror needed a step back. So I gave it one.'],
};

/** She has said it at every size since he was eleven. */
export const MOTHER = [
  'You have become thin. I can hear it in your voice.',
  'You have become thin. Don’t argue. I saw the photo.',
  'Mrs Rao’s son also moved out, and he also became thin.',
  'I am sending pickles. You have become thin.',
] as const;

export const TIGHT = { title: 'Two shirts no longer close', text: 'The tailor lets clothes out for ₹60. He asks no questions.' };
export const LOOSE = { title: 'The trousers need a hand to stay up', text: 'The tailor takes clothes in for ₹60.' };
export const POPPED = { title: 'A button has left the company', text: 'It crossed two desks and a meeting. Nobody has claimed it.' };

/** Over the washbasin, by day. */
export const MIRROR = [
  'Seven in the morning is a lot to ask of a face.', 'That is me. The left ear confirms it.', 'Good light. Suspiciously good.',
  'I practised a serious look. It asked me what was wrong.', 'Teeth: all present.',
] as const;

/** The same, under one bulb. */
export const MIRROR_AT_NIGHT = [
  'In this light we could be brothers.', 'The bulb is being polite. So am I.', 'Go to bed, says the mirror. It has seen the rest of the day.',
  'Still me. A little further down the page.',
] as const;

export const SHAVED: Record<FaceId, string> = {
  clean: 'Clean. The wind has news for my chin.',
  stubble: 'Trimmed. It says I forgot, on purpose.',
  moustache: 'The moustache stays. We have an understanding.',
  handlebar: 'It took nine minutes. Each side.',
  beard: 'Tidied. Two crumbs and a grain of rice went home.',
  full: 'I left it as it was. It has seniority.',
};

/** The barber, while the cape comes off. */
export const CUT: Record<HairId, string> = {
  crop: '"Short. Now your ears can meet people."',
  side: '"A side part. Your bank will like you."',
  curls: '"I did not do that. I only stopped fighting it."',
  waves: '"Don’t comb it. I mean it."',
  quiff: '"That will hold until Thursday."',
  long: '"Extensions. If anybody asks, you were patient."',
  tied: '"Tied up. Untie it for weddings."',
  receding: '"I gave you your forehead back."',
  bald: '"Half price on shampoo. For life."',
  turban: '"I trimmed underneath. The tying is all yours, and it’s very neat."',
};

export const PLAN_OVER = {
  kept: { title: 'The week is done', text: 'Nothing aches, and stairs have become shorter. Stamina +5.' },
  missed: { title: 'The week is over', text: 'Some of it was even on the plan. Start again whenever you like.' },
};
