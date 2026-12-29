# Particles

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/particles) · [Guide](../../README.md)

A Particle Emitter is a Game Object which creates, moves and draws a pool of Particles. Each Particle is a frame of the emitter's texture. Use emitters for explosions, sparks, smoke, fire, rain, and the trail behind a ship.

```js
const emitter = this.add.particles(400, 500, 'flares', {
    frame: 'red',
    speed: { min: 200, max: 400 },
    angle: { min: 250, max: 290 },
    gravityY: 400,
    lifespan: 2000,
    scale: { start: 0.6, end: 0 },
    blendMode: 'ADD'
});
```

Particle Emitters are created via a configuration object. Most of its properties can be given in any of the formats below, which decide the value each particle gets when it is emitted, and how that value changes over its life:

## An explicit static value:

```js
x: 400
```

The x value will always be 400 when the particle is spawned.

## A random value:

```js
x: [ 100, 200, 300, 400 ]
```

The x value will be one of the 4 elements in the given array, picked at random on emission.

## A custom callback:

```js
x: (particle, key) => {
  return Phaser.Math.Between(100, 700);
}
```

The x value is the result of calling this function. It is only called when the particle is emitted, so it gives the particle its starting value. It is given the particle and the key of the property, and nothing else, so it must return a value of its own. It is not called when the particle is updated (see the onUpdate callback for that).

## A start / end object:

This allows you to control the change in value between the given start and end parameters over the course of the particles lifetime:

```js
scale: { start: 0, end: 1 }
```

The particle scale will start at 0 when emitted and ease to a scale of 1 over the course of its lifetime. You can also specify the ease function used for this change (the default is Linear):

```js
scale: { start: 0, end: 1, ease: 'bounce.out' }
```

## A start / end random object:

The start and end object can have an optional `random` parameter. This forces it to pick a random value between the two values and use this as the starting value, then easing to the 'end' parameter over its lifetime.

```js
scale: { start: 4, end: 0.5, random: true }
```

The particle will start with a random scale between 0.5 and 4 and then scale to the end value over its lifetime. You can combine the above with the `ease` parameter as well to control the value easing.

## An interpolation object:

You can provide an array of values which will be used for interpolation during the particles lifetime. You can also define the interpolation function to be used. There are three provided: `linear` (the default), `bezier` and `catmull`, or you can provide your own function.

```js
x: { values: [ 50, 500, 200, 800 ], interpolation: 'catmull' }
```

The x value will interpolate from 50 when emitted to 800 via the other points over the course of its lifetime. You can also specify an ease function used to control the rate of change through the values (the default is Linear):

```js
x: { values: [ 50, 500, 200, 800 ], interpolation: 'catmull', ease: 'bounce.out' }
```

## A stepped emitter object:

The `steps` parameter allows you to control the placement of sequential particles across the start-end range:

```js
x: { steps: 32, start: 0, end: 576 }
```

Here we have a range of 576 (start to end). This is divided into 32 steps.

The first particle will emit at the x position of 0. The next will emit at the next 'step' along, which would be 18. The following particle will emit at the next step, which is 36, and so on. Because the range of 576 has been divided by 32, creating 18 pixels steps. When a particle reaches the 'end' value the next one will start from the beginning again.

## A stepped emitter object with yoyo:

You can add the optional `yoyo` property to a stepped object:

```js
x: { steps: 32, start: 0, end: 576, yoyo: true }
```

As with the stepped emitter, particles are emitted in sequence, from 'start' to 'end' in step sized jumps. Normally, when a stepped emitter reaches the end it snaps around to the start value again. However, if you provide the 'yoyo' parameter then when it reaches the end it will reverse direction and start emitting back down to 'start' again. Depending on the effect you require this can often look better.

## A min / max object:

This allows you to pick a random float value between the min and max properties:

```js
x: { min: 100, max: 700 }
```

The x value will be a random float between min and max.

You can force it select an integer by setting the 'int' flag:

```js
x: { min: 100, max: 700, int: true }
```

Or, you could use the 'random' array approach (see below)

## A random object:

This allows you to pick a random integer value between the first and second array elements:

```js
x: { random: [ 100, 700 ] }
```

The x value will be a random integer between 100 and 700 as it takes the first element in the 'random' array as the 'min' value and the 2nd element as the 'max' value.

## Custom onEmit and onUpdate callbacks:

If the above won't give you the effect you're after, you can provide your own callbacks that will be used when the particle is both emitted and updated:

```js
x: {
  onEmit: (particle, key) => {
    return Phaser.Math.Between(100, 700);
  },
  onUpdate: (particle, key, t, value) => {
    return value;
  }
}
```

You can provide either one or both functions. The `onEmit` is called at the start of the particles life and defines the value of the property on birth. It is sent the `particle` and `key` only, so it must return a value of its own.

The `onUpdate` function is called every time the Particle Emitter updates until the particle dies. Both must return a value.

The arguments are:

- `particle` : A reference to the Particle instance.
- `key` : The string based key of the property, i.e. 'x' or 'lifespan'.
- `t` : The current normalized lifetime of the particle, between 0 (birth) and 1 (death). `onUpdate` only.
- `value` : The current property value. At a minimum you should return this. `onUpdate` only.

