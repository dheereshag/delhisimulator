# Nine Slice

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/nine-slice) · [Guide](../../README.md)

A Nine Slice Game Object displays a texture which can be stretched both horizontally and vertically, while its corners stay a fixed size. You set the size of the corners when you create it.

This is useful for UI elements such as panels and buttons, which need to grow to fit their content without distorting the texture.

The texture you provide for this Game Object should be based on the following layout structure:

```js
     A                          B
   +---+----------------------+---+
 C | 1 |          2           | 3 |
   +---+----------------------+---+
   |   |                      |   |
   | 4 |          5           | 6 |
   |   |                      |   |
   +---+----------------------+---+
 D | 7 |          8           | 9 |
   +---+----------------------+---+
```

When changing this objects width and / or height:

- areas 1, 3, 7 and 9 (the corners) will remain unscaled
- areas 2 and 8 will be stretched horizontally only
- areas 4 and 6 will be stretched vertically only
- area 5 will be stretched both horizontally and vertically

You can also create a 3 slice Game Object:

This works in a similar way, except you can only stretch it horizontally. Therefore, it requires less configuration:

```js
     A                          B
   +---+----------------------+---+
   |   |                      |   |
 C | 1 |          2           | 3 |
   |   |                      |   |
   +---+----------------------+---+
```

When changing this objects width (you cannot change its height)

- areas 1 and 3 will remain unscaled
- area 2 will be stretched horizontally

The above configuration concept is adapted from the Pixi NineSlicePlane.

To specify a 3 slice object instead of a 9 slice you should only provide the `leftWidth` and `rightWidth` parameters. To create a 9 slice you must supply all parameters. You can't change a 9 slice into a 3 slice, or a 3 slice into a 9 slice, after it has been created.

The _minimum_ width this Game Object can be is the total of `leftWidth` + `rightWidth`. The minimum height this Game Object can be is the total of `topHeight` + `bottomHeight`. If you need to display this object at a smaller size, you can scale it.

In terms of performance, using a 3 slice Game Object is the equivalent of having 3 Sprites in a row. Using a 9 slice Game Object is the equivalent of having 9 Sprites in a row. The vertices of this object are all batched together and can co-exist with other Sprites and graphics on the display list, without incurring any additional overhead.

> **Warning**
>
> This Game Object is **WebGL only**. It draws nothing in the Canvas Renderer.

If the sizes of the slices were set in Texture Packer 7.1.0 or above, and exported with the atlas JSON, a Nine Slice reads them from the atlas. You then only need to give the texture key and the frame.

A Nine Slice doesn't support frames which Texture Packer has trimmed. Trimming stops the texture from stretching correctly.

## Load texture

```javascript
this.load.image(key, url);
```

Reference: [load image](../loader.md#image)

## Add nine slice object

```javascript
const nineSlice = this.add.nineslice(x, y, texture, frame, width, height, leftWidth, rightWidth, topHeight, bottomHeight);
// const nineSlice = this.add.nineslice(x, y, texture, frame, width, height, leftWidth, rightWidth, topHeight, bottomHeight, tileX, tileY);
```

- `x`, `y` : The position of the center of the Nine Slice.
- `width`, `height` : The size of the Nine Slice. Default `256`. The height of a 3 slice is fixed to the height of the texture.
- `leftWidth`, `rightWidth` : The width of the left column (A) and the right column (B). Default `10`.
- `topHeight`, `bottomHeight` : The height of the top row (C) and the bottom row (D). Default `0`. Leave both at 0 for a 3 slice.
- `tileX`, `tileY` : `true` to repeat the middle areas in place of stretching them. Default `false`. See [Tile the middle](#tile-the-middle).

or

```javascript
const nineSlice = this.add.nineslice(x, y, texture, frame, width, height);
// const nineSlice = this.add.nineslice(x, y, texture, frame);
```

- If the frame has slice sizes from Texture Packer.

Add nine slice from a config object

```javascript
const nineSlice = this.make.nineslice({
    x: 0,
    y: 0,
    key: '',
    // frame: '',

    // width: 256,
    // height: 256,
    // leftWidth: 10,
    // rightWidth: 10,
    // topHeight: 0,
    // bottomHeight: 0,
    // tileX: false,
    // tileY: false,

    // angle: 0,
    // alpha: 1,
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
    class MyNineSlice extends Phaser.GameObjects.NineSlice {
        constructor(scene, x, y, texture, frame, width, height, leftWidth, rightWidth, topHeight, bottomHeight) {
            super(scene, x, y, texture, frame, width, height, leftWidth, rightWidth, topHeight, bottomHeight);
            // ...
            scene.add.existing(this);
        }
        // ...

        // preUpdate(time, delta) {}
    }
    ```

  - `scene.add.existing(gameObject)` : Adds an existing Game Object to the Scene.
    - If the Game Object renders, it will be added to the Display List.
    - If it has a `preUpdate` method, it will be added to the Update List.
- Create instance

    ```javascript
    const nineSlice = new MyNineSlice(this, x, y, texture, frame, width, height, leftWidth, rightWidth, topHeight, bottomHeight);
    ```

## Resize

```javascript
nineSlice.setSize(width, height);
```

or

```javascript
nineSlice.width = width;
nineSlice.height = height;
```

The corners keep their size and the other areas stretch. A size below the minimum is raised to the minimum. The height of a 3 slice doesn't change.

## Tile the middle

Added in Phaser 4. With `tileX` or `tileY`, the areas between the corners are repeated in place of being stretched. Use it for a texture with a pattern, such as a brick border, which would look wrong stretched.

```javascript
const panel = this.add.nineslice(400, 300, 'ui', 'panel', 480, 320, 16, 16, 16, 16, true, true);
```

Each tile is still stretched a little, so that a whole number of them fit. The middle of the texture should be seamless.

The `tileX` and `tileY` properties are read-only. Set them when you create the Nine Slice.

## Set texture of source image

```javascript
nineSlice.setTexture(texture, frame);
nineSlice.setSlices(width, height, leftWidth, rightWidth, topHeight, bottomHeight);
// nineSlice.setSlices(width, height, leftWidth, rightWidth, topHeight, bottomHeight, skipScale9);
```

- `skipScale9` : If the frame has slice sizes from Texture Packer, `true` uses the sizes you give in place of them. Default `false`.

## Texture

See [game object - texture](../gameobjects.md#textures)

## Tint

A Nine Slice has one tint color for the whole object.

```javascript
nineSlice.setTint(0xff0000);
nineSlice.setTintMode(Phaser.TintModes.FILL);
nineSlice.clearTint();
```

See [Tint](../gameobjects.md#tint).

## Other properties

See [game object](../gameobjects.md)

## Create mask

`createBitmapMask` was removed in Phaser 4. To use a Nine Slice as a mask, pass it to the Mask filter of the object to be masked:

```javascript
sprite.enableFilters();

sprite.filters.external.addMask(nineSlice);
```

See [mask](../display.md#masks)

## Shader effects

A Nine Slice can have filters, which replaced the `postFX` effects of Phaser 3:

```javascript
nineSlice.enableFilters();

nineSlice.filters.internal.addGlow(0xffff00, 4);
```

See [FX](../fx.md)

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
