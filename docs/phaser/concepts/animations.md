# Animations

[Original](https://phaser.io/oss/docs/phaser/concepts/animations) · [Guide](../README.md)

The main kind of animation in Phaser is the frame animation. A Texture holds any number of Frames, and an animation plays a sequence of them, one after the other, at a given frame rate. The frames usually come from a Sprite Sheet, which is an image cut into a grid of frames, or from a Texture Atlas.

Animations are created by the Animation Manager. There is one Animation Manager for the whole game, and every Scene reaches it as `this.anims`. An animation created in one Scene can be played in any other. You can create as many animations as you like, and several of them can use the same frames. A 'walk' animation could use frames 1 to 4, and a 'run' animation frames 1 to 8, at a different speed.

Not every Game Object can be animated. The main one is the Sprite, which has an Animation State, `sprite.anims`, that plays animations on it. See the [Sprite](gameobjects/sprite.md#animation) page for all the ways to play one.

Animations are either global or local. A global animation is created by the Animation Manager, and any Sprite can play it. A local animation is created on one Sprite, and only that Sprite can play it.

If you only need to change the position, scale or alpha of an object over time, use a [tween](tweens.md). For bone-based animation, Esoteric Software publishes a Spine plugin for Phaser.

## Animation manager

### Add animation

```js
const animationConfig = {
    key: '',

    frames: [],

    sortFrames: true,
    defaultTextureKey: null,
    skipMissedFrames: true,
    randomFrame: false,

    // time
    delay: 0,
    duration: null,
    frameRate: null,

    // repeat
    repeat: 0, // set to (-1) to repeat forever
    repeatDelay: 0,
    yoyo: false,

    // visible
    showBeforeDelay: false,
    showOnStart: false,
    hideOnComplete: false
};

this.anims.create(animationConfig);
```

- `key` : Unique key of this animation.
- `frames` : An array of `{ key, frame }`

  - Properties

    ```js
    {
        key: '',
        frame: '', // string, or number
        duration: 0
    }
    ```

    - `duration` : How long this frame is shown for, in ms. See [Frame timing](#frame-timing).

  - A string : Texture key.
  - Every frame in the atlas

    ```js
    this.anims.generateFrameNames(key);
    ```

  - A sequence of frames, from start to end

    ```js
    this.anims.generateFrameNames(key, {
        prefix: '',
        start: 0,
        end: 0,
        suffix: '',
        zeroPad: 0
        // outputArray: [], // Append frames into this array
    });
    ```

    - `prefix + Pad(i, zeroPad, '0', 1) + suffix`, i: start ~ end

  - A custom sequence of frames

    ```js
    this.anims.generateFrameNames(key, {
        prefix: '',
        suffix: '',
        zeroPad: 0,
        frames: [ /* ... */ ]
        // outputArray: [], // Append frames into this array
    });
    ```

    - `prefix + Pad(frames[i], zeroPad, '0', 1) + suffix`

- `sortFrames` : When `frames` is a texture key, sort the frame names numerically. Default value is `true`.
- `defaultTextureKey` : The key of the texture all frames of the animation will use. A frame can override it with its own `key`.
- `skipMissedFrames` : Skip frames if the animation falls behind. Default value is `true`.
- `randomFrame` : Start the animation on a random frame. Default value is `false`.
- `delay` : Delay before the animation starts, in ms.
- `duration` : How long the whole animation plays for, in ms. Only used if `frameRate` isn't given.
- `frameRate` : The frame rate, in frames per second. Default value is `24`, if `duration` isn't given either.
- `repeat` : Number of times to repeat the animation. Default value is `0`.
  - `-1` : Repeat forever.
- `repeatDelay` : Delay before the animation repeats, in ms.
- `yoyo` : Play back to the start before repeating. Default value is `false`.
- `showBeforeDelay` : If the animation has a delay, show the first frame during it. Default value is `false`.
- `showOnStart` : Set `sprite.visible = true` when the animation starts to play, after any delay. Default value is `false`.
- `hideOnComplete` : Set `sprite.visible = false` when the animation finishes. Default value is `false`.

`create` returns the animation. If the key is already in use, it logs a warning and returns the animation which has that key, unchanged. As the Animation Manager is global, a Scene which restarts would create its animations a second time, so check first:

```js
if (!this.anims.exists('mummyWalk'))
{
    this.anims.create({
        key: 'mummyWalk',
        frames: 'mummy'
    });
}
```

Create animations in the `create` method of a Scene, after its textures have loaded.

#### Use every frame in a texture

```js
// Create animation 'mummyWalk' from every frame in texture 'mummy':
this.anims.create({
    key: 'mummyWalk',
    frames: 'mummy'
});
```

#### Choosing texture frames

You will usually need to know the frame names of the texture. To get them:

```js
console.assert(this.textures.exists('mummy'));
console.log(this.textures.get('mummy').getFrameNames());
```

```js
// Create animation 'mummyWalk' from frames 0, 1, 2 of texture 'mummy':
this.anims.create({
    key: 'mummyWalk',
    frames: [
        { key: 'mummy', frame: 0 },
        { key: 'mummy', frame: 1 },
        { key: 'mummy', frame: 2 }
    ]
});
```

You can build the configs in code.

```js
// We have 3 textures with identical frame patterns.
const textureKeys = [ 'giant', 'elf', 'goblin' ];

// We will create 9 animations from 3 sequences.
const anims = {
    idle: [ 0 ],
    walk: [ 1, 2 ],
    attack: [ 3, 4 ]
};

for (const textureKey of textureKeys)
{
    for (const animName of Object.keys(anims))
    {
        this.anims.create({
            // 'giant:idle', 'giant:walk', etc.
            key: `${textureKey}:${animName}`,
            frames: this.anims.generateFrameNumbers(textureKey, { frames: anims[animName] })
        });
    }
}
```

#### Frame timing

You can give either a `frameRate` (24 fps by default) or a `duration` for the whole animation. If you give both, `frameRate` is used. Each frame is shown for `1000 / frameRate` ms, or `duration / frames.length` ms.

A frame with its own `duration` is shown for that long instead.

```js
this.anims.create({
    key: 'spikes',
    repeat: -1,
    defaultTextureKey: 'spikes',
    frames: [
        { frame: 0, duration: 3000 },
        { frame: 1, duration: 250 },
        { frame: 2, duration: 250 },
        { frame: 3, duration: 3000 },
        { frame: 2, duration: 250 },
        { frame: 1, duration: 250 }
    ]
});
```

The frame durations are only used while the animation plays at its own frame rate. If you pass a different `frameRate`, or a `duration`, when you play it, every frame is shown for the same time. To change the speed and keep the frame durations, set the time scale: `sprite.anims.timeScale = 2`.

#### generateFrameNumbers() and generateFrameNames()

The helper methods `generateFrameNumbers()` and `generateFrameNames()` both select frames from a texture by a pattern, and return an array of frame configs which can be used as the `frames` property. `generateFrameNumbers()` selects the numbered frames of a sprite sheet, and `generateFrameNames()` selects the named frames of an atlas. They never select a frame which isn't in the texture: it is left out, with a warning in the console.

For example,

```js
this.anims.generateFrameNumbers('mummy', { frames: [ 0, 1, 2 ] });
```

or

```js
this.anims.generateFrameNumbers('mummy', { start: 0, end: 2 });
```

would produce an array of the 3 frame configs that we wrote above.

`generateFrameNumbers()` takes `start`, `end`, `first` and `frames`. Its `end` is the last frame of the texture by default. A `start` which is higher than `end` gives the frames backwards.

`generateFrameNames()` takes `start`, `end` and `frames`, plus `prefix`, `suffix` and `zeroPad`. Its `end` is 0 by default, so set it.

```js
// 'ruby_0001' to 'ruby_0006'
this.anims.generateFrameNames('gems', { prefix: 'ruby_', start: 1, end: 6, zeroPad: 4 });
```

Log the output of these methods if you run into trouble.

#### Add from Aseprite

[Aseprite](https://www.aseprite.org/) is an animated sprite editor and pixel art tool. Load its sprite sheet and JSON file, then create one animation for each tag in the file. Each animation has the name of its tag as its key.

```js
// In preload
this.load.aseprite(key, textureURL, atlasURL);
```

```js
// In create
this.anims.createFromAseprite(key);
// this.anims.createFromAseprite(key, tags, target);
```

- `key` : The key of the loaded Aseprite atlas.
- `tags` :
  - `undefined` : Create an animation for every tag.
  - Array of tag names : Create these only. The names are case-sensitive.
- `target` : Create the animations on this Sprite, as local animations.
  - `undefined` : Create them globally, in the Animation Manager. Default behavior.

In Aseprite, export the sheet with the 'Item Filename' set to `{frame}`, and with 'Tags' ticked in the Meta options.

Each frame keeps the duration it has in Aseprite. A tag with the 'reverse' direction plays backwards, and 'pingpong' sets `yoyo`. The repeat count of a tag isn't read, so each animation plays once. Pass `repeat` when you play it:

```js
sprite.play({ key: 'walk', repeat: -1 });
```

### Remove animation

```js
this.anims.remove(key);
```

Any Sprite which is playing the animation is stopped.

### Mixing and delaying between two animations

- Add

  ```js
  this.anims.addMix(animA, animB, delay);
  ```

  - `animA`, `animB` : String key of an animation, or an instance of animation.
  - `delay` : The time to wait before `animB` starts, in ms.

- Remove

  ```js
  this.anims.removeMix(animA, animB);
  // this.anims.removeMix(animA);
  ```

- Get

  ```js
  const delay = this.anims.getMix(animA, animB);
  ```

- Example of an animation mix for transitioning from one animation to another.

  ```js
  this.anims.create({ key: 'animA' /* etc. */ });
  this.anims.create({ key: 'animB' /* etc. */ });

  this.anims.addMix('animA', 'animB', 200);
  ```

  The delay is applied automatically if you play the second animation while the first is playing.

  ```js
  sprite.play('animA');
  // Later:
  sprite.play('animB');
  ```

  It's very similar to

  ```js
  if (sprite.anims.isPlaying && sprite.anims.getName() === 'animA')
  {
      sprite.anims.playAfterDelay('animB', 200);
  }
  ```

  A mix is only applied by `play`. The `playAfterDelay` and `playAfterRepeat` methods, and chained animations, don't use it.

### Play animation

- Play an animation on one Game Object, or an array of them

  ```js
  this.anims.play(key, children);
  ```

- Stagger play (delay play)

  ```js
  this.anims.staggerPlay(key, children, stagger, staggerFirst);
  ```

  - `children` : An array of Game Objects to play the animation on
  - `stagger` : The amount of time, in milliseconds, to offset each play time by. With a negative value, the last child starts first.
  - `staggerFirst` : `true` by default, which delays the first child too. Set `false` for the first child to start at once.

- Playing an animation when an event is triggered

  ```js
  sprite.on(event, () =>
  {
      sprite.play(key);
  });
  ```

  Example:

  ```js
  sprite.setInteractive();

  sprite.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () =>
  {
      sprite.play('smile');
  });
  ```

- Ignore playing an animation if it is already playing

  ```js
  sprite.play(key, ignoreIfPlaying);
  ```

  - `ignoreIfPlaying` : Set to `true` so that an animation which is already playing isn't restarted.

  Example:

  ```js
  sprite.play('run', true); // only plays the 'run' animation if it is not already playing
  ```

  Use this when you call `play` every frame, such as in `update`.

- Play with different settings

  ```js
  sprite.play({ key: 'run', frameRate: 20, repeat: 2, startFrame: 3 });
  ```

  The settings replace those of the animation, for this play only.

- Chaining animation

`chain()` schedules an animation to play once the current one **completes** or **stops**. It takes a key, a play config, or an array of them. Repeated chaining adds to the **end** of the queue. If an animation is repeating forever, only `stop()` will advance the queue. If you want a final stop, do

```js
sprite.chain().stop();
```

Calling `chain()` with no arguments clears the queue.

If you call `play` while an animation is playing, that animation is stopped, and the queue is kept. The chained animations play after the new one.

Be careful of chaining too many animations by mistake.

```js
update ()
{
    // Choose a reasonable maximum.
    if (sprite.anims.nextAnimsQueue.length > 10)
    {
        throw new Error('Too many chained animations');
    }
}
```

Internally, the next chained animation is in `nextAnim` and any additional ones are in `nextAnimsQueue`.

- Play animation after delay or repeat count

  - `playAfterDelay()`

    ```js
    sprite.playAfterDelay(key, delay);
    ```

    - `key` : The string-based key of the animation to play.
    - `delay` : The delay, in milliseconds, to wait before playing the animation.

  - `playAfterRepeat()`

    ```js
    sprite.playAfterRepeat(key, repeatCount);
    ```

    - `key` : The string-based key of the animation to play.
    - `repeatCount` : Optional argument that defaults to 1. Number of times the current animation repeats before the next one plays.

### Local animations

A local animation belongs to one Sprite. Create it on the Animation State of the Sprite, with the same config as a global animation.

```js
sprite.anims.create({
    key: 'blink',
    frames: this.anims.generateFrameNumbers('face', { start: 0, end: 3 }),
    frameRate: 8
});

sprite.play('blink');
```

`play` looks for a local animation with the key first, then a global one. `sprite.anims` also has `get`, `exists`, `remove`, `generateFrameNumbers`, `generateFrameNames` and `createFromAseprite`.

### Pause all animations

```js
this.anims.pauseAll();
```

This pauses the global animations on every Sprite. It doesn't pause local animations. To pause one animation on every Sprite which plays it, call `this.anims.get(key).pause()`, and `resume()` to carry on.

### Resume all animations

```js
this.anims.resumeAll();
```

### Global time scale

The global time scale of the Animation Manager. It scales the time which passes for every animation, so 0.5 plays them all at half speed.

- Get

  ```js
  const timeScale = this.anims.globalTimeScale;
  ```

- Set

  ```js
  this.anims.globalTimeScale = timeScale;
  ```

### Has animation

```js
const hasAnim = this.anims.exists(key);
```

### Export/load

- Export JSON

  ```js
  const json = this.anims.toJSON();
  // const json = this.anims.toJSON(key); // one animation
  ```

- Load from JSON

  ```js
  this.anims.fromJSON(json);
  // this.anims.fromJSON(json, clearCurrentAnimations);
  ```

  - Load JSON in preload stage

    ```js
    this.load.json(key, url);
    ```

  - Load animation in preload stage. The animations in the file are created when the load finishes, so the file can be loaded along with the textures it uses.

    ```js
    this.load.animation(key, url);
    ```

### Events

The constants are in `Phaser.Animations.Events`.

- On add animation

  ```js
  this.anims.on(Phaser.Animations.Events.ADD_ANIMATION, (key, anim) => {});
  ```

- On remove animation

  ```js
  this.anims.on(Phaser.Animations.Events.REMOVE_ANIMATION, (key, anim) => {});
  ```

- On pause all animations

  ```js
  this.anims.on(Phaser.Animations.Events.PAUSE_ALL, () => {});
  ```

- On resume all animations

  ```js
  this.anims.on(Phaser.Animations.Events.RESUME_ALL, () => {});
  ```

The Animation Manager outlives the Scene, so remove these listeners when the Scene shuts down.

```js
const onAdd = (key, anim) => {};

this.anims.on(Phaser.Animations.Events.ADD_ANIMATION, onAdd);

this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
{
    this.anims.off(Phaser.Animations.Events.ADD_ANIMATION, onAdd);
});
```

### Animation events of a Sprite

The events of an animation as it plays are emitted by the Sprite which plays it, not by the Animation Manager.

```js
const boom = this.add.sprite(400, 300, 'explosion').play('explode');

boom.once(Phaser.Animations.Events.ANIMATION_COMPLETE, (anim, frame, gameObject, frameKey) =>
{
    boom.destroy();
});
```

- `ANIMATION_START` : The animation started, after any delay.
- `ANIMATION_UPDATE` : The animation changed frame.
- `ANIMATION_REPEAT` : The animation repeated.
- `ANIMATION_COMPLETE` : The animation finished by itself. An animation which repeats forever never does.
- `ANIMATION_COMPLETE_KEY + key` : The same, for the animation with that key only, such as `'animationcomplete-explode'`.
- `ANIMATION_STOP` : The animation was stopped, by `stop`, or by `play` being called while it played.
- `ANIMATION_RESTART` : The animation was restarted.

Every listener gets `(animation, frame, gameObject, frameKey)`.

## Animation object

```js
const anim = this.anims.get(key);
```

It is `undefined` if there is no animation with that key.

Example:

```js
const mummyWalkAnim = this.anims.get('mummyWalk');
```

### Add frame

- Append frames

  ```js
  anim.addFrame(frames);
  ```

  - `frames` : A texture key, or an array of frame configs, such as `this.anims.generateFrameNames(key, config)`

- Insert frames at index

  ```js
  anim.addFrameAt(index, frames);
  ```

  - `frames` : A texture key, or an array of frame configs, such as `this.anims.generateFrameNames(key, config)`

### Remove frame

- Remove frame at

  ```js
  anim.removeFrameAt(index);
  ```

- Remove frame

  ```js
  anim.removeFrame(frame);
  ```

  - `frame` : A frame of the animation, such as `anim.getFrameAt(index)`.

### Get frame

- Has frame index

  ```js
  const hasFrameAt = anim.checkFrame(index);
  ```

- Get frame at index

  ```js
  const frame = anim.getFrameAt(index);
  ```

  Example:

  ```js
  const mummyWalkFrame1 = this.anims.get('mummyWalk').getFrameAt(1);
  ```

- Get last frame

  ```js
  const frame = anim.getLastFrame();
  ```

- Get all of the frames, and how many there are

  ```js
  const frames = anim.frames;
  const total = anim.getTotalFrames();
  ```

### Export

- Export JSON

  ```js
  const json = anim.toJSON();
  ```

  or

  ```js
  const jsonString = JSON.stringify(anim);
  ```

## Common errors

> Texture "mummy" not found

A warning from `create`, `generateFrameNames()` or `generateFrameNumbers()`. The texture key, or the frame, isn't in the Texture Manager. Check the key, and that the texture has loaded before you create the animation. The frame is left out of the animation.

> Frame "walk_09" not found in texture "mummy"

A warning from `generateFrameNames()` or `generateFrameNumbers()`. The pattern made a frame name which the texture doesn't have. Check `start`, `end`, `prefix`, `suffix` and `zeroPad` against the frame names of the texture.

> AnimationManager key already exists: mummyWalk

A warning from `create`. An animation with this key has already been created, often by the same Scene before it restarted. Check with `this.anims.exists(key)` first.

> Missing animation: mummyWalk

A warning from `play`. There is no local or global animation with this key.

> TypeError: Cannot read properties of undefined (reading 'duration')

You're playing an animation which has no frames. This is usually because `generateFrameNames()` or `generateFrameNumbers()` couldn't select any. Look for the warnings above in the console.

> TypeError: Cannot read properties of undefined (reading 'play')

You're playing on a destroyed Sprite, or on a Game Object which has no `anims`.

> TypeError: sprite.play is not a function

You're playing on a Game Object which isn't a Sprite.

## Tutorials

- [Camera-Facing Billboards](https://phaser.io/tutorials/world3d/billboards): creating animations from atlas frame names and playing them on billboards in a 3D world
- [Combo Chains](https://phaser.io/tutorials/game-mechanics/combo-chains): an attack animation for each hit of a combo, and back to idle when it completes
- [Melee Attack](https://phaser.io/tutorials/game-mechanics/melee-attack): a sword slash animation split into windup, active and recovery phases
- [Parry & Counter](https://phaser.io/tutorials/game-mechanics/parry-counter): parry and hit animations which return to idle when they complete
- [Wall Jump & Wall Slide](https://phaser.io/tutorials/game-mechanics/wall-jump-wall-slide): switching a platformer's walk animations with `play(key, true)`
- [Handicaps](https://phaser.io/tutorials/game-mechanics/handicaps): two runners whose animations play at different speeds with `anims.timeScale`

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
- [samme](https://github.com/samme)
