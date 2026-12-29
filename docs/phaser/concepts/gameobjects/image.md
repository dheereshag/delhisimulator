# Image

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/image) · [Guide](../../README.md)

An Image is a light-weight Game Object useful for the display of static images in your game, such as logos, backgrounds, scenery or other non-animated elements. Images can have input events and physics bodies, or be tweened, tinted or scrolled. The main difference between an Image and a Sprite is that you cannot animate an Image, as it has no animation state. An Image is not on the Update List either, so it costs a little less than a Sprite.

## Load texture

```javascript
this.load.image(key, url);
```

Reference: [load image](../loader.md#image)

## Add image object

```javascript
const image = this.add.image(x, y, key);
// const image = this.add.image(x, y, key, frame);
```

Add image from JSON

```javascript
const image = this.make.image({
    x: 0,
    y: 0,
    key: '',
    // frame: '',

    // angle: 0,
    // alpha: 1,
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

- `key`, `frame` :
  - A string
  - An array of string to pick one element at random
- `x`, `y`, `scale.x`, `scale.y` :
  - A number
  - A callback to get return value

    ```javascript
    function() { return 0; }
    ```

  - Random integer between min and max

    ```javascript
    { randInt: [min, max] }
    ```

  - Random float between min and max

    ```javascript
    { randFloat: [min, max] }
    ```

See [Factories](factories.md#game-object-configuration-properties) for the full list of config properties.

## Custom class

```javascript
class MyImage extends Phaser.GameObjects.Image {
    constructor(scene, x, y, texture, frame) {
        super(scene, x, y, texture, frame);
        // ...
        scene.add.existing(this);
    }
    // ...

    // preUpdate(time, delta) {}
}
```

- `scene.add.existing(gameObject)` : Adds an existing Game Object to this Scene.
  - If the Game Object renders, it will be added to the Display List.
  - If it has a `preUpdate` method, it will be added to the Update List. An Image has none unless your class defines one.

Example

```javascript
const image = new MyImage(scene, x, y, key);
```

## Texture

See [game object - texture](../gameobjects.md#textures)

```javascript
image.setTexture(key, frame);

image.setFrame(frame);
```

## Other properties

See [game object](../gameobjects.md)

An Image has these [components](components.md): Alpha, BlendMode, Depth, Flip, GetBounds, Lighting, Mask, Origin, RenderNodes, ScrollFactor, Size, TextureCrop, Tint, Transform and Visible. Like every Game Object, it also has Filters and RenderSteps.

## Tint

Tint is a WebGL only feature. The tint mode sets how the color is mixed with the texture:

```javascript
image.setTint(0xff0000);

//  Fill the image with the color, keeping its alpha
image.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);

image.clearTint();
```

The `setTintFill` method of earlier versions only logs an error now. See [game object - tint](../gameobjects.md#tint).

## Crop

```javascript
image.setCrop(x, y, width, height);

image.setCrop();  // Remove the crop
```

See [game object - crop](../gameobjects.md#crop)

## Lighting

An Image can be lit by the lights of the Scene, in WebGL only:

```javascript
this.lights.enable();
this.lights.addLight(400, 300, 200);

image.setLighting(true);
```

See [light](light.md)

## Create mask

In WebGL, add a Mask filter to the Image. The mask can be a texture key or another Game Object:

```javascript
const shape = this.make.graphics();

shape.fillStyle(0xffffff).fillCircle(400, 300, 150);

image.enableFilters();

image.filters.external.addMask(shape);
```

The `createBitmapMask` method of earlier versions is gone. In the Canvas Renderer, use `setMask` with a Geometry Mask.

See [mask](../display.md#masks)

## Shader effects

An Image supports [filters](../fx.md), in WebGL only. They replace the `preFX` and `postFX` properties of earlier versions.

```javascript
image.enableFilters();

//  Runs on the image before it is moved, rotated and scaled
image.filters.internal.addBlur();

//  Runs on the image as it appears on screen
image.filters.external.addGlow(0xffff00);
```

## Tutorials

- [Item Combination](https://phaser.io/tutorials/game-mechanics/item-combination): item icons made with `this.add.image` from a single image or a frame of an atlas
- [Variable Player Powers](https://phaser.io/tutorials/game-mechanics/variable-player-powers): preview scenes built from scaled and flipped images
- [Destructible Secret Areas](https://phaser.io/tutorials/game-mechanics/secret-areas): treasure and crate images placed at set depths
- [Energy Timers](https://phaser.io/tutorials/game-mechanics/energy-timers): a bar which fills by cropping an image with `setCrop`

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
