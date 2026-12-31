import { doneToday, everDone } from '../../../life/outings/days.ts';
import { FOODS, owns, postParcel, SELLERS, type MenuId } from '../../../life/outings/wares.ts';
import { present } from '../troupe.ts';
import { onStage } from '../ground.ts';
import type { Host } from '../host.ts';
import { localPerson } from './everywhere.ts';

const between = (hour: number, from: number, to: number): boolean => hour >= from && hour < to;
const ENTRY = 30;

/** Nobody gets past him, but nobody is sent home either. */
function ticket(host: Host): () => void {
  const guard = host.voice('The gate man', 146, 238);
  return () => {
    const { player, free } = host.world;
    if (!free || doneToday(host.state, 'entry') || !between(host.hour, 10.5, 21.5) || onStage('dillihaat', player).x < 150) return;
    const pays = host.canPay(ENTRY);
    host.deed({ id: 'entry', minutes: 1, effects: {} }, '');
    if (pays) host.spend(ENTRY);
    host.world.shout(pays ? 'Thirty. Thank you. Twenty-eight states, that is almost one rupee each.' : 'Go in, go in. Today the country is free.', guard.at, guard.name, 3600);
  };
}

function shawls(host: Host): void {
  const zainab = host.voice('Zainab', 176, 182);
  const weave = { id: 'loom', minutes: 20, effects: { fun: 9, xp: { smarts: 8, charm: 6 } } };
  const buy = (): void => host.haggle(SELLERS.shawl, zainab, (sold) => {
    if (!sold) return;
    host.spend(sold.price);
    host.deed({ id: 'haggle:shawl', minutes: 15, effects: { fun: 16, xp: { charm: 10 + Math.round(sold.skill * 30) }, friends: { mom: 60 } } }, 'She folded it four times, and it went through a ring. Tomorrow it goes to Mum. The post office will ask what is inside. Weather, I shall say. For against the weather.', () =>
      host.secret('shawl', 'A shawl for Mum', 'It is on its way.', {}));
    host.world.apply(state => postParcel(state, 'shawl'));
  });
  host.spot('shawls', () => between(host.hour, 10.5, 21) ? 'Zainab and forty shawls' : null, { x: 160, y: 182 }, () => host.menu('My sister weaves, my mother embroiders, and I talk. We have each been given what we can do.', [
    ...(host.knows('shawl') ? [] : [{ id: 'shawl', icon: 'bargain' as const, label: 'A shawl, for my mother', run: buy }]),
    { id: 'loom', icon: 'seat', label: host.label('Try the loom', weave), run: () => host.deed(weave, 'I wove two centimetres. She undid three. We both felt that it had gone well.') },
  ], zainab), 26);
}

function pottery(host: Host): void {
  const potter = host.voice('Hari, potter', 262, 194);
  host.spot('wheel', () => between(host.hour, 10.5, 20.5) ? 'A turn at the wheel · ₹60 · 25 min' : null, { x: 250, y: 200 }, () => {
    if (!host.canPay(60)) return host.world.speak('Sixty rupees for a pot that I make myself. At home I make nothing, for nothing.');
    host.spend(60);
    host.play('clay', { minutes: 25, most: quality => ({ fun: 12 + Math.round(quality * 18), xp: { charm: 8, cooking: 6 + Math.round(quality * 14) } }) }, (quality) => {
      host.world.shout(quality > 0.75 ? 'That is a pot. I have a son who has been doing this for six years. I will not show it to him.' : quality > 0.4 ? 'It will hold water. Some of it.' : 'It is a very brave shape. Is it an ashtray? Say that it is an ashtray.', potter.at, potter.name, 4600);
      if (!owns(host.state, 'dillihaat')) host.world.scene.time.delayedCall(4700, () => host.souvenir());
    });
  }, 26);
}

const KITCHENS: readonly { menu: MenuId; name: string; x: number; says: string }[] = [
  { menu: 'mountain', name: 'The mountain kitchen', x: 329, says: 'Where I come from it rains for eight months. So we learned to cook.' }, { menu: 'coast', name: 'The coast kitchen', x: 419, says: 'Everything has coconut. The coconut also has coconut.' },
  { menu: 'river', name: 'The river kitchen', x: 649, says: 'Have you eaten fish today? No? Then you have not eaten today.' }, { menu: 'desert', name: 'The desert kitchen', x: 739, says: 'Eat. Then sleep. Then we talk about money.' },
];

