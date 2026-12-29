# Sky

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/sky) · [Guide](../../README.md)

A Sky is a rectangle filled with a vertical gradient, cut into chunky horizontal bands, like the raster skies of 16-bit games. You give it a few key colors, as you would the stops of a gradient in an art package, and it blends between them. It can also draw fields of stars over itself, which scroll in layers or fly towards you.

Use it for the backdrop of a level, a title screen, a starfield for a shooter, or falling snow. By default a Sky fills the game, has its origin at its top left, and has a scroll factor of 0, so it stays still as the Camera moves.

The Sky Game Object was added in Phaser 4.3. It needs WebGL. Its colors are held in a texture 256 pixels wide and 1 pixel tall, and it is drawn in one draw call, as is each field of stars.

## Add sky object

Give it the colors, from the top of the Sky to the bottom:

```javascript
const sky = this.add.sky([ 0x1e6fd9, 0xd8f1ff ]);
```

Or the name of a preset:

```javascript
const sky = this.add.sky('sunset');
```

Or a [configuration](#configuration) object. A Sky can also have a position and size of its own:

```javascript
const sky = this.add.sky(config, x, y, width, height);
```

- `config` : An array of colors, the name of a preset, or a configuration object. The default is the `day` preset.
- `x`, `y` : The position of the top left of the Sky. The default is 0, 0.
- `width`, `height` : The size in pixels. The default is the size of the game.

Add sky from JSON

```javascript
const sky = this.make.sky({ config: 'night', x: 0, y: 0, add: true });
```

`config` is the colors, a preset or a configuration object, as above. `width` and `height` can be given too.

If your game can run in Canvas, check that `this.renderer.type === Phaser.WEBGL` before you add one.

## Colors

The colors are an array. Each entry is one of:

- A color, such as `0xff0000`, `'#ff0000'` or `'rgb(255, 0, 0)'`
- An array of a color and how far down the Sky it is, as a percentage, such as `[ 0xff0000, 25 ]`. A third entry is its alpha, from 0 to 1.
- An object with `color`, `percent` and `alpha` properties

```javascript
const sky = this.add.sky([
    [ 0x1b1446, 0 ],
    [ 0xd9455f, 60 ],
    [ 0xffd166, 100 ]
]);
```

A color with no percentage is spaced evenly between its neighbors. The first color is at 0 and the last is at 100, unless you say otherwise. Two colors at the same percentage make a hard edge.

```javascript
// Sky above, ground below, with a hard edge at the horizon
this.add.sky([ 0x1e6fd9, [ 0xd8f1ff, 70 ], [ 0x3a5a2a, 70 ], 0x1c2e14 ]);
```

Call `setColors` to change them. It updates a small texture, so you can call it as often as you like, even every frame.

```javascript
sky.setColors([ 0x0b0c2a, 0x7b3f8c, 0xe07a5f ]);
sky.setColors('night');
```

`sky.stops` holds the colors as they were read, sorted from top to bottom. It is read-only.

### Presets

The presets are `day`, `dawn`, `sunset`, `dusk`, `night` and `rainbow`. They are in `Phaser.GameObjects.Sky.Presets`, and you can add your own:

```javascript
Phaser.GameObjects.Sky.Presets.swamp = [ 0x0b1f0b, 0x3fa34d, 0xd9ff66 ];

this.add.sky('swamp');
```

The colors of `rainbow` end where they start, so they repeat without a seam.

## Configuration

Every property is optional. These are the defaults:

```javascript
const sky = this.add.sky({
    colors: 'day',
    bandHeight: 16,
    smoothness: 0,
    gradientHeight: 0,
    scrollY: 0,
    scrollSpeed: 0,
    cameraFactor: 0,
    scrollBands: false,
    repeat: false,
    alpha: 1,
    // stars: { count: 200 }
});
```

- `colors` : The [colors](#colors), or the name of a preset.
- `bandHeight`, `smoothness` : See [Bands](#bands).
- `gradientHeight`, `cameraFactor` : See [Follow the Camera](#follow-the-camera).
- `scrollY`, `scrollSpeed`, `scrollBands`, `repeat` : See [Scroll the colors](#scroll-the-colors).
- `alpha` : The alpha of the Sky and its stars.
- `stars` : The settings of a field of [stars](#stars), or an array of them.

Each of these, apart from `colors` and `stars`, is also a property of the Sky.

## Bands

Each band is `bandHeight` pixels tall, and is one flat color. The default is 16. Set it to 0 for a smooth gradient with no bands.

`setBands` takes how many bands you want. It works out `bandHeight` from the height the colors cover now, so call it again if you change the height of the Sky, or its `gradientHeight`.

`smoothness` blends each band towards the next. At 0 the bands are flat, and at 1 the Sky is a smooth gradient.

```javascript
sky.setBandHeight(32);

sky.setBands(12);

sky.smoothness = 0.5;
```

## Follow the Camera

A Sky doesn't move, but its colors can follow the Camera's vertical scroll. `setGradientHeight` makes the colors cover more pixels than the Sky is tall, and says how much of the Camera's scroll they follow. The Sky then shows a part of the colors, which changes as the Camera moves up and down.

```javascript
// The world is 3000 pixels tall. The Sky is light at the top of it, and dark at the bottom.
const sky = this.add.sky([ 0x9be7ff, 0x3a7bd5, 0x1b2a6b, 0x000000 ]);

sky.setGradientHeight(3000, 1);

this.cameras.main.setBounds(0, 0, 1600, 3000);
```

- `height` : How many pixels the colors cover. 0 is the height of the Sky.
- `cameraFactor` : How much of the Camera's vertical scroll the colors follow. At 1 they move as fast as the world does, so each color belongs to a height in the world. At 0 the Camera doesn't change them.

The Camera's horizontal scroll never changes the colors.

## Scroll the colors

`scrollY` is how far down the colors the top of the Sky is, in pixels. Change it to scroll the colors by hand. `scrollSpeed` changes it for you, in pixels per second: a positive speed moves the colors up the Sky.

```javascript
// scrollY, then scrollSpeed
sky.setScrollY(0, 60);
```

Set `repeat` to have the colors start again when they are scrolled past their end. Without it, the first and last colors carry on forever. For colors which repeat without a seam, make the last color the same as the first.

```javascript
const sky = this.add.sky({
    colors: [ 0xfff275, 0xff8c42, 0xff3c38, 0xa23e48, 0xfff275 ],
    bandHeight: 8,
    repeat: true,
    scrollSpeed: 60
});
```

When the colors scroll, the bands stay where they are and the colors move through them. Set `sky.scrollBands = true` to move the bands themselves, as a tall image of them would.

## Alpha

A [Shader](shader.md) can't have its alpha set, but a Sky can, with `sky.setAlpha(0.5)` or its `alpha` property. The alpha covers the Sky and its stars.

## Stars

`addStars` adds a field of stars, drawn over the colors and over any stars added before. It returns a `SkyStars` object, not the Sky, so keep it if you want to change the stars later.

```javascript
const sky = this.add.sky('night');

const stars = sky.addStars();
```

With no settings you get 200 white stars of one pixel each, in 3 layers. The nearest layer follows the Camera at half its speed, and the furthest layers are the slowest and the faintest. The stars are placed and moved on the GPU, so they cost the same whether they move or not.

These are the main settings, with their defaults:

```javascript
const stars = sky.addStars({
    count: 200,
    layers: 3,
    color: 0xffffff,
    alpha: 1,
    farAlpha: 0.3,
    size: 1,
    speedX: 0,
    speedY: 0,
    farSpeed: 0.25,
    cameraFactor: 0.5,
    scrollX: 0,
    scrollY: 0,
    visible: true
});
```

- `count` : How many stars there are.
- `layers` : How many layers they are spread over.
- `color`, `farColor` : The colors of the nearest and the furthest stars. Those between are blended. The default `farColor` is the same as `color`.
- `alpha`, `farAlpha` : The alphas of the nearest and the furthest stars.
- `size`, `farSize` : The widths of the nearest and the furthest stars, in pixels. The default `farSize` is the same as `size`.
- `speedX`, `speedY` : How fast the nearest stars move by themselves, in pixels per second. Positive is right and down.
- `farSpeed` : How fast the furthest layer moves, compared to the nearest. At 1 every layer moves together.
- `cameraFactor` : How much of the Camera's scroll moves the nearest stars. At 0 the Camera doesn't move them, and at 1 they move as the world does. `cameraFactorX` and `cameraFactorY` set each axis.
- `scrollX`, `scrollY` : How far the nearest stars have scrolled, in pixels. The speeds change these for you, or you can set them to scroll the stars by hand.
- `seed` : A number which places the stars. Two fields with the same seed have their stars in the same places. By default each field in a Sky has its own.
- `key`, `frame` : A texture to draw each star with. See [Textured stars](#textured-stars).
- `visible` : Set `false` to hide the stars.

Each of these, apart from `cameraFactor`, `key` and `frame`, is also a property of the `SkyStars` object, and can be changed at any time. It has methods for the settings which come in pairs:

```javascript
stars.setColor(0xffffff, 0x6688ff);   // color, farColor
stars.setSize(3, 1);                  // size, farSize
stars.setSpeed(0, 40);                // speedX, speedY

stars.count = 500;
stars.visible = false;
```

A vertical shooter needs no Camera movement, only a speed:

```javascript
this.add.sky([ 0x000008, 0x10204a ]).addStars({ count: 300, speedY: 120, size: 2, farSize: 1 });
```

A Sky can have several fields of stars. They are in `sky.stars`, in the order they are drawn. `stars.destroy()` removes one field, and `sky.removeStars()` removes them all.

### 3D stars

Set `is3D` and the stars fly out from a point on the Sky, as if you were travelling through them. They grow and brighten as they near. Layers are not used.

```javascript
const stars = sky.addStars({
    is3D: true,
    count: 600,
    speedZ: 0.3,
    size: 4,
    farSize: 1
});
```

- `speedZ` : How fast the stars fly towards you. At 1 a star takes a second to pass. The default is 0.25. A negative speed makes them fall away.
- `originX`, `originY` : The point they fly out from, from 0, 0 at the top left of the Sky to 1, 1 at its bottom right. Change these to steer.

### Textured stars

Give a texture `key`, and a `frame` if it has them, and each star is drawn with it, tinted by the color of the stars. The default size is then the width of the frame. This makes snow, rain, leaves or dust.

```javascript
const sky = this.add.sky([ 0x24344d, 0x5b7896, 0xc9d6e2 ]);

const snow = sky.addStars({
    key: 'snowflake',
    count: 150,
    layers: 4,
    size: 32,
    farSize: 8,
    speedX: 30,
    speedY: 120,
    farAlpha: 0.5
});
```

`snow.setTexture(key, frame)` changes the texture later. Call it with no arguments to go back to a single pixel. It doesn't change the size of the stars: call `setSize` for that.

## Fill text with a Sky

A Sky is a rectangle, so it can be masked, as any Game Object can. Here a small Sky is masked by a Text object, which fills the text with scrolling bands of color.

```javascript
const text = this.make.text({
    x: 400,
    y: 300,
    text: 'PHASER',
    origin: 0.5,
    style: { font: 'bold 160px Arial', fill: '#ffffff' },
    add: false
});

const bounds = text.getBounds();

const sky = this.add.sky({
    colors: [ 0xfff275, 0xff8c42, 0xff3c38, 0xa23e48, 0xfff275 ],
    bandHeight: 8,
    repeat: true,
    scrollSpeed: 60
}, bounds.x, bounds.y, bounds.width, bounds.height);

sky.enableFilters().filters.external.addMask(text);
```

## Other properties

A Sky is a [Shader](shader.md) Game Object, so it has a position, size, origin, scale, depth, blend mode and scroll factor. See [Shader](shader.md) and [game object](../gameobjects.md).
