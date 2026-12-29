# Cross Scene Communication

[Original](https://phaser.io/oss/docs/phaser/concepts/scenes/cross-scene-communication) · [Guide](../../README.md)

Now we know how to create and configure Scenes, let's get them talking to each other. There are several ways to do this: calling a function directly, listening for an event, or exchanging data through the registry. We'll cover each in turn.

To give data to a Scene when you start it, see [Passing data to a scene](../scenes.md#passing-data-to-a-scene).

### Calling a Scene Function

First we'll create two basic Scenes:

```js
class SceneA extends Phaser.Scene
{
    constructor ()
    {
        super('MyFirstScene');
    }

    preload ()
    {
        this.load.image('asuna', 'assets/sprites/asuna_by_vali233.png');
    }

    create ()
    {
        this.input.on(Phaser.Input.Events.POINTER_UP, this.clickHandler, this);

        this.add.text(10, 10, 'Click to get image', { font: '16px Courier', fill: '#00ff00' }).setDepth(1000);
    }

    clickHandler ()
    {
        const sceneB = this.scene.get('MySecondScene');

        const position = sceneB.getPosition();

        this.add.image(position.x, position.y, 'asuna');
    }
}

class SceneB extends Phaser.Scene
{
    constructor ()
    {
        super('MySecondScene');
    }

    getPosition ()
    {
        const x = Phaser.Math.Between(0, this.scale.width);
        const y = Phaser.Math.Between(0, this.scale.height);

        return new Phaser.Math.Vector2(x, y);
    }
}
```

Here `SceneA` listens for pointer events. When it receives one, it calls the `clickHandler` method. In there we get a reference to SceneB, using its key, which is `MySecondScene`. Once we have that, we can call any of its methods. In this case we call `getPosition`, which returns a Vector2 with a random location in it. We then add an image at that location.

It's a small example, but it shows the idea: any method defined on a Scene can be called by any other Scene. The Scene doesn't need to be running. It only needs to have been added to the game.

### Listening for Scene Events

In this example, instead of calling a function on SceneB directly, SceneB listens for events from SceneA. The set-up is the same as before, but the click handler is different:

```js
class SceneA extends Phaser.Scene
{
    constructor ()
    {
        super('GameScene');
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.image('crate', 'assets/sprites/crate.png');
    }

    create ()
    {
        const { width, height } = this.scale;

        this.add.image(width / 2, height / 2, 'bg');

        for (let i = 0; i < 64; i++)
        {
            const x = Phaser.Math.Between(0, width);
            const y = Phaser.Math.Between(0, height);

            this.add.image(x, y, 'crate').setInteractive();
        }

        this.input.on(Phaser.Input.Events.GAMEOBJECT_UP, this.clickHandler, this);
    }

    clickHandler (pointer, box)
    {
        //  Disable our box
        box.input.enabled = false;
        box.setVisible(false);

        //  Dispatch a Scene event
        this.events.emit('addScore');
    }
}
```

When a box is clicked, we emit the `addScore` event. Our SceneB looks like this:

```js
class SceneB extends Phaser.Scene
{
    constructor ()
    {
        super({ key: 'UIScene', active: true });
    }

    init ()
    {
        this.score = 0;
    }

    create ()
    {
        //  Our Text object to display the Score
        this.info = this.add.text(10, 10, 'Score: 0', { font: '48px Arial', fill: '#000000' });

        //  Grab a reference to the Game Scene
        const ourGame = this.scene.get('GameScene');

        //  Listen for events from it
        ourGame.events.on('addScore', this.addScore, this);

        //  Stop listening when this Scene shuts down
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            ourGame.events.off('addScore', this.addScore, this);
        });
    }

    addScore ()
    {
        this.score += 10;

        this.info.setText('Score: ' + this.score);
    }
}
```

It creates a Text object to display the score, gets a reference to SceneA and then listens for `addScore` events from it. When it receives one, it updates its score and the Text object.

The event emitter of SceneA lasts as long as SceneA does, so SceneB removes its listener when it shuts down. If it didn't, the listener would be added again each time SceneB started, and the score would go up twice for one click.

The advantage of this approach is that SceneA is not tightly coupled to SceneB. As long as the event names don't change, SceneA can emit its events, and any Scene which is interested in them picks them up. However, SceneB is still coupled to SceneA, as it needs a reference to it to listen to its event emitter. We can avoid this by using the Game Registry.

### Exchange Data via the Game Registry

We're going to expand on the previous example. This time we use the Game Registry, which is a Data Manager that belongs to the Game, to exchange data. This is SceneA, our GameScene. It's the same as before, except we tint every other box red. If you click a red box, you lose one of your lives. If you click a normal box, you gain a point:

```js
class SceneA extends Phaser.Scene
{
    constructor ()
    {
        super('GameScene');
    }

    init ()
    {
        this.score = 0;
        this.lives = 6;
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.image('crate', 'assets/sprites/crate.png');
    }

    create ()
    {
        const { width, height } = this.scale;

        //  Store the score and lives in the Game Registry
        this.registry.set('score', this.score);
        this.registry.set('lives', this.lives);

        this.add.image(width / 2, height / 2, 'bg');

        for (let i = 0; i < 64; i++)
        {
            const x = Phaser.Math.Between(0, width);
            const y = Phaser.Math.Between(0, height);

            const box = this.add.image(x, y, 'crate').setInteractive();

            if (i % 2)
            {
                box.setTint(0xff0000);
            }
        }

        this.input.on(Phaser.Input.Events.GAMEOBJECT_UP, this.clickHandler, this);
    }

    clickHandler (pointer, box)
    {
        if (this.lives === 0)
        {
            return;
        }

        //  Disable our box
        box.input.enabled = false;
        box.setVisible(false);

        //  If the box was tinted red, you lose a life
        if (box.tintTopLeft === 0xff0000)
        {
            this.lives--;
            this.registry.set('lives', this.lives);
        }
        else
        {
            this.score++;
            this.registry.set('score', this.score);
        }
    }
}
```

As the boxes are clicked, we update the values in the registry with `registry.set`.

Now to SceneB. This Scene is the same as before, except we've added another Text object to display the lives remaining:

```js
class SceneB extends Phaser.Scene
{
    constructor ()
    {
        super({ key: 'UIScene', active: true });
    }

    create ()
    {
        //  Our Text objects to display the Score and Lives
        this.scoreText = this.add.text(10, 10, 'Score: 0', { font: '32px Arial', fill: '#000000' });
        this.livesText = this.add.text(10, 48, 'Lives: 6', { font: '32px Arial', fill: '#000000' });

        //  Call our method every time a value in the Registry changes
        this.registry.events.on(Phaser.Data.Events.CHANGE_DATA, this.updateData, this);

        //  The Registry outlives this Scene, so stop listening when it shuts down
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            this.registry.events.off(Phaser.Data.Events.CHANGE_DATA, this.updateData, this);
        });
    }

    updateData (parent, key, data)
    {
        if (key === 'score')
        {
            this.scoreText.setText('Score: ' + data);
        }
        else if (key === 'lives')
        {
            this.livesText.setText('Lives: ' + data);
        }
    }
}
```

It listens for the `changedata` event from the Registry, and calls `updateData` when it receives one. This method is sent the parent, which is the owner of the Data Manager, in this case the Game. Then it gets the key of the entry that changed, and its new value. A fourth argument holds the previous value.

By checking the key we can tell if the score or the lives changed, and update the right Text object.

The `changedata` event is only emitted for a key which already has a value. The first time a key is set, the Registry emits `setdata` instead. To listen for one key only, use `Phaser.Data.Events.CHANGE_DATA_KEY + 'score'`, which is the event `changedata-score`. Its listener is sent `(parent, value, previousValue)`. See [Data Manager](../data-manager.md).

Using the Game Registry gives us a fully decoupled way for Scenes to communicate.

## Scene Updating and Rendering

The Game owns the truly global classes. Two of these are the renderer and the Scene Manager. When the game steps, usually from a Request Animation Frame update in the browser, it tells the Scene Manager to update. The Scene Manager looks after all Scenes in your game. It can add new ones, start and stop them, and it updates them when the game tells it to.

Scenes are stored in the Scene Manager in a list. The order of the Scenes in this list controls two things: the order in which Scenes are rendered, and the order in which they are updated.

Each game step, the Scene Manager iterates through all of its Scenes in _reverse_ order, updating each one in turn. It checks that the Scene is active (it hasn't been paused, sent to sleep or shut down) and then tells the Scene Systems to update. This tells all Scene plugins to update, which tell all Game Objects to update, and so on. Everything your Scene does that isn't rendering happens at this point.

Once the update loop has finished, the Scene Manager iterates through all Scenes, from back to front, rendering each one. It passes the Renderer to each Scene, which hands it to the Scene's Camera Manager. The Camera Manager draws the Scene with it, taking in every Camera, everything they can see and any effects running on them.

### Scene List

The drawing order is important. If you add three Scenes to the Scene Manager, it draws them in the order in which they were _added_, from back to front. The first Scene added is at the very back of the display, and the last Scene added draws over the top of it, at the front. It works like a display list, and you can change it in the same way, which we'll cover in the next section. Here's a simplified example which shows the effect of adding several Scenes.

Here's our first Scene. All it does is draw a rectangle with a letter on it:

```js
class SceneA extends Phaser.Scene
{
    constructor ()
    {
        super({ key: 'SceneA', active: true });
    }

    create ()
    {
        const graphics = this.add.graphics();

        graphics.fillStyle(0xff3300, 1);

        graphics.fillRect(100, 200, 600, 300);
        graphics.fillRect(100, 100, 100, 100);

        this.add.text(120, 110, 'A', { font: '96px Courier', fill: '#000000' });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#392542',
    parent: 'phaser-example',
    scene: [ SceneA ]
};

const game = new Phaser.Game(config);
```

If you run the code as it is, you'll see a red rectangle with a tab at its top left, marked 'A'.

Now, let's add another Scene. It does the same again, but with a different color, and its tab is further to the right:

```js
class SceneB extends Phaser.Scene
{
    constructor ()
    {
        super({ key: 'SceneB', active: true });
    }

    create ()
    {
        const graphics = this.add.graphics();

        graphics.fillStyle(0xff9933, 1);

        graphics.fillRect(100, 200, 600, 300);
        graphics.fillRect(200, 100, 100, 100);

        this.add.text(220, 110, 'B', { font: '96px Courier', fill: '#000000' });
    }
}
```

We add the new Scene to the scene array in the Game Config:

```js
scene: [ SceneA, SceneB ]
```

Now the orange rectangle of Scene B covers the red rectangle of Scene A, and both tabs show.

Scene B appears over the top of Scene A because it comes second in the scene array of the Game Config. If you swap the order in this array, Scene A appears on top.

We'll add one more Scene. Scene C is the same again, with its own color and tab:

```js
scene: [ SceneA, SceneB, SceneC ]
```

Scene C draws over the other two. Swap any of those elements around and you change the order in which they are rendered and updated. You're not limited to the order of the Scenes in your config. You can change it with the Scene Plugin, as shown below.

### Scene List Input

The Scene Manager iterates through the Scenes in reverse order when updating them because of input. A UI Scene is usually the top-most Scene in the display, as you want the UI to sit over the top of the game. Imagine you have an interactive object in your game, such as a clickable area, and the UI overlaps it. You'd nearly always want the UI to receive the input event, not the object under it. By iterating in reverse, the Input Plugin processes the top-most items on the display list _and_ the top-most Scenes on the scene list first.

By default, if a Scene at the top of the scene list receives _and handles_ an input event, all of the Scenes below it skip their input processing. You can change this by calling `this.input.setGlobalTopOnly(false)` from any Scene. Every Scene then processes input, whatever its position in the scene list.

## Controlling Scene Order

The Scene Plugin has methods which control the order of the Scenes in the scene list. Their position in the list sets the order in which they are drawn. You can't always know the order of your Scenes when you create them, or which Scenes will run at the same time, so you need to be able to change it.

Do all of your work with Scenes through the Scene Plugin. Every Scene owns an instance of this core plugin, and it acts as an interface to the Scene Manager. You should rarely, if ever, use the Scene Manager directly.

In short, use `this.scene` and **not** `this.game.scene`.

The Scene Plugin has more methods than the Scene Manager. For example, you can call `this.scene.restart` or `this.scene.launch` on the Scene Plugin, but _not_ on the Scene Manager. If you call a method and it doesn't exist, check that you're not going in through `game` by mistake.

### Moving Scenes

There are 7 commands you can use to arrange the Scene List:

```js
bringToTop()
sendToBack()
moveUp()
moveDown()
moveAbove()
moveBelow()
swapPosition()
```

You call these methods on the Scene Plugin:

```js
this.scene.bringToTop();
```

If you give no argument, the action takes place on the current Scene, the one from which you called the method. So the code above moves the current Scene to the top of the Scene List, if it is not already there.

You can give a Scene to move:

```js
this.scene.bringToTop('SceneB');
```

This moves the Scene with the key `SceneB` to the top of the Scene List. As well as a string, you can pass a reference to the Scene itself.

The `moveAbove` and `moveBelow` methods need a target Scene:

```js
this.scene.moveAbove('Game', 'PauseScreen');
```

The code above moves the `PauseScreen` Scene to be above the `Game` Scene in the Scene List. If you leave out the second argument, it moves the current (calling) Scene to be above the `Game` Scene.

`swapPosition` swaps the places of two Scenes in the list. If you leave out the second argument, it swaps the first Scene with the current one.

If you call one of these methods while the Scenes are updating, it runs at the start of the next game step.

### Scene Ordering Demo

With these methods you can build complete Scene layouts. The Phaser examples have a demo which shows this, as it's easier to see running than to read about.

The demo has 7 Scenes. One of them is the Controller Scene, which holds the UI you use to change the other Scenes. The other Scenes are graphical effects, made from a set of sci-fi game graphics: a rotating nebula, a glowing sun, an asteroid field, a planet, a space ship with an exhaust trail and some spinning space mines.

The code for this example is in the [Phaser examples repo](https://github.com/phaserjs/examples), in the `public/src/scenes/moving scenes demo` folder. This guide only covers the parts which move Scenes.

The UI lets you select a Scene, then move it around the Scene List, and toggle its active state and its visibility. The buttons on the left select a Scene. The one with the light on is the current Scene, and its name is shown in the LCD screen. Below that is the index it holds in the Scene List. A Scene with a low index renders at the back. The d-pad changes this position. The two toggles on the right control the visible and active state of the selected Scene.

All of the code for this UI is in the `Controller.js` file. It's a few images and input events, and in the events you can see how the Controller Scene links to the target Scene.

With the controls you can rearrange the Scenes. For example, you can hide the Nebula, bring the sun right to the front and make the ship fly behind the planet.

## Spawning Multiple Scenes

So far we have worked on the basis of one class to one Scene. That doesn't have to be the case. You can create many instances of the same Scene class, all running at the same time.

Here's a basic Scene class called `Spawn`:

```js
class Spawn extends Phaser.Scene
{
    constructor (handle)
    {
        super(handle);
    }

    create ()
    {
        this.add.image(0, 0, 'phaserRulez');
    }
}
```

Rather than adding this to the scene array in the Game Config, let's create an instance of it at run-time:

```js
const key = 'Spawn1';
const spawned = new Spawn(key);

this.scene.add(key, spawned, true);
```

We define a key, create a new Spawn instance and then add it to the Scene Manager. The final argument tells the Scene Manager to start it at once.

Now, imagine that in a loop:

```js
for (let i = 0; i < 10; i++)
{
    const key = 'Spawn' + i;
    const spawned = new Spawn(key);

    this.scene.add(key, spawned, true);
}
```

Now you've got 10 copies of the Spawn Scene running. You can get any of them by its key:

```js
const ref = this.scene.get('Spawn5');
```

Once you have a reference to the Scene, you can control it like any other. Move it around the Scene List, pause it, hide it and so on.

There's one more thing to cover before the demo which shows all of this: how Scenes render.

### Scene Rendering

The order of a Scene in the Scene List controls when it renders, and its visible state controls if it renders at all. There's one more thing to consider: the visual size of the Scene.

By default, a new Scene is the same size as your game. It creates its own Camera Manager, and the default Camera is set to the size of your game. You can change that by setting the size of the default Camera:

```js
class MiniScene extends Phaser.Scene
{
    constructor (handle)
    {
        super(handle);
    }

    create ()
    {
        this.cameras.main.setViewport(0, 0, 300, 200);
    }
}
```

This gives the Scene one Camera which is 300 x 200 pixels in size, with its top-left at 0 x 0. We can now add whatever we like to the Scene, such as graphics, images, animations and physics, but they only render within the 300 x 200 window. Everything else is clipped away.

In this code the Scene has a fixed size and a fixed position. You can move it by moving the main Camera:

```js
this.cameras.main.setPosition(128, 256);
```

Now the Scene renders at 128 x 256. It is still 300 x 200 in size. We only changed where it renders within the game canvas. Scenes can be placed anywhere, and stacked on top of each other as much as you like.

So Scenes can have a size other than the size of the game canvas, and you can position them anywhere. The final demo uses both.

### Multi Scene Demo

This demo spawns multiple Scenes and moves them around the canvas. It is a mock desktop, based on the [Amiga workbench](https://en.wikipedia.org/wiki/Workbench_(AmigaOS)). As with the previous demo, each Scene is in its own file, in the `public/src/scenes/multi demo` folder of the examples repo.

You see an emulated Amiga desktop with a single disk icon. Clicking the icon opens a window with six demo icons in it. Clicking one of those launches that demo. You can click the demo icons as many times as you like, and each click spawns another copy of the demo. You can drag any of the windows around, and doing so brings the window to the top of the Scene List.

The windows show controls for resizing and closing them, but the demo doesn't implement those.

The six demos you can launch are:

1. **Eyes** - a pair of googly eyes that follow the pointer around the screen.
2. **Starfield** - a classic demo effect using a Blitter to draw some stars.
3. **Juggler** - an example of a looped animation playing.
4. **Boing** - a small physics demo. The ball bounces within an Arcade Physics world set to the size of the window.
5. **Clock** - a real clock based on your system time.
6. **Invaders** - a playable Space Invaders game. Use the left and right cursor keys to move the ship. It fires by itself. Spawn several of these and you can play them all at once.

Every window that opens is a Scene in its own right, isolated from everything else.

The code for each Scene is quite simple. The Controller is the Scene which handles the 'desktop' and preloads all of the files for the demos. It then manages the windows as they open. As with the Scene Ordering demo, there's little in the Controller beyond images and input events, but one part is worth covering in more detail: how to drag the Scenes around.

### How the Scene dragging is done

There are many ways to get this effect. The demo works like this. When you click a demo icon, such as the Juggler, it calls this function:

```js
createWindow (func)
{
    const x = Phaser.Math.Between(400, 600);
    const y = Phaser.Math.Between(64, 128);

    const handle = 'window' + this.count++;

    const win = this.add.zone(x, y, func.WIDTH, func.HEIGHT).setInteractive().setOrigin(0);

    const demo = new func(handle, win);

    this.input.setDraggable(win);

    win.on(Phaser.Input.Events.GAMEOBJECT_DRAG, function (pointer, dragX, dragY)
    {
        this.x = dragX;
        this.y = dragY;

        demo.refresh();
    });

    this.scene.add(handle, demo, true);
}

this.createWindow(Juggler);
```

We pass in the Scene class we want to spawn. The function gives it a new key, such as `window7`, and creates a Zone Game Object in the Controller Scene. This Zone has the same position and the same size as the Scene that was created. It is set to be interactive and draggable. We listen for its drag event, and then call the `refresh` method of the Scene it is linked to:

```js
refresh ()
{
    this.cameras.main.setPosition(this.parent.x, this.parent.y);

    this.scene.bringToTop();
}
```

`refresh` moves the Camera of the Scene to the position of the Zone, and brings the Scene to the top.

Zones are Game Objects which don't render. They have no visual properties and take up no rendering time, but you can still make them interactive, and click or drag them. The demo uses this to link the invisible Zone to the visible Scene.

It means you can drag the window from any point, not only from the title bar as in a real OS. You could change that by giving the Zone a smaller height. Or you could let the Scene handle the input events itself, and drag it from there.
