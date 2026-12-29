# Group

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/group) · [Guide](../../README.md)

A Group is a way for you to create, manipulate, or recycle similar Game Objects. Group membership is non-exclusive. A Game Object can belong to several groups, one group, or none.

Groups themselves aren't displayable, and can't be positioned, rotated, scaled, or hidden. A Group doesn't draw or move its members: each one is still on the Display List of the Scene. To move Game Objects together, use a [Container](container.md).

For Game Objects with Arcade Physics bodies, use `this.physics.add.group` or `this.physics.add.staticGroup`, which make a Group that gives each member a body.

## Add group object

```javascript
const group = this.add.group(config);
// const group = this.add.group(gameObjects, config);  // Add game objects into group
```

- `config`

    ```javascript
    {
        classType: Phaser.GameObjects.Sprite,
        name: '',
        defaultKey: null,
        defaultFrame: null,
        active: true,
        maxSize: -1,
        runChildUpdate: false,
        createCallback: null,
        removeCallback: null,
        createMultipleCallback: null
    }
    ```

  - `classType` : The class of the game objects the group creates. It is called as `new classType(scene, x, y, key, frame)`.
    - [Sprite](sprite.md) : `Phaser.GameObjects.Sprite`
    - [Image](image.md) : `Phaser.GameObjects.Image`
    - Or a class of your own which extends one of them.
  - `defaultKey`, `defaultFrame` : The texture key and frame for new game objects, when none is given.
  - `maxSize` : The most members the group can have. `-1` is no limit.
  - `runChildUpdate` : Set `true` to call `gameObject.update(time, delta)` on each active member, every frame.
  - `createCallback` : A function to be called when adding or creating group members.

    ```javascript
    const callback = (gameObject) => {
    };
    ```

  - `removeCallback` : A function to be called when removing group members.

    ```javascript
    const callback = (gameObject) => {
    };
    ```

  - `createMultipleCallback` : A function to be called when creating several group members at once.

    ```javascript
    const callback = (gameObjects) => {
    };
    ```

## Add game object

```javascript
group.add(gameObject);
// group.add(gameObject, true);  // add this game object to display and update list of scene
```

```javascript
group.addMultiple(gameObjects);   // array of game objects
// group.addMultiple(gameObjects, true);
```

- Game object will only be added once.
- Game object will be removed automatically when destroyed.
- Game object is not added if the group is full.

## Remove game object

```javascript
group.remove(gameObject);
// group.remove(gameObject, true);  // also remove this game object from display and update list of scene
// group.remove(gameObject, true, true);  // also destroy this game object
```

Remove all game objects

```javascript
group.clear();
// group.clear(removeFromScene, destroyChild);
```

## Get game objects

- Get all game objects.

    ```javascript
    const gameObjects = group.getChildren();  // array of game objects
    ```

    The members are held in `group.children`, which is a JavaScript `Set`. `getChildren` returns a new array of them on each call.

    ```javascript
    group.children.forEach((gameObject) => {
        // ...
    });
    ```

- Get all matching game objects

    ```javascript
    const gameObjects = group.getMatching(property, value);
    // const gameObjects = group.getMatching(property, value, startIndex, endIndex);
    ```

- Amount of game objects.

    ```javascript
    const len = group.getLength();
    ```

- Group is full. Maximum size is set in `maxSize`.

    ```javascript
    const isFull = group.isFull();
    ```

- Game object is in group.

    ```javascript
    const isInGroup = group.contains(child);
    ```

## Group actions

These methods change every member of the group. Where a method has a `step` argument, the step is added to the value for each member in turn.

### Property

- Set property

    ```javascript
    group.propertyValueSet(key, value);
    // group.propertyValueSet(key, value, step, index, direction);
    ```

  - `direction` :
    - `1` : From beginning to end
    - `-1` : From end to beginning
- Increase property

    ```javascript
    group.propertyValueInc(key, value);
    // group.propertyValueInc(key, value, step, index, direction);
    ```

  - `direction` :
    - `1` : From beginning to end
    - `-1` : From end to beginning

### Position

- Set Position

    ```javascript
    group.setX(value);
    // group.setX(value, step);
    group.setY(value);
    // group.setY(value, step);
    group.setXY(x, y);
    // group.setXY(x, y, stepX, stepY);
    ```

- Increase Position

    ```javascript
    group.incX(value);
    // group.incX(value, step);
    group.incY(value);
    // group.incY(value, step);
    group.incXY(x, y);
    // group.incXY(x, y, stepX, stepY);
    ```

