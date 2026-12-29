# Blitter

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/blitter) · [Guide](../../README.md)

The Blitter Game Object is a special kind of container that creates, updates and manages Bob objects. Bobs are designed for rendering speed rather than flexibility. They consist of a texture, or frame from a texture, a position and an alpha value. You cannot scale or rotate them. They use a batched drawing method for speed during rendering.

A Blitter Game Object has one texture bound to it. Bobs created by the Blitter can use any Frame from this Texture to render with, but they cannot use any other Texture. It is this single texture-bind that allows them their speed.

If you need to draw a very large number of frames, a Blitter is worth a look. It is a good base for your own special effects.

## Load texture

```javascript
this.load.image(key, url);
```

Reference: [load image](../loader.md#image)

## Add blitter container

Add blitter container

```javascript
const blitter = this.add.blitter(x, y, key);
// const blitter = this.add.blitter(x, y, key, frame);
```

- `key` : The key of the texture this Game Object will use for rendering. The Texture must already exist in the Texture Manager.
- `frame` : The default frame of the Bobs.

Add blitter container from a config object

```javascript
const blitter = this.make.blitter({
    x: 0,
    y: 0,
    key: '',
    // frame: '',

    // angle: 0,
    // alpha: 1,

    add: true
});
```

A Blitter has no origin and can't be flipped. Its Bobs can be flipped.

## Custom class

```javascript
class MyBlitter extends Phaser.GameObjects.Blitter {
    constructor(scene, x, y, texture, frame) {
        super(scene, x, y, texture, frame);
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

Example

```javascript
const blitter = new MyBlitter(this, x, y, key);
```

## Add bob object

```javascript
const bob = blitter.create(x, y);
// const bob = blitter.create(x, y, frame, visible, index);
```

- `x`, `y` : The position of the Bob, relative to the position of the Blitter.
- `frame` : The Frame the Bob will use. It must be part of the Texture the parent Blitter object is using.
- `visible` : Should the created Bob render or not? Default `true`.
- `index` : The position in the Blitters Display List to add the new Bob at. Defaults to the top of the list.

### Add multiple bob objects

```javascript
const bobs = blitter.createMultiple(quantity, frame, visible);
```

- `quantity` : The quantity of Bob objects to create.
- `frame` : A frame, or an array of frames. With an array, `quantity` Bobs are made for each frame.

### Add bob object from callback

```javascript
const bobs = blitter.createFromCallback(callback, quantity, frame, visible);
// const callback = function(bob, i){};
```

## Get bob objects

```javascript
const bobs = blitter.children.list;
```

## Clear all bob objects

```javascript
blitter.clear();
// blitter.clear(destroyBobs);
```

- `destroyBobs` : `true` to destroy the Bobs as well. By default they are only removed from the Blitter.

## Bob object

A Bob has a position, `alpha` value and a `frame` from a texture that it uses to render with. You can also toggle the flipped and visible state of the Bob.

### Position

- Get

  ```javascript
  const x = bob.x;
  const y = bob.y;
  ```

- Set

  ```javascript
  bob.setPosition(x, y);
  // bob.x = 0;
  // bob.y = 0;
  ```

  or

  ```javascript
  bob.reset(x, y);
  // bob.reset(x, y, frame);
  ```

### Frame

- Get

  ```javascript
  const frame = bob.frame;
  ```

  - `frame` : [Frame object](../textures.md#frames).
- Set

    ```javascript
    bob.setFrame(frame);
    ```

### Flip

- Get

  ```javascript
  const flipX = bob.flipX;
  const flipY = bob.flipY;
  ```

- Set

  ```javascript
  bob.setFlip(boolX, boolY);
  // bob.setFlipX(boolean);
  // bob.setFlipY(boolean);
  // bob.flipX = flipX;
  // bob.flipY = flipY;
  ```

  or

  ```javascript
  bob.resetFlip(); // bob.setFlip(false, false)
  ```

### Visible

- Get

  ```javascript
  const visible = bob.visible;
  ```

- Set

  ```javascript
  bob.setVisible(boolean);
  // bob.visible = v;
  ```

### Alpha

- Get

  ```javascript
  const alpha = bob.alpha;
  ```

- Set

  ```javascript
  bob.setAlpha(v);
  // bob.alpha = v;
  ```

### Tint

- Get

  ```javascript
  const tint = bob.tint;
  ```

- Set

  ```javascript
  bob.setTint(tint);
  // bob.tint = tint;
  ```

  - `tint` : Tint value, between `0` and `0xffffff`.

### Destroy

```javascript
bob.destroy();
```

### Data

```javascript
const data = bob.data;  // {}
```

## Other properties

See [game object](../gameobjects.md)

## Create mask

`createBitmapMask` was removed in Phaser 4. To mask a Blitter, add a Mask filter to it. To use a Blitter as a mask, pass it to the Mask filter of the object to be masked:

```javascript
sprite.enableFilters();

sprite.filters.external.addMask(blitter);
```

A Bob can't have a mask or be one. The Mask filter needs WebGL. See [mask](../display.md#masks)

## Shader effects

A Blitter can have filters, which replaced the `postFX` effects of Phaser 3. They apply to the whole Blitter, not to a single Bob:

```javascript
blitter.enableFilters();

blitter.filters.internal.addGlow(0xffff00, 4);
```

Filters need WebGL. See [FX](../fx.md)

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