> **Warning**
>
> An `onEmit` callback written as `(particle, key, t, value) => value` returns `undefined`, as it is never sent `t` or `value`, and the property becomes `NaN`.

Some properties are only set when a particle is emitted, so `start` and `end`, `values` and `onUpdate` have no effect on them: `angle`, `delay`, `hold`, `lifespan`, `quantity`, `speed`, `speedX` and `speedY`.

## The emitter is the Game Object

`this.add.particles` returns a `ParticleEmitter`. It is on the display list, and can be moved, scaled, rotated, given a depth and added to a Container like any other Game Object. There is no `ParticleEmitterManager`, and calling `createEmitter` throws an error. Make one emitter for each effect.

You give it a position, a texture and an emitter configuration object:

```js
const emitter = this.add.particles(100, 300, 'flares', {
  frame: 'red',
  angle: { min: -30, max: 30 },
  speed: 150
});
```

This will create a 'red flare' emitter at 100 x 300.

### Positions are relative to the emitter

Particles are drawn through the emitter's transform, so its position, scale and rotation apply to every particle it has alive.

- The `x` and `y` of the config, the positions given to `explode` and `emitParticleAt`, emit zones and gravity wells are all measured from the emitter.
- Moving the emitter moves its live particles with it. For a trail which stays where it was left, keep the emitter at 0, 0 and use [`startFollow`](#follow-target).
- For bursts at different places, keep the emitter at 0, 0 and pass world positions to `explode`.
- Death zones, bounds and `viewBounds` are in world space.

## Advanced Emitter Examples

First, load an image:

```javascript
this.load.image(key, url);
```

Reference: [load image](../loader.md#image)

## Add particle

```javascript
const emitter = this.add.particles(x, y, texture, {

    // EmitterOp
    accelerationX: 0,
    accelerationY: 0,
    alpha: 1,
    angle: { min: 0, max: 360 },
    bounce: 0,
    color: undefined,
    delay: 0,
    hold: 0,
    lifespan: 1000,
    maxVelocityX: 10000,
    maxVelocityY: 10000,
    moveToX: 0,
    moveToY: 0,
    quantity: 1,
    rotate: 0,
    scaleX: 1,
    scaleY: 1,
    // scale:
    speedX: 0,
    speedY: 0,
    // speed:
    tint: 0xffffff,
    x: 0,
    y: 0,

    // Emitter properties
    active:
    blendMode:
    colorEase:
    deathCallback:
    deathCallbackScope:
    duration:
    emitCallback:
    emitCallbackScope:
    // callbackScope
    frequency:
    gravityX:
    gravityY:
    maxAliveParticles:
    maxParticles:
    name:
    emitting:
    particleBringToTop:
    particleClass:
    radial:
    sortCallback:
    sortOrderAsc:
    sortProperty:
    stopAfter:
    tintMode:
    timeScale:
    trackVisible:
    visible:

    // Position
    // emitZone : random-zone, edge-zone
    // random-zone
    emitZone: {
        type: 'random',
        source: geom,
    },

    // edge-zone
    emitZone:{
        type: 'edge',
        source: geom,
        quantity: 1,
        stepRate: 0,
        total: -1,
        yoyo: false,
        seamless: true
    },

    deathZone: {
        type: 'onEnter', // 'onEnter', or 'onLeave'
        source: geom,
    },

    bounds:               // {x, y, w, h}, or {x, y, width, height}, or Phaser.Geom.Rectangle
    collideLeft: true,
    collideRight: true,
    collideTop: true,
    collideBottom: true,

    follow:
    followOffset:{
       x: 0,
       y: 0
    },

    // Texture
    texture:
    frame:
    anim: [],  // string, or array of string

    reserve: 0,
    advance: 0
});
```

- Parameters of EmitterOp : Number, Random Array, Custom Callback, Stepped start/end, Eased start/end, min/max, Random object, Custom onEmit onUpdate, Interpolation
  - A number
  - `{min, max}` : Pick a random value between min and max
  - `{min, max, int}`
  - `{start, end}` : Pick values incremented continuously across a range. (`ease`=`'Linear'`)
    - `{start, end, ease}`
    - `{start, end, ease, easeParams}`
  - `{start, end, steps}` : Pick values incremented by steps across a range.
  - `{start, end, steps, yoyo: true}`
  - `{start, end, random}`
    - `random`: `true` or `false`
  - `{random: [start, end]}` : Pick a random integer between start and end.
  - `[a, b, c, d]` : Pick a random number from an array.
  - `{ values: [ a, b, c, d ], interpolation: 'catmull', ease: 'linear' }` : Interpolation (`linear`, `bezier`, `catmull`) in values array.
  - `function(particle, key) { return value; }` : Called when the particle is emitted.
  - `{onEmit, onUpdate}` : Get return value from a function invoking.

    ```javascript
    {
        onEmit: function(particle, key) {
            return value;
        },
        onUpdate: function(particle, key, t, value) {
            return value;
        }
    }
    ```

- `speed` : The speed of each particle, in pixels per second, in the direction of its `angle`. Giving `speedX` or `speedY` instead sets `radial` to `false`, and `angle` is then ignored.
- `angle` : The direction each particle is emitted in, in degrees. 0 is right, 90 is down and 270 is up.
- `lifespan`, `delay`, `hold`, `duration`, `frequency` and `advance` are in ms.
- `tint` : The tint of each particle. WebGL only. To change color over a particle's life, use `color`, not `tint` with `start` and `end`.
- `color` : An array of colors each particle moves through over its life. WebGL only. If set, it overrides `tint`.

    ```javascript
    color: [ 0xffffff, 0xffd040, 0xff6020, 0x402020 ]
    ```

- `tintMode` : How the tint is mixed with the texture, for every particle. One of the `Phaser.TintModes`, such as `Phaser.TintModes.FILL`. The default is `Phaser.TintModes.MULTIPLY`. WebGL only. It replaced the `tintFill` property of Phaser 3.
- `active` : Whether this emitter updates itself and its particles.
  - `false` : Equal to pause.
- `advance` : If you wish to *fast forward* the emitter in time, set this value to a number representing the amount of ms the emitter should advance.
- `blendMode` : See [blend mode](../display.md#blend-mode)
- `colorEase` : The string-based name of the Easing function to use if you have enabled Particle color interpolation via the `color` property, otherwise has no effect.
- `deathCallback`, `deathCallbackScope`

    ```javascript
    function(particle) {

    }
    ```

- `emitCallback`, `emitCallbackScope`

    ```javascript
    function(particle, emitter) {

    }
    ```

- `duration` : Limit the emitter to emit particles for a maximum of `duration` ms.
  - `0` : Forever, default behavior.
- `follow` : A Game Object, or any object with `x` and `y` properties, whose position is used as the particle origin.
- `followOffset` : The offset of the particle origin from the follow target.
- `frequency`
  - `0` : One particle flow cycle for each logic update (the maximum flow frequency). This is the default, so `0` doesn't mean never: use `emitting: false` for an emitter which waits.
  - `> 0` : The time interval between particle flow cycles in ms.
  - `-1` : Exploding emitter.
- `delay` : The number of ms a new particle waits, visible and still, before it starts to move and age.
- `hold` : Frozen or 'held in place' after it has finished its lifespan for a set number of ms
- `gravityX`, `gravityY` : The acceleration applied to every particle, in pixels per second squared.
- `maxAliveParticles` : The most particles which can be alive at once.
  - `0` : Unlimited.
- `maxParticles` : The most particles this emitter ever creates, alive and dead. Once it has created this many, it emits no more.
  - `0` : Unlimited.
  - To limit how many are on screen at once, use `maxAliveParticles`.
- `frame` : One or more texture frames, or a configuration object.
  - String or number value
  - Array of string or number value
  - Configuration object :

    ```javascript
    {
        frames: [],
        cycle: false,
        quantity: 1
    }
    ```

    - `cycle` : `true` gives the frames to the particles in order. `false`, the default, picks one at random.
    - `quantity` : With `cycle`, how many particles in a row get each frame.

- `anim` : The animation each particle plays.
  - String
  - Array of string
  - Configuration object :

    ```javascript
    {
        anims: [],  // Array of string
        cycle: false,
        quantity: 1
    }
    ```

- `particleBringToTop` :
  - `true` : Newly emitted particles are added to the top of the particle list, i.e. rendered above those already alive. Default behavior.
- `sortCallback` : The callback used to sort the particles.
- `sortProperty` : Optionally sort the particles before they render based on this property. The property must exist on the `Particle` class, such as `y`, `lifeT`, `scaleX`, etc.
- `sortOrderAsc` : When `sortProperty` is defined this controls the sorting order, either ascending or descending.
- `stopAfter` : The Particle Emitter will stop emitting particles once this total has been reached. It will then enter a 'stopped' state, firing the `STOP` event.
- `radial` : A radial emitter will emit particles in all directions between angle min and max. The default is `true`.
- `emitting` : Controls if the emitter is currently emitting a particle flow (when frequency >= 0).
  Already alive particles will continue to update until they expire.
  - `false` : Equal to stop
- `timeScale` : The time rate applied to active particles, affecting lifespan, movement, and tweens. Values larger than 1 are faster than normal.
- `trackVisible` : Whether the emitter's `visible` state will track the follow target's visibility state.
- `emitZone` :
  - [Emit zone](#emit-zone)

    ```javascript
    {
        type: 'random',
        source: geom,
    }
    ```

  - [Emit edge](#add-emit-edge)

    ```javascript
    {
        type: 'edge',
        source: curve,

        quantity: 1,
        stepRate: 0,
        yoyo: false,
        seamless: true
    }
    ```

- [`deathZone`](#death-zone)

    ```javascript
    {
        type: 'onEnter', // 'onEnter', or 'onLeave'
        source: geom
    }
    ```

- `bounds` : `{x, y, w, h}`, or `{x, y, width, height}`, or [Rectangle](../geometry.md#rectangle).
- `collideLeft`, `collideRight`, `collideTop`, `collideBottom` : Whether particles interact with the left/right/top/bottom edge of the bounds.
- `name`
- [`particleClass`](#custom-particle-class)

## Control

- Start

    ```javascript
    emitter.start();
    // emitter.start(advance, duration);
    ```

  - `advance` : Advance this number of ms in time through the emitter.
  - `duration` : Limit this emitter to only emit particles for the given number of ms. Setting this parameter will override any duration already set in the Emitter configuration object.
- Stop

    ```javascript
    emitter.stop();
    // emitter.stop(kill);
    ```

  - `kill` :
    - `true` : Kill all particles immediately
    - `false` : Leave them to die after their lifespan expires. Default behavior.
- Pause

    ```javascript
    emitter.pause();  // set `active` to false
    ```

- Resume

    ```javascript
    emitter.resume();  // set `active` to true
    ```

- Starts (or restarts) a particle flow.

    ```javascript
    emitter.flow(frequency, count, stopAfter);
    ```

  - `frequency` :
    - `>= 0` : The time interval of each flow cycle, in ms
    - `-1` : Explosion mode.
  - `count` : The number of particles to emit at each flow cycle.
  - `stopAfter` : Stop this emitter from firing any more particles once this value is reached.
    - Setting this parameter will override any `stopAfter` value already set in the Emitter configuration object.
    - `0` : Unlimited
- Explode : Puts the emitter in explode mode (`frequency` = `-1`), stopping any current particle flow, and emits several particles all at once.

    ```javascript
    emitter.explode();
    // emitter.explode(count, x, y);
    ```

  - `count` : The number of Particles to emit.
  - `x`, `y` : The x, y coordinate to emit the Particles from, relative to the emitter.

    An emitter for bursts is best made idle, at 0, 0, and then fired at world positions:

    ```javascript
    const sparks = this.add.particles(0, 0, 'flares', {
        frame: 'white',
        emitting: false,
        speed: { min: 100, max: 300 },
        lifespan: 800,
        scale: { start: 0.8, end: 0 }
    });

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer) =>
    {
        sparks.explode(30, pointer.worldX, pointer.worldY);
    });
    ```

    Keep one emitter and call `explode` each time, rather than making a new emitter for every burst.
- Emit : Emits particles at the given position. If no position is given, it will emit from this Emitters current location.

    ```javascript
    emitter.emitParticleAt();
    // emitter.emitParticleAt(x, y, count);
    ```

    or

    ```javascript
    emitter.emitParticle(count, x, y);
    ```

  - `count` : The number of Particles to emit.
  - `x`, `y` : The x, y coordinate to emit the Particles from, relative to the emitter.
- Fast forward

    ```javascript
    emitter.fastForward(time, delta);
    ```

  - `time` : The number of ms to advance the Particle Emitter by.
  - `delta` : The amount of delta to use for each step. Defaults to `1000 / 60`.
- Kill all alive particles

    ```javascript
    emitter.killAll()
    ```

## Change the config

- Replace the config. The emitter is reset to the new one.

    ```javascript
    emitter.setConfig(config);
    ```

- Merge new properties into the current config.

    ```javascript
    emitter.updateConfig(config);
    ```

For one value, the setters and properties under [Particle](#particle) and [Emitter](#emitter) are quicker.

The emit zones, death zones and bounds in a config replace those made by an earlier config. Those you added with `addEmitZone`, `addDeathZone` and `addParticleBounds` are kept. `updateConfig` only sets them again if the config you give it has them, and only fast-forwards the emitter if it has `advance`.

> **Note**
>
> Before Phaser 4.3, both methods added the zones and bounds of a config to those the emitter already had, so each call to `updateConfig` added them again.

## Follow target

A following emitter emits from the position of its target, plus the offset. That position is used in the emitter's own space, so leave the emitter at 0, 0.

```javascript
const trail = this.add.particles(0, 0, 'flares', {
    frame: 'blue',
    speed: 20,
    lifespan: 600,
    scale: { start: 0.5, end: 0 }
});

trail.startFollow(ship);
```

- Start

    ```javascript
    emitter.startFollow(target);
    // emitter.startFollow(target, offsetX, offsetY, trackVisible);
    ```

  - `target` : The Game Object to follow, or any object with `x` and `y` properties.
  - `offsetX`, `offsetY` : Horizontal/vertical offset of the particle origin from the Game Object.
  - `trackVisible` : Whether the emitter's visible state will track the target's visible state. Default value is `false`.
- Stop

    ```javascript
    emitter.stopFollow();
    ```

## Frame

```javascript
emitter.setEmitterFrame(frames);
// emitter.setEmitterFrame(frames, pickRandom, quantity);
```

- `frames` : One or more texture frames, or a configuration object.
  - String or number value
  - Array of string or number value
  - Configuration object :

    ```javascript
    {
        frames: [],
        cycle: false,
        quantity: 1
    }
    ```

- `pickRandom` :
  - `true` : Whether frames should be assigned at random from `frames`. Default behavior.
- `quantity` : The number of consecutive particles that will receive each frame. Default value is `1`.

## Animation

```javascript
emitter.setAnim(anims);
// emitter.setAnim(anims, pickRandom, quantity);
```

- `anims` : One or more animations, or a configuration object.
  - String
  - Array of string
  - Configuration object :

    ```javascript
    {
        anims: [],
        cycle: false,
        quantity: 1
    }
    ```

    - `anims` : One or more animations names, or Play Animation Config objects.
      - String
      - Array of string
      - [Animation config](../animations.md#add-animation)
      - Array of [Animation config](../animations.md#add-animation)
- `pickRandom` :
  - `true` : Whether frames should be assigned at random from `frames`. Default behavior.
- `quantity` : The number of consecutive particles that will receive each frame. Default value is `1`.

## Particle

- Speed

    ```javascript
    emitter.setParticleSpeed(x, y);
    ```

    or

    ```javascript
    emitter.speedX = x;
    emitter.speedY = y;
    ```

  - `setParticleSpeed` also turns radial mode on, so the particles move in the direction of their angle. Call `emitter.setRadial(false)` to have `speedX` and `speedY` used as they are.
- Bounce

    ```javascript
    emitter.bounce = value;
    ```

  - `0` : No bounce
  - `1` : Full rebound
- Max velocity

    ```javascript
    emitter.maxVelocityX = x;
    emitter.maxVelocityY = y;
    ```

- Gravity

    ```javascript
    emitter.setParticleGravity(x, y);
    ```

    or

    ```javascript
    emitter.gravityX = x;
    emitter.gravityY = y;
    ```

- Acceleration

    ```javascript
    emitter.accelerationX = x;
    emitter.accelerationY = y;
    ```

- Lifespan : Sets the lifespan of newly emitted particles in milliseconds.

    ```javascript
    emitter.setParticleLifespan(time);
    ```

    or

    ```javascript
    emitter.lifespan = time
    ```

- The number of milliseconds to wait after emission before the particles start updating.

    ```javascript
    emitter.delay = time;
    ```

- The number of milliseconds to wait after a particle has finished its life before it will be removed.

    ```javascript
    emitter.hold = time;
    ```

- Tint

    ```javascript
    emitter.setParticleTint(tint);
    ```

    or

    ```javascript
    emitter.particleTint = tint;
    ```

  - WebGL only
- Tint mode

    ```javascript
    emitter.tintMode = Phaser.TintModes.FILL;
    ```

  - One of `Phaser.TintModes`. `FILL` draws each particle as a solid shape of its tint. It applies to every particle of the emitter.
  - WebGL only
- Color

    ```javascript
    emitter.particleColor = color;   // WebGL only.
    emitter.colorEase = easeName;
    ```

  - WebGL only
- Alpha

    ```javascript
    emitter.setParticleAlpha(alpha);
    ```

    or

    ```javascript
    emitter.particleAlpha = alpha;
    ```

  - `emitter.setAlpha(alpha)` is a different thing: it sets the alpha of the emitter as a whole, which each particle's alpha is multiplied by.
- Scale : Sets the vertical and horizontal scale of the emitted particles.

    ```javascript
    emitter.setParticleScale(x, y);
    ```

    or

    ```javascript
    emitter.particleScaleX = x;
    emitter.particleScaleY = y;
    ```

  - `emitter.setScale(x, y)` is a different thing: it scales the emitter as a whole, so the positions of its particles too.

- Position

    ```javascript
    emitter.particleX = x;
    emitter.particleY = y;
    ```

- Position to move toward

    ```javascript
    emitter.moveToX = x;
    emitter.moveToY = y;
    ```

- The angle at which the particles are emitted.

    ```javascript
    emitter.particleAngle = angle;  // degrees
    ```

- The rotation (or angle) of each particle when it is emitted.

    ```javascript
    emitter.particleRotate = rotation; // degrees
    ```

- The number of particles that are emitted each time an emission occurs

    ```javascript
    emitter.quantity = quantity;
    ```

- The most particles this emitter ever creates, alive and dead

    ```javascript
    const count = emitter.maxParticles;
    ```

  - Whether this emitter is at its limit

    ```javascript
    const atLimit = emitter.atLimit();
    ```

- Alive (active) particles
  - Amount of alive particles

    ```javascript
    const count = emitter.getAliveParticleCount();
    ```

    or

    ```javascript
    const count = emitter.alive.length;
    ```

  - Add callback for newly emitted particle

      ```javascript
      const callback = function(particle, emitter) { /* ... */ }
      emitter.onParticleEmit(callback, context);
      ```

    - Clear callback

      ```javascript
      emitter.onParticleEmit();
      ```

  - For each alive particle

    ```javascript
    const callback = function(particle, emitter) { /* ... */ }
    emitter.forEachAlive(callback, context);
    ```

- Dead (inactive) particles
  - Amount of dead particles

    ```javascript
    const count = emitter.getDeadParticleCount();
    ```

    or

    ```javascript
    const count = emitter.dead.length;
    ```

  - Add callback for each particle death

    ```javascript
    const callback = function(particle) { /* ... */ }
    emitter.onParticleDeath(callback, context);
    ```

    All the particles which die in one frame are removed from `emitter.alive` before the callback is called for the first of them.

    - Clear callback

      ```javascript
      emitter.onParticleDeath();
      ```

  - For each dead particle

    ```javascript
    const callback = function(particle, emitter) { /* ... */ }
    emitter.forEachDead(callback, context);
    ```

  - Add dead particles into pool

    ```javascript
    emitter.reserve(count);
    ```

- Total (alive + dead) number of particles.

    ```javascript
    const count = emitter.getParticleCount();
    ```

- Active particles overlaps with a Rectangle Geometry object or an Arcade Physics Body.

    ```javascript
    const particles = emitter.overlap(target);
    ```

  - `target` :
    - A [Rectangle](../geometry.md#rectangle).
    - Arcade Physics Body.
  - `particles` : An array of Particles that overlap with the given target
- Gets a bounds Rectangle calculated from the bounds of all currently active Particles

    ```javascript
    emitter.getBounds(padding, advance, delta, output);
    ```

  - `padding` : The amount of padding, in pixels, to add to the bounds Rectangle.
  - `advance`, `delta` : *Fast forward* in time to try and allow the bounds to be more accurate.
  - `output` : The [Rectangle](../geometry.md#rectangle) to store the results in.
- Gets the bounds of this particle as a Geometry Rectangle

    ```javascript
    particle.getBounds();
    ```

### Render order

By default the particles aren't sorted: new particles are drawn on top of old ones, or beneath them if `particleBringToTop` is `false`.

- Sort by property

    ```javascript
    emitter.setSortProperty(property, ascending);
    ```

  - `property` : The property on the `Particle` class to sort by, such as `'y'`.
  - `ascending` : Should the particles be sorted in ascending or descending order? Default value is `true`.
- Sort by callback

    ```javascript
    const callback = function(particleA, particleB) {
        return particleA.y - particleB.y;
    }
    emitter.setSortCallback(callback);
    ```

  - The callback works as the compare function of `Array.sort` does.
  - Call `emitter.setSortCallback()` with no arguments to go back to the sort property, or to no sorting if there isn't one.

Both methods were fixed in Phaser 4.3. Before, `setSortProperty` sorted in descending order unless you passed `true`, and `setSortCallback` ignored its callback.

### Skip drawing off screen

Set `viewBounds` to a Rectangle, in world space, which holds all the particles of the emitter. The emitter is then only drawn when the Camera can see part of that Rectangle:

```javascript
emitter.viewBounds = new Phaser.Geom.Rectangle(0, 0, 800, 600);
```

## Emitter

- Frequency

    ```javascript
    emitter.setFrequency(frequency);
    // emitter.setFrequency(frequency, quantity);
    ```

  - `frequency` :
    - `>= 0` : The time interval of each flow cycle, in ms
    - `-1` : Explosion mode.
  - `quantity` : The number of particles to release at each flow cycle or explosion.
- Quantity

    ```javascript
    emitter.setQuantity(quantity);
    ```

  - `quantity` : The number of particles to release at each flow cycle or explosion.

## Zone

An emit zone sets where particles are born. A death zone kills the particles which enter it, or leave it.

## Emit zone

The position a zone gives is added to the `x` and `y` of the emitter config, so an emit zone is relative to the emitter. An emitter can have several emit zones, but only one of them is active at a time.

### Add emit zone

A random zone puts each particle at a random position inside its source.

```javascript
const zones = emitter.addEmitZone({
    type: 'random',
    source: new Phaser.Geom.Circle(0, 0, 100)
});

const zone = zones[0];
```

`addEmitZone` takes one config, or an array of them, and returns an array of the zones it made. You can also set the zones in the emitter config, with `emitZone`.

- `source` : A [Circle](../geometry.md#circle), [Ellipse](../geometry.md#ellipse), [Line](../geometry.md#line), [Rectangle](../geometry.md#rectangle), [Triangle](../geometry.md#triangle), or a [Path or Curve](../math.md#path). Any object with a `getRandomPoint(point)` method will do. A Polygon has no such method, so it can't be the source of a random zone.
  - Custom zone

    ```javascript
    {
        getRandomPoint: function(point) {
            // point.x = ...
            // point.y = ...
            return point;
        }
    }
    ```

### Add emit edge

An edge zone puts the particles on points along the edge of its source, one after another.

```javascript
const zones = emitter.addEmitZone({
    type: 'edge',
    source: new Phaser.Geom.Rectangle(-100, -100, 200, 200),

    quantity: 32,
    stepRate: 0,
    yoyo: false,
    seamless: true,
    total: -1
});
```

- `source` : A [Circle](../geometry.md#circle), [Ellipse](../geometry.md#ellipse), [Line](../geometry.md#line), [Polygon](../geometry.md#polygon), [Rectangle](../geometry.md#rectangle), [Triangle](../geometry.md#triangle), or a [Path or Curve](../math.md#path). Any object with a `getPoints(quantity, stepRate)` method will do.
  - Custom edge

    ```javascript
    {
        getPoints: function(quantity, stepRate) {
            // output = [point0, point1, ...];  // point: Phaser.Math.Vector2, or {x, y}
            return output;
        }
    }
    ```

- `quantity` : The number of points to place on the edge of the source. Default is `1`. Set to 0 to use `stepRate` instead.
- `stepRate` : The distance between each point. Default is `0`. When set, `quantity` should be 0.
- `yoyo` : Whether particles are placed from start to end and then end to start. Default is `false`.
- `seamless` : Whether one endpoint will be removed if it's identical to the other. Default is `true`.
- `total` : The number of particles this zone emits before the emitter moves on to its next emit zone. Default is `-1`, which means the emitter stays on this zone.

> **Note**
>
> Every geometry shape, a Curve and a Path take either `quantity` or `stepRate`.

### Set emit zone

The first emit zone you add is the active one. `setEmitZone` makes another of the emitter's zones the active one. It doesn't add a zone.

```javascript
emitter.setEmitZone(zone);
```

- `zone` : The emit zone to set as the active zone.
  - A zone object
  - A number as index

To have the emitter move from one zone to the next by itself, give each zone a `total`. A random zone has no `total` in its config, so set it on the zone.

```javascript
const zones = emitter.addEmitZone([
    { type: 'edge', source: new Phaser.Geom.Circle(0, 0, 100), quantity: 32, total: 32 },
    { type: 'random', source: new Phaser.Geom.Rectangle(-50, -50, 100, 100) }
]);

zones[1].total = 16;
```

### Zone source

- Get

    ```javascript
    // const zone = emitter.emitZones[i];
    const source = zone.source;
    ```

- (Edge type only) Work out the points again, after you change the source

    ```javascript
    zone.updateSource();
    ```

- (Edge type only) Set another source, and work out its points

    ```javascript
    zone.changeSource(curve);
    ```

### Remove emit zone

```javascript
emitter.removeEmitZone(zone);
```

### Clear emit zone

```javascript
emitter.clearEmitZones();
```

## Death zone

A death zone kills each particle which enters its source, or each particle which leaves it.

```javascript
const zones = emitter.addDeathZone({
    type: 'onEnter',
    source: new Phaser.Geom.Rectangle(0, 500, 800, 100)
});

const zone = zones[0];
```

`addDeathZone` takes one config, or an array of them, and returns an array of the zones it made. You can also set the zones in the emitter config, with `deathZone`.

Unlike an emit zone, a death zone is in world space. It doesn't move with the emitter.

- `type` : `'onEnter'` or `'onLeave'`. Default is `'onEnter'`.
- `source` : A [Circle](../geometry.md#circle), [Ellipse](../geometry.md#ellipse), [Rectangle](../geometry.md#rectangle), [Triangle](../geometry.md#triangle) or [Polygon](../geometry.md#polygon). Any object with a `contains(x, y)` method will do.
  - Custom `source` :

    ```javascript
    {
        contains: function (x, y) {
            // ...
            return bool;
        }
    }
    ```

### Remove death zone

```javascript
emitter.removeDeathZone(zone);
```

### Clear death zone

```javascript
emitter.clearDeathZones();
```

## Events

The event names are in `Phaser.GameObjects.Particles.Events`.

- The emitter starts to emit particles.

    ```javascript
    emitter.on(Phaser.GameObjects.Particles.Events.START, (emitter) => {

    });
    ```

- The emitter explodes a set of particles.

    ```javascript
    emitter.on(Phaser.GameObjects.Particles.Events.EXPLODE, (emitter, particle) => {
        // particle : The last particle of the set, or undefined if the emitter is at its limit
    });
    ```

- A death zone kills a particle.

    ```javascript
    emitter.on(Phaser.GameObjects.Particles.Events.DEATH_ZONE, (emitter, particle, zone) => {

    });
    ```

- The emitter stops emitting.

    ```javascript
    emitter.on(Phaser.GameObjects.Particles.Events.STOP, (emitter) => {

    });
    ```

  - You called the `stop` method.
  - The time set by `duration` ran out.
  - The number of particles set by `stopAfter` was reached.
- The emitter has stopped, and its last particle has died.

    ```javascript
    emitter.on(Phaser.GameObjects.Particles.Events.COMPLETE, (emitter) => {

    });
    ```

> **Note**
>
> The complete event only fires once the emitter has stopped emitting. An emitter you only use for `explode` must have `emitting: false` in its config, or the event never fires.

## Bounds

Particles bounce off the edges of a bounds rectangle. The rectangle is in world space, and doesn't move with the emitter. The `bounce` of the emitter config sets how much speed a particle keeps when it hits an edge, from 0 to 1.

```javascript
const emitter = this.add.particles(400, 100, 'flares', {
    speed: 200,
    gravityY: 300,
    bounce: 0.6,
    lifespan: 4000
});

const bounds = emitter.addParticleBounds(100, 50, 600, 500);
```

Emit the particles inside the bounds. A particle born outside them is moved to the nearest edge.

- Add bounds

    ```javascript
    const bounds = emitter.addParticleBounds(x, y, width, height);
    // const bounds = emitter.addParticleBounds(x, y, width, height, collideLeft, collideRight, collideTop, collideBottom);
    ```

    or

    ```javascript
    const bounds = emitter.addParticleBounds(rect);
    ```

  - `x, y, width, height`, `{x, y, width, height}`, or `{x, y, w, h}`, or [Rectangle](../geometry.md#rectangle) : Bounds
  - `collideLeft`, `collideRight`, `collideTop`, `collideBottom` : Whether particles interact with the left/right/top/bottom edge of the bounds. Default is `true` for each. When you pass an object as the bounds, set these on the bounds this method returns.
- Collide edges

    ```javascript
    bounds.collideLeft = enabled;
    bounds.collideRight = enabled;
    bounds.collideTop = enabled;
    bounds.collideBottom = enabled;
    ```

- Bound rectangle

    ```javascript
    const rect = bounds.bounds;
    ```

  - `rect` : [Rectangle](../geometry.md#rectangle)

- Turn the bounds off, or remove them

    ```javascript
    bounds.active = false;
    emitter.removeParticleProcessor(bounds);
    ```

## Gravity well

A gravity well pulls the particles toward a point, or pushes them away from it when its `power` is negative. Its position is relative to the emitter, as the particles are.

```javascript
const emitter = this.add.particles(400, 300, 'flares', {
    x: { min: -300, max: 300 },
    y: -250,
    speedY: 100,
    lifespan: 4000
});

const well = emitter.createGravityWell({
    x: 0,
    y: 0,
    power: 4,
    epsilon: 100,
    gravity: 50
});
```

- Create a gravity well

    ```javascript
    const well = emitter.createGravityWell({
        // x: 0,
        // y: 0,
        // power: 0,
        // epsilon: 100,
        // gravity: 50
    });
    ```

  - `x`, `y` : The position of the well, relative to the emitter.
  - `power` : The strength of the pull. Default is `0`, which does nothing, so set it.
  - `epsilon` : The least distance used to work out the force. A particle closer than this is pulled as if it were this far away. Default is `100`.
  - `gravity` : The force of the well, which `power` is multiplied by. Default is `50`.
- Enable
  - Active

       ```javascript
       well.active = true;
       ```

  - Inactive

       ```javascript
       well.active = false;
       ```

- Position

    ```javascript
    well.x = x;
    well.y = y;
    ```

- Gravity

    ```javascript
    well.gravity = value;
    ```

- Power

    ```javascript
    well.power = value;
    ```

## Custom Particle Processor

A particle processor is called once for each living particle, on every update. Gravity wells and bounds are particle processors.

- Declare Particle Processor class

    ```javascript
    class Wind extends Phaser.GameObjects.Particles.ParticleProcessor {
        constructor(x, y, strength) {
            super(x, y, true);

            this.strength = strength;
        }

        update(particle, delta, step, t) {
            // particle : The Particle to update.
            // delta : The delta time in ms.
            // step : The delta value divided by 1000.
            // t : The current normalized lifetime of the particle, between 0 (birth) and 1 (death).

            particle.velocityX += this.strength * step;
        }
    }
    ```

  - `super(x, y, active)` : The position of the processor, and whether it is active. A processor which isn't active is skipped.
  - Override `update` method
- Add to emitter

    ```javascript
    const wind = emitter.addParticleProcessor(new Wind(0, 0, 200));
    ```

- Remove from emitter

    ```javascript
    emitter.removeParticleProcessor(wind);
    ```

A processor belongs to one emitter. Adding it to another emitter removes it from the first.

## Custom particle class

Extend `Particle`, and pass your class as the `particleClass` of the emitter config. `update` returns `true` when the particle has died, so return what `super.update` gives you.

```javascript
class MyParticle extends Phaser.GameObjects.Particles.Particle {
    constructor (emitter) {
        super(emitter);
        /* ... */
    }

    update (delta, step, processors) {
        const dead = super.update(delta, step, processors);
        /* ... */
        return dead;
    }
}

const emitter = this.add.particles(400, 300, 'flares', {
    particleClass: MyParticle,
    speed: 100
});
```

## Lighting

An emitter can be lit by the lights of the Scene. See [Light](light.md). WebGL only.

```javascript
this.lights.enable();

emitter.setLighting(true);
```

## Other properties

See [game object](../gameobjects.md)

## Create mask

Mask an emitter with the Mask filter. `setMask` only works in the Canvas renderer.

```javascript
const shape = this.make.graphics({ add: false });

shape.fillCircle(400, 300, 200);

emitter.enableFilters();
emitter.filters.external.addMask(shape);
```

An external mask is in world space, seen through the Camera, so the circle above is at 400, 300 in the world.

See [mask](../display.md#masks)

## Shader effects

An emitter takes [filters](../fx.md), as every Game Object does. Call `enableFilters` first. A filter is drawn over the whole emitter, not each particle. WebGL only.

```javascript
emitter.enableFilters();
emitter.filters.internal.addBlur();
```

## Tutorials

- [Weak Points](https://phaser.io/tutorials/game-mechanics/weak-points): bursts a different set of sparks for a hit on armor and a hit on the core of a boss
- [Ship Customisation & Loadouts](https://phaser.io/tutorials/game-mechanics/customisation): changes the exhaust of a ship with `setConfig` when the engine is swapped
- [Cosmetic Unlocks](https://phaser.io/tutorials/game-mechanics/cosmetic-unlocks): turns a sparkle aura on and off with `emitting`, so the last sparkles fade out

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
