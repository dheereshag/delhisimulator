import { doneToday } from '../../../life/outings/days.ts';
import { owns, SELLERS, type SellerId } from '../../../life/outings/wares.ts';
import { present } from '../troupe.ts';
import type { Host } from '../host.ts';
import { localPerson } from './everywhere.ts';

const between = (hour: number, from: number, to: number): boolean => hour >= from && hour < to;

function books(host: Host): void {
  const thapar = host.voice('Mr. Thapar', 206, 182);
  const browse = { id: 'browse', minutes: 20, effects: { fun: 9, xp: { smarts: 16 } } };
  const found = ['I read the first page of nine books. I now know how nine things begin.', 'Inside a cookbook there was a train ticket from 1978, second class, to somewhere by the sea. I put it back. It is not finished.', 'A man beside me was reading the last page of a crime novel, and laughing. I bought nothing and thought about him all day.'];
  const buy = (id: SellerId): void => host.haggle(SELLERS[id], thapar, (sold) => {
    if (!sold) return;
    host.spend(sold.price);
    const effects = { fun: 8 + Math.round(sold.skill * 12), xp: { charm: 8 + Math.round(sold.skill * 28), smarts: 12 } };
    host.deed({ id: 'haggle:' + id, minutes: 10, effects }, id === 'novel' ? 'It was the gardener. He had written it in pencil on page one, to be helpful.' : '', id === 'songbook' ? () => host.souvenir() : undefined);
    host.friend?.verdict(sold.skill > 0.5);
  });
  host.spot('books', () => between(host.hour, 9.5, 20) ? 'Twenty metres of books' : null, { x: 262, y: 186 }, () => host.menu('By the kilo, by the metre, or by heart?', [
    { id: 'browse', icon: 'gift-book', label: host.label('Read standing up', browse), run: () => host.deed(browse, found[host.state.day % found.length]) },
    ...(owns(host.state, 'cp') ? [] : [{ id: 'songbook', icon: 'lute' as const, label: 'Ask about the old songbook', run: () => buy('songbook') }]),
    { id: 'novel', icon: 'bargain', label: 'Ask about a detective novel', disabled: doneToday(host.state, 'haggle:novel'), run: () => buy('novel') },
  ], thapar), 28);
}

function busker(host: Host): void {
  const man = host.voice('Kabir', 684, 190);
  const coin = { id: 'coin', minutes: 5, effects: { cash: -10, fun: 7 } };
  const songs = ['He played the one that everybody’s mother hums. A dozen people stopped. Some of them had not stopped for years.', 'It was a song about rain, on a day without any. I looked up anyway.', 'He forgot the third verse, and the whole pavement gave it back to him.'];
  const play = (): void => host.play('busk', { minutes: 15, most: quality => ({ fun: 10 + Math.round(quality * 18), xp: { charm: 10 + Math.round(quality * 25) }, cash: Math.round(quality * 65) }) }, (quality) => {
    host.world.shout(quality > 0.8 ? 'Where have you been? I have been playing with my foot for nine years. Half the hat is yours.' : quality > 0.45 ? 'You were late in the second verse. So was I. It is called a style.' : 'You have a very independent sense of time, brother. Keep it.', man.at, man.name, 4800);
  });
  host.spot('busker', () => present('cp', 'busker', host.state.day, host.hour, host.site.street.sky.rain) ? 'Kabir, singing' : null, { x: 690, y: 198 }, () => host.menu('I have a lute, a voice and a tin. I am short of a drum. Do you have hands?', [
    { id: 'play', icon: 'lute', label: 'Play the drum with him · 15 min', run: play },
    { id: 'coin', icon: 'token', disabled: !host.canPay(10), label: host.label('Listen, and leave a coin', coin), run: () => host.deed(coin, songs[host.state.day % songs.length]) },
  ], man), 28);
}

function cinema(host: Host): void {
  const film = { id: 'cinema', minutes: 160, effects: { cash: -180, fun: 34, energy: 8 } };
  const films = [
    'He died in the first half, and in the second half he was his own brother. I cried at both of them.', 'Three hours. There was a dance on a glacier. She was wearing a sari. I was cold for her.',
    'In the interval the lights came on, and everybody looked as though they had been woken in the same bed.', 'The villain had a white cat and very reasonable arguments.',
  ];
  host.spot('cinema', () => between(host.hour, 11.5, 20) ? host.label('The Royal', film) : null, { x: 651, y: 176 }, () => {
    if (!host.canPay(180)) return host.world.speak('A hundred and eighty for the cheap seats. I have read the poster twice. I think I know how it ends.');
    host.deed(film, films[host.state.day % films.length]);
  }, 20);
}

