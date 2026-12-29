# Input

[Original](https://phaser.io/oss/docs/phaser/concepts/input) · [Guide](../README.md)

Phaser has one input system for every browser and device. You don't need to know if the player has a mouse, a touch screen, or both. You listen for the input events that Phaser emits, and respond to them. Keyboards and gamepads are handled by the same system.

There is one global Input Manager, and every Scene has its own Input Plugin, which you reach as `this.input`. The Input Manager listens for the native DOM events, such as mouse movement, touches and key presses. It passes them to the Input Plugin of each Scene, which processes them.

Game Objects don't process input by default, as most of them don't need to. A background image doesn't respond to input, but a button does. So you enable input on the Game Objects which need it.

Once enabled, a Game Object is tested against each pointer, and emits events when it is pressed, released, moved over, dragged and so on.

The events in this guide are given as constants, such as `Phaser.Input.Events.POINTER_DOWN`. Each constant is a string, such as `'pointerdown'`. Use the constants: a mistyped string never fires, and nothing reports it.

## Enabling a Game Object for input

Phaser combines the mouse and touches into Pointers. When you listen for a pointer event, it doesn't matter if a mouse button or a finger caused it. Phaser emits the same event.

To enable a Game Object for input:

```js
const button = this.add.image(400, 300, 'button').setInteractive();

button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, (pointer) =>
{
    //  The button was pressed
});
```

Sprites, Images, Text, Shapes and most other Game Objects can be made interactive. A Container has no size of its own, so call `setSize` on it first, or give it a hit area shape.

## Setting hit areas

The hit area is the part of a Game Object which responds to pointers. `setInteractive` can take a custom one.

- Use the width and height of the Game Object's texture frame, as a rectangle:

  ```js
  gameObject.setInteractive();
  ```

- Use a shape, and a callback which tests if a point is inside it:

  ```js
  gameObject.setInteractive(shape, callback);
  ```

  - [Circle](geometry.md#circle)
    - shape : `new Phaser.Geom.Circle(x, y, radius)`
    - callback : `Phaser.Geom.Circle.Contains`
  - [Ellipse](geometry.md#ellipse)
    - shape : `new Phaser.Geom.Ellipse(x, y, width, height)`
    - callback : `Phaser.Geom.Ellipse.Contains`
  - [Rectangle](geometry.md#rectangle)
    - shape : `new Phaser.Geom.Rectangle(x, y, width, height)`
    - callback : `Phaser.Geom.Rectangle.Contains`
  - [Triangle](geometry.md#triangle)
    - shape : `new Phaser.Geom.Triangle(x1, y1, x2, y2, x3, y3)`
    - callback : `Phaser.Geom.Triangle.Contains`
  - [Polygon](geometry.md#polygon)
    - shape : `new Phaser.Geom.Polygon(points)`
    - callback : `Phaser.Geom.Polygon.Contains`
  - Note: `x` and `y` are measured from the **top-left** of the Game Object, whatever its origin.

- Set the hit area of one Game Object, or an array of them, from the Input Plugin:

  ```js
  this.input.setHitArea(gameObjects, shape, callback);
  ```

  - Circle

    ```js
    this.input.setHitAreaCircle(gameObjects, x, y, radius);
    // this.input.setHitAreaCircle(gameObjects, x, y, radius, callback); // callback = Circle.Contains
    ```

  - Ellipse

    ```js
    this.input.setHitAreaEllipse(gameObjects, x, y, width, height);
    // this.input.setHitAreaEllipse(gameObjects, x, y, width, height, callback); // callback = Ellipse.Contains
    ```

  - Rectangle

    ```js
    this.input.setHitAreaRectangle(gameObjects, x, y, width, height);
    // this.input.setHitAreaRectangle(gameObjects, x, y, width, height, callback); // callback = Rectangle.Contains
    ```

  - Triangle

    ```js
    this.input.setHitAreaTriangle(gameObjects, x1, y1, x2, y2, x3, y3);
    // this.input.setHitAreaTriangle(gameObjects, x1, y1, x2, y2, x3, y3, callback); // callback = Triangle.Contains
    ```

  - Note: `x` and `y` are measured from the **top-left** of the Game Object.

- Pass a configuration object:

  ```js
  gameObject.setInteractive({
      hitArea: shape,
      hitAreaCallback: callback,
      draggable: false,
      dropZone: false,
      useHandCursor: false,
      cursor: 'pointer',
      pixelPerfect: false,
      alphaTolerance: 1
  });
  ```

  - Hit area
    - `hitArea` : A shape. If not given, a rectangle the size of the texture frame is used.
    - `hitAreaCallback` : The function which tests if a point is inside the shape. Give it with `hitArea`: if either is missing, the texture frame is used.

      ```js
      function (hitArea, x, y, gameObject)
      {
          return hit; // true or false
      }
      ```

      - `hitArea` : The hit area object.
      - `x`, `y` : The point to test, measured from the top-left of the Game Object.
      - `gameObject` : The Game Object being tested.
    - Pixel alpha
      - `pixelPerfect` : `true` to test the pixels of the texture.
      - `alphaTolerance` : `1`. A pixel counts as a hit if its alpha is at least this value (0 to 255).
  - [Dragging](#dragging)
    - `draggable` : `true`
  - [Drop zone](#drop-zone)
    - `dropZone` : `true`
  - [Cursor](#cursor)
    - `cursor` : A CSS cursor string.
    - `useHandCursor` : `true`, which is the same as `cursor: 'pointer'`.

> **Warning**
>
> A pixel perfect test reads a pixel from the texture each time a pointer is tested against the Game Object. This is expensive, so only enable it on Game Objects which need it. It only works on Game Objects which have a texture, such as Images and Sprites. It doesn't work on Graphics, Text, Bitmap Text, Render Textures, Tilemaps, Containers or Particles.

The default hit area of a Shape Game Object follows its size. If you tween the radius of an Arc, or call `setSize` on an Ellipse, the hit area is resized with it. A hit area you set yourself is not changed.

## Disable input

- Stop input, and keep the hit area and settings. Call `setInteractive()` to turn it on again.

  ```js
  gameObject.disableInteractive();
  ```

- Remove input from the Game Object, with its hit area and settings:

  ```js
  gameObject.removeInteractive();
  ```

Both take one optional argument. Pass `true` to reset the cursor to the default, if the Game Object had changed it.

## Top only game object input

When `topOnly` is `true`, which is the default, only the top Game Object under a Pointer emits events, as in the DOM. When it is `false`, every Game Object under the Pointer emits them.

- Get the value:

  ```js
  const topOnly = this.input.topOnly;
  ```

- Set the value:

  ```js
  this.input.topOnly = value; // true or false
  this.input.setTopOnly(value); // true or false
  ```

Each Scene has its own `this.input.topOnly` setting.

The same is true of Scenes. When a Game Object in one Scene is hit, the Scenes below it don't get the event. Call `this.input.setGlobalTopOnly(false)` to send events to every Scene. This one setting is shared by all Scenes.

## Touch events

Pointer events are sent to the top Scene first, then to the Scenes below it. In each Scene they are emitted at three levels, in this order.

1. Events on the Game Object under the Pointer

   ```js
   gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, (pointer, localX, localY, event) => { /* ... */ });
   gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (pointer, localX, localY, event) => { /* ... */ });
   gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_MOVE, (pointer, localX, localY, event) => { /* ... */ });
   gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, (pointer, localX, localY, event) => { /* ... */ });
   gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, (pointer, event) => { /* ... */ });
   ```

   - `localX`, `localY` : The position of the Pointer, measured from the top-left of the Game Object.
   - Stop the event from reaching the next two levels:

     ```js
     gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, (pointer, localX, localY, event) =>
     {
         event.stopPropagation();
     });
     ```

2. Events on the Input Plugin, for each Game Object under the Pointer

   ```js
   this.input.on(Phaser.Input.Events.GAMEOBJECT_DOWN, (pointer, gameObject, event) => { /* ... */ });
   this.input.on(Phaser.Input.Events.GAMEOBJECT_UP, (pointer, gameObject, event) => { /* ... */ });
   this.input.on(Phaser.Input.Events.GAMEOBJECT_MOVE, (pointer, gameObject, event) => { /* ... */ });
   this.input.on(Phaser.Input.Events.GAMEOBJECT_OVER, (pointer, gameObject, event) => { /* ... */ });
   this.input.on(Phaser.Input.Events.GAMEOBJECT_OUT, (pointer, gameObject, event) => { /* ... */ });
   ```

   - Stop the event from reaching the last level:

     ```js
     this.input.on(Phaser.Input.Events.GAMEOBJECT_DOWN, (pointer, gameObject, event) =>
     {
         event.stopPropagation();
     });
     ```

3. Events on the Input Plugin, with **all** of the Game Objects under the Pointer

   ```js
   this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer, currentlyOver) => { /* ... */ });
   this.input.on(Phaser.Input.Events.POINTER_DOWN_OUTSIDE, (pointer) => { /* ... */ });
   this.input.on(Phaser.Input.Events.POINTER_UP, (pointer, currentlyOver) => { /* ... */ });
   this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, (pointer) => { /* ... */ });
   this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer, currentlyOver) => { /* ... */ });
   this.input.on(Phaser.Input.Events.POINTER_OVER, (pointer, justOver) => { /* ... */ });
   this.input.on(Phaser.Input.Events.POINTER_OUT, (pointer, justOut) => { /* ... */ });
   ```

   - `currentlyOver`, `justOver`, `justOut` : Arrays of Game Objects.
   - `POINTER_DOWN_OUTSIDE` and `POINTER_UP_OUTSIDE` fire when the press or release happens outside the game canvas. They need `input.windowEvents` in the game config, which is `true` by default.
   - In a Scene with several cameras, `pointer.camera` is the camera the Pointer was tested against.

The `event` argument is Phaser's own object, not a DOM event. The DOM event is `pointer.event`.

To stop one event from reaching the Scenes below, call `this.input.stopPropagation()` in its handler.

Phaser calls your handlers from inside the browser's own event, so they count as a user gesture. Use the pointer up event for anything which needs one, such as going fullscreen or opening a window.

#### Game canvas

These fire when the pointer leaves, or enters, the game canvas.

```js
this.input.on(Phaser.Input.Events.GAME_OUT, (time, event) => { /* ... */ });
this.input.on(Phaser.Input.Events.GAME_OVER, (time, event) => { /* ... */ });
```

- `event` : The DOM event.
- `this.input.isOver` is `true` while a pointer is over the canvas.

### Dragging

#### Enable dragging

- Enable dragging when you [make the Game Object interactive](#enabling-a-game-object-for-input):

  ```js
  gameObject.setInteractive({ draggable: true });
  ```

- Enable dragging on a Game Object, or an array of them, which is already interactive:

  ```js
  this.input.setDraggable(gameObject);
  ```

#### Disable dragging

- Stop the Game Object from being dragged:

  ```js
  this.input.setDraggable(gameObject, false);
  ```

#### Dragging events

```js
gameObject.on(Phaser.Input.Events.GAMEOBJECT_DRAG_START, (pointer, dragX, dragY) => { /* ... */ });

gameObject.on(Phaser.Input.Events.GAMEOBJECT_DRAG, (pointer, dragX, dragY) =>
{
    gameObject.setPosition(dragX, dragY);
});

gameObject.on(Phaser.Input.Events.GAMEOBJECT_DRAG_END, (pointer, dragX, dragY, dropped) => { /* ... */ });
```

- In the drag start event, `dragX` and `dragY` are the distance from the position of the Game Object to the Pointer.
- In the drag and drag end events, `dragX` and `dragY` are the position to move the Game Object to. If it is in a Container, they are in the space of the Container.
- `dropped` : `true` if the Game Object was dropped on a [drop zone](#drop-zone).

```js
this.input.on(Phaser.Input.Events.DRAG_START, (pointer, gameObject) => { /* ... */ });
this.input.on(Phaser.Input.Events.DRAG, (pointer, gameObject, dragX, dragY) => { /* ... */ });
this.input.on(Phaser.Input.Events.DRAG_END, (pointer, gameObject, dropped) => { /* ... */ });
```

Phaser doesn't move the Game Object for you. Set its position in the drag event.

> **Note**
>
> Before Phaser 4.3, the drag end event gave the position of the Pointer within the Game Object. That is still `gameObject.input.localX` and `localY`.

#### Dragging properties

A drag starts as soon as the pointer is pressed on the Game Object. To tell a tap from a drag, make the drag wait until the Pointer has moved a number of pixels, or has been held down for a number of milliseconds. Both are 0 by default.

```js
this.input.dragDistanceThreshold = 16;
this.input.dragTimeThreshold = 500;
```

### Drop zone

A drop zone is a Game Object which draggable Game Objects can be dropped on.

#### Enable drop zone

- Enable it when you [make the Game Object interactive](#enabling-a-game-object-for-input):

  ```js
  gameObject.setInteractive({ dropZone: true });
  ```

- Enable it on a Game Object which is already interactive:

  ```js
  gameObject.input.dropZone = true;
  ```

- Or add a Zone, which is a Game Object with a size and nothing to draw:

  ```js
  const zone = this.add.zone(700, 300, 160, 220).setRectangleDropZone(160, 220);
  // const zone = this.add.zone(700, 300).setCircleDropZone(80);
  ```

#### Disable drop zone

```js
gameObject.input.dropZone = false;
```

#### Dropping events

These are emitted by the Game Object being dragged. `target` is the drop zone.

```js
gameObject.on(Phaser.Input.Events.GAMEOBJECT_DROP, (pointer, target) => { /* ... */ });
gameObject.on(Phaser.Input.Events.GAMEOBJECT_DRAG_ENTER, (pointer, target) => { /* ... */ });
gameObject.on(Phaser.Input.Events.GAMEOBJECT_DRAG_OVER, (pointer, target) => { /* ... */ });
gameObject.on(Phaser.Input.Events.GAMEOBJECT_DRAG_LEAVE, (pointer, target) => { /* ... */ });
```

```js
this.input.on(Phaser.Input.Events.DROP, (pointer, gameObject, target) => { /* ... */ });
this.input.on(Phaser.Input.Events.DRAG_ENTER, (pointer, gameObject, target) => { /* ... */ });
this.input.on(Phaser.Input.Events.DRAG_OVER, (pointer, gameObject, target) => { /* ... */ });
this.input.on(Phaser.Input.Events.DRAG_LEAVE, (pointer, gameObject, target) => { /* ... */ });
```

The drop event fires before the drag end event.

### First event of all

The Input Plugin emits a pre-update event at the start of each frame, before it processes any input. It is emitted by `this.input.pluginEvents`, not by `this.input`.

```js
this.input.pluginEvents.on(Phaser.Input.Events.PRE_UPDATE, () => { /* ... */ });
```

### Single touch

#### Pointer

The Pointer which was used last, either the mouse or a touch:

```js
const pointer = this.input.activePointer;
```

The mouse has its own Pointer, `this.input.mousePointer`. Use it only in a game made for the desktop.

### Multi-touch

#### Amount of active pointers

By default there is the mouse Pointer and one touch Pointer. Set the number of touch Pointers in the game config, up to 10:

```js
const config = {
    // ...
    input: {
        activePointers: 2
    }
};

const game = new Phaser.Game(config);
```

Or add more while the game runs:

```js
this.input.addPointer(1); // adds one more touch Pointer
```

#### Pointers

- The touch Pointers, 1 to 10. Those which haven't been added are `undefined`.

  ```js
  const pointer = this.input.pointer1;
  // ...
  const pointer = this.input.pointer10;
  ```

- Pointer n. Index 0 is the mouse.

  ```js
  const pointer = this.input.manager.pointers[n];
  ```

- The number of touch Pointers:

  ```js
  const amount = this.input.manager.pointersTotal;
  ```

  - `1` by default. The `pointers` array holds one more than this, as it starts with the mouse Pointer.

### Pointer

- Position
  - Position in the game canvas : `pointer.x`, `pointer.y`
  - Position in the world :
    - One Scene with one camera :
      ```js
      const worldX = pointer.worldX;
      const worldY = pointer.worldY;
      ```
    - Several cameras, or several Scenes. Pointers are shared by all Scenes, and each Scene sets `worldX` and `worldY` from its own camera, so they can come from another Scene's camera. Ask for the camera you want :
      ```js
      const worldXY = pointer.positionToCamera(camera); // a Vector2
      // const worldXY = pointer.positionToCamera(camera, out);
      const worldX = worldXY.x;
      const worldY = worldXY.y;
      ```
    - The camera the Pointer was last tested against :
      ```js
      const camera = pointer.camera;
      ```
  - Previous position : `pointer.prevPosition.x`, `pointer.prevPosition.y`
    - Updated on pointer down, pointer move and pointer up.
  - Interpolated positions, from the previous position to the current one :
    ```js
    const points = pointer.getInterpolatedPosition(steps); // an array of { x, y }, 10 steps by default
    // const out = pointer.getInterpolatedPosition(steps, out);
    ```
- Drag
  - Where the press started : `pointer.downX`, `pointer.downY`
  - Where it ended : `pointer.upX`, `pointer.upY`
  - Distance from the press to the current position, or to the release : `pointer.getDistance()`
    - Horizontal distance : `pointer.getDistanceX()`
    - Vertical distance : `pointer.getDistanceY()`
  - Angle from the press to the current position, in radians : `pointer.getAngle()`
- Time
  - When the press started : `pointer.downTime`
  - When it ended : `pointer.upTime`
  - How long it has been held down, in ms : `pointer.getDuration()`
- State
  - Is any button down, or is the screen touched : `pointer.isDown`
  - Is the primary button down : `pointer.primaryDown`
  - Was the last event a touch : `pointer.wasTouch`
- Button : `pointer.button`
  - The button which was pressed or released last: 0 left, 1 middle, 2 right. It is always `0` for a touch.
- Button down
  - No button down : `pointer.noButtonDown()`
  - Is the left button down : `pointer.leftButtonDown()`
  - Is the right button down : `pointer.rightButtonDown()`
  - Is the middle button down : `pointer.middleButtonDown()`
  - Is the back button down : `pointer.backButtonDown()`
  - Is the forward button down : `pointer.forwardButtonDown()`
- Button released. These are for use in a pointer up handler.
  - Was the left button released : `pointer.leftButtonReleased()`
  - Was the right button released : `pointer.rightButtonReleased()`
  - Was the middle button released : `pointer.middleButtonReleased()`
  - Was the back button released : `pointer.backButtonReleased()`
  - Was the forward button released : `pointer.forwardButtonReleased()`
- Index in `this.input.manager.pointers` : `pointer.id`
- Motion, smoothed over a few frames
  - Angle : `pointer.angle`
  - Distance : `pointer.distance`
  - Velocity : `pointer.velocity`
    - `pointer.velocity.x`, `pointer.velocity.y`
- The DOM event which last updated the Pointer : `pointer.event`

To use the right mouse button, stop the browser's context menu from opening, with `disableContextMenu: true` in the game config, or:

```js
this.input.mouse.disableContextMenu();
```

### Input object

- `gameObject.input` : The Game Object's Interactive Object. It is `null` until `setInteractive` is called.
- `gameObject.input.enabled` : `false` after `disableInteractive`.
- `gameObject.input.localX`, `gameObject.input.localY` : Where the Pointer last interacted with the Game Object, measured from its top-left.
- `gameObject.input.dragStartX`, `gameObject.input.dragStartY` : The position of the Game Object when the drag started.
- `gameObject.input.dragStartXGlobal`, `gameObject.input.dragStartYGlobal` : The position the Pointer started dragging from.
- `gameObject.input.dragX`, `gameObject.input.dragY` : During a drag, the distance from the Game Object to the Pointer when the drag started. After it, the position the Game Object was dragged to, as given to the drag end event.

### Smooth

Pointer positions are noisy. A smooth factor blends each new position with the one before it, while the Pointer moves:

```
position = (current position * smooth factor) + (previous position * (1 - smooth factor))
```

A factor of 0, the default, means no smoothing. The position is always exact on pointer down and pointer up.

1. Set the smooth factor in the [game configuration](game.md#game-configuration)

   ```js
   const config = {
       // ....
       input: {
           smoothFactor: 0.2
       }
   };
   ```

1. Read the position as usual

   ```js
   const x = pointer.x;
   const y = pointer.y;
   const worldX = pointer.worldX;
   const worldY = pointer.worldY;
   ```

### Debug

- Draw the outline of a Game Object's hit area. It works for the Phaser geometry shapes, not for pixel perfect tests.

  ```js
  this.input.enableDebug(gameObject);
  // this.input.enableDebug(gameObject, color); // 0x00ff00 by default
  ```

- Remove it

  ```js
  this.input.removeDebug(gameObject);
  ```

- Get the debug Shape Game Object

  ```js
  const shape = gameObject.input.hitAreaDebug;
  ```

### Poll rate

A Pointer is polled when it is tested against the interactive Game Objects.

- Poll only when the Pointer moves or is updated. This is the default.

  ```js
  this.input.setPollOnMove();
  ```

- Poll every frame. Use this for over and out events from Game Objects which move under a still Pointer. It costs more.

  ```js
  this.input.setPollAlways();
  ```

- Poll after an amount of time has passed, in ms.

  ```js
  this.input.setPollRate(rate);
  ```

## Touch / mouse input

> **Note**
>
> A Scene which is paused or asleep gets no input events.

### Usage

- Is the screen touched, or a mouse button pressed. Usually read in `update`:

  ```js
  const pointer = this.input.activePointer;

  if (pointer.isDown)
  {
      const touchX = pointer.x;
      const touchY = pointer.y;
      // ...
  }
  ```

- When any touch starts, or a mouse button is pressed:

  ```js
  this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer) =>
  {
      const touchX = pointer.x;
      const touchY = pointer.y;
      // ...
  });
  ```

- When any touch ends, or a mouse button is released:

  ```js
  this.input.on(Phaser.Input.Events.POINTER_UP, (pointer) =>
  {
      const touchX = pointer.x;
      const touchY = pointer.y;
      // ...
  });
  ```

- When a Game Object is pressed:

  ```js
  gameObject.setInteractive().on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, (pointer, localX, localY, event) =>
  {
      // ...
  });
  ```

- When a Game Object is released:

  ```js
  gameObject.setInteractive().on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (pointer, localX, localY, event) =>
  {
      // ...
  });
  ```

- Dragging a Game Object:

  ```js
  gameObject
      .setInteractive({ draggable: true })
      .on(Phaser.Input.Events.GAMEOBJECT_DRAG_START, (pointer, dragX, dragY) =>
      {
          // ...
      })
      .on(Phaser.Input.Events.GAMEOBJECT_DRAG, (pointer, dragX, dragY) =>
      {
          gameObject.setPosition(dragX, dragY);
      })
      .on(Phaser.Input.Events.GAMEOBJECT_DRAG_END, (pointer, dragX, dragY, dropped) =>
      {
          // ...
      });
  ```

### Cursor

A cursor is a CSS cursor value, such as `'pointer'`, `'crosshair'` or `'url(assets/input/cursors/sword.cur), pointer'`. Browsers differ in the image formats and sizes they support: see [cursor](https://developer.mozilla.org/en-US/docs/Web/CSS/cursor).

### Set default cursor

The default cursor is shown over the game canvas, and is the cursor which comes back after a Game Object has changed it.

```js
this.input.setDefaultCursor('url(assets/input/cursors/sword.cur), pointer');
```

### Set cursor of a Game Object

The cursor changes while the pointer is over the Game Object.

```js
gameObject.setInteractive({
    cursor: 'url(assets/input/cursors/sword.cur), pointer'
});
```

Or set it after `gameObject.setInteractive()`:

```js
gameObject.input.cursor = 'url(assets/input/cursors/sword.cur), pointer';
```

Use the hand cursor:

```js
gameObject.setInteractive({
    useHandCursor: true
});
```

When a Scene pauses or sleeps while the pointer is over a Game Object, the cursor is reset. It is set again when the Scene resumes or wakes.

### Change current cursor

```js
this.input.manager.canvas.style.cursor = cursor;
```

- `cursor` : A CSS cursor string.

### Pointer lock

Pointer lock hides the cursor and keeps the mouse inside the game, for mouse-look and aiming. Request it from an input handler, as the browser only allows it after a user gesture. The player can press Esc to leave it.

```js
const crosshair = this.add.image(this.scale.width / 2, this.scale.height / 2, 'crosshair');

this.input.on(Phaser.Input.Events.POINTER_UP, () =>
{
    if (!this.input.mouse.locked)
    {
        this.input.mouse.requestPointerLock();
    }
});

this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer) =>
{
    if (pointer.locked)
    {
        pointer.x = Phaser.Math.Clamp(pointer.x + pointer.movementX, 0, this.scale.width);
        pointer.y = Phaser.Math.Clamp(pointer.y + pointer.movementY, 0, this.scale.height);
    }

    crosshair.setPosition(pointer.x, pointer.y);
});
```

- `pointer.movementX`, `pointer.movementY` : How far the mouse moved since the last event.
- While the mouse is locked, the browser stops moving its position, and the Pointer keeps the `x` and `y` it has. Move it yourself, as above, and its world position and the Game Objects it is over follow.
- `this.input.mouse.releasePointerLock()` ends the lock.

The lock change event is emitted by the Input Manager, `this.input.manager.events`, not by `this.input`. The Input Manager belongs to the game, so remove your listener when the Scene shuts down.

```js
const onLockChange = (event, locked) =>
{
    crosshair.setAlpha(locked ? 1 : 0.5);
};

this.input.manager.events.on(Phaser.Input.Events.POINTERLOCK_CHANGE, onLockChange);

this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
{
    this.input.manager.events.off(Phaser.Input.Events.POINTERLOCK_CHANGE, onLockChange);
});
```

## Keyboard input

The keyboard events have their own constants, in `Phaser.Input.Keyboard.Events`.

### Quick start

- Is a key down, or up

  ```js
  const keyObject = this.input.keyboard.addKey('W'); // Get key object
  const isDown = keyObject.isDown;
  const isUp = keyObject.isUp;
  const shiftKey = keyObject.shiftKey; // was Shift held when it was pressed
  ```

- Was a key pressed, or released, since you last asked. Each is `true` once per press.

  ```js
  if (Phaser.Input.Keyboard.JustDown(keyObject))
  {
      // ...
  }

  if (Phaser.Input.Keyboard.JustUp(keyObject))
  {
      // ...
  }
  ```

- Is a key down, at most once every `duration` ms while it is held, such as for auto-fire

  ```js
  const keyObject = this.input.keyboard.addKey('W'); // Get key object
  const isDown = this.input.keyboard.checkDown(keyObject, duration);
  ```

- When a key is pressed, or released

  ```js
  const keyObject = this.input.keyboard.addKey('W'); // Get key object

  keyObject.on(Phaser.Input.Keyboard.Events.DOWN, (key, event) => { /* ... */ });
  keyObject.on(Phaser.Input.Keyboard.Events.UP, (key, event) => { /* ... */ });
  ```

  or

  ```js
  this.input.keyboard.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'W', (event) => { /* ... */ }); // 'keydown-W'
  this.input.keyboard.on(Phaser.Input.Keyboard.Events.KEY_UP + 'W', (event) => { /* ... */ });   // 'keyup-W'
  ```

- When any key is pressed, or released

  ```js
  this.input.keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, (event) => { /* ... */ }); // 'keydown'
  this.input.keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_UP, (event) => { /* ... */ });   // 'keyup'
  ```

  - `event` : The DOM [KeyboardEvent](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent)
    - `event.code` : `'KeyW'`

The key down events of the keyboard fire again while a key is held, as the operating system repeats it, unless there is a Key object for that key. Check `event.repeat` to ignore the repeats.

### Key object

- Get key object

  ```js
  const keyObject = this.input.keyboard.addKey('W'); // see `Key map` section
  // const keyObject = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
  ```

  or

  ```js
  const keyObject = this.input.keyboard.addKey('W', enableCapture, emitOnRepeat);
  ```

  - `enableCapture` : `true` by default. Calls `preventDefault` on the DOM event for this key. See [Key captures](#key-captures).
  - `emitOnRepeat` : `false` by default. Set `true` for the Key to emit its down event again and again while it is held.

- Get key objects

  ```js
  const keyObjects = this.input.keyboard.addKeys('W,S,A,D'); // keyObjects.W, keyObjects.S, keyObjects.A, keyObjects.D
  // const keyObjects = this.input.keyboard.addKeys('W,S,A,D', enableCapture, emitOnRepeat);
  ```

  or

  ```js
  const keyObjects = this.input.keyboard.addKeys({
      up: 'W',
      down: 'S',
      left: 'A',
      right: 'D'
  }); // keyObjects.up, keyObjects.down, keyObjects.left, keyObjects.right
  ```

- Remove key object

  ```js
  this.input.keyboard.removeKey('W');
  // this.input.keyboard.removeKey(Phaser.Input.Keyboard.KeyCodes.W);
  // this.input.keyboard.removeKey(key, destroy, removeCapture);
  ```

  - `destroy` : `false` by default. Call `destroy` on the removed Key object.
  - `removeCapture` : `false` by default. Remove the capture of this key.

- Remove all key objects

  ```js
  this.input.keyboard.removeAllKeys(true);
  // this.input.keyboard.removeAllKeys(destroy, removeCapture);
  ```

  - `destroy` : `false` by default. Call `destroy` on each removed Key object.
  - `removeCapture` : `false` by default. Remove the captures of the keys this plugin owns.

- Is the key down, or up

  ```js
  const isDown = keyObject.isDown;
  const isUp = keyObject.isUp;
  ```

- How long the key has been held down

  ```js
  const duration = keyObject.getDuration(); // ms
  ```

- Enable/disable

  ```js
  keyObject.enabled = enabled; // Set false to stop the Key from changing or emitting events
  ```

The Key objects and listeners of a Scene are removed when it shuts down. A Scene which is paused or asleep gets no key events.

### Key object of cursorkeys

1. Get the Key objects for the arrow keys, space and shift

   ```js
   const cursorKeys = this.input.keyboard.createCursorKeys();
   ```

1. Read them

   ```js
   const isUpDown = cursorKeys.up.isDown;
   const isDownDown = cursorKeys.down.isDown;
   const isLeftDown = cursorKeys.left.isDown;
   const isRightDown = cursorKeys.right.isDown;
   const isSpaceDown = cursorKeys.space.isDown;
   const isShiftDown = cursorKeys.shift.isDown;
   ```

### Order of key-down/key-up events

1. The down and up events of the Key object

   ```js
   const keyObject = this.input.keyboard.addKey('W'); // Get key object

   keyObject.on(Phaser.Input.Keyboard.Events.DOWN, (key, event) => { /* ... */ });
   keyObject.on(Phaser.Input.Keyboard.Events.UP, (key, event) => { /* ... */ });
   ```

   - `event.stopImmediatePropagation()` : Stop the event from reaching the two levels below, in this Scene.
   - `event.stopPropagation()` : Stop it from reaching any other Scene.

1. The events for one key

   ```js
   this.input.keyboard.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'W', (event) => { /* ... */ });
   this.input.keyboard.on(Phaser.Input.Keyboard.Events.KEY_UP + 'W', (event) => { /* ... */ });
   ```

   - `event.stopImmediatePropagation()` : Stop the event from reaching the level below, in this Scene.
   - `event.stopPropagation()` : Stop it from reaching any other Scene.

1. The events for any key

   ```js
   this.input.keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, (event) => { /* ... */ });
   this.input.keyboard.on(Phaser.Input.Keyboard.Events.ANY_KEY_UP, (event) => { /* ... */ });
   ```

   - `event.key` : `'a'`
   - `event.keyCode` : `65`
   - `event.code` : `'KeyA'`
   - `event.stopPropagation()` : Stop it from reaching any other Scene.

### Destroy key object

```js
keyObject.destroy();
```

### Key map

The names of the keys, for `addKey`, `addKeys` and the per-key events. Each is also a key code in `Phaser.Input.Keyboard.KeyCodes`.

- `A` ~ `Z`
- `F1` ~ `F12`
- `BACKSPACE`
- `TAB`
- `ENTER`
- `SHIFT`
- `CTRL`, `ALT`
- `PAUSE`
- `CAPS_LOCK`
- `ESC`
- `SPACE`
- `PAGE_UP`, `PAGE_DOWN`
- `END`, `HOME`
- `LEFT`, `UP`, `RIGHT`, `DOWN`
- `PRINT_SCREEN`
- `INSERT`, `DELETE`
- `ZERO`, `ONE`, `TWO`, `THREE`, `FOUR`, `FIVE`, `SIX`, `SEVEN`, `EIGHT`, `NINE`
- `NUMPAD_ZERO`, `NUMPAD_ONE`, `NUMPAD_TWO`, `NUMPAD_THREE`, `NUMPAD_FOUR`, `NUMPAD_FIVE`, `NUMPAD_SIX`, `NUMPAD_SEVEN`, `NUMPAD_EIGHT`, `NUMPAD_NINE`, `NUMPAD_ADD`, `NUMPAD_SUBTRACT`
- `SEMICOLON`, `PLUS`, `COMMA`, `MINUS`, `PERIOD`, `FORWARD_SLASH`, `BACK_SLASH`, `QUOTES`, `BACKTICK`
- `OPEN_BRACKET`, `CLOSED_BRACKET`
- `SEMICOLON_FIREFOX`, `COLON`, `COMMA_FIREFOX_WINDOWS`, `COMMA_FIREFOX`, `BRACKET_RIGHT_FIREFOX`, `BRACKET_LEFT_FIREFOX`

### Key captures

A captured key has `preventDefault` called on its DOM event, so the browser doesn't act on it. Space and the arrow keys then don't scroll the page. `addKey`, `addKeys` and `createCursorKeys` capture their keys by default. A key pressed with Ctrl, Alt, Shift or Meta is never prevented.

```js
this.input.keyboard.addCapture('SPACE,UP,DOWN');
// this.input.keyboard.addCapture([ Phaser.Input.Keyboard.KeyCodes.SPACE ]);

this.input.keyboard.removeCapture('SPACE');
this.input.keyboard.clearCaptures();

const keyCodes = this.input.keyboard.getCaptures();
```

Captures belong to the game, not the Scene, and stay after the Scene shuts down. The `input.keyboard.capture` property of the game config takes an array of key codes to capture from the start.

A captured key can't be typed into an HTML input. While one has focus, turn the captures off, and stop the game from acting on the keys:

```js
this.input.keyboard.disableGlobalCapture();
this.input.keyboard.enabled = false;
```

When it loses focus, call `this.input.keyboard.enableGlobalCapture()` and set `enabled` to `true`.

### Keyboard combos

1. Create combo

   ```js
   const keyCombo = this.input.keyboard.createCombo(keys, {
       // resetOnWrongKey: true,
       // maxKeyDelay: 0,
       // resetOnMatch: false,
       // deleteOnMatch: false,
   });
   ```

   - `keys` : The keys to press, in order. At least two.
     - A string, one key per character. ex: `'PHASER'`
     - An array of key codes from the [key map](#key-map). ex: `[ Phaser.Input.Keyboard.KeyCodes.UP, ... ]`
     - An array of numbers. ex: `[ 38, 38, 40, 40 ]`
     - An array of Key objects.
     - In an array, a string stands for its first character only, so `[ 'UP', 'DOWN' ]` matches U then D. Use key codes.
   - `resetOnWrongKey` : `true` to start the combo again when the wrong key is pressed.
   - `maxKeyDelay` : The most time allowed between each key press, in ms. `0` for no limit.
   - `resetOnMatch` : `true` to start the combo again once it has been matched.
   - `deleteOnMatch` : `true` to delete the combo once it has been matched.

2. Listen for a match

   ```js
   this.input.keyboard.on(Phaser.Input.Keyboard.Events.COMBO_MATCH, (keyCombo, keyboardEvent) => { /* ... */ });
   ```

## Gamepad input

### Enable gamepad manager

```js
const config = {
    // ...
    input: {
        gamepad: true
    }
    // ...
};

const game = new Phaser.Game(config);
```

`this.input.gamepad` only exists when this is set.

### Get gamepad

A browser only shows a gamepad to the page after a button on it has been pressed.

- Get all of the connected gamepads.

  ```js
  const gamepads = this.input.gamepad.getAll();
  ```

- Get a gamepad by its index

  ```js
  const gamepad = this.input.gamepad.getPad(0);
  // const gamepad = this.input.gamepad.getPad(index);
  ```

- Get one of the first four gamepads. Each is `undefined` if it isn't connected.

  ```js
  const gamepad = this.input.gamepad.pad1;
  // pad2, pad3, pad4

  const total = this.input.gamepad.total;
  ```

- Get the gamepad a button was pressed on.

  ```js
  this.input.gamepad.once(Phaser.Input.Gamepad.Events.BUTTON_DOWN, (gamepad, button, value) => { /* ... */ });
  ```

  - `gamepad` : The gamepad on which the button was pressed. See [Properties of gamepad](#properties)
  - `button` : The Button which was pressed.
  - `value` : The value of the button, between 0 and 1. Some gamepads have pressure-sensitive buttons.

### Events

The constants are in `Phaser.Input.Gamepad.Events`.

- Button down

  ```js
  this.input.gamepad.on(Phaser.Input.Gamepad.Events.BUTTON_DOWN, (gamepad, button, value) => { /* ... */ });
  ```

  or

  ```js
  gamepad.on(Phaser.Input.Gamepad.Events.GAMEPAD_BUTTON_DOWN, (buttonIndex, value, button) => { /* ... */ });
  ```

- Button up

  ```js
  this.input.gamepad.on(Phaser.Input.Gamepad.Events.BUTTON_UP, (gamepad, button, value) => { /* ... */ });
  ```

  or

  ```js
  gamepad.on(Phaser.Input.Gamepad.Events.GAMEPAD_BUTTON_UP, (buttonIndex, value, button) => { /* ... */ });
  ```

- Gamepad connected. This only fires for a gamepad which connects after the Scene has started, so check `pad1` or `total` first.

  ```js
  this.input.gamepad.on(Phaser.Input.Gamepad.Events.CONNECTED, (gamepad, event) => { /* ... */ });
  ```

- Gamepad disconnected

  ```js
  this.input.gamepad.on(Phaser.Input.Gamepad.Events.DISCONNECTED, (gamepad, event) => { /* ... */ });
  ```

### Gamepad

#### Buttons

- Cursor buttons (the D-pad)

  ```js
  const isLeftDown = gamepad.left;
  const isRightDown = gamepad.right;
  const isUpDown = gamepad.up;
  const isDownDown = gamepad.down;
  ```

- Right buttons cluster

  ```js
  const isADown = gamepad.A; // Dual Shock controller: X button
  const isYDown = gamepad.Y; // Dual Shock controller: Triangle button
  const isXDown = gamepad.X; // Dual Shock controller: Square button.
  const isBDown = gamepad.B; // Dual Shock controller: Circle button
  ```

- Shoulder buttons. Each is a value between 0 and 1.

  ```js
  const l1 = gamepad.L1; // XBox controller: LB button
  const l2 = gamepad.L2; // XBox controller: LT button
  const r1 = gamepad.R1; // XBox controller: RB button
  const r2 = gamepad.R2; // XBox controller: RT button
  ```

- Any button, by its index

  ```js
  const isDown = gamepad.isButtonDown(index);
  const value = gamepad.getButtonValue(index); // 0 to 1
  ```

#### Axis sticks

- Left stick, right stick

  ```js
  const leftStick = gamepad.leftStick;
  const rightStick = gamepad.rightStick;
  ```

  - `leftStick`, `rightStick` : A [Vector2](math.md#vector). Read it, don't change it.
    - Angle : `leftStick.angle()`
    - Length : `leftStick.length()`
    - x, y : `leftStick.x`, `leftStick.y`, each from -1 to 1

- Any axis, by its index

  ```js
  const value = gamepad.getAxisValue(index); // -1 to 1
  ```

- An axis reads as 0 until it moves further than its threshold, which is 0.1 by default.

  ```js
  gamepad.setAxisThreshold(0.2);
  ```

#### Properties

- `gamepad.index` : A number for each gamepad connected to the system, which tells them apart. A new gamepad can reuse the index of one which was disconnected.
- `gamepad.id` : A string with some information about the controller.
- `gamepad.buttons` : An array of Button objects, one for each button on the gamepad.
- `gamepad.axes` : An array of Axis objects, one for each axis on the gamepad.
- `gamepad.connected` : `true` while the gamepad is connected.

## Mouse wheel input

### Mouse wheel events

1. Events on the Game Object under the Pointer

   ```js
   gameObject.on(Phaser.Input.Events.GAMEOBJECT_POINTER_WHEEL, (pointer, deltaX, deltaY, deltaZ, event) => { /* ... */ });
   ```

1. Event on the Input Plugin, for each Game Object under the Pointer

   ```js
   this.input.on(Phaser.Input.Events.GAMEOBJECT_WHEEL, (pointer, gameObject, deltaX, deltaY, deltaZ, event) => { /* ... */ });
   ```

1. Event on the Input Plugin, with **all** of the Game Objects under the Pointer

   ```js
   this.input.on(Phaser.Input.Events.POINTER_WHEEL, (pointer, currentlyOver, deltaX, deltaY, deltaZ) => { /* ... */ });
   ```

`deltaY` is usually less than 0 when the player scrolls up, and greater than 0 when they scroll down.

The page doesn't scroll while the wheel is used over the game canvas. To let it, set `input.mouse.preventDefaultWheel` to `false` in the game config.

### Mouse wheel properties

- `pointer.deltaX` : The horizontal scroll amount.
- `pointer.deltaY` : The vertical scroll amount.
- `pointer.deltaZ` : The z-axis scroll amount.

## Input configuration

The `input` property of the [game configuration](game.md#game-configuration) turns each kind of input on or off.

```js
const config = {
    // ...
    input: {
        keyboard: true,
        mouse: true,
        touch: true,
        gamepad: false,
        activePointers: 1,
        smoothFactor: 0,
        windowEvents: true
    }
};
```

- `keyboard` : `true`, `false`, or an object with `target` and `capture`.
- `mouse` : `true`, `false`, or an object with `target`, `preventDefaultDown`, `preventDefaultUp`, `preventDefaultMove` and `preventDefaultWheel`, which are all `true` by default.
- `touch` : `true` if the device has touch input. `false`, or an object with `target` and `capture`.
- `gamepad` : `false` by default.
- `activePointers` : The number of touch Pointers.
- `smoothFactor` : See [Smooth](#smooth).
- `windowEvents` : `false` stops Phaser from listening on the window. The outside events then no longer fire.

## Disable All Input Events

To turn the input of a Scene off, or on again:

```js
this.input.enabled = enabled; // enabled: true/false
```

This doesn't stop the keyboard or the gamepads. They have their own: `this.input.keyboard.enabled` and `this.input.gamepad.enabled`.

## Tutorials

- [Free Aim](https://phaser.io/tutorials/game-mechanics/free-aim): a turret which points at the cursor and fires along its aim
- [Hand Management](https://phaser.io/tutorials/game-mechanics/hand-management): a fanned hand of cards which respond to pointer over and pointer down
- [Coyote Time & Input Buffering](https://phaser.io/tutorials/game-mechanics/coyote-time-and-input-buffering): a platformer jump which forgives a late or early key press
- [Special-Move Inputs](https://phaser.io/tutorials/game-mechanics/special-move-inputs): reading sequences of direction keys, with a buffer which expires
- [Quick Time Events](https://phaser.io/tutorials/game-mechanics/quick-time-events): a timed window which accepts one key and rejects the rest
- [Text Parser](https://phaser.io/tutorials/game-mechanics/text-parser): typing commands into a game with raw keyboard events
- [Simultaneous Co-op](https://phaser.io/tutorials/game-mechanics/simultaneous-co-op): two players on one keyboard, with the cursor keys and `addKeys`
- [Twin-Stick Shooting](https://phaser.io/tutorials/game-mechanics/twin-stick-shooting): moving and aiming apart, with the keyboard, mouse or a gamepad

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
