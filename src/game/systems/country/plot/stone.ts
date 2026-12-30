import { ONIONS, place } from '../../../art/country/plan.ts';
import { applyEffects } from '../../../life/effects.ts';
import { farmOf } from '../../../life/farm.ts';
import { atPlot, settleLine, type Line } from '../../../life/farm/plot.ts';
import { Matter, spot, type Land, type Part } from '../land.ts';

/** Where the stone stands now, and where it stood in 1961. */
const STONE = { x: ONIONS[0] - 4, y: ONIONS[1] + 54 } as const;
const ONCE = { x: ONIONS[0] + 22, y: STONE.y } as const;

/** A boundary stone that went for a walk, and the onions on either side of it. */
export class Stone extends Matter implements Part {
  private readonly stone = this.land.stage.piece('stone', STONE);
  private readonly sapling = this.land.stage.piece('sapling', { x: STONE.x, y: STONE.y + 16 });

  constructor(land: Land) {
    super(land);
    spot(this.land, 'stone', STONE, 24, () => atPlot('stone')(this.world.state) ? 'Look at the stone' : null, () => {
      this.world.menu({
        title: 'There is a dent in the earth twenty-two paces further on, exactly as big as this stone. Between the two grow Kamla’s onions.',
        options: [
          { id: 'stone', label: 'Carry it back · six strips, as on paper' },
          { id: 'no', label: 'Leave it · five and a half will do' },
          { id: 'sapling', label: 'Plant a tree on the line, with Kamla · ₹0' },
        ],
      }, id => this.settle(id === 'stone' ? 'moved' : id === 'sapling' ? 'tree' : 'left'), { cancel: 'Not today' });
    });
    this.refresh();
  }

  private settle(line: Line): void {
    this.hands.start({
      work: line === 'left' ? { verb: 'hold', seconds: 1 } : { verb: 'turns', count: 10 },
      done: () => {
        this.world.apply(state => settleLine(state, line));
        this.refresh();
        if (line === 'moved') return this.world.speak('It weighs more than half a strip. Behind the onions somebody closes a door, quietly.', 4400);
        this.world.shout(line === 'tree' ? 'Mango. Four years until it fruits. Then we shall see who is counting.' : 'You counted. I saw you count. And you put it back.', place({ x: 530, y: 812 }), 'Kamla', 4600);
        this.world.apply(state => applyEffects(state, { fun: 8 }));
      },
    });
  }

  refresh(): void {
    const { line } = farmOf(this.world.state).plot;
    const { x, y } = place(line === 'moved' ? ONCE : STONE);
    this.stone.setPosition(x, y).setDepth(y);
    this.sapling.setVisible(line === 'tree');
  }
}
