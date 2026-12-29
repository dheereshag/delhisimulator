# Render Texture

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/render-texture) · [Guide](../../README.md)

A Dynamic Texture is a texture you can draw to: textures, frames and most kinds of Game Object. Any Game Object can then use it as its texture, and when you draw to it again, every object which uses it shows the change.

A Render Texture is an Image Game Object joined to a Dynamic Texture of its own, which it displays. It has the same drawing methods, and passes them on to its texture.

```js
const rt = this.add.renderTexture(400, 300, 256, 256);

rt.fill(0x222244);
rt.stamp('player', null, 128, 128);
rt.render();
```

**When should you use a Render Texture vs. a Dynamic Texture?**

Use a Dynamic Texture if the texture is used by several Game Objects, or in several Scenes, as textures are stored globally.

Use a Dynamic Texture if the texture isn't shown in the game itself, but is used for something like a mask or a shader.

Use a Render Texture to show the texture on one Game Object, as it wraps an Image and a Dynamic Texture together for you.

## Render

In Phaser 4 the drawing methods don't draw at once. Each one adds a command to a list, and nothing is drawn until you call `render`:

```js
rt.clear();
rt.draw(sprite);
rt.render();
```

`render` runs the commands in the order you added them, then empties the list. All the drawing methods return the Render Texture, so they can be chained:

```js
rt.clear().fill(0x000000, 0.5).draw(sprite).render();
```

If a Render Texture or Dynamic Texture stays blank, a missing `render` call is the likely cause.

## Add render texture object

- Create an empty render texture object.

    ```js
    const rt = this.add.renderTexture(x, y, width, height);
    ```

  - `width`, `height` : The size of the texture. The default is 32 by 32.

Add render texture from JSON

```js
const rt = this.make.renderTexture({
    x: 0,
    y: 0,
    width: 32,
    height: 32,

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

> **Note**
>
> The origin of a Render Texture is `(0.5, 0.5)`, as it is for an Image, so it is placed by its center. Call `rt.setOrigin(0)` to place it by its top left.

The width and height are rounded up to even numbers. For an odd size, call `rt.resize(width, height, false)`.

## Add dynamic texture

```js
const texture = this.textures.addDynamicTexture(key, width, height);
```

- `key` : The key of the texture in the Texture Manager.
- `width`, `height` : The size of the texture. The default is 256 by 256.

It returns the Dynamic Texture, or `null` if the key is already in use. Draw to it with the methods on this page, then use the key as you would that of any texture:

```js
const texture = this.textures.addDynamicTexture('composite', 512, 512);

texture.stamp('coin', null, 64, 64, { scale: 2 });
texture.render();

