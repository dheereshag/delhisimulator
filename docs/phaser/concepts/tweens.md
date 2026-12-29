# Tweens

[Original](https://phaser.io/oss/docs/phaser/concepts/tweens) · [Guide](../README.md)

A tween changes the value of a property of an object over a period of time. You can tween the position of a Sprite from one coordinate to another, or tween the alpha of a Game Object from 1 to 0, so that it fades out. Tweens are created by the Tween Manager. Each Scene has its own, which you reach as `this.tweens`.

Tweens are most often used on Game Objects, but they can change any object. You can tween the volume of a sound, the scroll of a Camera, or a property of a plain JavaScript object, such as one which holds the score of a player.

A tween can repeat, yoyo, change several objects and several properties at once, each with its own values, and have delays, interpolation and easing. Tweens can be chained together, so that one starts when another finishes.

## Basic usage

### Creating a tween

```js
const tween = this.tweens.add({
    targets: gameObject,
    x: 1,
    // x: '+=1',
    // x: '-=1',
    // x: '*=1',
    // x: '/=1',
    // x: 'random(0.25, 0.75)',
    // x: 'int(10, 100)',
    // x: [100, 300, 200, 600],
    // x: { from: 0, to: 1 },
    // x: { start: 0, to: 1 },
    // x: { start: value0, from: value1, to: value2 },
    // x: {
    //      getActive: function (target, key, value, targetIndex, totalTargets, tween) { return newValue; },
    //      getStart: function (target, key, value, targetIndex, totalTargets, tween) { return newValue; },
    //      getEnd: function (target, key, value, targetIndex, totalTargets, tween) { return newValue; }
    // },
    ease: 'Linear',       // 'Cubic', 'Elastic', 'Bounce', 'Back'
    duration: 1000,
    repeat: 0,            // -1: infinity
    yoyo: false,

    // interpolation: null,
});
```

`this.tweens.add` creates the tween, adds it to the Tween Manager and starts it. `this.add.tween(config)` does the same.

- `key: value2` : Tween to `value2`.
- `key: '+=deltaValue'` : Tween to current value + deltaValue
    - Support these expressions : `key: '+=deltaValue'`, `key: '-=deltaValue'`, `key: '*=deltaValue'`, `key: '/=deltaValue'`
- `key: 'random(10, 100)'` : Tween to a random float value.
- `key: 'int(10, 100)'` : Tween to a random int value.
- `key: [100, 300, 200, 600]` : Tween from the first value to the last. Set `interpolation` to pass through the values in between.
- `key: { from: value1, to: value2 }` : Set the property to `value1` when the tween starts, after any delay, then tween to `value2`.
   - `value1`, `value2` : A number, string, or callback(`function(target, key, value, targetIndex, totalTargets, tween)  { return newValue; }`)
- `key: { start: value0, to: value2 }` : Set the property to `value0` immediately, then tween to `value2`.
    - `value0`, `value2` : A number, string, or callback(`function(target, key, value, targetIndex, totalTargets, tween)  { return newValue; }`)
- `key: { start: value0, from: value1, to: value2 }` : Set the property to `value0` immediately, then set it to `value1` when the tween starts, after any delay, then tween to `value2`.
    - `value0`, `value1`, `value2` : A number, string, or callback(`function(target, key, value, targetIndex, totalTargets, tween)  { return newValue; }`)
- `key: function(target, key, value, targetIndex, totalTargets, tween)  { return newValue; }`
    - `target` : The tween target.
    - `key` : The target property.
    - `value` : The current value of the target property.
    - `targetIndex` : The index of the target within the Tween.
    - `totalTargets` : The total number of targets in this Tween.
    - `tween` : The Tween that invoked this callback.
- `key: { getActive:callback, getStart:callback, getEnd:callback}`
    - `callback` : `function(target, key, value, targetIndex, totalTargets, tween)  { return newValue; }`

or

```js
const tween = this.tweens.add({
    targets: gameObject,
    paused: false,
    callbackScope: this,

    // callback when the tween is added to the Tween Manager
    onActive: function (tween, targets) {},
    onActiveParams: [],

    // initial delay
    delay: 0,  // function(target, key, value, targetIndex, totalTargets, tween) { },

    // callback when the tween starts, after the delay
    onStart: function (tween, targets) {},
    onStartParams: [],

    // tween duration
    duration: 1000,
    ease: 'Linear',
    easeParams: null,

    onUpdate: function (tween, target, key, current, previous, param) {},
    onUpdateParams: [],

    // delay between tween and yoyo
    hold: 0,
    yoyo: false,  // true to tween backward
    flipX: false,
    flipY: false,
    onYoyo: function (tween, target, key, current, previous, param) {},
    onYoyoParams: [],

    // repeat count (-1: infinite)
    repeat: 0,
    onRepeat: function (tween, target, key, current, previous, param) {},
    onRepeatParams: [],
    // delay to next pass
    repeatDelay: 0,

    // loop count (-1: infinite)
    loop: 0,
    onLoop: function (tween, targets) {},
    onLoopParams: [],
    // delay to next loop
    loopDelay: 0,

    // delay to onComplete callback
    completeDelay: 0,
    onComplete: function (tween, targets) {},
    onCompleteParams: [],

    onStop: function (tween, targets) {},
    onPause: function (tween, targets) {},
    onResume: function (tween, targets) {},

    // properties:
    x: '+=600',        // start from current value
    y: 500,
    // rotation: ...
    // angle: ...
    // alpha: ...
    // ...

    // or
    // props: {
    //     x: { value: '+=600', duration: 3000, ease: 'Power2' },
    //     y: { value: '500', duration: 1500, ease: 'Bounce.easeOut' }
    // },

    // or
    // props: {
    //     x: {
    //         duration: 400,
    //         yoyo: true,
    //         repeat: 8,
    //         ease: 'Sine.easeInOut',
    //         value: {
    //             getActive: function (target, key, value, targetIndex, totalTargets, tween)
    //             {
    //                 return value;
    //             },
    //             getStart: function (target, key, value, targetIndex, totalTargets, tween)
    //             {
    //                 return value + 30;
    //             },
    //             getEnd: function (target, key, value, targetIndex, totalTargets, tween)
    //             {
    //                 destX -= 30;
    //                 return destX;
    //             }
    //         }
    //     },
    //     ....
    // },

    persist: false,

    interpolation: null
});
```

- `targets` : The object the tween changes, an array of them, or a function which returns them.
- `delay` : The time the tween waits before it starts, in ms.
    - A number, for all targets
    - A function, which is called for each target. The [stagger](#stagger) method makes one.
- `duration` : The duration of the tween, in ms. The default is 1000.
- `ease` : The ease function used by the tween. The default is `'Power0'`, which is linear. See [Easing equations](#easing-equations).
- `easeParams` : An array of parameters for the ease function, if it takes any.
- `hold` : The time the tween waits at its end value before a yoyo, in ms.
- `repeat` : The number of times each property repeats. A value of 1 means it plays twice. `-1` repeats forever.
- `repeatDelay` : The time to wait before each repeat, in ms. The tween holds in the start state.
- `yoyo` : `true` to play back to the start value when it reaches the end.
- `flipX` : `true` to toggle the `flipX` of the target each time the tween yoyos or repeats.
- `flipY` : `true` to toggle the `flipY` of the target each time the tween yoyos or repeats.
- `loop` : The number of times the whole tween plays again, once every property has finished. `-1` loops forever.
- `loopDelay` : The time to wait before each loop, in ms.
- `completeDelay` : The time to wait after the tween has finished before `onComplete` is called, in ms.
- `paused` : `true` to create the tween paused. Call `tween.play()` to start it.
- `props` : The properties to tween. Use it when the name of a property is the same as one of the config keys.
- `callbackScope` : The `this` of the callbacks. The default is the tween.
- `onActive` : The tween was added to the Tween Manager.
    ```js
    function(tween, targets) { }
    ```
- `onStart` : The tween started to play, after any delay.
    ```js
    function(tween, targets) { }
    ```
- `onUpdate` : A property was updated. Called once for each property of each target, on every step.
    ```js
    function(tween, target, key, current, previous, param) { }
    ```
- `onComplete` : The tween finished. It is never called for a tween which repeats or loops forever, or one which is stopped.
    ```js
    function(tween, targets) { }
    ```
- `onYoyo` : A property started to yoyo. Called once for each property of each target.
    ```js
    function(tween, target, key, current, previous, param) { }
    ```
- `onLoop` : The tween looped.
    ```js
    function(tween, targets) { }
    ```
- `onRepeat` : A property repeated. Called once for each property of each target.
    ```js
    function(tween, target, key, current, previous, param) { }
    ```
- `onStop` : The tween was stopped, with `tween.stop()`.
    ```js
    function(tween, targets) { }
    ```
- `onPause` : The tween was paused, with `tween.pause()`.
    ```js
    function(tween, targets) { }
    ```
- `onResume` : The tween was resumed, with `tween.resume()`.
    ```js
    function(tween, targets) { }
    ```
- `onActiveParams`, `onStartParams` and so on : An array of extra arguments, which are passed to the callback after those shown.
- `persist` : `false`, the default, destroys the tween when it finishes. `true` keeps it, so that it can be played again.
- `interpolation` : The interpolation function to use if the value is an array of numbers.
    - `'linear'`, `'bezier'`, `'catmull'` (or `'catmullrom'`), or a function.

The `loop`, `loopDelay` and `completeDelay` values can also be an array of numbers, from which one is picked at random, `{ randInt: [ min, max ] }`, `{ randFloat: [ min, max ] }` or a function. The value is picked once, when the tween is created.

A `scale` property tweens both `scaleX` and `scaleY`.

> **Note**
>
> A tween will not change any property whose name begins with an **underscore**.

### Stagger

`this.tweens.stagger(value, config)` returns a function which gives each target of a tween a different value. Use it as the `delay`, so that the targets start one after another, or as the value of a property.

```js
this.tweens.add({
    targets: cards, // an array of Game Objects
    y: '+=40',
    delay: this.tweens.stagger(100) // 0, 100, 200, ...
});
```

- Each target gets `value` more than the one before it :
    - `this.tweens.stagger(value)`
- The values are spread from `startValue` to `endValue` across all of the targets :
    - `this.tweens.stagger([startValue, endValue])`
- With an ease function :
    - `this.tweens.stagger(value, {ease: 'cubic.inout'})`
    - `this.tweens.stagger([startValue, endValue], {ease: 'cubic.inout'})`
- Starting from another target. The default is the first :
    - `this.tweens.stagger(value, {from: 'last'})`
    - `this.tweens.stagger(value, {from: 'center'})`
    - `this.tweens.stagger(value, {from: index})`
    - `this.tweens.stagger([startValue, endValue], {from: 'center'})`
- With a value added to every result :
    - `this.tweens.stagger(value, {start: 500})`
- Grid mode, for targets laid out in a grid. The stagger is by the distance of each cell from the `from` cell.
    - `this.tweens.stagger(value, {grid: [gridWidth, gridHeight]})`
    - `this.tweens.stagger(value, {grid: [gridWidth, gridHeight], from: 'center'})`
    - `this.tweens.stagger(value, {grid: [gridWidth, gridHeight], from: 'center', ease: 'cubic.inout'})`
    - `this.tweens.stagger([startValue, endValue], {grid: [gridWidth, gridHeight], from: 'center'})`

A stagger has no effect on a tween with one target.

## Easing equations

- `Power0` : Linear
- `Power1` : Quadratic.Out
- `Power2` : Cubic.Out
- `Power3` : Quartic.Out
- `Power4` : Quintic.Out
- `Linear`
- `Quad` : Quadratic.Out
- `Cubic` : Cubic.Out
- `Quart` : Quartic.Out
- `Quint` : Quintic.Out
- `Sine` : Sine.Out
- `Expo` : Expo.Out
- `Circ` : Circular.Out
- `Elastic` : Elastic.Out
- `Back` : Back.Out
- `Bounce` : Bounce.Out
- `Stepped`
- `Quad.easeIn`
- `Cubic.easeIn`
- `Quart.easeIn`
- `Quint.easeIn`
- `Sine.easeIn`
- `Expo.easeIn`
- `Circ.easeIn`
- `Elastic.easeIn`
- `Back.easeIn`
- `Bounce.easeIn`
- `Quad.easeOut`
- `Cubic.easeOut`
- `Quart.easeOut`
- `Quint.easeOut`
- `Sine.easeOut`
- `Expo.easeOut`
- `Circ.easeOut`
- `Elastic.easeOut`
- `Back.easeOut`
- `Bounce.easeOut`
- `Quad.easeInOut`
- `Cubic.easeInOut`
- `Quart.easeInOut`
- `Quint.easeInOut`
- `Sine.easeInOut`
- `Expo.easeInOut`
- `Circ.easeInOut`
- `Elastic.easeInOut`
- `Back.easeInOut`
- `Bounce.easeInOut`

The short forms `'quad.in'`, `'quad.out'` and `'quad.inout'` work for each of them.

> **Warning**
>
> A name which isn't in this list, such as `'easeInOutSine'` or `'Quadratic.Out'`, gives a linear ease, with no warning.

Some eases take parameters, in `easeParams`:

- `Elastic` : `[ amplitude, period ]`. Both are 0.1 by default.
- `Back` : `[ overshoot ]`. 1.70158 by default.
- `Stepped` : `[ steps ]`. 1 by default.

```js
this.tweens.add({
    targets: gameObject,
    y: 500,
    ease: 'Back.easeOut',
    easeParams: [ 3 ]
});
```

## Controlling a tween

A tween is destroyed when it finishes. To play it again, create it with `persist: true`, or create a new tween.

### Pause / Resume task

```js
tween.pause();
```

```js
tween.resume();
```

#### Stop task

Finish the tween now, and invoke the `onComplete` callback (`'complete'` event):

```js
tween.complete();
// tween.complete(delay); // after a delay, in ms
```

Finish the tween at the end of its current loop:

```js
tween.completeAfterLoop();
// tween.completeAfterLoop(loops); // after this many more loops
```

Stop the tween where it is:

```js
tween.stop();
```

This invokes the `onStop` callback (`'stop'` event). It won't invoke the `onComplete` callback (`'complete'` event).

#### Play task

Start a tween which was created paused, or play a persisted tween again after it has finished.

```js
tween.play();
```

#### Restart task

```js
tween.restart();
```

#### Seek

```js
tween.seek(amount);
// tween.seek(amount, delta, emit);
```

- `amount` : The number of milliseconds to seek into the Tween from the beginning.
- `delta` : The size of each step when seeking through the Tween. Default value is `16.6` (1000/60)
- `emit` : While seeking, should the Tween emit any of its events or callbacks? The default is `false`.

#### Change the end value

Change the value a property is tweened to, while the tween plays.

```js
tween.updateTo(key, value);
// tween.updateTo(key, value, startToCurrent);
```

- `key` : The property, such as `'x'`.
- `value` : The new end value.
- `startToCurrent` : `true` to also set the start value to the current value. The default is `false`.

#### Remove task

Removes this Tween from the Tween Manager.

```js
tween.remove();
```

#### Destroy task

Clears the tween, so that it can be freed from memory.

```js
tween.destroy();
```

> **Note**
>
> A Tween that has been destroyed cannot ever be played or used again.

When you have finished with a persisted tween, call `remove()` and then `destroy()`. All of the tweens of a Scene are destroyed when it shuts down.

#### Get tweens

- Tweens of a target
    ```js
    const tweens = this.tweens.getTweensOf(target);
    ```
    - `target` : A target, or an array of targets.
    - `tweens` : An array of tweens.
- Is a target being tweened. It is `false` while the tween is paused.
    ```js
    const isTweening = this.tweens.isTweening(target);
    ```
- All tweens
    ```js
    const tweens = this.tweens.getTweens();
    ```

#### Destroy task of a target

```js
this.tweens.killTweensOf(target);
```

- `target` : The target to kill the tweens of. Provide an array to use multiple targets.

Two tweens which change the same property of the same target fight each other. Kill the tweens of a target before you start a new one, such as when a button grows on pointer over and shrinks on pointer out.

Destroy every tween in the Scene:

```js
this.tweens.killAll();
```

#### Pause all tweens

```js
this.tweens.pauseAll();
```

```js
this.tweens.resumeAll();
```

#### Time-scale

```js
tween.setTimeScale(v);
// tween.timeScale = timescale;
```

```js
const timeScale = tween.getTimeScale();
// const timeScale = tween.timeScale;
```

##### Global time-scale

The time scale of every tween in the Scene. A tween plays at its own time scale multiplied by this one.

```js
const timeScale = this.tweens.timeScale;
```

```js
this.tweens.timeScale = timescale;
```

> **Note**
>
> The Tween Manager keeps its own time. The time scale and paused state of the Scene's clock, `this.time`, don't change the tweens. Use `this.tweens.timeScale` and `this.tweens.pauseAll()`. Tweens don't run while their Scene is paused or asleep.

#### Events

The constants are in `Phaser.Tweens.Events`.

- Tween becomes active within the Tween Manager.
    ```js
    tween.on(Phaser.Tweens.Events.TWEEN_ACTIVE, function(tween, targets){

    }, scope);
    ```
- A tween starts, after any delay.
    ```js
    tween.on(Phaser.Tweens.Events.TWEEN_START, function(tween, targets){

    }, scope);
    ```
- A tween property updates.
    ```js
    tween.on(Phaser.Tweens.Events.TWEEN_UPDATE, function(tween, key, target, current, previous){

    }, scope);
    ```
    - `tween` : A reference to the Tween instance that emitted the event.
    - `key` : The property that was updated, i.e. `x` or `scale`.
    - `target` : The target object that was updated. Usually a Game Object, but can be of any type.
    - `current` : The current value of the property that was tweened.
    - `previous` : The previous value of the property that was tweened, prior to this update.
- A tween property yoyos, after any hold.
    ```js
    tween.on(Phaser.Tweens.Events.TWEEN_YOYO, function(tween, key, target, current, previous){

    }, scope);
    ```
- A tween property repeats, after any repeat delay expires.
    ```js
    tween.on(Phaser.Tweens.Events.TWEEN_REPEAT, function(tween, key, target, current, previous){

    }, scope);
    ```
- A tween loops, after any loop delay expires.
    ```js
    tween.on(Phaser.Tweens.Events.TWEEN_LOOP, function(tween, targets){

    }, scope);
    ```
- A tween completes.
    ```js
    tween.on(Phaser.Tweens.Events.TWEEN_COMPLETE, function(tween, targets){

    }, scope);
    ```
- A tween is paused.
    ```js
    tween.on(Phaser.Tweens.Events.TWEEN_PAUSE, function(tween, targets){

    }, scope);
    ```
- A tween is resumed.
    ```js
    tween.on(Phaser.Tweens.Events.TWEEN_RESUME, function(tween, targets){

    }, scope);
    ```
- A tween is stopped.
    ```js
    tween.on(Phaser.Tweens.Events.TWEEN_STOP, function(tween, targets){

    }, scope);
    ```

The update, yoyo and repeat events get `key` before `target`. The `onUpdate`, `onYoyo` and `onRepeat` callbacks get `target` before `key`.

#### Set callbacks

```js
tween.setCallback(type, callback, params);
```

- `type` :
    - `'onActive'` : When the Tween is first created it moves to an 'active' state when added to the Tween Manager. 'Active' does not mean 'playing'.
    - `'onStart'` : When the Tween starts playing after a delayed or paused state. This will happen at the same time as `onActive` if the tween has no delay and isn't paused.
    - `'onLoop'` : When a Tween loops, if it has been set to do so. This happens _after_ the `loopDelay` expires, if set.
    - `'onComplete'` : When the Tween finishes playback fully. Never invoked if the Tween is set to repeat infinitely.
    - `'onStop'` : Invoked only if the `Tween.stop` method is called.
    - `'onPause'` : Invoked only if the `Tween.pause` method is called. Not invoked if the Tween Manager is paused.
    - `'onResume'` : Invoked only if the `Tween.resume` method is called. Not invoked if the Tween Manager is resumed.
    - `'onYoyo'` : When a property starts a yoyo. This happens _after_ the `hold` delay expires, if set.
    - `'onRepeat'` : When a property repeats playback. This happens _after_ the `repeatDelay` expires, if set.
    - `'onUpdate'` : When a property of a target is updated during playback.
- `callback` :
    - `'onRepeat'`, `'onUpdate'`, `'onYoyo'`
        ```js
        function(tween, target, key, current, previous, param) {

        }
        ```
    - `'onActive'`, `'onLoop'`, `'onPause'`, `'onResume'`, `'onComplete'`, `'onStart'`, `'onStop'`,
        ```js
        function(tween, targets, param) {

        }
        ```
- `params` : An array of extra arguments, passed to the callback after those shown.


#### State

- Is playing
    ```js
    const isPlaying = tween.isPlaying();
    ```
- Is paused
    ```js
    const isPaused = tween.isPaused();
    ```
- Has started, and is not waiting for its delay
    ```js
    const hasStarted = tween.hasStarted;
    ```
- Progress, from 0 to 1
    ```js
    const progress = tween.progress; // of this play
    const totalProgress = tween.totalProgress; // including the loops
    ```

#### Custom ease function

```js
const tween = this.tweens.add({
    targets: gameObject,
    // ...
    ease: function (t) {  // t: 0~1
        return value;     // value: 0~1
    },
    // ...
});
```

The built-in ease functions are in `Phaser.Math.Easing`, such as `Phaser.Math.Easing.Sine.InOut`.

#### Has target

```js
const hasTarget = tween.hasTarget(gameObject);
```

#### Tween value

A number tween has no target. It tweens a value which you read yourself, such as a score which counts up.

- Create tween task
    ```js
    const tween = this.tweens.addCounter({
        from: 0,
        to: 1,
        ease: 'Linear',       // 'Cubic', 'Elastic', 'Bounce', 'Back'
        duration: 1000,
        repeat: 0,            // -1: infinity
        yoyo: false,
        onUpdate(tween, target, key, current, previous, param) {
            // const value = current;
            // const value = tween.getValue();
        }
    });
    ```
    - [More config parameters...](#creating-a-tween)
- Get value
    ```js
    const value = tween.getValue();
    ```

#### Create a tween without starting it

`create` makes a tween which isn't added to the Tween Manager. Add it later with `existing`, which starts it.

```js
const tween = this.tweens.create(config);

this.tweens.existing(tween);
```

## Chain

A chain plays its tweens one after another.

### Create chain

```js
const chain = this.tweens.chain({
    targets: null,
    tweens: [
        {
            // targets: gameObject,
            alpha: 1,
            ease: 'Linear',       // 'Cubic', 'Elastic', 'Bounce', 'Back'
            duration: 1000,
            repeat: 0,            // -1: infinity
            yoyo: false
        },
        // ...
    ],

    delay: 0,
    completeDelay: 0,
    loop: 0,  // repeat: 0,
    loopDelay: 0,  // repeatDelay: 0,
    paused: false,
    persist: false,
    // callbackScope: this,
    // onComplete: function (chain) {}
});
```

`this.add.tweenchain(config)` does the same.

- `targets` : The targets of every tween in the chain which doesn't have `targets` of its own.
- `tweens` : Array of [tween config](#creating-a-tween)
- `loop` : The number of times the whole chain plays again. `-1` loops forever. `repeat` is another name for it.
- `loopDelay` : The time to wait before each loop, in ms. `repeatDelay` is another name for it.
- `persist` : `false`, the default, destroys the chain and its tweens when it finishes.
- The chain takes the `onStart`, `onLoop`, `onComplete`, `onStop`, `onPause`, `onResume` and `onActive` callbacks. They get the chain as their first argument.

The `ease`, `yoyo` and `hold` keys go on each tween, not on the chain.

### Pause / Resume chain

```js
chain.pause();
```

```js
chain.resume();
```

### Restart chain

```js
chain.restart();
```

### Add tween task

Tweens added later don't take the `targets` of the chain, so give each one its own.

```js
chain.add({
    targets: gameObject,
    alpha: 1,
    ease: 'Linear',       // 'Cubic', 'Elastic', 'Bounce', 'Back'
    duration: 1000,
    repeat: 0,            // -1: infinity
    yoyo: false
});
```

or

```js
chain.add([tweenConfig0, tweenConfig1, ...]);
```

### Remove tween task

```js
chain.removeTween(tween);
```

The tween is removed from the chain, and not destroyed. If it was playing, the chain moves on to the next tween.

> **Note**
>
> Before Phaser 4.3 this method was `chain.remove(tween)`. Now `chain.remove()` removes the whole chain from the Tween Manager, as it does for a tween.

### Has target

```js
const hasTarget = chain.hasTarget(gameObject);
```

## Flow chart

```mermaid
graph TB

Start((Start)) --> CallbackOnActive
CallbackOnActive>"Callback: onActive"] --> ActiveDelay(("delay"))
ActiveDelay --> CallbackOnStart>"Callback: onStart"]
CallbackOnStart --> DurationForward

DurationForward(("Tween forward<br>Callback: onUpdate<br>(duration)")) --> Hold["hold"]
Hold((hold)) --> IsYoyo{Is yoyo}
IsYoyo --> |Yes| CallbackOnYoyo>"Callback: onYoyo"]
CallbackOnYoyo --> DurationBackward(("Tween backward<br>Callback: onUpdate<br>(duration)"))
DurationBackward --> IsRepeat{"Repeat count > 0"}
IsYoyo --> |No| IsRepeat
IsRepeat --> |Yes| RepeatDelay(("repeatDelay"))
RepeatDelay --> CallbackOnRepeat>"Callback: onRepeat"]
CallbackOnRepeat --> DurationForward

IsRepeat --> |No| IsLoop{"Loop count > 0"}

IsLoop --> |Yes| LoopDelay(("loopDelay"))
LoopDelay --> CallbackOnLoop>"Callback: onLoop"]
CallbackOnLoop --> DurationForward

IsLoop --> |No| CompleteDelay
CompleteDelay(("completeDelay")) --> CallbackOnComplete>"Callback: onComplete"]
CallbackOnComplete --> End((End))
```

## Tween data

- `tween.data` : An array of TweenData objects, one for each property of each target.
    - `tween.data[i].key` : The property of the target to tween.
    - `tween.data[i].start`, `tween.data[i].end`, `tween.data[i].current` : The start, end and current values.

## Tutorials

- [Grid & Tile Movement](https://phaser.io/tutorials/game-mechanics/grid-tile-movement): moving a character one cell at a time, with a tween for each step
- [Lane Movement](https://phaser.io/tutorials/game-mechanics/lane-movement): snapping between fixed lanes with tweens which can be interrupted
- [Sliding Tile Puzzles](https://phaser.io/tutorials/game-mechanics/sliding-tiles): tweening tiles into the empty slot of a puzzle
- [Idle Progress](https://phaser.io/tutorials/game-mechanics/idle-progress): counting a payout up on screen with `addCounter`
- [Multiple Endings](https://phaser.io/tutorials/game-mechanics/multiple-endings): walking a hero along a branching route with a tween chain
- [Warp Zones & Progression Skips](https://phaser.io/tutorials/game-mechanics/warp-zones): chained jump and descent tweens, and a number tween for a curved path
- [Fast Travel](https://phaser.io/tutorials/game-mechanics/fast-travel): moving between map waypoints along an eased arc

## Author Credits

Content on this page includes work by:
- [RexRainbow](https://github.com/rexrainbow)
