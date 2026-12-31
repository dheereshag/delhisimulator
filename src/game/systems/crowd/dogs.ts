import { DOGS } from '../../city/animals.ts';
import { clearLine } from '../../city/ground.ts';
import { pet, petted, PETTING } from '../../city/pets.ts';
import type { Point, Spot } from '../world.ts';
import type { Figure } from './figure.ts';
import { between, pick, type Life, type Street } from './street.ts';

type Mood = 'nap' | 'sit' | 'trot' | 'greet' | 'chase';

interface Dog extends Point {
  coat: string;
  name: string;
  home: Point;
  mood: Mood;
  left: number;
  goal: Point | null;
  right: boolean;
  bark: number;
  figure: Figure | null;
}

const LINES = [
  'Tail at full speed. Best review I got this week.', 'He sniffed my hand and found it satisfactory.', 'We both pretended this was not needed.',
  'He has more friends on this road than I have contacts.', 'Fifteen seconds with him and the day resets.',
];

const PET_REACH = 26;
const TROT = 46;
const FAST = 70;

/** The real residents. They sleep through everything except a scooter in a hurry. */
export class Dogs implements Life {
  private readonly street: Street;
  private readonly dogs: Dog[];
  private readonly paw: Spot;
  private near: Dog | null = null;

  constructor(street: Street) {
    this.street = street;
    this.dogs = DOGS.map(([coat, name, x, y]) => ({
      coat, name, x, y, home: { x, y }, mood: 'nap', left: between(3, 20), goal: null, right: Math.random() < 0.5, bark: 0, figure: null,
    }));
    this.paw = street.world.addSpot({
      id: 'city-dog', at: { x: 0, y: 0 }, radius: PET_REACH, prompt: () => this.near ? `Pet ${this.near.name}` : null, use: () => this.pet(),
    });
  }

  update(dt: number): void {
    this.near = null;
    let closest = PET_REACH;
    for (const dog of this.dogs) {
      if (!this.street.inView(dog, 90)) {
        if (dog.figure) this.street.wardrobe.give([dog.figure]);
        dog.figure = null;
        continue;
      }
      dog.figure ??= this.street.wardrobe.take(1)[0];
      this.live(dog, dt);
      const away = this.street.toPlayer(dog);
      if (away < closest && !petted(this.street.world.state, dog.name)) [this.near, closest] = [dog, away];
    }
    if (this.near) [this.paw.at.x, this.paw.at.y] = [this.near.x, this.near.y];
  }

  private live(dog: Dog, dt: number): void {
    dog.left -= dt;
    dog.bark -= dt;
    this.react(dog);
    if (dog.goal) this.run(dog, dog.goal, dt);
    else if (dog.left <= 0) this.decide(dog);
    this.draw(dog);
  }

  /** Runs after anything fast, and comes over to anybody slow. */
  private react(dog: Dog): void {
    const { street } = this;
    const { player } = street.world;
    const away = street.toPlayer(dog);
    if (dog.mood === 'chase' || dog.mood === 'greet') return;
    if (street.riding && Math.abs(street.world.speed) > FAST && away < 80) {
      Object.assign(dog, { mood: 'chase', left: 1.8, bark: 0, goal: this.toward(dog, player, 60) });
    } else if (!street.riding && away < 60 && away > 18 && dog.mood !== 'nap' && !petted(street.world.state, dog.name)) {
      Object.assign(dog, { mood: 'greet', left: 6, goal: this.toward(dog, player, away - 15) });
    }
  }

  private toward(dog: Dog, { x, y }: Point, reach: number): Point | null {
    const far = Math.hypot(x - dog.x, y - dog.y) || 1;
    const goal = { x: dog.x + (x - dog.x) / far * reach, y: dog.y + (y - dog.y) / far * reach };
    return clearLine(dog, goal) ? goal : null;
  }

  private run(dog: Dog, goal: Point, dt: number): void {
    const [dx, dy] = [goal.x - dog.x, goal.y - dog.y];
    const far = Math.hypot(dx, dy);
    const pace = dog.mood === 'chase' ? 120 : TROT;
    if (far < 2) {
      dog.goal = null;
      return;
    }
    dog.x += dx / far * Math.min(far, pace * dt);
    dog.y += dy / far * Math.min(far, pace * dt);
    if (Math.abs(dx) > 1) dog.right = dx > 0;
  }

  private decide(dog: Dog): void {
    const { hour } = this.street;
    const sleepy = hour > 12 && hour < 16 ? 0.8 : hour > 21 || hour < 5 ? 0.35 : 0.5;
    dog.mood = Math.random() < sleepy ? 'nap' : pick(['sit', 'trot', 'trot'] as const);
    dog.left = dog.mood === 'nap' ? between(14, 34) : between(3, 8);
    if (dog.mood !== 'trot') return;
    const goal = { x: dog.home.x + between(-70, 70), y: dog.home.y + between(-34, 34) };
    dog.goal = clearLine(dog, goal) ? goal : null;
  }

  private draw(dog: Dog): void {
    const { now } = this.street;
    const barking = dog.mood === 'chase' && Math.floor(now * 5) % 2 === 0;
    if (barking && dog.bark <= 0) {
      dog.bark = 0.7;
      this.street.world.audio.cue('bark', { volume: 0.08, rate: between(0.9, 1.15) });
    }
    const still = dog.mood === 'nap' ? 3 + Math.floor(now * 0.8 + dog.home.x) % 2 : dog.mood === 'trot' ? 0 : 2;
    const frame = barking ? 5 : dog.goal ? Math.floor(now * 9) % 2 : still;
    dog.figure!.show({ frame: `${dog.coat}:${frame}`, x: Math.round(dog.x), y: Math.round(dog.y), flip: !dog.right, shade: 20 });
  }

  private pet(): void {
    const dog = this.near;
    if (!dog) return;
    const { world } = this.street;
    Object.assign(dog, { mood: 'sit', left: 5, goal: null, right: world.player.x > dog.x });
    world.apply(state => pet(state, dog.name));
    world.audio.cue('pop');
    world.float(`Fun +${PETTING}`, 'good', dog);
    world.speak(pick(LINES));
  }
}
