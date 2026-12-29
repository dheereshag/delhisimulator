# Zone

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/zone) · [Guide](../../README.md)

A Zone is a rectangle with a position and a size, and nothing to draw. It has no texture and never appears on screen, but it is on the display list, and can be moved, turned and scaled like any other Game Object.

Use a Zone for an area the player can click or tap which has no picture of its own, for a place to drop dragged Game Objects, for a trigger area in a physics world, or as an area to align other Game Objects in.

## Add a zone

```javascript
const zone = this.add.zone(x, y, width, height);
```

- `x`, `y` : The position of the Zone. Its origin is the center, as for an Image.
- `width`, `height` : The size of the Zone. The width is 1 if you leave it out, and the height is the same as the width if you leave that out.

Add a zone from a config

```javascript
const zone = this.make.zone({
    x: 0,
    y: 0,
    width: 200,
    height: 100
});
```

`this.make.zone` adds the Zone to the display list, as `this.add.zone` does. Set `add: false` in the config to leave it off. Before Phaser 4.3 it never added the Zone, and read only `x`, `y`, `width` and `height` from the config.

## Custom class

```javascript
class MyZone extends Phaser.GameObjects.Zone {
    constructor(scene, x, y, width, height) {
        super(scene, x, y, width, height);
        // ...
        scene.add.existing(this);
    }
    // ...
}
```

```javascript
const zone = new MyZone(this, x, y, width, height);
```

## Size

```javascript
zone.setSize(width, height);

const width = zone.width;
const height = zone.height;
```

`setSize` also resizes the hit area of an interactive Zone, if that hit area was made from the size of the Zone. Pass `false` as a third argument to leave the hit area as it is.

The display size is the size after scaling. Setting it changes the scale of the Zone.

```javascript
zone.setDisplaySize(width, height);

const displayWidth = zone.displayWidth;
const displayHeight = zone.displayHeight;
```

## Other properties

A Zone has a position, rotation, scale, origin, depth, scroll factor and visibility, and `getBounds`. See [game object](../gameobjects.md).

```javascript
zone.setPosition(x, y).setOrigin(0, 0).setScrollFactor(0);

const bounds = zone.getBounds();    // A Phaser.Geom.Rectangle
```

It has no alpha, tint or blend mode. `setAlpha` and `setBlendMode` are there so that a Zone can be a child of a Container, and do nothing.

## Input hit area

Call `setInteractive` and the Zone takes pointer events over its whole rectangle. The hit area turns and scales with the Zone.

```javascript
const zone = this.add.zone(512, 384, 300, 120).setInteractive();

zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, (pointer, localX, localY) =>
{
    //  localX and localY are measured from the top left of the Zone
});

zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => {});
zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {});
```

Pass a config for a hand cursor:

```javascript
const zone = this.add.zone(512, 384, 300, 120).setInteractive({ useHandCursor: true });
```

Pass a shape and a function which tests it for another hit area. The shape is measured from the top left of the Zone.

```javascript
const zone = this.add.zone(512, 384, 200, 200);

zone.setInteractive(new Phaser.Geom.Circle(100, 100, 100), Phaser.Geom.Circle.Contains);
```

A Zone can't be seen, so draw its hit area while you work:

```javascript
this.input.enableDebug(zone, 0xff00ff);
```

See [input](../input.md) for the pointer events.

## Drop zone

A drop zone is an interactive Game Object which dragged Game Objects can be dropped on. `setDropZone` makes the whole rectangle of the Zone a drop zone.

```javascript
const zone = this.add.zone(700, 300, 160, 220).setDropZone();
```

Dragged Game Objects then send drop events:

```javascript
const card = this.add.image(200, 300, 'card').setInteractive({ draggable: true });

this.input.on(Phaser.Input.Events.DRAG, (pointer, gameObject, dragX, dragY) =>
{
    gameObject.setPosition(dragX, dragY);
});

this.input.on(Phaser.Input.Events.DRAG_ENTER, (pointer, gameObject, dropZone) => {});
this.input.on(Phaser.Input.Events.DRAG_LEAVE, (pointer, gameObject, dropZone) => {});

this.input.on(Phaser.Input.Events.DROP, (pointer, gameObject, dropZone) =>
{
    gameObject.setPosition(dropZone.x, dropZone.y);
});

this.input.on(Phaser.Input.Events.DRAG_END, (pointer, gameObject, dropped) =>
{
    if (!dropped)
    {
        gameObject.setPosition(gameObject.input.dragStartX, gameObject.input.dragStartY);
    }
});
```

`setDropZone` does nothing to a Zone which is already interactive. Set `zone.input.dropZone = true` on one of those.

### Rectangle drop zone

```javascript
const zone = this.add.zone(700, 300, 160, 220).setRectangleDropZone(160, 220);
```

The rectangle starts at the top left of the Zone, so give it the width and height of the Zone to cover it.

### Circle drop zone

```javascript
const zone = this.add.zone(600, 300).setCircleDropZone(128);
```

The circle is centered on the `x` and `y` of the Zone, whether or not the Zone has a size.

> **Note**
>
> Before Phaser 4.3 the circle was centered on the top left of the Zone, so on a Zone with a size it was out by half that size.

### Drop zone of another shape

Pass a shape and a function which tests it, as for `setInteractive`. This is a circle in the middle of a Zone which has a size:

```javascript
const zone = this.add.zone(600, 300, 256, 256);

zone.setDropZone(new Phaser.Geom.Circle(128, 128, 128), Phaser.Geom.Circle.Contains);
```

## Physics overlap trigger

Give a Zone an Arcade Physics body and it becomes a trigger area: a door, a checkpoint, a pool of lava. The body takes the size of the Zone.

```javascript
const zone = this.add.zone(600, 400, 200, 120);

this.physics.add.existing(zone, true);    // true: a static body

this.physics.add.overlap(player, zone, (player, zone) =>
{
    //  Called on every step the two overlap
});
```

To ask whether they overlap now, such as in `update`:

```javascript
const inside = this.physics.overlap(player, zone);
```

A static body doesn't follow its Zone. After you move or resize the Zone, call:

```javascript
zone.body.updateFromGameObject();
```

For a trigger which moves, leave out the `true` for a dynamic body, and turn its gravity off:

```javascript
this.physics.add.existing(zone);

zone.body.setAllowGravity(false);
```

See [arcade physics](../physics/arcade.md).

## Align in a zone

A Zone has a size and bounds, so it can stand for an area of the screen to align Game Objects in.

```javascript
const { width, height } = this.scale;
const screen = this.add.zone(width / 2, height / 2, width, height);

Phaser.Display.Align.In.TopRight(scoreText, screen);
Phaser.Display.Align.In.BottomCenter(button, screen);
```

## Tutorials

- [Logic Deduction](https://phaser.io/tutorials/game-mechanics/logic-deduction): a minefield grid with a Zone over each cell to take the clicks
- [Area Control](https://phaser.io/tutorials/game-mechanics/area-control): a territory board with a Zone as the hit area of each region
