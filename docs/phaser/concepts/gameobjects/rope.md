# Rope

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/rope) · [Guide](../../README.md)

The Rope object is _WebGL only_ and does not have a Canvas counterpart.

A Rope is a Game Object which stretches a texture along a line of points. Move the points, and the texture bends with them. Use it for flags, banners, chains, tails, and the surface of water.

Unlike a Sprite, it isn't restricted to using just a quad and can have as many vertices as you define when creating it. The vertices can be arranged in a horizontal or vertical strip and have their own color and alpha values as well.

A Rope's origin is always 0.5 x 0.5 and cannot be changed.

A Rope doesn't support frames which a texture packer has trimmed, as the trimming upsets where its vertices go.

## Load texture

```js
this.load.image(key, url);
```

Reference: [load image](../loader.md#image)

## Add object

```js
const rope = this.add.rope(x, y, texture, frame, points, horizontal);
// const rope = this.add.rope(x, y, texture, frame, points, horizontal, colors, alphas);
```

- `points` :
  - A number : How many points to spread evenly along the texture frame. The default, and the least, is 2.
  - An array : The points, each an object with `x` and `y` properties, such as a `Phaser.Math.Vector2`.
- `horizontal` :
  - `true` : The points of this Rope run from left to right. This is the default.
  - `false` : The points of this Rope run from top to bottom.
- `colors` : An optional array containing the color data for this Rope. One color value per pair of vertices.
- `alphas` : An optional array containing the alpha data for this Rope. One alpha value per pair of vertices.

Add rope from JSON

```js
const rope = this.make.rope({
    x: 0,
    y: 0,
    key: '',
    frame: null,
    horizontal: true,
    points: undefined,
    colors: undefined,
    alphas: undefined,

    // angle: 0,
    // alpha: 1
    // flipX: true,
    // flipY: true,

    add: true
});
```

## Custom rope class

- Define class

    ```js
    class MyRope extends Phaser.GameObjects.Rope {
        constructor(scene, x, y, texture, frame, points, horizontal, colors, alphas) {
            super(scene, x, y, texture, frame, points, horizontal, colors, alphas);
            // ...
            scene.add.existing(this);
        }
        // ...

        // preUpdate(time, delta) {
        //     super.preUpdate(time, delta);
        // }
    }
    ```

  - `scene.add.existing(gameObject)` : Adds an existing Game Object to a Scene.
    - If the Game Object renders, it will be added to the Display List.
    - If it has a `preUpdate` method, it will be added to the Update List.
  - A Rope has a `preUpdate` method of its own, which runs its animation. If you add one, call `super.preUpdate(time, delta)` in it.
- Create instance

    ```js
    const rope = new MyRope(scene, x, y, texture, frame, points, horizontal);
    ```

## Origin

A Rope's origin is always 0.5 x 0.5 and cannot be changed.

## Set vertices

Set vertices via

```js
rope.setPoints(points);
// rope.setPoints(points, colors, alphas);
```

- `points` :
  - A number : How many points to spread evenly along the texture frame.
  - An array : The points, each an object with `x` and `y` properties.
- `colors` : An optional color, or array of colors, for this Rope. One color value per pair of vertices.
- `alphas` : An optional alpha, or array of alphas, for this Rope. One alpha value per pair of vertices.

If the number of points changes, the colors and alphas are reset, unless you pass them.

The points are in the Rope's own space, measured from its position, and in the pixels of its texture. Given a number, a horizontal Rope spreads its points along the width of the frame, centered on its position. For a frame 512 pixels wide, this:

```js
rope.setPoints(5);
```

is the same as this:

```js
rope.setPoints([
    { x: -256, y: 0 },
    { x: -128, y: 0 },
    { x: 0, y: 0 },
    { x: 128, y: 0 },
    { x: 256, y: 0 }
]);
```

Also change horizontal mode :

- Change vertical rope to horizontal rope, do nothing if rope is horizontal mode already

    ```js
    rope.setHorizontal(points);
    // rope.setHorizontal(points, colors, alphas);
    ```

- Change horizontal rope to vertical rope, do nothing if rope is vertical mode already

    ```js
    rope.setVertical(points);
    // rope.setVertical(points, colors, alphas);
    ```

`rope.horizontal` is `true` for a horizontal Rope. Treat it as read only.

Or set `rope.points` directly :

1. Change `rope.points`
    - Horizontal rope : `rope.points[i].y = newY`
    - Vertical rope :  `rope.points[i].x = newX`
1. Call `rope.setDirty()`, or `rope.updateVertices()`

`setDirty` works the vertices out again the next time the Rope renders. `updateVertices` does so at once.

This waves a Rope each frame:

```js
create ()
{
    this.rope = this.add.rope(400, 300, 'flag', null, 20);
}

update (time)
{
    const points = this.rope.points;

    for (let i = 0; i < points.length; i++)
    {
        points[i].y = Math.sin(time * 0.005 + i * 0.5) * 20;
    }

    this.rope.setDirty();
}
```

To change how many points there are, call `setPoints`. Don't change the length of the `points` array yourself.

Each point is relative to position of rope object, get points of world via

```js
const worldX = rope.points[i].x + rope.x;
const worldY = rope.points[i].y + rope.y;
```

## Play animation

```js
rope.play(key);
// rope.play(key, ignoreIfPlaying, startFrame);
```

- `ignoreIfPlaying` : If an animation is already playing then ignore this call. Default value is `false`.
- `startFrame` : Optionally start the animation playing from this frame index. Default value is `0`.

The animation state is `rope.anims`, as on a Sprite.

## Alpha

- Single alpha

    ```js
    rope.setAlphas(alpha);
    ```

- Top - bottom alpha

    ```js
    rope.setAlphas(topAlpha, bottomAlpha);
    ```

- Alpha array for each point

    ```js
    rope.setAlphas(alphaArray);
    ```

  - `alphaArray` : Array of alpha value.

Called with no arguments, `setAlphas` resets every alpha to 1.

A Rope also has the `alpha` property and `setAlpha` method of other Game Objects, which take one value. It is multiplied by the alpha of each vertex.

## Color tint

- Single color tint

    ```js
    rope.setColors(color);
    ```

- Color tint array for each point

    ```js
    rope.setColors(colorArray);
    ```

  - `colorArray` : Array of color tint value.

Called with no arguments, `setColors` resets every color to `0xffffff`.

### Tint fill mode

`setTintFill` was removed in Phaser 4. Set the tint mode, which decides how the colors are mixed with the texture:

```js
rope.setTintMode(mode);
```

- `mode` :
  - `Phaser.TintModes.MULTIPLY` : Multiplies the texture by the colors. Default behavior.
  - `Phaser.TintModes.FILL` : Replaces the color of the texture with the colors, and keeps its alpha.
  - `Phaser.TintModes.ADD`
  - `Phaser.TintModes.SCREEN`
  - `Phaser.TintModes.OVERLAY`
  - `Phaser.TintModes.HARD_LIGHT`

A Rope doesn't support the second tint color which other Game Objects have, or the modes which use it.

## Flip

```js
rope.flipX = flip;
rope.flipY = flip;
```

If this Game Object has a physics body, it will not change the body. This is a rendering toggle only.

## Mask and filters

`setMask` isn't supported in WebGL, and a Rope is WebGL only. Mask a Rope with the Mask filter:

```js
rope.enableFilters();

rope.filters.external.addMask(maskObject);
```

See [mask](../display.md#masks)

## Debug

Draw debug mesh each render tick.

```js
rope.setDebug(graphic);
// rope.setDebug(graphic, callback);
```

- `graphic` : [Graphics game object](graphics.md)
- `callback` : Callback of rendering debug graphics. The default callback draws a line along every edge of the mesh.

    ```js
    function(rope, meshLength, verts) {
        // const graphic = rope.debugGraphic;
    }
    ```

  - `rope` : Rope instance.
    - `rope.debugGraphic` : [Graphics game object](graphics.md)
  - `meshLength` : The number of mesh vertices in total.
  - `verts` : An array of the translated vertex coordinates.

Call `rope.setDebug()` with no arguments to turn it off.

> **Note**
>
> Clear the debug Graphics (`rope.debugGraphic.clear()`) and set its line style in the Scene's `update` method, or the lines of every frame pile up.

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
