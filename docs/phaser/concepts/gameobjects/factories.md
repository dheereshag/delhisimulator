# Game Object Factories

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/factories) · [Guide](../../README.md)

## Game Object Factory

The role of the Game Object Factory is to create Game Objects for you and add them to the Scene, making them immediately ready for use.

The Factory itself is a very small class, providing just a few properties and hooks. All Game Objects register themselves with it, which adds new methods to the class. You can create your own Game Objects that include a factory function, and so add methods of your own.

Every Scene has an instance of the `GameObjectFactory` class. By default, this is mapped to the Scene's `add` property. For example, here is how to create a Sprite via the Game Object Factory:

```js
const sprite = this.add.sprite(x, y, key);
```

Internally, there is no actual `sprite` method in the Game Object Factory itself. If you were to open the class file in an editor, you won't find it. This is because each Game Object is responsible for its own factory function. Here is the one for the Sprite:

```js
GameObjectFactory.register('sprite', function (x, y, texture, frame)
{
    return this.displayList.add(new Sprite(this.scene, x, y, texture, frame));
});
```

This code can be found in the `src/gameobjects/sprite/SpriteFactory.js` file within the Phaser repository. Nearly all Game Objects have similar `Factory.js` files, which are responsible for registering themselves with the Factory.

You can see the code is calling the static `GameObjectFactory.register` function and passing it the name of its own factory function, `sprite`, and a callback. The `register` function will take this callback and add it to the Factory, under the `sprite` property.

And it is this callback that is invoked whenever you call `this.add.sprite` in your game code. In this case, it's responsible for creating the Sprite instance and adding it to the display list, but any actual logic can take place here.

The callback is invoked using the Game Object Factory as the context, meaning that `this` within the callback is a reference to the Factory itself. This is why you can see it accessing the `this.displayList` property. This is a property available in the Game Object Factory class, which is a reference to the Scene Display List.

It's important to understand that while each Scene has its own instance of the Game Object Factory, registration of Game Objects with the Factory is global. This means that once a Game Object has been registered, its factory function is available to use from any Scene in your game.

The Factory is a convenience. It lets you create Game Objects without having to know how they are created and added to the Scene. You can also extend it with your own Game Objects, or replace the existing ones.

