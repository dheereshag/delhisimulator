# Noise

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/noise) · [Guide](../../README.md)

The Noise Game Objects are rectangles filled with a random pattern, which a shader draws on the GPU. There are six of them, in three kinds: white noise, cellular noise and simplex noise. Use them for clouds, fire, smoke, water, TV static and rock, or to make a texture for a displacement filter or a normal map.

They were added in Phaser 4.0, and they need WebGL. Each one is a [Shader](shader.md) Game Object with its own shader program, so it has a position, size, origin, scale, rotation, depth, blend mode and scroll factor, and it can take filters and input. It has no alpha or tint of its own: put the alpha in its colors.

The same settings always give the same pattern, so the noise is the same every time the game runs.

## Add noise object

| Method | Class | Draws |
| --- | --- | --- |
| `this.add.noise` | `Noise` | White noise: a random value for each pixel |
| `this.add.noisecell2d` | `NoiseCell2D` | Cellular noise |
| `this.add.noisecell3d` | `NoiseCell3D` | Cellular noise which can change smoothly over time |
| `this.add.noisecell4d` | `NoiseCell4D` | Cellular noise which can change smoothly over time, in a loop |
| `this.add.noisesimplex2d` | `NoiseSimplex2D` | Simplex noise |
| `this.add.noisesimplex3d` | `NoiseSimplex3D` | Simplex noise with a third axis to scroll along |

The method names are all lower case. Each takes the same arguments:

```javascript
const noise = this.add.noisesimplex2d(config, x, y, width, height);
```

- `config` : The settings of the noise. Each kind has its own, listed below.
- `x`, `y` : The position. The default is 0, 0. The origin is the center.
- `width`, `height` : The size in pixels. The default is 128 by 128.

Add noise from JSON

```javascript
const noise = this.make.noisesimplex2d({
    x: 400,
    y: 300,
    width: 800,
    height: 600,
    config: {
        noiseCells: [ 8, 6 ],
        noiseIterations: 3
    },

    add: true
});
```

If your game can run in Canvas, check that `this.renderer.type === Phaser.WEBGL` before you add one.

## Colors

Every kind of noise blends between two colors. `noiseColorStart` is the color of the lowest values, and is black by default. `noiseColorEnd` is the color of the highest, and is white by default.

```javascript
const noise = this.add.noisesimplex2d({
    noiseColorStart: 0x446688,
    noiseColorEnd: 0xbbffaa
}, 400, 300, 800, 600);
```

A color is a number, a hex string, an array of red, green, blue and alpha from 0 to 1, or a `Phaser.Display.Color` object. Use an array for a color which is partly transparent, as `setAlpha` does nothing on these objects.

```javascript
// Clear where the noise is low, half white where it is high
noise.setNoiseColor([ 1, 1, 1, 0 ], [ 1, 1, 1, 0.5 ]);
```

## White noise

`this.add.noise` gives every pixel its own random value, like the static of a TV.

```javascript
const noise = this.add.noise({
    noiseOffset: [ 0, 0 ],
    noisePower: 1,
    noiseColorStart: 0x000000,
    noiseColorEnd: 0xffffff,
    noiseRandomChannels: false,
    noiseRandomNormal: false
}, 400, 300, 800, 600);
```

- `noiseOffset` : Moves the pattern, as `[ x, y ]`. An offset of 1 is the full width or height of the object.
- `noisePower` : A power the values are raised to. Above 1 there are fewer bright pixels, and below 1 there are fewer dark ones.
- `noiseRandomChannels` : Set `true` for a different value in each of the red, green and blue channels, which gives colored noise.
- `noiseRandomNormal` : Set `true` to draw a random normal vector in each pixel. This overrides `noiseRandomChannels`.

Each of these is also a property of the object. A small change to the offset gives a wholly different pattern, so a random offset each frame makes static:

```javascript
update ()
{
    this.noise.noiseOffset[0] = Math.random();
}
```

For the same reason, white noise can't be scrolled smoothly by its offset. To scroll it, [draw it to a texture](#use-noise-as-a-texture) and show that in a [Tile Sprite](tile-sprite.md).

## Cellular noise

Cellular noise, also known as Worley or Voronoi noise, is a pattern of cells, dark in the middle and light at the edges. It suits water, scales, cracked ground and cobbles.

