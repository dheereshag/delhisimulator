# Sprite

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/sprite) · [Guide](../../README.md)

A Sprite Game Object is used for the display of both static and animated images in your game. Sprites can have input events and physics bodies. They can also be tweened, tinted, scrolled and animated.

The main difference between a Sprite and an Image Game Object is that you cannot animate Images. A Sprite is updated every frame to advance its animation, so it takes a fraction longer to process. If you do not require animation then you can use Images in place of Sprites.

## Load texture

Texture for static image

```javascript
this.load.image(key, url);
```

Reference: [load image](../loader.md#image)

## Load atlas

Atlas for animation images

```javascript
this.load.atlas(key, textureURL, atlasURL);
```

Reference: [load atlas](../loader.md#texture-atlas)

## Add sprite object

```javascript
const sprite = this.add.sprite(x, y, key);
// const sprite = this.add.sprite(x, y, key, frame);
```

Add sprite from JSON

```javascript
const sprite = this.make.sprite({
    x: 0,
    y: 0,
    key: '',
    // frame: '',

    // angle: 0,
    // alpha: 1,
    // flipX: true,
    // flipY: true,
    // scale : {
    //    x: 1,
    //    y: 1
    //},

    // anims: {
        // key: ,
        // repeat: ,
        // play: true,
        // ...
    // },
    // origin: {x: 0.5, y: 0.5},

    add: true
});
```

- `key`, `frame` :
  - A string
  - An array of string to pick one element at random
- `x`, `y`, `scale.x`, `scale.y` :
  - A number
  - A callback to get return value

    ```javascript
    function() { return 0; }
    ```

  - Random integer between min and max

    ```javascript
    { randInt: [min, max] }
    ```

  - Random float between min and max

    ```javascript
    { randFloat: [min, max] }
    ```

- `anims` :
  - The key of an animation, which is played.
  - An object with the `key` of the animation, and any other keys of a play config, such as `startFrame`, `repeat` or `frameRate`. A key it leaves out comes from the animation. Add `play: true` to play it, or `delayedPlay` with a time in milliseconds. Without either, the animation is loaded but not played.

See [Factories](factories.md#game-object-configuration-properties) for the full list of config properties.

## Custom class

- Define class

    ```javascript
    class MySprite extends Phaser.GameObjects.Sprite {
        constructor(scene, x, y, texture, frame) {
            super(scene, x, y, texture, frame);
            // ...
            scene.add.existing(this);
        }
        // ...

        // preUpdate(time, delta) {
        //     super.preUpdate(time, delta);
        // }
    }
    ```

  - `scene.add.existing(gameObject)` : Adds an existing Game Object to this Scene.
    - If the Game Object renders, it will be added to the Display List.
    - If it has a `preUpdate` method, it will be added to the Update List.
  - A Sprite advances its animation in `preUpdate`. If you override it, call `super.preUpdate(time, delta)`, or the animation will not play.
- Create instance

    ```javascript
    const sprite = new MySprite(scene, x, y, key);
    ```

## Texture

See [game object - texture](../gameobjects.md#textures)

## Other properties

See [game object](../gameobjects.md)

A Sprite has these [components](components.md): Alpha, BlendMode, Depth, Flip, GetBounds, Lighting, Mask, Origin, RenderNodes, ScrollFactor, Size, TextureCrop, Tint, Transform and Visible. Like every Game Object, it also has Filters and RenderSteps.

## Tint

Tint is a WebGL only feature. The tint mode sets how the color is mixed with the texture:

```javascript
sprite.setTint(0xff0000);

//  Flash the sprite white, keeping its alpha
sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);

sprite.clearTint();
```

The `setTintFill` method of earlier versions only logs an error now. See [game object - tint](../gameobjects.md#tint).

## Lighting

A Sprite can be lit by the lights of the Scene, in WebGL only:

```javascript
this.lights.enable();
this.lights.addLight(400, 300, 200);

sprite.setLighting(true);
```

See [light](light.md)

## Create mask

In WebGL, add a Mask filter to the Sprite. The mask can be a texture key or another Game Object:

```javascript
const shape = this.make.graphics();

shape.fillStyle(0xffffff).fillCircle(400, 300, 150);

sprite.enableFilters();

sprite.filters.external.addMask(shape);
```

The `createBitmapMask` method of earlier versions is gone. In the Canvas Renderer, use `setMask` with a Geometry Mask.

See [mask](../display.md#masks)

## Shader effects

A Sprite supports [filters](../fx.md), in WebGL only. They replace the `preFX` and `postFX` properties of earlier versions.

```javascript
sprite.enableFilters();

//  Runs on the sprite before it is moved, rotated and scaled
sprite.filters.internal.addBlur();

//  Runs on the sprite as it appears on screen
sprite.filters.external.addGlow(0xffff00);
```

## Animation

The animation of a Sprite is handled by its `anims` property, which is an Animation State. The Sprite also has `play`, `chain`, `stop` and similar methods of its own, which call it.

### Create animation

- Global animation for all sprites

    ```javascript
    this.anims.create(config);
    ```

- Private animation for this sprite

    ```javascript
    sprite.anims.create(config);
    ```

`config` : See [Add animation section](../animations.md#add-animation).

When you play a key, the Sprite looks for a private animation with that key first, then for a global one.

### Create Aseprite animation

- Global Aseprite animation for all sprites

    ```javascript
    this.anims.createFromAseprite(key, tags);
    ```

- Private Aseprite animation for this sprite

    ```javascript
    sprite.anims.createFromAseprite(key, tags);
    ```

#### Remove animation

- Remove from global animation manager

    ```javascript
    this.anims.remove(key);
    ```

    or

    ```javascript
    sprite.anims.globalRemove(key);
    ```

- Remove from private animation state

    ```javascript
    sprite.anims.remove(key);
    ```

#### Get animation

- Get global [animation object](../animations.md#animation-object)

    ```javascript
    const anim = this.anims.get(key);
    ```

- Get private [animation object](../animations.md#animation-object)

    ```javascript
    const anim = sprite.anims.get(key);
    ```

#### Has animation

- Has global animation object

    ```javascript
    const hasAnim = this.anims.exists(key);
    ```

- Has private animation object

    ```javascript
    const hasAnim = sprite.anims.exists(key);
    ```

### Play animation

- Play

    ```javascript
    sprite.play(key);
    // sprite.play(key, ignoreIfPlaying);
    ```

  - `key` : Animation key string, or animation config
    - String key of animation
    - Animation config, to override default config

        ```javascript
        {
            key,
            frameRate,
            duration,
            delay,
            repeat,
            repeatDelay,
            yoyo,
            showBeforeDelay,
            showOnStart,
            hideOnComplete,
            skipMissedFrames,
            startFrame,
            timeScale,
            randomFrame
        }
        ```

  - `ignoreIfPlaying` : Set `true` to do nothing if this animation is already playing. Use it when you call `play` every frame, as in a movement handler.

    ```javascript
    sprite.play('walk', true);
    ```

- Play in reverse

    ```javascript
    sprite.playReverse(key);
    // sprite.playReverse(key, ignoreIfPlaying);
    ```

  - `key` : Animation key string, or animation config
- Play after delay

    ```javascript
    sprite.playAfterDelay(key, delay);
    ```

  - `key` : Animation key string, or animation config
  - `delay` : The delay, in milliseconds.
- Play after repeat

    ```javascript
    sprite.playAfterRepeat(key, repeatCount);
    ```

  - `key` : Animation key string, or animation config
  - `repeatCount` : How many more times the current animation repeats first. The default is 1.

### Chain

- Chain next animation

    ```javascript
    sprite.chain(key);
    ```

  - `key` : Animation key string, or animation config, or an array of them
- Chain next and next animation

    ```javascript
    sprite.chain([ key0, key1 ]);
    ```

    or

    ```javascript
    sprite.chain(key0).chain(key1);
    ```

  - `key0`, `key1` : Animation key string, or animation config
- Clear the chain

    ```javascript
    sprite.chain();
    ```

A chained animation starts when the current one completes or is stopped. An animation which repeats forever never completes, so stop it to move on.

### Stop

- Immediately stop

    ```javascript
    sprite.stop();
    ```

- Stop after delay

    ```javascript
    sprite.stopAfterDelay(delay);
    ```

- Stop at frame

    ```javascript
    sprite.stopOnFrame(frame);
    ```

  - `frame` : Frame object in current animation.

    ```javascript
    const currentAnim = sprite.anims.currentAnim;
    const frame = currentAnim.getFrameAt(index);
    ```

- Stop after repeat

    ```javascript
    sprite.stopAfterRepeat(repeatCount);
    ```

### Pause and resume

```javascript
sprite.anims.pause();
// sprite.anims.pause(atFrame);

sprite.anims.resume();
// sprite.anims.resume(fromFrame);
```

### Restart

```javascript
sprite.anims.restart();
// sprite.anims.restart(includeDelay, resetRepeats);
```

### Reverse

Reverse the direction of the animation which is playing:

```javascript
sprite.anims.reverse();
```

### Time scale

The speed of the animation of this sprite. 1 is normal speed, 2 is twice as fast and 0.5 is half as fast.

- Get

    ```javascript
    const timeScale = sprite.anims.timeScale;
    ```

- Set

    ```javascript
    sprite.anims.timeScale = timeScale;
    ```

The time scale of all animations in the game is the `globalTimeScale` property of the Animation Manager, `this.anims.globalTimeScale`. See [Global time scale](../animations.md#global-time-scale)

### Progress

```javascript
const progress = sprite.anims.getProgress();  // 0 to 1

sprite.anims.setProgress(0.5);
```

Move one frame at a time:

```javascript
sprite.anims.nextFrame();
sprite.anims.previousFrame();
```

### Properties

- Has started

    ```javascript
    const hasStarted = sprite.anims.hasStarted;
    ```

- Is playing

    ```javascript
    const isPlaying = sprite.anims.isPlaying;
    ```

- Is paused

    ```javascript
    const isPaused = sprite.anims.isPaused;
    ```

- Total frames count

    ```javascript
    const frameCount = sprite.anims.getTotalFrames();
    ```

- Delay

    ```javascript
    const delay = sprite.anims.delay;
    ```

- Repeat
  - Total repeat count

    ```javascript
    const repeatCount = sprite.anims.repeat;
    ```

  - Repeat counter

    ```javascript
    const repeatCounter = sprite.anims.repeatCounter;
    ```

  - Repeat delay

    ```javascript
    const repeatDelay = sprite.anims.repeatDelay;
    ```

  - Yoyo

    ```javascript
    const yoyo = sprite.anims.yoyo;
    ```

- Current animation key

    ```javascript
    const key = sprite.anims.getName();
    ```

  - `key` : Return `''` if not playing any animation.
- Current frame name

    ```javascript
    const frameName = sprite.anims.getFrameName();
    ```

  - `frameName` : Return `''` if not playing any animation.
- Current animation

    ```javascript
    const currentAnim = sprite.anims.currentAnim;
    ```

- Current frame

    ```javascript
    const currentFrame = sprite.anims.currentFrame;
    ```

### Events

The Sprite emits these events. Each handler is sent the animation, the current frame, the sprite and the key of the texture frame. The event names are also constants of `Phaser.Animations.Events`, such as `Phaser.Animations.Events.ANIMATION_COMPLETE`.

- On start

    ```javascript
    sprite.on('animationstart', (currentAnim, currentFrame, sprite, frameKey) => {});
    ```

- On restart

    ```javascript
    sprite.on('animationrestart', (currentAnim, currentFrame, sprite, frameKey) => {});
    ```

- On complete

    ```javascript
    sprite.on('animationcomplete', (currentAnim, currentFrame, sprite, frameKey) => {});
    ```

    This event also has a form with the key of the animation, which is only emitted when that animation completes:

    ```javascript
    sprite.on('animationcomplete-' + key, (currentAnim, currentFrame, sprite, frameKey) => {});
    ```

- On stop

    ```javascript
    sprite.on('animationstop', (currentAnim, currentFrame, sprite, frameKey) => {});
    ```

- On update, each time the frame changes

    ```javascript
    sprite.on('animationupdate', (currentAnim, currentFrame, sprite, frameKey) => {});
    ```

- On repeat

    ```javascript
    sprite.on('animationrepeat', (currentAnim, currentFrame, sprite, frameKey) => {});
    ```

Only the complete event has a form with a key. For the others, check `currentAnim.key` in the handler.

An animation which repeats forever never emits the complete event.

## Tutorials

- [Combo Chains](https://phaser.io/tutorials/game-mechanics/combo-chains): attack animations which return to idle on the `animationcomplete` event
- [Turn-Based Combat](https://phaser.io/tutorials/game-mechanics/turn-based-combat): attack animations played in turn, with a tint flash on each hit
- [Wall Jump & Wall Slide](https://phaser.io/tutorials/game-mechanics/wall-jump-wall-slide): a player sprite which swaps its run animations with `play(key, true)`
- [Handicaps](https://phaser.io/tutorials/game-mechanics/handicaps): two runners whose animation speed is set with `anims.timeScale`
- [Vehicles & Mounts](https://phaser.io/tutorials/game-mechanics/vehicles-and-mounts): a rider sprite whose animation follows the direction of its vehicle
- [Collection Log](https://phaser.io/tutorials/game-mechanics/collection-log): sprites shown as silhouettes with the `FILL` tint mode until they are found

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
