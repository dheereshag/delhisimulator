import { patchLife } from '../../../life/index.ts';
import { doneToday } from '../../../life/outings/days.ts';
import { owns, postParcel, SELLERS } from '../../../life/outings/wares.ts';
import { present } from '../troupe.ts';
import type { Choice, Host } from '../host.ts';
import { localPerson } from './everywhere.ts';

const between = (hour: number, from: number, to: number): boolean => hour >= from && hour < to;

function breadShop(host: Host): void {
  const cook = host.voice('The cook', 299, 160);
  const challenge = (): Choice => ({
    id: 'challenge', icon: 'food-flatbread', disabled: !host.canPay(120), label: 'Eat against the clock · ₹120 · 15 min', run: () => {
      host.spend(120);
      host.play('eat', { minutes: 15, most: quality => ({ hp: 14, fun: 8 + Math.round(quality * 18), energy: 4 }) }, (quality, { score }) => {
        const words = quality > 0.75 ? `${score}. Without water. My father’s name is on that wall, and tomorrow yours is under it.` : quality > 0.4 ? `${score}. That is a good lunch. It is not a record.` : `${score}. My niece has eaten ${score + 2}. She is six.`;
        host.world.shout(words, cook.at, cook.name, 4800);
      });
    },
  });
  host.spot('bread', () => between(host.hour, 11, 23) ? 'Stuffed Bread Lane' : null, { x: 299, y: 174 }, () => host.eat('bread', 'Potato, cauliflower, radish, cheese, banana, or all of them in the wrong order?', cook, [challenge()]), 30);
}

function rickshaws(host: Host): void {
  const { world } = host;
  const puller = host.voice('Salim', 640, 182);
  const ride = { id: 'rickshaw-ride', minutes: 25, effects: { cash: -60, fun: 16 } };
  const words = ['He knew every pothole by its first name. At the mosque he rang the bell, for the mosque.', 'We went through a gap that was narrower than us. I have thought about it since. We were on the other side.', 'He told me about his daughter. She is going to be an engineer. She has already repaired the bell.'];
  host.spot('rickshaw', () => between(host.hour, 7, 22) ? 'Salim and his rickshaws' : null, { x: 640, y: 196 }, () => host.menu('Fort? Mosque? Or do you want to find out what my legs do all day?', [
    { id: 'ride', icon: 'seat', disabled: !host.canPay(60), label: host.label('A round through the lanes', ride), run: () => host.deed(ride, words[host.state.day % words.length]) },
    { id: 'pedal', icon: 'walk', label: 'Change places · 20 min', run: () => pedal() },
  ], puller), 28);

  function pedal(): void {
    host.play('weave', { minutes: 20, most: quality => ({ fun: 8 + Math.round(quality * 16), energy: -8, xp: { riding: 10 + Math.round(quality * 25), fitness: 15 }, cash: Math.round(quality * 60) }) }, (quality) => {
      const said = quality > 0.75 ? 'Nobody screamed! Here, your half. If the office ever throws you out, you know where the pedals are.' : quality > 0.4 ? 'The lady is alive, and so is the cake. Mostly. Here is your share.' : 'The lady walked the last part. She said that it was faster, and drier.';
      world.shout(said, puller.at, puller.name, 4600);
    });
  }
}

function brass(host: Host): void {
  const kohli = host.voice('Mr. Kohli', 570, 162);
  host.spot('brass', () => between(host.hour, 10.5, 20.5) ? 'Brass and Bells' : null, { x: 570, y: 176 }, () => {
    if (owns(host.state, 'chandni')) return host.world.shout('Does it still ring? Of course it still rings. It will ring at your grandchildren.', kohli.at, kohli.name, 4000);
    host.haggle(SELLERS.brass, kohli, (sold) => {
      if (!sold) return;
      host.spend(sold.price);
      host.deed({ id: 'haggle:brass', minutes: 10, effects: { fun: 6 + Math.round(sold.skill * 12), xp: { charm: 10 + Math.round(sold.skill * 30) } } }, '', () => host.souvenir());
      host.friend?.verdict(sold.skill > 0.5);
    });
  }, 24);
}

/** Everybody goes up coughing and comes down quiet. */
function spiceStairs(host: Host): void {
  host.spot('spice', () => between(host.hour, 8, 19) ? 'Up through the spice market · 20 min' : null, { x: 791, y: 172 }, () => {
    const sunset = between(host.hour, 16.75, 18.5);
    host.world.occupy(true);
    for (const [i, at] of [0, 700, 1500].entries()) host.world.scene.time.delayedCall(at, () => {
      host.world.float(['Achoo', 'ACHOO', 'Bless me'][i], 'info');
      host.world.audio.cue('whoosh', { volume: 0.08, rate: 1.3 + i * 0.1 });
    });
    host.world.scene.time.delayedCall(2300, () => {
      host.world.occupy(false);
      host.deed({ id: 'spice', minutes: 20, effects: { fun: 14, energy: -4 } },
        sunset ? 'The roof. The whole old town is having its tea up here, ten thousand roofs of it, and somewhere a man is calling his pigeons home by name.' : 'Forty kilos of chilli, in sacks, in a stairwell. On the roof I could see all of Old Delhi, as soon as I could see.', () => {
          if (sunset) host.secret('spice-roof', 'Ten thousand roofs', 'You found the roof over the spice market at sunset.', { fun: 20, xp: { charm: 20 } });
        });
    });
  }, 26);
}

