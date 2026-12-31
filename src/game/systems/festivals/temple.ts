import { PLACES } from '../../places.ts';
import type { Planner } from './party.ts';
import { talk, type Line } from './talk.ts';

const [LEFT, TOP] = PLACES.gurudwara.rect;
/** At the hatch under the words FREE MEALS, and where the path comes nearest to the water. */
const KITCHEN = { x: LEFT + 214, y: TOP + 122 } as const;
const WATER = { x: LEFT + 116, y: TOP + 184 } as const;

/** What everybody has set on the water since dusk, measured from the path, and last of all his own. */
const LAMPS = [[-104, -10], [-92, 4], [-83, -13], [-73, 10], [-66, -4], [-56, 6], [-51, -14], [-42, 11], [-36, 0]] as const;
const AFLOAT = [17.5, 23.5] as const;

const WALK: ReadonlyArray<readonly Line[]> = [
  [['An old man', 'Were you in the kitchen today? You have flour on your ear.'], 'I rolled. They were not all round.', ['An old man', 'Nobody has ever sent one back for that.'], 'We stood there for a while. The water had all the lamps in it, and did not spill one.'],
  [['An old man', 'The same ear.'], 'The same flour, I think.', ['An old man', 'My wife rolled here for forty years. I come for the sound of it.'], 'You could hear it from the water. Wood on wood, like somebody walking and not getting tired.'],
];
const NOTES = ['They do not take photographs in the kitchen, so I drew it afterwards. It is mostly hands.', 'I drew it again. More hands. One of them is mine, I think.', 'I have stopped drawing the bread round.'];

export const temple: Planner = party => {
  const { world, since, today } = party;
  if (since >= -1 && since <= 0) for (const x of [60, 124, 188]) party.put('marigolds', { x: LEFT + x, y: TOP + 76 }, { shadow: false, depth: TOP + 115 });
  if (today) party.invite([
    { who: 'visitorWoman', x: 1360, y: 1888, act: 'stand', hours: [8, 21] }, { who: 'visitor', x: 1376, y: 1892, act: 'stand', hours: [8, 21] }, { who: 'patkaBoy', x: 1282, y: 1900, act: 'stand', hours: [8, 21] },
    { who: 'sardarElder', x: WATER.x - 12, y: WATER.y - 4, act: 'stand', hours: [17.5, 21.5] },
    { who: 'sardar', x: KITCHEN.x - 34, y: KITCHEN.y + 6, act: 'stand', hours: [8, 21], name: 'A volunteer', says: ['Sit anywhere. Everybody sits on the same floor, so there is no best place.', 'Nine thousand people today. We started at two in the morning. Nobody is tired. Ask me tomorrow.'] },
  ]);
  const lamps = today ? LAMPS.map(([dx, dy]) => {
    const at = { x: WATER.x + dx, y: WATER.y + dy };
    return { at, image: party.put('lamp', at, { shadow: false }).setVisible(false), glow: party.light(at.x, at.y - 3, 0.4, { strength: 0.5, burning: false }) };
  }) : [];

  function flour(): void {
    party.hands.start({ work: { verb: 'balance', seconds: 6 }, done: () => party.finish('flour', { fun: 6 }, { says: '"Put it with the others." There are thirty sacks. All of them were carried here by somebody.', ms: 4800 }) });
  }

  function kitchen(): void {
    world.play('kitchen', { look: world.player.texture.key }, ({ finished }) => {
      if (finished) party.finish('kitchen', { energy: -8, stats: { seva: 1 } }, { says: 'Nobody said well done. Somebody handed me a plate, and moved up.', ms: 5000 });
    });
  }

  function evening(): void {
    talk(party, party.yearly(WALK), () => {
      party.finish('water');
    }, { x: WATER.x - 12, y: WATER.y - 4 });
  }

  /** They rise and fall a little, each in its own time. */
  function float(): void {
    const dark = party.hour >= AFLOAT[0] && party.hour < AFLOAT[1];
    for (const [i, { at, image, glow }] of lamps.entries()) {
      const lit = dark && (i < lamps.length - 1 || party.did('water'));
      if (glow.burning !== lit) {
        glow.burning = lit;
        party.relight();
      }
      image.setVisible(lit).setFrame(`lamp:${1 + Math.floor(clock * 3 + i) % 2}`).setY(at.y + Math.round(Math.sin(clock * 1.3 + i * 2)));
    }
  }

  let clock = 0;
  return {
    moments: [
      { id: 'flour', when: [-3, -1], hours: [8, 20], title: 'Flour for the big kitchen', icon: 'fest-bread', needs: 'flour', at: KITCHEN, prompt: 'Carry the flour in', start: flour },
      { id: 'kitchen', when: [0, 0], hours: [9, 20.5], title: 'Help in the temple kitchen', icon: 'fest-bread', at: KITCHEN, prompt: 'Wash your hands and help', start: kitchen },
      { id: 'water', when: [0, 0], hours: [17.75, 21.5], title: 'Lamps by the water', icon: 'festival-lamp', at: { x: WATER.x + 6, y: WATER.y }, radius: 26, prompt: 'Stand by the water for a while', start: evening },
    ],
    note: () => party.recall(NOTES, ['kitchen'], 'I came only for the evening. Everybody by the water had flour on their ears, and I had none. Next year.'),
    update(dt) {
      clock += dt;
      float();
    },
  };
};
