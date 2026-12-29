# Game Objects

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects) · [Guide](../README.md)

All Game Objects in Phaser extend from a base class called `Phaser.GameObjects.GameObject`. On its own, this class can't do much. It cannot render, for example, or be added to the display list. What it does do is provide the building blocks that Game Objects need.

This page starts with a list of every Game Object in Phaser. The rest of it covers the properties and methods of the base class, and of the [components](gameobjects/components.md) which most Game Objects share. What you read here applies to nearly every Game Object.

## The Game Objects

Each Game Object is made by a method of the Game Object Factory, which a Scene holds as `this.add`:

```js
const sprite = this.add.sprite(400, 300, 'mummy');
```

| Game Object | Made with | What it is |
| --- | --- | --- |
| [Sprite](gameobjects/sprite.md) | `this.add.sprite` | A texture frame which can play animations. |
| [Image](gameobjects/image.md) | `this.add.image` | A texture frame, with no animation. |
| [Text](gameobjects/text.md) | `this.add.text` | Text drawn with a browser font. |
| [BitmapText](gameobjects/bitmap-text.md) | `this.add.bitmapText` | Text drawn with a bitmap font. |
| [DynamicBitmapText](gameobjects/bitmap-text.md) | `this.add.dynamicBitmapText` | Bitmap text which calls a function for each character. |
| [Graphics](gameobjects/graphics.md) | `this.add.graphics` | Lines, curves and filled shapes which you draw with commands. |
| [Shapes](gameobjects/graphics.md#shapes) | `this.add.arc`, `circle`, `curve`, `ellipse`, `grid`, `isobox`, `isotriangle`, `line`, `polygon`, `rectangle`, `star`, `triangle` | One geometric shape each, as a Game Object of its own. |
| [Container](gameobjects/container.md) | `this.add.container` | Holds child Game Objects, which move, rotate and scale with it. |
| [Layer](gameobjects/layer.md) | `this.add.layer` | Holds child Game Objects which share depth, alpha, blend mode and visibility. It has no position. |
| [Group](gameobjects/group.md) | `this.add.group` | A set of Game Objects, for pools and batch changes. It doesn't render or move its members. |
| [Zone](gameobjects/zone.md) | `this.add.zone` | An area with no texture, for input and overlap checks. |
| [TileSprite](gameobjects/tile-sprite.md) | `this.add.tileSprite` | A texture which repeats and scrolls inside a rectangle. |
| [NineSlice](gameobjects/nine-slice.md) | `this.add.nineslice` | A texture which stretches without distorting its corners. WebGL only. |
| [Blitter](gameobjects/blitter.md) | `this.add.blitter` | Many copies of the frames of one texture, drawn quickly. |
| [RenderTexture](gameobjects/render-texture.md) | `this.add.renderTexture` | A texture you draw other Game Objects to, shown as an Image. |
| [Stamp](gameobjects/stamp.md) | `this.add.stamp` | An Image which ignores the Camera. Used to draw to Dynamic Textures. |
| [Video](gameobjects/video.md) | `this.add.video` | Plays a video file or stream. |
| [DOMElement](gameobjects/dom-element.md) | `this.add.dom` | An HTML element placed over the game canvas. |
| [Particle Emitter](gameobjects/particles.md) | `this.add.particles` | Emits and moves particles. |
| [Rope](gameobjects/rope.md) | `this.add.rope` | A texture drawn along a line of points, which you can bend. WebGL only. |
| [Mesh2D](gameobjects/mesh.md) | `this.add.mesh2d` | Textured triangles which batch with sprites. WebGL only. |
| [PathFollower](gameobjects/path-follower.md) | `this.add.follower` | A Sprite which moves along a [Path](curves.md). |
| [PointLight](gameobjects/point-light.md) | `this.add.pointlight` | A round glow of light, drawn on its own. WebGL only. |
| [Light](gameobjects/light.md) | `this.lights.addLight` | Lights the Game Objects which have lighting turned on. WebGL only. |
| [Shader](gameobjects/shader.md) | `this.add.shader` | A rectangle drawn by a fragment shader. WebGL only. |
| [Gradient](gameobjects/gradient.md) | `this.add.gradient` | A color gradient drawn on the GPU. WebGL only. |
| [Noise](gameobjects/noise.md) | `this.add.noise`, `noisecell2d`, `noisecell3d`, `noisecell4d`, `noisesimplex2d`, `noisesimplex3d` | Noise patterns drawn on the GPU. WebGL only. |
| [Sky](gameobjects/sky.md) | `this.add.sky` | A banded backdrop which fills the game, with stars if you want them. WebGL only. |
| [SpriteGPULayer](gameobjects/sprite-gpu-layer.md) | `this.add.spriteGPULayer` | A very large number of quads from one texture, in one draw call. WebGL only. |
| [CaptureFrame](gameobjects/capture-frame.md) | `this.add.captureFrame` | Copies what has been drawn so far to a texture. WebGL only. |
| [Stencil](gameobjects/stencil.md) | `this.add.stencil` | A Container which draws its children to the stencil buffer, as a mask for what is drawn after it. WebGL only. |
| [StencilReference](gameobjects/stencil.md) | `this.add.stencilreference` | Draws a Stencil again, with other settings. WebGL only. |
| [CustomContext](gameobjects/custom-context.md) | `this.add.customcontext` | A Container which changes the drawing context for its children. WebGL only. |
| [Extern](gameobjects/extern.md) | `this.add.extern` | Lets you run your own WebGL calls inside the display list. WebGL only. |
| [World3D](gameobjects/world3d.md) | `this.add.world3D` | A small 3D world in one Game Object. WebGL only. |
| [Tilemap layers](tilemaps.md) | `map.createLayer` | The layers of a Tilemap, which a Tilemap makes for you. |

The `Mesh` and `Plane` Game Objects of earlier versions are no longer in Phaser. Use Mesh2D for textured triangles, and World3D for 3D.

A game set to `Phaser.AUTO` falls back to the Canvas Renderer if WebGL isn't available. If your game must run there, check the renderer before you use a Game Object marked WebGL only:

```js
if (this.renderer.type === Phaser.WEBGL)
{
    this.add.gradient();
}
```

## Scene

A Game Object can only belong to one Scene. A reference to the Scene it belongs to is available in the `scene` property:

```js
const scene = sprite.scene;
```

Treat this property as read-only. You cannot change the Scene that a Game Object belongs to once it has been created. The `scene` property is passed in the constructor of the Game Object and is set immediately.

When a Game Object is destroyed, its `scene` property is set to `undefined`. If you get errors in your code relating to an undefined Scene, make sure you are not dealing with a destroyed Game Object.

Game Objects have two callbacks that are invoked when they are added to, or removed from, a Scene:

```js
class MySprite extends Phaser.GameObjects.Sprite
{
    constructor (scene, x, y, texture, frame)
    {
        super(scene, x, y, texture, frame);
    }

    addedToScene ()
    {
        super.addedToScene();

        //  This Game Object has been added to a Scene
    }

    removedFromScene ()
    {
        super.removedFromScene();

        //  This Game Object has been removed from a Scene
    }
}
```

You can use these callbacks in your custom Game Objects to set up any Scene specific data. Some Game Objects, such as Sprites, use these callbacks themselves, so always call `super` when overriding them, as in the example above.

Instead of using the callbacks, you can listen for the `ADDED_TO_SCENE` and `REMOVED_FROM_SCENE` events:

```js
sprite.on(Phaser.GameObjects.Events.ADDED_TO_SCENE, handler);
sprite.on(Phaser.GameObjects.Events.REMOVED_FROM_SCENE, handler);
```

Both event handlers are sent a reference to the Game Object as the first parameter, and the Scene as the second.

## Creating a game object

Usually, create and add game objects in the scene's `create()` method.

The `add` methods create and add at once:

```js
const sprite = this.add.sprite(0, 0, 'mummy');
```

The `make` methods take a config object, and add the game object too, unless you tell them not to:

```js
const sprite = this.make.sprite({ x: 0, y: 0, key: 'mummy' });
```

Game objects can be instantiated and then added manually:

```js
const sprite = this.add.existing(new Phaser.GameObjects.Sprite(this, 0, 0, 'mummy'));
```

Game objects can be created in a disabled or invisible state:

```js
const sprite = this.add.sprite(0, 0, 'mummy').setActive(false).setVisible(false);
```

With `add: false`, the `make` methods do not add the new game object to the scene display list:

```js
const sprite = this.make.sprite({ x: 0, y: 0, key: 'mummy', add: false });
// OR
const sprite = this.make.sprite({ x: 0, y: 0, key: 'mummy' }, false);
```

These game objects aren't displayed at all.

Game objects instantiated directly are not added to the scene display list or update list:

```js
const sprite = new Phaser.GameObjects.Sprite(this, 0, 0, 'mummy');
```

See [Factories](gameobjects/factories.md) for more about `this.add` and `this.make`.

## Removing a game object

Temporarily remove a game object:

```js
sprite.setActive(false).setVisible(false);
```

Permanently remove a game object:

```js
sprite.destroy();
```

Destroyed game objects can't be reused. The `isDestroyed` property is `true` once `destroy` has been called:

```js
if (!sprite.isDestroyed)
{
    sprite.setPosition(100, 100);
}
```

A destroyed game object also has `active === false`, `visible === false` and no `scene`.

All game objects are destroyed when the scene is stopped, so you don't need to do that yourself. A game object whose `ignoreDestroy` property is `true` ignores every call to `destroy`, including the one from the scene. Set it back to `false` before you destroy it yourself.

## Display List

If the Game Object is on a Display List, which most are, then the list is available via the `displayList` property:

```js
const list = sprite.displayList;
```

A Game Object can either be on the Display List of its Scene, or on a Layer that belongs to the Scene. This property can also be `null`. As with the `scene` property, treat it as read-only.

The `displayList` property is set when the methods `addToDisplayList` and `removeFromDisplayList` are called. This happens automatically when you create a Game Object via the Game Object Factory, or add it to or remove it from a Layer.

```js
sprite.removeFromDisplayList();

sprite.addToDisplayList();
```

A Game Object can only exist on one Display List or Layer at any given time, but may move freely between them. If the Game Object is already on another Display List when `addToDisplayList` is called, it is first removed from it.

If a Game Object isn't on any Display List, and isn't in a Container, it will not be rendered. If you only want to stop it rendering for a while, use the `setVisible` method instead of adding and removing it.

Adding and removing a Game Object emits the `ADDED_TO_SCENE` and `REMOVED_FROM_SCENE` events.

See [Display List](gameobjects/display-list.md) for more.

## State and Name

The `state` property is a number or string that you can use to store the current state of a Game Object. For example, it could change from 'moving', to 'attacking', to 'dead'. Its default is 0. Keep the value to an integer (ideally mapped to a constant in your game code) or a string, as these are fast to compare. If you need to store complex data about your Game Object, use its [data store](#data) instead.

```js
sprite.state = 'ALIVE';
```

You can also call the chainable `setState` method:

```js
sprite.setState('ALIVE');
```

A number works well for simple counters:

```js
// Coins
treasure.state = 10;
treasure.state -= 1;
```

The `name` property is a string that you can use to identify a Game Object, either for game logic or debugging. For example, you could use it to store the type of Game Object, such as `player` or `enemy`.

```js
sprite.name = 'player';
```

You can also call the chainable `setName` method:

```js
sprite.setName('player');
```

Neither of these properties is used by Phaser. They are there for you to use.

## Update List and Active

Every Scene has an Update List. It calls the `preUpdate` method of every active Game Object on the list, once per game step. Some Game Objects need this, others don't. For example, a Sprite needs to have its animation updated every frame, so it adds itself to the Update List. A Text object has nothing to update, so it doesn't. If you create a custom class, you can choose if it should be added to the Update List. Do this by calling its `addToUpdateList` method:

```js
sprite.addToUpdateList();
```

As long as the Game Object has a `preUpdate` method, and isn't already on the Scene Update List, it will be added. You can then use the `preUpdate` method to run any custom logic that your Game Object requires:

```js
class Bullet extends Phaser.GameObjects.Image
{
    constructor (scene, x, y)
    {
        super(scene, x, y, 'bullet');

        this.addToUpdateList();
    }

    preUpdate (time, delta)
    {
        //  600 pixels per second
        this.x += 0.6 * delta;

        if (this.x > this.scene.scale.width)
        {
            this.setActive(false);
            this.setVisible(false);
        }
    }
}
```

Here we have a custom Game Object called `Bullet`. It extends from `Phaser.GameObjects.Image`, which doesn't use the Update List by itself. This is why we call `addToUpdateList` in the constructor. It then uses the `preUpdate` method to move itself across the screen, and if it goes off the edge, it deactivates itself. This means it will be skipped by the Update List in future game steps.

When `preUpdate` is called, it is sent two parameters by the Update List. The first is the current timestamp. The second is the delta value: the time, in milliseconds, since the previous frame. Use the delta to move your Game Object, so that it moves at the same speed whatever the frame rate.

To take a Game Object off the Update List, call `removeFromUpdateList`:

```js
sprite.removeFromUpdateList();
```

Related to the Update List, the `active` property is a boolean that controls if the Game Object is processed by the Update List. A Game Object that is `active` will have its `preUpdate` method called during the game step, otherwise it will be skipped:

```js
sprite.active = false;
```

You can also set the active state of a Game Object by calling the chainable `setActive` method:

```js
sprite.setActive(false);
```

Not all Game Objects are on the Update List. Setting `active` on a basic Image won't change how it behaves, because Images are not updated by the Update List. A [Group](gameobjects/group.md) also uses `active`, to tell which of its members are in use.

## Parent Containers

A Game Object can only have one parent Container. A reference to the Container it belongs to is available in the `parentContainer` property:

```js
const container = sprite.parentContainer;
```

Treat this property as read-only. It is set automatically when you add the Game Object to a Container, and set to `null` when it is removed, or destroyed.

Related to this is the method `getIndexList`. This will return an array of the indexes of the Game Object and its ancestors, going from its position up to the root of the Display List, via any parent Containers:

```js
const indexes = sprite.getIndexList();
```

Internally, this is used by the Input Plugin. You can call it directly if you need to know where the Game Object is within the Display List hierarchy.

See [Container](gameobjects/container.md) for more.

## Visibility

Game objects can be made invisible. An invisible game object will skip rendering, but will still process update logic.

- Get a game object's visibility:

    ```js
    const visible = gameObject.visible; // true or false
    ```

- Set a game object's visibility:

    ```js
    gameObject.visible = false;
    gameObject.setVisible(false);
    ```

## Textures

Certain game objects hold a texture and texture frame.

- Create a game object with a texture and frame:

    ```js
    const gameObject = this.add.sprite(0, 0, key, frame);
    ```

    - `key` : The key of the texture to be used, stored in the Texture Manager, or a Texture instance.
    - `frame` : The name or index of the frame within the Texture.

- Get texture:

    ```js
    const texture = gameObject.texture;
    const frame = gameObject.frame;
    ```

- Get texture key, frame name:

    ```js
    const textureKey = gameObject.texture.key;
    const frameName = gameObject.frame.name;
    ```

- Example:

    ```js
    const sprite = this.add.sprite(0, 0, 'mummy', 1);
    ```

A game object created without a texture key is given the "default" texture and frame (32 × 32 transparent):

```js
const sprite = this.add.sprite(0, 0);
console.log(sprite.texture.key); // &#8594; '__DEFAULT'
console.log(sprite.displayWidth, sprite.displayHeight); // &#8594; 32, 32
```

A game object created with a key which isn't in the Texture Manager is given the `__MISSING` texture.

To change texture frames:

- Set frame

    ```js
    gameObject.setFrame(frame);
    // gameObject.setFrame(frame, updateSize, updateOrigin);
    ```

    - `frame` : The name or index of the frame within the Texture, or a Frame object.
    - `updateSize` : Should this call adjust the size of the Game Object? The default is `true`.
    - `updateOrigin` : Should this call adjust the origin of the Game Object? The default is `true`.

```js
// Spritesheet-style frame names
sprite.setFrame(2);
sprite.setFrame('2');

// Atlas-style frame names
sprite.setFrame('walkLeft');
```

To change textures:

- Set texture via key string

    ```js
    gameObject.setTexture(key);
    // gameObject.setTexture(key, frame);
    ```

- Example:

    ```js
    const sprite = this.add.sprite(0, 0, 'mummy');

    sprite.setTexture('bat');
    console.log(sprite.texture.key); // &#8594; 'bat'
    ```

Playing an animation can also change a Sprite's texture:

```js
const sprite = this.add.sprite(0, 0, 'mummy');

sprite.play('snakeAttack');
console.log(sprite.texture.key); // &#8594; 'snake'
```

## Position, origin, and size

`x` and `y` are the game object's local position (if within a Container) or local and world position (if not within a Container). `z` and `w` aren't used by Phaser, so you could use them yourself. `z` is not `depth`.

- Get a game object's position:

    ```js
    const x = gameObject.x;
    const y = gameObject.y;
    ```

- Set a game object's position:

    ```js
    gameObject.x = 0;
    gameObject.y = 0;
    gameObject.setPosition(x, y);
    gameObject.setX(x);
    gameObject.setY(y);
    ```

- Setting a random position:

    ```js
    gameObject.setRandomPosition(x, y, width, height);
    // gameObject.setRandomPosition(); // x = 0, y = 0, width and height of the game
    ```

`width` and `height` are a game object's intrinsic or unscaled size. For frame-based objects (Image, Sprite), these are the size of the current texture frame and you shouldn't set them. For others (Container, TileSprite), you can set an intrinsic size this way.

- Get a game object's size:

    ```js
    const width = gameObject.width;
    const height = gameObject.height;
    ```

- Set a game object's size:

    ```js
    gameObject.setSize(width, height);
    ```

`originX` and `originY` are the game object's visual origin, in normalized coordinates: (0, 0) is the top-left and (1, 1) is the bottom-right. The position of the game object is where its origin is placed. Rotation and scaling happen around the origin. Most game objects have a default origin of (0.5, 0.5), the center. Text, Bitmap Text, Sky and tilemap layers have a default origin of (0, 0), the top-left. A Container has no origin you can set: its children are placed from its position. Blitter and Graphics game objects have no size, so no origin.

- Get a game object's origin:

    ```js
    const originX = gameObject.originX;
    const originY = gameObject.originY;
    ```

- Set a game object's origin:

    ```js
    gameObject.setOrigin(x, y);
    // gameObject.setOrigin(x); // y = x if y is not set
    ```

- Examples:

    ```js
    gameObject.setOrigin(0);        // top-left
    gameObject.setOrigin(0.5, 0);   // top-center
    gameObject.setOrigin(1, 0);     // top-right
    gameObject.setOrigin(0, 0.5);   // left-center
    gameObject.setOrigin(0.5);      // center
    gameObject.setOrigin(1, 0.5);   // right-center
    gameObject.setOrigin(0, 1);     // bottom-left
    gameObject.setOrigin(0.5, 1);   // bottom-center
    gameObject.setOrigin(1);        // bottom-right
    ```

`flipX` and `flipY` flip the rendered texture on the horizontal or vertical axis. The flip happens across the center of the texture. It does not affect the game object's scale value or physics body.

- Get a game object's flip values:
    ```js
    const flipX = gameObject.flipX;  // true or false
    const flipY = gameObject.flipY;
    ```
- Set a game object's flip values:
    ```js
    gameObject.flipX = flip;
    gameObject.flipY = flip;
    gameObject.setFlipX(flip);
    gameObject.setFlipY(flip);
    gameObject.setFlip(flipX, flipY);
    gameObject.toggleFlipX();
    gameObject.toggleFlipY();
    gameObject.resetFlip();  // equal to gameObject.setFlip(false, false);
    ```

`displayOriginX` and `displayOriginY` are the game object's origin in unscaled pixel coordinates:

    (displayOriginX, displayOriginY) == (width, height) * (originX, originY)

They are unrelated to `displayWidth` and `displayHeight`, since they refer to the intrinsic size.

`displayWidth` and `displayHeight` are the game object's scaled dimensions, in pixel coordinates:

    (displayWidth, displayHeight) == (width, height) * (scaleX, scaleY)

- Get a game object's display size:

    ```js
    const displayWidth = gameObject.displayWidth;
    const displayHeight = gameObject.displayHeight;
    ```

- Set a game object's display size:

    ```js
    gameObject.setDisplaySize(displayWidth, displayHeight);
    ```

    or

    ```js
    gameObject.displayWidth = displayWidth;
    gameObject.displayHeight = displayHeight;
    ```

- Get a game object's scale:

    ```js
    const scaleX = gameObject.scaleX;
    const scaleY = gameObject.scaleY;
    ```

    or

    ```js
    const scale = gameObject.scale;  // Returns (scaleX + scaleY) / 2
    ```

- Set a game object's scale:

    ```js
    gameObject.setScale(scaleX, scaleY);
    ```

    or

    ```js
    gameObject.scaleX = scaleX;
    gameObject.scaleY = scaleY;
    ```

    or

    ```js
    gameObject.scale = scale;  // Set scaleX, scaleY to scale
    ```

You can get or set a game object's visual size from these. There's no need to set both `displayWidth` and `scaleX` or `displayHeight` and `scaleY`, because both properties are doing the same thing.

Frame-based game objects (Image, Sprite) may change size when switching frames or textures.

When a texture frame has a custom pivot set (usually in the texture atlas), the game object origin is updated automatically when changing frames.

`angle` (degrees, -180 to 180) and `rotation` (radians, -&#960; to &#960;) are the same attribute, in different units. In its initial position, a game object has angle and rotation 0.

- Get a game object's angle:

    ```js
    const angle = gameObject.angle;
    const radians = gameObject.rotation;
    ```

- Set a game object's angle:

    ```js
    gameObject.angle = degrees;
    gameObject.rotation = radians;
    gameObject.setAngle(degrees);
    gameObject.setRotation(radians);
    ```

## Local position and bounds

For game objects not in Containers, local coordinates are also world coordinates.

The local center is `gameObject.x`, `gameObject.y` for origin (0.5, 0.5) or `gameObject.getCenter()` for any origin.

The local, unrotated, unscaled bounds are given by

```js
const rect = Phaser.Display.Bounds.GetBounds(gameObject);
// &#8594; Rectangle { x, y, width, height, left, top, right, bottom … }
```

This is a rectangle with dimensions identical to the game object's `width` and `height`, positioned by its origin.

You can get the edge coordinates separately:

```js
const left = Phaser.Display.Bounds.GetLeft(gameObject);
```

And you can set them:

```js
Phaser.Display.Bounds.SetLeft(gameObject, 0);
```

You can calculate the local, unrotated, scaled bounds yourself:

```js
const left = gameObject.x - gameObject.originX * gameObject.displayWidth;
const top = gameObject.y - gameObject.originY * gameObject.displayHeight;
```

The local, rotated, scaled coordinates of the four corners and four edge midpoints are given by `getTopLeft()`, `getLeftCenter()`, etc. Each returns a `Phaser.Math.Vector2`.

The `getLocalPoint()` method converts world coordinates into a game object's **own** coordinate space (including transforms). For an image, these are also texture coordinates. For a shape, these may be similar to the geometry coordinates. For a container, these are the child object's local coordinates.

```js
const point = gameObject.getLocalPoint(x, y);  // point : {x, y}
// const out = gameObject.getLocalPoint(x, y, out);
```
or
```js
const out = gameObject.getLocalPoint(x, y, out, camera);
```

## World position and bounds

These are for game objects in Containers. (For game objects not in Containers, world coordinates are also local coordinates.)

The game object's position in world coordinates is

```js
const { x, y } = gameObject.getWorldPoint();
```

or, if you want the whole transform,

```js
const { tx, ty } = gameObject.getWorldTransformMatrix();
```

The bounds in world coordinates are

```js
const bounds = gameObject.getBounds();
// &#8594; Rectangle { x, y, width, height, left, top, right, bottom, centerX, centerY, … }
```

This is the smallest axis-aligned rectangle containing the rotated, scaled corners of the game object.

The transformed corners in world coordinates are:

```js
const topLeft = gameObject.getTopLeft(undefined, true);
const topCenter = gameObject.getTopCenter(undefined, true);
const topRight = gameObject.getTopRight(undefined, true);
const leftCenter = gameObject.getLeftCenter(undefined, true);
const rightCenter = gameObject.getRightCenter(undefined, true);
const bottomLeft = gameObject.getBottomLeft(undefined, true);
const bottomCenter = gameObject.getBottomCenter(undefined, true);
const bottomRight = gameObject.getBottomRight(undefined, true);
```

And the center in world coordinates is

```js
const { x, y } = gameObject.getCenter(undefined, true);
```

## Geometry

You can turn the bounds of most game objects into a `Phaser.Geom.Rectangle`, and use it for calculations such as intersection checks:

```js
const a = sprite1.getBounds();
const b = sprite2.getBounds();

if (Phaser.Geom.Intersects.RectangleToRectangle(a, b))
{
    //  The two sprites overlap
}
```

See [Geometry](geometry.md) for the other shapes and checks.

## Crop

Crop clips the visible area of a game object's texture frame.

- Applying a crop to a texture

    ```js
    gameObject.setCrop(x, y, width, height);
    ```

- Resetting crop

    ```js
    gameObject.setCrop();
    // gameObject.isCropped = false;
    ```

- Example:

    ```js
    image.setCrop(0, 0, 64, 32);
    ```

The values are in pixels of the texture frame, where (0, 0) is the top-left of the frame.

Cropping doesn't change the game object's actual bounds or its input hit area.

## Input

Use `setInteractive()` to let a game object receive input events. Any game object can be made interactive, but only some have an automatic hit area. For the others you need to provide a hit area and hit test function.

- Basic usage:

```js
gameObject.setInteractive().on('pointerdown', (pointer, localX, localY, event) => {
    // ...
});
```

For game objects with a texture frame (`frame`) or a nonzero `width` and `height`, `setInteractive()` with no arguments creates a rectangular hit area of the same size:

```js
const sprite = this.add.sprite(0, 0, 'mummy').setInteractive();

console.log(sprite.input.hitArea); // &#8594; Rectangle { x: 0, y: 0, width: 32, height: 48 }
```

`hitArea` is in local coordinates, where (0, 0) is the top-left of the game object, regardless of origin.

You can construct the same hit area manually. You must pass a hit area **and** hit test function:

```js
sprite.setInteractive(
  new Phaser.Geom.Rectangle(0, 0, sprite.frame.realWidth, sprite.frame.realHeight),
  Phaser.Geom.Rectangle.Contains
);
```

You can use any geometry shape, with the corresponding `Contains` function:

```js
sprite.setInteractive(
  new Phaser.Geom.Circle(sprite.displayOriginX, sprite.displayOriginY, sprite.width / 2),
  Phaser.Geom.Circle.Contains
);
```

You can use your own hit area and test function:

```js
sprite.setInteractive({
  hitArea: [
    new Phaser.Geom.Circle(0, 0, 32),
    new Phaser.Geom.Circle(64, 64, 32),
    new Phaser.Geom.Circle(128, 128, 32)
  ],

  hitAreaCallback: (hitArea, x, y, gameObject) => {
    return hitArea[0].contains(x, y) ||
        hitArea[1].contains(x, y) ||
        hitArea[2].contains(x, y);
  }
});
```

Stop a game object receiving input, and keep its hit area, with `disableInteractive()`. Call `setInteractive()` again to turn it back on. `removeInteractive()` removes its input data altogether.

```js
sprite.disableInteractive();

sprite.removeInteractive();
```

See [Input](input.md) for more.

## Alpha

Game objects with `alpha === 0` are invisible.

In WebGL mode the four corners of a texture can have different alpha values.

- Get a game object's alpha:

    ```js
    const alpha = gameObject.alpha;  // 0~1
    ```

- Set a game object's alpha:

    ```js
    gameObject.setAlpha(alpha);
    // gameObject.alpha = alpha;
    ```

    or in WebGL mode:

    ```js
    gameObject.setAlpha(topLeft, topRight, bottomLeft, bottomRight);
    // gameObject.alphaTopLeft = alpha;
    // gameObject.alphaTopRight = alpha;
    // gameObject.alphaBottomLeft = alpha;
    // gameObject.alphaBottomRight = alpha;
    ```

- Clear (set to `1`)

    ```js
    gameObject.clearAlpha();
    ```

## Tint

**Tint** is a color applied to a game object's texture. It's WebGL only.

- Get a game object's tint:

    ```js
    const topLeft = gameObject.tintTopLeft; // color: 0xRRGGBB
    const topRight = gameObject.tintTopRight;
    const bottomLeft = gameObject.tintBottomLeft;
    const bottomRight = gameObject.tintBottomRight;
    const isTinted = gameObject.isTinted; // is the game object tinted?
    ```

- Set a game object's tint:

    ```js
    gameObject.setTint(0xff0000);
    // gameObject.tint = 0xff0000;
    ```

By default, tint multiplies each texture pixel by the tint color, so a tinted pixel is never brighter than an untinted one. White tint (0xffffff) has no effect and black tint (0x000000) makes all pixels black. In the texture, white pixels tint completely and black pixels not at all. So white images are good for tintable shapes or bitmap text.

The four corners of a game object's texture can be tinted separately, forming gradients:

```js
sprite.setTint(0xff4136, 0xffdc00, 0x2ecc40, 0x0074d9);
// OR
sprite.tintTopLeft = 0xff4136; // etc.
```

`gameObject.tint` sets all four corners. Reading it gives the top-left color.

### Tint modes

The tint mode sets how the tint color is mixed with the texture. Set it with `setTintMode`:

```js
//  An opaque fill, like a paint bucket: every pixel takes the tint color and keeps its alpha
sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
```

The modes are members of `Phaser.TintModes`:

- `MULTIPLY` : Multiplies the texture by the tint. This is the default.
- `FILL` : Replaces the color of the texture with the tint, and keeps its alpha.
- `ADD` : Adds the tint to the texture.
- `SCREEN` : The tint brightens the dark areas of the texture.
- `OVERLAY` : The tint brightens the light areas and darkens the dark areas.
- `HARD_LIGHT` : As `OVERLAY`, with the texture and the tint swapped.
- `MULTIPLY_TWO` : Multiplies the texture by the tint, and the inverse of the texture by a second tint, which you set with `setTint2`. The first tint colors the light areas and the second the dark areas.
- `MULTIPLY_ADD` : Multiplies the texture by the tint, then adds the second tint.

`clearTint()` sets the tint back to white, and the tint mode back to `MULTIPLY`:

```js
sprite.clearTint();
```

`setTintFill`, from earlier versions, does nothing now but log an error. Use `setTint(color).setTintMode(Phaser.TintModes.FILL)`.

## Depth and render order

Game objects are rendered by their position in the display list, start to end (or back to front). By default this is the order you added them to the scene in.

You can move them within the display list:

```js
this.children.bringToTop(gameObject);

this.children.sendToBack(gameObject);

this.children.moveUp(gameObject);
this.children.moveDown(gameObject);
this.children.moveAbove(child1, child2);  // Move child1 above child2
this.children.moveBelow(child1, child2);  // Move child1 below child2

this.children.moveTo(gameObject, index);
this.children.swap(child1, child2);
```

(`this.children` is the scene display list, also found at `this.sys.displayList`.)

A game object has methods which do the same, on whichever list holds it: the Scene, a Layer or a Container.

```js
gameObject.setToTop();
gameObject.setToBack();
gameObject.setAbove(otherGameObject);
gameObject.setBelow(otherGameObject);
```

Game objects in containers can also be moved by the container's methods:

```js
container.bringToTop(gameObject);
// etc.
```

You can assign a depth-sort order (z-index):

```js
gameObject.depth = value;
gameObject.setDepth(value);
```

`depth` (z-index) is **a sort order, not a position in the display list**. All game objects have a default `depth` of 0. Larger depths sort to the front of smaller depths. Game objects with the same depth keep the order they have in the list. The sorting happens right before the scene renders. Game objects keep their `depth` after sorting.

- Get a game object's `depth`:

    ```js
    const depth = gameObject.depth;
    ```

You can use fractional or negative values for `depth`. You don't need to use gigantic values.

Game objects in layers are also depth sorted this way. Game objects in containers aren't: a Container draws its children in the order of its list. You can sort that list by depth yourself, when you need to:

```js
container.sort('depth');
```

## Blend mode

Blend modes affect how a game object is rendered when another game object is underneath it.

Blend modes have different effects under Canvas and WebGL, and from browser to browser, depending on support.

- Get a game object's blend mode:

    ```js
    const blendMode = gameObject.blendMode;
    ```

- Set a game object's blend mode:

    ```js
    gameObject.blendMode = blendMode;
    gameObject.setBlendMode(blendMode);
    ```

### WebGL and Canvas

- `'NORMAL'`, or `Phaser.BlendModes.NORMAL`, or `0`
    - Default setting and draws new shapes on top of the existing canvas content.
- `'ADD'`, or `Phaser.BlendModes.ADD`, or `1`
    - Where both shapes overlap the color is determined by adding color values.
- `'MULTIPLY'`, or `Phaser.BlendModes.MULTIPLY`, or `2`
    - The pixels of the top layer are multiplied with the corresponding pixel of the bottom layer. A darker picture is the result.
- `'SCREEN'`, or `Phaser.BlendModes.SCREEN`, or `3`
    - The pixels are inverted, multiplied, and inverted again. A lighter picture is the result (opposite of multiply)
- `'ERASE'`, or `Phaser.BlendModes.ERASE`, or `17`
    - Alpha erase blend mode. Only works when rendering to a framebuffer, like a *Render Texture*

### Canvas only

- `'OVERLAY'`, or `Phaser.BlendModes.OVERLAY`, or `4`
    - A combination of multiply and screen. Dark parts on the base layer become darker, and light parts become lighter.
- `'DARKEN'`, or `Phaser.BlendModes.DARKEN`, or `5`
    - Retains the darkest pixels of both layers.
- `'LIGHTEN'`, or `Phaser.BlendModes.LIGHTEN`, or `6`
    - Retains the lightest pixels of both layers.
- `'COLOR_DODGE'`, or `Phaser.BlendModes.COLOR_DODGE`, or `7`
    - Divides the bottom layer by the inverted top layer.
- `'COLOR_BURN'`, or `Phaser.BlendModes.COLOR_BURN`, or `8`
    - Divides the inverted bottom layer by the top layer, and then inverts the result.
- `'HARD_LIGHT'`, or `Phaser.BlendModes.HARD_LIGHT`, or `9`
    - A combination of multiply and screen like overlay, but with top and bottom layer swapped.
- `'SOFT_LIGHT'`, or `Phaser.BlendModes.SOFT_LIGHT`, or `10`
    - A softer version of hard-light. Pure black or white does not result in pure black or white.
- `'DIFFERENCE'`, or `Phaser.BlendModes.DIFFERENCE`, or `11`
    - Subtracts the bottom layer from the top layer or the other way round to always get a positive value.
- `'EXCLUSION'`, or `Phaser.BlendModes.EXCLUSION`, or `12`
    - Like difference, but with lower contrast.
- `'HUE'`, or `Phaser.BlendModes.HUE`, or `13`
    - Preserves the luma and chroma of the bottom layer, while adopting the hue of the top layer.
- `'SATURATION'`, or `Phaser.BlendModes.SATURATION`, or `14`
    - Preserves the luma and hue of the bottom layer, while adopting the chroma of the top layer.
- `'COLOR'`, or `Phaser.BlendModes.COLOR`, or `15`
    - Preserves the luma of the bottom layer, while adopting the hue and chroma of the top layer.
- `'LUMINOSITY'`, or `Phaser.BlendModes.LUMINOSITY`, or `16`
    - Preserves the hue and chroma of the bottom layer, while adopting the luma of the top layer.
- `'SOURCE_IN'`, or `Phaser.BlendModes.SOURCE_IN`, or `18`
    - The new shape is drawn only where both the new shape and the destination canvas overlap. Everything else is made transparent.
- `'SOURCE_OUT'`, or `Phaser.BlendModes.SOURCE_OUT`, or `19`
    - The new shape is drawn where it doesn't overlap the existing canvas content.
- `'SOURCE_ATOP'`, or `Phaser.BlendModes.SOURCE_ATOP`, or `20`
    - The new shape is only drawn where it overlaps the existing canvas content.
- `'DESTINATION_OVER'`, or `Phaser.BlendModes.DESTINATION_OVER`, or `21`
    - New shapes are drawn behind the existing canvas content.
- `'DESTINATION_IN'`, or `Phaser.BlendModes.DESTINATION_IN`, or `22`
    - The existing canvas content is kept where both the new shape and existing canvas content overlap. Everything else is made transparent.
- `'DESTINATION_OUT'`, or `Phaser.BlendModes.DESTINATION_OUT`, or `23`
    - The existing content is kept where it doesn't overlap the new shape.
- `'DESTINATION_ATOP'`, or `Phaser.BlendModes.DESTINATION_ATOP`, or `24`
    - The existing canvas is only kept where it overlaps the new shape. The new shape is drawn behind the canvas content.
- `'LIGHTER'`, or `Phaser.BlendModes.LIGHTER`, or `25`
    - Where both shapes overlap the color is determined by adding color values.
- `'COPY'`, or `Phaser.BlendModes.COPY`, or `26`
    - Only the new shape is shown.
- `'XOR'`, or `Phaser.BlendModes.XOR`, or `27`
    - Shapes are made transparent where both overlap and drawn normal everywhere else.

In WebGL, the [Blend filter](fx.md#blend) can mix a game object with a texture using any of these modes.

## Effects

Effects such as blur, glow, shadow, pixelate and color changes are called filters. You can add them to any game object, and to a Camera. They work in WebGL only. The `preFX` and `postFX` properties of earlier versions are gone.

Call `enableFilters` first, then add a filter to one of the game object's two lists:

```js
const sprite = this.add.sprite(400, 300, 'mummy');

sprite.enableFilters();

//  Internal filters run on the game object before it is moved, rotated and scaled
sprite.filters.internal.addGlow(0xffff00, 4);

//  External filters run on the game object as it appears on screen
sprite.filters.external.addBlur();
```

The `filters` property is `null` until you call `enableFilters`, and always `null` in Canvas.

If you add a filter to a Container or a Layer, its children are drawn together and the filter runs on the result. A glow goes around all of them as if they were one object. To glow each child in turn, add the filter to each child.

See [Filters](fx.md) for the list of filters and how to use them.

## Lighting

Most game objects which draw a texture or a shape, such as Sprite, Image, Text, TileSprite, Graphics and tilemap layers, can be lit by the lights of the Scene. It's WebGL only. Turn the lights on, add a light, and turn lighting on for each game object you want lit:

```js
this.lights.enable();

this.lights.addLight(400, 300, 200);

const sprite = this.add.sprite(400, 300, 'mummy');

sprite.setLighting(true);
```

In earlier versions this was done with `setPipeline('Light2D')`. The `setPipeline` method is gone.

A texture loaded with a normal map is lit by its shape. Without one it is lit as a flat surface. `setSelfShadow` makes the raised detail of a texture cast small shadows on the surface itself:

```js
sprite.setSelfShadow(true);
```

See [Light](gameobjects/light.md) for more.

## Scroll factor

Scroll factor controls how much game objects move (relative to the game canvas) when the camera is scrolled.

- Get a game object's scroll factor:

    ```js
    const scrollFactorX = gameObject.scrollFactorX;
    const scrollFactorY = gameObject.scrollFactorY;
    ```

- Set a game object's scroll factor:

    ```js
    gameObject.setScrollFactor(scrollFactor);
    gameObject.setScrollFactor(scrollFactorX, scrollFactorY);
    ```

Scroll factor: 0~1

- 0 = fixed to camera
- 0.25 = quarter the speed of the camera
- 0.5 = half the speed of the camera

The default values are (1, 1). Scroll factor (0, 0) can be used for fixed backgrounds or UI elements. Factors between 0 and 1 can be used for parallax scrolling effects.

Don't use scroll factors other than (1, 1) for physics game objects. A physics body doesn't take the scroll factor into account, so the body and the game object will not line up.

## Vertex rounding

In WebGL, a game object can round the position of its vertices to whole pixels as it is drawn. This keeps pixel art sharp. The `vertexRoundMode` property sets when it does so:

```js
gameObject.setVertexRoundMode('full');
// gameObject.vertexRoundMode = 'full';
```

- `'off'` : Never round.
- `'safe'` : Round, but only when nothing rotates or scales the game object as it is drawn, including the Camera.
- `'safeAuto'` : As `'safe'`, but only when the Camera has `roundPixels` set. This is the default.
- `'full'` : Always round. A rotated or scaled game object can wobble.
- `'fullAuto'` : As `'full'`, but only when the Camera has `roundPixels` set.

The `roundPixels` setting of the game config is `false` by default.

## Data

Use the data store for a more structured approach, or lots of data. A game object's `data` property is `null` until you first set a value, or call `setDataEnabled`:

```js
gameObject.setDataEnabled();
```

- Get a game object's data:

    ```js
    const value = gameObject.getData(key);
    const values = gameObject.getData(keys); // keys: an array of keys
    const value = gameObject.data.values[key];
    ```

    Example:

    ```js
    mummy.getData('health'); // &#8594; 3
    ```
- Set a game object's data (this makes the data store, if needed):

    ```js
    gameObject.setData(key, value);
    gameObject.incData(key, value); // adds to the value, or to 0 if the key doesn't exist
    gameObject.setData(obj); // obj: {key0:value0, key1:value1, ...}
    gameObject.data.values[key] = value;
    gameObject.data.values[key] += inc;
    gameObject.toggleData(key); // toggles a boolean value, or sets it to true if the key doesn't exist
    ```

    Example:

    ```js
    mummy.setData('isAlive', true);
    mummy.setData('health', 3);
    mummy.incData('health', 3); // health += 3

    const obj = { health: 3 };
    mummy.setData(obj);
    mummy.data.values['health'] = 3;
    mummy.data.values['health'] += 3;

    mummy.toggleData('isAlive');
    ```

The data store emits events (from the game object itself) when values are added or changed.

- Set data events

    ```js
    gameObject.on('setdata', (gameObject, key, value) => { /* ... */ });
    ```

- Change data events

    ```js
    gameObject.on('changedata', (gameObject, key, value, previousValue) => { /* ... */ });
    ```

    ```js
    gameObject.on('changedata-' + key, (gameObject, value, previousValue) => { /* ... */ });
    ```

    Example:

    ```js
    mummy.on('changedata-health', (gameObject, value, previousValue) => { /* … */ });
    ```

You can store other objects like game objects, timer events, or tweens. The data store is destroyed when the parent game object is destroyed, so there's no problem with cleanup.

```js
const cat = this.add.sprite(/*…*/);

mummy.setData('familiar', cat);
// …
mummy.destroy();
```

See [Data Manager](data-manager.md) for more.

## Type

The `type` property is a string which names the kind of game object, e.g., "TileSprite". Phaser uses this so you should leave it alone.

## Events

Game objects emit events directly.

Each game object emits `ADDED_TO_SCENE`, `REMOVED_FROM_SCENE`, and `DESTROY`, which are members of `Phaser.GameObjects.Events`. `ADDED_TO_SCENE` and `REMOVED_FROM_SCENE` are emitted each time it is added to or removed from a display list, be that of the Scene or of a Layer. `DESTROY` happens only once.

```js
sprite.once(Phaser.GameObjects.Events.DESTROY, (gameObject, fromScene) => {
    //  fromScene is true if the Scene destroyed it
});
```

Animatable game objects (e.g. Sprite) also emit [animation events](gameobjects/sprite.md#events).

Interactive game objects also emit [input events](input.md).

Video game objects also emit playback events.

Game objects with a data store also emit [data events](#data).

## Creation patterns

The `make` methods are flexible and work well with structured data, like JSON.

Groups provide `create()` and `createMultiple()` methods.

There are simple ways to organize game object creation without extending classes:

```js
function create () {
  const mummy = createMummy(this, 0, 0);
}

function createMummy (scene, x, y) {
  return scene.add.sprite(x, y, 'mummy');
}
```

You can add factory methods without extending classes. Register the method before the Scene which uses it starts:

```js
Phaser.GameObjects.GameObjectFactory.register('mummy', function (x, y) {
  return this.sprite(x, y, 'mummy');
});

function create () {
  const mummy = this.add.mummy(0, 0);
}
```

See [Factories](gameobjects/factories.md) for more.

## Extending game objects

Most beginners shouldn't extend game object classes yet.

Choose a class to extend and call `super()` with all required arguments. Don't extend `Phaser.GameObjects.GameObject` by itself.

```js
class MummySprite extends Phaser.GameObjects.Sprite {
  constructor (scene, x, y, texture = 'mummy', frame = 0) {
    super(scene, x, y, texture, frame);
    // this.scene, this.x, this.y, this.texture, this.frame are set.
  }
}
```

Phaser game object classes don't **add** themselves to the scene, so `super()` will not do that.

Add the game object separately, in the scene:

```js
this.add.existing(new MummySprite(this, 0, 0));
```

or add it from the class constructor, after `super()`:

```js
scene.add.existing(this);
```

If you override the class's `preUpdate()` method, call the superclass method as well with the same arguments. Otherwise the game object may freeze.

```js
class MummySprite extends Phaser.GameObjects.Sprite {
  // …
  preUpdate (time, delta) {
    super.preUpdate(time, delta);
    // …
  }
}
```

If you override the class's `destroy()` method, call the superclass method also. Or use the `DESTROY` event instead.

A game object's `update()` method isn't called automatically. You can

- call the `update()` method yourself; or
- add the game object to a group with `runChildUpdate = true`; or
- bind the `update()` method to the scene's UPDATE event (the arguments match):

```js
class MummySprite extends Phaser.GameObjects.Sprite {
  constructor (scene, x, y) {
    super(scene, x, y, 'mummy');

    const { events } = scene;

    events.on(Phaser.Scenes.Events.UPDATE, this.update, this);

    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      events.off(Phaser.Scenes.Events.UPDATE, this.update, this);
    });
  }

  update (time, delta) {
    // …
  }
}
```

## Custom game object classes

- Creating a pure entity class holding a game object:

    ```js
    class Mummy {
        constructor (scene, x, y) {
            this.sprite = scene.add.sprite(x, y, 'mummy');

            // You may need to reach the parent object from the sprite, e.g., from within a callback.
            this.sprite.setData('parent', this);

            this.sprite.once('destroy', this.onSpriteDestroyed, this);
        }

        onSpriteDestroyed (sprite) {
            this.sprite = null;
        }
    }
    ```

- Creating a custom game object class:

    ```js
    class MyImage extends Phaser.GameObjects.Image {
        constructor (scene, x, y, key) {
            super(scene, x, y, key);
            // ...
            scene.add.existing(this);
        }
        // ...

        // preUpdate (time, delta) {
        //     if (super.preUpdate) {
        //         super.preUpdate(time, delta);
        //     }
        // }

        // destroy (fromScene) {
        //     //  This Game Object has already been destroyed
        //     if (this.isDestroyed) {
        //         return;
        //     }
        //     super.destroy(fromScene);
        // }
    }
    ```

    - `scene.add.existing(gameObject)` : Adds an existing Game Object to this Scene.
        - If the Game Object renders, it will be added to the Display List.
        - If it has a `preUpdate` method, it will be added to the Update List.
            - Some kinds of game object, such as Sprite and DOMElement, have a `preUpdate` method already.

- Creating a custom class instance:

    ```js
    const image = new MyImage(scene, x, y, key);
    ```

## Common Problems

### I added a game object but I can't see it

The game developer's lament.

- it's outside the camera viewport
- it's behind another game object
- it has the "default" (blank) texture
- it's not on the display list
- it has `visible === false`
- it has `alpha === 0`
- it has scale 0
- it's masked
- it's WebGL only, and the game is using the Canvas Renderer
- it was already destroyed

## Tutorials

- [Ship Customisation & Loadouts](https://phaser.io/tutorials/game-mechanics/customisation): a ship built from sprites and drawn parts, which swap as the player picks a loadout
- [Collection Log](https://phaser.io/tutorials/game-mechanics/collection-log): sprites shown as silhouettes with the `FILL` tint mode until they are found
- [Hit Points & Damage](https://phaser.io/tutorials/game-mechanics/hit-points-and-damage): a white flash with the `FILL` tint mode when the hero is hit
- [Mercy Invincibility](https://phaser.io/tutorials/game-mechanics/mercy-invincibility): a hero which blinks, with alpha and tint, while it can't be hurt
- [Isometric View](https://phaser.io/tutorials/game-mechanics/isometric-view): blocks and a player sorted with `setDepth` and placed with `setOrigin`
- [Energy Timers](https://phaser.io/tutorials/game-mechanics/energy-timers): a bar which fills by cropping an image with `setCrop`
- [Weak Points](https://phaser.io/tutorials/game-mechanics/weak-points): a glow filter which marks the weak core of a boss

## Author Credits

Content on this page includes work by:
- [RexRainbow](https://github.com/rexrainbow)
- [samme](https://github.com/samme)
