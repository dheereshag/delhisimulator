# Data Manager

[Original](https://phaser.io/oss/docs/phaser/concepts/data-manager) · [Guide](../README.md)

The Data Manager is a component which lets you store, query and get key/value paired information. This information belongs to the parent of the Data Manager. It emits an event whenever a value is set, changed or removed.

There is one Data Manager that belongs to the Game, which is known as the 'registry'. Every Scene has a Data Manager too. And every Game Object can have one. You can also create your own instances and manage those.

## Data Manager Parents

A Data Manager is bound to a parent. There are four types of parent that a Data Manager can belong to: the Game, a Scene, a Game Object or a custom object.

| Parent | How you reach it | Its events are emitted by | How long it lasts |
| --- | --- | --- | --- |
| Game | `this.registry` | `this.registry.events` | As long as the game |
| Scene | `this.data` | `this.events` | Until the Scene is removed from the game. It keeps its values when the Scene stops or restarts |
| Game Object | `sprite.data`, `sprite.setData()` | the Game Object | Until the Game Object is destroyed |

### Game Object Data Manager

All Game Objects have a property called `data`. This is `null` by default. It is set to an instance of the `DataManager` class when you call `setDataEnabled` on the Game Object:

```js
const sprite = this.add.sprite(100, 100, 'player');

sprite.setDataEnabled();
```

Calling any of the data methods `setData`, `incData`, `toggleData` or `getData` also creates the Data Manager of the Game Object. Those methods are covered further down this page.

Once the Data Manager exists, it can store any data you want to keep with that Game Object.

### Scene Data Manager Plugin

Every Scene has its own instance of the Data Manager Plugin. You reach it through the `data` property of the Scene:

```js
class MyScene extends Phaser.Scene
{
    constructor ()
    {
        super('myScene');
    }

    create ()
    {
        this.data.set('lives', 3);
    }
}
```

The Data Manager Plugin is the same as the Data Manager, with all of the same features and methods, but it is built as a Scene Plugin.

### Game Data Manager

The Game instance also has a Data Manager. You reach it through the `registry` property of a Scene:

```js
class MyScene extends Phaser.Scene
{
    constructor ()
    {
        super('myScene');
    }

    create ()
    {
        this.registry.set('lives', 3);
    }
}
```

Unlike the Scene's Data Manager, this one is owned by the Game instance. It is created when the Game is, and is available in all Scenes as the `registry` property.

So any data which one Scene sets in the registry is available in all the other Scenes of your game at once. You can use it to store global data, such as high scores, level data and settings.

### Custom Data Manager Instances

You can create your own instances of a Data Manager. A Data Manager must have a parent, and an Event Emitter it can use. The parent is usually a Game Object or a Scene, but it can be any object of your own.

```js
const inventory = { name: 'backpack' };
const emitter = new Phaser.Events.EventEmitter();

const myData = new Phaser.Data.DataManager(inventory, emitter);

myData.set('gold', 50);
```

The first parameter is the parent of the Data Manager. The second parameter is the Event Emitter it emits its events from. If you leave the emitter out, the Data Manager uses the `events` property of the parent, or the parent itself if it has none. In that case the parent must be an Event Emitter.

## Data Manager Methods

Once you have a Data Manager, you can store data in it.

A Game Object has the methods `setData`, `getData`, `incData` and `toggleData`. For the other methods, use its `data` property, which is `null` until one of those four methods, or `setDataEnabled`, has been called.

### Set Data

Set some data with the `set` method:

```js
//  In the Registry
this.registry.set('playerName', 'Vasquez');

//  From within a Scene
this.data.set('playerName', 'Vasquez');

//  On a Game Object instance
sprite.setData('playerName', 'Vasquez');
//  or:
sprite.data.set('playerName', 'Vasquez');
```

The `set` method takes two arguments: a key and a value. The _key_ is a unique string which identifies this value, such as `playerName`. The key is case-sensitive, so `playerName` is not the same as `PlayerName`.

The second argument is the _value_. It can be anything you like: a string, a number, an array, an object, or a reference to a class or function.

The first time a key is set, a `SET_DATA` event is emitted.

If the key already exists in the Data Manager, its value is replaced with the new one, and a `CHANGE_DATA` event is emitted instead. See the [Events](#data-manager-events) section for more details.

#### Setting Multiple Values

You can set several values in one call by passing an object to the `set` method:

```js
//  In the Registry
this.registry.set({ playerName: 'Hicks', weapon: 'M41A Pulse Rifle', score: 0 });

//  From within a Scene
this.data.set({ playerName: 'Hicks', weapon: 'M41A Pulse Rifle', score: 0 });

//  On a Game Object instance
sprite.setData({ playerName: 'Hicks', weapon: 'M41A Pulse Rifle', score: 0 });
//  or:
sprite.data.set({ playerName: 'Hicks', weapon: 'M41A Pulse Rifle', score: 0 });
```

This sets 3 values in the Data Manager, with the keys `playerName`, `weapon` and `score`. A `SET_DATA` event is emitted for each one. If two of the values were new and one updated an existing value, you'd get 2 `SET_DATA` events and 1 `CHANGE_DATA` event.

Only the top level of the object is read. If you pass a nested object, such as:

```js
this.data.set({ playerName: 'Hicks', weapon: { name: 'M41A Pulse Rifle', ammo: 10 }, score: 0 });
```

Then the `weapon` object is set as the value of the `weapon` entry, not the individual properties within it.

#### Merge an existing Object into the Data Manager

You can fill the Data Manager with the key/value pairs of an existing object by using the `merge` method:

```js
const weapon = { name: 'M41A Pulse Rifle', ammo: 10 };

//  In the Registry
this.registry.merge(weapon, true);

//  From within a Scene
this.data.merge(weapon, true);

//  On a Game Object instance
sprite.data.merge(weapon, true);
```

The first argument is the object to merge into the Data Manager. The second argument is the boolean `overwrite`, which is `true` by default. If `true`, values in the object replace any values the Data Manager already has. If `false`, keys that already exist in the Data Manager are skipped, which suits setting default values.

If the key didn't exist in the Data Manager, it is created and a `SET_DATA` event is emitted. If the key did exist and `overwrite` was `true`, it is updated and a `CHANGE_DATA` event is emitted.

The same rules apply as with the `set` method: only the top level of the object is read, and keys are case-sensitive.

#### Using Objects as Values

You can use objects as values, but be careful when you do. For example:

```js
const weapon = { name: 'M41A Pulse Rifle', ammo: 10 };

this.data.set({ playerName: 'Hicks', weapon });
```

Here the `weapon` value is a _reference_ to the object. The Data Manager doesn't make a copy of it. If you later change the `weapon` object directly, the value stored in the Data Manager changes too. For example:

```js
weapon.ammo = 20;
```

But this emits no events, because the Data Manager can't tell that anything changed. The same goes for an array you push to. To emit the events, set the key again with a new object or array:

```js
this.data.set('weapon', { ...weapon, ammo: 20 });
```

### Get Data

Once you've stored some data, you can get it back with the `get` method:

```js
//  In the Registry
this.registry.get('playerName');

//  From within a Scene
this.data.get('playerName');

//  On a Game Object instance
sprite.getData('playerName');
//  or:
sprite.data.get('playerName');
```

If the key exists in the Data Manager, its value is returned. If the key doesn't exist, `undefined` is returned.

To get several values at once, pass an array of keys:

```js
//  In the Registry
this.registry.get([ 'playerName', 'score' ]);

//  From within a Scene
this.data.get([ 'playerName', 'score' ]);

//  On a Game Object instance
sprite.getData([ 'playerName', 'score' ]);
//  or:
sprite.data.get([ 'playerName', 'score' ]);
```

If you pass an array, an array of values is returned, in the same order as the keys. If a key doesn't exist, `undefined` is returned in its place.

This is useful for destructuring:

```js
const [ playerName, score ] = this.data.get([ 'playerName', 'score' ]);
```

### Data Values

When you get a string, number or boolean, you get a _copy_ of that value. If you then change it, the Data Manager is not aware of the change. For example:

```js
let score = this.data.get('score');

score += 10;
```

Here `score` is a copy of the value stored in the Data Manager. You added 10 to the copy. If you call `get` again, it returns the original value, not the updated one.

To change the stored value, use the `values` property of the Data Manager. Every value set in the Data Manager is a property of `values`, which you can read and write:

```js
this.data.values.score += 10;
```

This updates the value in the Data Manager, and emits the `CHANGE_DATA` event, as the `set` method does. If you call `get` again, it returns the updated value.

The key must have been set with `set` first. A property you add straight to `values` is not stored, and emits no events.

### Increment Data

The `inc` method adds the given amount to a value. If the value doesn't exist in the Data Manager, it is created with the value of the amount. If you leave the amount out, it is 1:

```js
//  In the Registry
this.registry.inc('score', 10);

//  From within a Scene
this.data.inc('score', 10);

//  On a Game Object instance
sprite.incData('score', 10);
//  or:
sprite.data.inc('score', 10);
```

If the `score` value didn't exist, it is created with the value 10. If it did exist, 10 is added to it. The events are the same as for `set`: `SET_DATA` if the value was created, or `CHANGE_DATA` if it was updated.

To reduce a value, pass a negative amount:

```js
this.data.inc('score', -10);
```

`inc` only works on numbers. If you call it on a string, the amount is appended to the end of the string, so `"10"` becomes `"1010"`. A boolean is converted to a number first, so `true` becomes `1` and `false` becomes `0`. An object is replaced by the string `[object Object]` with your number on the end. So only call `inc` on numbers.

Calling `inc` has the same result as changing the value through the `values` property, except that `inc` can be chained, and creates the value if it doesn't exist.

### Toggle Data

The `toggle` method switches a boolean value between `true` and `false`:

```js
//  In the Registry
this.registry.toggle('musicEnabled');

//  From within a Scene
this.data.toggle('musicEnabled');

//  On a Game Object instance
sprite.toggleData('musicEnabled');
//  or:
sprite.data.toggle('musicEnabled');
```

If the value doesn't exist in the Data Manager, it is created with the value `true`. If it did exist, it is set to the opposite boolean value. The events are the same as for `set`.

### Freezing Data

A Data Manager can be 'frozen'. While it is frozen, no data can be added to it or removed from it, and the values it holds can't be changed. No events are emitted. Use this to make a Data Manager read-only.

To freeze or un-freeze a Data Manager, call the chainable `setFreeze` method:

```js
//  In the Registry
this.registry.setFreeze(true);

//  From within a Scene
this.data.setFreeze(true);

//  On a Game Object instance
sprite.data.setFreeze(true);
```

Or set the `freeze` property directly:

```js
//  In the Registry
this.registry.freeze = true;

//  From within a Scene
this.data.freeze = true;

//  On a Game Object instance
sprite.data.freeze = true;
```

The change takes effect at once. For example, if you are setting an object with several new values, and you call `setFreeze(true)` in the `SET_DATA` event listener, the remaining values are never added.

### Removing Data

You can remove a single item of data from the Data Manager with the `remove` method:

```js
//  In the Registry
this.registry.remove('playerName');

//  From within a Scene
this.data.remove('playerName');

//  On a Game Object instance
sprite.data.remove('playerName');
```

If the key exists in the Data Manager, it is removed and a `REMOVE_DATA` event is emitted. If the key doesn't exist, nothing happens.

You can remove several values at once by passing an array of strings to the `remove` method:

```js
//  In the Registry
this.registry.remove([ 'playerName', 'score' ]);

//  From within a Scene
this.data.remove([ 'playerName', 'score' ]);

//  On a Game Object instance
sprite.data.remove([ 'playerName', 'score' ]);
```

The Data Manager also has the `pop` method. This works in the same way as `remove`, for a single key, except it returns the value that was removed:

```js
//  In the Registry
const playerName = this.registry.pop('playerName');

//  From within a Scene
const playerName = this.data.pop('playerName');

//  On a Game Object instance
const playerName = sprite.data.pop('playerName');
```

If the key doesn't exist in the Data Manager, `undefined` is returned.

Each key which is removed, by either method, emits a `REMOVE_DATA` event.

As with setting data, if the Data Manager is frozen, no values are removed.

### Reset the Data Manager

You can remove all of the data in a Data Manager by calling the `reset` method:

```js
//  In the Registry
this.registry.reset();

//  From within a Scene
this.data.reset();

//  On a Game Object instance
sprite.data.reset();
```

This removes all data from the Data Manager, and un-freezes it. No events are emitted by this method. It's a fast way to clear out a Data Manager.

### Querying the Data Manager

There are several ways to query the Data Manager.

#### has

The `has` method checks if the Data Manager has a key matching the given string:

```js
//  In the Registry
this.registry.has('playerName');

//  From within a Scene
this.data.has('playerName');

//  On a Game Object instance
sprite.data.has('playerName');
```

If the key exists in the Data Manager it returns `true`, otherwise it returns `false`. The key is case-sensitive.

#### count

The `count` property is the number of entries stored in the Data Manager. An entry whose value is `undefined` is not counted:

```js
//  In the Registry
this.registry.count;

//  From within a Scene
this.data.count;

//  On a Game Object instance
sprite.data.count;
```

#### getAll

To get everything in the Data Manager, use the `getAll` method:

```js
//  In the Registry
this.registry.getAll();

//  From within a Scene
this.data.getAll();

//  On a Game Object instance
sprite.data.getAll();
```

This returns a new object which holds all of the data stored in the Data Manager. For example:

```js
{
    playerName: 'Hicks',
    weapon: 'M41A Pulse Rifle',
    score: 0
}
```

If the Data Manager is empty, an empty object is returned.

Treat the object `getAll` returns as read-only. If you change it, the Data Manager is not aware of the changes.

#### each

The `each` method passes every entry in the Data Manager to a callback. You pass the callback as the first argument, an optional context as the second, and then any further arguments:

```js
//  In the Registry
this.registry.each((parent, key, value) => {
    console.log(key, value);
});

//  From within a Scene
this.data.each((parent, key, value) => {
    console.log(key, value);
});

//  On a Game Object instance
sprite.data.each((parent, key, value) => {
    console.log(key, value);
});
```

The callback is sent three arguments: the parent of the Data Manager, the key and the value. If you gave any further arguments, they are sent after these three.

The Data Manager doesn't use the return value of the callback. To change a value from your callback, use the Data Manager methods.

#### query

The `query` method searches the Data Manager for keys that match the given Regular Expression. It returns an object which holds the matching key/value pairs.

For example, let's fill the Data Manager with a number of different weapons:

```js
this.data.set({
    'M41A Pulse Rifle': 10,
    'M56 Smartgun': 20,
    'M240 Flamethrower': 30,
    'M42A Scope Rifle': 40,
    'M83 SADAR': 50,
    'M92 Grenade Launcher': 60
});
```

We can then use the `query` method to get all weapons whose key contains the word 'Rifle':

```js
const rifles = this.data.query(/Rifle/);
```

The returned object holds all matching key/value pairs:

```js
{
    'M41A Pulse Rifle': 10,
    'M42A Scope Rifle': 40
}
```

If no matches are found, an empty object is returned.

The `query` method accepts any valid regular expression.

#### The `list` and `values` properties

The `list` property is the object in which the Data Manager stores its data, with a property for each key:

```js
//  In the Registry
this.registry.list;

//  From within a Scene
this.data.list;

//  On a Game Object instance
sprite.data.list;
```

Treat `list` as read-only. Changing it directly emits no events.

The `values` property is an object with the same keys. Reading one of its properties returns the value, and writing one changes the value and emits the `CHANGE_DATA` event, as described in [Data Values](#data-values):

```js
//  In the Registry
this.registry.values;

//  From within a Scene
this.data.values;

//  On a Game Object instance
sprite.data.values;
```

Both are plain objects, so you can use them with `Object.keys`, `Object.entries`, destructuring and so on.

## Data Manager Events

A Data Manager emits four events. Their names are constants in `Phaser.Data.Events`.

| Constant | Event name | Arguments | When it is emitted |
| --- | --- | --- | --- |
| `SET_DATA` | `'setdata'` | `(parent, key, value)` | A key is set for the first time |
| `CHANGE_DATA` | `'changedata'` | `(parent, key, value, previousValue)` | A key which already exists is set again |
| `CHANGE_DATA_KEY` | `'changedata-'` followed by the key | `(parent, value, previousValue)` | That one key is set again |
| `REMOVE_DATA` | `'removedata'` | `(parent, key, value)` | A key is removed by `remove` or `pop` |

`parent` is the owner of the Data Manager: the Game, the Scene or the Game Object.

The first time you set a key, only `SET_DATA` is emitted. So a `CHANGE_DATA_KEY` listener for `score` doesn't run until `score` is set a second time. Show the starting value yourself.

Setting a key which exists always emits `CHANGE_DATA` and `CHANGE_DATA_KEY`, even if the new value is the same as the old one.

A Data Manager is given an Event Emitter when it is created. So where you listen for its events depends on where you set the data.

The Game Data Manager (the Registry) emits events from its own emitter, `this.registry.events`:

```js
//  From within a Scene:
this.registry.events.on(Phaser.Data.Events.SET_DATA, (parent, key, value) => {
    console.log('Registry set:', key, value);
});
```

A Scene Data Manager emits events from the Scene's event emitter, which is the `events` property of the Scene:

```js
//  From within a Scene:
this.events.on(Phaser.Data.Events.SET_DATA, (parent, key, value) => {
    console.log('Scene data set:', key, value);
});
```

A Game Object Data Manager emits events from the Game Object itself:

```js
sprite.on(Phaser.Data.Events.SET_DATA, (parent, key, value) => {
    console.log('Sprite data set:', key, value);
});
```

To listen for one key, add the key to `CHANGE_DATA_KEY`:

```js
sprite.setData('health', 100);

//  The event name is 'changedata-health'
sprite.on(Phaser.Data.Events.CHANGE_DATA_KEY + 'health', (parent, value, previousValue) => {
    console.log('Health went from', previousValue, 'to', value);
});

sprite.incData('health', -10);
```

If you created your own instance of the Data Manager, listen for events on the Event Emitter you gave it.

### Listening to the Registry from a Scene

The Registry lasts as long as the game, so its listeners are not removed when a Scene stops. If a Scene adds a listener in `create`, it is added again each time the Scene starts. Remove it when the Scene shuts down, with the same function and context:

```js
class HUD extends Phaser.Scene
{
    constructor ()
    {
        super('HUD');
    }

    create ()
    {
        this.scoreText = this.add.text(16, 16, 'Score: ' + (this.registry.get('score') ?? 0));

        this.registry.events.on(Phaser.Data.Events.CHANGE_DATA_KEY + 'score', this.onScore, this);

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            this.registry.events.off(Phaser.Data.Events.CHANGE_DATA_KEY + 'score', this.onScore, this);
        });
    }

    onScore (parent, value)
    {
        this.scoreText.setText('Score: ' + value);
    }
}
```

In the game Scene, set the value once at the start, then change it:

```js
this.registry.set('score', 0);

this.registry.inc('score', 10);
```

Always pass the function to `off`. Calling `this.registry.events.off(eventName)` without it removes every listener for that event, including those of other Scenes.

The same goes for a listener on `this.events`, the Scene's own emitter. It keeps its listeners when the Scene restarts.

## Destroying the Data Manager

The Data Manager of a Scene is destroyed when the Scene is removed from the game, and the Data Manager of a Game Object is destroyed with the Game Object. The Registry lasts as long as the game. If you created your own Data Manager instance, you are responsible for destroying it when you no longer need it.

To do this, call the `destroy` method:

```js
myData.destroy();
```

This removes all of its data, and removes every listener for the `SET_DATA`, `CHANGE_DATA` and `REMOVE_DATA` events from its Event Emitter.

If a Scene is shut down, rather than destroyed, its Data Manager keeps all of its data. So `this.data` still holds the old values when the Scene starts again. If you want a Scene to start with no data, listen for the shutdown event and call `reset` on its Data Manager:

```js
class MyScene extends Phaser.Scene
{
    constructor ()
    {
        super('myScene');
    }

    create ()
    {
        this.data.set('lives', 3);

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
    }

    onShutdown ()
    {
        this.data.reset();
    }
}
```

The Registry is never cleared for you. Set the keys you need again at the start of a new game.

### Using JSON

You can convert the contents of the Data Manager to JSON with:

```js
const json = JSON.stringify(data.getAll());
```

Where `data` is a reference to the Data Manager, which could belong to the Game, a Scene or a Game Object. The values must be ones which JSON can hold, so not Game Objects or functions.

You can also do the opposite:

```js
data.reset().merge(JSON.parse(json));
```

Where `json` is your well-formed JSON data.

For example, to save the Registry in the browser and load it again:

```js
//  Save
localStorage.setItem('save', JSON.stringify(this.registry.getAll()));

//  Load
const saved = JSON.parse(localStorage.getItem('save') ?? '{}');

this.registry.merge(saved);
```

## Tutorials

- [Collectibles](https://phaser.io/tutorials/game-mechanics/collectibles): each star keeps its height, its bobbing phase and a `collected` flag with `setData`
- [Charge Shot](https://phaser.io/tutorials/game-mechanics/charge-shot): each shot stores its power and whether it pierces, and each enemy its hit points
- [Homing Projectiles](https://phaser.io/tutorials/game-mechanics/homing-projectiles): each missile stores its target, speed, turn rate and trail
- [Four Core Win Conditions](https://phaser.io/tutorials/game-mechanics/win-conditions): each fighter carries an `alive` flag, read to find the last one standing
- [Arcade Scoring & Rolling Counters](https://phaser.io/tutorials/game-mechanics/score): each enemy stores the points it is worth and the color of its score popup
- [Last Enemy Speeds Up](https://phaser.io/tutorials/game-mechanics/last-enemy-speeds-up): each alien stores its slot in the formation and its tint
