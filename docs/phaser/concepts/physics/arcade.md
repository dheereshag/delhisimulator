# Arcade Physics

[Original](https://phaser.io/oss/docs/phaser/concepts/physics/arcade) · [Guide](../../README.md)

Arcade Physics is the light, fast physics system in Phaser. A body is a rectangle or a circle. It moves by velocity and acceleration, and a rectangle never rotates, even if its Game Object does. It suits platformers, top-down games and shooters. For bodies which rotate, stack or hang from joints, use [Matter Physics](matter.md).

A Scene reaches it as `this.physics`. `this.physics.add` makes physics Game Objects, groups and colliders. `this.physics.world` is the World, which holds the bodies and steps them.

Velocity is in pixels per second. Acceleration, gravity and drag are in pixels per second squared. Angular values are in degrees.

Arcade Physics and Matter Physics are separate. A Game Object can have a body from only one of them, and the bodies of one never collide with the bodies of the other. Both can run in the same Scene.

## Quick start

A player which runs and jumps on static platforms.

```js
class Game extends Phaser.Scene
{
    create ()
    {
        const { width, height } = this.scale;

        this.platforms = this.physics.add.staticGroup();
        this.platforms.create(width / 2, height - 16, 'ground').setDisplaySize(width, 32).refreshBody();
        this.platforms.create(700, 500, 'ground');

        this.player = this.physics.add.sprite(100, height - 200, 'hero');
        this.player.setCollideWorldBounds(true);

        this.physics.add.collider(this.player, this.platforms);

        this.cursors = this.input.keyboard.createCursorKeys();
    }

    update ()
    {
        const { left, right, up } = this.cursors;

        this.player.setVelocityX(left.isDown ? -200 : right.isDown ? 200 : 0);

        if (up.isDown && this.player.body.blocked.down)
        {
            this.player.setVelocityY(-520);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 1024,
    height: 768,
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 900 }, debug: false }
    },
    scene: Game
};

const game = new Phaser.Game(config);
```

## Arcade World

The World holds every body, moves them each step, runs the colliders and emits the physics events. Each Scene which uses Arcade Physics has its own World, at `this.physics.world`.

### Configuration

Set `default: 'arcade'` in the `physics` object of the Game Config to start Arcade Physics in every Scene.

```js
const config = {
    // ...
    physics: {
        default: 'arcade'
    },
    // ...
};

const game = new Phaser.Game(config);
```

The `arcade` object holds the settings of the World. These are all of them, with their defaults.

```js
const config = {
    // ...
    physics: {
        default: 'arcade',
        arcade: {
            //    x: 0,
            //    y: 0,
            //    width: scene.sys.scale.width,
            //    height: scene.sys.scale.height,
            //    gravity: {
            //        x: 0,
            //        y: 0
            //    },
            //    checkCollision: {
            //        up: true,
            //        down: true,
            //        left: true,
            //        right: true
            //    },
            //    customUpdate: false,
            //    fixedStep: true,
            //    fps: 60,
            //    timeScale: 1,     // 2.0 = half speed, 0.5 = double speed
            //    overlapBias: 4,
            //    tileBias: 16,
            //    forceX: false,
            //    isPaused: false,
            //    debug: false,
            //    debugShowBody: true,
            //    debugShowStaticBody: true,
            //    debugShowVelocity: true,
            //    debugBodyColor: 0xff00ff,
            //    debugStaticBodyColor: 0x0000ff,
            //    debugVelocityColor: 0x00ff00,
            //    maxEntries: 16,
            //    useTree: true   // set false if you have more than about 5000 dynamic bodies
        }
    },
    // ...
};

const game = new Phaser.Game(config);
```

`x`, `y`, `width` and `height` set the world bounds, which default to the size of the game.

A Scene can have settings of its own, in its Scene config. They are merged over those in the Game Config.

```js
class Level extends Phaser.Scene
{
    constructor ()
    {
        super({
            key: 'Level',
            physics: {
                arcade: { gravity: { y: 300 } }
            }
        });
    }
}
```

### Update

The World updates on the Scene's `update` event, which is emitted before the Scene's own `update` method is called. So the colliders have already run, and flags such as `body.blocked` are set, when your `update` reads them.

With `fixedStep: true`, the default, the World takes steps of a fixed length, `1 / fps` seconds. It takes as many each frame as it needs to keep up with the game clock, which can be none. On a display which refreshes faster than `fps`, bodies move on some frames and not on others. Raise `fps` to fix that, or set `fixedStep: false`, which takes one step every frame, as long as the frame was. `fps` and `timeScale` are not used when `fixedStep` is `false`.

To update the World yourself, set `customUpdate: true` in the config, and call `update` when you want it. The World still runs its `postUpdate` on the Scene's `postupdate` event.

```js
update (time, delta)
{
    this.physics.world.update(time, delta);
}
```

You can turn the automatic update off and on at any time.

```js
this.physics.disableUpdate();
this.physics.enableUpdate();
```

#### Step

Advance the simulation by a single step.

```js
this.physics.world.singleStep();
```

Advance the simulation by any amount of time. `delta` is in seconds.

```js
this.physics.world.step(delta);
```

### Control

#### Pause

A paused World doesn't move its bodies or run its colliders.

```js
this.physics.pause();
```

#### Resume

```js
this.physics.resume();
```

`this.physics.world.isPaused` is `true` while the World is paused.

#### Duration per frame

The time scale slows the World down or speeds it up.

```js
this.physics.world.timeScale = timeScale;
```

- 1.0 = normal speed
- 2.0 = half speed
- 0.5 = double speed

`setFPS` sets the number of steps per second.

```js
this.physics.world.setFPS(framerate);
```

#### Tile filter options

When a Game Object collides with a Tilemap Layer, the World only tests the tiles which pass these filters.

```js
const options = this.physics.world.tileFilterOptions;
```

```js
{
    isColliding: true,
    isNotEmpty: true,
    hasInterestingFace: true
}
```

### Body

#### Enable

Give a body to a Game Object, an array of Game Objects, or the members of a Group.

```js
this.physics.world.enable(gameObject);
// this.physics.world.enable(gameObject, bodyType);
```

- `bodyType` :
  - `Phaser.Physics.Arcade.DYNAMIC_BODY` : A dynamic body. The default.
  - `Phaser.Physics.Arcade.STATIC_BODY` : A static body.

Or, for one Game Object:

```js
this.physics.add.existing(gameObject, isStatic);
```

- `isStatic` : `true` for a static body. The default is `false`, a dynamic body.

See [Arcade Body](#get-physics-body).

#### Disable

Disable the body of a Game Object, an array of Game Objects, or the members of a Group. The body is kept, and `enable` turns it back on.

```js
this.physics.world.disable(gameObject);
```

#### Add/remove body

Add a body to the World and enable it.

```js
this.physics.world.add(body);
```

Remove a body from the World and disable it.

```js
this.physics.world.disableBody(body);
```

### Collision

Two bodies only collide if you ask for it, with a Collider or with a test in your `update` method.

#### Set bound

To set the size and shape of a body, see the [body](#body-collision-bounds) or the [Game Object](#game-object-collision-bounds).

#### Collider & callback

A Collider tests two objects every step, and pushes them apart if they intersect.

```js
this.physics.add.collider(objectsA, objectsB);
```

It can call you back when they collide.

```js
const collider = this.physics.add.collider(objectsA, objectsB, collideCallback);
// const collider = this.physics.add.collider(objectsA, objectsB, collideCallback, processCallback, callbackContext);
```

An overlap tests the two objects in the same way, but doesn't push them apart.

```js
const collider = this.physics.add.overlap(objectsA, objectsB, collideCallback);
// const collider = this.physics.add.overlap(objectsA, objectsB, collideCallback, processCallback, callbackContext);
```

- `objectsA`, `objectsB` :
  - A Game Object with a body
  - A Physics Group or a Group
  - A Tilemap Layer
  - An array of any of these
- `collideCallback` : Called for each pair which collides, after they are separated.

  ```js
  const collideCallback = (gameObject1, gameObject2) => {
      // ...
  };
  ```

- `processCallback` : Called for each pair which intersects, before they are separated. Return `true` to let the collision happen, or `false` to skip it.

  ```js
  const processCallback = (gameObject1, gameObject2) => {
      return true;
  };
  ```

- `callbackContext` : The scope in which to call the callbacks.

For a sprite against a group or a Tilemap Layer, the sprite is always the first argument of the callbacks, whichever order you gave the two objects in: `(sprite, groupMember)` or `(sprite, tile)`.

A group can collide with itself. Give it as the only object.

```js
this.physics.add.collider(enemies);
```

From Phaser 4.3 this uses the World's tree of bodies, so it stays fast with large groups.

A Collider runs until you remove it. It is not removed when its objects are destroyed.

```js
collider.destroy();
```

`removeCollider` takes it out of the World without destroying it.

```js
this.physics.world.removeCollider(collider);
```

Turn a Collider off and on again.

```js
collider.active = false;
```

A Collider has a name, which Phaser doesn't use.

```js
collider.name = name;
```

#### Testing without colliders

Test two objects once, from your `update` method. `overlap` returns `true` if they intersect.

```js
const isOverlapping = this.physics.overlap(object1, object2);
// const isOverlapping = this.physics.overlap(object1, object2, overlapCallback, processCallback, callbackContext);
```

`collide` also pushes them apart, and returns `true` if it did.

```js
const isCollided = this.physics.collide(object1, object2);
// const isCollided = this.physics.collide(object1, object2, collideCallback, processCallback, callbackContext);
```

#### Tilemap Layers

Mark the tiles which collide, then add a Collider between the Game Object and the layer.

```js
const ground = map.createLayer('Ground', tileset);

ground.setCollisionByProperty({ collides: true });

this.physics.add.collider(player, ground);
```

A collider only tests the tiles marked as colliding. An overlap tests every tile under the body, including the empty ones, which have an `index` of -1. Check `tile.index` in the callback.

```js
this.physics.add.overlap(player, ground, (player, tile) => {
    if (tile.index === 12)
    {
        // ...
    }
});
```

Arcade Physics expects an orthogonal map.

### Arcade world bounds

The world bounds are a rectangle. A body stops at its edges if the body has `collideWorldBounds` set. See the [body](#body-world-bounds).

#### Enable

Set the bounds [rectangle](../geometry.md#rectangle), and optionally which of its edges bodies collide with.

```js
this.physics.world.setBounds(x, y, width, height);
// this.physics.world.setBounds(x, y, width, height, checkLeft, checkRight, checkUp, checkDown);
```

Or change the rectangle directly.

```js
this.physics.world.bounds.setTo(x, y, width, height);
```

Set which edges bodies collide with. Each defaults to `true`.

```js
this.physics.world.setBoundsCollision(left, right, up, down);
```

or

```js
this.physics.world.checkCollision.left = left;
this.physics.world.checkCollision.right = right;
this.physics.world.checkCollision.up = up;
this.physics.world.checkCollision.down = down;
```

Read the edges of the bounds.

```js
const top = this.physics.world.bounds.top;
const bottom = this.physics.world.bounds.bottom;
const left = this.physics.world.bounds.left;
const right = this.physics.world.bounds.right;
```

### Bodies inside an area

Get the bodies which intersect a rectangle. `x` and `y` are its top left corner.

```js
const bodies = this.physics.overlapRect(x, y, width, height, includeDynamic, includeStatic);
```

Get the bodies which intersect a circle. `x` and `y` are its center.

```js
const bodies = this.physics.overlapCirc(x, y, radius, includeDynamic, includeStatic);
```

- `includeDynamic` : Search the dynamic bodies. The default is `true`.
- `includeStatic` : Search the static bodies. The default is `false`.

From Phaser 4.3 neither returns disabled or destroyed bodies.

### Wrap

Move an object which leaves one edge of the world bounds to the opposite edge.

```js
this.physics.world.wrap(gameObject, padding, paddingY);
```

- `gameObject` : A Game Object, a Group, or an array of Game Objects.
- `padding` : How far past the left and right edges the object goes before it wraps. The default is 0.
- `paddingY` : The same for the top and bottom edges. If you leave it out, `padding` is used. Added in Phaser 4.3.

Pass half the width and half the height of an object to wrap it once it is fully out of view.

```js
update ()
{
    this.physics.world.wrap(this.ship, this.ship.width / 2, this.ship.height / 2);
}
```

### Move to

Set the velocity of a Game Object so that it moves towards a position at a steady speed. It doesn't stop when it gets there, and it doesn't follow the target if the target moves.

```js
this.physics.moveTo(gameObject, x, y, speed, maxTime);
```

Move towards another object, which can be anything with an `x` and a `y`.

```js
this.physics.moveToObject(gameObject, destination, speed, maxTime);
```

- `speed` : In pixels per second. The default is 60.
- `maxTime` : In milliseconds. If given, the speed is changed so that the Game Object arrives in this time.

Both return the angle of the movement, in radians.

### Accelerate to

Set the acceleration of a Game Object so that it speeds up towards a position.

```js
this.physics.accelerateTo(gameObject, x, y, acceleration, xSpeedMax, ySpeedMax);
```

Accelerate towards another object.

```js
this.physics.accelerateToObject(gameObject, destination, acceleration, xSpeedMax, ySpeedMax);
```

- `acceleration` : In pixels per second squared. The default is 60.
- `xSpeedMax`, `ySpeedMax` : If you give both, they set the maximum velocity of the body.

### Velocity from an angle

Get the velocity which moves at a speed in a direction, as a Vector2. `velocityFromAngle` takes degrees and `velocityFromRotation` takes radians.

```js
const velocity = this.physics.velocityFromAngle(angle, speed);
const velocity = this.physics.velocityFromRotation(rotation, speed);
```

Pass a Vector2 as the third argument to have it set, such as the velocity or the acceleration of a body.

```js
this.physics.velocityFromRotation(ship.rotation, 300, ship.body.acceleration);
```

### Gravity

The gravity of the World pulls on every dynamic body which has `allowGravity` set, which is the default.

```js
this.physics.world.gravity.x = gx;
this.physics.world.gravity.y = gy;
```

```js
const gx = this.physics.world.gravity.x;
const gy = this.physics.world.gravity.y;
```

A body can have gravity of its own, which is added to that of the World.

### Bodies

#### Closest/furthest

Get the target closest to a point, or the one furthest from it. `point` is anything with an `x` and a `y`.

```js
const closest = this.physics.closest(point);
// const closest = this.physics.closest(point, targets);
```

```js
const furthest = this.physics.furthest(point);
// const furthest = this.physics.furthest(point, targets);
```

- `targets` : An array of Arcade Physics Game Objects, Bodies or Static Bodies. The one found is returned. If you leave it out, the dynamic bodies of the World are searched, and a Body is returned.

### Debug

Set `debug: true` in the config and the World draws the outline of every body, and a line for its velocity.

#### Draw body & velocity

The World holds the debug settings which each new body copies when it is made. Changing them doesn't change the bodies you already have: see the [body](#debug-1).

```js
this.physics.world.defaults.debugShowBody = true;
this.physics.world.defaults.bodyDebugColor = 0xff00ff;

this.physics.world.defaults.debugShowStaticBody = true;
this.physics.world.defaults.staticBodyDebugColor = 0x0000ff;

this.physics.world.defaults.debugShowVelocity = true;
this.physics.world.defaults.velocityDebugColor = 0x00ff00;
```

#### Graphics

The World draws to a [Graphics object](../gameobjects/graphics.md). It only exists if `debug` was set in the config.

```js
const graphics = this.physics.world.debugGraphic;
```

Hide it, or show it again.

```js
this.physics.world.debugGraphic.setVisible(false);
```

To turn the debug display on in a World which was made without it, create the Graphics object. This also sets `drawDebug` to `true`.

```js
this.physics.world.createDebugGraphic();
```

To stop drawing, set `drawDebug` to `false` and clear what was drawn.

```js
this.physics.world.drawDebug = false;
this.physics.world.debugGraphic.clear();
```

### Events

The World emits these events. The names are in `Phaser.Physics.Arcade.Events`.

The World takes a step. `delta` is the length of the step, in seconds.

```js
this.physics.world.on(Phaser.Physics.Arcade.Events.WORLD_STEP, (delta) => {
    // ...
});
```

The World is paused, or resumed.

```js
this.physics.world.on(Phaser.Physics.Arcade.Events.PAUSE, () => {
    // ...
});

this.physics.world.on(Phaser.Physics.Arcade.Events.RESUME, () => {
    // ...
});
```

Two bodies overlap, and at least one of them has its `onOverlap` property set to `true`.

```js
this.physics.world.on(Phaser.Physics.Arcade.Events.OVERLAP, (gameObject1, gameObject2, body1, body2) => {
    // ...
});
```

Two bodies collide, and at least one of them has its `onCollide` property set to `true`.

```js
this.physics.world.on(Phaser.Physics.Arcade.Events.COLLIDE, (gameObject1, gameObject2, body1, body2) => {
    // ...
});
```

A body overlaps a tile, and has its `onOverlap` property set to `true`.

```js
this.physics.world.on(Phaser.Physics.Arcade.Events.TILE_OVERLAP, (gameObject, tile, body) => {
    // ...
});
```

A body collides with a tile, and has its `onCollide` property set to `true`.

```js
this.physics.world.on(Phaser.Physics.Arcade.Events.TILE_COLLIDE, (gameObject, tile, body) => {
    // ...
});
```

A body touches the world bounds, and has both `collideWorldBounds` and `onWorldBounds` set to `true`. The fourth argument of `setCollideWorldBounds` sets `onWorldBounds`.

```js
player.setCollideWorldBounds(true, 0, 0, true);

this.physics.world.on(Phaser.Physics.Arcade.Events.WORLD_BOUNDS, (body, up, down, left, right) => {
    // ...
});
```

The World removes its listeners when the Scene shuts down.

### Update loop

1. scene.sys.events: update
   1. Update the position and angle of each body
   1. Run each collider
   1. Emit the `worldstep` event
1. scene.update()
1. scene.sys.events: postupdate
   1. Move each Game Object to its body
   1. Draw the debug graphics

```mermaid
graph TB

SceneEventUpdate>"scene.sys.events: update<br><br>Update arcade world<br>gameObject.preUpdate()"]
SceneUpdate["scene.update()"]
SceneEventPostUpdate>"scene.sys.events: postupdate<br><br>Post update arcade world"]
Render

SceneEventUpdate --> SceneUpdate
SceneUpdate --> SceneEventPostUpdate
SceneEventPostUpdate --> Render
```

## Arcade Body

A body belongs to a Game Object, and holds its physics: its shape, velocity, gravity and what it is touching. A dynamic body moves. A static body never does.

### Usage

#### Get physics body

1. [Enable Arcade Physics](#configuration)
1. Give the Game Object a body

   ```js
   this.physics.add.existing(gameObject, isStatic);
   ```

   or give one to several Game Objects

   ```js
   this.physics.world.enable(gameObjects, bodyType);
   ```

   - `gameObjects` : An array of Game Objects, or a Group
   - `bodyType` : `Phaser.Physics.Arcade.DYNAMIC_BODY` or `Phaser.Physics.Arcade.STATIC_BODY`
1. Get the body

   ```js
   const body = gameObject.body;
   ```

A body without a Game Object can be made, too. It collides like any other, and the debug display draws it.

```js
const body = this.physics.add.body(x, y, width, height);
const staticBody = this.physics.add.staticBody(x, y, width, height);
```

#### Enable and disable

A disabled body doesn't move and doesn't collide.

```js
body.setEnable(false);
// body.enable = false;
```

```js
body.setEnable();
// body.enable = true;
```

#### Direct control

A body under direct control works out its velocity from how far its Game Object moved each frame. Turn it on when you move a Game Object with a tween, a path or the pointer, so that it still collides with other bodies. Setting the velocity has no effect while it is on.

```js
body.setDirectControl();
// body.directControl = true;
```

```js
body.setDirectControl(false);
// body.directControl = false;
```

#### Immovable

An immovable body is never moved by a collision with another body. The default is `false`.

```js
body.setImmovable();
// body.immovable = true;
```

```js
body.setImmovable(false);
// body.immovable = false;
```

```js
const immovable = body.immovable;
```

#### Pushable

A body which isn't pushable is still separated from the body it hits, but it gives back all of the velocity it receives. The default is `true`. A body has no `setPushable` method, but its [Game Object](#pushable-1) does.

```js
body.pushable = false;
```

```js
const pushable = body.pushable;
```

#### Moveable

If `moves` is `false`, the velocity, acceleration, drag and gravity of the body don't move it. The default is `true`.

```js
body.moves = false;
```

```js
const moves = body.moves;
```

#### Destroy

A body is destroyed when its Game Object is destroyed.

#### Movement

##### Velocity

In pixels per second.

```js
body.setVelocity(x, y);
```

or

```js
body.setVelocityX(x);
body.setVelocityY(y);
```

```js
const vx = body.velocity.x;
const vy = body.velocity.y;
```

##### Max speed

The fastest the body can move in any direction, in pixels per second. A negative value, which is the default, means no limit.

```js
body.setMaxSpeed(speed);
```

```js
const speed = body.maxSpeed;
```

##### Max velocity

The fastest the body can move on each axis. The default is 10000 on both.

```js
body.setMaxVelocity(x, y);
```

or

```js
body.setMaxVelocityX(x);
body.setMaxVelocityY(y);
```

```js
const vx = body.maxVelocity.x;
const vy = body.maxVelocity.y;
```

##### Acceleration

In pixels per second squared.

```js
body.setAcceleration(x, y);
```

or

```js
body.setAccelerationX(x);
body.setAccelerationY(y);
```

```js
const ax = body.acceleration.x;
const ay = body.acceleration.y;
```

##### Gravity

The gravity of the body is added to the gravity of the World.

```js
body.setGravity(x, y);
```

or

```js
body.setGravityX(x);
body.setGravityY(y);
```

```js
const gx = body.gravity.x;
const gy = body.gravity.y;
```

Stop gravity pulling on the body, both its own and that of the World.

```js
body.setAllowGravity(false);
```

```js
body.setAllowGravity();
```

##### Drag

Drag slows the body down, in pixels per second squared. It is only applied on an axis while the acceleration on that axis is zero.

```js
body.setDrag(x, y);
```

or

```js
body.setDragX(x);
body.setDragY(y);
```

```js
const dx = body.drag.x;
const dy = body.drag.y;
```

Turn drag off, or on again.

```js
body.setAllowDrag(false);
```

```js
body.setAllowDrag();
```

With damping, drag is a multiplier and not an amount: the share of its velocity the body keeps each second. A drag of 0.05 keeps 5%, and a drag of 1 loses nothing. It gives a smoother stop to a body which moves at any angle, such as a spaceship.

```js
body.setDamping(true);
// body.useDamping = true;

body.setDrag(0.05);
```

##### Slide factor

The slide factor is how much of its velocity a body keeps after another body stops pushing it.

```js
body.setSlideFactor(x, y);
// body.slideFactor.set(x, y);
```

- `x`, `y` :
  - `1` : Keep all of the velocity given in the push. The default.
  - `0` : Stop as soon as the push ends, as a crate does in _Sokoban_.
  - A value between `0` and `1` : Keep that share of the velocity. Add drag to slow it to a stop.

##### Reset position

Move the body and its Game Object to a position, and zero its velocity and acceleration.

```js
body.reset(x, y);
```

##### Stop

Set the velocity, acceleration, angular velocity and angular acceleration to zero.

```js
body.stop();
```

###### Friction

When a body stands on an immovable body which moves, friction is the share of that movement the standing body receives, on each axis. The default is (1, 0): a rider is carried along horizontally, and not at all vertically.

```js
body.setFriction(x, y);
```

or

```js
body.setFrictionX(x);
body.setFrictionY(y);
```

```js
const fx = body.friction.x;
const fy = body.friction.y;
```

##### Speed

How far the body moved in the last step, on each axis. `deltaAbsX` and `deltaAbsY` are never negative.

```js
const dx = body.deltaX();
const dy = body.deltaY();

const absX = body.deltaAbsX();
const absY = body.deltaAbsY();
```

The speed of the body in the last step, in pixels per second, and the angle of its velocity, in radians.

```js
const speed = body.speed;
const angle = body.angle;
```

#### Rotation

Angular velocity turns the Game Object. It doesn't turn a rectangular body, which always stays square to the axes. Use a circular body for things which spin.

##### Allow rotation

If `false`, angular velocity and acceleration don't turn the Game Object. The default is `true`.

```js
body.setAllowRotation(false);
```

```js
body.setAllowRotation();
```

```js
const allowRotation = body.allowRotation;
```

##### Angular velocity

In degrees per second.

```js
body.setAngularVelocity(v);
```

```js
const av = body.angularVelocity;
```

##### Angular acceleration

In degrees per second squared.

```js
body.setAngularAcceleration(v);
```

```js
const aa = body.angularAcceleration;
```

##### Angular drag

Slows the angular velocity. It is only applied while the angular acceleration is zero.

```js
body.setAngularDrag(v);
```

```js
const ad = body.angularDrag;
```

#### Collision

##### Collision category

Categories filter the pairs within a collider. Often you don't need them: only add colliders between the things which should collide.

A body has one category, and a mask of the categories it collides with. Two bodies collide only if the mask of each includes the category of the other. Every body starts in category 1, with a mask of 1.

Get a new category. There are 32 in all.

```js
const category = this.physics.nextCategory();
```

Set the category of the body.

```js
body.setCollisionCategory(category);
```

```js
const collisionCategory = body.collisionCategory;
```

Set the categories it collides with. Give one, or an array of them. This replaces the mask.

```js
body.setCollidesWith(categories);
```

```js
const collisionMask = body.collisionMask;
```

Add one category to the mask, or take one out.

```js
body.addCollidesWith(category);
body.removeCollidesWith(category);
```

Test if the body collides with a category.

```js
const collides = body.willCollideWith(category);
```

Put the body back in category 1. This sets its mask to every category.

```js
body.resetCollisionCategory();
```

> **Warning**
>
> A body in a new category stops colliding with everything left at the defaults, such as platforms and Tilemap Layers, because their mask is 1. Add the new category to their masks.

Here the player is in a category of its own, and collides with the enemies and with everything in the default category, 1.

```js
const PLAYER = this.physics.nextCategory();
const ENEMY = this.physics.nextCategory();

player.setCollisionCategory(PLAYER);
player.setCollidesWith([ 1, ENEMY ]);
```

A Tilemap Layer, a Static Group and a Physics Group have the same methods. Add the category of the player to a layer it should collide with.

```js
layer.addCollidesWith(PLAYER);
```

The methods of a group set the filter of the group itself, which is tested before the filters of its members, and don't change its members. Set both.

```js
platforms.addCollidesWith(PLAYER);

platforms.getChildren().forEach((platform) => platform.body.addCollidesWith(PLAYER));
```

##### Body collision bounds

A body starts as a rectangle the size of the frame of its Game Object. Sizes and offsets are in the pixels of the texture, before the Game Object is scaled, and the body scales with the Game Object.

Make it a rectangle of another size.

```js
body.setSize(width, height, center);
```

- `center` : `true`, the default, centers the body on the Game Object by changing its offset. `false` leaves the offset as it is.

Make it a circle.

```js
body.setCircle(radius, offsetX, offsetY);
```

##### Collision Offset

The offset moves the body away from the top left of its Game Object. Use it when the picture doesn't fill its frame.

```js
body.setOffset(x, y);
```

##### Push out

A collider pushes two bodies apart when they intersect.

```js
this.physics.add.collider(objectsA, objectsB);
```

See [Collider & callback](#collider--callback).

##### Callbacks

A collider can call you back for each pair of bodies.

```js
const collider = this.physics.add.collider(objectsA, objectsB, collideCallback, processCallback, callbackContext);
```

- `collideCallback` : Called when two bodies collide.
- `processCallback` : Called before they are separated. Return `false` to skip the collision.
- `callbackContext` : The scope in which to call the callbacks.

##### Point inside

Test if a point is inside the body.

```js
const hit = body.hitTest(x, y);
```

##### Is colliding

`touching` says which sides of the body met another body in this step. It is also set by an overlap.

```js
const touching = body.touching;
```

```js
{
    none: true,
    up: false,
    down: false,
    left: false,
    right: false
}
```

`wasTouching` holds the same values from the step before.

```js
const wasTouching = body.wasTouching;
```

##### Check collision

`checkCollision` says which sides of the body collide. All four start as `true`. Turn sides off to make a platform you can jump up through.

```js
body.checkCollision.down = false;
body.checkCollision.left = false;
body.checkCollision.right = false;
```

Set `none` to turn off every side.

```js
body.checkCollision.none = true;
```

##### Bounce

Bounce is how much of its velocity a body keeps when it rebounds from a collision. 0 is none and 1 is all of it. A value above 1 makes it leave faster than it arrived.

```js
body.setBounce(x, y);
```

or

```js
body.setBounceX(x);
body.setBounceY(y);
```

```js
const bx = body.bounce.x;
const by = body.bounce.y;
```

##### Body world bounds

A body only collides with the [world bounds](#arcade-world-bounds) if you turn it on. The default is `false`.

```js
body.setCollideWorldBounds();
// body.setCollideWorldBounds(true, bounceX, bounceY, onWorldBounds);
```

```js
body.setCollideWorldBounds(false);
```

- `bounceX`, `bounceY` : The bounce off the world bounds. If you leave them out, the bounce of the body is used.
- `onWorldBounds` : `true` to have the World emit the `worldbounds` event for this body.

Give the body a [rectangle](../geometry.md#rectangle) of its own to stay inside, in place of the world bounds. Pass `null` to go back to the world bounds.

```js
body.setBoundsRectangle(bounds);
```

##### Blocked

`blocked` says which sides of the body are against something which can't move: a static body, an immovable body, a colliding tile or the world bounds.

```js
const blocked = body.blocked;
```

```js
{
    none: true,
    up: false,
    down: false,
    left: false,
    right: false
}
```

Use `blocked.down` to test if a body is on the ground before it jumps. `touching.down` is also set by overlaps.

```js
const onFloor = body.onFloor();
// const onFloor = body.blocked.down;
```

```js
const onCeiling = body.onCeiling();
// const onCeiling = body.blocked.up;
```

```js
const onWall = body.onWall();
// const onWall = body.blocked.left || body.blocked.right;
```

The flags are cleared at the start of each step and set by the colliders, which run before your `update` method.

#### Mass

The mass of a body, with its bounce, decides how two bodies share their velocity when they collide. The default is 1.

```js
body.setMass(m);
```

```js
const m = body.mass;
```

#### Static body

A static body never moves, and is never moved by a collision. Use one for ground, walls and platforms which stay where they are. It doesn't follow its Game Object: after you change the position, origin, scale or size of the Game Object, sync the body yourself.

A static body has the size, offset, collision category and debug methods of a dynamic body, but none of those for movement.

##### Sync

Set the position and size of the body from its Game Object.

```js
body.updateFromGameObject();
```

`reset` moves the body and its Game Object to a position, but doesn't change the size of the body.

```js
body.reset(x, y);
```

#### Debug

Each body has debug settings of its own, copied from those of [the World](#draw-body--velocity) when it was made. They are only used if the debug display is on.

Draw the outline of the body, and set its color.

```js
body.debugShowBody = true;
body.debugBodyColor = 0xff00ff;
```

Draw a line for the velocity of the body. A static body doesn't have this.

```js
body.debugShowVelocity = true;
```

## Arcade Game Object

An Arcade Sprite or an Arcade Image is a Sprite or an Image with a body, and with methods which set the values of that body. Each returns the Game Object, so they chain.

### Usage

#### Adding Game Objects

##### Image object

An Arcade Image, with a static body or a dynamic one. It is added to the Scene.

```js
const image = this.physics.add.staticImage(x, y, key, frame);
```

```js
const image = this.physics.add.image(x, y, key, frame);
```

##### Sprite object

An Arcade Sprite, which can play animations.

```js
const sprite = this.physics.add.staticSprite(x, y, key, frame);
```

```js
const sprite = this.physics.add.sprite(x, y, key, frame);
```

##### Group object

A Static Group gives each of its members a static body.

```js
const group = this.physics.add.staticGroup(children, config);
// const group = this.physics.add.staticGroup(config);
```

A Physics Group gives each of its members a dynamic body.

```js
const group = this.physics.add.group(children, config);
// const group = this.physics.add.group(config);
```

The config of a Physics Group takes the settings of a [Group](../gameobjects/group.md), and these, which are given to the body of each member as it is added.

```js
const config = {
    classType: Phaser.Physics.Arcade.Sprite,
    enable: true,
    collideWorldBounds: false,
    customBoundsRectangle: null,
    accelerationX: 0,
    accelerationY: 0,
    allowDrag: true,
    allowGravity: true,
    allowRotation: true,
    useDamping: false,
    bounceX: 0,
    bounceY: 0,
    dragX: 0,
    dragY: 0,
    gravityX: 0,
    gravityY: 0,
    frictionX: 0,
    frictionY: 0,
    maxSpeed: -1,
    velocityX: 0,
    velocityY: 0,
    maxVelocityX: 10000,
    maxVelocityY: 10000,
    angularVelocity: 0,
    angularAcceleration: 0,
    angularDrag: 0,
    mass: 1,
    immovable: false,

    maxSize: -1,
    runChildUpdate: false
};
```

These overwrite whatever was set on the body before the Game Object joined the group, so set the values of one member after you add it.

##### Any Game Object

Give a body to a Game Object you already have, such as a Zone, a Rectangle or a Container. It gets a body, but not the methods below: set the values on `gameObject.body`.

```js
const zone = this.add.zone(400, 300, 200, 100);

this.physics.add.existing(zone);

zone.body.setAllowGravity(false);
```

##### Enable body

Turn the body back on. Optionally move the Game Object to a position, make it active and show it.

```js
gameObject.enableBody();
// gameObject.enableBody(reset, x, y, enableGameObject, showGameObject);
```

- `reset` : `true` to reset the body and place the Game Object at `x`, `y`.
- `enableGameObject` : `true` to make the Game Object active.
- `showGameObject` : `true` to make the Game Object visible.

Stop the body and turn it off. Optionally make the Game Object inactive and hide it.

```js
gameObject.disableBody();
// gameObject.disableBody(disableGameObject, hideGameObject);
```

#### Movement

##### Velocity

```js
gameObject.setVelocity(x, y);
```

or

```js
gameObject.setVelocityX(x);
gameObject.setVelocityY(y);
```

```js
const vx = gameObject.body.velocity.x;
const vy = gameObject.body.velocity.y;
```

###### Max velocity

```js
gameObject.setMaxVelocity(x, y);
```

```js
const vx = gameObject.body.maxVelocity.x;
const vy = gameObject.body.maxVelocity.y;
```

##### Acceleration

```js
gameObject.setAcceleration(x, y);
```

or

```js
gameObject.setAccelerationX(x);
gameObject.setAccelerationY(y);
```

```js
const ax = gameObject.body.acceleration.x;
const ay = gameObject.body.acceleration.y;
```

###### Gravity

```js
gameObject.setGravity(x, y);
```

or

```js
gameObject.setGravityX(x);
gameObject.setGravityY(y);
```

```js
const gx = gameObject.body.gravity.x;
const gy = gameObject.body.gravity.y;
```

To turn gravity off for one Game Object, use its body.

```js
gameObject.body.setAllowGravity(false);
```

##### Drag

```js
gameObject.setDrag(x, y);
```

or

```js
gameObject.setDragX(x);
gameObject.setDragY(y);
```

```js
const dx = gameObject.body.drag.x;
const dy = gameObject.body.drag.y;
```

Use [damping](#drag).

```js
gameObject.setDamping(value);
```

##### Immovable

```js
gameObject.setImmovable();
```

```js
gameObject.setImmovable(false);
```

```js
const immovable = gameObject.body.immovable;
```

##### Pushable

```js
gameObject.setPushable();
```

```js
gameObject.setPushable(false);
```

```js
const pushable = gameObject.body.pushable;
```

###### Slide factor

The Game Object has no method for the [slide factor](#slide-factor). Set it on the body.

```js
gameObject.body.setSlideFactor(x, y);
```

###### Friction

The share of its movement an immovable Game Object gives to a body which stands on it. See the [body](#friction).

```js
gameObject.setFriction(x, y);
```

or

```js
gameObject.setFrictionX(x);
gameObject.setFrictionY(y);
```

```js
const fx = gameObject.body.friction.x;
const fy = gameObject.body.friction.y;
```

##### Direct control

Turn on direct control when the Game Object is moved by a tween, a path or the pointer, so that it still collides. The default is off.

```js
gameObject.setDirectControl();
// gameObject.setDirectControl(true);
```

```js
gameObject.setDirectControl(false);
```

#### Rotation

##### Allow rotation

The Game Object has no method for this. Set it on the body.

```js
gameObject.body.setAllowRotation(false);
```

```js
const allowRotation = gameObject.body.allowRotation;
```

##### Angular velocity

```js
gameObject.setAngularVelocity(v);
```

```js
const av = gameObject.body.angularVelocity;
```

##### Angular acceleration

```js
gameObject.setAngularAcceleration(v);
```

```js
const aa = gameObject.body.angularAcceleration;
```

##### Angular drag

```js
gameObject.setAngularDrag(v);
```

```js
const ad = gameObject.body.angularDrag;
```

#### Collision

##### Collision category

The Game Object has the same methods as its [body](#collision-category), and they set the values of the body.

```js
gameObject.setCollisionCategory(category);
gameObject.setCollidesWith(categories);
gameObject.addCollidesWith(category);
gameObject.removeCollidesWith(category);
gameObject.resetCollisionCategory();
```

```js
const collides = gameObject.willCollideWith(category);
const collisionCategory = gameObject.body.collisionCategory;
const collisionMask = gameObject.body.collisionMask;
```

##### Game Object collision bounds

Make the body a rectangle of another size. This doesn't change the size of the Game Object.

```js
gameObject.setBodySize(width, height, center);
```

- `center` : `true`, the default, centers the body on the Game Object. `false` leaves its offset as it is.

Make the body a circle.

```js
gameObject.setCircle(radius, offsetX, offsetY);
```

###### Offset

```js
gameObject.setOffset(x, y);
```

##### Push out

```js
this.physics.add.collider(objectsA, objectsB);
```

See [Collider & callback](#collider--callback).

##### Callbacks

```js
const collider = this.physics.add.collider(objectsA, objectsB, collideCallback, processCallback, callbackContext);
```

- `collideCallback` : Called when two bodies collide.
- `processCallback` : Called before they are separated. Return `false` to skip the collision.
- `callbackContext` : The scope in which to call the callbacks.

#### Point inside

Test if a point is inside the body of the Game Object.

```js
const hit = gameObject.body.hitTest(x, y);
```

##### Bounce

```js
gameObject.setBounce(x, y);
```

or

```js
gameObject.setBounceX(x);
gameObject.setBounceY(y);
```

```js
const bx = gameObject.body.bounce.x;
const by = gameObject.body.bounce.y;
```

Collide with the world bounds, or stop doing so.

```js
gameObject.setCollideWorldBounds();
// gameObject.setCollideWorldBounds(true, bounceX, bounceY, onWorldBounds);
```

```js
gameObject.setCollideWorldBounds(false);
```

#### Mass

```js
gameObject.setMass(m);
```

```js
const m = gameObject.body.mass;
```

#### Static game object

##### Sync

A static body doesn't follow its Game Object. After you move, scale or resize the Game Object, set the position and size of its body from it.

```js
gameObject.setScale(2).refreshBody();
```

#### Methods of group

Set the velocity of every member of a Physics Group. With `step`, each member gets that much more than the one before it.

```js
group.setVelocity(x, y, step);
group.setVelocityX(value, step);
group.setVelocityY(value, step);
```

Move the body of every member of a Static Group to its Game Object. This doesn't change the sizes of the bodies: use `refreshBody` on a member for that.

```js
staticGroup.refresh();
```

#### Debug

Set what the debug display draws for the Game Object.

```js
gameObject.setDebug(showBody, showVelocity, bodyColor);
```

```js
gameObject.setDebugBodyColor(bodyColor);
```

## Common patterns

### One-way platforms

Turn off the sides of a platform which a body can pass through, and leave the top.

```js
const ledge = this.physics.add.staticImage(600, 450, 'ledge');

ledge.body.checkCollision.down = false;
ledge.body.checkCollision.left = false;
ledge.body.checkCollision.right = false;

this.physics.add.collider(player, ledge);
```

To drop down through it, skip the collision for a moment with a process callback.

```js
this.physics.add.collider(player, ledge, null, () => !this.dropping);
```

### Moving platforms

An immovable body under direct control, moved by a tween, carries whatever stands on it.

```js
const lift = this.physics.add.image(400, 500, 'lift');

lift.setImmovable(true);
lift.setDirectControl();
lift.body.setAllowGravity(false);

this.tweens.add({ targets: lift, x: 800, duration: 2000, yoyo: true, repeat: -1 });

this.physics.add.collider(player, lift);
```

A Physics Group sets `frictionX` to 0 on its members, so a platform made in a group doesn't carry its riders. Pass `frictionX: 1` in the group config.

### Bullets and pools

A Physics Group with a `maxSize` is a pool. `get` gives back an inactive member, or makes one, and returns `null` when the pool is full.

```js
this.bullets = this.physics.add.group({
    defaultKey: 'bullet',
    maxSize: 30,
    allowGravity: false
});
```

Fire a bullet.

```js
const bullet = this.bullets.get(player.x, player.y);

if (bullet)
{
    bullet.enableBody(true, player.x, player.y, true, true);
    bullet.setVelocityY(-600);
}
```

Put a bullet back in the pool when it leaves the screen, or when it hits something.

```js
update ()
{
    this.bullets.getChildren().forEach((bullet) => {

        if (bullet.active && bullet.y < -32)
        {
            bullet.disableBody(true, true);
        }

    });
}
```

From Phaser 4.3 the World's tree only holds enabled bodies, so a large pool of disabled bodies costs very little.

## Tutorials

### Platformers

- [Basic Platformer Jumping](https://phaser.io/tutorials/game-mechanics/jumping): a jump from one upward velocity and gravity, on static platforms
- [Coyote Time & Input Buffering](https://phaser.io/tutorials/game-mechanics/coyote-time-and-input-buffering): a jump which still works just after a ledge, or just before landing
- [Variable Jump Height](https://phaser.io/tutorials/game-mechanics/variable-jump-height): short hops and full jumps, by cutting the velocity when the key is released
- [Wall Jump & Wall Slide](https://phaser.io/tutorials/game-mechanics/wall-jump-wall-slide): slow slides down walls and kicks off them, from the `blocked` flags
- [Ladder Climbing](https://phaser.io/tutorials/game-mechanics/climbing): ladders with gravity turned off, and one-way floors from a process callback

### Movement and forces

- [Inertia & Momentum](https://phaser.io/tutorials/game-mechanics/inertia-and-momentum): a drifting spaceship, with damping, acceleration and world wrap
- [Friction & Ice](https://phaser.io/tutorials/game-mechanics/friction-and-ice): rough ground and slippery ice, from drag and acceleration
- [Gravity](https://phaser.io/tutorials/game-mechanics/gravity): bodies with gravity of their own, and gravity turned upside down
- [Wind & Ballistics](https://phaser.io/tutorials/game-mechanics/wind-and-ballistics): shells blown off course by a steady wind, and where they will land

### Collisions and combat

- [Ball Angles](https://phaser.io/tutorials/game-mechanics/ball-angles): a Breakout ball which leaves the paddle at an angle you control
- [Collect Everything to Clear](https://phaser.io/tutorials/game-mechanics/collect-everything-to-clear): gems picked up with an overlap, which open the exit of a stage
- [Knockback & Hitstun](https://phaser.io/tutorials/game-mechanics/knockback-and-hitstun): an enemy thrown back by a hit, with a freeze on impact

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