- Shift position

    ```javascript
    group.shiftPosition(x, y);
    // group.shiftPosition(x, y, direction);
    ```

  - `direction` :
    - `0` : First to last
    - `1` : Last to first

### Angle

- Add to the angle of each member, in degrees

    ```javascript
    group.angle(value);
    // group.angle(value, step);
    ```

    or in radians

    ```javascript
    group.rotate(value);
    // group.rotate(value, step);
    ```

    Both add the value to the angle each member already has. To set an angle, use `group.propertyValueSet('angle', value)`.

- Rotate around a point

    ```javascript
    group.rotateAround(point, angle);
    ```

    or

    ```javascript
    group.rotateAroundDistance(point, angle, distance);
    ```

### Visible

- Set visible

    ```javascript
    group.setVisible(value);
    // group.setVisible(value, index, direction);
    ```

  - `index` : An optional offset to start from within the members.
  - `direction` : The direction to iterate through the members.
    - `1` : From beginning to end
    - `-1` : From end to beginning
- Toggle visible

    ```javascript
    group.toggleVisible();
    ```

### Alpha

- Set alpha

    ```javascript
    group.setAlpha(value);
    // group.setAlpha(value, step);
    ```

### Tint

- Set tint

    ```javascript
    group.setTint(value);
    // group.setTint(topLeft, topRight, bottomLeft, bottomRight);
    ```

### Blend mode

