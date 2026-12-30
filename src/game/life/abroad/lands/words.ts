import type { Moment, Word } from '../content.ts';

/** Four moments in which one word does more than a page of a guidebook. */
export const JAPANESE: Readonly<Record<Moment, Word>> = {
  hello: { say: 'Konnichiwa', means: 'Good day', heard: 'The man before me says “Konnichiwa” as he comes in. It is as if he had hung up his coat.' },
  thanks: { say: 'Arigato', means: 'Thank you', heard: '“Arigato,” says a girl to the cashier, then to the machine, then to the door. I write it down.' },
  sorry: { say: 'Sumimasen', means: 'Excuse me, sorry and thank you, all at once', heard: '“Sumimasen” seems to mean excuse me, sorry, thank you and may I get past. One word. At home we use an elbow.' },
  tasty: { say: 'Oishii', means: 'Delicious', heard: 'The lady beside me shuts her eyes and says “Oishii”, to nobody, to the bowl.' },
};
export const SWISS: Readonly<Record<Moment, Word>> = {
  hello: { say: 'Grüezi', means: 'I greet you', heard: 'Everybody says “Grüezi” here. To me, to the dog, to the lift. It is the law, or at least it feels like it.' },
  thanks: { say: 'Merci vilmal', means: 'Many thanks', heard: '“Merci vilmal,” says a man to the bus driver. The bus driver looks as if he had been given flowers.' },
  sorry: { say: 'Exgüsi', means: 'Excuse me', heard: 'Somebody says “Exgüsi” and squeezes past me, although there was room for a cow.' },
  tasty: { say: 'En Guete', means: 'Enjoy your meal', heard: '“En Guete!” says the whole table, one after the other. Nobody lifts a fork before the last one.' },
};
export const SINGLISH: Readonly<Record<Moment, Word>> = {
  hello: { say: 'Eaten already?', means: 'Hello', heard: '“Eaten already?” an old man asks me. I begin to tell him what. He only meant hello.' },
  thanks: { say: 'Thanks ah', means: 'Thank you', heard: '“Thanks ah,” says everybody. The “ah” is free of charge, and it takes the edge off.' },
  sorry: { say: 'Paiseh', means: 'I am embarrassed', heard: 'A man takes the last stool and says “Paiseh”. It means that he knows. He keeps the stool.' },
  tasty: { say: 'Shiok', means: 'So good that it is almost too much', heard: 'A boy puts down his spoon, looks at the ceiling and says “Shiok”. I know that ceiling.' },
};
export const ARABIC: Readonly<Record<Moment, Word>> = {
  hello: { say: 'Marhaba', means: 'Hello, and welcome', heard: '“Marhaba!” calls the spice man to everybody who passes. Each time as if they had been away for years.' },
  thanks: { say: 'Shukran', means: 'Thank you', heard: '“Shukran,” says the boatman, for one coin, with his hand on his heart. I shall pay with my hand on my heart too.' },
  sorry: { say: 'Lau samaht', means: 'If you permit', heard: '“Lau samaht,” says a porter with a fridge on his back. If you permit! I permit it at once.' },
  tasty: { say: 'Tayyib', means: 'Good, in every sense', heard: 'He bites into the bread, nods and says “Tayyib”. The bread seems to have known.' },
};
export const LONDONISH: Readonly<Record<Moment, Word>> = {
  hello: { say: 'You all right?', means: 'Hello. It is not a question', heard: '“You all right?” a man asks. I tell him about my knee. He is very brave about it.' },
  thanks: { say: 'Cheers', means: 'Thank you, goodbye, and good luck', heard: 'Somebody holds a door. “Cheers.” Somebody pays. “Cheers.” Nobody has a drink in his hand.' },
  sorry: { say: 'Sorry', means: 'Seven different things', heard: 'I step on a man’s foot. “Sorry,” he says. HE says it. I need to sit down.' },
  tasty: { say: 'Not bad', means: 'The best I have ever had', heard: '“Not bad,” says a woman with her eyes shut, and orders another one for the train.' },
};
