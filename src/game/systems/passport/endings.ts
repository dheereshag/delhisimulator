import type { OfficeId } from '../../life/papers/offices.ts';

/** Some things are only said to somebody who had paid, and some only to somebody who had not. */
type Said = readonly [who: 'him' | 'me', words: string, when?: 'paid' | 'refused'];

/** How each of them says sorry, when three sheets of paper and ten rupees have asked him to. Counter B has a scene of its own. */
export const ENDINGS: Record<OfficeId, readonly Said[]> = {
  'permit:records': [
    ['him', 'You are the one who asked who has the key. Since when.'],
    ['him', 'I had to answer in writing. I wrote: me. Since always. It is in my shoe.'],
    ['me', 'We both looked at the shoe.'],
    ['him', 'Thirty people came for a birth certificate this morning. Do you know they say thank you? Nobody told me about that part.'],
  ],
  'permit:tout': [
    ['him', 'They gave me a warning. A printed one, with a number. I have never had a number.'],
    ['him', 'Also they asked whether I know how the lines work. I said better than the building does. So on Mondays I now stand inside. In a vest.'],
    ['me', 'The vest says May I help you. For once somebody means it and is also Sunny.'],
  ],
  'permit:copies': [
    ['him', 'An inspector came to look at the other paper. He held it to the light. He held the ordinary one to the light. He bought a samosa.'],
    ['him', 'It is the same paper. It was always the same paper. My cousin is very upset about how well I told it.'],
    ['me', 'New sign on the kiosk: One paper. One price. Always Right, Mostly.'],
  ],
  'permit:b': [],
  'permit:corridor': [
    ['him', 'I am told you described me. A man with an empty file. My wife read it out at dinner.'],
    ['him', 'Madam came out of her office. She opened my file. She asked where the papers were. In sixteen years nobody had opened it.'],
    ['me', 'He has papers in it now. She gave him forty to carry. He walks differently.'],
  ],
  'police:visit': [
    ['him', 'The station called me in about petrol. They showed me a form for petrol. There is a form for petrol!'],
    ['him', 'Eleven years I have been asking gates for it. Eleven years. Please, take this back, and do not be polite about it.', 'paid'],
    ['him', 'Eleven years I have been asking gates for it. Yours was the first gate that wrote back.', 'refused'],
    ['me', 'He had brought sweets for aunty. She checked the box for a hidden form.'],
  ],
  'police:records': [
    ['him', 'A letter came. Who has the file, and since when. I looked up. I had a file in each hand.'],
    ['him', 'They have sent me a shelf. A real one, with letters on it. I put you under A. I found four people there whom I had thought lost.'],
    ['me', 'He showed me the letter M. He was moved by it. So was I, a little.'],
  ],
};