this.add.image(300, 200, 'composite');
```

A Dynamic Texture stays in the Texture Manager when its Scene stops. Remove it with `this.textures.remove(key)`.

Everywhere this page calls a method on `rt`, you can call the same method on a Dynamic Texture, except where it says otherwise. The Dynamic Texture of a Render Texture is `rt.texture`.

## Custom class

- Define class

    ```js
    class MyRenderTexture extends Phaser.GameObjects.RenderTexture {
        constructor(scene, x, y, width, height) {
            super(scene, x, y, width, height);
            // ...
            scene.add.existing(this);
        }
        // ...

        // preUpdate(time, delta) {}
    }
    ```

  - `scene.add.existing(gameObject)` : Adds an existing Game Object to a Scene.
    - If the Game Object renders, it will be added to the Display List.
    - If it has a `preUpdate` method, it will be added to the Update List.
- Create instance

    ```js
    const rt = new MyRenderTexture(scene, x, y, width, height);
    ```

## Set size

`resize` changes the size of the texture. It erases everything drawn to it.

```js
rt.resize(width, height);
// rt.resize(width, height, forceEven);
```

- `forceEven` : Round the width and height up to even numbers. The default is `true`.

`setSize` only changes the size of the Game Object, which is used for its origin and its input hit area. It doesn't change the texture, or the size it is drawn at.

```js
rt.setSize(width, height);
```

On a Dynamic Texture, the method which changes the size of the texture is `texture.setSize(width, height, forceEven)`.

## Fill color

```js
rt.fill(rgb);
// rt.fill(rgb, alpha, x, y, width, height);
```

- `rgb` : The number color to fill this Dynamic Texture with.
- `alpha` : The alpha value used by the fill. Default value is `1`.
- `x`, `y`, `width`, `height` : The area of the fill rectangle. Default behavior is filling whole size.

## Clear

```js
rt.clear();
```

```js
rt.clear(x, y, width, height);
```

## Draw game object

```js
rt.draw(entries);
// rt.draw(entries, x, y);
// rt.draw(entries, x, y, alpha, tint);
```

- `entries` :
  - Any renderable Game Object, such as a Sprite, Text, Graphics or TileSprite.
  - Tilemap Layers.
  - A Group. Its children are drawn in turn.
  - A Container. Its children are drawn in turn.
  - A Scene Display List. Pass in `this.children` to draw the whole list.
  - Another Dynamic Texture, or a Render Texture.
  - A Texture Frame instance.
  - A string. This is used to look up the texture in the Texture Manager.
  - An array of any of these.
- `x`, `y` :
  - For a Game Object, an offset which is *added* to its position while it is drawn. Its position is put back afterwards.
  - For a Group or Display List, the offset is added to the position of each child.
  - For a texture or frame, the position of its center.
- `alpha`, `tint` : Only used by textures and frames. `tint` is WebGL only.
  - Game Objects use their own alpha and tint values when being drawn.

A Game Object is drawn at its own position, through the texture's [camera](#internal-camera). To draw it at an exact point of the texture, pass the difference:

```js
rt.draw(sprite, 100 - sprite.x, 50 - sprite.y);
```

or use [capture](#capture).

A Group, Container or Display List only draws the children which would render in the Scene, so not those which are invisible. An object you pass directly, or in an array, is drawn whether it is visible or not.

An object which is only there to be drawn to a texture doesn't need to be on the display list:

```js
const brush = this.make.image({ key: 'brush', add: false });

