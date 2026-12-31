import { PROPS_ATLAS } from '../../art/encounters.ts';
import { hop } from './moves.ts';
import type { Scenes, Thing } from './scene.ts';
import { warm } from './scene.ts';
import type { Stage } from './stage.ts';

const cheer = (stage: Stage): void => { for (const actor of Object.values(stage.people)) actor.act = 'cheer'; };

/** An auto standing at the side, facing along an angle. */
const parkAuto = (paint: 0 | 1, x: number, y: number, angle: number) => (stage: Stage): void => { stage.vehicle('auto' + paint, 'auto-' + paint, stage.place({ x, y }), angle); };

/** Left, right, left: shown once, then with the camera running. */
function takeOne(stage: Stage): void {
  const { world: { player, audio } } = stage;
  let steps = 0;
  stage.work({
    work: { verb: 'calls', count: 5, memory: true },
    along: (progress, { slips }) => {
      const now = Math.round(progress * 5) + slips;
      if (now === steps) return;
      steps = now;
      hop(stage, 4);
      player.setFrame(steps % 2 ? 6 : 9);
    },
    done: how => {
      player.setFrame(0);
      audio.cue('stamp');
      stage.end(how === 'clean' ? 'perfect' : 'kept');
    },
  });
}

/** Four glasses, one hand, and a lawn full of relatives. */
function carryGlasses(stage: Stage): void {
  const { world: { player }, at } = stage;
  const from = { x: player.x, y: player.y };
  const to = { x: at.x + (player.x < at.x ? 46 : -46), y: at.y + 12 };
  const tray = stage.put('tray', { art: 'glasses', x: 0, y: 0 });
  stage.work({
    work: { verb: 'balance', seconds: 6 }, from, to,
    along: (_, { at: lean }) => tray.setPosition(Math.round(player.x + lean * 3), Math.round(player.y) - 11).setDepth(player.y + 1),
    done: how => {
      if (how === 'spoilt') stage.world.audio.cue('clank');
      tray.setVisible(false);
      stage.end(how === 'spoilt' ? 'spilled' : 'served');
    },
  }, () => tray.setVisible(false));
}

/** Cold water into a moving queue of cups. */
function pour(stage: Stage): void {
  stage.work({
    work: { verb: 'catch', times: 5 },
    along: (_, { beat }) => { if (beat === 'good') stage.world.audio.cue('pour', { volume: 0.08 }); },
    done: how => stage.end(how === 'spoilt' ? 'splashed' : 'poured'),
  });
}

const candles = (count: number): Record<string, Thing> => Object.fromEntries(Array.from({ length: count }, (_, i) => {
  const angle = i / count * Math.PI * 2;
  return ['candle' + i, { art: 'candle', x: Math.round(Math.cos(angle) * 40), y: 8 + Math.round(Math.sin(angle) * 13), glow: 0.5 }];
}));

function flicker(stage: Stage): void {
  let age = 0;
  stage.every(dt => {
    age += dt;
    for (const [key, image] of Object.entries(stage.things)) if (key.startsWith('candle')) image.setFrame(`candle:${Math.floor(age * 6 + key.length + Number(key.at(-1))) % 2}`);
  });
}

const chairs: Record<string, Thing> = { chairA: { art: 'plastic-chair', x: -46, y: 24 }, chairB: { art: 'plastic-chair', frame: 1, x: 46, y: 26 } };
const filmSet = {
  things: { camera: { art: 'film-camera', x: 40, y: 22, solid: true }, light: { art: 'film-light', x: 62, y: 6, solid: true, glow: 1.4 }, lightB: { art: 'film-light', x: -58, y: 4, solid: true, glow: 1.4 } },
} as const;