function kitchens(host: Host): void {
  for (const { menu, name, x, says } of KITCHENS) {
    const cook = host.voice(name, x, 162);
    host.spot(menu, () => between(host.hour, 11, 21.5) ? name : null, { x, y: 176 }, () => host.eat(menu, says, cook), 26);
  }
}

function countKitchens(host: Host): void {
  if (host.knows('four-kitchens') || !KITCHENS.every(({ menu }) => FOODS[menu].some(({ id }) => everDone(host.state, 'food:' + id)))) return;
  host.secret('four-kitchens', 'Two thousand kilometres, on foot', 'You have eaten in all four kitchens of the craft market.', { fun: 16, xp: { cooking: 30 } });
}

function dancing(host: Host): void {
  const teacher = host.voice('Meera', 610, 192);
  const here = (): boolean => present('dillihaat', 'dancers', host.state.day, host.hour, 0);
  host.spot('dance', () => here() ? 'Step into the circle · 15 min' : null, { x: 534, y: 264 }, () => host.play('dance', { minutes: 15, most: quality => ({ fun: 12 + Math.round(quality * 20), energy: -8, xp: { charm: 10 + Math.round(quality * 22), fitness: 14 } }) }, quality =>
    host.world.shout(quality > 0.8 ? 'Who was that? That was you? Tell your knees that they have a job.' : quality > 0.45 ? 'You were always there one moment later. As if you had walked over from the past.' : 'You have hit nobody and apologised to everybody. For the first time, this is very good.', teacher.at, teacher.name, 4800)), 34);
}

function puppets(host: Host): void {
  const show = { id: 'puppets', minutes: 30, effects: { cash: -20, fun: 18 } };
  const plots = ['The one king wanted the other’s hat. In the end both had the wrong hat, and peace broke out.', 'There was a tiger. He was very sorry about all of it.', 'The princess had had enough, and married the drum.'];
  const open = (): boolean => present('dillihaat', 'puppets', host.state.day, host.hour, host.site.street.sky.rain);
  const master = host.voice('The puppeteer', 946, 184);
  host.spot('puppets', () => open() ? host.label('Two kings, one box', show) : null, { x: 912, y: 220 }, () => {
    if (!host.canPay(20)) return host.world.speak('Twenty rupees. I shall stand at the back and look as if I were waiting for somebody.');
    host.world.audio.cue('dhol', { volume: 0.12 });
    host.deed(show, plots[host.state.day % plots.length]);
  }, 24);
  host.spot('behind', () => open() && doneToday(host.state, 'puppets') && !host.knows('behind') ? 'Look behind the box' : null, { x: 958, y: 196 }, () => host.teller.tell([
    { '*': 'Behind the box there is one man for two kings, a tiger, a princess and the weather. He is seventy, and he is barefoot, to feel the strings.' },
    'Sh! They must not see you. For them I do not exist. It is the best job there is.',
    { me: 'Who was the voice of the second king?' },
    'My brother. He died in March. I do him a little lower than he was. He would complain.',
    { '*': 'He gives me one string to hold. At the other end a king lifts his hand, and a mat full of children waves back.' },
  ], master, () => host.secret('behind', 'The second king', 'You held a string behind the puppet box.', { fun: 20, xp: { charm: 25 } })), 22);
}

export function craftMarket(host: Host): { update(): void } {
  const toy = { id: 'toy', minutes: 5, effects: { cash: -70, fun: 12 } };
  const toys = ['A wooden elephant, as big as my thumb. He is looking at something behind me.', 'An owl with one wing longer than the other. It chose me. I have witnesses.', 'A tiger who has just heard good news. He sits next to my phone now, for balance.'];
  localPerson(host, 'meera', 'meera', { x: 610, y: 192 });
  for (const add of [shawls, pottery, kitchens, dancing, puppets]) add(host);
  host.spot('toys', () => between(host.hour, 10.5, 21) ? host.label('A painted toy', toy) : null, { x: 829, y: 178 }, () => {
    if (!host.canPay(70)) return host.world.speak('So many small faces, and I cannot take any of them home today. I explained it to the owl.');
    host.deed(toy, toys[host.state.day % toys.length]);
  }, 24);
  const enter = ticket(host);
  return {
    update: () => {
      enter();
      countKitchens(host);
    },
  };
}
