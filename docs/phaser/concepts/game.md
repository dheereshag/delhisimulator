# Game

[Original](https://phaser.io/oss/docs/phaser/concepts/game) · [Guide](../README.md)

Every Phaser game creates an instance of the `Phaser.Game` class. Without it, nothing runs. It creates the renderer, the canvas and the global systems, then runs the game loop which updates and draws your Scenes.

You normally have one Game on a page. Beyond creating it, you rarely call it directly. Even a game made of many smaller games, such as a collection of mini-games, has one Game and many Scenes.

## Creating a basic Phaser Game instance

```js
new Phaser.Game({
    scene: {
        create ()
        {
            this.add.text(0, 0, 'Hello world');
        }
    }
});
```

You don't need to wait for [DOMContentLoaded](https://developer.mozilla.org/en-US/docs/Web/API/Window/DOMContentLoaded_event) or [window.onload](https://developer.mozilla.org/en-US/docs/Web/API/Window/load_event) before creating the game. The Game waits for the DOM itself before it boots.

If external stylesheets or images affect the page layout and you use the Scale Manager, you may need to create the game from [window.onload](https://developer.mozilla.org/en-US/docs/Web/API/Window/load_event).

The game is available in every Scene as `this.game`, and is passed to the callbacks and event listeners which need it. You only need to keep a reference to it if you reach it from outside Phaser.

## Game configuration

The object you pass to `new Phaser.Game` is the game config. Every key is optional.

```js
const config = {
    type: Phaser.AUTO,          // the renderer
    width: 1024,                // the width of the game, in pixels
    height: 768,                // the height of the game, in pixels
    backgroundColor: '#2d2d2d', // the background color of the canvas
    parent: 'game-container',   // the DOM element, or its id, to put the canvas in
    scene: [ Boot, Game ]       // the Scenes
};

const game = new Phaser.Game(config);
```

The default size is 1024 by 768. Position things from `this.scale.width` and `this.scale.height`, not from fixed numbers.

Add your Scenes and plugins in the game config, as that is the simplest way. If you give several Scenes, the first one starts. The others start only if their own config has `active: true`, or when you start them. See [Scenes](scenes.md).

### Top level keys

| Key | Default | What it does |
| --- | --- | --- |
| `type` | `Phaser.AUTO` | The renderer. See [Renderer type](#renderer-type). |
| `width`, `height` | `1024`, `768` | The size of the game. |
| `zoom` | `1` | Scales the canvas. Only the `NONE` scale mode uses it. |
| `parent` | `undefined` | The DOM element, or its id, which holds the canvas. If you leave it out, the canvas is added to the document body. With `null`, Phaser doesn't add the canvas to the page. |
| `canvas` | `null` | Your own canvas element, for Phaser to use instead of creating one. |
| `context` | `null` | Your own canvas context. |
| `canvasStyle` | `null` | CSS styles to set on the canvas. |
| `customEnvironment` | `false` | Skips feature detection, for environments which aren't a browser. The `type` can't be `Phaser.AUTO`. |
| `scene` | `null` | A Scene, or an array of Scenes. |
| `seed` | based on the time | The seed for `Phaser.Math.RND`: a string, a number or an array of strings. |
| `title`, `version`, `url` | `''`, `''`, the Phaser site | Shown in the console banner. |
| `backgroundColor` | `0x000000` | The background color of the canvas, as a number or a string. |
| `transparent` | `false` | Makes the canvas background transparent. It overrides `backgroundColor`. |
| `autoFocus` | `true` | Calls `window.focus()` when the game starts. |
| `disableContextMenu` | `false` | Turns off the right-click menu. Set it for games which use the right mouse button. |
| `stableSort` | `-1` | `-1` checks if the browser's `Array.sort` is stable, and uses Phaser's own stable sort if it isn't. |
| `banner` | | `false` hides the console banner. An object sets `hidePhaser`, `text` and `background`. |

The other keys are objects, each with keys of its own:

| Key | What it holds |
| --- | --- |
| `scale` | The Scale Manager config: `mode`, `autoCenter`, `width`, `height`, `zoom`, `parent`, `min`, `max`, `snap`, `expandParent`, `autoRound`, `resizeInterval` and `fullscreenTarget`. See [Scale Manager](scale-manager.md). |
| `render` | The renderer settings. See [Render settings](#render-settings). |
| `fps` | The game loop settings. See [Frame rate](#frame-rate). |
| `input` | `keyboard`, `mouse`, `touch` and `gamepad`, each `true`, `false` or an object, plus `activePointers` (1), `smoothFactor` (0) and `windowEvents` (`true`). Gamepads are off unless you set `gamepad: true`. See [Input](input.md). |
| `loader` | The Loader defaults for every Scene, such as `baseURL`, `path`, `prefix`, `crossOrigin`, `maxParallelDownloads` and `maxRetries`. See [Loader](loader.md). |
| `physics` | `default` (`'arcade'` or `'matter'`), and the settings of each system in `arcade` and `matter`. See [Physics](physics.md). |
| `audio` | `disableWebAudio`, `noAudio` and `context`. See [Audio](audio.md). |
| `dom` | `createContainer` (`false`) and `pointerEvents` (`'none'`). DOM Elements need `createContainer: true` and a `parent`. |
| `plugins` | Global and Scene plugins to install. See [Plugins](#plugins). |
| `callbacks` | `preBoot` and `postBoot`. See [Boot callbacks](#boot-callbacks). |
| `filters` | `glow.quality` (10) and `glow.distance` (10): the defaults of the Glow filter. Added in Phaser 4.3. |
| `images` | `default`, `missing` and `white`: base64 images which replace Phaser's built-in textures. |

Some values can be set in two places. `width`, `height`, `zoom` and `parent` can be at the top level or in `scale`, and every render setting can be at the top level or in `render`. If both are set, the value in `scale` or `render` is used.

### Renderer type

| `type` | What you get |
| --- | --- |
| `Phaser.AUTO` | WebGL if the browser has it, otherwise Canvas. This is the default. |
| `Phaser.WEBGL` | WebGL only. The game throws an error if it can't be created. |
| `Phaser.CANVAS` | The Canvas renderer. |
| `Phaser.HEADLESS` | No renderer. The game runs, but draws nothing. It still needs a DOM. |

Since Phaser 4.3, `Phaser.AUTO` also falls back to Canvas if the browser reports WebGL but the WebGL Renderer can't be created. Phaser logs a warning with the reason.

Many features need WebGL, such as filters, lighting and shaders. In Canvas they draw nothing or do nothing. If your game uses `Phaser.AUTO`, check which renderer you got before you use them:

```js
if (this.renderer.type === Phaser.WEBGL)
{
    sprite.enableFilters();
    sprite.filters.internal.addGlow(0xffff00);
}
```

`game.config.renderType` holds the same value.

### Render settings

Set these at the top level of the config, or in a `render` object.

```js
const config = {
    type: Phaser.AUTO,
    width: 320,
    height: 240,
    render: {
        pixelArt: true
    },
    scene: [ Game ]
};
```

| Key | Default | What it does |
| --- | --- | --- |
| `antialias` | `true` | Draws scaled or rotated textures with linear filtering. `false` uses nearest-neighbor filtering. |
| `antialiasGL` | `true` | The `antialias` setting of the WebGL context. |
| `pixelArt` | `false` | Sets `antialias` and `antialiasGL` to `false` and `roundPixels` to `true`. Use it for pixel art. |
| `smoothPixelArt` | `false` | WebGL only. Keeps pixels blocky when textures are scaled up, but smooths the edges between them. It sets `antialias` to `true` and `pixelArt` to `false`. |
| `roundPixels` | `false` | Draws texture-based Game Objects at whole pixel positions. |
| `transparent` | `false` | Makes the canvas background transparent. |
| `clearBeforeRender` | `true` | Clears the canvas before each frame. |
| `preserveDrawingBuffer` | `false` | Keeps the WebGL drawing buffer after each frame. |
| `premultipliedAlpha` | `true` | The WebGL drawing buffer holds colors with premultiplied alpha. |
| `failIfMajorPerformanceCaveat` | `false` | Lets the browser refuse a WebGL context if performance would be poor. |
| `powerPreference` | `'default'` | `'high-performance'`, `'low-power'` or `'default'`. A hint to the browser. |
| `desynchronized` | `false` | Asks for a desynchronized canvas context. |
| `batchSize` | `16384` | The number of quads in one WebGL batch. |
| `maxTextures` | `-1` | The number of GPU texture units to use. `-1` uses them all. |
| `autoMobileTextures` | `true` | On iOS and Android, uses one texture per batch, which is faster on some devices. |
| `maxLights` | `10` | The most lights one Camera can show. |
| `selfShadow` | `false` | Lit textured objects cast shadows on themselves, worked out from their texture. |
| `mipmapFilter` | `''` | Set it only to make mipmaps, such as `'LINEAR_MIPMAP_LINEAR'`. |
| `mipmapRegeneration` | `false` | Makes mipmaps for framebuffers, which filters and Dynamic Textures use. It is slow. |
| `pathDetailThreshold` | `1` | Points of a Graphics path which are closer than this are combined. |
| `sdfShapes` | `true` | WebGL only. Graphics and Shapes draw circles, ellipses, arcs, rounded rectangles, lines and stroked paths as signed distance fields, with smooth edges at any size. `false` draws them as triangles, as before Phaser 4.3. |
| `alphaStrategy` | `'keep'` | `'keep'`, `'dither'` or a number. Anything but `'keep'` discards pixels instead of blending them. |
| `stencil` | `true` | Creates stencil buffers. `false` saves memory, but nothing which uses the stencil will draw. |
| `stencilAlphaStrategy` | `'dither'` | How a stencil treats transparent pixels. |
| `skipUnreadyShaders` | `false` | Skips an object whose shader is still compiling, instead of stalling the frame. |
| `renderNodes` | `{}` | Custom render nodes to add to the WebGL Renderer. Each key is the name of a node, and its value is the class. |

Phaser 4 replaced the Phaser 3 pipelines with render nodes, so the `pipeline` config key no longer exists. Add your own render nodes with `renderNodes`.

### Frame rate

```js
const config = {
    fps: {
        limit: 30
    },
    scene: [ Game ]
};
```

| Key | Default | What it does |
| --- | --- | --- |
| `limit` | `0` | Caps the frame rate. `0` means no cap. A limit above the display's refresh rate does nothing. |
| `target` | `60` | The rate the game expects. It doesn't cap the frame rate. |
| `min` | `5` | A frame which takes longer than `1000 / min` ms is treated as a spike, and doesn't raise the delta. |
| `forceSetTimeOut` | `false` | Runs the game loop from `setTimeout` instead of `requestAnimationFrame`. |
| `deltaHistory` | `10` | The delta is the average of this many frames. |
| `panicMax` | `120` | The number of frames the loop waits before it trusts the delta again. |
| `smoothStep` | `true` | Smooths the delta, to avoid spikes. |

To change the limit while the game runs, call `setFPSLimit`. Pass `0` to remove the limit.

```js
this.game.loop.setFPSLimit(60);
```

### Boot callbacks

Do any special startup work in the `preBoot` or `postBoot` callbacks. They go in the `callbacks` object.

```js
const config = {
    callbacks: {
        preBoot: (game) =>
        {
            // The config has been parsed, and the global systems created
            console.log('game config', game.config);
        },
        postBoot: (game) =>
        {
            // The canvas has been created, and the Scenes have started
            console.log('game canvas', game.canvas);
        }
    },
    scene: [ Game ]
};

const game = new Phaser.Game(config);
```

The game boots in this order:

1. `new Phaser.Game(config)` parses the config and creates the global systems, such as `game.registry`, `game.scene` and `game.loop`.
2. When the DOM is ready, `preBoot` runs. `game.config`, `game.device` and `game.registry` are available. The renderer and the canvas don't exist yet.
3. The renderer and the canvas are created, and the game emits the `BOOT` event.
4. When the default textures are ready, the game emits the `READY` event, and the Scene Manager starts the Scenes.
5. `postBoot` runs, and the game loop starts.

So `postBoot` runs after the `init` of the first Scene, and after its `create` if it has no `preload`.

### Plugins

A global plugin has one instance for the whole game. A Scene plugin has one instance in each Scene.

```js
class ScorePlugin extends Phaser.Plugins.BasePlugin
{
    constructor (pluginManager)
    {
        super(pluginManager);

        this.best = 0;
    }
}

const config = {
    plugins: {
        global: [
            { key: 'ScorePlugin', plugin: ScorePlugin, start: true, mapping: 'scores' }
        ]
    },
    scene: [ Game ]
};
```

With a `mapping`, the plugin is available in every Scene under that name, here `this.scores`. Without one, get it with `this.plugins.get('ScorePlugin')`.

Scene plugins go in `plugins.scene`. Each Scene gets its own instance. With a `mapping`, it is `this.<mapping>` and `this.sys.<mapping>` in the Scene. Without one, it is only in the Scene Systems, under its `key`, as `this.sys.<key>`. `plugins.default` replaces the list of Scene plugins which every Scene gets, and `plugins.defaultMerge` adds to it.

## Global members

### Scene manager

The global [Scene Manager](scenes.md) is `game.scene`. In a Scene, use `this.scene`, which is the Scene Plugin.

### Data manager

The game has one [Data Manager](data-manager.md), the registry. It is `game.registry`, or `this.registry` in each Scene.

- Get a value:

    ```javascript
    const value = this.registry.get(key);
    // const value = game.registry.get(key);
    ```

- Add or change a value:

    ```javascript
    this.registry.set(key, value);
    // game.registry.set(key, value);
    ```

- Events
  - A key is set for the first time:

    ```javascript
    this.registry.events.on(Phaser.Data.Events.SET_DATA, (parent, key, value) => { /* ... */ });
    ```

  - A key which already exists is set again:

    ```javascript
    this.registry.events.on(Phaser.Data.Events.CHANGE_DATA, (parent, key, value, previousValue) => { /* ... */ });
    ```

    ```javascript
    this.registry.events.on(Phaser.Data.Events.CHANGE_DATA_KEY + key, (parent, value, previousValue) => { /* ... */ });
    ```

The registry lasts as long as the game, so a listener which a Scene adds to it is still there after the Scene stops. Remove it when the Scene shuts down. See [Data Manager](data-manager.md).

### Game time

- The time that the current game step started at.

    ```javascript
    const time = game.getTime();
    // const time = this.game.getTime();
    ```

- The current game frame.

    ```javascript
    const frameCount = game.getFrame();
    // const frameCount = this.game.getFrame();
    ```

- The delta time, in ms, since the last game step. This is a clamped and smoothed average value.

    ```javascript
    const delta = game.loop.delta;
    // const delta = this.game.loop.delta;
    ```

- The measured frame rate.

    ```javascript
    const fps = game.loop.actualFps;
    ```

### Game config

The parsed config, with every default filled in. Treat it as read-only.

```javascript
const config = game.config;
// const config = this.game.config;
```

### Game size

The size of the game is held by the [Scale Manager](scale-manager.md).

```javascript
const width = game.scale.width;
const height = game.scale.height;
// const width = this.scale.width;
```

`game.config.width` and `game.config.height` hold the values from the config, which can be strings such as `'100%'`.

## Pause and resume

You can pause and resume the whole game with `pause()` and `resume()`. While it is paused, no Scene updates and nothing is drawn. Keyboard events are handled in the game step, which doesn't run, so they don't arrive. Resume the game from a DOM event, such as a button on the page.

- Pause the whole game and emit a `PAUSE` event.

    ```javascript
    game.pause();
    ```

- Resume the whole game and emit a `RESUME` event.

    ```javascript
    game.resume();
    ```

- Is it paused?

    ```javascript
    const isPaused = game.isPaused;
    ```

`isPaused` is only set by `game.pause()`. It isn't set when the browser tab is hidden.

To pause only the gameplay, pause its Scene instead. See [Scenes](scenes.md).

## Events

Game events are emitted from `game.events`. Their names are constants in `Phaser.Core.Events`.

`FOCUS` and `BLUR` happen when the game window or frame gains or loses focus, from the player's mouse clicks or key presses. A blur doesn't pause the game.

`HIDDEN` and `VISIBLE` happen when the game tab or window is hidden, switched away from, minimized or restored, as reported by the [Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API). Operating systems can differ here. When the page is hidden, the game loop pauses and the game emits `PAUSE`. When it is visible again, the game emits `RESUME`.

Each frame, the game emits `PRE_STEP`, `STEP` and `POST_STEP`, each with `(time, delta)`, then `PRE_RENDER` and `POST_RENDER`, each with `(renderer, time, delta)`.

You can emit and listen to your own events on this emitter, as long as you avoid Phaser's event names.

- The game paused, or resumed. `pauseDuration` is how long the page was hidden for, in ms, or 0 if `game.resume()` was called.

    ```javascript
    game.events.on(Phaser.Core.Events.PAUSE, () => {});
    ```

    ```javascript
    game.events.on(Phaser.Core.Events.RESUME, (pauseDuration) => {});
    ```

- The page was hidden, or became visible again.

    ```javascript
    game.events.on(Phaser.Core.Events.HIDDEN, () => {});
    ```

    ```javascript
    game.events.on(Phaser.Core.Events.VISIBLE, () => {});
    ```

- The window gained or lost focus.

    ```javascript
    game.events.on(Phaser.Core.Events.FOCUS, () => {});
    ```

    ```javascript
    game.events.on(Phaser.Core.Events.BLUR, () => {});
    ```

- The game was destroyed, by `game.destroy()`.

    ```javascript
    game.events.on(Phaser.Core.Events.DESTROY, () => {});
    ```

`game.events` lasts as long as the game. If a Scene adds a listener to it, remove the listener when the Scene shuts down, or it is added again each time the Scene starts.

```js
create ()
{
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.saveGame, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        this.game.events.off(Phaser.Core.Events.HIDDEN, this.saveGame, this);
    });
}
```

If the browser loses the WebGL context, the WebGL Renderer emits `Phaser.Renderer.Events.LOSE_WEBGL`, and `RESTORE_WEBGL` when it gets the context back. Listen for them on `game.renderer`.

## Registry

The registry is the game's [Data Manager](data-manager.md). Every Scene shares it.

You can't pass registry data in the game config, but you can set it in the `preBoot` callback, so it is there when the first Scene starts:

```js
const config = {
    callbacks: {
        preBoot: (game) =>
        {
            game.registry.merge({
                highScore: 0
            });
        }
    },
    scene: [ Game ]
};

const game = new Phaser.Game(config);
```

## Systems

| Game       | Scene           | Description           | Notes                                         |
| ---------- | --------------- | --------------------- | --------------------------------------------- |
| `anims`    | `anims`         | Animation Manager     |                                               |
| `cache`    | `cache`         | Cache Manager         |                                               |
| `device`   | `game.device`   | Device record         |                                               |
| `events`   | `game.events`   | Global events emitter | The scene's `events` is its own emitter.      |
| `input`    | `input.manager` | Input Manager         | Use the scene's Input Plugin `input` instead. |
| `loop`     | `game.loop`     | The game loop         |                                               |
| `plugins`  | `plugins`       | Plugin Manager        |                                               |
| `registry` | `registry`      | Global registry       |                                               |
| `renderer` | `renderer`      | Renderer              |                                               |
| `scale`    | `scale`         | Scale Manager         |                                               |
| `scene`    | `scene.manager` | Scene Manager         | Use the scene's Scene Plugin `scene` instead. |
| `sound`    | `sound`         | Sound Manager         |                                               |
| `textures` | `textures`      | Texture Manager       |                                               |

## Destroying the game instance

```javascript
game.destroy(true);
// game.destroy(removeCanvas, noReturn);
```

The game is destroyed at the start of the next frame, and then emits the `DESTROY` event.

- `removeCanvas`: `true` removes the canvas from the page.
- `noReturn`: `true` also destroys Phaser's core plugins, which frees more memory. You can't create another Phaser game on the page after this. The default is `false`.

If you use a bundler with hot reloading, destroy the old game when its module is replaced:

```js
if (import.meta.hot)
{
    import.meta.hot.dispose(() => game.destroy(true));
}
```

## Tutorials

- [High-Resolution Supersampling](https://phaser.io/tutorials/world3d/high-resolution): sets `mipmapFilter` in the game config, to stop distant textures shimmering in a 3D hall
- [Low-Resolution Retro Rendering](https://phaser.io/tutorials/world3d/low-resolution): sets `pixelArt` in the game config, for a chunky 3D dungeon under a sharp HUD
- [Instancing Stress Test](https://phaser.io/tutorials/world3d/stress-test): times each frame with the game's `prerender` and `postrender` events

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
- [samme](https://github.com/samme)
