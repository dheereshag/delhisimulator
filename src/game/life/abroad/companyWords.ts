import type { WomanId } from '../dating/state.ts';
import type { Company } from './company.ts';

/** Six people who look at the same airport and the same six streets, and see six different ones. */
export const COMPANY: Readonly<Record<WomanId, Company>> = {
  anjali: {
    halts: {
      desk: 'Passengers are kindly requested... sorry. I do that when I am nervous. I have never been the passenger.',
      gate: 'He has said “shortly” three times now. When I say shortly, I mean ninety seconds.',
      cabin: 'I would like to see the person who is driving. Only to nod. We always nod.',
      belt: 'There is a red button on this belt. I have wanted to press one all my life. I am not going to. I am only standing next to it.',
    },
    lands: {
      tokyo: 'Their train was eleven seconds late, and the driver bowed. Eleven seconds! I may never sleep again.',
      kyoto: 'The last train here is announced with a bell like a spoon on a cup. I asked whether one may take it home. The sound, not the bell.',
      alps: 'A train that climbs a mountain, with teeth in the middle of the track. Stand here a moment. I am saying good evening to it.',
      singapore: 'There is nobody at the front. I looked. The train drives by itself. I waved anyway.',
      dubai: 'No driver here either. I sat in the first row and put my hands where hers would be.',
      london: '“Mind the gap.” A hundred and sixty years, and they still mind. I could cry.',
    },
    evening: {
      title: 'Ride the last train with Anjali',
      before: [
        { '*': 'We buy two tickets to nowhere in particular and sit right at the front, where the window is.' },
        'On my line I see the dark come towards me every day, and there is nobody beside me. Look. That is what I see.',
        { '*': 'The lights come one at a time, get big, and are gone. She says the name of every signal under her breath.' },
      ],
      after: [
        { ask: 'I wanted you to know it. What do you see?', replies: [
          ['Somebody who knows what comes next', 'I do not, though. I only know how to stop. ...That is a very nice thing to think about me.'],
          ['Lights. And you, in the glass', 'Attention, please. The driver is blushing. This may lead to delays.'],
          ['That it must be lonely', 'A little, between stations. Not today.'],
        ] },
        { '*': 'At the last stop everybody gets off except us. She nods to the front of the train. Somebody up there nods back.' },
      ],
    },
  },
  samira: {
    halts: {
      desk: 'They asked about the syringes in my bag. I said, cows. He did not ask again.',
      gate: 'I have left Minister with my neighbour, and four pages. Page three is only about his ears.',
      cabin: 'Give me your hand for the start. It is not for me. I do it with everything that has a pulse of a hundred and thirty.',
      belt: 'There is a dog working in the next room. One must not coo at him. I have cooed at him, very quietly.',
    },
    lands: {
      tokyo: 'There is a café here where one can sit with owls. I went in, and came out again, and then I went back in and had a word with the manager.',
      kyoto: 'The fish come to the edge when I stand here. Somebody feeds them cake. I can tell.',
      alps: 'That cow is called Fleur, and her feet are in better shape than mine. The farmer and I have talked about hooves for an hour.',
      singapore: 'Otters! In the middle of a city! A family of nine, and the traffic waits for them. I could stay a week and say nothing.',
      dubai: 'That falcon has a passport of its own. I have seen it. The photograph is better than yours.',
      london: 'They all talk to dogs here, and nobody talks to anybody else. I know how it sounds, but I feel understood.',
    },
    evening: {
      title: 'Go to dinner with Samira',
      before: [
        { '*': 'On the way something small is sitting under a bench, with one wing hanging down. She has already taken off her scarf.' },
        'Hold the lamp. Lower. And breathe slowly, he can hear you.',
      ],
      after: [
        { '*': 'Dinner is a packet of biscuits on a kerb, and a sparrow asleep in her sleeve.' },
        { ask: 'So that was your evening out. I am sorry. It always goes like this with me.', replies: [
          ['It was the best seat in town', 'It was a kerb. ...You do mean it. You are sitting in something, by the way.'],
          ['What do we call him?', 'No names. One must not. ...Biscuit. He is called Biscuit.'],
          ['I was hungry, and I was happy', 'Both at once. That is exactly how I would have put it on the chart.'],
        ] },
        { '*': 'In the morning the sleeve is empty and the window is open. She washes a car that is not hers, and hums.' },
      ],
    },
  },
  ishita: {
    halts: {
      desk: 'Firstly, this floor is level. Secondly, I checked before you came. Thirdly, I am very excited, and I would like that noted.',
      gate: 'I have walked the whole building. One loose tile, beside the washrooms. I have left a note.',
      cabin: 'The wing is meant to bend like that. If it did not bend, I would be holding your arm. I am holding it for other reasons.',
      belt: 'The belt runs at half a metre a second. The sign says half a metre a second. Somebody signed for that, and it is true.',
    },
    lands: {
      tokyo: 'I looked for a pothole for an hour. I found one. There was a man in it, repairing it, and he apologised to me.',
      kyoto: 'That beam is four hundred years old, and there is not one nail in it. My father would have taken his hat off. I have no hat. I took my shoes off.',
      alps: 'They drilled fifty-seven kilometres through a mountain here, from both ends, and met in the middle. Eight centimetres off. I need to sit down.',
      singapore: 'It rains at four, and at ten past four the rain has gone. Where? Into a drain that somebody has CLEANED. I took a photograph of a drain.',
      dubai: 'I always want to see what is under a tower. Sand, and then the work of a great many people. The plaque only has one name on it.',
      london: 'It says here that this bridge was opened late and cost more than planned. They have written it on a SIGN. Nobody was transferred.',
    },
    evening: {
      title: 'Let Ishita show you a bridge',
      before: [
        { '*': 'It is a small one, and it is in no guide. She lies down flat on it. After a moment so do I.' },
        'Put your ear here. A bridge hums when somebody walks over it. My father showed me that on ours.',
        { '*': 'A man with a dog walks round our heads, very carefully. The bridge hums. For a long time neither of us says anything.' },
      ],
      after: [
        { ask: 'Firstly, I am happy. I have no secondly. What does one do then?', replies: [
          ['Leave it at firstly', 'Noted. It is a very short report. It is the best one I have written.'],
          ['Sing something terrible', 'Here? There are PEOPLE. ...Fine. Lie closer, then only the bridge can hear it.'],
          ['Write it down in green', 'The pen is at home. I only take him out for true things. ...I should have brought him.'],
        ] },
        { '*': 'On the way back she counts the lamps. All of them work. She squeezes my hand at every tenth one.' },
      ],
    },
  },
  noor: {
    halts: {
      desk: 'I have packed the small projector. He asked whether it is a weapon. I said that it depends on the film.',
      gate: 'Everybody here is looking at one screen, and nobody is enjoying it. I could help these people.',
      cabin: 'One screen for each of us, and everybody cries alone. No. We watch the same one, and we start together. Now.',
      belt: 'Second assistant, suitcases: somebody behind that rubber curtain. Nobody ever reads his name out.',
    },
    lands: {
      tokyo: 'A thousand people cross here at once, and nobody bumps into anybody. Who directs this? I want to shake his hand.',
      kyoto: 'It is so quiet that I can hear the credits.',
      alps: 'It looks like the painted wall behind a hero who sings. I keep waiting for somebody to roll it up.',
      singapore: 'It is so clean here that I have just apologised to a leaf.',
      dubai: 'I have counted the windows on that thing. You know that I always count. I ran out of numbers that I like.',
      london: 'They stand in line here even when there is no cinema. I feel very much at home.',
    },
    evening: {
      title: 'Help Noor with a bed sheet',
      before: [
        { '*': 'She has borrowed a sheet from the hotel and hangs it between two posts. Nobody asks for a permit, because nobody can imagine what it is.' },
        'Eleven minutes. It is the only reel that fits into my bag. A man walks home in the rain. That is all.',
      ],
      after: [
        { '*': 'By the end there are fourteen people on the ground who do not share one language. They all sigh at the same place.' },
        { ask: 'They clapped. In four languages. What do I do with that?', replies: [
          ['Read them the credits', 'All three names! ...They are clapping for the lamp man. Look at that. He ought to see this.'],
          ['Keep it for the rainy fairs', 'That pocket has a hole in it. Sew it up when we are home, and I will.'],
          ['Charge them ten rupees', 'One of them has given me a coin already. I have no idea what it is worth. I am going to frame it.'],
        ] },
        { '*': 'We fold the sheet in five movements. The hotel gets it back with grass on it, and says that it is quite all right.' },
      ],
    },
  },
  priya: {
    halts: {
      desk: 'I have a list called “Later”, and this was number four on it. I have crossed it out. I had to look up how.',
      gate: 'I am not working. I am only recording the announcement. By “kindly” everybody would be asleep.',
      cabin: 'This is the sound! Three hundred thousand people listen to this hum every night, and it is a fan in my bathroom. Do not tell them.',
      belt: 'Everybody goes quiet when it begins to move. I would like an app that does that.',
    },
    lands: {
      tokyo: 'Fourteen million people, and this street is quieter than our office. I want to write to somebody and thank them.',
      kyoto: 'I have eleven minutes of this garden now. You cough at minute nine. I am leaving it in.',
      alps: 'Cow bells! Do you know how many people have asked me for cow bells? I thought that they were joking.',
      singapore: 'At night it is the insects that are loud here, not the people. I have it all. Right at the edge you can hear somebody eating noodles.',
      dubai: 'I turned my phone off to save the battery, and then I forgot why it was off. That was three hours ago. I have never done that.',
      london: 'They say “sorry” when I stand on their foot. I have tried it four times now. It always works.',
    },
    evening: {
      title: 'Stay out past nine with Priya',
      before: [
        'I always leave at nine. By the back. You have noticed, you notice everything. ...There is no back here. It is a wall and a street lamp.',
        { '*': 'So we sit on the wall. She hums something, gets to the end of it, and begins again.' },
      ],
      after: [
        { ask: 'That is my grandmother’s. She has lost the words to it. You do not have to say anything.', replies: [
          ['Say nothing, and stay', '...That was exactly the right length of nothing.'],
          ['Hum along underneath', 'It has no second voice. ...It has one now. Do that again, I am recording it for her.'],
          ['Ask what it is called', 'She used to know. At home it is called “the one for the kettle”.'],
        ] },
        { '*': 'It is past eleven when she looks at the clock. She is so surprised that she takes a picture of it.' },
      ],
    },
  },
  kavya: {
    halts: {
      desk: 'One camera, three lenses, two socks. I had to choose.',
      gate: 'Look at the shoes. That one is going home. Those two have quarrelled. He is pretending that he does this every week.',
      cabin: 'I shall be leaning over somebody until we land, because of the window. It had better be you.',
      belt: 'In this light everybody looks like somebody’s cousin. Stand still. No, not you. The trolley.',
    },
    lands: {
      tokyo: 'When it has rained, the whole street is there twice. I have not looked up for an hour.',
      kyoto: 'There is a door up the hill that is almost the blue. Almost. I stood in front of it until a man brought me tea.',
      alps: 'I cannot photograph this. It is finished already. I took a man who was looking at it and eating an egg.',
      singapore: 'Everybody takes the tower. Turn round. There is a woman folding four hundred napkins. Look at her hands.',
      dubai: 'Wait until the dust turns gold. It takes four minutes, and then it is gone. ...Now. No, leave the phone. Look.',
      london: 'Grey, grey, grey, and then a red bus. Somebody planned that. I refuse to believe that it is only weather.',
    },
    evening: {
      title: 'Go for a walk with Kavya',
      before: [
        { '*': 'She has left the camera in the room. I keep looking at her hands. I have never seen them empty in the evening.' },
        'What I want to keep for myself I do not photograph. You know that. So tonight I have nothing with me.',
      ],
      after: [
        { '*': 'We have walked until the streets had no names that we could say. Twice she lifted her hands to her eyes, found nothing in them, and laughed.' },
        { ask: 'One picture. Not on paper. Which one do you take home?', replies: [
          ['You, laughing at your own hands', 'That one is out of focus. Good. Those are the honest ones.'],
          ['The light in that kitchen window', 'Where they were washing up and singing. I hoped that you had seen it too.'],
          ['My shoes next to yours', 'Pointing outwards, both pairs. I had noticed. I did not dare to say it.'],
        ] },
        { '*': 'Neither of us knows the way back. It takes an hour, and nobody complains.' },
      ],
    },
  },
};
