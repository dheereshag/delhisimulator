# Scale Manager

[Original](https://phaser.io/oss/docs/phaser/concepts/scale-manager) · [Guide](../README.md)

The Scale Manager sizes the game canvas and fits it to its parent element. It also handles fullscreen and the orientation of the screen. There is one Scale Manager for the game. Reach it with `this.scale` in a Scene, or `game.scale`.

```js
class Hud extends Phaser.Scene
{
    create ()
    {
        // The size of the game
        const width = this.scale.width;
        const height = this.scale.height;

        this.add.text(width - 16, 16, 'Score: 0').setOrigin(1, 0);
    }
}
```

## Setup

Setup scale mode in [game configuration](game.md).

```js
const config = {
    // ...
    scale: {
        // The id of a DOM element, or the element itself
        parent: divId,

        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,

        // Game size
        width: 1024,
        height: 768,

        // Minimum size
        min: {
            width: 800,
            height: 600
        },

        // Maximum size
        max: {
            width: 1600,
            height: 1200
        },

        zoom: 1, // Size of game canvas = game size * zoom

        autoRound: false
    }
    // ...
};

const game = new Phaser.Game(config);
```

The `width`, `height`, `zoom`, `parent`, `autoRound` and `autoCenter` keys can also go at the top level of the game config. A value in `scale` is used first. The scale mode is `mode`, inside `scale` or at the top level. `scaleMode` at the top level also works, if there is no `scale` object.

- `scale.width`, `scale.height` : The size of the game. The default is 1024 by 768. A string with a percent sign, such as `'100%'`, is that share of the size of the parent.
- `scale.parent` : The DOM element which holds the canvas, or its id. If you leave it out, the canvas is added to the document body. Set it to `null` to add the canvas to the page yourself, and then tell the Scale Manager the size to fit with `setParentSize`.
- `scale.expandParent` : If the parent has no height, set its height, and that of the page, to 100%. The default is `true`. It is not used in the `NONE` mode.
- `scale.mode` :
  - `Phaser.Scale.NONE` : No scaling happens at all. The canvas is the size of the game, multiplied by `zoom`. This is the default.
  - `Phaser.Scale.FIT` : The width and height are automatically adjusted to fit inside the given target area, while keeping the aspect ratio. Depending on the aspect ratio there may be some space inside the area which is not covered.
  - `Phaser.Scale.ENVELOP` : The width and height are automatically adjusted to make the size cover the entire target area while keeping the aspect ratio. This may extend further out than the target size.
  - `Phaser.Scale.WIDTH_CONTROLS_HEIGHT` : The height is automatically adjusted based on the width.
  - `Phaser.Scale.HEIGHT_CONTROLS_WIDTH` : The width is automatically adjusted based on the height.
  - `Phaser.Scale.EXPAND` : The Canvas's visible area is resized to fit all available parent space like RESIZE mode, and scale canvas size to fit inside the visible area like FIT mode. The game size grows in one direction, so it is never smaller than the size in the config.
  - `Phaser.Scale.RESIZE` : The Canvas is resized to fit all available _parent_ space, regardless of aspect ratio. The game size changes to match.
- `scale.autoCenter` :
  - `Phaser.Scale.NO_CENTER` : The game canvas is not centered within the parent by Phaser. This is the default.
  - `Phaser.Scale.CENTER_BOTH` : The game canvas is centered both horizontally and vertically within the parent.
  - `Phaser.Scale.CENTER_HORIZONTALLY` : The game canvas is centered horizontally within the parent.
  - `Phaser.Scale.CENTER_VERTICALLY` : The game canvas is centered vertically within the parent.
- `scale.min`, `scale.max` : The smallest and largest size of the canvas on the page, as `{ width, height }`.
- `scale.snap` : Snap the size of the canvas on the page to multiples of these values, as `{ width, height }`.
- `scale.zoom` : A multiplier for the size of the canvas on the page. It is used in the `NONE` mode. The other modes work out the size from the parent. It can be a number, or `Phaser.Scale.NO_ZOOM`, `Phaser.Scale.ZOOM_2X`, `Phaser.Scale.ZOOM_4X` or `Phaser.Scale.MAX_ZOOM`.
- `scale.autoRound` : Round the sizes down to whole numbers. The default is `false`.
- `scale.resizeInterval` : How often, in ms, the Scale Manager checks if the parent has changed size. The default is `500`.
- `scale.fullscreenTarget` : The DOM element, or its id, which is sent fullscreen. If you leave it out, Phaser makes one when it is needed.

Phaser 4 has no `resolution` setting. For a sharp picture on a high-DPI screen, use a game size larger than the size of the canvas on the page, with the `FIT` mode.

### Pixel art

The `NONE` mode with `Phaser.Scale.MAX_ZOOM` gives each pixel of the game a whole number of screen pixels. `MAX_ZOOM` is the largest whole number of times the game fits inside its parent, so the parent needs a size.

```js
const game = new Phaser.Game({
    pixelArt: true,
    scale: {
        parent: 'game-container',
        mode: Phaser.Scale.NONE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 320,
        height: 240,
        zoom: Phaser.Scale.MAX_ZOOM
    }
});
```

The zoom is worked out once, when the game boots. Work it out again when the parent changes size:

```js
game.scale.on(Phaser.Scale.Events.RESIZE, () =>
{
    if (game.scale.getMaxZoom() !== game.scale.zoom)
    {
        game.scale.setMaxZoom();
    }
});
```

`setMaxZoom` emits the resize event itself, so keep the check.

## Resize canvas element

```js
this.scale.resize(width, height);
```

This changes the size of the game and of the canvas element directly. Only use it with the `Phaser.Scale.NONE` scale mode.

## Set game size

```js
this.scale.setGameSize(width, height);
```

It should only be used if you're looking to change the base size of your game and are using one of the Scale Manager scaling modes, i.e. `FIT`. If you're using `NONE` and wish to change the game and canvas size directly, then use the `resize` method instead.

## Set parent size

```js
this.scale.setParentSize(width, height);
```

Use this when `scale.parent` is `null` in the game config, to tell the Scale Manager the size to fit the canvas to.

## Set zoom

```js
this.scale.setZoom(2);
this.scale.setMaxZoom();
```

- Get the zoom

  ```js
  const zoom = this.scale.zoom;
  ```

- Get the largest whole zoom which fits the parent

  ```js
  const maxZoom = this.scale.getMaxZoom();
  ```

## Set snap

```js
this.scale.setSnap(snapWidth, snapHeight);
```

The size of the canvas on the page snaps to multiples of these values. Call it with no arguments to remove the snap.

## Get view port

```js
const viewport = this.scale.getViewPort();
// const viewport = this.scale.getViewPort(camera, out);
```

- `viewport` : The [Rectangle](geometry.md#rectangle) of visible area.
- `camera` : The [camera](cameras.md) this viewport is respond upon.
- `out` : The [Rectangle](geometry.md#rectangle) of visible area.

## Members

- The width and height of the game

    ```js
    const width = this.scale.width;
    const height = this.scale.height;
    ```

- The un-modified game size, as requested in the game config (the raw width / height), as used for world bounds, cameras, etc

    ```js
    const gameSize = this.scale.gameSize;
    ```

  - `gameSize.width`, `gameSize.height`
- The modified game size, which is the auto-rounded gameSize, used to set the canvas width and height (but not the CSS style)

    ```js
    const baseSize = this.scale.baseSize;
    ```

  - `baseSize.width`, `baseSize.height`
- The size used for the canvas style, factoring in the scale mode, parent and other values.

    ```js
    const displaySize = this.scale.displaySize;
    ```

  - `displaySize.width`, `displaySize.height`
- The size of parent dom element

    ```js
    const parentSize = this.scale.parentSize;
    ```

  - `parentSize.width`, `parentSize.height`
- The game size divided by the size of the canvas on the page

    ```js
    const displayScale = this.scale.displayScale;
    ```

  - `displayScale.x`, `displayScale.y`
- The position and size of the canvas on the page, as a [Rectangle](geometry.md#rectangle)

    ```js
    const canvasBounds = this.scale.canvasBounds;
    ```

## Events

```js
this.scale.on(Phaser.Scale.Events.RESIZE, (gameSize, baseSize, displaySize, previousWidth, previousHeight) => {});
```

- `gameSize` : The un-modified game size, as requested in the game config (the raw width / height)
  - `gameSize.width`, `gameSize.height`
- `baseSize` : The canvas width and height (actually size of canvas)
  - `baseSize.width`, `baseSize.height`
- `displaySize` : Size used for the canvas style (display size of canvas)
  - `displaySize.width`, `displaySize.height`
- `previousWidth`, `previousHeight` : The game size before the change. If it didn't change, they are the current game size.

The event is emitted each time the Scale Manager refreshes, which includes when only the size of the canvas on the page changed, as it does in the `FIT` mode.

The Scale Manager belongs to the game, so a listener added in a Scene stays after the Scene stops. Remove it when the Scene shuts down, or it is added again each time the Scene starts.

```js
create ()
{
    const score = this.add.text(0, 16, 'Score: 0').setOrigin(1, 0);

    const layout = (gameSize) =>
    {
        score.x = gameSize.width - 16;
    };

    layout(this.scale.gameSize);

    this.scale.on(Phaser.Scale.Events.RESIZE, layout);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        this.scale.off(Phaser.Scale.Events.RESIZE, layout);
    });
}
```

When the game size changes, the Camera Manager of each Scene resizes every Camera which was at 0, 0 and the full size of the game. You don't need to resize those Cameras yourself.

## Update bounds

This method does not have to be invoked, unless the canvas position, or visibility is changed via any other method (i.e. via an Angular route).

```js
this.scale.updateBounds();
```

To also work out the scale again and emit the resize event, call `refresh`.

```js
this.scale.refresh();
```

## CSS transforms

From Phaser 4.3, pointer positions are correct when the canvas, or one of its parent elements, has a CSS transform, such as `rotate(90deg)` to show a landscape game in a WebView which is locked to portrait. The transform is read when the canvas bounds are updated, so call `this.scale.refresh()` if you change it while the game runs.

`transformXY` converts a position on the page to a position in the game in the same way.

```js
const point = this.scale.transformXY(pageX, pageY, new Phaser.Math.Vector2());
```

## Full screen

Under `'pointerup'` touch event :

- Start full screen

    ```js
    this.scale.startFullscreen();
    ```

- Stop full screen

    ```js
    this.scale.stopFullscreen();
    ```

- Toggle full screen

    ```js
    this.scale.toggleFullscreen();
    ```

- Is full screen

    ```js
    const isFullscreen = this.scale.isFullscreen;
    ```

- Does the browser support full screen

    ```js
    const available = this.scale.fullscreen.available;
    ```

A browser only allows full screen from a user gesture, so call these from a pointer up handler.

```js
const button = this.add.text(this.scale.width - 16, 16, 'Fullscreen').setOrigin(1, 0).setInteractive();

button.setVisible(this.scale.fullscreen.available);

button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () =>
{
    this.scale.toggleFullscreen();
});
```

Games within an iframe will also be blocked from fullscreen
unless the iframe has the `allowfullscreen` attribute.

Performing an action that navigates to another page,
or opens another tab, will automatically cancel fullscreen mode,
as will the user pressing the ESC key.

### Events

- Enter full screen

    ```js
    this.scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, () => {});
    ```

- Enter full screen failed

    ```js
    this.scale.on(Phaser.Scale.Events.FULLSCREEN_FAILED, (error) => {});
    ```

    This is emitted when the browser rejects the request, such as when `startFullscreen` isn't called from a user input event. It is emitted from Phaser 4.3. Before that, it was never emitted.

- Leave full screen

    ```js
    this.scale.on(Phaser.Scale.Events.LEAVE_FULLSCREEN, () => {});
    ```

- Full screen is not supported by the browser

    ```js
    this.scale.on(Phaser.Scale.Events.FULLSCREEN_UNSUPPORTED, () => {});
    ```

## Orientation

### Properties

- The orientation of the screen

    ```js
    const orientation = this.scale.orientation;
    ```

    It is one of these strings:

  - `Phaser.Scale.LANDSCAPE` : `'landscape-primary'`
  - `Phaser.Scale.LANDSCAPE_SECONDARY` : `'landscape-secondary'`
  - `Phaser.Scale.PORTRAIT` : `'portrait-primary'`
  - `Phaser.Scale.PORTRAIT_SECONDARY` : `'portrait-secondary'`

- Is portrait orientation

    ```js
    const isPortrait = this.scale.isPortrait;
    ```

- Is landscape orientation

    ```js
    const isLandscape = this.scale.isLandscape;
    ```

    `isPortrait` and `isLandscape` are only `true` for the primary orientations. A device held the other way up is `'portrait-secondary'` or `'landscape-secondary'`, and both are `false`. To cover both ways up, test the string:

    ```js
    const isPortrait = this.scale.orientation.startsWith('portrait');
    ```

- Is the game taller than it is wide, or wider than it is tall

    ```js
    const isGamePortrait = this.scale.isGamePortrait;
    const isGameLandscape = this.scale.isGameLandscape;
    ```

### Lock orientation

```js
this.scale.lockOrientation(orientation);
```

- `orientation` : `'landscape'`, `'portrait'`, or another value of the Screen Orientation API, such as `'landscape-primary'`.

This asks the browser to lock the orientation, with `screen.orientation.lock`. It returns `true` if the browser was asked, and `false` if the browser has no way to lock it. The browser answers after the call has returned, so `true` doesn't mean the orientation is locked. Listen for the events to find out:

```js
this.scale.on(Phaser.Scale.Events.ORIENTATION_LOCK, (orientation) =>
{
    //  The orientation is locked
});

this.scale.on(Phaser.Scale.Events.ORIENTATION_LOCK_FAILED, (orientation, error) =>
{
    //  error.name says why, such as 'NotSupportedError'. It is null if the browser can't lock at all.
});
```

Most browsers only lock the orientation while the game is in fullscreen, and release the lock when it leaves fullscreen.

> **Note**
>
> Before Phaser 4.3 this only called the older `screen.lockOrientation` method, which most current browsers don't have, so it locked nothing and returned `false`. The two events are new in 4.3.

### Events

```js
this.scale.on(Phaser.Scale.Events.ORIENTATION_CHANGE, (orientation) =>
{
    if (orientation === Phaser.Scale.PORTRAIT)
    {

    }
    else if (orientation === Phaser.Scale.LANDSCAPE)
    {

    }
});
```

This event is for the orientation of the screen. Changing the shape of a browser window on a desktop doesn't emit it. Use the resize event for that.

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