rt.draw(brush, 200, 200).render();
```

A Dynamic Texture can't be drawn to itself.

## Erase

`erase` draws with the erase blend mode, so it removes from the texture whatever the object would have drawn:

```js
rt.erase(entries);
// rt.erase(entries, x, y);
```

- `entries`, `x`, `y` : As for [draw](#draw-game-object).

```js
//  Cut a hole in the shape of the 'crater' texture, centered on 200, 150
rt.erase('crater', 200, 150).render();
```

## Draw frame

`stamp` draws a frame of a texture. It is the quickest way to draw an image, as it needs no Game Object:

```js
rt.stamp(key, frame, x, y, {
    alpha: 1,
    tint: 0xffffff,
    angle: 0,
    rotation: 0,
    scale: 1,
    scaleX: 1,
    scaleY: 1,
    originX: 0.5,
    originY: 0.5,
    blendMode: 0
});
```

- `key`, `frame` : The texture, and the frame of it. Pass `null` as the frame for a texture with one frame.
- `x`, `y` : The position of the frame's origin, which is its center by default. Set `originX` and `originY` to 0 to draw from its top left.
- `angle` : In degrees. If it isn't 0, `rotation`, which is in radians, is ignored.
- `tint` : WebGL only.

`stamp` ignores the texture's camera.

`drawFrame` was removed in Phaser 4. Use `stamp`.

## Capture

`capture` draws a Game Object with some of its properties changed for that one draw. The object itself is left as it was:

```js
rt.capture(sprite, {
    x: 64,
    y: 64,
    scale: 0.5,
    angle: 30,
    alpha: 0.8
});
```

Here `x` and `y` are the position the object is drawn at, not an offset. The config can have:

- `x`, `y`, `alpha`, `tint`, `angle`, `rotation`, `scale`, `scaleX`, `scaleY`, `originX`, `originY`, `blendMode` : Used in place of the object's own.
- `camera` : A Camera to draw the object through, in place of the texture's own.
- `transform` : `'world'`, the default, draws an object which is in a Container with the Container's transform too. `'local'` uses only the object's own. It can also be a `TransformMatrix`.

## Draw repeat frames

`repeat` fills an area with a frame, tiled. It uses a TileSprite to do so.

- Repeat across the whole texture

    ```js
    rt.repeat(key, frame);
    ```

- Repeat in an area

    ```js
    rt.repeat(key, frame, x, y, width, height);
    // rt.repeat(key, frame, x, y, width, height, config);
    ```

  - `x`, `y` : The top left of the area.
  - `config` : Optional. It can have `alpha`, `tint`, `angle`, `rotation`, `scale`, `scaleX`, `scaleY`, `originX`, `originY` and `blendMode`, as a stamp does, but with an origin of 0. It can also have `tilePositionX`, `tilePositionY`, `tileRotation`, `tileScaleX` and `tileScaleY`, which are those of a TileSprite.

    ```js
    rt.repeat('brick', null, 0, 0, 256, 128, { tileScaleX: 2, tileScaleY: 2 });
    ```

## Batch draw

`beginDraw`, `batchDraw`, `batchDrawFrame` and `endDraw` were removed in Phaser 4, with the `skipBatch` option. They aren't needed: every drawing method now adds to one list of commands, which `render` runs together.

## Callback

`callback` adds a function of your own to the list of commands. It runs when `render` reaches it:

```js
rt.draw(background);
rt.callback(() => {
    console.log('The background has been drawn');
});
rt.draw(sprite);
rt.render();
```

## Keep the commands

`render` empties the list of commands. Call `preserve(true)` to keep it, so that each later `render` runs the same commands again:

```js
rt.preserve(true);

rt.clear().draw(world);

//  Later, as often as you like
rt.render();
```

Add the commands once. If you add them every frame while they are preserved, the list grows without end. Start the list with `clear`, or each render draws on top of the last.

### Render mode

A Render Texture, but not a Dynamic Texture, can call `render` for you every frame:

```js
rt.setRenderMode(mode);
// rt.setRenderMode(mode, preserve);
```

- `mode` :
  - `'render'` : The default. The Render Texture draws itself, as an Image does. You call `render` when its contents change.
  - `'redraw'` : It calls `render` every frame, but doesn't draw itself. Use it to keep a texture up to date for other objects to show.
  - `'all'` : It calls `render` every frame, then draws itself.
- `preserve` : Set `true` to also call `preserve(true)`.

```js
rt.clear().draw(world);