function underground(host: Host): void {
  const bunty = host.voice('Bunty', 852, 238);
  const listen = { id: 'escalator', minutes: 10, effects: { fun: 6 } };
  host.spot('underground', () => between(host.hour, 10.5, 20.5) ? 'The underground market' : null, { x: 822, y: 248 }, () => host.menu('Shoes, belts, chargers, watches, watches that are chargers! What does your heart need?', [
    { id: 'glasses', icon: 'bargain', label: 'These sunglasses. How much?', disabled: doneToday(host.state, 'haggle:glasses'), run: glasses },
    { id: 'down', icon: 'seat', label: host.label('Go down, come up on the other side', listen), run: () => host.deed(listen, 'Four hundred shops the size of a wardrobe. I came up again with nothing, and with a very clear picture of my own shoes.') },
  ], bunty), 30);

  function glasses(): void {
    host.haggle(SELLERS.glasses, bunty, (sold) => {
      if (!sold) return;
      host.spend(sold.price);
      host.deed({ id: 'haggle:glasses', minutes: 10, effects: { fun: 8 + Math.round(sold.skill * 14), xp: { charm: 8 + Math.round(sold.skill * 28) } } }, sold.skill > 0.6 ? 'It says RAY BEN on them. I like Ben already.' : 'I look like somebody who has paid too much for sunglasses. It is a look.');
      host.friend?.verdict(sold.skill > 0.5);
    });
  }
}

const EAR = 25_000;

/** What is said into one end of the arcade comes out at the other. Nobody designed it. */
function whispers(host: Host): void {
  let said = -Infinity;
  const now = (): number => host.world.scene.time.now;
  const waiting = (): boolean => now() - said < EAR;
  const lines = ['It came back as a question. I am sure that I had said it as a statement.', 'It took the word all the way round, and brought it back with somebody else’s “hello” on it.', 'I had whispered my own name. It sounded as if somebody was glad to see me.'];
  host.spot('whisper', () => waiting() ? null : 'The curved wall. Whisper something', { x: 908, y: 176 }, () => {
    said = now();
    host.world.audio.cue('whoosh', { volume: 0.05, rate: 0.7 });
    host.world.speak(host.friend ? `I whispered it. ${host.friend.name} is standing right here, and says: “What?”` : 'I have said something to a wall. It would be polite to go and hear what the other end makes of it.', 4200);
  }, 22);
  host.spot('ear', () => waiting() ? 'Put an ear to the wall' : null, { x: 1010, y: 176 }, () => {
    said = -Infinity;
    host.world.speak(lines[host.state.day % lines.length], 5200);
    host.secret('whisper', 'The wall that listens', 'At Connaught Place, what you whisper at one end of the arcade arrives at the other.', { fun: 16, xp: { charm: 12, smarts: 12 } });
  }, 26);
}

export function connaught(host: Host): void {
  localPerson(host, 'thapar', 'thapar', { x: 206, y: 184 });
  for (const add of [books, busker, cinema, underground, whispers]) add(host);
  const bottle = host.voice('The milk bar', 327, 164);
  const waiter = host.voice('The head waiter', 847, 164);
  const shine = { id: 'shine', minutes: 10, effects: { cash: -30, fun: 5, xp: { charm: 8 } } };
  host.spot('milk', () => between(host.hour, 8.5, 22.5) ? 'Cold milk, in glass' : null, { x: 327, y: 178 }, () => host.eat('milk', 'Coffee or strawberry? And the bottle comes back. The bottle ALWAYS comes back.', bottle), 24);
  host.spot('cafe', () => between(host.hour, 8, 21) ? 'Tea and toast, upstairs' : null, { x: 847, y: 178 }, () => host.eat('cafe', 'The table by the window? It is reserved, since 1957. Sit, sit, he never comes.', waiter), 24);
  host.spot('shine', () => present('cp', 'shine', host.state.day, host.hour, host.site.street.sky.rain) ? host.label('Have your shoes shined', shine) : null, { x: 474, y: 214 }, () => {
    if (!host.canPay(30)) return host.world.speak('My shoes and I have decided to stay honest.');
    host.deed(shine, 'I can see the columns in my left shoe, and in my right one a man who gets his shoes shined.');
  }, 22);
}

