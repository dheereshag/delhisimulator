# Filters (FX)

[Original](https://phaser.io/oss/docs/phaser/concepts/fx) · [Guide](../README.md)

A Filter is a shader effect, such as a blur, a glow or a color change. It takes the image of a Game Object or a Camera and draws a new one. You can add filters to any Game Object and to any Camera, add several to the same object, and change their order.

In Phaser 3 these were called FX. The `preFX` and `postFX` properties from Phaser 3 are gone. Use the `filters.internal` and `filters.external` lists described on this page.

> **Warning**
>
> Filters need the WebGL Renderer. In the Canvas Renderer `enableFilters` does nothing, and the `filters` property of a Game Object stays `null`.

## Enable filters

### On a Game Object

Call `enableFilters` on the Game Object first. Its `filters` property is `null` until you do. Then add a filter to one of its two lists, `filters.internal` or `filters.external`:

```javascript
const sprite = this.add.sprite(400, 300, 'hero');

sprite.enableFilters();

const glow = sprite.filters.internal.addGlow(0xffff00, 4);
```

Each `add` method returns the filter's controller. Keep it, and change its properties at any time:

```javascript
glow.outerStrength = 8;
glow.color = 0xff0000;
```

A game set to `Phaser.AUTO` can fall back to the Canvas Renderer, so check the renderer if your game must run there too:

```javascript
if (this.renderer.type === Phaser.WEBGL)
{
    sprite.enableFilters();
    sprite.filters.internal.addBlur();
}
```

### On a Camera

A Camera always has its `filters`. There is no need to enable them. The filters apply to everything the Camera draws:

```javascript
const camera = this.cameras.main;

camera.filters.internal.addPixelate(4);
camera.filters.external.addVignette(0.5, 0.5, 0.6, 0.4);
```

### On many Game Objects

Each Game Object with a filter is drawn to its own texture, then once more for each filter. To give many objects the same filter, put them in a [Container](gameobjects/container.md) or a [Layer](gameobjects/layer.md) and add the filter to that:

```javascript
const world = this.add.layer();

world.add(this.add.image(400, 300, 'background'));
world.add(this.add.sprite(400, 300, 'hero'));

world.enableFilters();
world.filters.internal.addBlur(1);
```

## Internal and external

Each Game Object and Camera has two lists of filters.

- `filters.internal` : These filters run on the object before it is moved, rotated and scaled. A horizontal blur on a rotated sprite turns with the sprite. The texture is only as large as the object, so these are the cheaper ones. Use this list unless you need the other.
- `filters.external` : These filters run on the object as it appears on screen. A horizontal blur on a rotated sprite stays horizontal. The texture is as large as the screen.

```javascript
sprite.setRotation(0.8);

//  The blur turns with the sprite
sprite.filters.internal.addBlur(0, 8, 0);
```

```javascript
sprite.setRotation(0.8);

//  The blur stays horizontal
sprite.filters.external.addBlur(0, 8, 0);
```

The internal filters run first, in the order of their list, then the external filters, in the order of theirs. Each filter is given the image made by the one before it.

Some Game Objects have no size of their own: a Graphics object, a Layer, and a Container which has not been given a size. Shape objects are treated the same way, so their strokes are not cut off. The internal filters of these objects are drawn at the size of the Camera, as external filters are.

## Padding

An internal filter draws into a texture the size of the Game Object. Blur, Bokeh, Displacement, Glow and Shadow draw past the edges of the object, and are cut off there unless the texture has room around it. This room is the padding of the filter.

A filter has no padding by default. Call `setPaddingOverride(null)` and the filter works out how much it needs:

```javascript
const glow = sprite.filters.internal.addGlow(0x00ffff, 4);

glow.setPaddingOverride(null);
```

You can set the padding yourself. The arguments are the left, top, right and bottom edges. To add room, the left and top values are negative:

```javascript
//  16 pixels of padding on every side
glow.setPaddingOverride(-16, -16, 16, 16);

//  No padding
glow.setPaddingOverride();
```

The internal filters of a Camera only see what is inside the Camera. To blur a whole Camera without dark edges, make the Camera larger with `getPaddingWrapper`. It returns an object to use in place of the Camera: its position, size and scroll are those the Camera had without the padding.

```javascript
const camera = this.cameras.main.getPaddingWrapper(16);

camera.filters.internal.addBlur();
camera.scrollX = 100;
```

Use one padding wrapper for a Camera at a time.

## Order, disable and remove

Filters run in the order they were added. A list has a `list` array which holds its controllers. You can move the controllers within this array to change the order:

```javascript
const filters = sprite.filters.internal;

filters.addBlur();
filters.addGlow();

//  Run the glow first
filters.list.reverse();
```

To add a filter at a position in the list, create its controller and pass it to `add` with an index. A controller is given the Camera which owns the list:

```javascript
const pixelate = new Phaser.Filters.Pixelate(sprite.filterCamera, 4);

sprite.filters.internal.add(pixelate, 0);
```

For a Camera, the Camera itself is the owner: `new Phaser.Filters.Pixelate(camera, 4)`.

Turn a filter off, without removing it:

```javascript
glow.setActive(false);
// glow.active = false;
```

Remove a filter from its list. This destroys the filter:

```javascript
sprite.filters.internal.remove(glow);
```

```javascript
camera.filters.external.remove(vignette);
```

A controller belongs to one Game Object or Camera. Create a new one for each.

## Remove all effects

```javascript
sprite.filters.internal.clear();
sprite.filters.external.clear();
```

```javascript
camera.filters.internal.clear();
camera.filters.external.clear();
```

## Disable all effects

Stop a Game Object from drawing its filters, and keep them for later:

```javascript
sprite.setRenderFilters(false);
// sprite.renderFilters = false;
```

For a Camera, set each filter to inactive:

```javascript
camera.filters.external.list.forEach((filter) => filter.setActive(false));
```

## The built-in filters

Every filter is a class in `Phaser.Filters`, and each list has a method to add it. In the sections below, `filters` is one of the lists, such as `sprite.filters.internal` or `camera.filters.external`.

| Filter | Method | What it does |
| --- | --- | --- |
| [Barrel](#barrel) | `addBarrel` | Pinches or bulges the image. |
| [Blend](#blend) | `addBlend` | Blends a texture over the image with a blend mode. |
| [Blocky](#blocky) | `addBlocky` | Pixelates, keeping the original colors. |
| [Blur](#blur) | `addBlur` | A gaussian blur. |
| [Bokeh](#bokeh) | `addBokeh` | A depth of field blur. |
| [Tilt Shift](#tilt-shift) | `addTiltShift` | Blurs the top and bottom of the image. |
| [ColorMatrix](#colormatrix) | `addColorMatrix` | Changes colors: grayscale, sepia, hue and more. |
| [CombineColorMatrix](#combinecolormatrix) | `addCombineColorMatrix` | Mixes the channels of the image and a texture. |
| [Displacement](#displacement) | `addDisplacement` | Moves pixels by the values of a texture. |
| [Glow](#glow) | `addGlow` | A glow around or inside the edges. |
| [GradientMap](#gradientmap) | `addGradientMap` | Recolors the image by its brightness. |
| [ImageLight](#imagelight) | `addImageLight` | Lights the image from a panorama. |
| [Key](#key) | `addKey` | Removes one color, or keeps only that color. |
| [Mask](#mask) | `addMask` | Hides parts of the image. |
| [NormalTools](#normaltools) | `addNormalTools` | Changes a normal map. |
| [PanoramaBlur](#panoramablur) | `addPanoramaBlur` | Blurs a panorama for ImageLight. |
| [ParallelFilters](#parallelfilters) | `addParallelFilters` | Runs two lists of filters and blends the results. |
| [Pixelate](#pixelate) | `addPixelate` | Pixelates, blending the colors. |
| [Quantize](#quantize) | `addQuantize` | Reduces the number of colors. |
| [Sampler](#sampler) | `addSampler` | Reads pixels back from the image. |
| [Shadow](#shadow) | `addShadow` | A shadow cast away from a light. |
| [Threshold](#threshold) | `addThreshold` | Turns each channel fully on or off. |
| [Vignette](#vignette) | `addVignette` | Darkens or colors the edges. |
| [Wipe](#wipe) | `addWipe` | Wipes the image away, or reveals it. |

## Barrel

Pinches the image in, or bulges it out.

```javascript
const barrel = filters.addBarrel(amount);
```

- `amount` : The amount of distortion. `1` is none, which is the default. A larger value bulges the image, a smaller one pinches it.

```javascript
barrel.amount = 1.2;
```

## Blend

Blends a texture over the image. It can use every blend mode, including those which a Game Object can only use in the Canvas Renderer. See [Blend Mode](https://phaser.io/oss/docs/phaser/concepts/display/blend-mode.md).

```javascript
const blend = filters.addBlend(texture, blendMode, amount, color);
```

- `texture` : The key of the texture to blend. Default is `'__WHITE'`.
- `blendMode` : A blend mode, such as `Phaser.BlendModes.OVERLAY`. Default is `Phaser.BlendModes.NORMAL`.
- `amount` : How much of the blend to apply, from `0` to `1`. Default is `1`. You can go outside this range.
- `color` : An array of four numbers, red, green, blue and alpha, which the texture is multiplied by. Default is `[ 1, 1, 1, 1 ]`.

```javascript
blend.blendMode = Phaser.BlendModes.MULTIPLY;
blend.amount = 0.5;
blend.color = [ 1, 0.5, 0.5, 1 ];
blend.setTexture('paper');
```

## Blocky

Pixelates the image. Each block takes the color of the pixel at its center, so the colors of the original are kept. This suits pixel art. The Pixelate filter blends the colors within each block.

```javascript
const blocky = filters.addBlocky({ size: 4 });
```

- `size` : The size of the blocks, as a number, or an object with `x` and `y`. Default is `4`.
- `offset` : The offset of the blocks from the top left of the image, as a number, or an object with `x` and `y`. Default is `0`.

```javascript
blocky.size.x = 8;
blocky.size.y = 8;
blocky.offset.x = 2;
```

## Blur

A gaussian blur. It draws past the edges of the object, so see [Padding](#padding).

```javascript
const blur = filters.addBlur(quality, x, y, strength, color, steps);
```

- `quality` : `0` is low, `1` is medium and `2` is high. Default is `0`. Higher quality is slower.
- `x`, `y` : The horizontal and vertical offset of the blur. Default is `2`.
- `strength` : The strength of the blur. Default is `1`.
- `color` : The color of the blur, as a hex value. Default is `0xffffff`.
- `steps` : The number of times the blur is run. Default is `4`. It must be an integer. More steps give a smoother blur and take longer.

```javascript
blur.quality = 1;
blur.x = 4;
blur.y = 4;
blur.strength = 2;
blur.color = 0xff0000;
blur.steps = 6;
```

## Bokeh

Blurs the image as a camera lens out of focus does. It draws past the edges of the object, so see [Padding](#padding).

```javascript
const bokeh = filters.addBokeh(radius, amount, contrast);
```

- `radius` : The radius of the effect. Default is `0.5`. `0` gives no effect. You can go above `1`.
- `amount` : The amount of the effect. Default is `1`.
- `contrast` : The color contrast of the effect. Default is `0.2`.

```javascript
bokeh.radius = 1;
bokeh.amount = 2;
bokeh.contrast = 0.5;
```

## Tilt Shift

A Bokeh filter which blurs the top and bottom of the image and leaves the middle sharp, so that a scene looks like a small model.

```javascript
const tiltShift = filters.addTiltShift(radius, amount, contrast, blurX, blurY, strength);
```

- `radius`, `amount`, `contrast` : As for [Bokeh](#bokeh).
- `blurX`, `blurY` : The amount of horizontal and vertical blur. Default is `1`.
- `strength` : The strength of the blur. Default is `1`.

```javascript
tiltShift.blurX = 2;
tiltShift.blurY = 2;
tiltShift.strength = 1.5;
```

## ColorMatrix

Changes the colors of the image with a color matrix. The filter has a `colorMatrix` property, and you call the color methods on that.

```javascript
const colorMatrix = filters.addColorMatrix();

colorMatrix.colorMatrix.sepia();
```

The methods of `colorMatrix.colorMatrix` are:

```javascript
const cm = colorMatrix.colorMatrix;

cm.brightness(value);           // 0 is black, 1 is no change
cm.saturate(value);
cm.desaturate();
cm.hue(rotation);               // in degrees
cm.grayscale(value);            // 1 is full grayscale
cm.blackWhite();
cm.black();
cm.contrast(value);
cm.negative();
cm.desaturateLuminance();
cm.sepia();
cm.night(intensity);            // default is 0.1
cm.lsd();
cm.brown();
cm.vintagePinhole();
cm.kodachrome();
cm.technicolor();
cm.polaroid();
cm.shiftToBGR();
cm.alphaToBrightness();
cm.alphaToBrightnessInverse();
cm.brightnessToAlpha();
cm.brightnessToAlphaInverse();
```

Each method replaces the matrix. To combine one with what is already set, pass `true` as its last argument:

```javascript
cm.grayscale(1);
cm.brightness(0.8, true);
```

Set your own matrix of 20 values with `set`, and go back to no change with `reset`:

```javascript
cm.set(values);
cm.reset();
```

The `alpha` property mixes the result with the original colors. `0` is all original, and `1` is all changed:

```javascript
cm.alpha = 0.5;
```

## CombineColorMatrix

Mixes the channels of the image with those of a second texture. Each has its own color matrix, `colorMatrixSelf` for the image and `colorMatrixTransfer` for the texture. Its main use is to move alpha from one to the other.

```javascript
const combine = filters.addCombineColorMatrix(texture);
```

- `texture` : The key of the second texture, or a Texture. Default is `'__WHITE'`.

`setupAlphaTransfer` sets the matrices for the common cases:

```javascript
combine.setupAlphaTransfer(colorSelf, colorTransfer, brightnessToAlphaSelf, brightnessToAlphaTransfer, brightnessToAlphaInverseSelf, brightnessToAlphaInverseTransfer);
```

```javascript
//  Keep the color of the image, and multiply its alpha by the alpha of the texture
combine.setupAlphaTransfer(true, false);
```

The `additions` and `multiplications` properties are arrays of four numbers, for red, green, blue and alpha. They set how much of each channel is added, and how much is multiplied. The defaults add the colors and multiply the alpha:

```javascript
combine.additions = [ 1, 1, 1, 0 ];
combine.multiplications = [ 0, 0, 0, 1 ];
combine.setTexture('pattern');
```

## Displacement

Moves the pixels of the image by the values of a texture, such as a noise texture. It draws past the edges of the object, so see [Padding](#padding).

```javascript
const displacement = filters.addDisplacement(texture, x, y);
```

- `texture` : The key of the displacement texture. Default is `'__WHITE'`. It uses the whole texture, not one frame of it.
- `x`, `y` : The amount of horizontal and vertical displacement. Default is `0.005`. Use small values.

```javascript
displacement.x = 0.01;
displacement.y = 0.01;
displacement.setTexture('noise');
```

## Glow

A glow around the edges of the image, inside them, or both. It draws past the edges of the object, so see [Padding](#padding).

```javascript
const glow = filters.addGlow(color, outerStrength, innerStrength, scale, knockout, quality, distance);
```

- `color` : The color of the glow, as a hex value. Default is `0xffffff`.
- `outerStrength` : The strength of the glow outside the edges. Default is `4`.
- `innerStrength` : The strength of the glow inside the edges. Default is `0`.
- `scale` : Multiplies the distance of the glow. Default is `1`.
- `knockout` : Set `true` to draw only the glow, and not the image. Default is `false`.
- `quality` : The number of samples the glow takes. Default is `10`. It is an integer. A higher number looks better and is slower.
- `distance` : The distance of the glow, in pixels. Default is `10`. It is an integer.

```javascript
glow.color = 0x00ff00;
glow.outerStrength = 8;
glow.innerStrength = 2;
glow.scale = 2;
glow.knockout = true;
```

`quality` and `distance` can only be read once the filter has been made. To change them, remove the filter and add a new one. Their defaults can be set in the game config:

```javascript
const config = {
    filters: {
        glow: {
            quality: 10,
            distance: 10
        }
    }
};
```

> **Note**
>
> In Phaser 3 the `quality` of a glow was a fraction, with a default of `0.1`. It is now an integer. The `scale` argument is new, and comes before `knockout`.

## GradientMap

Recolors the image. The brightness of each pixel picks a color from a ramp of colors.

```javascript
const gradientMap = filters.addGradientMap({
    ramp: { colorStart: 0x1a0033, colorEnd: 0xffd27f }
});
```

- `ramp` : The colors. This is one color band, an array of color bands, or a `Phaser.Display.ColorRamp`. A band has a `colorStart` and a `colorEnd`. Default is black to white.
- `dither` : Set `true` to dither the colors, which hides banding. Default is `false`.
- `colorFactor` : An array of four numbers. Each channel of the image is multiplied by its number, and the results are added to give the position along the ramp. Default is `[ 0.3, 0.6, 0.1, 0 ]`, which is brightness.
- `color` : An array of four numbers which are added to the position. Default is `[ 0, 0, 0, 0 ]`.
- `unpremultiply` : Whether to divide the color by the alpha first. Default is `true`.
- `alpha` : How much of the effect to draw over the original, from `0` to `1`. Default is `1`.

```javascript
gradientMap.dither = true;
gradientMap.alpha = 0.5;
```

## ImageLight

Lights the image from a panorama, as if the image reflected its surroundings. It needs an environment map, which is a 360 degree panorama, and a normal map which matches the image. It does not use the lights of the Scene. See [Light](gameobjects/light.md) for those.

```javascript
const image = this.add.image(400, 300, 'orb');

image.enableFilters();

const imageLight = image.filters.internal.addImageLight({
    environmentMap: 'sky',
    normalMap: 'orb_n',
    bulge: 0.1,
    colorFactor: [ 1, 1, 1 ],
    modelRotationSource: image
});
```

The config, and every property in it, is optional.

- `environmentMap` : The key of the panorama texture. Default is `'__WHITE'`.
- `normalMap` : The key of the normal map texture. Default is `'__NORMAL'`, which is flat.
- `bulge` : Bends the surface a little, so that flat areas do not reflect a single color. Default is `0`. `0.1` is often enough.
- `colorFactor` : An array of three numbers which multiply the red, green and blue of the light. Default is `[ 1, 1, 1 ]`.
- `modelRotation` : The rotation of the image, in radians. Default is `0`.
- `modelRotationSource` : A Game Object to read the rotation from, or a function which returns it.
- `viewMatrix` : A `Phaser.Math.Matrix4` which turns the environment.

```javascript
imageLight.setEnvironmentMap('sunset');
imageLight.setNormalMap('orb_n');
imageLight.setNormalMapFromGameObject(image);
```

`setNormalMapFromGameObject` uses the normal map which was loaded with the texture of the Game Object.

## Key

Removes one color from the image, as a green screen does. It can also keep that color and remove the rest.

```javascript
const key = filters.addKey({ color: 0x00ff00 });
```

- `color` : The color to match. A hex number, a hex string, an array of three numbers from `0` to `1`, or a `Phaser.Display.Color`. Default is white.
- `alpha` : How much alpha to remove, from `0` to `1`. Default is `1`.
- `isolate` : Set `true` to keep the matching color and remove the rest. Default is `false`.
- `threshold` : How close a pixel must be to the color to match, from `0` to `1`. Default is `0.0625`.
- `feather` : Pixels outside the threshold, and within this distance of it, partly match. From `0` to `1`. Default is `0`.

```javascript
key.setColor('#ff00ff');
key.setAlpha(0.5);
key.isolate = true;
key.threshold = 0.1;
key.feather = 0.05;
```

## Mask

Hides parts of the image, using the alpha of a texture or of another Game Object. See [Masks](https://phaser.io/oss/docs/phaser/concepts/display/masks.md) for the full guide.

```javascript
const mask = filters.addMask(source, invert, viewCamera, viewTransform, scaleFactor);
```

- `source` : The key of a texture, or a Game Object. Default is `'__WHITE'`.
- `invert` : Set `true` to hide where the mask is opaque. Default is `false`.

```javascript
const shape = this.make.graphics();

shape.fillStyle(0xffffff).fillCircle(400, 300, 150);

sprite.enableFilters();
sprite.filters.external.addMask(shape);
```

## NormalTools

Changes a normal map. Use it on an image which shows a normal map, and draw the result to a Dynamic Texture to use it.

```javascript
const normalTools = filters.addNormalTools({
    rotation: 0,
    facingPower: 1,
    outputRatio: false,
    ratioVector: [ 0, 0, 1 ],
    ratioRadius: 1
});
```

- `rotation` : Rotates the normals, in radians. Default is `0`.
- `rotationSource` : A Game Object to read the rotation from, or a function which returns it.
- `facingPower` : A higher value bends the normals towards the viewer, a lower one bends them away. Default is `1`.
- `outputRatio` : Set `true` to output a grayscale image, white where the normals face along `ratioVector`. Default is `false`.
- `ratioVector` : The direction to measure against, as an array of three numbers. Default is `[ 0, 0, 1 ]`, towards the viewer.
- `ratioRadius` : How much of a hemisphere to count, from `0` to `1`. Default is `1`.

```javascript
normalTools.setRotation(Math.PI / 2);
normalTools.facingPower = 2;
```

## PanoramaBlur

Blurs a panorama, for use as the environment map of an ImageLight filter. A blurred panorama gives a rough surface, and a sharp one gives a mirror. It is not for general blurring, and it is slow. Run it once and keep the result in a Dynamic Texture:

```javascript
const panorama = this.add.image(0, 0, 'panorama').setOrigin(0);

panorama.enableFilters();
panorama.filters.internal.addPanoramaBlur({ radius: 0.5 });

const blurred = this.textures.addDynamicTexture('panorama-blurred', panorama.width, panorama.height);

blurred.draw(panorama).render();

panorama.destroy();
```

- `radius` : The size of the blur. `1` samples a whole hemisphere, `0` a single point. Default is `1`.
- `samplesX` : The number of samples across. Default is `32`.
- `samplesY` : The number of samples down. Default is `16`.
- `power` : An exponent applied to the samples. Above `1`, bright colors count for more. Default is `1`.

## ParallelFilters

Runs two lists of filters on the same image, then blends the two results. A filter normally replaces the image it is given. This one lets you keep the original and combine it with a filtered copy.

```javascript
const parallel = filters.addParallelFilters();
```

It has three properties:

- `top` : A list of filters.
- `bottom` : A second list of filters.
- `blend` : A [Blend](#blend) filter, which blends the result of `top` over the result of `bottom`.

A list with no filters passes the original image through. This makes a bloom: the bright parts of the image are blurred, then added to the original.

```javascript
const parallel = this.cameras.main.filters.internal.addParallelFilters();

parallel.top.addThreshold(0.5, 1);
parallel.top.addBlur();

parallel.blend.blendMode = Phaser.BlendModes.ADD;
parallel.blend.amount = 0.5;
```

## Pixelate

Pixelates the image, blending the colors within each block.

```javascript
const pixelate = filters.addPixelate(amount);
```

- `amount` : The amount of pixelation. Default is `1`. The size of a block is `2 + amount`.

```javascript
pixelate.amount = 8;
```

## Quantize

Reduces the number of colors in the image, for a retro look.

```javascript
const quantize = filters.addQuantize({
    steps: [ 8, 8, 8, 8 ],
    dither: true
});
```

- `steps` : The number of steps in each channel. Default is `[ 8, 8, 8, 8 ]`.
- `gamma` : A gamma curve for each channel. Default is `[ 1, 1, 1, 1 ]`.
- `offset` : An offset for each channel. Default is `[ 0, 0, 0, 0 ]`.
- `dither` : Set `true` to dither the result, which hides banding. Default is `false`.
- `mode` : `0` works in red, green, blue and alpha. `1` works in hue, saturation, value and alpha. Default is `0`.

```javascript
//  16 hues, fully saturated
quantize.mode = 1;
quantize.steps = [ 16, 1, 1, 1 ];
```

## Sampler

Reads pixels back from the image and gives them to a callback. It does not change the image.

```javascript
const sampler = filters.addSampler(callback, region);
```

- `callback` : The function which is given the result.
- `region` : What to read. An object with `x` and `y` reads one pixel, and the callback is given a `Phaser.Display.Color`. A `Phaser.Geom.Rectangle` reads that area, and the callback is given an image. Leave it out, or pass `null`, to read the whole image.

```javascript
const sampler = this.cameras.main.filters.external.addSampler((color) =>
{
    console.log(color.red, color.green, color.blue);
}, { x: 400, y: 300 });
```

Reading pixels is slow, and the filter reads them every frame while it is active. Turn it off with `sampler.setActive(false)` when you do not need it.

## Shadow

A shadow, cast by the image away from a light. It draws past the edges of the object, so see [Padding](#padding).

```javascript
const shadow = filters.addShadow(x, y, decay, power, color, samples, intensity);
```

- `x`, `y` : The position of the light. `0` is the left or top edge of the image and `1` is the right or bottom edge. Default is `0`.
- `decay` : How quickly the shadow fades. Default is `0.1`. A lower value gives a longer shadow.
- `power` : The power of the shadow. Default is `1`. A higher value gives a sharper edge.
- `color` : The color of the shadow, as a hex value. Default is `0x000000`.
- `samples` : The number of samples, an integer from `1` to `12`. Default is `6`.
- `intensity` : The strength of the shadow. Default is `1`.

```javascript
shadow.x = 0.5;
shadow.y = -0.5;
shadow.decay = 0.05;
shadow.power = 2;
shadow.color = 0x222244;
shadow.samples = 12;
shadow.intensity = 1.5;
```

## Threshold

Compares each channel of the image with a threshold. A value below it becomes `0`, and a value above it becomes `1`. This gives hard edges, and it picks out the bright parts of an image.

```javascript
const threshold = filters.addThreshold(edge1, edge2, invert);
```

- `edge1` : The lower edge. A number, or an array of four numbers for red, green, blue and alpha. Default is `0.5`.
- `edge2` : The upper edge. Values between the two edges are blended from `0` to `1`. Default is the same as `edge1`.
- `invert` : Set `true` to swap the result. A boolean, or an array of four. Default is `false`.

```javascript
threshold.setEdge(0.4, 0.6);
threshold.setInvert(true);
```

## Vignette

Darkens the edges of the image, or fades them to a color.

```javascript
const vignette = filters.addVignette(x, y, radius, strength, color, blendMode);
```

- `x`, `y` : The center of the vignette, from `0` to `1`. Default is `0.5`.
- `radius` : The radius of the vignette, from `0` to `1`. Default is `0.5`.
- `strength` : The strength of the vignette. Default is `0.5`.
- `color` : The color of the edges. A hex number, a hex string or a `Phaser.Display.Color`. Default is `0x000000`.
- `blendMode` : How the color is blended. One of `Phaser.BlendModes.NORMAL`, `ADD`, `MULTIPLY` or `SCREEN`. Default is `NORMAL`.

```javascript
vignette.x = 0.5;
vignette.y = 0.5;
vignette.radius = 0.6;
vignette.strength = 0.8;
vignette.setColor(0x330000);
vignette.blendMode = Phaser.BlendModes.MULTIPLY;
```

## Wipe

Wipes the image away, from one side to the other. Use it for transitions. The filter does not move by itself: change its `progress` from `0` to `1`, with a [tween](tweens.md) for example.

```javascript
const wipe = filters.addWipe(wipeWidth, direction, axis, reveal, wipeTexture);
```

- `wipeWidth` : The width of the soft edge of the wipe, from `0` to `1`. Default is `0.1`.
- `direction` : `0` or `1`. Default is `0`. The methods below set this for you.
- `axis` : `0` for the x axis or `1` for the y axis. Default is `0`.
- `reveal` : `0` for a wipe, or `1` for a [reveal](#reveal). Default is `0`.
- `wipeTexture` : The key of a texture to show where the image has been wiped away, or a Texture. Default is `'__DEFAULT'`, which is blank.

```javascript
const wipe = this.cameras.main.filters.external.addWipe(0.1);

this.tweens.add({
    targets: wipe,
    progress: 1,
    duration: 1000,
    onComplete: () => this.scene.start('NextLevel')
});
```

Set the direction of the wipe:

```javascript
wipe.setLeftToRight();
wipe.setRightToLeft();
wipe.setTopToBottom();
wipe.setBottomToTop();
```

Other methods and properties:

```javascript
wipe.setWipeWidth(0.2);
wipe.setProgress(0.5);
wipe.setTexture('nextScreen');
wipe.setWipeEffect();   // also sets progress to 0
```

## Reveal

A reveal is a Wipe filter which runs the other way. It starts with the image hidden, and uncovers it as `progress` goes from `0` to `1`.

```javascript
const reveal = filters.addWipe(0.1, 0, 0, 1);
```

Or change a wipe into a reveal:

```javascript
wipe.setRevealEffect();
```

`setRevealEffect` sets `progress` to `0` and sets the texture back to the blank one. Call `setTexture` after it if you want another.

## Bloom

Phaser 3 had a Bloom effect. In Phaser 4 it is an Action, which adds a ParallelFilters filter, a Threshold filter and a Blur filter for you:

```javascript
const [ bloom ] = Phaser.Actions.AddEffectBloom(this.cameras.main, {
    threshold: 0.5,
    blurRadius: 2,
    blurSteps: 4,
    blurQuality: 0,
    blendAmount: 1,
    blendMode: Phaser.BlendModes.ADD
});
```

The first argument is a Game Object, a Camera, or an array of them. The values above are the defaults. Add `useInternal: true` to put the filters in the internal list. They go in the external list otherwise. On a Game Object, the Action calls `enableFilters` for you.

It returns an array, with one object for each target. The object holds the filters, as `parallelFilters`, `threshold` and `blur`:

```javascript
bloom.blur.strength = 2;

//  Turn the bloom off
bloom.parallelFilters.setActive(false);

//  Remove it
this.cameras.main.filters.external.remove(bloom.parallelFilters);
```

Bloom looks best on a Camera, or on a Game Object with no transparent parts.

## Shine

Phaser 3 had a Shine effect. In Phaser 4 it is an Action, which moves a band of light across a Game Object or a Camera:

```javascript
const logo = this.add.image(400, 200, 'logo');

const [ shine ] = Phaser.Actions.AddEffectShine(logo, {
    duration: 1500,
    yoyo: true
});
```

The config can also have:

- `radius` : The width of the shine, as a part of the size of the target. Default is `0.5`.
- `direction` : The direction the shine moves in, in radians. `0` is to the right. Default is `0.5`.
- `scale` : How far the shine moves, as a part of the size of the target. Default is `2`.
- `colorFactor` : An array of four numbers which multiply the color of the shining part. Default is `[ 1.15, 0.85, 0.85, 1 ]`.
- `duration` : The time the shine takes to cross, in milliseconds. Default is `2000`.
- `repeatDelay` : The delay between one pass and the next, in milliseconds.
- `ease` : The ease of the tween which moves the shine.
- `yoyo` : Set `true` to move the shine back and forth.
- `reveal` : Set `true` to show only the shining part of the image.
- `useExternal` : Set `true` to put the filters in the external list.

It returns an array, with one object for each target. The object holds the `tween` which moves the shine, and the filters it added.

## Circle Outline

Phaser 3 had a Circle effect, which cut a Game Object to a circle. In Phaser 4 use the `AddMaskShape` Action, which adds a [Mask](#mask) filter in the shape of a circle, an ellipse, a square or a rectangle:

```javascript
const avatar = this.add.image(400, 300, 'face');

Phaser.Actions.AddMaskShape(avatar, {
    shape: 'circle',
    scaleMode: -1,
    useInternal: true
});
```

See [Masks](https://phaser.io/oss/docs/phaser/concepts/display/masks.md#mask-shapes).

## Gradient

Phaser 3 had a Gradient effect. In Phaser 4 use the Gradient Game Object, made with `this.add.gradient`, or the [GradientMap](#gradientmap) filter to recolor an image.

## Tutorials

- [New Game+ (NG+)](https://phaser.io/tutorials/game-mechanics/new-game-plus): a glow on the hero and the enemies which grows with each cycle of the game
- [Weak Points](https://phaser.io/tutorials/game-mechanics/weak-points): a red glow which marks the weak core of a boss
- [Special-Move Inputs](https://phaser.io/tutorials/game-mechanics/special-move-inputs): a glow on a fireball
- [Hurry-Up Enemy](https://phaser.io/tutorials/game-mechanics/hurry-up-enemy): a glow which sets an enemy that cannot be killed apart from the rest
- [Time Rewind](https://phaser.io/tutorials/game-mechanics/rewind): a sepia ColorMatrix on the background while time runs backwards
- [Limited-Time Events](https://phaser.io/tutorials/game-mechanics/limited-time-events): a ColorMatrix which turns expired items gray

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