rt.setRenderMode('all', true);
```

The Render Texture must be visible and on the display list for `'redraw'` and `'all'` to work, as they run when it is rendered.

## Internal camera

Internal camera `rt.camera`. It is the same object as `rt.texture.camera`, and it places the Game Objects drawn with `draw`, `capture` and `repeat`. `stamp` ignores it.

- Scroll (offset)

    ```js
    rt.camera.setScroll(x, y);
    ```

- Zoom (scale)

    ```js
    rt.camera.setZoom(zoom);
    ```

- Rotate

    ```js
    rt.camera.setAngle(angle);  // angle in degrees
    ```

## Snapshot

A snapshot reads what has been drawn to the texture, so call `render` first. Reading pixels back from the GPU is slow, so don't do it every frame.

### Snapshot area

```js
rt.snapshot(callback);
// rt.snapshot(callback, type, encoderOptions);
```

or

```js
rt.snapshotArea(x, y, width, height, callback, type, encoderOptions);
```

- `callback` : The Function to invoke after the snapshot image is created.

    ```js
    function(imageElement) {
    }
    ```

  - `imageElement` : HTMLImageElement.
- `type` : The format of the image to create, usually `'image/png'` or `'image/jpeg'`. Default value is `'image/png'`.
- `encoderOptions` : The image quality, between `0` and `1`. Used for image formats with lossy compression, such as `'image/jpeg'`. Default value is `0.92`.
- `x`, `y`, `width`, `height` : Snapshot area.

### Get color of a pixel

```js
rt.snapshotPixel(x, y, callback);
```

- `x`, `y` : The x/y coordinate of the pixel to get.
- `callback` : The Function to invoke after the pixel has been read.

    ```js
    function(color) {
    }
    ```

  - `color` : Color object.

## Global alpha and tint

`setGlobalAlpha`, `setGlobalTint`, `globalAlpha` and `globalTint` were removed in Phaser 4. Pass `alpha` and `tint` to `draw`, or in the config of `stamp`, `capture` and `repeat`.

## Save texture

The Dynamic Texture of a Render Texture is in the Texture Manager under a random key. `saveTexture` gives it a key of your own, so other Game Objects can use it:

```js
rt.saveTexture(key);
```

```js
const rt = this.add.renderTexture(0, 0, 128, 128);

rt.stamp('logo', null, 64, 64).render();

rt.saveTexture('doodle');

this.add.image(400, 300, 'doodle');
```

It doesn't make a copy. When you draw to the Render Texture again, every object which uses the key shows the change. Calling `saveTexture` again renames the key.

Destroying a Render Texture destroys its texture, unless you saved it. A saved texture stays in the Texture Manager until you call `this.textures.remove(key)`.

If another texture already has the key, such as the one saved the last time the Scene ran, it is removed from the Texture Manager and destroyed, and this texture takes the key. A Game Object still using the old texture can no longer render it. To keep the old texture, pass `false` as the second argument, `overwrite`. The texture is then not saved, and a warning is logged:

```js
rt.saveTexture('doodle', false);
```

## Smooth edges

The framebuffer a Dynamic Texture draws to isn't anti-aliased. From Phaser 4.3, the parts of a Graphics or Shape which WebGL draws with signed distance fields (circles, ellipses, arcs, rounded rectangles, lines and strokes) keep their smooth edges in a texture. Fills made of triangles, such as polygons and stars, have hard edges there.

## Mipmaps

A Dynamic Texture has no mipmaps, even if the game uses them, as they would have to be made again after every `render`. To have them, set both of these in the game config:

```js
const config = {
    render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
        mipmapRegeneration: true
    }
};
```

## Lost WebGL context

If the browser loses the WebGL context, a Dynamic Texture loses what was drawn to it. Draw it again when the renderer is restored:

```js
const redraw = () => rt.clear().fill(0x000011).render();

redraw();

this.renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, redraw);
```

Remove the listener when the Scene shuts down.

## Other properties

See [game object](../gameobjects.md)

## Create mask

`createBitmapMask` was removed in Phaser 4. To use a Render Texture as a mask, pass it to the Mask filter of the object to be masked. For a Dynamic Texture, pass its key:

```js
sprite.enableFilters();

sprite.filters.internal.addMask(rt);
// sprite.filters.internal.addMask('composite');
```

See [mask](../display.md#masks)

## Shader effects

A Render Texture can have filters, which replaced the `preFX` and `postFX` effects of Phaser 3:

```js
rt.enableFilters();

rt.filters.internal.addBlur();
```

See [FX](../fx.md)

## Tutorials

- [Digging](https://phaser.io/tutorials/game-mechanics/digging): carves tunnels out of terrain drawn on a Render Texture
- [Destructible Terrain](https://phaser.io/tutorials/game-mechanics/destructible-terrain): blasts craters out of a Render Texture on impact
- [Fog of War](https://phaser.io/tutorials/game-mechanics/fog-of-war): layers two Render Textures for unexplored darkness and explored memory

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