const doorOpen = ({ hour }: Host): boolean => between(hour, 16, 18);

/** The door that is only a door for twenty-two hours a day. */
function blueDoor(host: Host): void {
  const lady = host.voice('Mrs. Akhtar', 443, 160);
  const stay = { id: 'courtyard', minutes: 30, effects: { fun: 16, energy: 8, hp: 5 } };
  host.spot('door', () => doorOpen(host) ? 'The blue door is open' : 'The blue door', { x: 443, y: 174 }, () => {
    if (!doorOpen(host)) return host.world.speak('Shut, and it has been painted shut twice. But the step is worn, and somebody has watered it. Around four, perhaps.', 5000);
    if (host.knows('courtyard')) return host.deed(stay, 'The parrot knows my name now. It uses it for everybody.');
    host.teller.tell([
      { '*': 'Behind the door there is a passage, and behind the passage there is a hundred years ago. A courtyard, a lemon tree, a swing.' },
      'You have come for the electricity?',
      { me: 'No. The door was open.' },
      'It is open from four to six. My husband liked to see who would come in. In thirty years it has been eleven people, and one goat.',
      { me: 'And today?' },
      'You make twelve. Sit. The tea is from three o’clock, but the tree is from 1911.',
      { '*': 'You cannot hear the street. It is six metres away. You can hear a lemon thinking about it.' },
    ], lady, () => host.deed(stay, '', () => host.secret('courtyard', 'The twelfth visitor', 'The blue door in Old Delhi is open from four to six.', { fun: 14, xp: { charm: 25 } })));
  }, 22);
}

function pigeons(host: Host): void {
  const feed = { id: 'grain', minutes: 10, effects: { cash: -20, fun: 12 } };
  host.spot('grain', () => between(host.hour, 6.5, 18.5) ? host.label('Feed the pigeons', feed) : null, { x: 988, y: 184 }, () => {
    if (!host.canPay(20)) return host.world.speak('Twenty rupees for grain. The pigeons are having a better month than I am.');
    host.world.audio.cue('wings', { volume: 0.16 });
    host.deed(feed, doneToday(host.state, 'grain') ? 'They have told their friends.' : 'They went up all at once, and for a moment there was a second sky, and it was flapping.');
  }, 26);
}

/** Nobody asks who he is. They only ask whether he could sit a little to the left. */
function quilts(host: Host): void {
  const sit = { id: 'quilts', minutes: 20, effects: { fun: 14, energy: 6, hp: 3, xp: { charm: 10 } } };
  const lines = [
    'One of them lifted a corner of his quilt, without interrupting himself. There were four of us, and three quilts, and it was enough.', 'They burnt half a chair. Then we discussed whose chair it had been. It had been mine, for the last ten minutes.',
    'He pulls a cart all day, and he comes from a village with a river. He described the river until everybody was warm.',
  ];
  host.spot('quilts', () => present('chandni', 'quilts', host.state.day, host.hour, host.site.street.sky.rain) ? host.label('Sit down by the fire', sit) : null, { x: 918, y: 224 }, () =>
    host.deed(sit, lines[host.state.day % lines.length], () => host.world.apply(state => patchLife(state, 'comfort', { soaked: 0 }))), 28);
}

function turbans(host: Host): void {
  const wear = { id: 'turban', minutes: 10, effects: { fun: 9, xp: { charm: 6 } } };
  const words = ['Nine metres of orange. In the mirror stood somebody who owns horses.', 'He tied it in half a minute. I have been tying my shoes for twenty years and it takes me longer.', 'I asked whether it suited me. He looked for a long time and said that it was very good cloth.'];
  host.spot('turban', () => between(host.hour, 10.5, 20.5) ? host.label('Try on a turban', wear) : null, { x: 506, y: 178 }, () => host.deed(wear, words[host.state.day % words.length]), 20);
}

export function oldDelhi(host: Host): { update(): void } {
  const write = { id: 'typed', minutes: 20, effects: { cash: -20, fun: 10 } };
  localPerson(host, 'naseem', 'naseem', { x: 208, y: 168 }, () => [
    { id: 'write', icon: 'postcard', disabled: !host.canPay(20) || doneToday(host.state, 'typed'), label: host.label('Have a letter typed to Mum', write), run: () => {
      host.world.audio.cue('tick', { volume: 0.12 });
      host.deed(write, 'He read it back to me aloud. It was what I had said, only true.');
      host.world.apply(state => postParcel(state, 'typed'));
      host.secret('typed-letter', 'Yours, typed', 'Naseem has written to Mum for you.', { friends: { mom: 20 } });
    } },
  ]);
  for (const add of [breadShop, rickshaws, brass, spiceStairs, blueDoor, pigeons, quilts, turbans]) add(host);
  const vendor = host.voice('The syrup man', 378, 162);
  host.spot('syrup', () => between(host.hour, 8, 22.5) ? 'Hot syrup spirals' : null, { x: 378, y: 176 }, () => host.eat('syrup', 'Since 1884. The oil has been changed. Once. I was there.', vendor), 24);
  return { update: () => host.site.view.reveal('openDoor', doorOpen(host)) };
}
