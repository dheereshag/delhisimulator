# Scenes

[Original](https://phaser.io/oss/docs/phaser/concepts/scenes) · [Guide](../README.md)

Phaser uses Scenes to divide your game into logical sections. A Scene can be as large, or as small, as you like. Typical uses for a Scene are a Loading Screen, a Main Menu, a Game Level, a Boss Fight, an in-game Item Shop or a High Score Table. You can have as many Scenes in your game as you like. When you are starting out, you'll probably only have one or two, but as your game grows, you'll find yourself adding more.

You do not have to have one Scene per file. You can have all of your Scenes in a single file, or one file per Scene. It's up to you.

Internally, there is a Scene Manager. This Manager is what you work with when you add, remove or switch between Scenes. It also updates and renders the Scenes. You control the order in which the Scenes are rendered. For example, it's common practice to have a Scene which only handles the UI of your game, and is rendered above all other Scenes.

We will look at the life cycle of a Scene in more detail later. For now, it's worth knowing that you can pause, resume and sleep a Scene, and that you can run several Scenes at the same time.

## What is a Scene?

A Scene is a self-contained game world. It has its own Game Objects, display list, Cameras, input, tweens, timers and more. A Tween created in Scene A is completely separate from one created in Scene B.

A Scene does this with its own instances of plugins. `this.add` is the Scene's own Game Object Factory, `this.tweens` is its own Tween Manager, and so on. The Game itself only passes on global events to the Scenes, such as when to update, and the input events from the Input Manager. The Scenes handle those events themselves.

### What does Game still control?

A few systems are global by nature, and belong to the Game instance. These are:

* The Renderer. There is one Canvas or WebGL Renderer per Game.
* The Animation Manager. Animations are global, and not bound to one Game Object. You create an animation once, and any Game Object, in any Scene, can use it.
* The Cache. When files are loaded by a Scene they are placed into a global cache. If Scene A loads an XML file, any Scene can get that XML data.
* The Texture Manager. Like the Cache, the textures a Scene loads or creates can be used by every Scene.
* The Registry. Every Scene has its own Data Manager, but the Game also has one, which a Scene reaches through the property `registry`. Use it to share data between Scenes.
* The Input Manager. It listens for the DOM input events from pointers, gamepads and the keyboard. Every Scene has its own Input Plugin, which does the real work with those events, and is what you use when you call `this.input` from a Scene.
* The Scene Manager. It creates, manages and updates all of the Scenes in your game.
* The Scale Manager. It sizes the canvas, and holds the size of the game.
* The Plugin Manager. It installs global and Scene plugins.
* The Device Inspector. It lets you check which features the browser and hardware support. The Device object is a singleton and only runs once per page, so two games on the same page share it.
* The Sound Manager. You create sounds from your Scenes, but there is one manager for the game.
* The TimeStep. It runs the Request Animation Frame loop and makes the Game step. You rarely need to use it directly.

Everything else, such as Tweens, Physics, Game Objects and input handling, is managed by Scene plugins.

### What happens when you create a Scene

There are several ways to create a Scene, but they all work the same way underneath. A Scene has a Scene Configuration object and some methods. Here is a Scene written as a class:

```js
class MyScene extends Phaser.Scene
{
    constructor ()
    {
        super('MyFirstScene');
    }

    preload ()
    {
        this.load.image('logo', 'assets/sprites/logo.png');
    }

    create ()
    {
        this.add.image(this.scale.width / 2, this.scale.height / 2, 'logo');
    }
}
```

We extend `Phaser.Scene` and give it a unique key, in this case `MyFirstScene`, in the constructor. There are two methods: `preload` and `create`. The first loads an image, and the second displays it. None of the methods are required. A Scene with only a `create` method is valid.

You can also make an instance of `Phaser.Scene` and add the methods to it:

```js
const MyScene = new Phaser.Scene('MyFirstScene');

MyScene.preload = function ()
{
    this.load.image('logo', 'assets/sprites/logo.png');
};

MyScene.create = function ()
{
    this.add.image(this.scale.width / 2, this.scale.height / 2, 'logo');
};
```

### Game configuration

Creating the Scene on its own isn't enough. It also needs to be added to the Game. You can do this when the Game is created, in the game config:

```js
const config = {
    type: Phaser.AUTO,
    width: 1024,
    height: 768,
    scene: MyScene
};

const game = new Phaser.Game(config);
```

The Scene is passed in the `scene` property. This can also be an array of Scenes, if you have more than one.

You may also see a Scene given as a plain object:

```js
const config = {
    type: Phaser.AUTO,
    width: 1024,
    height: 768,
    scene: {
        preload: preload,
        create: create
    }
};

const game = new Phaser.Game(config);

function preload ()
{
    this.load.image('logo', 'assets/sprites/logo.png');
}

function create ()
{
    this.add.image(this.scale.width / 2, this.scale.height / 2, 'logo');
}
```

This works because the Scene Manager inspects what it is given.

It looks at the `scene` property of the game config. If it's an array, it processes each entry in turn. It checks if each entry is a class, an instance or an object, turns it into a full Scene, and adds it to the Scene Manager.

It doesn't matter which approach you use to define your Scene. Once the Scene Manager is done, they're all treated the same. When they become full Scenes they gain the Scene Settings and Systems, and can communicate with each other.

#### Scene Settings

When your Scene is created, it reads the settings in its config. If there aren't any, it uses the defaults. You pass the config object to the Scene constructor. This sets the key of the Scene and its physics system:

```js
class Level1Scene extends Phaser.Scene
{
    constructor ()
    {
        super({
            key: 'Level1',
            physics: {
                arcade: {
                    debug: true,
                    gravity: { y: 200 }
                }
            }
        });
    }
}
```

The config can also load files, with the `pack` property. Only use this for small files, as the player sees no progress while they load:

```js
class BootScene extends Phaser.Scene
{
    constructor ()
    {
        super({
            key: 'boot',
            pack: {
                files: [
                    { type: 'image', key: 'bar', url: 'loaderBar.png' },
                    { type: 'image', key: 'bg', url: 'background.png' }
                ]
            }
        });
    }
}
```

The files are loaded _before_ the `init` and `preload` methods of your Scene are called.

It suits a very small number of images, such as a background and a progress bar, which your Preloader Scene can show while it loads the rest of the game. You could also use it to load a JSON config for your game, to read before you load the other files.

#### Scene Systems

When the Scene Manager creates your Scene, it gives it a Scene Systems object, in the property `sys`. Never replace or overwrite `sys` in your game code.

The Scene Systems object is the heart of your Scene. It holds all of the Scene plugins, emits events, changes the state of the Scene (such as sending it to sleep, or waking it up) and lets the plugins communicate with each other.

It installs 7 **Core Plugins** into your Scene:

* An Event Emitter
* The 2D Camera Manager
* The Game Object Creator
* The Game Object Factory
* The Scene Plugin
* The Display List
* The Update List

So each Scene has its own Display List, factories and Camera system. When you call `this.add.image` you are using the Scene's own Game Object Factory, which adds the image to the Scene's own display list.

These plugins are not optional, as they rely on each other. Every Scene has them. You can control which are set as _properties_ on the Scene with the Injection Map.

There are also 6 **Default Plugins**. These are installed into your Scenes unless you say otherwise in the Scene config:

* The Clock
* The Data Manager Plugin
* The Input Plugin
* The Loader Plugin
* The Tween Manager
* The Lights Plugin

These are all optional. As with the Core Plugins, the Injection Map controls which are set as properties.

#### Configuring Plugins

The Core Plugins cannot be removed. To remove all of the Default Plugins, pass an empty `plugins` array in your Scene config:

```js
class BootScene extends Phaser.Scene
{
    constructor ()
    {
        super({
            key: 'boot',
            plugins: []
        });
    }
}
```

If you now use `this.load` in your Scene, it fails, because this Scene has no Loader Plugin.

If you want the Loader and Tween plugins, but none of the others, list those:

```js
class BootScene extends Phaser.Scene
{
    constructor ()
    {
        super({
            key: 'boot',
            plugins: [ 'Loader', 'TweenManager' ]
        });
    }
}
```

The keys are `'Clock'`, `'DataManagerPlugin'`, `'InputPlugin'`, `'Loader'`, `'TweenManager'` and `'LightsPlugin'`.

#### Scene Injection Map

The Scene Injection Map controls which plugins are set as properties of your Scene, and what those properties are called.

By default, these properties are set on every Scene:

| Property | What it is | |
| --- | --- | --- |
| `game` | The `Phaser.Game` instance | Global |
| `renderer` | The Renderer | Global |
| `anims` | Animation Manager | Global |
| `cache` | Cache | Global |
| `plugins` | Plugin Manager | Global |
| `registry` | Game Data Manager | Global |
| `scale` | Scale Manager | Global |
| `sound` | Sound Manager | Global |
| `textures` | Texture Manager | Global |
| `add` | Game Object Factory | Local, Core |
| `cameras` | 2D Camera Manager | Local, Core |
| `children` | Display List | Local, Core |
| `events` | Event Emitter | Local, Core |
| `make` | Game Object Creator | Local, Core |
| `scene` | Scene Plugin | Local, Core |

These properties are set only if the Scene has the plugin:

| Property | What it is | |
| --- | --- | --- |
| `data` | Scene Data Manager | Local, Default |
| `input` | Input Plugin | Local, Default |
| `lights` | Lights Plugin | Local, Default |
| `load` | Loader Plugin | Local, Default |
| `time` | Clock | Local, Default |
| `tweens` | Tween Manager | Local, Default |
| `matter` | Matter Physics | Local, Optional |
| `physics` | Arcade Physics | Local, Optional |

You can choose to have no properties added to your Scene at all. The systems are still in `this.sys`, such as `this.sys.add`:

```js
class BootScene extends Phaser.Scene
{
    constructor ()
    {
        super({
            key: 'boot',
            map: {}
        });
    }
}
```

Or you can change the names of the properties with the `map` object. This replaces the English names with Spanish ones:

```js
class BootScene extends Phaser.Scene
{
    constructor ()
    {
        super({
            key: 'boot',
            map: {
                add: 'agregar',
                anims: 'animaciones',
                cameras: 'camaras',
                events: 'eventos',
                load: 'cargar',
                scale: 'escala',
                sound: 'sonido'
            }
        });
    }

    preload ()
    {
        this.cargar.image('face', 'assets/bw-face.png');
    }

    create ()
    {
        this.agregar.image(this.escala.width / 2, this.escala.height / 2, 'face');
    }
}
```

The `map` object replaces the whole map. A system you leave out, such as `input` or `tweens` here, is not set as a property of the Scene. The keys of the map are the names of the systems in `this.sys`, which are listed in the [table of systems and plugins](#table-systems-and-plugins).

The `mapAdd` object adds entries to the default map instead. It can't rename a property which the default map already has.

## Scene Callbacks

The Scene callback methods are `init()`, `preload()`, `create()` and `update()`. The usual pattern is:

```js
// Set up this run of the Scene
function init (data) {}

// Queue files to load
function preload () {}

// Create Game Objects with the loaded files
function create (data) {}

// Work on Game Objects at each game step
function update (time, delta) {}
```

`init()` runs every time the Scene starts, so it is the place to reset the state of the Scene.

You can create Game Objects in any method, but if you've queued files in `preload()` then you can't use those files before `create()`.

If you don't use `preload()` then the pattern is:

```js
// Create Game Objects
function create (data) {}

// Work on Game Objects at each game step
function update (time, delta) {}
```

Either `init()` or `create()` can be used.

Within the Scene callbacks, [this](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this) is the Scene. If you don't like using `this`, you can assign it to a variable:

```js
let scene;

function init ()
{
    if (scene) { throw new Error('Only one scene can use the `scene` variable'); }

    scene = this;

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        scene = null;
    });
}
```

Or you can destructure it within a callback:

```js
function create ()
{
    const { add, cameras, events } = this;

    add.sprite(/*…*/);
}
```

## Scene creation

Scenes can be created from a class or a config object. They're added to the game through the Scene Manager. This can be done in the game config, with the `add()` methods, or (rarely) by loading a Scene file with `this.load.sceneFile()`.

* If a config object is given, a new `Phaser.Scene` is created and the callbacks in the config are copied onto it.
* If a class is given, an instance of it is created.
* The Scene is booted.
* The Scene is started, if you asked for that.

Every Scene in the Scene Manager's list is an instance which has been booted. It lasts until it's removed (destroyed).

### Scene creation basics

#### Using an ES6 class

```js
class MyScene extends Phaser.Scene
{
    constructor (config)
    {
        super(config);
    }

    init (data) {}
    preload () {}
    create (data) {}
    update (time, delta) {}
}
```

* `data` : The data passed when [adding the Scene](#add-a-scene-from-a-config-object), or [starting the Scene](#start)

#### Using a Class

`Phaser.Class` builds a class without the `class` syntax.

```js
const MyScene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function MyScene (config)
    {
        Phaser.Scene.call(this, config);
    },

    init: function (data) {},
    preload: function () {},
    create: function (data) {},
    update: function (time, delta) {}
});
```

* `data` : The data passed when [adding the Scene](#add-a-scene-from-a-config-object), or [starting the Scene](#start)

#### Overriding default callbacks

```js
const demo = new Phaser.Scene('Demo');

demo.init = function (data) {};
demo.preload = function () {};
demo.create = function (data) {};
demo.update = function (time, delta) {};
```

* `data` : The data passed when [adding the Scene](#add-a-scene-from-a-config-object), or [starting the Scene](#start)

### Creating a single-scene game

It's simplest to use the game config. The first Scene given is started automatically.

#### A scene config in the game config

```js
const sceneConfig = {
    create ()
    {
        /*…*/
    }
};

new Phaser.Game({
    scene: sceneConfig
});
```

A config object can also have an `extend` object. Its functions and values are copied onto the Scene:

```js
const sceneConfig = {
    create ()
    {
        this.addLogo(100, 100);
    },
    extend: {
        addLogo (x, y)
        {
            return this.add.text(x, y, 'Logo');
        }
    }
};
```

#### A scene class in the game config

```js
class Scene extends Phaser.Scene
{
    create ()
    {
        /*…*/
    }
}

new Phaser.Game({
    scene: Scene
});
```

#### A scene instance in the game config

```js
class Scene extends Phaser.Scene
{
    create ()
    {
        /*…*/
    }
}

new Phaser.Game({
    scene: new Scene()
});
```

You may also use `scene.add()`, although there's no great advantage in this case. `autoStart`, the third argument, starts the Scene as soon as it is added.

#### Add a scene from a config object

```js
const sceneConfig = {
    create ()
    {
        /*…*/
    }
};

new Phaser.Game({
    callbacks: {
        preBoot: (game) =>
        {
            game.scene.add('default', sceneConfig, true);
        }
    }
});
```

#### Add a scene from a scene class

```js
class Scene extends Phaser.Scene
{
    create ()
    {
        /*…*/
    }
}

new Phaser.Game({
    callbacks: {
        preBoot: (game) =>
        {
            game.scene.add('default', Scene, true);
        }
    }
});
```

#### Add a scene from a scene instance

```js
class Scene extends Phaser.Scene
{
    create ()
    {
        /*…*/
    }
}

new Phaser.Game({
    callbacks: {
        preBoot: (game) =>
        {
            game.scene.add('default', new Scene(), true);
        }
    }
});
```

`add()` takes a fourth argument, `data`, which is passed to the `init` and `create` methods of the Scene.

Beware that with `scene.add()`, you can give two different keys:

```js
// OOPS
game.scene.add('yin', new Scene('yang'), true);
```

The key the Scene was created with is the one used. This Scene has the key `'yang'`, and `'yin'` is ignored. The same goes for a class which sets its own key, and a config object with a `key`.

### Creating a multi-scene game

In a multi-scene game, each Scene needs a unique key.

Again, it's easiest to add Scenes in the game config. The first Scene, plus any other Scenes with `{ active: true }`, are started automatically.

#### Multiple scene configs in the game config

```js
const bootSceneConfig = { key: 'boot', /*…*/ };
const playSceneConfig = { key: 'play', /*…*/ };
const uiSceneConfig = { key: 'ui', active: true };

new Phaser.Game({
    // 'boot' and 'ui' will be started
    scene: [ bootSceneConfig, playSceneConfig, uiSceneConfig ]
});
```

#### Multiple scene instances in the game config

```js
// Scene classes:
class BootScene extends Phaser.Scene
{
    /*…*/
}

class PlayScene extends Phaser.Scene
{
    /*…*/
}

class UIScene extends Phaser.Scene
{
    /*…*/
}

new Phaser.Game({
    // 'boot' and 'ui' will be started
    scene: [
        new BootScene('boot'),
        new PlayScene('play'),
        new UIScene({ key: 'ui', active: true })
    ]
});
```

You can [configure Scenes](#scene-configuration-object) in their constructors instead, if you like.

#### Multiple scenes from a base config

```js
const levelSceneConfig = { preload, create, update };
const level1SceneConfig = { ...levelSceneConfig, key: 'level1' };
const level2SceneConfig = { ...levelSceneConfig, key: 'level2' };

new Phaser.Game({
    scene: [ level1SceneConfig, level2SceneConfig ]
});
```

#### Multiple scenes from one class

```js
class LevelScene extends Phaser.Scene
{
    /*…*/
}

new Phaser.Game({
    scene: [ new LevelScene('level1'), new LevelScene('level2') ]
});
```

##### A 2-scene game

```js
class Boot extends Phaser.Scene
{
    // Load files
    preload () {}

    // Start the Play Scene
    create ()
    {
        this.scene.start('play');
    }
}

class Play extends Phaser.Scene
{
    // Create Game Objects with the loaded files
    create () {}

    // Update the Scene
    update () {}
}

new Phaser.Game({
    scene: [
        // Only 'boot' will start.
        new Boot('boot'),
        new Play('play')
    ]
});
```

### Listing scenes after game boot

```js
new Phaser.Game({
    scene: [
        /* etc. */
    ],
    callbacks: {
        postBoot: (game) =>
        {
            game.scene.dump();
            // Look for output in console.
        }
    }
});
```

## Scene Configuration Object

Here is an example of a Scene configuration object:

```js
const config = {
    key: '',
    // active: false,
    // visible: true,
    // pack: false,
    // cameras: null,
    // map: {},
    // mapAdd: {},
    // physics: {},
    // loader: {},
    // plugins: false,
    // input: {}
};
```

* `key` : The unique key of this Scene. Must be unique within the entire Game instance.
* `active` : Does the Scene start as active or not? An active Scene updates each step.
* `visible` : Does the Scene start as visible or not? A visible Scene renders each step.
* `pack` : An optional [Loader Packfile](loader.md#file-pack) section to be loaded before the Scene begins.
* `cameras` : An optional [Camera configuration object](cameras.md#create-cameras-from-json), or an array of them.

  ```js
  {
      name: '',
      x: 0,
      y: 0,
      width: scene.sys.scale.width,
      height: scene.sys.scale.height,
      zoom: 1,
      rotation: 0,
      scrollX: 0,
      scrollY: 0,
      roundPixels: false,
      visible: true,
      backgroundColor: false,
      bounds: null, // {x, y, width, height}
  }
  ```

* `map` : Replaces the default injection map of the Scene.
* `mapAdd` : Adds entries to the default injection map of the Scene.
* `physics` : The physics configuration object for the Scene.

  ```js
  {
      arcade: {...},
      matter: {...}
  }
  ```

  * `arcade` : [Arcade Physics configuration](physics/arcade.md#configuration).
  * `matter` : [Matter Physics configuration](physics/matter.md#world-configuration).
* `loader` : The loader configuration object for the Scene. It overrides the `loader` settings of the game config.

  ```js
  {
      baseURL: '',
      path: '',
      prefix: '',
      maxParallelDownloads: 32,
      crossOrigin: undefined,
      responseType: '',
      async: true,
      user: '',
      password: '',
      timeout: 0,
      withCredentials: false,
      imageLoadType: 'XHR',
      maxRetries: 5
  }
  ```

* `plugins` : An array of the keys of the Scene plugins to install in this Scene, such as `[ 'Clock', 'InputPlugin', 'TweenManager' ]`. If `false`, the default Scene plugins are installed.
* `input` : The input configuration object for the Scene.

## Scene life cycle

A Scene is booted once and can be started any number of times (or never). It lasts until it's removed (destroyed).

A Scene that hasn't been added to the manager has status `PENDING`.

A Scene that has been added to the manager but never started has status `INIT`. (This means "booted" and is unrelated to the Scene's `init()` method.)

When a Scene starts it goes through the statuses `START`, `LOADING` (if it has a `preload()` method), `CREATING` and `RUNNING`. Its methods `init()`, `preload()` and `create()` are called, if they exist. `update()` is called at each game step while the Scene is in the `RUNNING` state.

A `RUNNING` Scene can change to `PAUSED` and back by pause and resume, or to `SLEEPING` and back by sleep and wake.

A Scene that has been stopped has status `SHUTDOWN`. It can be started again.

A Scene that has been removed (destroyed) has status `DESTROYED`. It can't be used again.

A Scene renders during `LOADING`, `CREATING`, `RUNNING` and `PAUSED`, if it is visible. `this.scene.isActive()` is `true` only while the Scene is `RUNNING`.

The statuses are constants, such as `Phaser.Scenes.RUNNING`. Read the status of a Scene with `this.scene.getStatus(key)`, or `this.sys.getStatus()` for the current Scene.

### Flowchart: Scene life cycle

```mermaid
graph TB

subgraph Stop
SceneEventShutdown>"scene.events: shutdown"]
Shutdown["Shutdown<br>Free game objects"]
end

subgraph Update
SceneUpdate["Run: Every tick<br>scene.update()"]
SceneEventPauseSleep>"scene.events: pause<br>scene.events: sleep"]
Pause["Pause: render but no update<br>Sleep: no update, no render"]
SceneEventResumeWake>"scene.events: resume<br>scene.events: wake"]
end

subgraph Create
SceneEventStart>"scene.events: start"]
SceneEventReady>"scene.events: ready"]
SceneInit["scene.init()"]
ScenePreLoad["Load assets<br>scene.preload()"]
SceneCreate["Create game objects<br>scene.create()"]
SceneEventCreate>"scene.events: create"]
end

Start((Start)) --> SceneEventStart
SceneEventStart --> SceneEventReady
SceneEventReady --> SceneInit
SceneInit --> ScenePreLoad
ScenePreLoad --> SceneCreate
SceneCreate --> SceneEventCreate
SceneEventCreate --> SceneUpdate
SceneUpdate --> SceneUpdate
SceneUpdate --> |"scene.scene.pause()<br>scene.scene.sleep()"|SceneEventPauseSleep
SceneEventPauseSleep --> Pause
Pause --> |"scene.scene.resume()<br>scene.scene.wake()"|SceneEventResumeWake
SceneEventResumeWake --> SceneUpdate

SceneUpdate --> |"scene.scene.stop()<br>scene.scene.restart()"|SceneEventShutdown
Pause --> |"scene.scene.stop()<br>scene.scene.restart()"|SceneEventShutdown
SceneEventShutdown --> Shutdown

Shutdown --> |"scene.scene.start()<br>scene.scene.launch()<br>scene.scene.restart()"|SceneEventStart
```

* `Run` : Update and render
* `Pause` : Render but no update
* `Sleep` : No update, no render
* `Stop` : Shutdown

### Changing scenes

There are a lot of ways, because it depends on what you want to do, and Phaser lets you run several Scenes at once.

#### Scene operations

The basic operation pairs are **pause ↔ resume**, **sleep ↔ wake**, and **shutdown ↔ start**.

Usually, with a typical gameplay Scene, you will enter the Scene with **start** and exit with **shutdown**. Gameplay starts over each time.

But to move to an intermission Scene and back, you might exit the gameplay Scene with **sleep** and then reenter with **wake**. It's hidden in the meantime, but then the player returns to the same state they left.

And to move to a modal Scene and back, you might exit the gameplay Scene with **pause** and then reenter with **resume**. In this case it's still visible but suspended.

With Scenes like menu or title screens that you expect the player to revisit, you have a choice of **sleep ↔ wake** or **shutdown ↔ start**. The sleep ↔ wake pattern may be more manageable. It's easier to reason about Scenes that start only once.

#### Scene control methods

You call these methods on the Scene Plugin, `this.scene`. They are queued, and run at the start of the next game step. So the other Scene isn't running yet on the line after the call.

Each takes the key of a Scene. `pause()`, `resume()`, `sleep()`, `wake()` and `stop()` act on the calling Scene if you leave the key out.

##### The simple methods

* `launch()` and `stop()` do start and shutdown.
* `sleep()` and `wake()` do sleep and wake.
* `pause()` and `resume()` do pause and resume.

##### The conditional methods

* `run()` may start, wake, or resume a Scene
* `switch()` may start or wake a Scene

##### The "double" methods

These affect both the target Scene and the calling Scene. They're convenient for moving through Scenes one at a time.

* `start()` stops the calling Scene.
* `switch()` sleeps the calling Scene.

##### start()

`start('target')` starts the target Scene and stops the calling Scene. It's equivalent to `stop().launch('target')`.

If you want to start a second Scene without stopping anything, use `launch('target')` instead.

```js
// In scene A: stop A, start B
this.scene.start('B');

// In scene B: stop B, start C
this.scene.start('C');

// In scene C: stop C, start A again
this.scene.start('A');
```

`start()` with no key restarts the calling Scene, as `restart()` does.

##### switch()

`switch('target')` starts or wakes the target Scene and sleeps the calling Scene.

```js
// In scene A: sleep A, start B
this.scene.switch('B');

// In scene B: sleep B, start C
this.scene.switch('C');

// In scene C: sleep C, *wake* A
this.scene.switch('A');
```

Here each Scene is started only once, and never shut down.

A `switch()` equivalent is

```js
this.scene.sleep();

if (this.scene.isSleeping('target'))
{
    this.scene.wake('target');
}
else
{
    this.scene.launch('target');
}
```

`switch()` **restarts** a paused Scene, never resumes it. Compare `run()`.

##### launch()

`launch()` starts or restarts the target Scene. It never resumes or wakes. Compare `run()`.

##### run()

`run()` resumes the target Scene if paused, wakes it if sleeping, restarts it if running, and starts it otherwise.

### Passing data to a scene

`start()`, `restart()`, `launch()` and `run()` take a data object as their last argument. The Scene gets it in its `init` and `create` methods.

```js
// In the menu Scene
this.scene.start('Level', { level: 3, lives: 5 });

// In the Level Scene
init (data)
{
    this.level = data.level;
    this.lives = data.lives;
}
```

`this.sys.getData()` returns the same object later.

If you start or restart a Scene with no data, it keeps the data from the last time it started. Pass `{}` to clear it.

The data you give to `pause()`, `resume()`, `sleep()` and `wake()` doesn't reach `init` or `create`, as they don't run again. It is passed to the listeners of that event, after the Scene Systems:

```js
// In another Scene
this.scene.wake('Level', { coins: 10 });

// In the Level Scene
create ()
{
    this.events.on(Phaser.Scenes.Events.WAKE, (sys, data) =>
    {
        this.coins += data.coins;
    });
}
```

The same goes for a `run()` or `switch()` which wakes or resumes the Scene.

See [Cross-Scene Communication](scenes/cross-scene-communication.md) for other ways to share data between Scenes.

### Transitions

`transition()` starts the target Scene, runs both Scenes together for a time, then stops the calling Scene. It draws nothing itself. Add the effect you want, such as a Camera fade:

```js
// In the Scene going out
if (this.scene.transition({ target: 'Level2', duration: 500, data: { level: 2 } }))
{
    this.cameras.main.fadeOut(500);
}

// In the create method of Level2
this.cameras.main.fadeIn(500);
```

It returns `false`, and does nothing, if the target Scene doesn't exist, is already running, or if either Scene is already in a transition.

The config has these properties:

* `target` : The key of the Scene to transition to.
* `duration` : How long the transition lasts, in ms. The default is 1000.
* `sleep` : `true` sends the calling Scene to sleep at the end. `false`, the default, stops it.
* `remove` : `true` removes the calling Scene from the Scene Manager at the end.
* `allowInput` : `true` lets both Scenes take input during the transition. The default is `false`.
* `moveAbove`, `moveBelow` : Moves the target Scene to be above, or below, the calling Scene.
* `data` : Passed to the `init` and `create` methods of the target Scene, or to its `wake` event if it was asleep.
* `onStart`, `onStartScope` : A callback invoked when the transition starts, with `(fromScene, toScene, duration)`.
* `onUpdate`, `onUpdateScope` : A callback invoked each frame of the transition, with `(progress)`, a value from 0 to 1.

### Cleaning up when a scene shuts down

A Scene instance is kept when it stops, and used again when it starts. When a Scene shuts down, it destroys its Game Objects, tweens, timers, physics world and input listeners. It doesn't remove:

* listeners you added to `this.events`, the Scene's own emitter. A listener added in `create` is added again each time the Scene starts.
* listeners you added to anything global: `this.registry.events`, `this.scale`, `this.game.events`, `this.sound`, `this.textures`, or the `events` of another Scene.
* sounds made with `this.sound.add`, which belong to the game.

Remove these on the `SHUTDOWN` event, which is emitted each time the Scene stops or restarts. The `DESTROY` event is emitted only when the Scene is removed from the game.

```js
create ()
{
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
    });
}
```

Never call `this.events.removeAllListeners()`. The Scene's own systems listen to `this.events`, and the Scene stops working without them.

### Problems restarting a scene

Some common causes:

* Your own state variables haven't been reset
* You're working on an invalid object from the last time the Scene ran, such as a Game Object or Camera
  * Often, a destroyed Game Object's method is still registered to an event emitter

#### Example: bad state after restart

```js
let gameOver = false;

function update ()
{
    if (gameOver)
    {
        // GAME OVER :(
    }
}
```

After restarting the Scene it's _GAME OVER_ immediately, because the `gameOver` variable hasn't been reset. Rewrite as

```js
let gameOver;

function init ()
{
    gameOver = false;
}

function update ()
{
    if (gameOver)
    {
        // GAME OVER :(
    }
}
```

In a Scene class, you might introduce the same problem in the Scene constructor, which only runs once:

```js
class Scene extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.gameOver = false;
    }
}
```

Rewrite it similarly:

```js
class Scene extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.gameOver;
    }

    init ()
    {
        this.gameOver = false;
    }
}
```

#### Example: invalid game objects after restart

```js
const sprites = [];

function create ()
{
    sprites.push(this.physics.add.sprite(/*…*/));
}

function update (time)
{
    for (const sprite of sprites)
    {
        sprite.setVelocity(1, 1);
        // > TypeError: undefined is not an object (evaluating 'this.body.setVelocityX')
    }
}
```

Here you get an error after restarting the Scene. The destroyed sprites from the last run are still in the `sprites` array. Rewrite as

```js
function create ()
{
    // …

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        sprites.length = 0;
    });
}
```

### Removing a scene

If you never use a Scene again, you can remove it:

```js
this.scene.remove();
```

`remove()` takes the key of the Scene to remove. With no key, it removes the calling Scene.

#### Replacing a scene with the same key

You can't reuse the key until the original Scene is removed.

##### A scene removing itself

```js
// After destruction, `this.scene` and `this.sys.scenePlugin` are unusable.
// So we need to use the manager directly.
const { manager } = this.scene;

this.events.once(Phaser.Scenes.Events.DESTROY, () =>
{
    manager.add('key', newScene);
});

this.scene.remove();
```

##### A second scene removing the first

```js
sceneToRemove.events.once(Phaser.Scenes.Events.DESTROY, () =>
{
    this.scene.add('key', newScene);
});

this.scene.remove(sceneToRemove);
```

##### An alternative

Instead of juggling Scene keys, you can use dynamic keys.

```js
this.registry.set('levelSceneKey', 'level1');

this.scene.remove(this.registry.get('levelSceneKey'));

this.registry.set('levelSceneKey', 'level2');

this.scene.add(this.registry.get('levelSceneKey'), Level, true);
```

## Scene systems and plugins

Scenes have their own systems: the core plugins, which are always installed, and the default plugins, which are installed unless you turn them off. Phaser's own are listed in `Phaser.Plugins.DefaultPlugins.CoreScene` and `Phaser.Plugins.DefaultPlugins.DefaultScene`. Every Scene plugin you add in the game config is a default plugin too.

The `plugins` array in a Scene config replaces the default list for that Scene. So a Scene which lists its plugins must also list the Scene plugins from the game config which it needs:

```js
new Phaser.Scene({
    plugins: [
        ...Phaser.Plugins.DefaultPlugins.DefaultScene,
        'SomeOtherPluginKey'
    ]
});
```

You can also remove default plugins this way:

```js
new Phaser.Scene({
    // "DataManagerPlugin", "Loader", and "LightsPlugin" are omitted.
    plugins: [ 'Clock', 'InputPlugin', 'TweenManager' ]
});
```

Physics plugins are different. They are installed in a Scene if the game config's `physics.default` is `'arcade'` or `'matter'`, or if the Scene config includes a `physics.arcade` or `physics.matter` config object (even if empty).

### Table: Systems and plugins

The table below lists the systems and plugins (in bold) and the references to global systems.

These can be [mapped onto different property names](#scene-injection-map) if you like.

| Scene        | Systems           | Notes                                      |
| ------------ | ----------------- | ------------------------------------------ |
| **add**      | sys.add           | Core plugin                                |
| anims        | sys.anims         |                                            |
| cache        | sys.cache         |                                            |
| **cameras**  | sys.cameras       | Core plugin                                |
| **children** | sys.displayList   | Core plugin                                |
| **data**     | sys.data          | Default plugin                             |
| **events**   | sys.events        | Core plugin. Different from `game.events`. |
| game         | sys.game          |                                            |
| **input**    | sys.input         | Default plugin                             |
| **lights**   | sys.lights        | Default plugin                             |
| **load**     | sys.load          | Default plugin                             |
| **make**     | sys.make          | Core plugin                                |
| **matter**   | sys.matterPhysics | Optional plugin                            |
| **physics**  | sys.arcadePhysics | Optional plugin                            |
| plugins      | sys.plugins       |                                            |
| registry     | sys.registry      |                                            |
| renderer     | sys.renderer      |                                            |
| scale        | sys.scale         |                                            |
| **scene**    | sys.scenePlugin   | Core plugin                                |
| sound        | sys.sound         |                                            |
| textures     | sys.textures      |                                            |
| **time**     | sys.time          | Default plugin                             |
| **tweens**   | sys.tweens        | Default plugin                             |

The Update List is a core plugin too. It is `sys.updateList`, and isn't set as a property of the Scene.

## Rendering

Scenes render from first to last (bottom to top). The Scene on top updates first. You can rearrange them with the Scene Plugin methods `bringToTop()`, `sendToBack()`, `moveUp()`, `moveDown()`, `moveAbove()`, `moveBelow()` and `swapPosition()`, but this is unusual, except for some visual effects. Don't use these methods to "fix" visibility problems when changing Scenes. You should probably be using sleep and wake, or start and stop, instead. Remember you can add all your Scenes to the game config, and so set the rendering order there, even for Scenes that aren't started immediately.

You can toggle a Scene's visibility with `this.scene.setVisible(value, key)`. This doesn't change the Scene's status.

## Scene Events

Scene events are emitted by `scene.events`. Their names are constants in `Phaser.Scenes.Events`.

* Boot. Emitted once, when the Scene is added to the Scene Manager. Only a plugin can listen for it.

  ```js
  scene.events.on(Phaser.Scenes.Events.BOOT, (sys) => {});
  ```

* Start (Before `scene.init()`)

  ```js
  scene.events.on(Phaser.Scenes.Events.START, (sys) => {});
  ```

* Ready (After `start`)

  ```js
  scene.events.on(Phaser.Scenes.Events.READY, (sys, data) => {});
  ```

* Create (After `scene.create()`)

  ```js
  scene.events.on(Phaser.Scenes.Events.CREATE, (scene) => {});
  ```

* Every tick
  * Preupdate

    ```js
    scene.events.on(Phaser.Scenes.Events.PRE_UPDATE, (time, delta) => {});
    ```

  * Update

    ```js
    scene.events.on(Phaser.Scenes.Events.UPDATE, (time, delta) => {});
    ```

  * Postupdate

    ```js
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, (time, delta) => {});
    ```

  * Prerender (Before the Cameras of the Scene render)

    ```js
    scene.events.on(Phaser.Scenes.Events.PRE_RENDER, (renderer) => {});
    ```

  * Render (After the Cameras of the Scene render)

    ```js
    scene.events.on(Phaser.Scenes.Events.RENDER, (renderer) => {});
    ```

* State changed
  * Pause (from `scene.scene.pause()`)

    ```js
    scene.events.on(Phaser.Scenes.Events.PAUSE, (sys, data) => {});
    ```

  * Resume (from `scene.scene.resume()`)

    ```js
    scene.events.on(Phaser.Scenes.Events.RESUME, (sys, data) => {});
    ```

  * Sleep (from `scene.scene.sleep()`)

    ```js
    scene.events.on(Phaser.Scenes.Events.SLEEP, (sys, data) => {});
    ```

  * Wake (from `scene.scene.wake()`)

    ```js
    scene.events.on(Phaser.Scenes.Events.WAKE, (sys, data) => {});
    ```

  * Stop/shutdown (from `scene.scene.stop()`)

    ```js
    scene.events.on(Phaser.Scenes.Events.SHUTDOWN, (sys, data) => {});
    ```

    * **Free-up any resources that may be in use by this scene**
* Destroy (from `scene.scene.remove()`)

  ```js
  scene.events.on(Phaser.Scenes.Events.DESTROY, (sys) => {});
  ```

* Game object added to scene
  * Add

    ```js
    scene.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, (gameObject, scene) => {});
    ```

  * Remove

    ```js
    scene.events.on(Phaser.Scenes.Events.REMOVED_FROM_SCENE, (gameObject, scene) => {});
    ```

* Transitions
  * Transition out. Emitted by the Scene which called `transition()`.

    ```js
    scene.events.on(Phaser.Scenes.Events.TRANSITION_OUT, (targetScene, duration) => {});
    ```

  * Transition init, start and wake. Emitted by the target Scene: `TRANSITION_INIT` after its `init()`, if it has one, then `TRANSITION_START` after its `create()`, or `TRANSITION_WAKE` if it was asleep.

    ```js
    scene.events.on(Phaser.Scenes.Events.TRANSITION_START, (fromScene, duration) => {});
    ```

  * Transition complete. Emitted by the target Scene when the transition ends.

    ```js
    scene.events.on(Phaser.Scenes.Events.TRANSITION_COMPLETE, (fromScene) => {});
    ```

A Scene has no resize event. Listen for `Phaser.Scale.Events.RESIZE` on `this.scale` instead. See [Scale Manager](scale-manager.md).

## Author Credits

Content on this page includes work by:

* [RexRainbow](https://github.com/rexrainbow)
* [samme](https://github.com/samme)
