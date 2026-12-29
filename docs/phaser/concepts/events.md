# Events

[Original](https://phaser.io/oss/docs/phaser/concepts/events) · [Guide](../README.md)

Events are a way for one system to send a signal that other systems can listen for and act on. For example, if the player clicks their mouse on your game, Phaser emits a sequence of events. If the Loader finishes downloading a file, it emits an event for that.

Events are a core part of Phaser and you'll find them used throughout the framework. They are used internally, for one system to talk to another, and externally, for your game code to listen for and respond to. Phaser emits hundreds of different events during a game.

Events are always emitted by an Event Emitter. Most systems and Game Objects in Phaser are Event Emitters, so they can emit events directly, and you can add event handlers to them.

Phaser works this way because events are very common in the web browser. Most browser APIs are event-driven, so it made sense to follow this pattern. It also means that you can extend Phaser by adding your own events, or by listening for existing ones and responding to them.

```js
create ()
{
    // Listen for a Phaser event
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown, this);

    // Listen for an event of your own
    this.events.on('player-died', this.onPlayerDied, this);
}

onPointerDown (pointer)
{
    // Emit your own event, with any arguments you like
    this.events.emit('player-died', 1200);
}

onPlayerDied (score)
{
    console.log(score);
}
```

## The Event Emitter

Phaser uses [eventemitter3](https://github.com/primus/eventemitter3), as `Phaser.Events.EventEmitter`. It adds two methods, `shutdown()` and `destroy()`, which both remove all listeners.

- Event names are strings
- The emitter chooses a default context (`this` value), but listeners can override this
- The emitter chooses the callback arguments
- `on()` is the same as `addListener()`
- `off()` is the same as `removeListener()`
- `off()` with only an event name removes every listener for that event
- `off()` can match event name; event name and listener; or event name, listener, and context; but no other combination
- A listener added with `once()` is removed after its first call
- Listeners are called in the order they were added, at once, when the event is emitted

Some Phaser classes, such as Game Objects, extend `Phaser.Events.EventEmitter` directly. Others, such as the Game and the Scene, hold an emitter in their `events` property.

You can emit and listen to your own events on these objects, but don't use any of Phaser's event names, such as `'update'`, and never remove listeners that aren't yours. Be careful of removing more than you meant to with `off()`.

```js
// NO (removes all listeners on all events)
this.game.events.removeAllListeners();

// NO (removes all listeners to `step`)
this.game.events.off(Phaser.Core.Events.STEP);

// YES (same arguments used on `on()`)
this.game.events.off(Phaser.Core.Events.STEP, this.onStep, this);
```

Event emitters only link functions to other functions. The emitter doesn't know about any state which belongs to the listener. It's up to you to remove listeners at the right time.

### Get event emitter

- Scene:

    ```js
    const ee = this.events;
    ```

- Game:

    ```js
    const ee = this.game.events;
    ```

- Game object:

    ```js
    const ee = gameObject;
    ```

### Attach listener

```js
ee.on(eventName, callback, scope);
ee.once(eventName, callback, scope);  // only fire the listener one time
```

Alias

```js
ee.addListener(eventName, callback, scope);
```

`scope` is the value of `this` inside the callback. If you leave it out, `this` is the emitter. An arrow function ignores it, and keeps the `this` of the code it was written in.

### Fire event

```js
ee.emit(eventName, parameter0, ...);
```

`emit` returns `true` if the event had any listeners.

### Remove listeners

- Remove a listener

    ```js
    ee.off(eventName, callback, scope);
    ee.off(eventName, callback, scope, true);   // only remove one-time listeners
    ```

    or

    ```js
    ee.removeListener(eventName, callback, scope);
    ee.removeListener(eventName, callback, scope, true);  // only remove one-time listeners
    ```

    `off` finds a listener by its function, so pass the same function you gave to `on`. A function written inline in the call to `on` can't be removed later. Use a method, or keep the function in a variable.

- Remove listeners of an event

    ```js
    ee.off(eventName);
    ```

    or

    ```js
    ee.removeAllListeners(eventName);
    ```

- Remove listeners of all events

    ```js
    ee.removeAllListeners();
    ```

### Get listeners count

```js
const count = ee.listenerCount(eventName);
// const noListener = (ee.listenerCount(eventName) === 0);
```

### Get listeners

This returns an array of the listener functions.

```js
const listeners = ee.listeners(eventName);
```

### Get event names

```js
const names = ee.eventNames();
```

## Event constants

Every event Phaser emits has a constant, whose value is the name of the event. `Phaser.Input.Events.POINTER_DOWN` is the string `'pointerdown'`. Use the constants. If you mistype a string, the listener never runs, and nothing reports it.

```js
this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer) => {});

this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {});
```

Several systems use the same event name. `'complete'`, `'start'`, `'update'`, `'pause'` and `'destroy'` are each emitted by more than one. A listener only hears the emitter it was added to.

Each set of constants belongs to a system:

| Constants | Emitted by |
| --- | --- |
| `Phaser.Scenes.Events` | `this.events` |
| `Phaser.Core.Events` | `this.game.events` |
| `Phaser.Input.Events` | `this.input`, and interactive Game Objects |
| `Phaser.Input.Keyboard.Events` | `this.input.keyboard`, and each Key |
| `Phaser.Input.Gamepad.Events` | `this.input.gamepad`, and each Gamepad |
| `Phaser.Loader.Events` | `this.load` |
| `Phaser.Cameras.Scene2D.Events` | each Camera |
| `Phaser.GameObjects.Events` | each Game Object |
| `Phaser.GameObjects.Particles.Events` | each Particle Emitter |
| `Phaser.Animations.Events` | `this.anims`, and each Sprite |
| `Phaser.Tweens.Events` | each Tween |
| `Phaser.Time.Events` | each Timeline |
| `Phaser.Sound.Events` | `this.sound`, and each Sound |
| `Phaser.Physics.Arcade.Events` | `this.physics.world` |
| `Phaser.Physics.Matter.Events` | `this.matter.world` |
| `Phaser.Data.Events` | the owner of the data: a Game Object, `this.events` (for `this.data`) or `this.registry.events` |
| `Phaser.Scale.Events` | `this.scale` |
| `Phaser.Textures.Events` | `this.textures` |
| `Phaser.Cache.Events` | the `events` of each cache, such as `this.cache.json.events` |
| `Phaser.Renderer.Events` | `this.renderer` |

### Events for one key

Some events are made from a prefix and a name. The constant holds the prefix, and you add the name to it:

```js
// 'keydown-SPACE'
this.input.keyboard.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'SPACE', () => {});

// 'animationcomplete-explode'
sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + 'explode', () => {});

// 'filecomplete-image-logo'
this.load.on(Phaser.Loader.Events.FILE_KEY_COMPLETE + 'image-logo', (key, type, data) => {});

// 'changedata-lives'
this.registry.events.on(Phaser.Data.Events.CHANGE_DATA_KEY + 'lives', (parent, value, previousValue) => {});
```

## Removing listeners when a Scene shuts down

When a Scene stops or restarts, it emits its `SHUTDOWN` event. Its Game Objects, Cameras, tweens and timers are destroyed, and their listeners go with them. The listeners on `this.input`, `this.input.keyboard` and `this.load` are removed too.

Listeners on these emitters are not removed, because the emitters outlast the Scene:

- `this.events`, the Scene's own emitter, which is kept until the Scene is removed from the game
- `this.game.events`
- `this.registry.events`
- `this.scale`
- `this.sound`
- `this.textures`
- `this.anims`
- the `events` of another Scene

If you add a listener to one of these in `create`, it is added again each time the Scene starts. The handler then runs twice, then three times, for one event. Remove your listeners on `SHUTDOWN`:

```js
create ()
{
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.lateUpdate, this);

    // once, not on, or this listener would be added again on each start too
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
        this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.lateUpdate, this);
    });
}
```

Never call `this.events.removeAllListeners()`, or `this.events.off(eventName)` with no function, in a Scene. The Scene's own systems listen to `this.events`, and the Scene stops working without them.

## Events between Scenes

A Scene can listen to the `events` of another Scene. See [Cross Scene Communication](scenes/cross-scene-communication.md).

To avoid one Scene holding a reference to another, create one emitter which every Scene shares:

```js
// events.js
export const bus = new Phaser.Events.EventEmitter();

// In the HUD Scene
create ()
{
    bus.on('score', this.setScore, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        bus.off('score', this.setScore, this);
    });
}

// In the game Scene
bus.emit('score', 100);
```

`this.game.events` can be used in the same way, but take care that your event names don't match Phaser's game events, such as `'pause'`.

## Custom event emitter class

```js
class MyEventEmitter extends Phaser.Events.EventEmitter
{
    // constructor ()
    // {
    //     super();
    // }

    // destroy ()
    // {
    //     super.destroy();
    // }
}
```

## Tutorials

- [Combo Chains](https://phaser.io/tutorials/game-mechanics/combo-chains): returns a knight to its idle animation on `animationcomplete`, and says how to stop those listeners piling up
- [Charge Shot](https://phaser.io/tutorials/game-mechanics/charge-shot): starts and releases a charged shot from the `down` and `up` events of a key and the pointer
- [Variable Jump Height](https://phaser.io/tutorials/game-mechanics/variable-jump-height): cuts a jump short when the key or pointer is released
- [Quick Time Events](https://phaser.io/tutorials/game-mechanics/quick-time-events): checks each `keydown` event against the key the game asked for
- [Text Parser](https://phaser.io/tutorials/game-mechanics/text-parser): builds typed commands from `keydown` events
- [Pinball Flippers](https://phaser.io/tutorials/game-mechanics/pinball-flippers): scores bumper hits from the `collisionstart` event of the Matter world
- [Instancing Stress Test](https://phaser.io/tutorials/world3d/stress-test): times each frame with the game's `prerender` and `postrender` events

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
- [samme](https://github.com/samme)