- Set [blend mode](../display.md#blend-mode)

    ```javascript
    group.setBlendMode(value);
    ```

### Scale

- Add to the scale of each member

    ```javascript
    group.scaleX(value);
    // group.scaleX(value, step);
    group.scaleY(value);
    // group.scaleY(value, step);
    group.scaleXY(scaleX, scaleY);
    // group.scaleXY(scaleX, scaleY, stepX, stepY);
    ```

    These add the value to the scale each member already has. A member with a scale of 1 has a scale of 3 after `group.scaleXY(2, 2)`.

- Set scale

    A Group has no `setScale` method. Use the action:

    ```javascript
    Phaser.Actions.SetScale(group.getChildren(), 2);
    ```

### Origin

- Set origin

    ```javascript
    group.setOrigin(originX, originY);
    // group.setOrigin(originX, originY, stepX, stepY);
    ```

### Depth

- Set depth

    ```javascript
    group.setDepth(value, step);
    ```

### Animation

- Play animation

    ```javascript
    group.playAnimation(key, startFrame);
    ```

### Hit area

- Set hit-area

    ```javascript
    group.setHitArea();
    // group.setHitArea(hitArea, hitAreaCallback);
    ```

### Shuffle

- Shuffle the order of the members

    ```javascript
    group.shuffle();
    ```

### Other actions

Every function in `Phaser.Actions` takes an array of game objects, so you can pass it the members of a group:

```javascript
Phaser.Actions.SetScrollFactor(group.getChildren(), 0);
```

See [Actions](../actions.md) for the full list.

## Active/inactive game objects

A Group uses the `active` property of its members to tell which are in use. This is what makes a Group work as a pool.

- Set inactive

    ```javascript
    group.kill(gameObject);         // gameObject.setActive(false)
    group.killAndHide(gameObject);  // gameObject.setActive(false).setVisible(false)
    ```

    The game object stays in the group, ready to be used again.

- Amount of active game objects

    ```javascript
    const activeCount = group.countActive();
    ```

    or

    ```javascript
    const activeCount = group.getTotalUsed();
    ```

- Amount of inactive game objects

    ```javascript
    const inactiveCount = group.countActive(false);
    ```

- Amount of free (maxSize - activeCount) game objects

    ```javascript
    const freeCount = group.getTotalFree();  // group.maxSize - group.getTotalUsed()
    ```

- Get first active/inactive game object,
  - Return `null` if no game object picked.

    ```javascript
    const gameObject = group.getFirst(active);  // active = true/false
    const gameObject = group.getFirstAlive(); // Equal to group.getFirst(true, ...)
    const gameObject = group.getFirstDead(); // Equal to group.getFirst(false, ...)
    ```

  - Create one if no game object picked.

    ```javascript
    const gameObject = group.getFirst(active, true, x, y, key, frame, visible);  // active = true/false
    const gameObject = group.getFirstAlive(true, x, y, key, frame, visible); // Equal to group.getFirst(true, ...)
    const gameObject = group.getFirstDead(true, x, y, key, frame, visible); // Equal to group.getFirst(false, ...)
    const gameObject = group.get(x, y, key, frame, visible); // Equal to group.getFirst(false, true, ...)
    ```

    - If a game object is picked, and `x` and `y` are given, it is moved there.
    - If none is picked, the group uses (`x`, `y`, `key`, `frame`) to create one of its `classType`. If the group is full, it returns `null`.

### A pool of game objects

`get` returns the first inactive member, or makes a new one. It only sets the position of a member it reuses, so make it active and visible yourself:

```javascript
const bullets = this.add.group({
    classType: Phaser.GameObjects.Image,
    defaultKey: 'bullet',
    maxSize: 20
});

const bullet = bullets.get(x, y);

if (bullet)
{
    bullet.setActive(true).setVisible(true);
}
```

When the bullet is done with, put it back in the pool:

```javascript
bullets.killAndHide(bullet);
```

## Create game objects

- Create one game object, add it to the group and to the scene. Returns `null` if the group is full.

    ```javascript
    const gameObject = group.create(x, y, key, frame);
    // const gameObject = group.create(x, y, key, frame, visible, active);
    ```

- Create several game objects at once.

    ```javascript
    const gameObjects = group.createMultiple(config);    // a config, or an array of them
    const gameObjects = group.createFromConfig(config);  // one config
    ```

- `config`

    ```javascript
    {
        classType: this.classType,
        key: undefined,             // Required. A texture key, or an array of them
        frame: null,                // A frame, or an array of them
        quantity: false,            // The number to create for each key and frame. Overrides frameQuantity
        visible: true,
        active: true,
        repeat: 0,                  // Repeat each key and frame combination this many more times
        randomKey: false,
        randomFrame: false,
        yoyo: false,
        frameQuantity: 1,
        max: 0,                     // The most to create. 0 is no limit

        // Position
        setXY: {
            x: 0,
            y: 0,
            stepX: 0,
            stepY: 0
        },
        // Actions.SetXY(gameObjects, x, y, stepX, stepY)
        gridAlign: false,
        // {
        //     width: -1,
        //     height: -1,
        //     cellWidth: 1,
        //     cellHeight: 1,    // the same as cellWidth, if that is given
        //     position: Phaser.Display.Align.TOP_LEFT,
        //     x: 0,
        //     y: 0
        // }
        // Actions.GridAlign(gameObjects, gridAlign)

        // Angle
        setRotation: {
            value: 0,
            step: 0
        },
        // Actions.SetRotation(gameObjects, value, step)

        // Scale
        setScale: {
            x: 1,
            y: 1,
            stepX: 0,
            stepY: 0
        },
        // Actions.SetScale(gameObjects, x, y, stepX, stepY)

        // Alpha
        setAlpha: {
            value: 1,
            step: 0
        },
        // Actions.SetAlpha(gameObjects, value, step)

        // Origin
        setOrigin: {
            x: 0.5,
            y: 0.5,
            stepX: 0,
            stepY: 0
        },

        // Depth
        setDepth: {
            value: 0,
            step: 0
        },

        // Scroll factor
        setScrollFactor: {
            x: 1,
            y: 1,
            stepX: 0,
            stepY: 0
        },

        // Input
        hitArea: null,
        hitAreaCallback: null,
        // Actions.SetHitArea(gameObjects, hitArea, hitAreaCallback)
    }
    ```

  - `classType` :
    - [Sprite](sprite.md): `Phaser.GameObjects.Sprite`
    - [Image](image.md): `Phaser.GameObjects.Image`

- Example: a row of 10 gems, 64 pixels apart.

    ```javascript
    const gems = this.add.group();

    gems.createMultiple({
        key: 'gem',
        quantity: 10,
        setXY: { x: 100, y: 300, stepX: 64 }
    });
    ```

## Destroy

- Destroy group only

    ```javascript
    group.destroy();
    ```

- Destroy group and children

    ```javascript
    group.destroy(true);
    ```

## Tutorials

- [Limited Shots on Screen](https://phaser.io/tutorials/game-mechanics/limited-shots-on-screen): a bullet group whose `countActive` decides if the player can fire again
- [Bullet Hell Patterns](https://phaser.io/tutorials/game-mechanics/bullet-hell-patterns): hundreds of bullets made with `create` from one group
- [Ability Gating](https://phaser.io/tutorials/game-mechanics/ability-gating): a static physics group which holds the platforms of a level

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