/** Conversations with people who were standing there anyway. */
export const talk: Scenes = {
  dinner: {
    people: {
      auntie: { look: 'partyAunt', x: -20, y: 16, name: 'The groom’s aunt' }, uncle: { look: 'partyUncle', x: 24, y: 26, name: 'An uncle', act: 'eat' }, groom: { look: 'groom', x: 4, y: 0, name: 'Groom', act: 'sit' },
      cousin: { look: 'partyGirl', x: 52, y: 14, name: 'A cousin', act: 'talk' }, guest: { look: 'clerk', x: -52, y: 14, name: 'A guest', act: 'eat' },
    },
    things: { gate: { art: 'wedding-gate', x: 0, y: -8, glow: 2 }, buffet: { art: 'buffet', x: -4, y: 36, solid: true }, ...chairs },
    begin: stage => stage.loop('dhol', 6, 0.05),
    hail: ['auntie', 'The dancer! Everybody, it’s the dancer! Give him a plate!'],
    talk: ['auntie', 'Go to the wedding dinner'],
    asks: 'So. You ate nothing yet, you know nobody, and my sister is asking. Bride’s side or groom’s side?',
    endings: {
      food: { label: 'The food’s side', icon: 'fest-dumpling', minutes: 15, cost: { hp: 24 }, brings: { energy: 8, ...warm(14, 6) }, says: [['auntie', 'An honest man. Second plate for him.'], ['uncle', 'We have eleven like that on our side already.']] },
      bride: { label: 'The bride’s side', icon: 'gig-heart', minutes: 15, cost: { hp: 20 }, brings: { energy: 6, ...warm(12, 8) }, says: [['cousin', 'I’m the bride’s sister. I’ve never seen you.'], ['', 'I danced past six houses. I may be a cousin by now.'], ['cousin', 'That is exactly how it works.']] },
      tray: { label: 'Carry a tray of glasses', icon: 'gig-support', play: carryGlasses },
      served: { brings: { hp: 18, fun: 15, xp: { charm: 10 } }, says: [['auntie', 'He serves! He dances! What is wrong with him? Something must be wrong.'], ['groom', 'Eat now. Please. I’m not allowed to.']] },
      spilled: { brings: { hp: 14, fun: 9, xp: { charm: 6 } }, says: [['uncle', 'On my good shoes.'], ['uncle', 'Finally I can take them off. Sit, sit.']] },
    },
  },
  notice: {
    people: { sec: { look: 'secretary', x: 40, y: 2, name: 'Secretary' }, old: { look: 'sardarElder', x: -44, y: 6, name: 'Resident', act: 'away' } },
    things: { board: { art: 'notice', x: 0, y: 0, solid: true } },
    hail: ['sec', 'Please read, understand and obey. In that order.'],
    talk: ['sec', 'Ask about the notice'],
    asks: 'After 9 PM the bench is closed. People were sitting on it. Some of them were enjoying it.',
    endings: {
      signed: { label: 'Start a petition for the bench', icon: 'papers-pencil', minutes: 8, brings: warm(9, 8), says: [['old', 'I’ll sign. Forty years I have sat there with my wife.'], ['old', 'Now I sit there with the bench.']] },
      spelled: { label: 'Point out that laughing needs a permit', icon: 'argue', brings: { fun: 8, xp: { smarts: 5 } }, says: [['sec', 'From whom?'], ['', 'From you. In writing. Each time.'], ['sec', '…I will raise it at the meeting.']] },
      obeyed: { label: 'Read, understand and leave', icon: 'walk', brings: { fun: 1 }, says: [['sec', 'Finally. A citizen.']] },
    },
  },
  noticeBack: {
    people: { sec: { look: 'secretary', x: 40, y: 2, name: 'Secretary' }, old: { look: 'sardarElder', x: -44, y: 6, name: 'Resident', act: 'cheer' }, kid: { look: 'schoolgirl', x: -60, y: 10, name: 'Signature 31', act: 'cheer' } },
    things: { board: { art: 'notice', frame: 1, x: 0, y: 0, solid: true } },
    hail: ['old', 'Fifty-two signatures. One of them is a paw.'],
    talk: ['sec', 'Hear the verdict'],
    asks: 'The committee has met. The bench is open at all hours. I also… it is quite a comfortable bench. I had never sat on it.',
    endings: {
      sat: { label: 'Sit on it with them', icon: 'furniture', minutes: 10, brings: { energy: 6, ...warm(14, 8) }, says: [['old', 'She used to say, the bench is the best room in the house.'], ['sec', 'Same time tomorrow?']] },
      wrote: { label: 'Write the new notice', icon: 'papers-pencil', minutes: 5, brings: { fun: 11, xp: { smarts: 6 } }, says: [['kid', 'You forgot “jump”.'], ['', 'I have added “jump”.']] },
    },
  },
  elder: {
    people: { man: { look: 'grandpa', x: 0, y: 0, name: 'Mr Sinha', act: 'fret' } },
    hail: ['man', 'Young man. Is this the blue line or the other blue?'],
    talk: ['man', 'Help him find his train'],
    asks: 'My granddaughter wrote it down. Change here, not there, second lift, do not trust the first lift. I am eighty-one.',
    endings: {
      walked: { label: 'Take him to the platform', icon: 'gig-map', minutes: 10, brings: warm(11, 10), says: [['man', 'I built bridges for the railways, you know. I never once got lost on a bridge.'], ['', 'He waved until the doors closed, and then a bit more.']], then: ({ people: { man }, at }) => man.walk({ x: at.x + 300, y: at.y - 4 }, 40) },
      wrote: { label: 'Write it out in big letters', icon: 'papers-pencil', minutes: 5, brings: { fun: 7, xp: { charm: 5, smarts: 5 } }, says: [['man', 'This I can read from here to my village.'], ['man', 'I’ll keep it for the next old man.']] },
      told: { label: 'Explain it', icon: 'gig-support', brings: { fun: 2, xp: { charm: 2 } }, says: [['man', 'I see. Yes. Of course.'], ['', 'He did not see. He thanked me anyway.']] },
    },
  },
  elderGuide: {
    people: { man: { look: 'grandpa', x: -8, y: 0, name: 'Mr Sinha', act: 'sit' }, lost: { look: 'visitorWoman', x: 26, y: 8, name: 'Traveller', act: 'away' }, two: { look: 'student', x: 40, y: 10, name: 'Traveller', act: 'talk' } },
    things: { chair: { art: 'plastic-chair', x: 58, y: 2 } },
    hail: ['man', 'Second lift, madam. Never trust the first lift.'],
    talk: ['man', 'Say hello to Mr Sinha'],
    asks: 'I come every day now. They call me Information. Sixty people today, and only two of them were sent the wrong way.',
    endings: {
      sat: { label: 'Take the other chair for a while', icon: 'furniture', minutes: 10, brings: { energy: 3, ...warm(13, 8) }, says: [['lost', 'Is this the blue line or the other blue?'], ['man', 'He will tell you. I trained him.']] },
      tested: { label: 'Ask him the way to the airport', icon: 'gig-map', brings: warm(9), says: [['man', 'Orange. Which is not on the blue map. Which is the whole problem.'], ['man', 'When I retired nobody asked me anything for sixteen years.']] },
    },
  },
  film: {
    people: {
      director: { look: 'director', x: 66, y: 26, name: 'Director', act: 'talk' }, crew: { look: 'cameraman', x: 44, y: 12, name: 'Camera', act: 'away' }, star: { look: 'partyGirl', x: -14, y: 2, name: 'The heroine', act: 'stand' },
      assistant: { look: 'student', x: -40, y: 22, name: 'Assistant director', act: 'fret' },
    },
    ...filmSet,
    hail: ['assistant', 'You. You look like nobody. That is a compliment, we need a nobody.'],
    talk: ['assistant', 'Ask about the film'],
    asks: 'She walks away in the rain. You dance past, behind her. Five steps. We show you once, then we roll. ₹80 and a sandwich.',
    endings: {
      act: { label: 'Dance past the heroine', icon: 'soc-film', play: takeOne },
      rain: { label: 'Hold the hose for the rain', icon: 'gym-water', minutes: 12, brings: { cash: 60, fun: 9, xp: { charm: 4 } }, says: [['star', 'Left a bit. That’s my ear.'], ['director', 'Beautiful rain. Who is doing the rain? Keep him.']] },
      watched: { label: 'Watch from behind the line', icon: 'eye', minutes: 8, brings: { fun: 6 }, says: [['', 'A hundred people waited an hour for nine seconds. Then they waited again.']] },
      perfect: { brings: { cash: 80, hp: 6, fun: 18, xp: { charm: 10 } }, says: [['director', 'Who is that? The one behind. He has sadness in his ankles.'], ['star', 'He was better than me. Cut him.'], ['assistant', 'You’re in. From the elbow down.']] },
      kept: { brings: { cash: 80, hp: 6, fun: 12, xp: { charm: 6 } }, says: [['director', 'Wrong foot. Wrong foot. Wrong… no. Keep it. That is life.'], ['assistant', 'He says that when the light is going.']] },
    },
  },
  powerCut: {
    people: {
      uncle: { look: 'uncle', x: -26, y: -4, name: 'Mr Rao', act: 'cheer' }, aunt: { look: 'sareeCardigan', x: 26, y: -6, name: 'Mrs Pillai', act: 'clap' }, kid: { look: 'girl', x: 50, y: 14, name: 'Mini', act: 'dance' },
      boy: { look: 'schoolboy', x: -54, y: 12, name: 'Kabir', act: 'dance' }, guard: { look: 'guard', x: 4, y: -12, name: 'Guard', act: 'clap' },
    },
    things: { ...candles(8), speaker: { art: 'speaker', x: 0, y: 6, solid: true } },
    begin: flicker,
    hail: ['uncle', 'No fans, no television, no excuse. Come and sit.'],
    talk: ['uncle', 'Join them'],
    asks: 'The whole street is dark and for once everybody is outside. Somebody has to sing the next one. It cannot be the guard again.',
    endings: {
      sang: { label: 'Sing', icon: 'radio', minutes: 8, brings: { energy: 4, ...warm(18, 10) }, says: [['', 'I forgot the second verse. Nineteen people knew it.'], ['aunt', 'My husband sang that at our wedding. Worse.']], then: cheer },
      ices: { label: 'Buy ice cream for the children', icon: 'gig-kulfi', cost: { cash: -50 }, brings: warm(15, 8), says: [['kid', 'It’s melting! Eat it by hand! EAT IT BY HAND!'], ['aunt', 'The fridge is off. It was always going to be tonight.']], then: cheer },
      sat: { label: 'Just sit in the dark with them', icon: 'cold', minutes: 15, brings: { energy: 8, fun: 12 }, says: [['guard', 'You can see stars. Look. Four. Five.'], ['', 'Then the lights came back, and everybody said “oh”, as if something had ended.']] },
    },
  },
  reporter: {
    people: { reporter: { look: 'reporter', x: 0, y: 0, name: 'Reporter', act: 'talk' }, camera: { look: 'cameraman', x: 34, y: 6, name: 'Cameraman' } },
    begin: ({ people: { reporter, camera } }) => {
      reporter.hold(PROPS_ATLAS, 'microphone:0', 7, -8);
      camera.hold(PROPS_ATLAS, 'shoulder-camera:0', -4, -14);
    },
    hail: ['reporter', 'And here is the common man! Sir! Are you common?'],
    talk: ['reporter', 'Speak to the camera'],
    asks: 'One line on the state of this road, sir. The minister is watching. The minister’s nephew is definitely watching.',
    endings: {
      honest: { label: 'Say what is wrong with the road', icon: 'argue', brings: { fun: 8, xp: { smarts: 8, charm: 4 } }, says: [['', 'It’s been dug up four times by four departments. I think they’re looking for each other.'], ['reporter', 'That is going on at nine. That is going on at nine AND ten.']] },
      joked: { label: 'Compliment the road', icon: 'gig-grin', brings: { fun: 11, xp: { charm: 6 } }, says: [['', 'I love it. It’s the only road where you can fish.'], ['camera', 'I laughed. You can hear me laughing on it.']] },
      waved: { label: 'Wave to Mum', icon: 'gig-heart', brings: { fun: 9, friends: { mom: 12 } }, says: [['', 'Mum, I’m eating properly.'], ['reporter', 'Sir, the road?'], ['', 'The road is also eating properly.']] },
    },
  },
  viral: {
    people: { fan: { look: 'student', x: 0, y: 0, name: 'Stranger', act: 'cheer' }, friend: { look: 'coder', x: 20, y: 5, name: 'Another stranger', act: 'talk' } },
    hail: ['fan', 'It’s HIM. It’s the road man!'],
    talk: ['fan', 'Ask what is going on'],
    asks: 'You have 41,000 views! Somebody put drums under it! Can we take a picture? Can you say the line?',
    endings: {
      said: { label: 'Say the line', icon: 'papers-camera', brings: { fun: 14, xp: { charm: 6 } }, says: [['friend', 'It’s better with the drums.'], ['', 'Everything is better with the drums.']] },
      denied: { label: 'Say it was somebody who looks like you', icon: 'mask', brings: { fun: 9 }, says: [['fan', 'That’s exactly what the road man would say.']] },
      road: { label: 'Ask if anybody fixed the road', icon: 'gig-search', brings: { fun: 7, xp: { smarts: 6 } }, says: [['friend', 'They sent a man to measure it.'], ['', 'That’s how it starts. That’s also usually how it ends.']] },
    },
  },
  advice: {
    people: {
      adviser: { look: 'adviser', x: 0, y: -14, name: 'Mr Tripathi', act: 'talk' }, first: { look: 'clerk', x: 6, y: 16, name: 'Man in the queue', act: 'away' }, second: { look: 'salwar', x: 24, y: 20, name: 'Woman in the queue', act: 'away' }, third: { look: 'sardar', x: 42, y: 22, name: 'Man with a question', act: 'talk' },
    },
    things: { desk: { art: 'advice', x: 0, y: 0, solid: true } },
    hail: ['adviser', 'Next problem!'],
    talk: ['first', 'Join the queue for advice'],
    asks: 'He gives you one answer. He is wrong half the time, but he says it so nicely. What will you ask about?',
    endings: {
      money: { label: 'Money', icon: 'cash', minutes: 6, brings: { fun: 6, xp: { smarts: 10 } }, says: [['adviser', 'Write down what you spend. Not to spend less. Only to be embarrassed.'], ['', 'I bought tea fifteen times this week. I am embarrassed.']] },
      work: { label: 'Work', icon: 'job', minutes: 6, brings: { fun: 7, xp: { smarts: 8 } }, says: [['adviser', 'Nobody at your office knows what they are doing. Not one. Go tomorrow and look at them kindly.']] },
      heart: { label: 'Matters of the heart', icon: 'heart', minutes: 6, brings: warm(8, 10), says: [['adviser', 'Ask a question. Then, and this is the secret, listen to the answer.'], ['second', 'He told my husband that. It has been a wonderful month.']] },
    },
  },
  advised: {
    people: { adviser: { look: 'adviser', x: 0, y: -14, name: 'Mr Tripathi', act: 'talk' } }, things: { desk: { art: 'advice', x: 0, y: 0, solid: true }, chair: { art: 'plastic-chair', x: 34, y: 16 } },
    hail: ['adviser', 'You. Sit. Today I have the problem.'],
    talk: ['adviser', 'Sit on the other side of the desk'],
    asks: 'My son wants me to stop this and live with them in Pune. I have told four thousand people what to do. What do I do?',
    endings: {
      listen: { label: 'Ask a question, then listen', icon: 'gig-support', minutes: 12, brings: warm(14, 14), says: [['adviser', 'I think I am afraid nobody there will need me.'], ['', 'I didn’t say anything.'], ['adviser', 'You see? It works. Whoever told you that was very wise.']] },
      go: { label: 'Tell him to go', icon: 'walk', brings: warm(8, 6), says: [['adviser', 'They have a balcony. And a grandson with many, many problems.'], ['adviser', 'I will take the desk.']] },
      stay: { label: 'Tell him to stay', icon: 'furniture', brings: warm(7, 6), says: [['adviser', 'And ring them every night. With advice. Yes. That is worse for him.']] },
    },
  },
  sleeper: {
    people: { man: { look: 'sleeper', x: 0, y: 0, name: 'Man on the floor', act: 'sit' }, guard: { look: 'guard', x: 34, y: -2, name: 'Station guard', act: 'fret' } },
    hail: ['guard', 'Last train in four minutes. I have said “sir” to him with every breath.'],
    talk: ['man', 'Do something about the sleeping man'],
    seen: true,
    asks: 'He’s asleep with his bag in his arms and tomorrow’s tie already on. The last train won’t wait for him.',
    endings: {
      woken: { label: 'Play his alarm in his ear', icon: 'snooze', brings: warm(12, 8), says: [['man', 'I’m up, I’m up, I’m in the meeting—'], ['man', 'My daughter waits up. She says she doesn’t. Thank you. THANK YOU.']], then: ({ people: { man }, at }) => { man.stay('stand'); man.walk({ x: at.x + 200, y: at.y - 20 }, 96); } },
      carried: { label: 'Walk him to the platform, asleep', icon: 'walk', minutes: 6, cost: { energy: -5 }, brings: { fun: 13, xp: { charm: 6, fitness: 8 } }, first: stage => stage.leave('man'), says: [['guard', 'He never opened his eyes. He showed his card. He said good evening.']] },
      left: { label: 'Leave him, and tell the guard to keep an eye', icon: 'eye', brings: { fun: 1 }, says: [['guard', 'I’ll put him in the ticket office. It has a fan.']] },
    },
  },
  awake: {
    people: { man: { look: 'sleeper', x: 0, y: 0, name: 'Alok, awake', act: 'wave' } },
    hail: ['man', 'You’re the alarm!'],
    talk: ['man', 'Take the other cup'],
    asks: 'I got home at midnight. She had drawn me a map of the house in case I had forgotten it. I bought you a coffee.',
    endings: {
      drank: { label: 'Drink it with him', icon: 'soc-cups', minutes: 10, cost: { energy: 12 }, brings: warm(12, 8), says: [['man', 'I’ve asked for fewer evenings. I used the word “no”. Out loud.'], ['', 'To the ticket office fan.'], ['man', 'To the ticket office fan.']] },
      swapped: { label: 'Swap numbers, for emergencies', icon: 'soc-phone', cost: { energy: 6 }, brings: warm(9, 8), says: [['man', 'If you’re ever asleep somewhere, I’ll ring you.']] },
    },
  },
  double: {
    people: { twin: { look: 'aman', x: 0, y: 0, name: 'You, apparently' } },
    hail: ['twin', '…No. No, that is my face.'],
    talk: ['twin', 'Speak to yourself'],
    asks: 'My name is Ankit. A small girl saluted me this morning. A monkey returned something. What have you been DOING?',
    endings: {
      met: { label: 'Compare lives', icon: 'tea', minutes: 10, brings: warm(14, 8), says: [['twin', 'You ride a scooter all day? I sell insurance for scooters.'], ['', 'Between us we’re one complete accident.']] },
      swapped: { label: 'Offer to swap jobs for a day', icon: 'job', brings: { fun: 12, xp: { charm: 5 } }, says: [['twin', 'My boss would never notice.'], ['', 'Mine neither.'], ['twin', 'That’s a bit sad, isn’t it.']] },
      ran: { label: 'Walk past as if this were normal', icon: 'walk', brings: { fun: 6 }, says: [['twin', 'I would have done exactly the same.']] },
    },
  },
  twin: {
    people: { twin: { look: 'aman', x: 0, y: 0, name: 'Ankit' }, mum: { look: 'sareeGreen', x: 24, y: 4, name: 'Ankit’s mother' } },
    hail: ['twin', 'This is him, Mum. I told you.'],
    talk: ['mum', 'Be looked at'],
    asks: 'Same nose. Same ears. Same shirt not ironed. When did you eat? Not him. You.',
    endings: {
      fed: { label: 'Admit you haven’t', icon: 'gig-support', minutes: 15, cost: { hp: 24 }, brings: { energy: 6, ...warm(14, 6) }, says: [['mum', 'I packed for two. I always pack for two. Now it makes sense.']] },
      hugged: { label: 'Accept the hug', icon: 'heart', brings: { fun: 16, friends: { mom: 6 } }, says: [['', 'I rang Mum straight after. She asked what was wrong. Nothing was.']] },
    },
  },
  blood: {
    people: { nurse: { look: 'nurse', x: 34, y: 12, name: 'Nurse' }, donor: { look: 'donor', x: -58, y: 16, name: 'Donor', act: 'eat' } },
    things: { tent: { art: 'free-camp', x: 0, y: 0, solid: true } },
    hail: ['nurse', 'Ten minutes, one arm, unlimited biscuits.'],
    talk: ['nurse', 'Ask about giving blood'],
    asks: 'We are short this week. Have you eaten, have you slept, and are you afraid of needles? Everybody is. You look the other way.',
    endings: {
      gave: {
        label: 'Give blood', icon: 'gig-heart', minutes: 20, cost: { energy: -12 }, brings: { fun: 14, xp: { charm: 6 } }, when: ({ health }) => health >= 40,
        says: [['nurse', 'Finished. Three people can use that.'], ['', 'I didn’t think about anything clever. I just lay there and felt useful.']],
      },
      company: { label: 'Hold somebody’s other hand', icon: 'gig-support', minutes: 10, brings: warm(10, 10), says: [['donor', 'Talk about anything. Not needles.'], ['', 'I told her about the monkey. She laughed at the wrong moment, and it was over.']] },
      later: { label: 'Ask when they are here again', icon: 'soc-letter', brings: { fun: 2 }, says: [['nurse', 'Sunday. Eat first. Bring a friend with nice veins.']] },
    },
  },
  cold: {
    people: { host: { look: 'visitorWoman', x: 44, y: 6, name: 'Mrs Qureshi', act: 'wave' }, one: { look: 'sweeper', x: -8, y: 18, name: 'Road worker', act: 'away' }, two: { look: 'schoolboy', x: -26, y: 20, name: 'Schoolboy', act: 'away' }, three: { look: 'clerk', x: -44, y: 18, name: 'Man in a tie', act: 'talk' } },
    things: { stall: { art: 'water-stall', x: 0, y: 0, solid: true } },
    hail: ['host', 'Cold water! Free! Drink first, thank me later!'],
    talk: ['host', 'Go to the water stall'],
    asks: 'Every summer since my father. Today it is 41 degrees and my wrist has given up. Will you pour?',
    endings: {
      pour: { label: 'Pour for the queue', icon: 'gym-water', cost: { energy: -3 }, play: pour },
      drank: { label: 'Drink a glass', icon: 'gym-water', cost: { hp: 6 }, brings: { energy: 4, fun: 4 }, says: [['', 'It tasted of clay and shade.']] },
      poured: { brings: { hp: 6, fun: 14, xp: { charm: 8 } }, says: [['one', 'Another. God, another.'], ['host', 'My father said nobody remembers a rich man in May. They remember who had water.']] },
      splashed: { brings: { hp: 6, fun: 11, xp: { charm: 5 } }, says: [['two', 'Do it again! On my head! On PURPOSE!'], ['host', 'It is all going to the right people.']] },
    },
  },
  awning: {
    people: {
      lady: { look: 'sareeRed', x: -30, y: 2, name: 'Woman with files' }, man: { look: 'clerk', x: -10, y: -2, name: 'Man with a cake', act: 'talk' }, girl: { look: 'student', x: 14, y: -2, name: 'Girl with headphones' }, old: { look: 'sardarElder', x: 34, y: 2, name: 'Old man', act: 'talk' },
    },
    things: { roof: { art: 'tarpaulin', x: 0, y: 8 } },
    hail: ['old', 'Room for one more! If the cake moves up!'],
    talk: ['old', 'Get under the tarpaulin'],
    asks: 'Forty minutes, says the lady’s phone. Four, says my knee. We do not know each other and we have one cake.',
    endings: {
      stayed: { label: 'Wait it out with them', icon: 'rain', minutes: 12, brings: { hp: 6, energy: 5, ...warm(14, 6) }, says: [['man', 'It says “Happy retirement Suresh”. He can have the “Suresh”.'], ['', 'Five strangers, one plastic fork. We passed it round like something important.']] },
      told: { label: 'Tell the one about your landlady', icon: 'gig-grin', minutes: 6, brings: { fun: 11, xp: { charm: 8 } }, says: [['lady', 'Mine counts the bulbs.'], ['old', 'Mine was my mother-in-law. You have all been lucky.']] },
      ran: { label: 'Borrow a plastic bag and run', icon: 'boot', brings: { fun: 7, xp: { fitness: 5 } }, says: [['girl', 'Go on. Go ON. He’s not going to make it.']] },
    },
  },
  nap: {
    people: { driver: { look: 'driverOld', x: 30, y: 2, name: 'Rickshaw driver' } }, begin: parkAuto(0, 0, -8, 0),
    hail: ['driver', 'Son, you are asleep. You are walking, but you are asleep.'],
    talk: ['driver', 'Talk to the rickshaw driver'],
    asks: 'I have no passengers for half an hour and the back seat is empty. I drove nights for thirty years. I know that face.',
    endings: {
      slept: { label: 'Sleep on the back seat', icon: 'snooze', minutes: 25, cost: { energy: 26 }, brings: { hp: 4, ...warm(10) }, says: [['driver', 'You talk in your sleep. Somebody called Guddi should do her homework.'], ['driver', 'Go. No charge. I wasn’t going anywhere.']] },
      tea: { label: 'Share his tea instead', icon: 'tea', minutes: 5, cost: { energy: 8, hp: 3 }, brings: warm(6), says: [['driver', 'Tea is only sleep with better manners.']] },
    },
  },
  fares: {
    people: { guest: { look: 'traveller', x: -4, y: 6, name: 'Traveller' }, driver: { look: 'driver', x: 42, y: 2, name: 'Rickshaw driver', act: 'talk' }, old: { look: 'driverOld', x: -52, y: 2, name: 'Older driver', act: 'talk' } },
    things: { case: { art: 'suitcase', x: 10, y: 9 } },
    begin: stage => {
      parkAuto(1, 62, -10, Math.PI)(stage);
      parkAuto(0, -68, -10, 0)(stage);
    },
    hail: ['driver', 'Six hundred! Special price! It is very far!'],
    talk: ['guest', 'Help with the fare'],
    asks: 'He says six hundred to the garden. I can see the garden. Is that… is it a different garden?',
    endings: {
      meter: { label: 'Ask the older one to use the meter', icon: 'gig-search', brings: warm(9, 8), says: [['old', 'Meter. Of course, meter. It has been waiting for this.'], ['guest', 'Forty-one rupees. I’m keeping the receipt for ever.']] },
      bargained: { label: 'Bargain on her behalf', icon: 'argue', minutes: 5, brings: { fun: 11, xp: { charm: 10 } }, says: [['', 'Six hundred to where, the moon?'], ['driver', 'To the moon is eight hundred. Fine. Sixty. And you ruined a good story.']] },
      walked: { label: 'Walk her there', icon: 'walk', minutes: 10, brings: warm(10, 8), says: [['guest', 'I’ve been here nine days, and you’re the first person who walked.'], ['', 'She’s a bridge inspector. She had notes on all of ours.']] },
    },
  },
};
