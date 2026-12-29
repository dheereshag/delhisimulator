# Time

[Original](https://phaser.io/oss/docs/phaser/concepts/time) · [Guide](../README.md)

Every Scene has an instance of the Clock class, which you reach with `this.time`. The Clock creates Timer Events. A Timer Event calls a function after a given amount of time has passed, such as 5 seconds from now. It can also repeat, such as once every 5 seconds.

```js
class Level extends Phaser.Scene
{
    create ()
    {
        // Once, after 2 seconds
        this.time.delayedCall(2000, () => this.scene.start('GameOver'));

        // Every 1.5 seconds, until the Scene stops
        this.spawner = this.time.addEvent({
            delay: 1500,
            loop: true,
            callback: () => this.add.image(Phaser.Math.Between(50, this.scale.width - 50), 50, 'enemy')
        });
    }
}
```

Timer Events run in the update step of their Scene. They stop while the Scene is paused, they follow the time scale of the Clock, and they are destroyed when the Scene shuts down. The browser's `setTimeout` and `setInterval` do none of this, so use the Clock for game logic.

The Clock belongs to one Scene. It doesn't drive the tweens, animations or physics of that Scene. Each of those has a time scale of its own, as shown in [Slow motion](#slow-motion).

## Timer

A Timer Event calls a function when its delay runs out.

### Start timer

- Looped timer

  ```js
  const timer = this.time.addEvent({
      delay: 500, // ms
      callback: callback,
      // args: [],
      callbackScope: thisArg,
      loop: true
  });
  ```

- Repeat timer

  ```js
  const timer = this.time.addEvent({
      delay: 500, // ms
      callback: callback,
      // args: [],
      callbackScope: thisArg,
      repeat: 4
  });
  ```

  `repeat` is the number of extra times the timer fires, so `repeat: 4` calls the function 5 times. A `repeat` of `-1` is the same as `loop: true`.

- Delayed timer

  ```js
  const timer = this.time.delayedCall(delay, callback, args, callbackScope); // delay in ms
  ```

  This is `addEvent` with no repeat.

- All properties of timer

  ```js
  const timer = this.time.addEvent({
      delay: 500, // ms
      callback: callback,
      args: [],
      callbackScope: thisArg,
      loop: false,
      repeat: 0,
      startAt: 0,
      timeScale: 1,
      paused: false
  });
  ```

  - `delay` : The time between each call, in ms. The default is `0`.
  - `callback` : The function to call.
  - `args` : An array of arguments to pass to the function.
  - `callbackScope` : The `this` of the function. If you leave it out, it is the Timer Event. An arrow function keeps the `this` of the Scene.
  - `loop` : Set to `true` to repeat forever.
  - `repeat` : The number of times to repeat after the first call.
  - `startAt` : The time the timer starts with, in ms. With a `delay` of 500 and a `startAt` of 400, the first call comes after 100 ms.
  - `timeScale` : The speed of this timer. It is multiplied by the time scale of the Clock.
  - `paused` : Set to `true` to create the timer paused.

A new timer starts on the next frame. If a frame takes longer than the delay of a repeating timer, the timer calls its function more than once in that frame, so it doesn't fall behind.

> **Note**
>
> A `delay` of 0 with `repeat` above 0, or with `loop: true`, throws the error `TimerEvent infinite loop created via zero delay`.

### Reset and reuse timer

The Clock destroys a Timer Event when it finishes, which removes its callback. To use it again, call `reset` with a full config and then add it to the Clock.

```js
timer.reset({
    delay: 500, // ms
    callback: callback,
    args: [],
    callbackScope: thisArg,
    loop: false,
    repeat: 0,
    startAt: 0,
    timeScale: 1,
    paused: false
});

this.time.addEvent(timer);
```

From Phaser 4.3, `timer.isDestroyed` is `true` once the Clock has destroyed the timer, and `addEvent` logs a warning if you give it a destroyed timer without calling `reset` first.

```js
if (timer.isDestroyed)
{
    timer.reset({ delay: 500, callback: callback });
}

this.time.addEvent(timer);
```

### Pause/resume

- Pause timer

  ```js
  timer.paused = true;
  ```

- Resume timer

  ```js
  timer.paused = false;
  ```

- Is paused

  ```js
  const isPaused = timer.paused;
  ```

- Pause or resume every timer of the Scene

  ```js
  this.time.paused = true;
  this.time.paused = false;
  ```

### Stop timer

- Stop a running timer

  ```js
  timer.remove();
  ```

  The timer ends on the next update of the Clock, without calling its function. Pass `true` to call the function one last time.

  ```js
  timer.remove(true);
  ```

- Remove a timer, or an array of timers, from the Clock at once. The timer is not destroyed, so you can add it again.

  ```js
  this.time.removeEvent(timer);
  ```

- Remove every timer of the Scene

  ```js
  this.time.removeAllEvents();
  ```

### Time scale

Scale the timer using a multiplier.

- Set

  ```js
  timer.timeScale = 0.5; // half speed
  // timer.timeScale = 2; // double speed
  ```

- Get

  ```js
  const timeScale = timer.timeScale;
  ```

- Set the time scale of every timer of the Scene

  ```js
  this.time.timeScale = 0.5;
  ```

### Other properties

- Get elapsed time

  ```js
  const elapsed = timer.getElapsed(); // ms
  const elapsedSeconds = timer.getElapsedSeconds(); // sec
  // const elapsed = timer.elapsed; // ms
  ```

- Get remaining time

  ```js
  const remaining = timer.getRemaining(); // ms, until the next call
  const remainingSeconds = timer.getRemainingSeconds(); // sec
  const overall = timer.getOverallRemaining(); // ms, until the last call
  const overallSeconds = timer.getOverallRemainingSeconds(); // sec
  ```

- Get the number of repeats left

  ```js
  const repeat = timer.getRepeatCount();
  ```

- Gets the progress of the current iteration

  ```js
  const progress = timer.getProgress(); // elapsed / delay
  ```

- Gets the progress of the timer overall, factoring in repeats.

  ```js
  const progress = timer.getOverallProgress(); // totalElapsed / totalDuration
  ```

- Get delay time

  ```js
  const delay = timer.delay; // ms
  ```

  You can change `delay` while the timer runs.

### A countdown

A repeating timer and `getOverallRemainingSeconds` make a countdown.

```js
class Level extends Phaser.Scene
{
    create ()
    {
        this.label = this.add.text(16, 16, '');

        this.countdown = this.time.addEvent({
            delay: 1000,
            repeat: 59,
            callback: () =>
            {
                if (this.countdown.getRepeatCount() === 0)
                {
                    this.scene.start('GameOver');
                }
            }
        });
    }

    update ()
    {
        this.label.setText(Math.ceil(this.countdown.getOverallRemainingSeconds()));
    }
}
```

## The Clock

- The current time of the game loop, in ms

  ```js
  const now = this.time.now;
  ```

- The time at which the Scene started, in ms

  ```js
  const startTime = this.time.startTime;
  ```

- The time since the Scene started

  ```js
  const sinceStart = this.time.now - this.time.startTime;
  ```

### Delta time

The `update` method of a Scene is given the current time, and the time since the last frame, both in ms. Multiply a speed by the delta so that movement is the same at any frame rate.

```js
update (time, delta)
{
    // 200 pixels per second
    this.player.x += 200 * (delta / 1000);
}
```

### Slow motion

`this.time.timeScale` changes the speed of the Timer Events of a Scene and nothing else. To slow down a whole Scene, set the time scale of each system you use.

| System | Property | Half speed |
| --- | --- | --- |
| Timer Events | `this.time.timeScale` | `0.5` |
| Tweens | `this.tweens.timeScale` | `0.5` |
| Animations, in every Scene | `this.anims.globalTimeScale` | `0.5` |
| The animation of one Sprite | `sprite.anims.timeScale` | `0.5` |
| Arcade Physics | `this.physics.world.timeScale` | `2` |
| Matter Physics | `this.matter.world.engine.timing.timeScale` | `0.5` |
| A Timeline | `timeline.timeScale` | `0.5` |
| A Particle Emitter | `emitter.timeScale` | `0.5` |

The time scale of Arcade Physics runs the other way: `2` is half speed and `0.5` is double speed.

```js
setSpeed (scale)
{
    this.time.timeScale = scale;
    this.tweens.timeScale = scale;
    this.anims.globalTimeScale = scale;
    this.physics.world.timeScale = 1 / scale;
}
```

## Timeline

A Timeline is a way to schedule the running of callbacks, events and other actions at specific times in the future. It is a Scene level system meaning each Timeline belongs to its own Scene. You can use multiple Timelines running at the same time in the same scene.

If the Scene is paused, the Timeline will also pause. If the Scene shuts down, the Timeline is destroyed. You can also control the Timeline directly, pausing, resuming and stopping it at any time.

Create a Timeline with `this.add.timeline`. The Tween Manager has no `timeline` method.

```js
const timeline = this.add.timeline([
    {
        at: 0,
        run: () => this.title.setVisible(true)
    },
    {
        at: 1000,
        tween: { targets: this.title, alpha: 0, duration: 500 }
    },
    {
        from: 800,
        sound: 'start',
        run: () => this.scene.start('Level')
    }
]);

timeline.play();
```

### Create timeline

```js
const timeline = this.add.timeline([
    {
        // Time condition: use one of these
        at: 0,
        // in: 0,
        // from: 0,

        // Enable condition
        if (event)
        {
            // this: target parameter
            return true; // false
        },

        set: {
            key: value
        },

        tween: {
            targets: gameObject,
            alpha: 1,
            ease: 'Linear',       // 'Cubic', 'Elastic', 'Bounce', 'Back'
            duration: 1000,
            repeat: 0,            // -1: infinity
            yoyo: false
        },

        run ()
        {
            // this: target parameter
        },

        loop ()
        {
            // this: target parameter
        },

        sound: '',

        event: '',

        // target: this,

        // once: false,
        // stop: false
    },

    // ...
]);
```

- Time :
  - `at` : The time at which the event fires, in ms from the start of the Timeline. The default is `0`.
  - `in` : The time at which the event fires, in ms from the current elapsed time of the Timeline. If set, it is used in place of `at`.
  - `from` : The time at which the event fires, in ms after the event before it. If set, it is used in place of `at` and `in`.
- Enable :
  - `if` : A function, called once when the time of the event arrives. The actions run if it returns `true`. If it returns `false`, the event is skipped.
- Actions :

  - `set` : A key-value object of properties to set on the `target`. It is ignored if there is no `target`.
  - `tween` : [tween config](tweens.md#creating-a-tween)
  - `run` : A function which will be called when the Event fires.

    ```js
    function () {
        // this: target parameter
    }
    ```

  - `loop` : A function which is called when the Event fires again after the Timeline repeats. It is not called the first time through.

    ```js
    function () {
        // this: target parameter
    }
    ```

  - `sound` :

    - A string : A key from the Sound Manager to play
    - A config object for a sound to play when the Event fires.

      ```js
      {
          key: 'explode',
          config: { volume: 0.5 }
      }
      ```

      - `key` : The key of the sound to play
      - `config` : [config of playing sound](audio.md#configuration)

  - `event` : String-based event name to emit when the Event fires. The event is emitted from the Timeline instance, and the listener is given the `target`.

    ```js
    timeline.on(eventName, (target) => {});
    ```

  - `target` : The scope (`this` object) with which to invoke `if`, `run` and `loop`. If it is not set, the scope is the Timeline.

- Control
  - `once` : If set, the Event will be removed from the Timeline when it fires.
  - `stop` : If set, the Timeline will stop and enter a complete state when this Event fires, even if there are other events after it.

The Timeline always starts paused. Call `play` to start it.

### Steps of commands

For each tick, for each command which has not yet fired :

1. Test time (`at`, `in`, `from`)
1. Test enable (`if`)
1. Run actions, in this order: `set`, `loop`, `tween`, `sound`, `event`, `run`
1. Control (`once`, `stop`)

### Start

```js
timeline.play();
```

#### Restart

`play` starts from the beginning by default.

```js
timeline.play(true);
```

Pass `false` to carry on from the current time.

```js
timeline.play(false);
```

#### Start with repeat

- Repeat infinite

  ```js
  timeline.repeat().play();
  // timeline.repeat(true).play();
  // timeline.repeat(-1).play();
  ```

- Amount of times to repeat

  ```js
  timeline.repeat(amount).play();
  ```

  - `amount` : A positive number

- No repeat

  ```js
  timeline.repeat(false);
  ```

- Current loop counter

  ```js
  const loopCounter = timeline.iteration;
  ```

### Stop

```js
timeline.stop();
```

This pauses the Timeline and sets it as complete. It does not emit the `complete` event.

### Pause / Resume

```js
timeline.pause();
```

```js
timeline.resume();
```

These also pause and resume the tweens which the Timeline started.

### Time scale

```js
timeline.timeScale = 0.5; // half speed
```

This changes how fast the time of the Timeline passes. It does not change the speed of the tweens which the Timeline started.

### Reset

Resets this Timeline back to the start, including its loop counter, stops the tweens it started, and plays it.

If the Timeline had any events that were set to `once` that have already been removed,
they will **not** be present again after calling this method.

```js
timeline.reset();
```

If the Timeline isn't currently running (i.e. it's paused or complete) then
calling this method resets those states, the same as calling `timeline.play(true)` (restart).

### Add command

```js
timeline.add(config);
```

or

```js
timeline.add([config0, config1, ...]);
```

### Clear all commands

```js
timeline.clear();
```

This stops the tweens which the Timeline started, removes every command and pauses the Timeline.

### Events

- On all commands are completed

  ```js
  timeline.on(Phaser.Time.Events.COMPLETE, (timeline) => {});
  ```

  From Phaser 4.3, a Timeline completes, or repeats, once all of its commands have run and all of the tweens they started have finished. Before that, it completed as soon as its last command ran. Tweens which loop or repeat forever are not waited for.

### Other properties

- Timeline is currently playing, not paused or not complete.

  ```js
  const isPlaying = timeline.isPlaying();
  ```

- Is paused

  ```js
  const isPaused = timeline.paused;
  ```

- All commands are complete

  ```js
  const isCompleted = timeline.complete;
  ```

- The elapsed time, in ms

  ```js
  const elapsed = timeline.elapsed;
  ```

- The progress, from 0 to 1, as the number of commands which have fired out of the total

  ```js
  const progress = timeline.getProgress();
  ```

### Destroy

Also remove updating.

```js
timeline.destroy();
```

## Tutorials

- [Pattern Memory Sequences](https://phaser.io/tutorials/game-mechanics/pattern-memory): a Simon-style memory game which plays back its sequence with delayed calls
- [Command-Queue Programming Puzzles](https://phaser.io/tutorials/game-mechanics/programming-puzzles): a robot which runs one instruction of its program on each tick of a repeating timer
- [Dice Rolls & Probability Curves](https://phaser.io/tutorials/game-mechanics/dice-rolls): two dice which cycle through random faces on a repeating timer before they settle
- [Roll and Move](https://phaser.io/tutorials/game-mechanics/roll-and-move): a board game with a timed die roll and a pawn which moves one space at a time
- [Idle Progress](https://phaser.io/tutorials/game-mechanics/idle-progress): an idle game which adds income once a second with a looping timer
- [Turn-Based Combat](https://phaser.io/tutorials/game-mechanics/turn-based-combat): a battle which hands the turn from one side to the other with delayed calls
- [Bullet Time](https://phaser.io/tutorials/game-mechanics/bullet-time): slow motion made with a time scale for the world, which the tweens are set to match

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
