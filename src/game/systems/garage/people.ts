import type Phaser from 'phaser';
import { friends } from '../../art/friends.ts';
import { person, type Look } from '../../art/people.ts';
import type { SitterId } from '../../life/garage/company.ts';
import type { RoomId } from '../../life/garage/rooms.ts';
import { registerSprite } from '../../textures.ts';
import type { Point, World } from '../world.ts';

const FACES = {
  ritu: { shirt: '#c43c6a', pants: '#33415f', longHair: true, skin: '#a87048' },
  nikhil: { shirt: '#1f5f58', pants: '#2a2c33', jacket: '#2a3638', glasses: true, skin: '#cb9a72' },
  joseph: { shirt: '#3c5054', pants: '#33343d', cap: '#7ff0b4', moustache: true, skin: '#7d4e33' },
  rao: { shirt: '#26549a', pants: '#26549a', longHair: true, glasses: true, hair: '#6d6561', skin: '#96623e' },
  cyrus: { shirt: '#f1ede2', pants: '#1f2028', jacket: '#24232b', tie: '#b99a5e', hair: '#a7a098', skin: '#dcb491' },
  devendra: { shirt: '#7d8f9a', pants: '#33415f', cap: '#33415f', moustache: true, skin: '#7d4e33' },
  firoz: { shirt: '#e8d9b0', pants: '#5a4438', jacket: '#6b3a5c', moustache: true, hair: '#8d8576', skin: '#a87048' },
  mithun: { shirt: '#e8a030', pants: '#5a4a3f', cap: '#c43c33', moustache: true, hair: '#c9c4bc', skin: '#7d4e33' },
  bhushan: { shirt: '#f1ede2', pants: '#33343d', tie: '#c43c33', moustache: true, skin: '#96623e' },
  mohinder: { shirt: '#8a6f5a', pants: '#4a3a34', glasses: true, hair: '#c9c4bc', skin: '#7d4e33' },
  wife: { shirt: '#e0762c', pants: '#7a3550', longHair: true, skin: '#b97f56' },
  husband: { shirt: '#6f9fb8', pants: '#33343d', skin: '#a87048' },
  sunil: { shirt: '#7c93a6', pants: '#6b5a48', cap: '#a8452f', skin: '#643d29' },
  tall: { shirt: '#e8e6df', pants: '#33343d', tie: '#33588f', skin: '#a87048' },
  wide: { shirt: '#dcd6c6', pants: '#3f3a38', tie: '#7d2f3a', moustache: true, skin: '#96623e' },
  mother: { shirt: '#b0487c', pants: '#b0487c', longHair: true, hair: '#4a4240', skin: '#b97f56' },
} satisfies Record<string, Look>;

/** People he knows already look here the way they look everywhere else. */
const KNOWN = { rohit: 'person-out-rohit', gupta: 'person-out-general_store', mishra: 'person-out-uncle', sushma: 'person-out-aunty' } as const;

export type PersonId = keyof typeof FACES | keyof typeof KNOWN;

/** Which picture of somebody looks down, up, left or right. */
const [DOWN, UP, LEFT, RIGHT] = [0, 3, 6, 9];

export function stand(world: World, id: PersonId, { x, y }: Point): Phaser.GameObjects.Image {
  registerSprite(world.scene, `garage-${id}`, id in KNOWN ? friends[KNOWN[id as keyof typeof KNOWN]] : person(FACES[id as keyof typeof FACES]));
  const image = world.scene.add.image(x, y, `garage-${id}`, DOWN).setOrigin(0.5, 1).setDepth(y);
  world.shadow(image, true);
  return image;
}

/** Turns somebody towards something. */
export function face(image: Phaser.GameObjects.Image, { x, y }: Point): void {
  const [dx, dy] = [x - image.x, y - image.y];
  image.setFrame(Math.abs(dx) > Math.abs(dy) * 1.3 ? (dx < 0 ? LEFT : RIGHT) : dy < -4 ? UP : DOWN);
}

export interface Seller {
  person: PersonId;
  name: string;
  /** Who sits beside him in a car on a test drive. Nobody rides pillion with a customer. */
  sitter: SitterId | null;
  hello: string;
  /** Said when the sheet is handed over. */
  sheet: string;
  sold: string;
  leave: string;
  /** Share of the price that is his to give, and how many lines he writes by hand. */
  room: number;
  tricks: number;
}

export const SELLERS: Record<RoomId, Seller> = {
  wheels: {
    person: 'ritu', name: 'Ritu', sitter: null, room: 0.05, tricks: 3,
    hello: 'Come, come. Touch everything. Sixty-five to the litre, ninety-five a litre, eleven kilometres a day: sixteen rupees. Tea is ten. You see?',
    sheet: 'Printed is printed. Blue ink is me.', sold: 'Seven minutes. My father took a whole afternoon to sell one of these.',
    leave: 'Go, think. Thinking is free. Petrol goes up on Monday.',
  },
  electric: {
    person: 'nikhil', name: 'Nikhil', sitter: null, room: 0.035, tricks: 3,
    hello: 'Welcome to the ecosystem. We do not say scooter. We say the product, and it says nothing at all.',
    sheet: 'No road tax, no registration fee. Sales tax, five percent. Nobody escapes, sir. Some only bend.', sold: 'You have joined the ecosystem. There is a password. It is on the way.',
    leave: 'The future will still be here. It closes at eight.',
  },
  family: {
    person: 'rao', name: 'Mrs. Rao', sitter: 'rao', room: 0.055, tricks: 4,
    hello: 'Sit. Something cold? Twenty-two years I have sold cars, and nobody has bought a good one standing up. Now tell me what you earn, and I will tell you what you want.',
    sheet: 'Read it slowly. I like people who read it slowly.', sold: 'Drive it home the long way. Everybody does. Nobody admits it.',
    leave: 'Buy the one you can afford in a bad month. I will be here in the good one.',
  },
  marble: {
    person: 'cyrus', name: 'Cyrus', sitter: 'cyrus', room: 0.03, tricks: 4,
    hello: 'Good afternoon. We do not have prices here. We have a figure, and it is written down only once.',
    sheet: 'One dislikes paper. But the government insists.', sold: 'It has been waiting for you, sir. It did not know your name, but it had a feeling.',
    leave: 'Of course, sir. The door is the heavy one.',
  },
};
