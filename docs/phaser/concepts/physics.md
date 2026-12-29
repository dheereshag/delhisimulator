# Physics

[Original](https://phaser.io/oss/docs/phaser/concepts/physics) · [Guide](../README.md)

Phaser has two physics systems built in: [Arcade Physics](physics/arcade.md) and [Matter Physics](physics/matter.md). A Scene reaches Arcade Physics as `this.physics` and Matter Physics as `this.matter`.

## Arcade Physics

[Arcade Physics](physics/arcade.md) is the light, fast one. A body is a rectangle or a circle. A rectangle never rotates, even if its Game Object does. You move a body by setting its velocity or acceleration, in pixels per second, and you say which things collide by adding colliders between them.

Pick it for platformers, top-down games, shooters, bullets, pickups and tile maps. It collides with Tilemap Layers directly, and it handles thousands of bodies.

It isn't a full simulation. Bodies which rest on each other in a stack can jitter or sink, and nothing tips over, rolls or swings.

```js
const player = this.physics.add.sprite(100, 300, 'hero');
const platforms = this.physics.add.staticGroup();

platforms.create(400, 568, 'ground');

this.physics.add.collider(player, platforms);

player.setVelocityX(200);
```

## Matter Physics

[Matter Physics](physics/matter.md) is a full rigid body system. Phaser bundles its own version of Matter.js 0.20. A body can be any shape: a rectangle, a circle, a polygon, or several parts joined into one body. Bodies rotate, have mass, friction and bounce, stack, and can sleep when they come to rest. Constraints join bodies together as joints, springs and chains.

Pick it when the physics is the game: stacking and knocking things over, slopes and rolling, ragdolls, vehicles, ropes and physics puzzles.

It costs more for each body than Arcade Physics does, and it takes more tuning. In Matter everything collides with everything else unless you filter it out.

```js
this.matter.world.setBounds();

const crate = this.matter.add.image(400, 100, 'crate');
const ball = this.matter.add.image(420, 0, 'ball', null, { shape: 'circle', restitution: 0.8 });

crate.setVelocityX(5);
```

## Which one to pick

| | Arcade Physics | Matter Physics |
| --- | --- | --- |
| Shapes | Rectangles and circles | Any convex or concave shape, compound bodies |
| Rotation | The body doesn't rotate | Bodies rotate, and have inertia |
| Stacking | Unstable | Stable |
| Joints and springs | No | Yes, with constraints |
| Tile maps | Collides with a Tilemap Layer | Makes a static body for each colliding tile |
| What collides | Only what you add a collider for | Everything, unless filtered |
| Velocity | Pixels per second | Pixels per step of 1/60th of a second |
| Cost | Low | Higher |

If you aren't sure, start with Arcade Physics. Most 2D games don't need more.

## Enabling physics

Set the default system in the Game Config. It is then started in every Scene. Each system takes its settings from an object of the same name.

```js
const config = {
    type: Phaser.AUTO,
    width: 1024,
    height: 768,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 900 },
            debug: true
        }
    },
    scene: Game
};

const game = new Phaser.Game(config);
```

A Scene can ask for a system of its own, or change the settings, in its Scene config. The Scene's settings are merged over those of the game.

```js
class Level extends Phaser.Scene
{
    constructor ()
    {
        super({
            key: 'Level',
            physics: {
                matter: {
                    gravity: { y: 0.5 }
                }
            }
        });
    }
}
```

With `debug: true` the system draws the outline of every body, which is the quickest way to see why things do or don't collide.

## Adding physics to Game Objects

A Game Object has no physics until you give it a body. A background image or a logo doesn't need one. A player does.

Each system has a factory which makes a Game Object with a body in one call, and a method which adds a body to a Game Object you already have.

```js
//  Arcade Physics
const hero = this.physics.add.sprite(100, 100, 'hero');
const zone = this.physics.add.existing(this.add.zone(400, 300, 64, 64));

//  Matter Physics
const crate = this.matter.add.sprite(100, 100, 'crate');
const block = this.matter.add.gameObject(this.add.rectangle(400, 300, 64, 64, 0xff0000));
```

## Using both systems

The two systems are separate. An Arcade Physics body can't collide with a Matter body, and a Game Object can only have a body from one of them.

Both can run in the same Scene. Start the second one from the Scene config, as above. The Game Objects of each move and collide among themselves, and ignore those of the other.

## Tutorials

- [Basic Platformer Jumping](https://phaser.io/tutorials/game-mechanics/jumping): a jump from one upward velocity and gravity, with Arcade Physics
- [Friction & Ice](https://phaser.io/tutorials/game-mechanics/friction-and-ice): rough ground and slippery ice, from Arcade Physics drag and acceleration
- [Ball Angles](https://phaser.io/tutorials/game-mechanics/ball-angles): a Breakout ball which bounces off the paddle at an angle you control
- [Rigid Body Stacking](https://phaser.io/tutorials/game-mechanics/rigid-body-stacking): towers of Matter bodies which stay standing
- [Ragdoll](https://phaser.io/tutorials/game-mechanics/ragdoll): a figure of ten Matter bodies joined with pin joints
- [Slingshot Physics Puzzles](https://phaser.io/tutorials/game-mechanics/physics-puzzles): a Matter slingshot which fires at a tower of crates
