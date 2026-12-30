import { dayOf } from '../../life/encounters.ts';
import type { SimState } from '../../types.ts';
import type { Scenes } from './scene.ts';
import { warm } from './scene.ts';
import type { Stage } from './stage.ts';

const ended = (event: string) => (state: SimState): boolean => dayOf(state, event) > 0;
const vanish = (thing: string) => ({ things }: Stage): void => { things[thing].setVisible(false); };
/** Whoever has suddenly remembered something elsewhere. */
const slipAway = (who: string) => (stage: Stage): void => stage.people[who].walk(stage.place({ x: 330, y: -6 }), 74);

const cart = { art: 'snackCart', x: 0, y: 0, solid: true, glow: 0.7 } as const;
const seller = { look: 'porter', x: -34, y: 2, name: 'Peanut seller' } as const;

/** Small money, lost money, and money that somebody would like him to send. */
export const money: Scenes = {
  toffees: {
    people: { seller }, things: { cart },
    hail: ['seller', 'Hot peanuts. I have everything except change.'],
    talk: ['seller', 'Buy peanuts'],
    asks: 'Twenty rupees, and your change is four toffees. Better than money. A toffee never loses value.',
    endings: {
      kept: { label: 'Take the toffees', icon: 'gig-toffee', cost: { cash: -20 }, brings: { hp: 3, fun: 3 }, says: [['seller', 'A man of the modern economy.'], ['', 'My savings are now lemon flavoured.']] },
      coins: { label: 'Ask for coins', icon: 'cash', minutes: 4, cost: { cash: -16 }, brings: warm(4), says: [['seller', 'Coins. My cousin has coins. Three carts down. We do not speak.'], ['seller', '…We spoke. Here are your coins.']] },
      two: { label: 'Buy two packets and end this', icon: 'groceries', cost: { cash: -40 }, brings: { hp: 7, fun: 5 }, says: [['seller', 'Shopping, some would say. I say leadership.']] },
    },
  },
  toffeeBank: {
    people: { seller }, things: { cart },
    hail: ['seller', 'You again. My favourite customer. My only customer.'],
    talk: ['seller', 'Buy peanuts again'],
    asks: 'Twenty rupees. And how will sir be paying today?',
    endings: {
      paid: {
        label: 'Pay in toffees', icon: 'gig-toffee', when: ended('toffees:kept'), brings: { hp: 4, fun: 12, xp: { charm: 6 } },
        says: [['seller', 'These are toffees.'], ['', 'They never lose value.'], ['seller', 'I said that. I did say that.']],
      },
      cousin: {
        label: 'Ask about the cousin', icon: 'tea', minutes: 5, when: ended('toffees:coins'), brings: warm(10, 8),
        says: [['seller', 'We had lunch. First time in three years.'], ['seller', 'He also never has change. It was never him. It was the coins.']],
      },
      exact: { label: 'Pay the exact amount', icon: 'cash', cost: { cash: -20 }, brings: { hp: 4, fun: 6 }, says: [['seller', 'Exact money. I will tell my children.']] },
    },
  },
  wallet: {
    people: {}, things: { wallet: { art: 'wallet', x: 0, y: 2 } },
    hail: ['', 'That is a wallet. It’s looking at me.'],
    talk: ['wallet', 'Look inside the wallet'],
    asks: '₹180, a metro card, an address four streets away, and a photograph of a cat in a sweater.',
    endings: {
      returned: { label: 'Walk it to the address', icon: 'walk', minutes: 12, brings: warm(8, 8), says: [['', 'A boy opened the door and hugged the photograph. Not me. The photograph.']], then: vanish('wallet') },
      handed: { label: 'Give it to the station desk', icon: 'papers-stamp', minutes: 5, brings: warm(4, 4), says: [['', 'They wrote it into a register older than the metro.']], then: vanish('wallet') },
      kept: { label: 'Keep the cash', icon: 'cash', cost: { cash: 180 }, brings: { fun: -8 }, says: [['', '₹180 richer. The cat has seen my face.']], then: vanish('wallet') },
    },
  },
  owner: {
    people: { owner: { look: 'clerk', x: 0, y: 0, name: 'Mr Dutta', act: 'wave' } },
    hail: ['owner', 'It’s you. You found the wallet.'],
    talk: ['owner', 'Talk to the owner of the wallet'],
    asks: 'The money was nothing. That is the only photograph of Biscuit in the sweater. Let me do something for you.',
    endings: {
      tea: { label: 'Have tea with him', icon: 'tea', minutes: 10, brings: { hp: 5, energy: 4, ...warm(10, 8) }, says: [['owner', 'She only wore it once. My daughter knitted it.'], ['owner', 'My daughter lives in Canada now. So, you see. The photograph.']] },
      cat: { label: 'Ask to meet the cat', icon: 'cat', minutes: 5, brings: { fun: 12, stats: { petted: 1 } }, says: [['owner', 'She is in this bag. Do not make eye contact.'], ['', 'I made eye contact. I have apologised.']] },
      nothing: { label: 'Say it was nothing', icon: 'gig-heart', brings: warm(6, 4), says: [['owner', 'It was not nothing. I looked for two days.']] },
    },
  },
  seeker: {
    people: { owner: { look: 'clerk', x: 0, y: 0, name: 'Mr Dutta', act: 'bend' } },
    hail: ['owner', 'Excuse me. Did you see a wallet here?'],
    talk: ['owner', 'Talk to the man'],
    asks: 'Whoever has it can keep the money. There was a photograph of my cat. I only want the photograph.',
    endings: {
      back: { label: 'Give him everything back', icon: 'cash', cost: { cash: -180 }, brings: { fun: 16, xp: { charm: 10 } }, says: [['owner', 'You had it.'], ['', 'I had it.'], ['owner', 'And you gave it back. That’s the part I’ll tell people.']] },
      photo: { label: 'Say you found only the photograph', icon: 'papers-camera', brings: { fun: -3 }, says: [['owner', 'Only the photograph. In your pocket. I see.'], ['owner', 'Thank you. Truly.'], ['', 'I would have preferred shouting.']] },
      lied: { label: 'Say you saw nothing', icon: 'no', brings: { fun: -9 }, says: [['owner', 'If you do see it, it’s a cat. In a sweater.']] },
    },
  },
  parcel: {
    people: { courier: { look: 'porter', x: 0, y: 0, name: 'Courier', act: 'fret' } }, things: { box: { art: 'parcel', x: 17, y: 3 } },
    hail: ['courier', 'Number 14 is not opening. Number 14 never opens.'],
    talk: ['courier', 'Help the courier'],
    asks: 'Will you keep the box for number 14 tonight? Sign here. And tell me the code that comes on your phone.',
    endings: {
      taken: {
        label: 'Take the box, keep the code to yourself', icon: 'parcel', brings: { fun: 4, xp: { smarts: 8 } }, then: vanish('box'),
        says: [['', 'I’ll sign. The code goes with whoever ordered it, and it stays there.'], ['courier', 'Correct. Most people read it out before I finish asking.']],
      },
      coded: {
        label: 'Read out the code', icon: 'soc-phone', brings: { fun: -2, xp: { smarts: 5 } },
        says: [['', 'Four, one, seven… it says “Do not share this with anyone”.'], ['courier', 'I would have stopped you there. The next man will not.']],
      },
      rang: { label: 'Ring number 14 yourself', icon: 'soc-phone', minutes: 4, brings: warm(5), says: [['', 'He was in the bath. He is now on the stairs, in a towel, waving.'], ['courier', 'In six years I have never seen his face. Or the rest.']], then: vanish('box') },
    },
  },
  neighbour: {
    people: { man: { look: 'sardar', x: 0, y: 0, name: 'Number 14' } }, things: { box: { art: 'parcel', x: 17, y: 3 } },
    hail: ['man', 'You have my box. Is it ticking?'],
    talk: ['man', 'Talk to number 14'],
    asks: 'It is a cuckoo clock. My wife says the house is big enough for one of us. Keep it one more night?',
    endings: {
      night: { label: 'Keep it one more night', icon: 'snooze', cost: { energy: -5 }, brings: warm(8, 8), says: [['', 'Fine. How loud can a small wooden bird be.'], ['man', 'At midnight it does twelve.']] },
      opened: { label: 'Open the box here', icon: 'gig-watch', minutes: 5, brings: warm(10, 6), says: [['man', 'Cuckoo.'], ['', 'Cuckoo.'], ['man', '…It is much smaller than the argument was.']] },
      handed: { label: 'Hand it over', icon: 'gift', brings: { groceries: 1, ...warm(4) }, says: [['man', 'I’ll tell her you forced me. Here, she made too much lunch.']], then: vanish('box') },
    },
  },
  airport: {
    people: {
      agent: { look: 'agent', x: -6, y: -13, name: 'Agent', act: 'talk' }, woman: { look: 'student', x: -34, y: 10, name: 'Woman in the queue', act: 'away' },
      man: { look: 'clerk', x: -50, y: 12, name: 'Man in the queue', act: 'talk' },
    },
    things: { desk: { art: 'airport-desk', x: 0, y: 0, solid: true } },
    hail: ['agent', 'Airport jobs! Start Monday! Nobody goes home without a job!'],
    talk: ['woman', 'Join the queue'],
    asks: 'He says ₹45,000 a month. Only the uniform fee today. ₹300, and he says it comes back.',
    endings: {
      paid: { label: 'Pay the uniform fee', icon: 'cash', cost: { cash: -300 }, brings: { fun: 1 }, says: [['agent', 'Welcome to aviation.'], ['', 'I got a receipt. It is for one mango shake.']] },
      asked: { label: 'Ask for the offer in writing', icon: 'papers-pencil', minutes: 5, brings: { fun: 6, xp: { smarts: 10 } }, says: [['agent', 'Writing? Writing comes after flying.'], ['woman', 'A real job pays you. It does not send you the bill.'], ['agent', 'I am closed for lunch.']], then: slipAway('agent') },
      left: { label: 'Tell the queue no real job has a fee', icon: 'argue', brings: { fun: 9, xp: { charm: 8 } }, says: [['woman', 'I knew it. I only wanted somebody to say it out loud.'], ['man', 'He has had my nephew’s uniform money since March.'], ['agent', 'Lunch! We are closed for lunch!']], then: slipAway('agent') },
    },
  },
  airportGone: {
    people: { woman: { look: 'student', x: -30, y: 6, name: 'Woman from the queue' }, man: { look: 'clerk', x: 34, y: 10, name: 'Man from the queue', act: 'talk' } },
    things: { desk: { art: 'airport-desk', x: 0, y: 0, solid: true } },
    hail: ['woman', 'The desk is here. The airport has left.'],
    talk: ['woman', 'Talk to her'],
    asks: 'Eleven people paid. I’m putting all of us into one complaint. Did he get you too?',
    endings: {
      complained: { label: 'Add your ₹300 to it', icon: 'papers-complaint', minutes: 10, when: ended('airport:paid'), brings: { cash: 150, fun: 8, xp: { smarts: 8 } }, says: [['woman', 'We rang the fraud line. The bank froze what was left.'], ['woman', 'Half of it is back. Next time, ring within the hour.']] },
      witness: { label: 'Sign as a witness', icon: 'papers-pencil', minutes: 5, when: state => !ended('airport:paid')(state), brings: warm(7, 8), says: [['woman', 'I got a real one, by the way. They gave me the uniform.']] },
      wrote: { label: 'Write on the desk: no job has a fee', icon: 'gig-page', brings: { fun: 9, xp: { smarts: 4 } }, says: [['man', 'Underline “no”.'], ['', 'It was already underlined. I did it again.']] },
    },
  },
  fineFile: {
    people: { man: { look: 'uncle', x: 0, y: 0, name: 'Mr Bhalla', act: 'fret' } },
    hail: ['man', 'It says I jumped a red light. I do not own a vehicle.'],
    talk: ['man', 'Look at his phone'],
    asks: 'There is a file. “Traffic fine”. Open it in ten minutes, it says, or I go to court. Do I open it?',
    endings: {
      checked: { label: 'Look on the official website', icon: 'gig-search', minutes: 6, brings: { fun: 6, xp: { smarts: 8, charm: 4 } }, says: [['', 'No fines. And a real one never arrives as an app. Delete it, block the number.'], ['man', 'I have never felt so innocent.']] },
      opened: { label: 'Open the file together', icon: 'soc-phone', brings: { fun: -2, xp: { smarts: 3 } }, says: [['man', 'It wants permission to read all my messages.'], ['', 'Fines don’t read messages. Turn it off. All the way off.']] },
      forwarded: { label: 'Have him forward it to you', icon: 'mail', brings: { fun: 3 }, says: [['', 'Good. Now there are two of us with the file.'], ['man', 'Shall I send it to the family group as well?'], ['', 'No. Nobody touch anything.']] },
    },
  },
  fineAgain: {
    people: { man: { look: 'uncle', x: 0, y: 0, name: 'Mr Bhalla', act: 'fret' } },
    hail: ['man', 'My phone has sent my photographs to everybody.'],
    talk: ['man', 'Help Mr Bhalla'],
    asks: 'Four hundred people have a picture of me with a goat. My bank, my dentist. Can you make it stop?',
    endings: {
      bank: { label: 'Ring his bank first', icon: 'bank', minutes: 8, brings: { fun: 9, xp: { smarts: 12 } }, says: [['man', 'They stopped a payment. ₹9,000, to somebody called Lucky.'], ['', 'Bank first, pride second.'], ['man', 'The lady at the bank liked the goat.']] },
      cleaned: { label: 'Clean the phone properly', icon: 'soc-phone', minutes: 25, cost: { energy: -4 }, brings: { fun: 7, xp: { smarts: 12, charm: 8 } }, says: [['', 'App gone, passwords changed, bank told.'], ['man', 'Can the goat stay? People were kind about the goat.']] },
      sent: { label: 'Send him to Raju’s phone shop', icon: 'screen', brings: { fun: 2 }, says: [['man', 'Raju has already seen the goat.']] },
    },
  },
  arrest: {
    people: { woman: { look: 'sareeCardigan', x: 0, y: 0, name: 'Mrs Fernandes', act: 'away' } },
    hail: ['woman', 'Do not come close. I am under arrest.'],
    talk: ['woman', 'Ask her who arrested her'],
    asks: 'An officer, on video. I must stay on the call, tell nobody, and move my savings to a safe account. He is watching.',
    endings: {
      hungUp: { label: 'Press the red button for her', icon: 'no', brings: warm(8, 8, { xp: { charm: 8, smarts: 6 } }), says: [['woman', '…Nobody has come.'], ['', 'Nobody will. No police arrest anyone on a video call.'], ['woman', 'I stood here for three hours. I said sorry to him.']] },
      teased: { label: 'Ask the officer some questions', icon: 'argue', minutes: 6, brings: { fun: 13, xp: { smarts: 6 } }, says: [['', 'Which station, sir? What can you see from the window?'], ['woman', 'He hung up. On us!'], ['woman', 'Behind him was a curtain with ducks on it.']] },
      walked: { label: 'Walk her to a real police post', icon: 'walk', minutes: 12, brings: warm(7, 10), says: [['woman', 'The real one was eating a banana. He was very kind about it.'], ['woman', 'He says they get dozens of us a day.']] },
    },
  },
  helpline: {
    people: { woman: { look: 'sareeCardigan', x: -26, y: 3, name: 'Mrs Fernandes' }, reader: { look: 'visitorWoman', x: 34, y: 8, name: 'Passer-by', act: 'away' } },
    things: { poster: { art: 'helpline', x: 0, y: 0, solid: true } },
    hail: ['woman', 'You. Tall enough. Hold this straight.'],
    talk: ['woman', 'Help with the poster'],
    asks: 'If a voice says hurry and tell nobody, you hang up and tell everybody. I am putting these up all along the line.',
    endings: {
      held: { label: 'Hold it while she hammers', icon: 'gig-page', minutes: 5, brings: warm(9, 8), says: [['woman', 'Three people have stopped to read it already.'], ['woman', 'One of them was standing very still. We had tea.']] },
      signed: { label: 'Make the number bigger', icon: 'papers-pencil', brings: { fun: 8, xp: { smarts: 6 } }, says: [['woman', 'Good. My eyes are seventy. His voice was twenty-five.']] },
    },
  },
  repaid: {
    people: { friend: { look: 'coder', x: 0, y: 0, name: 'Varun', act: 'wave' } },
    hail: ['friend', 'Aman. I have owed you ₹120 since the first week.'],
    talk: ['friend', 'Talk to Varun'],
    asks: 'Two dinners and a bus ticket. I have been crossing the road to avoid you. Please take it, I am tired of that side.',
    endings: {
      took: { label: 'Take it', icon: 'cash', cost: { cash: 120 }, brings: warm(8), says: [['friend', 'You never asked for it once.'], ['', 'I asked every day. Only in my head.']] },
      half: { label: 'Take half, call it even', icon: 'gig-heart', cost: { cash: 60 }, brings: warm(12, 8), says: [['friend', 'That’s not how even works.'], ['', 'It is on this side of the road.']] },
      dinner: { label: 'Make him buy dinner instead', icon: 'noodles', minutes: 20, cost: { hp: 20 }, brings: { energy: 6, ...warm(10, 6) }, says: [['friend', 'You ate ₹140.'], ['', 'Interest.']] },
    },
  },
};