```javascript
const cells = this.add.noisecell2d({
    noiseCells: [ 32, 32 ],
    // noiseWrap: [ 32, 32 ],
    noiseOffset: [ 0, 0 ],
    noiseVariation: [ 1, 1 ],
    noiseIterations: 1,
    noiseMode: 0,
    noiseSmoothing: 1,
    noiseNormalMap: false,
    noiseNormalScale: 1,
    noiseColorStart: 0x000000,
    noiseColorEnd: 0xffffff,
    noiseSeed: [ 1, 2, 3, 4, 5, 6, 7, 8 ]
}, 400, 300, 512, 512);
```

- `noiseCells` : How many cells there are across and down the object. Keep it between 2 and about an eighth of the size of the object in pixels.
- `noiseWrap` : How many cells there are before the pattern repeats. The default is the same as `noiseCells`, so the left edge joins the right, and the top joins the bottom.
- `noiseOffset` : Moves the pattern. An offset of 1 is the full width or height of the object. Keep it below a few thousand, or the pattern turns blocky.
- `noiseVariation` : How far each cell can move from a regular grid, from 0, which gives squares, to 1. Don't go above 1.
- `noiseIterations` : How many layers of detail are drawn. Each layer has cells half the size of the last, and counts half as much. Each one costs time on the GPU, and there is little to see above 5.
- `noiseMode` : What is drawn.
  - `0` : Cells with sharp edges between them
  - `1` : Each cell in one flat, random shade
  - `2` : Cells with smooth edges between them
