import type { WomanId } from './state.ts';
import type { Question } from './types.ts';

/** Things that can be asked on any evening, and again a month later, because the answer will be another one. */
export const SMALL: Readonly<Record<WomanId, readonly Question[]>> = {
  anjali: [
    { id: 'small:delay', ask: 'What was the delay today? Everybody has one. Mine was a balloon in the doors of coach three.', replies: [
      ['“A form that needed another form”', '(laugh) That is a signal fault. You wait, and then somebody walks along and hits it.', { interest: 2, comfort: 1 }],
      ['“Me. I did not feel like it today”', '(warm) Then the train was regulated to improve the service. That is what we say. It is allowed.', { trust: 2, comfort: 1 }],
    ] },
    { id: 'small:seat', ask: 'Window or aisle? Think about it. I have opinions on people.', replies: [
      ['“Window. I like to see what I am missing”', '(smile) Correct. There is nothing to see for nineteen stations, and then there is the curve.', { interest: 2, comfort: 1 }],
      ['“I stand. Somebody always needs it more”', '(calm) You would be surprised how few. I can see it in the mirror. I count them.', { trust: 2, interest: 1 }],
    ] },
    { id: 'small:tea', ask: 'I have half a cup left in the thermos, and it has been to the end of the line four times. Do you want it?', replies: [
      ['“Yes. It has seen more than I have”', '(laugh) Careful. It is mostly ginger by now, and a little bit of Dwarka.', { comfort: 2, interest: 1 }],
      ['“You have it. You were up at four”', '(warm) ...Half each. That is the regulation.', { trust: 1, comfort: 2 }],
    ] },
  ],
  samira: [
    { id: 'small:bite', ask: 'I was bitten twice today, and thanked once. How was yours?', replies: [
      ['“Nobody bit me. Nobody thanked me either”', '(smile) An average day, then. Give me your hand. Yes, nothing broken.', { comfort: 2, trust: 1 }],
      ['“Who thanked you?”', '(warm) A boy with a hen. He shook my hand, and then he shook the hen’s. He wanted to be fair.', { interest: 2, comfort: 1 }],
    ] },
    { id: 'small:name', ask: 'I have a new puppy with no name. He eats shoes, and he is sorry afterwards. Quickly.', replies: [
      ['“Landlord”', '(laugh) He is sorry AFTERWARDS, I said! ...No. Landlord. It suits him. Oh dear.', { interest: 3 }],
      ['“Wait a week. He will tell you”', '(warm) That is what I do. Most people name them after a biscuit in the first minute.', { trust: 2, comfort: 1 }],
    ] },
    { id: 'small:tired', ask: 'I am too tired to be interesting. Is that a problem?', replies: [
      ['“No. I can be boring for two”', '(laugh) Go on, then. Tell me about your rent. Slowly.', { comfort: 3 }],
      ['“Shall we go home early?”', '(calm) In ten minutes. I like it that you ask, and I like it here.', { trust: 2, comfort: 1 }],
    ] },
  ],
  ishita: [
    { id: 'small:hole', ask: 'They filled pothole 71 today. Without telling me. I had known it for three years. How does one feel about that?', replies: [
      ['“Proud, and a little bit robbed”', '(laugh) Exactly that! Seventy per cent proud. I have measured it.', { interest: 2, comfort: 1 }],
      ['“Is it level?”', '(warm) ...I went and looked. In my lunch break. It is level.', { interest: 2, trust: 1 }],
    ] },
    { id: 'small:list', ask: 'I have written down three good things about today. It is an exercise. I got stuck after two.', replies: [
      ['“What are the two?”', '(smile) Firstly, a dry road. Secondly, somebody asked me what the two were.', { comfort: 2, interest: 1 }],
      ['“Leave the line empty. It is honest”', '(calm) It looks untidy. ...It does look honest.', { trust: 2, comfort: 1 }],
    ] },
    { id: 'small:wall', ask: 'That wall is leaning. Two degrees. Nobody else ever sees it. Can you see it?', replies: [
      ['“Now I cannot see anything else”', '(laugh) I am so sorry. That is for life. You will never enjoy a corner again.', { interest: 2, comfort: 1 }],
      ['“No. But I believe you”', '(warm) People usually ask to see the certificate.', { trust: 3 }],
    ] },
  ],
  noor: [
    { id: 'small:scene', ask: 'What was the best scene of your day? Only the scene. No plot.', replies: [
      ['“A man shared his umbrella with a goat”', '(laugh) Did the goat hold it? I would cut to the goat.', { interest: 3 }],
      ['“This one, I think”', '(surprised) Oh. ...You cannot say that in the middle. People will think that it is the end.', { comfort: 2, interest: 1 }],
    ] },
    { id: 'small:bulb', ask: 'The lamp in my projector has got forty hours left in it. What would you show with the last forty hours?', replies: [
      ['“The one that the children ask for”', '(warm) The one with the bear. Forty hours of the bear. They would be in heaven, and I would go mad.', { comfort: 2, interest: 1 }],
      ['“I would buy a new lamp”', '(laugh) You are the producer. Every film needs one. Nobody ever claps for him.', { interest: 2, trust: 1 }],
    ] },
    { id: 'small:rain', ask: 'If it rains tomorrow, then I have no audience and a free evening. I do not know what to wish for.', replies: [
      ['“Clouds until seven, and then stars”', '(smile) You would be a very expensive weather to work with.', { interest: 2, comfort: 1 }],
      ['“Wish for the audience. I can come and sit in it”', '(warm) In the empty chair? ...No, that one is taken. The one beside it.', { trust: 2, comfort: 2 }],
    ] },
  ],
  priya: [
    { id: 'small:error', ask: 'I found a mistake today that is older than my job. It has been there for nine years and nobody noticed. Do I repair it?', replies: [
      ['“What does it do?”', '(smile) On the 29th of February it wishes everybody a happy birthday. I think that I am going to leave it.', { interest: 2, comfort: 1 }],
      ['“Yes. It has waited long enough”', '(calm) That is a kind way of looking at a mistake. I am going to use that.', { trust: 2, comfort: 1 }],
    ] },
    { id: 'small:screen', ask: 'I have not looked at a screen for two hours. I notice that I have hands. What does one do with them?', replies: [
      ['“Hold a cup. It is what everybody does”', '(laugh) So THAT is what the cups are for. It explains so much about meetings.', { interest: 2, comfort: 1 }],
      ['“Nothing. They are off duty as well”', '(warm) Off duty. All right. ...They keep typing a bit.', { comfort: 3 }],
    ] },
    { id: 'small:later', ask: 'I took one thing out of the “Later” folder today. I am not going to tell you which one. You may ask one question.', replies: [
      ['“Does it need a towel?”', '(laugh) It needs a towel. It needs a towel and a lot of courage. Thursday, at seven.', { interest: 3 }],
      ['“Did it feel good?”', '(warm) It went very quiet in there afterwards. Yes. Nine hundred and three.', { trust: 2, comfort: 1 }],
    ] },
  ],
  kavya: [
    { id: 'small:light', ask: 'Look at that wall for a moment. In four minutes it will be gone. The light, not the wall.', replies: [
      ['Look at the wall', '* You look at the wall for four minutes. Then it is only a wall again. It was worth it.', { comfort: 3 }],
      ['“Do you not want to take it?”', '(smile) I have got four thousand walls. I have only got one evening with this one.', { interest: 2, trust: 1 }],
    ] },
    { id: 'small:stranger', ask: 'The man over there, with the parcel. What is in it? You go first.', replies: [
      ['“A hat for somebody who does not wear hats”', '(laugh) His brother! And the brother will wear it once, on the telephone. Yes. That is it.', { interest: 3 }],
      ['“His lunch. He looks as though he forgot to eat it”', '(warm) ...You looked at his face. Most people look at the parcel.', { trust: 2, comfort: 1 }],
    ] },
    { id: 'small:tray', ask: 'Somebody left me a note under a saucer today, instead of a tip. Guess what it said.', replies: [
      ['“The tea was cold”', '(laugh) The tea was cold, and I was “a ray of sunshine”. Both of them were true.', { interest: 2, comfort: 1 }],
      ['“Thank you”', '(calm) Yes. Only that. I have put it with the photographs.', { comfort: 2, trust: 1 }],
    ] },
  ],
};