The [Game Objects](../gameobjects.md#the-game-objects) page lists the factory method of every Game Object. A few factory methods are added by other systems, such as `this.add.tilemap`, `this.add.tween`, `this.add.path` and `this.add.timeline`.

### How to bypass the Game Object Factory

If you wish to create a Game Object without using the Factory, you can do so by calling the Game Object constructor directly. For example, to create a Sprite you would do this:

```js
const sprite = new Phaser.GameObjects.Sprite(scene, x, y, key);

sprite.addToDisplayList();
```

Or pass it to `this.add.existing`, which adds it to the Display List and, if it has a `preUpdate` method, to the Update List:

```js
const sprite = this.add.existing(new Phaser.GameObjects.Sprite(this, x, y, key));
```

### Removing a Factory Function

If the Game Object Factory already has a function registered with a given name, it will skip any further registrations for the same name. Therefore, if you wish to replace one of the internal Phaser Game Objects with your own, you will need to remove the existing entry first before adding yours.

You can do this by calling the `remove` method:

```js
Phaser.GameObjects.GameObjectFactory.remove('sprite');
```

This will remove the `sprite` method from the Factory, allowing you to then add your own with the same name. This process is immediate.

### Adding Custom Game Objects to the Game Object Factory

You can extend the Game Object Factory by adding your own Game Objects to it. This is done by calling the static `register` method on the Factory itself. This method takes two arguments: The name of the Game Object, and a callback function that will create an instance of it.

Here is a class for our custom Game Object:

```js
class Bomb extends Phaser.GameObjects.Sprite
{
    constructor (scene, x, y)
    {
        super(scene, x, y, 'bomb');

        this.setScale(0.5);
    }

    preUpdate (time, delta)
    {
        super.preUpdate(time, delta);

        this.rotation += 0.01;
    }
}
```

This Game Object extends the Sprite class. It's a bomb that spins around on the screen, as managed by the rotation in the `preUpdate`. We will register this with the Game Object Factory using the `bomb` key. We'll do this in our Scene `init` method:

```js
class Example extends Phaser.Scene
{
    init ()
    {
        Phaser.GameObjects.GameObjectFactory.register('bomb', function (x, y)
        {
            return this.displayList.add(new Bomb(this.scene, x, y));
        });
    }
}
```

The `init` method is called first in a Scene. This means we can safely register our custom Game Object here, and it will be available for use in the Scene `create` method:

```js
create ()
{
    this.add.bomb(200, 200);
    this.add.bomb(400, 300);
    this.add.bomb(600, 400);
}
```

The Bomb is a Sprite, so it adds itself to the Update List when it is added to the Display List, and its `preUpdate` method is then called each frame. If your Game Object extends a class which doesn't do this, such as Image, add it to the Update List in the factory function:

```js
Phaser.GameObjects.GameObjectFactory.register('bomb', function (x, y)
{
    const bomb = new Bomb(this.scene, x, y);

    this.displayList.add(bomb);
    this.updateList.add(bomb);

    return bomb;
});
```

When coding your register functions you have access to the following properties:

| Property | Description |
| --- | --- |
| `this.scene` | A reference to the Scene that owns the Game Object Factory. |
| `this.systems` | A reference to the Scene Systems. |
| `this.events` | A reference to the Scene Event Emitter. |
| `this.displayList` | A reference to the Scene Display List. |
| `this.updateList` | A reference to the Scene Update List. |

In the example above we registered the Game Object in the Scene `init` method. However, it's also very common to register it in the Game Object file itself in order to keep things tidy and together.

Here is a variation of the Bomb Game Object that registers itself with the Factory:

```js
export class Bomb extends Phaser.GameObjects.Sprite
{
    constructor (scene, x, y)
    {
        super(scene, x, y, 'bomb');

        this.setScale(0.5);
    }

    preUpdate (time, delta)
    {
        super.preUpdate(time, delta);

        this.rotation += 0.01;
    }
}

Phaser.GameObjects.GameObjectFactory.register('bomb', function (x, y)
{
    return this.displayList.add(new Bomb(this.scene, x, y));
});
```

We can then import this into our Scene:

```js
import { Bomb } from './Bomb.js';
```

And call the `this.add.bomb` method as before.

## Game Object Creator

The role of the Game Object Creator is to create Game Objects based on configuration objects. You can choose to have them added to the Scene, or not. This lets you create Game Objects in advance, so you can avoid creating them during time-critical parts of your game.

The main difference between the Game Object Creator and the Game Object Factory is that all Creator functions take configuration objects, whereas the Factory functions take fixed arguments. Which one you use is up to you. The Creator is more flexible in how it reads the config objects, but the Factory functions are easier to understand and remember.

The Creator itself is a very small class, providing just a few properties and hooks. All Game Objects which have a creator function register it with the Creator, which adds new methods to the class. You can create your own Game Objects that include a creator function too.

Not every Game Object has a creator function. The Shapes, DOMElement, Extern and PathFollower have a factory function only.

Every Scene has an instance of the `GameObjectCreator` class. By default, this is mapped to the Scene's `make` property. For example, here is how to create a Sprite via the Game Object Creator:

```js
const sprite = this.make.sprite({
    x: 400,
    y: 300,
    key: 'playerAtlas',
    frame: 'idle'
});
```

The texture key and frame name in this example are made up. Use those of a texture your game has loaded.

Internally, there is no actual `sprite` method in the Game Object Creator itself. If you were to open the class file in an editor, you won't find it. This is because each Game Object is responsible for its own creator function. The Sprite creator code can be found in the `src/gameobjects/sprite/SpriteCreator.js` file within the Phaser repository. Nearly all Game Objects have similar `Creator.js` files, which are responsible for registering themselves with the Creator.

All Creator functions call the static `GameObjectCreator.register` function, and pass it the name of its own creator function, `sprite`, and a callback. The `register` function will take this callback and add it to the Creator, under the `sprite` property.

And it is this callback that is invoked whenever you call `this.make.sprite` in your game code. In this case, it's responsible for creating the Sprite instance from the config object and adding it to the display list, but any actual logic can take place here.

The callback is invoked using the Game Object Creator as the context, meaning that `this` within the callback is a reference to the Creator itself.

It's important to understand that while each Scene has its own instance of the Game Object Creator, registration of Game Objects with the Creator is global. This means that once a Game Object has been registered, its creator function is available to use from any Scene in your game.

As with the Factory, you can extend the Creator with your own Game Objects, or replace the existing ones.

### How to set Configuration Properties

As we've seen above, you pass in configuration objects to the Creator functions in order to make the Game Objects. The values in the config are used to set the properties of the Game Object being created, such as its position, scale, or rotation.

Most properties are read through a Phaser function called `GetAdvancedValue`, which allows a property to be expressed in 5 different ways.

The examples here create a Sprite and set its x coordinate. You can use the same approach on nearly all Game Object properties (see the table below).

#### 1. Explicit Value

The first way is to provide a fixed value:

```js
const sprite = this.make.sprite({
    x: 400
});
```

The Sprite will have an x position of 400.

#### 2. Random Array Value

You can pass in an array of values, in which case a random element from the array will be selected and used:

```js
const sprite = this.make.sprite({
    x: [ 400, 500, 600 ]
});
```

The Sprite x position will be randomly picked from the given array. So, its x coordinate could be 400, 500 or 600. You can pass in as many values as you like, and the Creator will pick a random one from the array each time.

#### 3. Random Integer Between Min and Max

You can pass in an object with a `randInt` property. This should be a 2 element array, where the first element is the minimum value and the second is the maximum. A random integer between the two will be selected and used:

```js
const sprite = this.make.sprite({
    x: { randInt: [ 100, 600 ]}
});
```

The Sprite x position will be a random integer between 100 and 600.

#### 4. Random Float Between Min and Max

You can pass in an object with a `randFloat` property. This should be a 2 element array, where the first element is the minimum value and the second is the maximum. A random float between the two will be selected and used:

```js
const sprite = this.make.sprite({
    x: { randFloat: [ 100, 600 ]}
});
```

The Sprite x position will be a random float between 100 and 600.

#### 5. Callback Value

Finally, you can pass in a callback function. This should return a value, which will be used as the property value:

```js
const sprite = this.make.sprite({
    x: (key) =>
    {
        return Math.random() * this.scale.width;
    }
});
```

The Sprite x position will be a random float between 0 and the width of the game. The callback is sent one parameter, the key of the property being set. In the example above, `key` would be `x`.

### Game Object Configuration Properties

The following table lists the properties which the creator functions read for you. Most Game Objects have properties of their own beyond this list, such as the `key` and `frame` of a Sprite.

All property values can be expressed via any of the 5 methods outlined above.

| Property | Data Type | Default |
| --- | --- | --- |
| `x` | `number` | 0 |
| `y` | `number` | 0 |
| `depth` | `number` | 0 |
| `scale` | `number` or `{ x, y }` | 1 |
| `rotation` | `number`, in radians | 0 |
| `angle` | `number`, in degrees | |
| `flipX` | `boolean` | `false` |
| `flipY` | `boolean` | `false` |
| `visible` | `boolean` | `true` |
| `alpha` | `number` | 1 |
| `blendMode` | `number` or `string` | The Game Object's own, which is `Phaser.BlendModes.NORMAL` for most |
| `scrollFactor` | `number` or `{ x, y }` | 1 |
| `origin` | `number` or `{ x, y }` | 0.5 |
| `add` | `boolean` | `true` |

A number given for `scale`, `scrollFactor` or `origin` sets both axes. To set each axis, give an object:

```js
const sprite = this.make.sprite({
    x: 400,
    y: 300,
    key: 'playerAtlas',
    scale: { x: 2, y: 1 },
    origin: { x: 0, y: 0.5 }
});
```

There are no `scaleX`, `scaleY`, `originX`, `originY`, `scrollFactorX` or `scrollFactorY` properties in the config.

Internally in Phaser, the common properties are set by the `Phaser.GameObjects.BuildGameObject` function, which you can find in the `src/gameobjects/BuildGameObject.js` file. If you write your own Creator function, you can use this function to handle the common properties for you:

```js
Phaser.GameObjects.GameObjectCreator.register('bomb', function (config, addToScene)
{
    if (config === undefined) { config = {}; }

    const bomb = new Bomb(this.scene, 0, 0);

    if (addToScene !== undefined)
    {
        config.add = addToScene;
    }

    Phaser.GameObjects.BuildGameObject(this.scene, bomb, config);

    return bomb;
});
```

### Animation Configuration

If you're creating a Game Object that supports animation, such as a Sprite, then you can also specify the animation details in the config object. For example, to create a Sprite and play an animation on it:

```js
const sprite = this.make.sprite({
    x: 400,
    y: 300,
    key: 'playerAtlas',
    anims: 'idle'
});
```

The `anims` property is a special property that is parsed by the Sprite Creator function. It tells the Creator that you wish to play an animation on the Sprite. The value of the `anims` property can be either a string, or an object.

In the example above, we're telling it to play the 'idle' animation, as this is the animation key we have defined.

The Creator function does not _create_ animations, it only plays them. The animation must already exist in your game before this call.

Rather than pass a string, you can also pass an object, which allows you to specify more details about the animation:

```js
const sprite = this.make.sprite({
    x: 400,
    y: 300,
    key: 'playerAtlas',
    anims: {
        key: 'idle',
        yoyo: true,
        repeat: -1,
        play: true
    }
});
```

The object can have these properties:

| Property | Description |
| --- | --- |
| `key` | The key of the animation. |
| `startFrame` | The frame to start from. |
| `delay` | The delay before it starts, in milliseconds. |
| `repeat` | How many times to repeat. -1 repeats forever. |
| `repeatDelay` | The delay before each repeat, in milliseconds. |
| `yoyo` | Should it play back to the start after reaching the end? |
| `play` | Set to `true` to play the animation at once. |
| `delayedPlay` | Play the animation after this many milliseconds. |

It can also have the other keys of a [play config](../animations.md), such as `frameRate`, `duration` or `timeScale`. A key it leaves out comes from the animation, as it does for `sprite.play`.

An object without `play` or `delayedPlay` only loads the animation, which sets the Sprite to its first frame. Call `sprite.play` to start it.

Internally in Phaser, this is handled by the `BuildGameObjectAnimation` function, which you can find in the `src/gameobjects/BuildGameObjectAnimation.js` file.

### Skipping the Display List

When you call a `make` function there is a second parameter you can pass, after the configuration object, which is `addToScene`. This is a boolean value that controls if the Game Object is automatically added to the Scene Display List, or not.

By default, this is `true`. You can change it in one of two ways. First, by passing `false` as the second parameter:

```js
const config = {
    x: 400,
    y: 300,
    key: 'playerAtlas',
    frame: 'idle'
};

const sprite = this.make.sprite(config, false);
```

Or, by setting the `add` property in the configuration object itself to `false`:

```js
const sprite = this.make.sprite({
    x: 400,
    y: 300,
    key: 'playerAtlas',
    frame: 'idle',
    add: false
});
```

In both cases, the Sprite will be created, but not added to the Scene Display List. This allows you to create a batch of Sprites in advance, and add each one when you need it, with its `addToDisplayList` method. A Game Object with a `preUpdate` method, such as a Sprite, is still added to the Update List.

Also, some Game Objects never need to be added to the Display List. For example, a Graphics Game Object made only for use as a mask doesn't need to be displayed.

A few creator functions differ:

- `this.make.graphics`, `this.make.captureFrame` and `this.make.spriteGPULayer` only add the Game Object if `add` is `true`, or you pass `true` as the second parameter.
- `this.make.group` puts the Group on the Update List, as `this.add.group` does, but never on the Display List.

```js
//  Not on the Display List, ready to use as a mask
const shape = this.make.graphics();

shape.fillStyle(0xffffff).fillCircle(400, 300, 150);
```

### Removing a Creator Function

If the Game Object Creator already has a function registered with a given name, it will skip any further registrations for the same name. Therefore, if you wish to replace one of the internal Phaser Game Objects with your own, you will need to remove the existing entry first before adding yours.

You can do this by calling the `remove` method:

```js
Phaser.GameObjects.GameObjectCreator.remove('sprite');
```

This will remove the `sprite` method from the Creator, allowing you to then add your own with the same name. This process is immediate.

## Tutorials

- [Fog of War](https://phaser.io/tutorials/game-mechanics/fog-of-war): a vision brush made with `this.make.graphics({ add: false })` and drawn to a RenderTexture
- [Destructible Terrain](https://phaser.io/tutorials/game-mechanics/destructible-terrain): crater brushes made with `this.make.graphics`, which never go on the Display List
- [Digging](https://phaser.io/tutorials/game-mechanics/digging): a round brush made with `this.make.graphics`, which erases tunnels from a RenderTexture
