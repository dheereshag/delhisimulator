# Matter Physics

[Original](https://phaser.io/oss/docs/phaser/concepts/physics/matter) · [Guide](../../README.md)

Matter is a rigid body physics library. Phaser bundles its own copy of Matter 0.20.0, and you reach it in a Scene as `this.matter`. Bodies rotate, can be any convex or concave shape, stack, and can be joined with constraints. Use it when you need more than the rectangles and circles of [Arcade Physics](arcade.md).

Matter must be enabled before you can use it, in the Game configuration or in the configuration of a Scene. A Game Object has no body until you give it one, so you add the Game Objects that need physics with `this.matter.add`.

Arcade Physics and Matter are two separate systems. A Game Object can belong to only one of them, and an Arcade body never collides with a Matter body. Both can run in the same Scene. The [Physics](../physics.md) page compares the two.

## Quick start

This Scene has walls around the game, a static ground, a crate, a bouncing ball, and a player which moves left and right.

```js
class Game extends Phaser.Scene {
  create() {
    const { width, height } = this.scale;

    // Static walls around the game size
    this.matter.world.setBounds();

    this.matter.add.rectangle(width / 2, height - 20, width, 40, {
      isStatic: true,
      label: "ground",
    });

    this.matter.add.image(500, 100, "crate");
    this.matter.add.image(560, 0, "ball", null, {
      shape: "circle",
      restitution: 0.8,
    });

    this.player = this.matter.add.sprite(200, 300, "hero");
    this.player.setFixedRotation();

    this.cursors = this.input.keyboard.createCursorKeys();
  }

  update() {
    const { left, right } = this.cursors;

    this.player.setVelocityX(left.isDown ? -5 : right.isDown ? 5 : 0);
  }
}

const config = {
  type: Phaser.AUTO,
  width: 1024,
  height: 768,
  physics: {
    default: "matter",
    matter: {
      gravity: { y: 1 },
      debug: true,
    },
  },
  scene: Game,
};

const game = new Phaser.Game(config);
```

## Matter world

Each Scene which uses Matter has its own world, `this.matter.world`. It holds the bodies, constraints and composites, steps the simulation, and emits the physics events. The Matter engine itself is `this.matter.world.engine`.

### World configuration

Set `default` to `matter` in the `physics` part of the Game configuration to start Matter in every Scene.

```js
const config = {
  // ...
  physics: {
    default: "matter",
  },
  // ...
};

const game = new Phaser.Game(config);
```

A Scene can have its own `physics` configuration. Its `matter` settings are merged over those of the game.

```js
class Level extends Phaser.Scene {
  constructor() {
    super({
      key: "Level",
      physics: {
        matter: {
          gravity: { y: 0.5 },
        },
      },
    });
  }
}
```

These are the settings and their defaults.

```js
const config = {
  // ...
  physics: {
    default: "matter",
    matter: {
      enabled: true,
      autoUpdate: true,

      // Pass false for no gravity
      gravity: {
        x: 0,
        y: 1,
        scale: 0.001,
      },

      // The default is false. Pass true for walls around the game size, or an object:
      setBounds: {
        x: 0,
        y: 0,
        width: 800, // the width of the game
        height: 600, // the height of the game
        thickness: 64,
        left: true,
        right: true,
        top: true,
        bottom: true,
      },

      // The quality of the solver. Higher is more exact, and slower.
      positionIterations: 6,
      velocityIterations: 4,
      constraintIterations: 2,

      enableSleeping: false,

      timing: {
        timestamp: 0,
        timeScale: 1,
      },

      // The step. See "The step" below.
      runner: {
        // fps: 60,
        delta: 1000 / 60,
        frameDeltaSmoothing: true,
        frameDeltaSnapping: true,
        frameDeltaHistorySize: 100,
        maxUpdates: null,
        maxFrameTime: 1000 / 30,
        enabled: true,
      },

      // The resolver
      restingThresh: 2,
      restingThreshTangent: 2.449,
      positionDampen: 0.9,
      positionWarming: 0.8,
      frictionNormalMultiplier: 5,

      // false, true, or an object of these:
      debug: {
        showAxes: false,
        showAngleIndicator: false,
        angleColor: 0xe81153,
        showBroadphase: false,
        broadphaseColor: 0xffb400,
        showBounds: false,
        boundsColor: 0xffffff,
        showVelocity: false,
        velocityColor: 0x00aeef,
        showCollisions: false,
        collisionColor: 0xf5950c,
        showSeparations: false,
        separationColor: 0xffa500,
        showBody: true,
        showStaticBody: true,
        showInternalEdges: false,
        renderFill: false,
        renderLine: true,
        fillColor: 0x106909,
        fillOpacity: 1,
        lineColor: 0x28de19,
        lineOpacity: 1,
        lineThickness: 1,
        staticFillColor: 0x0d177b,
        staticLineColor: 0x1327e4,
        showSleeping: false,
        staticBodySleepOpacity: 0.7,
        sleepFillColor: 0x464646,
        sleepLineColor: 0x999a99,
        showSensors: true,
        sensorFillColor: 0x0d177b,
        sensorLineColor: 0x1327e4,
        showPositions: true,
        positionSize: 4,
        positionColor: 0xe042da,
        showJoint: true,
        jointColor: 0xe0e042,
        jointLineOpacity: 1,
        jointLineThickness: 2,
        pinSize: 4,
        pinColor: 0x42e0e0,
        springColor: 0xe042e0,
        anchorColor: 0xefefef,
        anchorSize: 4,
        showConvexHulls: false,
        hullColor: 0xd703d0,
      },
    },
  },
  // ...
};

const game = new Phaser.Game(config);
```

Two older settings are gone:

- `plugins: { attractors, wrap }` is no longer read. Attractors and wrapping are built in, and you set them on a body. See [Attractors](#attractors) and [Wrap](#wrap).
- `getDelta` no longer sets the step. Use `runner: { fps }`.

### Units

Positions are in pixels and angles are in radians.

Velocity is in pixels per step of 1000 / 60 ms, whatever the size of the step. So a velocity of 5 is about 300 pixels per second.

Forces are small numbers. A force of `0.01` is a firm push for a body of 32 by 32 pixels with the default density of `0.001`.

### The step

The world uses the Matter Runner. Each frame it steps the engine in fixed slices of `runner.delta`, which is 1000 / 60 ms by default, to match the real time that has passed. The simulation runs at the same speed at any frame rate. It simulates at most `runner.maxFrameTime` in one frame, so a long pause does not make the bodies jump.

Set `fps` in the `runner` configuration for a different step. A smaller step is more exact, and costs more.

```js
const config = {
  // ...
  physics: {
    default: "matter",
    matter: {
      runner: { fps: 120 },
    },
  },
};
```

You can change the step while the game runs.

```js
this.matter.world.runner.delta = 1000 / 120;

// Or one of the two presets
this.matter.set60Hz();
this.matter.set30Hz();
```

To step the world yourself, set `autoUpdate` to `false` in the configuration and call `step` from the `update` method of your Scene. It steps the engine once, by the `delta` you give it, even when the world is paused.

```js
update() {
  this.matter.step(1000 / 60);
}
```

### Control

#### Pause

```js
this.matter.world.pause();
```

A paused world does not step. It emits the `PAUSE` event.

#### Resume

```js
this.matter.world.resume();
```

It emits the `RESUME` event. `this.matter.pause()` and `this.matter.resume()` do the same.

#### Time scale

Set the time scale of the engine for slow motion. `1` is normal speed and `0` freezes every body.

```js
this.matter.world.engine.timing.timeScale = 0.5;
```

#### Drag object

A pointer constraint lets the player pick up and drag bodies with the mouse or a finger.

```js
const drag = this.matter.add.mouseSpring();
// const drag = this.matter.add.mouseSpring(options);
```

`this.matter.add.pointerConstraint(options)` is the same method under another name. These are the options and their defaults.

```js
{
    length: 0.01,
    stiffness: 0.1,
    damping: 0,
    angularStiffness: 1,
    collisionFilter: {
        category: 0x0001,
        mask: 0xFFFFFFFF,
        group: 0
    }
}
```

- `collisionFilter` : Which bodies can be dragged. It is tested against the filter of each body, as in a [collision](#game-object-collision).

A body made with `ignorePointer: true` is never dragged.

```js
// Turn dragging off and on
drag.active = false;

// Let go of the body being dragged
drag.stopDrag();

// Remove it
drag.destroy();
```

The world emits events as a body is dragged.

```js
const Events = Phaser.Physics.Matter.Events;

this.matter.world.on(Events.DRAG_START, (body, part, constraint) => {});
this.matter.world.on(Events.DRAG, (body, constraint) => {});
this.matter.world.on(Events.DRAG_END, (body, constraint) => {});
```

### World bounds

#### Enable

`setBounds` makes four static walls around an area, which is the size of the game if you pass nothing.

```js
this.matter.world.setBounds();
// this.matter.world.setBounds(x, y, width, height);
// this.matter.world.setBounds(x, y, width, height, thickness, left, right, top, bottom);
```

- `thickness` : The thickness of each wall, in pixels. The default is 64. The walls sit outside the area.
- `left`, `right`, `top`, `bottom` : Pass `false` to leave that wall out.

The walls are Matter bodies. You can read them from `this.matter.world.walls`, which has the properties `left`, `right`, `top` and `bottom`.

```js
// A world with no ceiling
this.matter.world.setBounds(0, 0, 1600, 600, 64, true, true, false, true);
```

### Gravity

Gravity is a direction, `x` and `y`, multiplied by `scale`. The defaults are `0`, `1` and `0.001`.

```js
this.matter.world.setGravity(x, y);
// this.matter.world.setGravity(x, y, scale);
```

```js
// No gravity, for a top-down game
this.matter.world.disableGravity();
```

A body can ignore gravity, or take more or less of it. See [Gravity](#gravity-1) under Movement.

### Constraint

A constraint joins two bodies, or a body and a point in the world, and keeps them a set distance apart. A stiff constraint is a rod or a pin. A soft one is a spring.

#### Constraint of 2 game objects

```js
const constraint = this.matter.add.constraint(gameObjectA, gameObjectB);
// const constraint = this.matter.add.constraint(gameObjectA, gameObjectB, length, stiffness, options);
```

- `gameObjectA`, `gameObjectB` : Matter Game Objects, or Matter bodies.
- `length` : The resting length of the constraint. If you leave it out, it is the distance between the two when the constraint is made.
- `stiffness` : `1`, the default, is very stiff. `0.2` acts as a soft spring.
- `options` :

  ```js
  {
      pointA: { x: 0, y: 0 },
      pointB: { x: 0, y: 0 },
      damping: 0,
      angularStiffness: 0,
      // render: {
      //     visible: true
      // }
  }
  ```

  - `pointA`, `pointB` : Where the constraint is fixed to each body, as an offset from its center.
  - `damping` : How much the constraint resists the bodies bouncing back and forth. `0` is none.

`joint` and `spring` are the same method under other names.

```js
const boxA = this.matter.add.image(400, 200, "crate");
const boxB = this.matter.add.image(500, 200, "crate");

// A rod of 100 pixels
this.matter.add.joint(boxA, boxB, 100, 1);

// A spring, fixed 20 pixels right of the center of boxA
this.matter.add.spring(boxA, boxB, 80, 0.02, {
  damping: 0.05,
  pointA: { x: 20, y: 0 },
});
```

For a pin joint, which lets two bodies turn around one point, use a length of `0` and a stiffness of `0.7` or more. If a constraint is unstable, lower its stiffness or raise `constraintIterations` in the [configuration](#world-configuration).

#### Constraint to world position

```js
const constraint = this.matter.add.worldConstraint(
  gameObjectB,
  length,
  stiffness,
  options
);
```

- `gameObjectB` : A Matter Game Object, or a Matter body.
- `length`, `stiffness` : As above.
- `options` : As above, where:
  - `pointA` : The position in the world to fix the constraint to.
  - `pointB` : The offset from the center of `gameObjectB`.

```js
// A lamp which hangs from the top of the screen
const lamp = this.matter.add.image(512, 150, "lamp");

this.matter.add.worldConstraint(lamp, 120, 0.9, {
  pointA: { x: 512, y: 0 },
});
```

#### Chain game objects

`chain` joins each body of a composite to the next with a constraint. It returns the composite you gave it.

```js
this.matter.add.chain(composite, xOffsetA, yOffsetA, xOffsetB, yOffsetB, options);
```

- `composite` : A composite, such as an [image composite](#image-composite).
- `xOffsetA`, `yOffsetA` : Where the constraint is fixed to the first body of each pair, as a fraction of the width and height of the body, from its center. So `0.5` is its right or bottom edge.
- `xOffsetB`, `yOffsetB` : The same, for the second body of each pair.
- `options` :

  ```js
  {
      length: undefined,
      stiffness: 1,
      damping: 0,
      angularStiffness: 0,
      // render: {
      //     visible: true
      // }
  }
  ```

After the call, `composite.bodies` is the array of bodies and `composite.constraints` is the array of constraints.

```js
// A rope of 8 links, each joined from its bottom edge to the top edge of the next
const rope = this.matter.add.imageStack("link", null, 300, 100, 1, 8);

this.matter.add.chain(rope, 0, 0.5, 0, -0.5, { length: 0, stiffness: 0.9 });

// Hang the first link from a point in the world
this.matter.add.worldConstraint(rope.bodies[0], 20, 0.9, {
  pointA: { x: 300, y: 80 },
});
```

The factory can build other composites: `stack`, `pyramid`, `mesh`, `softBody`, `car` and `newtonsCradle`.

#### Remove constraint

```js
this.matter.world.removeConstraint(constraint);
```

`this.matter.world.remove(object)` removes a body, a constraint or a composite.

### Queries

These methods find bodies without a collision. Each takes an optional array of bodies to search, and searches every body in the world without it.

```js
// The bodies under the pointer
const bodies = this.matter.intersectPoint(pointer.worldX, pointer.worldY);

// The bodies in a rectangle, from its top-left corner
const inArea = this.matter.intersectRect(x, y, width, height);

// The bodies which a line crosses
const hit = this.matter.intersectRay(x1, y1, x2, y2);
// const hit = this.matter.intersectRay(x1, y1, x2, y2, rayWidth, bodies);

// The bodies which touch a body
const touching = this.matter.intersectBody(body);

// Is a point inside a body?
const inside = this.matter.containsPoint(body, x, y);
```

`overlap` tests one body, or an array of them, against others, and can call a function for each pair it finds. It returns `true` if any overlap.

```js
this.matter.overlap(player, coins, (bodyA, bodyB, info) => {
  // bodyA is the body of the player
});
```

Bodies which collide are pushed apart, so `overlap` is for sensors, and for bodies whose collision filters keep them from colliding.

### Tilemaps

Mark the tiles which collide, then convert the layer. Each colliding tile gets a static body.

```js
const layer = map.createLayer("Ground", tileset);

layer.setCollisionByProperty({ collides: true });

this.matter.world.convertTilemapLayer(layer);
```

A tile with collision shapes drawn in the collision editor of Tiled uses those shapes. Any other tile gets a rectangle. The body of a tile is `tile.physics.matterBody.body`.

After you change tiles, convert them with `this.matter.world.convertTiles(tiles)`, or one at a time with `this.matter.add.tileBody(tile)`.

A body which slides along a row of tile bodies can catch on the seams between them. Give it a `chamfer` to round its corners.

### Debug

Set `debug` to `true` in the [configuration](#world-configuration) to draw every body and constraint, or to an object to choose what is drawn and in which colors.

```js
matter: {
  debug: {
    showVelocity: true,
    showCollisions: true,
    showSleeping: true,
  },
}
```

A compound body is outlined along its outer edges only, unless `showInternalEdges` is `true`.

To hide the drawing while the game runs, turn it off and clear what was drawn.

```js
this.matter.world.drawDebug = false;
this.matter.world.debugGraphic.clear();
```

To style one body:

```js
this.matter.world.setBodyRenderStyle(body, lineColor, lineOpacity, lineThickness, fillColor, fillOpacity);
```

### Events

The world emits these events. Their names are in `Phaser.Physics.Matter.Events`.

| Event | Sent | Arguments |
| --- | --- | --- |
| `BEFORE_UPDATE` | Before each step of the engine | `event` |
| `AFTER_UPDATE` | After each step of the engine | `event` |
| `COLLISION_START` | When bodies start to touch | `event`, `bodyA`, `bodyB` |
| `COLLISION_ACTIVE` | On each step while bodies touch | `event`, `bodyA`, `bodyB` |
| `COLLISION_END` | When bodies stop touching | `event`, `bodyA`, `bodyB` |
| `DRAG_START` | When a pointer constraint picks up a body | `body`, `part`, `constraint` |
| `DRAG` | As it is dragged | `body`, `constraint` |
| `DRAG_END` | When it is let go | `body`, `constraint` |
| `SLEEP_START` | When a body falls asleep | `event`, `body` |
| `SLEEP_END` | When a body wakes | `event`, `body` |
| `BEFORE_ADD`, `AFTER_ADD` | When something is added to the world | `event` |
| `BEFORE_REMOVE`, `AFTER_REMOVE` | When something is removed from the world | `event` |
| `PAUSE`, `RESUME` | When the world is paused or resumed | |

```js
this.matter.world.on(Phaser.Physics.Matter.Events.AFTER_UPDATE, (event) => {
  // The engine has stepped
});
```

## Matter Game Object

A Matter Game Object is a Game Object with a Matter body, which is its `body` property. The body moves and turns the Game Object. Images and Sprites are the most common, and any Game Object can be given a body.

### Usage

#### Add Game Objects

Matter must be enabled first. See [World configuration](#world-configuration).

##### Image object

```js
const image = this.matter.add.image(x, y, key, frame);
// const image = this.matter.add.image(x, y, key, frame, options);
```

- `options` : [Options object](#game-object-configuration)

Without a `shape` in its options, the body is a rectangle the size of the frame.

##### Sprite object

A Sprite is an Image which can play animations.

```js
const sprite = this.matter.add.sprite(x, y, key, frame);
// const sprite = this.matter.add.sprite(x, y, key, frame, options);
```

- `options` : [Options object](#game-object-configuration)

##### Any game object

`gameObject` gives a body, and the Matter methods on this page, to a Game Object you have already made.

```js
this.matter.add.gameObject(gameObject);
// this.matter.add.gameObject(gameObject, options);
```

- `options` : [Options object](#game-object-configuration)

```js
const platform = this.add.rectangle(500, 300, 80, 20, 0x00ff00);

this.matter.add.gameObject(platform, { isStatic: true });
```

> **Warning**
>
> Keep Matter Game Objects out of Containers. The Game Object is drawn with the transform of its Container, but its body is not moved by it, so the two drift apart.

##### Image composite

Create a new composite containing Matter Image objects created in a grid arrangement.

```js
const composite = this.matter.add.imageStack(key, frame, x, y, columns, rows);
// const composite = this.matter.add.imageStack(key, frame, x, y, columns, rows, columnGap, rowGap, options);
```

- `key`, `frame` : Texture key and frame name. Pass `null` for no frame.
- `x`, `y` : Top-left position of these game objects.
- `columns`, `rows` : The number of columns/rows in the grid.
- `columnGap`, `rowGap` : The distance between each column/row. The default is 0.
- `options` : [Options object](#game-object-configuration), used for every Image.
- `composite` : Composite matter object.
  - `composite.bodies` : An array of bodies. The Image of each is its `gameObject` property.

##### Bodies without a Game Object

The factory can make a body on its own. Nothing is drawn for it, except by the debug drawing. This suits walls, floors and triggers.

```js
this.matter.add.rectangle(x, y, width, height, options);
this.matter.add.circle(x, y, radius, options);
this.matter.add.polygon(x, y, sides, radius, options);
this.matter.add.trapezoid(x, y, width, height, slope, options);
this.matter.add.fromVertices(x, y, vertexSets, options);
```

`x` and `y` are the center of the body. `fromVertices` takes a string of points, such as `'0 0 60 0 30 40'`, or an array of `{ x, y }` points. A concave shape is split into convex parts.

```js
this.matter.add.rectangle(400, 580, 800, 40, { isStatic: true });
this.matter.add.circle(600, 100, 20, { restitution: 0.9 });
```

##### Game Object configuration

These are the options of a body, with their defaults. The factory methods above all take them.

```js
{
    label: 'Body',
    shape: 'rectangle',
    chamfer: null,

    isStatic: false,
    isSensor: false,
    isSleeping: false,
    ignoreGravity: false,
    ignorePointer: false,

    sleepThreshold: 60,
    density: 0.001,
    restitution: 0,
    friction: 0.1,
    frictionStatic: 0.5,
    frictionAir: 0.01,

    force: { x: 0, y: 0 },
    angle: 0,
    torque: 0,

    gravityScale: { x: 1, y: 1 },

    collisionFilter: {
        group: 0,
        category: 0x0001,
        mask: 0xFFFFFFFF,
    },

    // inertia: Infinity,

    // parts: [],

    // attractors: [
    //     (bodyA, bodyB) => ({ x, y }),
    // ],

    // wrapBounds: {
    //     min: { x: 0, y: 0 },
    //     max: { x: 800, y: 600 }
    // },

    slop: 0.05,

    timeScale: 1,
}
```

- `label` : An arbitrary `String` name to help the user identify and manage bodies.
- `shape` : The shape of the body of a Game Object. The body-only factory methods don't use it.

  - A string : `'rectangle'`, `'circle'`, `'trapezoid'` or `'polygon'`, for that shape at its default size.
  - An object :

    - Rectangle shape

      ```js
      {
          type: 'rectangle',
          // width: gameObject.width
          // height: gameObject.height
      }
      ```

    - Circle shape

      ```js
      {
          type: 'circle',
          // radius: (Math.max(gameObject.width, gameObject.height) / 2),
          // maxSides: 25
      }
      ```

    - Trapezoid shape

      ```js
      {
          type: 'trapezoid',
          // slope: 0.5,
      }
      ```

    - Polygon shape

      ```js
      {
          type: 'polygon',
          // radius: (Math.max(gameObject.width, gameObject.height) / 2),
          // sides: 5,
      }
      ```

    - Vertices

      ```js
      {
          type: 'fromVertices',
          verts: points,
          // flagInternal: false,
          // removeCollinear: 0.01,
          // minimumArea: 10,
      }
      ```

      - `points` :
        - A string : `'x0 y0 x1 y1 ...'`
        - An array of points : `[{x:x0, y:y0}, {x:x1, y:y1}, ...]`

    - A shape exported from PhysicsEditor. Load the file as JSON and pass the entry for the shape.

      ```js
      // In preload: this.load.json('shapes', 'shapes.json');
      const shapes = this.cache.json.get("shapes");

      this.matter.add.sprite(400, 100, "banana", null, { shape: shapes.banana });
      ```

- `chamfer` : Rounds the corners of a rectangle, trapezoid or polygon.
  - `null`
  - `{ radius: value }`
  - `{ radius: [topLeft, topRight, bottomRight, bottomLeft] }`
- `isStatic` : A flag that indicates whether a body is considered static. A static body can never change position or angle and is completely fixed.
- `isSensor` : A flag that indicates whether a body is a sensor. Sensor triggers collision events, but doesn't react with colliding body physically.
- `isSleeping` : A flag that indicates whether the body is considered sleeping. A sleeping body acts similar to a static body, except it is only temporary and can be awoken.
- `ignoreGravity` : Set `true` and the gravity of the world does not move this body.
- `ignorePointer` : Set `true` and a pointer constraint can't drag this body.
- `sleepThreshold` : The number of updates in which this body must have _near-zero velocity_ before it is set as sleeping.
- `density` : Density of the body, that is its mass per unit area.
- `restitution` : The restitution/bounce/elasticity of the body. The value is always positive and is in the range `(0, 1)`.
  - `0` : Collisions may be perfectly inelastic and no bouncing may occur.
  - `0.8` : The body may bounce back with approximately 80% of its kinetic energy.
- `friction` : Friction of the body. The value is always positive and is in the range `(0, 1)`.
  - `0` : The body may slide indefinitely.
  - `1` : The body may come to a stop almost instantly after a force is applied.
- `frictionStatic` : The static friction of the body (in the Coulomb friction model).
  - `0` : The body will never 'stick' when it is nearly stationary and only dynamic `friction` is used.
  - `10` : The higher the value, the more force it will take to initially get the body moving when nearly stationary.
- `frictionAir` : The air friction of the body (air resistance).
  - `0` : The body will never slow as it moves through space.
  - The higher the value, the faster a body slows when moving through space.
- `force` : The force to apply in the current step.
- `angle` : Angle of the body, in radians.
- `torque` : the torque (turning force) to apply in the current step.
- `gravityScale` : How much of the gravity of the world this body takes, on each axis.
- `collisionFilter` : An `Object` that specifies the collision filtering properties of this body.
  - `collisionFilter.group`
  - `collisionFilter.category` : A bit field that specifies the collision category this body belongs to.
  - `collisionFilter.mask` : A bit mask that specifies the collision categories this body may collide with.
- `inertia` : How hard the body is to rotate. If you leave it out, it is worked out from the shape and mass. `Infinity` stops the body from rotating.
- `parts` : The bodies which make up a [compound body](#compound-bodies).
- `attractors` : See [Attractors](#attractors).
- `wrapBounds` : See [Wrap](#wrap).
- `slop` : A tolerance on how far a body is allowed to 'sink' or rotate into other bodies.
  - The default should generally suffice, although very large bodies may require larger values for stable stacking.
- `timeScale` : The speed of time for this body alone. `0.5` is half speed.

When two bodies touch, the friction between them is the lower of their two `friction` values. The bounce and the static friction are the higher of the two.

###### Game Object collision

Whether two bodies collide is decided from the `collisionFilter` of each:

- If both have the same `group`, and it is not zero, they always collide if it is positive, and never collide if it is negative.
- Otherwise, they collide if the mask of each includes the category of the other:
  - Collision = ((categoryA & maskB) !== 0) && ((categoryB & maskA) !== 0)

By default every body has category 1, a mask of all categories, and group 0, so every body collides with every other.

#### Movement

Setting `x`, `y`, `angle` or the scale of a Matter Game Object moves, turns or scales its body at once. To move a body so that it pushes others out of its way, give it a velocity or a force.

##### Velocity

```js
gameObject.setVelocity(x, y);
```

```js
gameObject.setVelocityX(x);
```

```js
gameObject.setVelocityY(y);
```

Velocity is in pixels per step of 1000 / 60 ms. See [Units](#units).

```js
const velocity = gameObject.getVelocity(); // { x, y }
```

##### Acceleration

###### Force

Matter has no acceleration setting. You push a body with a force, which lasts for one step, so apply it on each update for a steady push.

- Applies a force to a body, at its center.

  ```js
  gameObject.applyForce(force);
  ```

  - `force` : `{x, y}`

- Applies a force to a body from a given position. A force away from the center also turns the body.

  ```js
  gameObject.applyForceFrom(position, force);
  ```

  - `position` : `{x, y}`, in the world
  - `force` : `{x, y}`

- Apply thrust in the direction the body faces.

  ```js
  gameObject.thrust(speed);
  ```

  - `speed` : A number. The size of the force.

- Apply thrust to the left of the direction the body faces.

  ```js
  gameObject.thrustLeft(speed);
  ```

- Apply thrust to the right of the direction the body faces.

  ```js
  gameObject.thrustRight(speed);
  ```

- Apply thrust backwards.

  ```js
  gameObject.thrustBack(speed);
  ```

```js
update() {
  if (this.cursors.up.isDown) {
    this.ship.thrust(0.01);
  }
}
```

###### Gravity

- Ignore world gravity

  ```js
  gameObject.setIgnoreGravity(ignore);
  ```

  - `ignore` : Set to true to ignore the effect of world gravity

- Take more or less of it, with `gravityScale` in the [options](#game-object-configuration) of the body.

  ```js
  // A balloon which falls at a fifth of the usual rate
  this.matter.add.image(300, 100, "balloon", null, {
    gravityScale: { x: 1, y: 0.2 },
  });
  ```

###### Friction

```js
gameObject.setFriction(value, air, fstatic);
```

```js
gameObject.setFrictionAir(v);
```

```js
gameObject.setFrictionStatic(v);
```

`value` is the friction against other bodies, `air` slows the body as it moves, and `fstatic` is how hard it is to start it moving from rest. `air` and `fstatic` are optional.

#### Rotation

##### Fixed rotation

```js
gameObject.setFixedRotation();
```

The body no longer rotates, and its angular velocity is set to zero. Use it for a character which should stay upright.

```js
// Let it rotate again. Added in Phaser 4.3.
gameObject.setFixedRotation(false);
```

##### Angular velocity

```js
gameObject.setAngularVelocity(v);
```

```js
const v = gameObject.getAngularVelocity();
```

It is in radians per step of 1000 / 60 ms.

#### Collision

##### Enable

Every body collides unless its [collision filter](#game-object-collision) says otherwise. A sensor is a body which detects collisions, and sends the collision events, but is never pushed and never pushes.

- Get

  ```js
  const isSensor = gameObject.isSensor();
  ```

- Set

  ```js
  gameObject.setSensor(value);
  ```

  - `value` : Set `true` to enable sensor.

A static body collides, but never moves.

```js
gameObject.setStatic(true);

const isStatic = gameObject.isStatic();
```

##### Collision group

- Collision group

  ```js
  gameObject.setCollisionGroup(value);
  ```

  Bodies with the same positive group always collide with each other, and bodies with the same negative group never do. `nextGroup` gives a group which is not yet used.

  ```js
  // The parts of a ragdoll should not collide with each other
  const group = this.matter.world.nextGroup(true);

  head.setCollisionGroup(group);
  torso.setCollisionGroup(group);
  ```

- Collision category

  1. Get new collision category

     ```js
     const category = this.matter.world.nextCategory();
     ```

     - `category` : A number with one bit set: `2`, `4`, `8` and so on. There are 32 categories, and every body starts in category `1`.

  1. Set collision category of game object

     ```js
     gameObject.setCollisionCategory(category);
     ```

  1. Set category mask

     ```js
     gameObject.setCollidesWith([categoryA, categoryB, ...]);
     // gameObject.setCollidesWith(categoryA);
     ```

  ```js
  const PLAYER = this.matter.world.nextCategory();
  const ENEMY = this.matter.world.nextCategory();

  // The player collides with the default category and with enemies
  this.player.setCollisionCategory(PLAYER).setCollidesWith([1, ENEMY]);
  ```

  The mask of a body includes every category by default, so a body in a new category still collides with everything until you call `setCollidesWith`. Arcade Physics is the other way around.

> **Warning**
>
> `nextCategory` and `nextGroup` count up from a number shared by every Scene, and it is not reset when a Scene restarts. Make your categories once, or call `this.matter.world.resetCollisionIDs()` before you make them in `create`.

##### Collision event

A Matter Game Object emits `'collide'`, `'collideActive'` and `'collideEnd'`. This is the plainest way to react to a collision.

```js
player.on("collide", (myBody, otherBody, pair) => {
  if (otherBody.label === "spikes") {
    this.scene.restart();
  }
});
```

- `myBody` : The body of this Game Object, or the part of it which was hit.
- `otherBody` : The other body. Its Game Object, if it has one, is `otherBody.gameObject`.
- `pair` : The Matter collision pair. `pair.collision.normal` and `pair.collision.depth` describe the contact.

You can set one callback on a Game Object instead.

```js
gameObject.setOnCollide((pair) => {});
gameObject.setOnCollideActive((pair) => {});
gameObject.setOnCollideEnd((pair) => {});

// Only for collisions with one body, Game Object, or an array of them
gameObject.setOnCollideWith(other, (otherBody, pair) => {});
```

These callbacks never run for a [compound body](#compound-bodies). Use the Game Object events for those.

The world emits an event for all the collisions of a step.

```js
this.matter.world.on(Phaser.Physics.Matter.Events.COLLISION_START, (event, bodyA, bodyB) => {
  for (const pair of event.pairs) {
    // pair.bodyA, pair.bodyB
  }
});
```

- `event` :
  - `event.pairs` : An array of collision pairs
    - `event.pairs[i].bodyA`, `event.pairs[i].bodyB` : Matter body object.
      - `body.gameObject` : Game object of matter body.
- `bodyA`, `bodyB` : The two bodies of one pair only. Loop over `event.pairs` to see them all.

`COLLISION_ACTIVE` is sent on each step while bodies touch, and `COLLISION_END` when they part.

##### Collision bound

These methods replace the body of a Game Object with one of a new shape.

- Rectangle

  ```js
  gameObject.setRectangle(width, height, options);
  ```

- Circle

  ```js
  gameObject.setCircle(radius, options);
  ```

- Polygon

  ```js
  gameObject.setPolygon(radius, sides, options);
  ```

- Trapezoid

  ```js
  gameObject.setTrapezoid(width, height, slope, options);
  ```

- Any

  ```js
  gameObject.setBody(config, options);
  ```

  - `config` : A shape, as for `shape` in the [options](#game-object-configuration).
  - `options` : [Options object](#game-object-configuration)

- A body you have made

  ```js
  gameObject.setExistingBody(body);
  ```

> **Warning**
>
> Each of these makes a new body. The friction, bounce, collision filter and callbacks you set on the old body are lost, so set them again, or pass them in `options`.

##### Compound bodies

A compound body is one body made of parts. Each part can have its own `label`, and can be a sensor, so a collision tells you which part was hit. This player has a sensor under its feet, to know when it stands on the ground.

```js
const player = this.matter.add.sprite(0, 0, "hero");
const { width: w, height: h } = player;

const main = this.matter.bodies.rectangle(0, 0, w * 0.6, h, {
  chamfer: { radius: 8 },
});

const foot = this.matter.bodies.rectangle(0, h / 2, w * 0.4, 4, {
  isSensor: true,
  label: "foot",
});

const body = this.matter.body.create({
  parts: [main, foot],
  friction: 0.01,
});

// The sprite moves to where the parts were made, so place it afterwards
player.setExistingBody(body).setFixedRotation().setPosition(200, 300);

this.groundContacts = 0;

player.on("collide", (myBody, other) => {
  if (myBody.label === "foot" && !other.isSensor) {
    this.groundContacts++;
  }
});

player.on("collideEnd", (myBody, other) => {
  if (myBody.label === "foot" && !other.isSensor) {
    this.groundContacts--;
  }
});
```

The player can jump when `this.groundContacts` is more than zero.

`this.matter.bodies` makes bodies without adding them to the world, and `this.matter.body` is the Matter `Body` module. The position of a compound body is its center of mass. Its friction and bounce are those of the parent, which are the options you pass to `create`. Fix a constraint to the parent body, not to a part.

##### Bounce

```js
gameObject.setBounce(v);
```

- restitution

`0` is no bounce and `1` bounces back at the speed it arrived. A collision slower than `restingThresh` in the [configuration](#world-configuration) does not bounce at all.

#### Mass

```js
gameObject.setMass(v);
```

```js
gameObject.setDensity(v);
```

The mass of a body is its area multiplied by its density, so setting one changes the other. A heavier body is harder to push.

```js
// How hard the body is to rotate. Added in Phaser 4.3.
gameObject.setInertia(v);
```

#### Wrap

A body with `wrapBounds` in its options comes back on the opposite side when it leaves that area.

```js
const wrapBounds = {
  min: { x: 0, y: 0 },
  max: { x: 800, y: 600 },
};

this.matter.add.image(400, 300, "asteroid", null, { wrapBounds });
```

This replaces `plugin: { wrap }` in the options of a body, and the `plugins: { wrap: true }` setting of the world.

#### Attractors

A body with `attractors` in its options applies a force to every other body, on each step. Each attractor is a function which is given the two bodies, and returns the force for the second one.

```js
const sun = this.matter.add.image(400, 200, "sun", null, {
  shape: { type: "circle", radius: 64 },
  attractors: [
    (bodyA, bodyB) => ({
      x: (bodyA.position.x - bodyB.position.x) * 0.000001,
      y: (bodyA.position.y - bodyB.position.y) * 0.000001,
    }),
  ],
});
```

This replaces `plugin: { attractors }` in the options of a body, and the `plugins: { attractors: true }` setting of the world.

#### Sleep

A body which has been still for a while can fall asleep. The engine skips a sleeping body until something hits it, which saves time in a world of many resting bodies.

##### Enable

```js
const config = {
  // ...
  physics: {
    matter: {
      // ...
      enableSleeping: true,
      // ...
    },
  },
};
```

A sleeping body ignores `setVelocity` and forces. Wake it first, or keep bodies the player controls awake.

```js
gameObject.setAwake();
gameObject.setToSleep();
```

##### Sleep threshold

The number of steps a body must be still before it sleeps. The default is 60.

```js
gameObject.setSleepThreshold(value);
```

##### Sleep events

A Game Object sends the sleep events only after you ask it to.

```js
// The sleep start event, and the sleep end event
gameObject.setSleepEvents(true, true);
```

- Sleeping start

  ```js
  this.matter.world.on(Phaser.Physics.Matter.Events.SLEEP_START, (event, body) => {});
  ```

- Sleeping end

  ```js
  this.matter.world.on(Phaser.Physics.Matter.Events.SLEEP_END, (event, body) => {});
  ```

## Changes in Phaser 4.3

Some bodies behave differently from Phaser 4.2 and earlier.

- `restingThresh` and `restingThreshTangent` now default to 2 and about 2.449, as in Matter itself. Bodies with `restitution` bounce for longer. For the old behavior:

  ```js
  matter: {
    restingThresh: 4,
    restingThreshTangent: 6,
  }
  ```

- Compound and concave bodies have the correct inertia, so they rotate differently.
- `gravityScale` works again, so a body which sets it falls at a different speed.
- `set60Hz` and `set30Hz` work again.
- The body of a tile flipped or rotated in Tiled is flipped and rotated with it.
- A Game Object with a negative scale on one axis, to flip it, collides correctly.
- `body.speed` and `body.angularSpeed`, read in a collision event, are from the end of the step before.

## Tutorials

- [Rigid Body Stacking](https://phaser.io/tutorials/game-mechanics/rigid-body-stacking): towers of crates which stay standing, by tuning iterations and friction
- [Ragdoll](https://phaser.io/tutorials/game-mechanics/ragdoll): a figure of ten bodies joined with pin joints
- [Elastic Structures](https://phaser.io/tutorials/game-mechanics/elastic-structures): a truss bridge of spring constraints which breaks under load
- [Pinball Flippers](https://phaser.io/tutorials/game-mechanics/pinball-flippers): hinged flippers and bumpers which kick the ball
- [Slingshot Physics Puzzles](https://phaser.io/tutorials/game-mechanics/physics-puzzles): a slingshot which fires at a tower of crates
- [Fluid Simulation](https://phaser.io/tutorials/game-mechanics/fluid-simulation): water made from a pool of small circular bodies

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
- [samme](https://github.com/samme)
