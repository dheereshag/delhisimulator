# Display

[Original](https://phaser.io/oss/docs/phaser/concepts/display) · [Guide](../README.md)

This page covers blend modes, colors and masks. Each has a page of its own with more detail: [Blend Mode](https://phaser.io/oss/docs/phaser/concepts/display/blend-mode.md), [Color](https://phaser.io/oss/docs/phaser/concepts/display/color.md) and [Masks](https://phaser.io/oss/docs/phaser/concepts/display/masks.md). For shader effects such as blur and glow, see [Filters](fx.md).

## Blend Mode

Control how textures are blended with the background when rendering. Setting a blend mode affects how the colors of a sprite or a game object are combined with the colors of the pixels behind them.

Blend modes have different effects under Canvas and WebGL, and from browser to browser, depending on support. Blend Modes also cause a WebGL batch flush should it encounter a new blend mode. For these reasons try to be careful about the construction of your Scene and the frequency in which blend modes are used.

```javascript
const sprite = this.add.sprite(400, 300, 'flare');

sprite.setBlendMode(Phaser.BlendModes.ADD);
// sprite.setBlendMode('ADD');
// sprite.blendMode = Phaser.BlendModes.ADD;
```

### WebGL and Canvas

- `'NORMAL'`, or `Phaser.BlendModes.NORMAL`, or `0`
  - Default setting and draws new shapes on top of the existing canvas content.
- `'ADD'`, or `Phaser.BlendModes.ADD`, or `1`
  - Where both shapes overlap the color is determined by adding color values.
- `'MULTIPLY'`, or `Phaser.BlendModes.MULTIPLY`, or `2`
  - The pixels of the top layer are multiplied with the corresponding pixel of the bottom layer. A darker picture is the result.
- `'SCREEN'`, or `Phaser.BlendModes.SCREEN`, or `3`
  - The pixels are inverted, multiplied, and inverted again. A lighter picture is the result (opposite of multiply)
- `'ERASE'`, or `Phaser.BlendModes.ERASE`, or `17`
  - Alpha erase blend mode. Only works when rendering to a framebuffer, like a *Render Texture*

### Canvas only

A Game Object can only use these modes in the Canvas Renderer. In WebGL it is drawn with the `NORMAL` blend mode. To use them in WebGL, blend a texture over a Game Object or a Camera with the [Blend filter](fx.md#blend).

- `'OVERLAY'`, or `Phaser.BlendModes.OVERLAY`, or `4`
  - A combination of multiply and screen. Dark parts on the base layer become darker, and light parts become lighter.
- `'DARKEN'`, or `Phaser.BlendModes.DARKEN`, or `5`
  - Retains the darkest pixels of both layers.
- `'LIGHTEN'`, or `Phaser.BlendModes.LIGHTEN`, or `6`
  - Retains the lightest pixels of both layers.
- `'COLOR_DODGE'`, or `Phaser.BlendModes.COLOR_DODGE`, or `7`
  - Divides the bottom layer by the inverted top layer.
- `'COLOR_BURN'`, or `Phaser.BlendModes.COLOR_BURN`, or `8`
  - Divides the inverted bottom layer by the top layer, and then inverts the result.
- `'HARD_LIGHT'`, or `Phaser.BlendModes.HARD_LIGHT`, or `9`
  - A combination of multiply and screen like overlay, but with top and bottom layer swapped.
- `'SOFT_LIGHT'`, or `Phaser.BlendModes.SOFT_LIGHT`, or `10`
  - A softer version of hard-light. Pure black or white does not result in pure black or white.
- `'DIFFERENCE'`, or `Phaser.BlendModes.DIFFERENCE`, or `11`
  - Subtracts the bottom layer from the top layer or the other way round to always get a positive value.
- `'EXCLUSION'`, or `Phaser.BlendModes.EXCLUSION`, or `12`
  - Like difference, but with lower contrast.
- `'HUE'`, or `Phaser.BlendModes.HUE`, or `13`
  - Preserves the luma and chroma of the bottom layer, while adopting the hue of the top layer.
- `'SATURATION'`, or `Phaser.BlendModes.SATURATION`, or `14`
  - Preserves the luma and hue of the bottom layer, while adopting the chroma of the top layer.
- `'COLOR'`, or `Phaser.BlendModes.COLOR`, or `15`
  - Preserves the luma of the bottom layer, while adopting the hue and chroma of the top layer.
- `'LUMINOSITY'`, or `Phaser.BlendModes.LUMINOSITY`, or `16`
  - Preserves the hue and chroma of the bottom layer, while adopting the luma of the top layer.
- `'SOURCE_IN'`, or `Phaser.BlendModes.SOURCE_IN`, or `18`
  - The new shape is drawn only where both the new shape and the destination canvas overlap. Everything else is made transparent.
- `'SOURCE_OUT'`, or `Phaser.BlendModes.SOURCE_OUT`, or `19`
  - The new shape is drawn where it doesn't overlap the existing canvas content.
- `'SOURCE_ATOP'`, or `Phaser.BlendModes.SOURCE_ATOP`, or `20`
  - The new shape is only drawn where it overlaps the existing canvas content.
- `'DESTINATION_OVER'`, or `Phaser.BlendModes.DESTINATION_OVER`, or `21`
  - New shapes are drawn behind the existing canvas content.
- `'DESTINATION_IN'`, or `Phaser.BlendModes.DESTINATION_IN`, or `22`
  - The existing canvas content is kept where both the new shape and existing canvas content overlap. Everything else is made transparent.
- `'DESTINATION_OUT'`, or `Phaser.BlendModes.DESTINATION_OUT`, or `23`
  - The existing content is kept where it doesn't overlap the new shape.
- `'DESTINATION_ATOP'`, or `Phaser.BlendModes.DESTINATION_ATOP`, or `24`
  - The existing canvas is only kept where it overlaps the new shape. The new shape is drawn behind the canvas content.
- `'LIGHTER'`, or `Phaser.BlendModes.LIGHTER`, or `25`
  - Where both shapes overlap the color is determined by adding color values.
- `'COPY'`, or `Phaser.BlendModes.COPY`, or `26`
  - Only the new shape is shown.
- `'XOR'`, or `Phaser.BlendModes.XOR`, or `27`
  - Shapes are made transparent where both overlap and drawn normal everywhere else.

## Color

The Color class holds a single color value and allows for easy modification and reading of it. The [Color](https://phaser.io/oss/docs/phaser/concepts/display/color.md) page lists all of its methods.

### Get color integer

- RGB to color

    ```javascript
    const color = Phaser.Display.Color.GetColor(red, green, blue);
    ```

  - `red`, `green`, `blue` : 0 ~ 255
- Hex string to color

    ```javascript
    const color = Phaser.Display.Color.HexStringToColor(hex).color;
    ```

  - hex : `#0033ff`, `#03f`, `0x0033ff`, or `0x03f`
- HSV to color

    ```javascript
    const color = Phaser.Display.Color.HSVToRGB(h, s, v).color;
    ```

  - `h`, `s`, `v` : 0 ~ 1

### Color integer to RGB

```javascript
const rgb = Phaser.Display.Color.IntegerToRGB(color);
```

- `color` : Color integer (`0xAARRGGBB`)
- `rgb` : JSON object (`{r, g, b, a}`)

### Color object

- Create via r,g,b,a components

    ```javascript
    const color = new Phaser.Display.Color(red, green, blue); // alpha = 255
    // const color = new Phaser.Display.Color(red, green, blue, alpha);
    ```

  - `red`, `green`, `blue`, `alpha`: 0 ~ 255
- Create via hex string, RGB string, color integer or color object

    ```javascript
    const color = Phaser.Display.Color.ValueToColor(input);
    ```

- Set color

    ```javascript
    color.setTo(red, green, blue);  // alpha = 255
    // color.setTo(red, green, blue, alpha);
    ```

- Change color

    ```javascript
    color.brighten(value);
    color.saturate(value);
    color.desaturate(value);
    color.lighten(value);
    color.darken(value);
    ```

  - `value` : Percentage, 0 ~ 100
- Read color

    ```javascript
    const c = color.color;      // color integer, without alpha
    const c32 = color.color32;  // color integer, with alpha
    const css = color.rgba;     // CSS color string
    const r = color.red;        // 0 ~ 255, also green, blue, alpha
    const h = color.h;          // 0 ~ 1, also s, v
    ```

### Interpolation

Interpolate between 2 colors.

```javascript
const colorOut = Phaser.Display.Color.Interpolate.ColorWithColor(color1, color2, length, index);
```

- `length`, `index` : t = `index/length` (0~1)
- `colorOut` : JSON object (`{r, g, b, a, color}`)

## Masks

A mask hides parts of a Game Object, or of a Camera, as it is drawn. The [Masks](https://phaser.io/oss/docs/phaser/concepts/display/masks.md) page is the full guide. There are three kinds of mask:

- The Mask filter uses the alpha of a texture, or of another Game Object. WebGL only.
- The [Stencil](gameobjects/stencil.md) Game Object cuts a hard-edged shape out of everything drawn after it. WebGL only.
- The Geometry Mask clips a Game Object to the shapes of a Graphics object. Canvas Renderer only.

The Bitmap Mask of Phaser 3 has been removed, along with `createBitmapMask` and `this.add.bitmapMask`. The Mask filter replaces it.

### Mask filter

1. Create the Game Object to use as the mask. It can be any Game Object, such as [graphics](gameobjects/graphics.md), [image](gameobjects/image.md), [sprite](gameobjects/sprite.md) or [text](gameobjects/text.md).

    ```javascript
    const shape = this.make.graphics();

    shape.fillStyle(0xffffff).fillCircle(400, 300, 150);
    ```

2. Enable filters on the Game Object to mask, and add the mask

    ```javascript
    gameObject.enableFilters();

    const mask = gameObject.filters.external.addMask(shape);
    ```

The Game Object is drawn where the mask is opaque, and hidden where it is transparent.

A mask in `filters.external` is placed in the world, and does not follow the Game Object. A mask in `filters.internal` covers the Game Object and follows it.

A Camera is masked in the same way, and needs no `enableFilters`:

```javascript
this.cameras.main.filters.external.addMask(shape);
```

### Invert a mask

```javascript
const mask = gameObject.filters.external.addMask(shape, true);
// mask.invert = true;
```

### Remove a mask

```javascript
gameObject.filters.external.remove(mask);
```

### Geometry mask

The Geometry Mask is for the Canvas Renderer only. In WebGL, `setMask` does nothing and logs a warning.

1. Create [graphics](gameobjects/graphics.md)

    ```javascript
    const shape = this.make.graphics();
    ```

1. Create mask

    ```javascript
    const mask = shape.createGeometryMask();
    ```

1. Apply mask

    ```javascript
    gameObject.setMask(mask);
    ```

1. Clear mask

    ```javascript
    gameObject.clearMask();
    // gameObject.clearMask(true);  // also destroy the mask
    ```

## Tutorials

- [Day / Night Cycle](https://phaser.io/tutorials/game-mechanics/day-night-cycle): a sky which blends between day, dusk and night colors with `Interpolate.ColorWithColor`
- [Moral Choices](https://phaser.io/tutorials/game-mechanics/moral-choices): a background tint worked out from an alignment score with `GetColor`
- [Weak Points](https://phaser.io/tutorials/game-mechanics/weak-points): spark particles drawn with the `ADD` blend mode when a boss is hit
- [Light & Shadow](https://phaser.io/tutorials/game-mechanics/light-and-shadow): lamp bulbs which glow with `setBlendMode('ADD')`

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
