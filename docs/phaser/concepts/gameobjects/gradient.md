# Gradient

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/gradient) · [Guide](../../README.md)

A Gradient is a rectangle filled with a color gradient, which a shader draws on the GPU. The gradient can be linear, radial or conic, can have any number of colors, and can repeat. Use it for backgrounds, glows, halos, ripples, light shafts and gauges, or as the source of a mask or a filter.

The Gradient Game Object was added in Phaser 4.0. It needs WebGL. It is a [Shader](shader.md) Game Object with its own shader program, so it has a position, size, origin, scale, rotation, depth, blend mode and scroll factor, and it can take filters and input. It has no alpha or tint of its own: put the alpha in its colors.

> **Note**
>
> To fill a shape with a gradient, use the gradient fills of [Graphics](graphics.md), such as `fillLinearGradient`, which were added in Phaser 4.3. They also work in Canvas.

## Add gradient object

```javascript
const gradient = this.add.gradient(config, x, y, width, height);
```

- `config` : The colors and shape of the gradient. See [Configuration](#configuration).
- `x`, `y` : The position. The default is 0, 0. The origin is the center.
- `width`, `height` : The size in pixels. The default is 128 by 128.

With no config you get a gradient from black to white, which runs from the left edge to the right.

```javascript
const gradient = this.add.gradient(undefined, 400, 300, 800, 600);
```

Add gradient from JSON

```javascript
const gradient = this.make.gradient({
    x: 400,
    y: 300,
    width: 800,
    height: 600,
    config: {
        bands: [ { colorStart: 0x0b1d51, colorEnd: 0xff7e5f } ],
        start: { x: 0, y: 0 },
        shape: { x: 0, y: 1 }
    },

    add: true
});
```

If your game can run in Canvas, check that `this.renderer.type === Phaser.WEBGL` before you add one.

## Configuration

Every property is optional. These are the defaults:

```javascript
const gradient = this.add.gradient({
    bands: { colorStart: 0x000000, colorEnd: 0xffffff },
    offset: 0,
    repeatMode: 0,
    shapeMode: 0,
    start: { x: 0, y: 0 },
    shape: { x: 1, y: 0 },
    // length: 1,
    // direction: 0,
    dither: false
}, 400, 300, 800, 600);
```

- `bands` : The colors. One band, or an array of bands. See [Color bands](#color-bands).
- `offset` : Moves the colors along the gradient. See [Animate the gradient](#animate-the-gradient).
- `repeatMode` : What is drawn before the start and after the end of the gradient. See [Repeat mode](#repeat-mode).
- `shapeMode` : Linear, bilinear, radial or conic. See [Shape](#shape).
- `start` : Where the gradient starts within the rectangle, from 0, 0 at its top left to 1, 1 at its bottom right.
- `shape` : A vector from `start` to where the gradient ends, in the same units.
- `length`, `direction` : Another way to give `shape`, as a length and an angle in radians. They are only read if `shape` is not given.
- `dither` : Set `true` to add a little noise, which hides the steps between close colors.

Each of these, apart from `bands`, `length` and `direction`, is also a property of the Gradient, which you can change at any time.

## Color bands

A band is a blend from one color to another. A gradient with several colors is several bands, placed end to end. The bands are held in a `Phaser.Display.ColorRamp`, in `gradient.ramp`.

```javascript
const gradient = this.add.gradient({
    bands: [
        { colorStart: 0x1b1446, colorEnd: 0xd9455f, size: 0.6 },
        { colorStart: 0xd9455f, colorEnd: 0xffd166 }
    ],
    start: { x: 0, y: 0 },
    shape: { x: 0, y: 1 }
}, 400, 300, 800, 600);
```

A band has these properties:

```javascript
{
    colorStart: 0x000000,
    colorEnd: 0xffffff,
    start: 0,
    end: 1,
    // size: 0.5,
    middle: 0.5,
    interpolation: 0,
    colorSpace: 0
}
```

- `colorStart`, `colorEnd` : The colors at each end of the band. If `colorEnd` is not given, the band is one flat color. A color is one of:
  - A number, such as `0xff0000`
  - A hex string, such as `'#ff0000'`
  - An array of red, green, blue and alpha, each from 0 to 1, such as `[ 1, 0, 0, 0.5 ]`
  - A `Phaser.Display.Color` object
- `start`, `end` : Where the band starts and ends along the gradient, from 0 to 1. A band with no `start` starts where the band before it ended. A band with no `end` ends at 1.
- `size` : The length of the band. It is only read if `end` is not given.
- `middle` : Where in the band the two colors are mixed half and half, from 0 to 1.
- `interpolation` : How the color changes across the band.
  - `0` : Linear, a straight blend
  - `1` : Curved, which changes fast at both ends and slowly in the middle
  - `2` : Sinusoidal, which changes slowly at both ends and fast in the middle
  - `3` : Curve start, which changes fast at the start
  - `4` : Curve end, which changes fast at the end
- `colorSpace` : How the two colors are mixed.
  - `0` : RGBA. The channels are blended directly.
  - `1` : HSVA, by the shortest way around the hue wheel. Red and blue blend through purple.
  - `2` : HSVA, with the hue always going up
  - `3` : HSVA, with the hue always going down

Place the bands end to end, with no gaps between them. You can leave a gap before the first band and after the last.

### Transparent colors

A Gradient has no `alpha`, and `setAlpha` does nothing. Give the colors an alpha instead, with an array of four numbers.

```javascript
// A soft white glow, which fades out to nothing
const glow = this.add.gradient({
    bands: { colorStart: [ 1, 1, 1, 1 ], colorEnd: [ 1, 1, 1, 0 ] },
    shapeMode: 2,
    start: { x: 0.5, y: 0.5 },
    shape: { x: 0.5, y: 0 }
}, 400, 300, 256, 256);

glow.setBlendMode(Phaser.BlendModes.ADD);
```

### Change the colors

Change a band, then call `encode` on the ramp, which sends the new colors to the GPU.

```javascript
gradient.ramp.bands[0].setColors(0x00ff00, 0x0000ff);
gradient.ramp.encode();
```

Or replace every band. This calls `encode` for you.

```javascript
gradient.ramp.setBands([
    { colorStart: 0xff0000, colorEnd: 0xffff00, size: 0.5 },
    { colorStart: 0xffff00, colorEnd: 0x00ff00 }
]);
```

## Shape

`start` is the point the gradient starts from. `shape` is a vector from there to where it ends. Both are measured across the rectangle, so `{ x: 1, y: 0 }` is its full width, and `{ x: 0, y: 1 }` is its full height. `shapeMode` says how the rest of the rectangle is filled.

- `0` : Linear. Straight stripes, at right angles to `shape`.
- `1` : Bilinear. As linear, but mirrored on the other side of `start`.
- `2` : Radial. Circles around `start`. The length of `shape` is the radius.
- `3` : Conic symmetric. The color changes with the angle around `start`. It starts along `shape`, ends opposite it, and is the same on both sides.
- `4` : Conic asymmetric. The color changes through a full turn around `start`, so there is a seam along `shape`.

```javascript
// Top to bottom
this.add.gradient({
    start: { x: 0, y: 0 },
    shape: { x: 0, y: 1 }
}, 400, 300, 800, 600);

// A circle which reaches the edges of a square
this.add.gradient({
    shapeMode: 2,
    start: { x: 0.5, y: 0.5 },
    shape: { x: 0.5, y: 0 }
}, 400, 300, 400, 400);
```

`start` and `shape` are `Vector2` objects on the Gradient, so you can move them later.

```javascript
gradient.start.set(0.5, 0.5);
gradient.shape.set(0.25, 0);
gradient.shapeMode = 2;
```

The shape is worked out as if the rectangle were a square. If the width and height are different, the gradient is stretched: a radial gradient becomes an ellipse.

## Repeat mode

The gradient runs from 0 at `start` to 1 at the end of `shape`. `repeatMode` says what is drawn outside that range.

- `0` : Extend. The first and last colors carry on.
- `1` : Truncate. Nothing is drawn, so the rest is transparent.
- `2` : Sawtooth. The gradient starts again.
- `3` : Triangular. The gradient runs forward, then backward, and so on.

```javascript
// Rings which repeat out from the center
this.rings = this.add.gradient({
    repeatMode: 3,
    shapeMode: 2,
    start: { x: 0.5, y: 0.5 },
    shape: { x: 0.05, y: 0 }
}, 400, 300, 800, 800);
```

A conic gradient never leaves the range 0 to 1, unless you give it an `offset`.

## Animate the gradient

`offset` moves the colors along the gradient. With a repeat mode of 2 or 3, raise it over time for a pattern which moves forever.

```javascript
update (time)
{
    this.rings.offset = time / 400;
}
```

With a repeat mode of 1, move `offset` from -1 to 1 for a single wave which crosses the rectangle once.

```javascript
this.tweens.add({
    targets: gradient,
    offset: { from: -1, to: 1 },
    duration: 1500
});
```

## Dither

Close colors spread over a large area show as steps. `dither` adds a small amount of noise to hide them. It works best on a Gradient which is not scaled or rotated.

```javascript
gradient.dither = true;
```

## Mask a gradient

A Gradient takes [filters](../fx.md), as any Game Object does. Here a conic gradient colors a gauge by angle, from green to red, and a Graphics arc masks it. The seam of the gradient points down, where the arc doesn't reach.

```javascript
const gradient = this.add.gradient({
    shapeMode: 4,
    bands: { colorStart: 0x22ff22, colorEnd: 0xff2222, colorSpace: 1 },
    start: { x: 0.5, y: 0.5 },
    shape: { x: 0, y: 0.5 }
}, 400, 300, 400, 400);

const arc = this.add.graphics();

arc.lineStyle(64, 0xffffff, 1);
arc.beginPath();
arc.arc(400, 300, 160, Phaser.Math.DegToRad(150), Phaser.Math.DegToRad(30));
arc.strokePath();
arc.setVisible(false);

gradient.enableFilters().filters.external.addMask(arc);
```

## Use a gradient as a texture

Draw the Gradient to a Dynamic Texture, and other Game Objects can use the result by its key. Do this for a gradient which never changes, as an Image is cheaper to draw.

```javascript
const gradient = this.make.gradient({
    x: 128,
    y: 128,
    width: 256,
    height: 256,
    config: { shapeMode: 2, start: { x: 0.5, y: 0.5 }, shape: { x: 0.5, y: 0 } },
    add: false
});

const texture = this.textures.addDynamicTexture('spotlight', 256, 256);

texture.draw(gradient).render();

gradient.destroy();

this.add.image(400, 300, 'spotlight');
```

See [Render Texture](render-texture.md).

## Other properties

See [Shader](shader.md) and [game object](../gameobjects.md).