- `noiseSmoothing` : How smooth the edges are in mode 2. Below 1 is sharper, and above 1 is smoother.
- `noiseNormalMap`, `noiseNormalScale` : See [Normal maps](#normal-maps).
- `noiseSeed` : The numbers the pattern is made from. Other numbers give another pattern. Keep them small.

Each of these is also a property of the object. The arrays must have one number for each axis: 2 for `noisecell2d`, 3 for `noisecell3d` and 4 for `noisecell4d`. `noiseSeed` has 8, 12 or 16 numbers.

```javascript
// A new pattern every time
cells.randomizeNoiseSeed();

// After you change noiseCells, make the edges join again
cells.noiseCells = [ 16, 16 ];
cells.wrapNoise();
```

### Scroll and change the pattern

Change the first two numbers of `noiseOffset` to scroll the pattern.

```javascript
update (time, delta)
{
    this.cells.noiseOffset[0] += delta / 10000;
}
```

`noisecell3d` has a third axis. The object shows a flat slice through a block of cells, and the third number of `noiseOffset` moves the slice through the block, so the cells swell, shrink and merge. The third number of `noiseCells` is how many cells deep the block is. With 1, an offset of 1 moves the slice by one cell.

```javascript
create ()
{
    this.cells = this.add.noisecell3d({
        noiseCells: [ 16, 9, 1 ]
    }, 400, 300, 800, 450);
}

update (time)
{
    this.cells.noiseOffset[2] = time / 5000;
}
```

The offset grows without end, so in time the pattern turns blocky. `noisecell4d` has a fourth axis to avoid this. Move its third and fourth numbers around a circle, and the pattern keeps changing while the offset stays small. It is back where it started after each turn.

```javascript
create ()
{
    this.cells = this.add.noisecell4d({
        noiseCells: [ 16, 9, 16, 16 ]
    }, 400, 300, 800, 450);
}

update (time)
{
    const t = time / 16000;

    this.cells.noiseOffset[2] = Math.cos(t);
    this.cells.noiseOffset[3] = Math.sin(t);
}
```

## Simplex noise

Simplex noise is a smooth, cloudy pattern, made by Ken Perlin as a faster and better kind of Perlin noise. It suits clouds, smoke, fire, water and heat haze.

```javascript
const clouds = this.add.noisesimplex2d({
    noiseCells: [ 32, 32 ],
    // noisePeriod: [ 32, 32 ],
    noiseOffset: [ 0, 0 ],
    noiseFlow: 0,
    noiseIterations: 1,
    noiseWarpAmount: 0,
    noiseWarpIterations: 1,
    noiseValueFactor: 0.5,
    noiseValueAdd: 0.5,
    noiseValuePower: 1,
    noiseNormalMap: false,
    noiseNormalScale: 1,
    noiseColorStart: 0x000000,
    noiseColorEnd: 0xffffff,
    noiseSeed: [ 1, 2 ]
}, 400, 300, 512, 512);
```

- `noiseCells` : How many cells of noise there are across and down the object. Fewer cells give larger, softer shapes.
- `noisePeriod` : How many cells there are before the pattern repeats. The default is the same as `noiseCells`, so the edges of the object join.
- `noiseOffset` : Moves the pattern. Here an offset of 1 is one cell.
- `noiseFlow` : Changes the pattern in place, without moving it. It is an angle, so the pattern is back where it started after `Math.PI * 2`.
- `noiseIterations` : How many layers of detail are drawn. Each one costs time on the GPU, and there is little to see above 5.
- `noiseWarpAmount` : How much the pattern is bent by more noise, which makes it look turbulent. At 0, which is the default, no time is spent on it.
- `noiseWarpIterations` : How many layers of noise the warp uses.
- `noiseValueFactor`, `noiseValueAdd`, `noiseValuePower` : The noise runs from -1 to 1. It is multiplied by the factor, the add is added, and the result is raised to the power, to give the value from 0 to 1 which picks the color. Lower the add for more of the start color, and raise it for more of the end color.
- `noiseSeed` : The numbers the pattern is made from. `noisesimplex2d` takes 2 numbers. `noisesimplex3d` takes 3, which must be whole numbers.

`noisesimplex3d` has three numbers in `noiseCells`, `noisePeriod` and `noiseOffset`. The third number of its offset moves through the pattern, as it does for cellular noise.

There are six more settings which shape the layers of detail: `noiseDetailPower`, `noiseFlowPower` and `noiseContributionPower`, and `noiseWarpDetailPower`, `noiseWarpFlowPower` and `noiseWarpContributionPower` for the warp. Each is 2 by default, which makes every layer twice as fine as the last, flow twice as fast, and count half as much.

### Animate simplex noise

Raise `noiseFlow` to make the pattern churn, and change `noiseOffset` to make it drift.

```javascript
create ()
{
    this.clouds = this.add.noisesimplex2d({
        noiseCells: [ 4, 4 ],
        noiseIterations: 4,
        noiseColorStart: [ 1, 1, 1, 0 ],
        noiseColorEnd: [ 1, 1, 1, 0.8 ],
        noiseWarpAmount: 0.1
    }, 400, 300, 800, 600);

    this.tweens.add({
        targets: this.clouds,
        noiseFlow: Math.PI * 2,
        duration: 8000,
        repeat: -1
    });
}

update (time)
{
    this.clouds.noiseOffset[0] = -time / 5000;
}
```

## Normal maps

Set `noiseNormalMap` on cellular or simplex noise, and it draws a normal map of the pattern, as if the values were heights. `noiseNormalScale` sets how steep the slopes are: 1 is the default, and higher is steeper. On cellular noise, use it with `noiseMode` 0 or 2. The heat haze below uses one.

## Use noise as a texture

`setRenderToTexture` makes the object draw into a texture with the key you give, in place of the screen. Other Game Objects and filters can then use that texture. While the object is on the display list, the texture is redrawn every frame, so the noise can still be animated.

This makes a heat haze. A small normal map of noise is the texture of a Displacement [filter](../fx.md) on a background image:

```javascript
create ()
{
    this.haze = this.add.noisesimplex2d({
        noiseCells: [ 9, 9 ],
        noiseIterations: 2,
        noiseNormalMap: true
    }, 0, 0, 160, 90).setRenderToTexture('haze');

    const background = this.add.image(400, 300, 'background');

    background.enableFilters().filters.internal.addDisplacement('haze', 0.1);
}

update (time)
{
    this.haze.noiseFlow = (time / 1000) % (Math.PI * 2);
}
```

A pattern whose edges join can also be tiled. Show the texture in a [Tile Sprite](tile-sprite.md), and scroll that with its `tilePositionX` and `tilePositionY`:

```javascript
this.add.noisecell2d({ noiseCells: [ 8, 8 ] }, 0, 0, 256, 256).setRenderToTexture('cells');

const water = this.add.tileSprite(400, 300, 800, 600, 'cells');
```

## Cost

Each Noise object is a draw call of its own. The work the GPU does grows with the size of the object on screen, with `noiseIterations`, and with `noiseWarpIterations` when `noiseWarpAmount` is above 0. For noise which covers the screen, draw a small object to a texture and scale that up, as the heat haze above does.

## Other properties

See [Shader](shader.md) and [game object](../gameobjects.md).
