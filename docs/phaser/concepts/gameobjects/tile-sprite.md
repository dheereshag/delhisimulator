# Tile Sprite

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/tile-sprite) · [Guide](../../README.md)

A TileSprite is a Sprite that has a repeating texture.

The texture can be scrolled, scaled and rotated independently of the TileSprite itself. It wraps automatically, so you can make game backdrops from seamless textures.

Don't make a TileSprite larger than the canvas of your game. For a large repeating background which scrolls across the whole map, make a TileSprite which fits the canvas, and scroll its texture with `tilePosition` as the player moves. Use `tileScale` to change the scale of the texture. Don't resize the TileSprite itself, or make it larger than it needs to be. In the Canvas Renderer a TileSprite draws to a canvas of its own size, so a very large one uses a lot of memory.

In Phaser 4 the texture of a TileSprite can be any size in WebGL. It doesn't need to be a power of two, and a texture of another size is no longer blurred. The texture can also be a frame of a texture atlas or a sprite sheet, and a compressed texture.

## Load texture

```javascript
this.load.image(key, url);
```

Reference: [load image](../loader.md#image)

## Add tile sprite object

```javascript
const image = this.add.tileSprite(x, y, width, height, textureKey);
// const image = this.add.tileSprite(x, y, width, height, textureKey, frame);
```

- `width`, `height` : The size of the TileSprite. If `0`, the size of the texture frame is used.
- `frame` : A frame of the texture, to repeat that frame alone.

Add tile sprite from a config object

```javascript
const image = this.make.tileSprite({
    x: 0,
    y: 0,
    width: 512,
    height: 512,
    key: '',
    // frame: '',

    // angle: 0,
    // alpha: 1
    // flipX: true,
    // flipY: true,
    // scale : {
    //    x: 1,
    //    y: 1
    //},
    // origin: {x: 0.5, y: 0.5},

    add: true
});
```

## Custom class

- Define class

    ```javascript
    class MyTileSprite extends Phaser.GameObjects.TileSprite {
        constructor(scene, x, y, width, height, texture, frame) {
            super(scene, x, y, width, height, texture, frame);
            // ...
            scene.add.existing(this);
        }
        // ...

        // preUpdate(time, delta) {
        //     super.preUpdate(time, delta);
        // }
    }
    ```

  - `scene.add.existing(gameObject)` : Adds an existing Game Object to the Scene.
    - If the Game Object renders, it will be added to the Display List.
    - If it has a `preUpdate` method, it will be added to the Update List.
  - A TileSprite has its own `preUpdate`, which updates its animation. If you add one, call `super.preUpdate(time, delta)` in it.
- Create instance

    ```javascript
    const image = new MyTileSprite(this, x, y, width, height, texture, frame);
    ```

## Properties of tiles

- Position

    ```javascript
    image.setTilePosition(x, y);
    ```

    or

    ```javascript
    image.tilePositionX = x;
    image.tilePositionY = y;
    ```

    To scroll the texture, change the position in `update`:

    ```javascript
    update (time, delta)
    {
        this.background.tilePositionX += 0.1 * delta;
    }
    ```

- Scale

    ```javascript
    image.setTileScale(scaleX, scaleY);
    ```

    or

    ```javascript
    image.tileScaleX = scaleX;
    image.tileScaleY = scaleY;
    ```

    If you leave out `scaleY`, it is the same as `scaleX`.

- Rotation

    ```javascript
    image.setTileRotation(radians);
    ```

    or

    ```javascript
    image.tileRotation = radians;
    ```

    Added in Phaser 4. This turns the texture inside the TileSprite. The TileSprite itself doesn't turn.

## Frame

```javascript
image.setFrame(frame);
```

A TileSprite repeats one frame of its texture. `setFrame` changes which.

## Animation

A TileSprite has an `anims` property, the same as a [Sprite](sprite.md). Play an animation and its frames are repeated across the TileSprite.

```javascript
image.anims.play('waves');
```

## Size

```javascript
image.setSize(width, height);
```

or

```javascript
image.width = width;
image.height = height;
```

This changes the area which the texture fills. It doesn't scale the texture.

## Other properties

See [game object](../gameobjects.md)

## Create mask

`createBitmapMask` was removed in Phaser 4. To use a TileSprite as a mask, pass it to the Mask filter of the object to be masked:

```javascript
sprite.enableFilters();

sprite.filters.external.addMask(image);
```

The Mask filter needs WebGL. See [mask](../display.md#masks)

## Shader effects

A TileSprite can have filters, which replaced the `preFX` and `postFX` effects of Phaser 3:

```javascript
image.enableFilters();

image.filters.internal.addBlur();
```

Filters need WebGL. See [FX](../fx.md)

## Tutorials

- [Forced Scrolling](https://phaser.io/tutorials/game-mechanics/forced-scrolling): scrolls a starfield with `tilePositionX` behind a corridor which never stops moving
- [Escalating Difficulty](https://phaser.io/tutorials/game-mechanics/escalating-difficulty): scrolls a starfield which speeds up as the game gets harder
- [Vehicles & Mounts](https://phaser.io/tutorials/game-mechanics/vehicles-and-mounts): scrolls a mountain backdrop as the player walks, and faster when mounted
- [Fuel & Burn-Rate Trade-Offs](https://phaser.io/tutorials/game-mechanics/fuel): ties the scroll speed of a starfield to the speed of the ship
- [Upgrade Shop Between Levels](https://phaser.io/tutorials/game-mechanics/upgrade-shop-between-levels): scrolls a starfield behind the combat stages

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
