# Cameras

[Original](https://phaser.io/oss/docs/phaser/concepts/cameras) · [Guide](../README.md)

Phaser has a built-in Camera system. A Camera controls which part of your game world you are looking at. You can move the camera around the world, and that decides which Game Objects are displayed, based on their world position. By default, a Scene creates a single Camera ready for you to use. A Scene must always have at least one Camera, otherwise nothing will render.

You can add as many extra Cameras as you like. You can also control the position, size, rotation, zoom and viewport of each Camera. Several cameras are used for split-screen games, a HUD which doesn't zoom with the world, or a minimap.

Cameras can also be given bounds. This is a rectangular area that the Camera cannot scroll outside of. By default, a Camera has no bounds, so it can scroll anywhere. In practice you will likely need to keep the Camera inside your game world, and the Camera bounds are how you do this.

## Camera Basics

Cameras display the Game Objects in a Scene. You create or access them from the Scene's Camera Manager, `this.cameras`. By default each Scene has one camera.

### Get the main camera

```js
const camera = this.cameras.main;
```

or

```js
const camera = this.cameras.cameras[0];
```

`this.cameras` is the Camera Manager, not a camera. The array of cameras is `this.cameras.cameras`.

### Get camera by name

```js
const camera = this.cameras.getCamera(name);
```

Returns `null` if no camera has that name. Give a camera a name with `camera.setName(name)`.

### Add new camera

```js
const camera = this.cameras.add();
// const camera = this.cameras.add(x, y, width, height);
```

`x` and `y` are 0 by default, and `width` and `height` are the size of the game. Extra cameras draw on top of the main one, in the order they were added.

### Add new camera with name

```js
const camera = this.cameras.add(0, 0, 800, 600, false, name);
// const camera = this.cameras.add(x, y, width, height, makeMain, name);
```

Pass `true` as `makeMain` to make the new camera `this.cameras.main`.

### Add existing camera

```js
const camera = new Phaser.Cameras.Scene2D.Camera(0, 0, 400, 300);

this.cameras.addExisting(camera);
// this.cameras.addExisting(camera, makeMain);
```

Returns the camera, or `null` if it is already in this Camera Manager.

### Create cameras from JSON

```js
this.cameras.fromJSON(config);
// this.cameras.fromJSON(configArray);
```

A Scene can also create its cameras from its own config. Give it a `cameras` key, with one config object or an array of them, and the Scene makes those cameras in place of the default one. The first is the main camera.

```js
class Game extends Phaser.Scene
{
    constructor ()
    {
        super({
            key: 'Game',
            cameras: [
                { name: 'left', x: 0, y: 0, width: 400, height: 600 },
                { name: 'right', x: 400, y: 0, width: 400, height: 600, backgroundColor: '#002244' }
            ]
        });
    }
}
```

### Camera `config` :

```js
{
    name: '',
    x: 0,
    y: 0,
    width: this.scale.width,
    height: this.scale.height,
    zoom: 1,
    rotation: 0,
    scrollX: 0,
    scrollY: 0,
    roundPixels: false,
    visible: true,
    backgroundColor: false,
    bounds: null, // {x, y, width, height}
}
```

### Remove a camera

```js
this.cameras.remove(camera);
// this.cameras.remove(cameraArray);
// this.cameras.remove(camera, runDestroy);
```

The camera is destroyed as it is removed, unless you pass `false` as `runDestroy`. If you remove the main camera, the first camera left becomes `this.cameras.main`.

A Scene must always have one camera, so `remove` throws an error if it would leave none. To replace the last camera, add the new one first, then remove the old one.

### Destroy a camera

```js
camera.destroy();
```

`this.cameras.remove(camera)` calls this for you, and takes the camera out of the Camera Manager too, so use `remove` unless you have a reason not to. A destroyed camera can't be used again.

If you create more than one camera then `main` is used as the default in some Phaser functions that accept a camera argument. You can make any camera the main one:

```js
this.cameras.main = camera;
```

`this.cameras.default` is a camera which is never rendered. It stays at the size of the game, with no scroll, zoom or rotation.

Cameras are created again each time the Scene starts, so set them up in `create`, and don't keep references to them after the Scene shuts down.

A camera has two distinct coordinate spaces, its **viewport** and **world view**.

| Viewport  | World view                            |
| --------- | ------------------------------------- |
| `x`       | `worldView.x` or `worldView.left`     |
| `y`       | `worldView.y` or `worldView.top`      |
| `width`   | `displayWidth` or `worldView.width`   |
| `height`  | `displayHeight` or `worldView.height` |
| `centerX` | `midPoint.x` or `worldView.centerX`   |
| `centerY` | `midPoint.y` or `worldView.centerY`   |

## Viewport

The camera viewport is its "window" or visible area on the game canvas. `x` (left), `y` (top), `width`, `height`, `centerX`, `centerY`, `setPosition()`, `setSize()`, and `setViewport()` all refer to the viewport. By default the camera viewport is the same as the game canvas, i.e.,

`{ x: 0, y: 0, width: this.scale.width, height: this.scale.height }`

The viewport is always an axis-aligned rectangle. It can't be rotated.

### Usage

- Get camera position

  - Top-left

    ```js
    const left = camera.x;
    const top = camera.y;
    ```

  - Center, relative to the top-left of the game canvas.

    ```js
    const x = camera.centerX;
    const y = camera.centerY;
    ```

- Get camera size (width & height)

  ```js
  const width = camera.width;
  const height = camera.height;
  ```

- Set camera viewport

  ```js
  camera.setViewport(x, y, width, height);
  ```

- Set camera position

  ```js
  camera.setPosition(x, y);
  // camera.x = x;
  // camera.y = y;
  ```

- Set camera size

  ```js
  camera.setSize(width, height);
  // camera.width = width;
  // camera.height = height;
  ```

When the game is resized, a camera at 0, 0 which was the size of the game is resized to match. Any other camera keeps its size and position, so move and resize it yourself:

```js
this.scale.on(Phaser.Scale.Events.RESIZE, (gameSize) =>
{
    minimap.setPosition(gameSize.width - 210, 10);
});
```

## World view

The camera `worldView` is the area of the game world it can "see", based on its scroll and zoom, in game world coordinates. It is a rectangle, and does not take the camera rotation into account. `midPoint`, `displayWidth`, and `displayHeight` refer to this view area.

`midPoint` and `worldView` are updated when the camera renders, so they are set **only** after the first render of the Scene. If you need to use them earlier than that, use

```js
create ()
{
    // …
    this.cameras.main.preRender();
}
```

If you never scroll or zoom a camera, and it is at the top-left of the canvas, then its world view is the same as its viewport.

A camera zooms around its origin, the middle of the viewport by default. So when the zoom isn't 1, `scrollX` and `scrollY` are not the top-left of what you see: use `worldView.x` and `worldView.y`. Since Phaser 4.3, `worldView` is also right for a camera with an origin other than 0.5.

### Usage

- World view, a [rectangle object](geometry.md#rectangle)

  ```js
  const worldView = camera.worldView;
  const x = worldView.x;
  const y = worldView.y;
  const width = worldView.width; // displayWidth
  const height = worldView.height; // displayHeight
  const left = worldView.left; // x
  const right = worldView.right; // x + width
  const top = worldView.top; // y
  const bottom = worldView.bottom; // y + height
  const centerX = worldView.centerX;
  const centerY = worldView.centerY;
  const isInside = worldView.contains(x, y);
  const randPoint = worldView.getRandomPoint(); // a Vector2
  ```

- Get the size of the view, which is the size of the viewport divided by the zoom

  ```js
  const displayWidth = camera.displayWidth;
  const displayHeight = camera.displayHeight;
  ```

- Get middle point

  ```js
  const x = camera.midPoint.x;
  const y = camera.midPoint.y;
  ```

- Get world position

  ```js
  const out = camera.getWorldPoint(x, y);
  // camera.getWorldPoint(x, y, out);
  ```

  - `x` , `y` : A position on the game canvas, such as `pointer.x` and `pointer.y`.
  - `out` : World position `{x, y}`. A new Vector2 if you don't pass one.

  It takes the camera position, scroll, zoom and rotation into account, as they were when the camera last rendered.

  ```js
  this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer) =>
  {
      const p = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

      this.add.image(p.x, p.y, 'flag');
  });
  ```

## Visibility & Input

A visible camera will render and respond to pointer input unless you set the camera's `inputEnabled` to `false`.

An invisible camera will not render anything and will skip input tests.

### Usage

- Get camera visibility

  ```js
  const visible = camera.visible;
  ```

- Set camera visibility

  ```js
  camera.setVisible(value);
  // camera.visible = value
  ```

- Stop the Game Objects a camera draws from receiving input

  ```js
  camera.inputEnabled = false;
  ```

## Rendering

You can change each camera's `roundPixels` property. By default it's the same value you set in the game config, which is `false`, or `true` if you set `pixelArt: true`.

`startFollow()` also sets the camera's `roundPixels` property. It sets it to `false` unless you pass `true` as the `roundPixels` argument.

Setting `roundPixels` to `true` makes the camera round pixel values to whole integers when rendering Game Objects. In some types of game, especially with pixel art, this is needed to prevent sub-pixel aliasing. The rounding only happens when the zoom is a whole number.

### Round pixels usage

- Get camera `roundPixels`

  ```js
  const roundPixels = camera.roundPixels;
  ```

- Set camera `roundPixels`

  ```js
  camera.setRoundPixels(value);
  // camera.roundPixels = value
  ```

### Set background color

By default a camera has a transparent background. Use this to give it a color, as a CSS color string, a hex number or a color object.

```js
camera.setBackgroundColor(color);
// camera.setBackgroundColor('#1d2b53');
// camera.setBackgroundColor(0x1d2b53);
// camera.setBackgroundColor('rgba(0, 0, 0, 0.5)');
```

Call it with no argument to make the background transparent again.

### Ignoring game objects

A camera will not render the Game Objects you tell it to ignore.

```js
camera.ignore(gameObject);
```

- `gameObject` :
  - A Game Object
  - An array of Game Objects
  - A Group

A Layer or a Container is a Game Object, so a camera which ignores one draws none of its children, including those you add later. A Group is different: only the children it has when you call `ignore` are ignored, so ignore new children as you add them. The same is true of an array.

Only the first 32 cameras of a Scene can ignore Game Objects.

This is how you make a HUD which doesn't scroll or zoom with the world, and a minimap. Each camera ignores what the others draw:

```js
const { width, height } = this.scale;

const world = this.add.layer();
const hud = this.add.layer();

const player = this.add.sprite(200, 300, 'player');

world.add([ this.add.image(0, 0, 'level').setOrigin(0), player ]);
hud.add(this.add.text(16, 16, 'Score: 0'));

const main = this.cameras.main.setBounds(0, 0, 4096, 2048).setZoom(2);

main.startFollow(player, false, 0.1, 0.1);
main.ignore(hud);

const hudCamera = this.cameras.add(0, 0, width, height);

hudCamera.ignore(world);

const minimap = this.cameras.add(width - 210, 10, 200, 100)
    .setZoom(0.05)
    .setBounds(0, 0, 4096, 2048)
    .setBackgroundColor(0x002244);

minimap.startFollow(player);
minimap.ignore(hud);
```

A Game Object with `setScrollFactor(0)` doesn't scroll with the camera, but it still zooms and rotates with it. Use a second camera for the HUD when the main camera zooms.

### Filters

Every camera has two lists of filters, `camera.filters.internal` and `camera.filters.external`, which apply shader effects such as blur, a color matrix or a vignette to everything the camera draws. They are ready to use, with no call to enable them. Filters need WebGL, and do nothing in Canvas.

```js
const camera = this.cameras.main;

camera.filters.external.addColorMatrix().colorMatrix.grayscale();
```

See [Filters](fx.md) for the list of filters and how the two lists differ.

### Masks

`camera.setMask(mask)` takes a Geometry Mask, and only works in the Canvas renderer. In WebGL, add a Mask filter to the camera. See [Filters](fx.md).

## Effects

Cameras have timed **fade**, **flash**, **pan**, **rotate**, **shake**, and **zoom** effects. Most methods won't interrupt an effect of the same kind which is running unless you pass `force = true`. You can reset a given effect with, e.g., `fadeEffect.reset()` or `flashEffect.reset()`. You can monitor an ongoing effect with, e.g., `fadeEffect.isRunning`, `fadeEffect.progress`, etc. The effect objects are `fadeEffect`, `flashEffect`, `shakeEffect`, `panEffect`, `rotateToEffect` and `zoomEffect`.

You shouldn't start a camera effect during every update. For that you should be using methods like `centerOn()`, `setRotation()`, `setZoom()` instead.

`fadeOut()` is usually paired with `fadeIn()`. After a `fadeOut()` finishes, the camera stays filled with the color until you call `fadeIn()` or `resetFX()`.

An effect belongs to one camera. If a HUD camera draws on top of the main camera, fading the main camera doesn't fade the HUD.

You can reset the fade, flash, shake, pan and rotate effects by calling the camera's `resetFX()` method.

You can also tween some camera properties (`alpha`, `rotation`, `scrollX`, `scrollY`, `zoom`) yourself instead of using the effects.

### Timed effects

```js
const camera = this.cameras.main;

camera.fadeIn(1000);
camera.fadeOut(1000, 0, 0, 0);
camera.flash(250, 255, 255, 255);
camera.shake(100, 0.01);
camera.pan(x, y, 1000, 'Sine.easeInOut');
camera.zoomTo(2, 1000, 'Sine.easeInOut');
camera.rotateTo(Math.PI, false, 1000, 'Sine.easeInOut');
```

| Method | Notes |
| --- | --- |
| `fadeIn(duration, red, green, blue, callback, context)` | From a color to clear. 1000 ms and black by default. Always starts, even if a fade is running. |
| `fadeOut(duration, red, green, blue, callback, context)` | From clear to a color. 1000 ms and black by default. Always starts, even if a fade is running. |
| `fadeFrom(duration, red, green, blue, force, callback, context)` | The same as `fadeIn`, with `force`. |
| `fade(duration, red, green, blue, force, callback, context)` | The same as `fadeOut`, with `force`. |
| `flash(duration, red, green, blue, force, callback, context)` | 250 ms and white by default. |
| `shake(duration, intensity, force, callback, context)` | 100 ms and an intensity of 0.05 by default. The intensity is a fraction of the camera size, so 0.01 is gentle. A Vector2 sets it for each axis. |
| `pan(x, y, duration, ease, force, callback, context)` | Scrolls the camera so the world position `x`, `y` is in the middle. 1000 ms and `'Linear'` by default. |
| `zoomTo(zoom, duration, ease, force, callback, context)` | 1000 ms and `'Linear'` by default. |
| `rotateTo(angle, shortestPath, duration, ease, force, callback, context)` | The angle is in radians. 1000 ms and `'Linear'` by default. |

The color values are from 0 to 255. `ease` is the name of an [easing equation](tweens.md#easing-equations), or a function.

The `callback` is called on every frame of the effect, not once at the end. It is given `(camera, progress)`, where `progress` goes from 0 to 1. `pan` adds the scroll x and y, `zoomTo` the zoom, and `rotateTo` the rotation. `context` is the Scene by default.

A camera doesn't follow its target while a pan is running.

### Effect events

To act when an effect ends, listen for its event on the camera, usually with `once()`:

```js
const camera = this.cameras.main;

camera.fadeOut(800, 0, 0, 0);

camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () =>
{
    this.scene.start('Level2');
});
```

The events are in `Phaser.Cameras.Scene2D.Events`:

| Start | Complete |
| --- | --- |
| `FADE_IN_START` | `FADE_IN_COMPLETE` |
| `FADE_OUT_START` | `FADE_OUT_COMPLETE` |
| `FLASH_START` | `FLASH_COMPLETE` |
| `SHAKE_START` | `SHAKE_COMPLETE` |
| `PAN_START` | `PAN_COMPLETE` |
| `ZOOM_START` | `ZOOM_COMPLETE` |
| `ROTATE_START` | `ROTATE_COMPLETE` |

Each handler is given `(camera, effect)`. The start events add the duration and the values the effect was started with.

### Alpha

The Camera alpha value affects every object that the Camera renders. You can set the property directly, such as with a Tween to fade a Camera in or out, or use the chainable `setAlpha` method.

#### Usage

- Get camera alpha

  ```js
  const alpha = camera.alpha;
  ```

- Set camera alpha

  ```js
  camera.setAlpha(value);
  // camera.alpha = value;
  ```

### Rotation

Camera rotation always takes place based on the Camera viewport. By default, rotation happens in the center of the viewport. You can adjust this with the `originX` and `originY` properties.

Rotation changes the rendering of all Game Objects this Camera can see. It does not rotate the Camera viewport itself, which always remains an axis-aligned rectangle.

#### Usage

- Get camera rotation

  ```js
  const angle = camera.rotation; // angle in radians
  ```

- Set camera rotation

  ```js
  camera.setAngle(angle); // angle in degrees
  camera.setRotation(angle); // angle in radians
  camera.rotation = angle; // angle in radians
  ```

### Origin

The origin is the point in the viewport which the camera rotates and zooms around. It is 0.5, 0.5 by default, the middle of the viewport. Setting `x` and `y` to 0 rotates and zooms the camera from the top-left of the viewport. Setting `x` and `y` to 1 does so from the bottom-right.

#### Usage

- Get camera origin

  ```js
  const originX = camera.originX;
  const originY = camera.originY;
  ```

- Set camera origin

  ```js
  camera.setOrigin(x, y);
  // camera.originX = 0.5;
  // camera.originY = 0.5;
  ```

### Scrolling

`scrollX`, `scrollY` are the camera scroll coordinates, where (0, 0) is the initial scroll position. With a zoom of 1 and no rotation, they are the world position drawn at the top-left of the viewport. So increasing `scrollX` and `scrollY` moves the camera view down and to the right or the game world objects up and to the left, depending on your perspective.

`setScroll(x, y)` sets `scrollX` and `scrollY` directly.

`centerOn(x, y)` and `pan(x, y)` also scroll the camera, but their arguments refer to the camera's `midPoint`, so they are often a more natural choice.

Scroll coordinates are unzoomed.

How far a Game Object moves as the camera scrolls is set by its scroll factor. See `setScrollFactor` in [Components](gameobjects/components.md).

#### Usage

- Scroll camera to x, y position

  ```js
  camera.scrollX = scrollX;
  camera.scrollY = scrollY;
  ```

  or

  ```js
  camera.setScroll(x, y);
  ```

- Move camera to center of camera bounds

  ```js
  camera.centerToBounds();
  ```

- Center camera to x, y position

  ```js
  camera.centerOn(x, y); // centered on the given coordinates
  ```

  or

  ```js
  camera.centerOnX(x);
  camera.centerOnY(y);
  ```

- Get the scroll values which would center the camera on x, y, without moving it

  ```js
  const scroll = camera.getScroll(x, y); // a Vector2
  ```

- Center Camera based on viewport size.

  ```js
  camera.centerToSize();
  ```

### Follow game object

Sets the Camera to follow a Game Object.

`camera.startFollow(target, roundPixels, lerpX, lerpY, offsetX, offsetY)`

`target` can be a Game Object or any object with `x` and `y` properties.

The camera scrolls automatically to keep the target in the center of the viewport. `startFollow` moves the camera to the target right away. The optional `lerpX` and `lerpY` arguments then smooth the movement.

The camera deadzone (if set) is an area where the follow target can move without scrolling the camera. The deadzone is centered on the middle of the camera's view. `camera.deadzone` is a Rectangle, in world coordinates.

#### Usage

- Start following

  ```js
  camera.startFollow(gameObject);
  // camera.startFollow(gameObject, roundPixels, lerpX, lerpY, offsetX, offsetY);
  ```

  - `roundPixels` : Sets the camera's `roundPixels` property. `false` by default, so pass `true` in a pixel art game.
  - `lerpX`, `lerpY` : A value between 0 and 1. The default is 1, and `lerpY` is the same as `lerpX` if you leave it out.
    - `1` : Camera will instantly snap to the target coordinates.
    - `0.1` : Camera will more slowly track the target, giving a smooth transition.
    - `0` : Camera doesn't follow the target on that axis.
  - `offsetX`, `offsetY` : The horizontal and vertical offset of the camera from the target. They are subtracted from the position of the target, so an `offsetY` of 100 makes the camera look 100 pixels above it.

- Stop following

  ```js
  camera.stopFollow();
  ```

- Set follow offset

  ```js
  camera.setFollowOffset(x, y);
  ```

- Set lerp

  ```js
  camera.setLerp(x, y);
  ```

  - `1` : Camera will instantly snap to the target coordinates.
  - `0.1` : Camera will more slowly track the target, giving a smooth transition.

- Deadzone

  ```js
  camera.setDeadzone(width, height);
  ```

  If the target moves outside of this area, the camera will begin scrolling in order to follow it.

  - Boundaries

    ```js
    const left = camera.deadzone.left;
    const right = camera.deadzone.right;
    const top = camera.deadzone.top;
    const bottom = camera.deadzone.bottom;
    ```

  - Clear deadzone

    ```js
    camera.setDeadzone();
    ```

> **Note**
>
> Since Phaser 4.3 the lerp doesn't depend on the frame rate. A lerp value is the part of the distance the camera moves each frame at 60 fps, and it is scaled by the frame time, so the camera tracks at the same speed on a 60 Hz and a 120 Hz display. Before 4.3 it tracked twice as fast at 120 Hz, so a value tuned on such a display now tracks more slowly.

#### Events

- Follower Update

  ```js
  camera.on(Phaser.Cameras.Scene2D.Events.FOLLOW_UPDATE, (camera, gameObject) => {});
  ```

  Emitted on every frame in which the camera follows a target.

### Bounds

Set the bounds of the Camera. The bounds are an axis-aligned rectangle.

The Camera bounds control where the Camera can scroll to, stopping it from scrolling off the edges and into blank space. They do not limit the placement of Game Objects, or where the Camera viewport can be positioned. A physics world has bounds of its own, such as `this.physics.world.setBounds(x, y, width, height)` in Arcade Physics.

Temporarily disable the bounds by setting `camera.useBounds` to `false`.

Clear the bounds entirely by calling `camera.removeBounds()`.

If you set bounds that are smaller than the viewport it will stop the Camera from being able to scroll. The bounds can be positioned wherever you wish. A Camera has no bounds until you set them. If you wanted a game world that was 2048x2048 in size, with 0x0 being the center of it, you can set the bounds x/y to be -1024, -1024, with a width and height of 2048. Depending on your game you may find it easier for 0x0 to be the top-left of the bounds, or you may wish 0x0 to be the middle.

#### Usage

- Get camera bounds

  ```js
  const bounds = camera.getBounds(); // bounds: a rectangle object
  // camera.getBounds(out);
  ```

- Set camera bounds

  ```js
  camera.setBounds(x, y, width, height);
  // camera.setBounds(x, y, width, height, centerOn);
  ```

  - `centerOn` : Set `true` to center the camera on the new bounds.

### Zoom

Cameras can zoom in, or out of, a Scene.

A value of 0.5 would zoom the Camera out, to show twice as much of the Scene. A value of 2 would zoom the Camera in, so every pixel now takes up 2 pixels when rendered.

Set to 1 to return to the default zoom level.

Be careful to never set this value to zero.

#### Usage

- Get the camera zoom

  ```js
  const zoomValue = camera.zoom;
  ```

- Set the camera zoom

  ```js
  camera.setZoom(zoomValue); // The minimum it can be is 0.001.
  camera.zoom = zoomValue;
  ```

- Set the horizontal and vertical zoom to different values

  ```js
  camera.setZoom(zoomX, zoomY);
  // camera.zoomX = zoomX;
  // camera.zoomY = zoomY;
  ```

  `camera.zoom` then returns the average of the two.

## Other features

### Get cameras below pointer

Returns an array of all cameras below the given Pointer. A camera which is not visible, or has `inputEnabled` set to `false`, is left out.

The first camera in the array is the top-most camera in the camera list.

- Get all cameras below pointer

```js
const cameras = this.cameras.getCamerasBelowPointer(pointer);
```

- `cameras` : An array of cameras.
- `pointer` : `{x, y}`

### Children

Takes an array of Game Objects and a Camera and returns a new array containing only those Game Objects that pass the `willRender` test against the given Camera.

#### Visible children

- Filter visible children

  ```js
  const visible = this.cameras.getVisibleChildren(children, camera);
  ```

- Get all visible children

  ```js
  const visible = this.cameras.getVisibleChildren(
    this.children.list,
    camera
  );
  ```

#### Render children

This array holds all of the Game Objects that this Camera rendered in the previous (or current, depending on when you inspect it) frame.

It is cleared each time the Camera starts to render, or if the Camera is destroyed. Read it, but don't change it, as the input system uses it.

- Get render children

  ```js
  const children = camera.renderList;
  ```

### Keyboard controls

`Phaser.Cameras.Controls.SmoothedKeyControl` scrolls and zooms a camera with keys you give it. It is handy for a level editor or a debug view. Call its `update` method with the frame delta.

```js
create ()
{
    const cursors = this.input.keyboard.createCursorKeys();

    this.controls = new Phaser.Cameras.Controls.SmoothedKeyControl({
        camera: this.cameras.main,
        left: cursors.left,
        right: cursors.right,
        up: cursors.up,
        down: cursors.down,
        acceleration: 0.06,
        drag: 0.0005,
        maxSpeed: 1
    });
}

update (time, delta)
{
    this.controls.update(delta);
}
```

The config also takes `zoomIn` and `zoomOut` keys, `zoomSpeed` (0.01 by default), `minZoom` and `maxZoom`.

`Phaser.Cameras.Controls.FixedKeyControl` takes the same keys, and a `speed` in place of `acceleration`, `drag` and `maxSpeed`. The speed is in pixels per millisecond, as a number or `{ x, y }`. It is 0 by default, so set it.

### Camera matrices

Phaser 4 changed the matrices of a camera. This only matters if you read them yourself, such as in a custom Game Object.

- `camera.matrix` holds the rotation, zoom and scroll of the camera. It does not hold the position of the viewport.
- `camera.matrixExternal` holds the position of the viewport.
- `camera.matrixCombined` is the two multiplied together.

All three are updated when the camera renders.

## Tutorials

- [Split Screen](https://phaser.io/tutorials/game-mechanics/split-screen): two cameras which follow two players in one world, with a third camera for the HUD
- [Flip-Screen Rooms](https://phaser.io/tutorials/game-mechanics/flip-screen-rooms): single-screen rooms on a grid, with a camera pan through each doorway
- [Open World Exploration](https://phaser.io/tutorials/game-mechanics/open-world): a large map with a camera which follows the player inside its bounds, a minimap and compass pips
- [Smart Bomb](https://phaser.io/tutorials/game-mechanics/smart-bomb): a shockwave which clears the screen, with a camera flash and shake
- [Knockback & Hitstun](https://phaser.io/tutorials/game-mechanics/knockback-and-hitstun): hits which freeze, shake the camera and launch the target
- [Critical Hits](https://phaser.io/tutorials/game-mechanics/critical-hits): a damage roll with a camera shake on a critical hit

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
- [samme](https://github.com/samme)
