# Textures

[Original](https://phaser.io/oss/docs/phaser/concepts/textures) · [Guide](../README.md)

The Texture Manager creates and stores the Textures of a game. A Texture holds the image data Phaser draws with. A Sprite, for example, has a reference to the Texture and the Frame it uses, and the Texture itself lives in the Texture Manager. The Texture Manager is global, so many Game Objects, in any Scene, can share one Texture.

A Texture is made of one or more Frames. A Frame is a rectangular area of the Texture. When you tell a Sprite which texture to use, you can also tell it which frame of that texture to use.

A sprite sheet or a texture atlas is one Texture with a Frame for each image in it. Most of the parsers of the Texture Manager take an image and a data file, and create the Frames from them.

Frames are also how animations work: an animation shows a sequence of Frames, at a given frame rate.

```js
preload() {
    this.load.image('logo', 'assets/logo.png');
    this.load.atlas('gems', 'assets/gems.png', 'assets/gems.json');
}

create() {
    this.add.image(400, 300, 'logo');
    this.add.sprite(400, 500, 'gems', 'ruby_0001');
}
```

## Textures

**Textures** have a key, a first frame name, a map of frames, one or more source images (image, canvas or video), and zero or more data source images (normal maps). There are three texture classes: `Texture`, `CanvasTexture` and `DynamicTexture`.

The largest texture a device can use varies. In WebGL you can read it:

```js
const max = this.renderer.getMaxTextureSize();
```

Textures of up to 4096 pixels on a side work on most devices.

### Default textures

- Default : `'__DEFAULT'`
- Missing : `'__MISSING'`
- 4x4 white : `'__WHITE'`
- 1x1 flat normal map : `'__NORMAL'`. WebGL only.

### Get texture keys in the manager

```js
const keys = this.textures.getTextureKeys(); // &#8594; ['mummy', 'bat', 'torch', …]
```

The default textures are left out.

### Get a texture from the manager

`textures.get()` **always** returns a texture. It is the `__MISSING` texture if no such key exists, and the `__DEFAULT` texture if you pass no key. So use `textures.exists()` first.

```js
const texture = this.textures.exists('mummy')
    ? this.textures.get('mummy')
    : null;
```

### Generate a texture

`textures.generate()`, which made a texture from an array of strings, was removed in Phaser 4. Draw with a [Graphics](gameobjects/graphics.md) object and call `generateTexture` instead:

```js
const graphics = this.make.graphics({ add: false });

graphics.fillStyle(0xffcc00);
graphics.fillCircle(16, 16, 16);
graphics.generateTexture('coin', 32, 32);
graphics.destroy();

this.add.image(400, 300, 'coin');
```

Or draw to a [Dynamic Texture](#dynamic-texture).

#### Verify existing texture

```js
const hasKey = this.textures.exists(key);
```

### Texture from color data

`addFlatColor` makes a texture filled with one color. WebGL only.

```js
const texture = this.textures.addFlatColor('red', 64, 64, 0xff0000, 1);
// this.textures.addFlatColor(key, width, height, color, alpha);
```

- `color` : Default is `0x000000`.
- `alpha` : Default is `0`, so pass 1 for a texture you can see.

`addUint8Array` makes a texture from an array of color values, with 4 values for each pixel, in the order red, green, blue, alpha, each from 0 to 255. WebGL only.

```js
const data = new Uint8Array([
    255, 0, 0, 255,    0, 255, 0, 255,
    0, 0, 255, 255,    255, 255, 255, 255
]);

const texture = this.textures.addUint8Array('quad', data, 2, 2);
```

Both return `null` if the key is in use. `addUint8Array` also returns `null` if the length of the array isn't `width * height * 4`.

### Get base64

```js
const s = this.textures.getBase64(key); // type = 'image/png', encoderOptions = 0.92
// const s = this.textures.getBase64(key, frame, type, encoderOptions);
```

This only works for a texture made from an image or a canvas. For a Dynamic Texture or a Render Texture it logs a warning and returns an empty string, so use their [snapshot](gameobjects/render-texture.md#snapshot) methods.

### Get pixel color

```js
const color = this.textures.getPixel(x, y, key);
// const color = this.textures.getPixel(x, y, key, frame);
```

`color` is a `Phaser.Display.Color` object:

- `color.red` : 0 ~ 255
- `color.green` : 0 ~ 255
- `color.blue` : 0 ~ 255
- `color.alpha` : 0 ~ 255

```js
const alpha = this.textures.getPixelAlpha(x, y, key);
// const alpha = this.textures.getPixelAlpha(x, y, key, frame);
```

alpha : 0 ~ 255

Both return `null` if the coordinates are out of bounds, or if the source of the texture isn't an image, a canvas or a video.

### Remove texture

Remove a texture from the Texture Manager, and destroy it.

```js
this.textures.remove(key);
```

Make sure no Game Object still uses the texture. One which does will throw an error the next time it is drawn.

### Rename texture

```js
this.textures.renameTexture(currentKey, newKey);
// this.textures.renameTexture(currentKey, newKey, overwrite);
```

Game Objects hold a reference to the Texture, not its key, so they keep working.

It returns `true` if the texture was renamed, and `false` if there is no texture with `currentKey`.

If another texture already has `newKey`, it is removed from the Texture Manager and destroyed, and a Game Object still using it can no longer render it. Pass `false` as `overwrite` to keep that texture: nothing is renamed, a warning is logged, and `renameTexture` returns `false`.

### Loading images for textures

Usually you won't create textures directly. Phaser creates them for you when you load images.

- `load.image()` creates a texture with the single frame `__BASE`.
- `load.spritesheet()` creates a texture with frames named as integers starting from `0`, plus `__BASE`.
- `load.atlas()`, `load.atlasXML()` or `load.unityAtlas()` creates a texture with frames named in the atlas data, plus `__BASE`.
- `load.multiatlas()` creates the same, with multiple source images.
- `load.atlasPCT()` loads a [compact texture atlas](#compact-texture-atlas), with one or more source images.
- `load.texture()` loads a [compressed texture](#compressed-textures).

In Phaser terms a "spritesheet" has uniform cells in rows or columns and an "atlas" has frames in any size and position.

Phaser can use [any image format](https://developer.mozilla.org/en-US/docs/Web/Media/Formats/Image_types) that the browser can display. An SVG is rasterized by the browser when the texture is created.

See the [Loader](loader.md) guide for every file type.

#### Usage

- Load image texture

  ```js
  this.load.image(key, url);
  ```

- Load image texture via base64 string

  ```js
  this.textures.addBase64(key, data);
  ```

  The image is decoded by the browser, so the texture isn't ready at once. Wait for its event:

  ```js
  this.textures.once(Phaser.Textures.Events.ADD_KEY + 'card', (texture) => {
      this.add.image(400, 300, 'card');
  });

  this.textures.addBase64('card', data);
  ```

- Get image texture

  ```js
  const texture = this.textures.get(key);
  const image = texture.getSourceImage();
  // const width = image.width;
  // const height = image.height;
  ```

- Get image texture from frame object

  ```js
  const texture = this.textures.get(frameObject);
  ```

### Normal maps

A texture can have a second image, its data source, which holds a normal map. Give the loader both files:

```js
this.load.image('robot', [ 'assets/robot.png', 'assets/robot_n.png' ]);

// or
this.load.image({
    key: 'robot',
    url: 'assets/robot.png',
    normalMap: 'assets/robot_n.png'
});
```

`load.atlas` and `load.spritesheet` take a normal map the same way. The frames of the texture apply to the normal map too.

```js
const normalMap = this.textures.get('robot').getDataSourceImage();
```

A lit Game Object uses the normal map of its texture. See [Light](gameobjects/light.md).

### Compact texture atlas

The Phaser Compact Texture format (PCT) is a text file which describes a texture atlas in far less space than JSON does. One `.pct` file can describe several images, which it calls pages. It was added in Phaser 4.

```js
preload() {
    this.load.atlasPCT('level1', 'assets/level1.pct', 'assets/');
}

create() {
    this.add.image(400, 300, 'level1', 'background');
}
```

- `load.atlasPCT(key, atlasURL, path, baseURL, atlasXhrSettings)`
- `path` : The folder the images named in the file are loaded from. If you leave it out, they are loaded from the path of the Loader, not from the folder of the `.pct` file.

The frames are used like those of any atlas. A frame in a folder has the folder in its name, such as `'warrior/idle_01'`.

The decoded data is kept in the atlas cache, and its pages and folders are also on the texture:

```js
const data = this.cache.atlas.get('level1');
const { pages, folders } = this.textures.get('level1').customData.pct;
```

### Compressed textures

A compressed texture is a file the GPU can use as it is, without unpacking it, so it takes less GPU memory than a PNG or JPG. Each kind of GPU supports different formats, so you give the loader a file for each, and it loads the first one the device supports. WebGL only.

```js
preload() {
    this.load.texture('labs', {
        ASTC: { type: 'PVR', textureURL: 'assets/labs-astc-4x4.pvr' },
        PVRTC: { type: 'PVR', textureURL: 'assets/labs-pvrtc-4bpp-rgba.pvr' },
        S3TC: { type: 'PVR', textureURL: 'assets/labs-dxt5.pvr' },
        IMG: { textureURL: 'assets/labs.png' }
    });
}

create() {
    const logo = this.add.image(400, 300, 'labs');

    console.log(logo.frame.source.compressionAlgorithm);
}
```

- List the formats in the order you prefer them, with `IMG` last. `IMG` is a PNG or JPG, used when the device supports none of the others.
- `type` : The container of the file, `'PVR'` or `'KTX'`. If you leave it out, a file whose name ends in `ktx` is read as KTX, and any other as PVR.
- The formats are `ETC`, `ETC1`, `ATC`, `ASTC`, `BPTC`, `RGTC`, `PVRTC`, `S3TC` and `S3TCSRGB`.
- The URLs must include the file extension.
- For an atlas, add `atlasURL` to each entry. For a multi atlas, give `multiAtlasURL` and `multiPath` instead of `textureURL`.

```js
this.load.texture('sprites', {
    ASTC: { type: 'PVR', textureURL: 'assets/sprites-astc-4x4.pvr', atlasURL: 'assets/sprites.json' },
    S3TC: { type: 'PVR', textureURL: 'assets/sprites-dxt5.pvr', atlasURL: 'assets/sprites.json' },
    IMG: { textureURL: 'assets/sprites.png', atlasURL: 'assets/sprites.json' }
});
```

> **Note**
>
> - A PVRTC texture must have a width and height which are powers of two.
> - S3TC, S3TCSRGB, RGTC and BPTC textures must have a width and height which divide by 4.
> - Mipmaps, if the file has them, must have power-of-two sizes.
> - Compressed textures are drawn darker than the image they were made from, as they are read as linear color. Lighten the image before you compress it.

### Textures from complete images

If you already have a complete [image](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement "HTMLImageElement") or [canvas](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement), you can add it to the Texture Manager directly, with methods such as `addImage()`, `addSpriteSheet()` and `addAtlas()`. These are like the load methods, but they take the image or canvas where the load methods take a URL.

You can make a second texture from the same source this way, to give it a different set of frames:

```js
this.textures.addImage(
    'mummyCopy',
    this.textures.get('mummy').getSourceImage()
);
```

### Canvas Texture

A Canvas Texture has a [canvas](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/canvas) with a [2d rendering context](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D) as its source. You can use any of the [Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API) on it. You can draw texture frames on it, but not Game Objects. For those, use a Dynamic Texture.

You can create a blank canvas texture with `createCanvas()`:

```js
const texture = this.textures.createCanvas('key', width, height);
```

Or use an existing canvas:

```js
const texture = this.textures.addCanvas('key', canvas);
```

Use `drawFrame()` to draw a frame of another texture onto the Canvas Texture:

```js
texture.drawFrame('mummy', 1, x, y);
```

or `draw()` if you have an image or canvas element:

```js
texture.draw(x, y, sourceImage);
```

If you work on the canvas context directly, refresh the texture when finished:

```js
const ctx = texture.getContext();

// CanvasTexture has its own `width` and `height`.
// You could also read these from the base frame, as with the Texture class.
const { width, height } = texture;

ctx.fillStyle = 'ghostwhite';
ctx.fillRect(0, 0, width, height);

texture.refresh();
```

In WebGL, `refresh()` uploads the canvas to the GPU, and the texture doesn't change on screen until you call it. Uploading is slow for a large canvas, so call it once, when all your drawing is done. Don't call `refresh()` after `draw()`, `drawFrame()` or `clear()`, as they already do it.

If you need to use `getPixel()` or `getPixels()` after drawing, call `update()` instead of `refresh()`. It reads the pixels back from the canvas, then refreshes the texture.

#### Usage

- Create canvas texture

  ```js
  const texture = this.textures.createCanvas(key, width, height);
  ```

  The default size is 256 by 256. It returns `null` if the key is in use.

- Get canvas element

  ```js
  const canvas = texture.getCanvas();
  const context = texture.getContext();
  ```

- Set size

  ```js
  texture.setSize(width, height);
  ```

  Don't change the size of the canvas element yourself.

- Draw frame

  ```js
  texture.drawFrame(key, frame, x, y);
  // texture.drawFrame(key, frame, x, y, update);
  ```

  - `update` : Update the internal ImageData buffer and arrays. Default value is `true`.

- Draw image

  ```js
  texture.draw(x, y, source);
  // texture.draw(x, y, source, update);
  ```

  - `source` : The HTML Image element, or HTML Canvas element to draw to this canvas.
  - `update` : Update the internal ImageData buffer and arrays. Default value is `true`.

- Clear

  ```js
  texture.clear();
  ```

  or

  ```js
  texture.clear(x, y, width, height);
  // texture.clear(x, y, width, height, update);
  ```

  - `update` : Update the internal ImageData buffer and arrays. Default value is `true`.

- Refresh texture

  ```js
  texture.refresh();
  ```

- Color texture

  - Get pixel color

    ```js
    const color = texture.getPixel(x, y);
    // const color = texture.getPixel(x, y, out);
    ```

    - `out` : A `Phaser.Display.Color` object to put the values in. A new one is made if you leave it out.

    ```js
    const rows = texture.getPixels(x, y, width, height);
    ```

    - `rows` : An array of rows, each an array of pixels: `[[{x, y, color, alpha}, ...], ...]`. `alpha` is from 0 to 1.

  - Set pixel color

    ```js
    texture.setPixel(x, y, red, green, blue);
    // texture.setPixel(x, y, red, green, blue, alpha);
    ```

    Each value is from 0 to 255. Call `refresh()` when you have set all your pixels.

- Image data

  - Get image data

    ```js
    const imageData = texture.getData(x, y, width, height);
    ```

  - Set image data

    ```js
    texture.putData(imageData, x, y);
    ```

    Call `refresh()` afterwards.

- Add frame

  ```js
  texture.add(name, sourceIndex, x, y, width, height);
  ```

  - `name` : The name of this Frame. The name is unique within the Texture.
  - `sourceIndex` : The index of the TextureSource that this Frame is a part of. It is `0` for a Canvas Texture.
  - `x` : The x coordinate of the top-left of this Frame.
  - `y` : The y coordinate of the top-left of this Frame.
  - `width` : The width of this Frame.
  - `height` : The height of this Frame.

### Dynamic Texture

A Dynamic Texture is a texture you can draw textures, frames and most kinds of Game Object to. It is drawn by the renderer, so in WebGL it never has to be uploaded to the GPU, as a Canvas Texture does.

```js
const texture = this.textures.addDynamicTexture('composite', 256, 256);

texture.fill(0x222244);
texture.stamp('coin', null, 64, 64, { scale: 2 });
texture.render();

this.add.image(400, 300, 'composite');
```

In Phaser 4 the drawing methods don't draw at once. Each one adds a command to a list, and nothing is drawn until you call `render()`. `beginDraw`, `batchDraw`, `batchDrawFrame`, `endDraw` and `drawFrame` were removed: use `draw` and `stamp`, then `render`.

The [Render Texture](gameobjects/render-texture.md) guide covers every drawing method: `fill`, `clear`, `draw`, `erase`, `stamp`, `capture`, `repeat`, `callback`, `preserve`, the camera and the snapshot methods. They are the same on a Dynamic Texture.

#### Usage

- Create dynamic texture

  ```js
  const texture = this.textures.addDynamicTexture(key, width, height);
  // const texture = this.textures.addDynamicTexture(key, width, height, forceEven);
  ```

  - `width`, `height` : Default is 256 by 256.
  - `forceEven` : Round the width and height up to even numbers. Default is `true`.

  It returns `null` if the key is in use.

- Set size

  ```js
  texture.setSize(width, height);
  // texture.setSize(width, height, forceEven);
  ```

  This erases what was drawn to the texture.

- Add frame

  ```js
  texture.add(name, sourceIndex, x, y, width, height);
  ```

  - `name` : The name of this Frame. The name is unique within the Texture.
  - `sourceIndex` : The index of the TextureSource that this Frame is a part of. It is `0` for a Dynamic Texture.
  - `x` : The x coordinate of the top-left of this Frame.
  - `y` : The y coordinate of the top-left of this Frame.
  - `width` : The width of this Frame.
  - `height` : The height of this Frame.

  With frames, a Dynamic Texture can be a sprite sheet or an atlas you build while the game runs:

  ```js
  const sheet = this.textures.addDynamicTexture('sheet', 128, 64);

  sheet.stamp('hero', null, 32, 32);
  sheet.stamp('hero', null, 96, 32, { tint: 0xff0000 });
  sheet.render();

  sheet.add('normal', 0, 0, 0, 64, 64);
  sheet.add('hurt', 0, 64, 0, 64, 64);

  this.add.image(400, 300, 'sheet', 'hurt');
  ```

#### Render Texture

A [Render Texture](gameobjects/render-texture.md) is an Image Game Object which holds a Dynamic Texture of its own.

### Filter mode

The filter mode sets how a texture is sampled when it is drawn larger or smaller than its own size. It applies to the whole Texture, not to one Frame.

```js
// Nearest-neighbor filter (pixelated)
this.textures.get('mummy').setFilter(Phaser.Textures.FilterMode.NEAREST);

// Linear filter (smoothed)
this.textures.get('mummy').setFilter(Phaser.Textures.FilterMode.LINEAR);
```

The method is `setFilter`. `Texture` has no `setFilterMode` method.

Every texture starts as linear, unless the game config sets `pixelArt: true` or `antialias: false`, which make them all nearest:

```js
const config = {
    pixelArt: true
    // ...
};
```

### Smooth pixel art

Smooth pixel art keeps the pixels of a scaled-up texture square, but smooths the edges between them, which removes the jagged edges and flicker of pixel art drawn with the nearest filter. It makes no difference to art drawn at its own size. WebGL only. Added in Phaser 4.

```js
this.textures.get('mummy').setSmoothPixelArt(true);
```

This also sets the filter mode to linear, which it needs. Pass `false` to turn it off, or `null` to use the game default.

To turn it on for every texture, set `smoothPixelArt: true` in the game config, which also turns `pixelArt` off. This is the better way: the renderer has to start a new batch each time it meets a texture whose setting differs from the last, which costs draw calls.

```js
const config = {
    render: {
        smoothPixelArt: true
    }
    // ...
};
```

### Wrap mode

The wrap mode sets what is drawn when a [shader](gameobjects/shader.md) or a [Mesh2D](gameobjects/mesh.md) reads past the edge of a texture. WebGL only. Added in Phaser 4.

```js
const texture = this.textures.get('bricks');

texture.setWrap(Phaser.Textures.WrapMode.REPEAT);
// texture.setWrap(wrapModeS, wrapModeT);
```

- `Phaser.Textures.WrapMode.CLAMP_TO_EDGE` : The pixels at the edge are stretched outward.
- `Phaser.Textures.WrapMode.REPEAT` : The texture is tiled.
- `Phaser.Textures.WrapMode.MIRRORED_REPEAT` : The texture is tiled, and each other tile is flipped.
- `wrapModeT` : The mode for the vertical axis. If you leave it out, the first mode is used for both.

A texture whose width and height are both powers of two starts as `REPEAT`. Any other texture is `CLAMP_TO_EDGE`, and stays so: the two repeat modes are ignored for a texture which isn't a power of two in size.

### Mipmaps

Mipmaps are smaller copies of a texture, which the GPU uses when the texture is drawn small. Phaser doesn't make them unless you set `mipmapFilter` in the game config. WebGL only.

```js
const config = {
    render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    }
    // ...
};
```

Only textures whose width and height are powers of two get mipmaps. In a texture atlas, the frames blur into each other in the smaller copies, so use mipmaps with images which have a texture to themselves.

### Replace the source of a texture

`setSource` swaps the image of a texture for another. Every Game Object which uses the texture shows the new image. Added in Phaser 4.

```js
//  A placeholder, to use until the real image has loaded
this.textures.addFlatColor('portrait', 128, 128, 0x333333, 1);

const sprite = this.add.image(400, 300, 'portrait');

this.load.image('portrait-full', 'assets/portrait.png');

this.load.once(Phaser.Loader.Events.COMPLETE, () => {
    const image = this.textures.get('portrait-full').getSourceImage();

    this.textures.get('portrait').setSource(image);
});

this.load.start();
```

Frames and Game Objects keep the sizes they had, so swap between images of the same size.

### Events

The event names are in `Phaser.Textures.Events`.

- Texture manager is ready

  ```js
  game.textures.once(Phaser.Textures.Events.READY, () => {});
  ```

  This fires when the default textures have been made, which is before the first Scene starts. A Scene never sees it.

- Add texture

  ```js
  this.textures.on(Phaser.Textures.Events.ADD, (key, texture) => {});
  ```

  or

  ```js
  this.textures.on(Phaser.Textures.Events.ADD_KEY + key, (texture) => {});
  ```

- Error when adding a texture with `addBase64`

  ```js
  this.textures.on(Phaser.Textures.Events.ERROR, (key) => {});
  ```

- Remove texture

  ```js
  this.textures.on(Phaser.Textures.Events.REMOVE, (key) => {});
  ```

  or

  ```js
  this.textures.on(Phaser.Textures.Events.REMOVE_KEY + key, () => {});
  ```

The Texture Manager is global, so remove your listeners when the Scene shuts down.

## Frames

**Frames** are rectangular areas on a texture. Frames have a name, position, several dimensions (`realWidth` and `realHeight` are most important), and an optional custom pivot point. Frame names are called "names" for atlas textures and "indexes" for spritesheet textures, but they are the same thing. All textures have a special frame, named `__BASE`, that represents the entire texture.

Textures are stored in the Texture Manager, `this.textures` in a scene or `game.textures`. Textured game objects hold their current texture and frame in their `texture` and `frame` properties.

### Get frame names for a texture

```js
const frameNames = this.textures.get('mummy').getFrameNames(); // &#8594; ['0', '1', '2', …]
```

The names are returned as strings, even for a sprite sheet. `__BASE` is left out unless you pass `true`.

### Get all texture keys and frame names

```js
for (const textureKey of this.textures.getTextureKeys()) {
    console.info(textureKey, this.textures.get(textureKey).getFrameNames(true));
}
```

### Get a frame from a texture

#### Usage

- Get frame from a texture

  ```js
  const frame = this.textures.getFrame(key, frameName);
  ```

  It returns `undefined` if there is no texture with that key. If the texture has no such frame, it logs a warning and returns the first frame of the texture.

- Check a texture has a frame

  ```js
  const hasFrame = this.textures.get(key).has(frameName);
  ```

- Frame properties

  - `frame.name` : The name of the frame.
  - `frame.texture` : The Texture the frame belongs to.
  - `frame.source.image` : Image of texture source.
  - `frame.cutX` : X position within the source image to cut from.
  - `frame.cutY` : Y position within the source image to cut from.
  - `frame.cutWidth` : The width of the area in the source image to cut.
  - `frame.cutHeight` : The height of the area in the source image to cut.
  - `frame.width`, `frame.height` : The size the frame is drawn at.
  - `frame.realWidth`, `frame.realHeight` : The size of the image before it was trimmed and packed.
  - `frame.trimmed` : Whether the frame was trimmed when it was packed.
  - `frame.u0`, `frame.v0`, `frame.u1`, `frame.v1` : The WebGL texture coordinates of the frame. `v0` is the top of the frame, and is the larger of the two, as `v` is 0 at the bottom of a texture.
  - `frame.customData` : The data of the frame from the atlas file, with anything else you store there.

- Examples:

  ```js
  const mummyFrame1 = this.textures.getFrame('mummy', 1);
  // OR
  const sameFrame = this.textures.get('mummy').get(1);
  ```

  A texture itself has no dimensions. Read them from the base frame:

  ```js
  const { realWidth, realHeight } = this.textures.getFrame('mummy', '__BASE');
  ```

##### Working from a game object

A game object's `texture` and `frame` hold its current texture and frame, so you can read them there instead of from the texture manager. Remember that they are shared with every other object which uses them.

```js
const mummy = this.add.sprite(0, 0, 'mummy', 1);

console.log(mummy.texture.key); // &#8594; 'mummy'
console.log(mummy.frame.name); // &#8594; 1

const mummyFrame1 = mummy.texture.get(1);
```

### Setting custom pivot points (origin)

A Game Object takes its origin from the pivot of its frame, if the frame has a custom one. Set the pivots before you create the objects:

```js
for (const frame of Object.values(this.textures.get('sprites').frames)) {
    if (frame.name === '__BASE') {
        continue;
    }

    frame.customPivot = true;
    frame.pivotX = 0.5;
    frame.pivotY = 1;
}

const sprite = this.add.sprite(400, 300, 'sprites', 'walk_01'); // origin 0.5, 1
```

An atlas file sets them too: a frame with an `anchor` or a `pivot` in its JSON data gets a custom pivot.

### Add frames

```js
texture.add(frameName, sourceIndex, x, y, width, height);
```

You can use numeric or string frame names. `sourceIndex` is `0` for single-source textures. `add` returns the new Frame, or `null` if the texture already has a frame with that name.

You can add frames to any texture. Here a single-frame texture is turned into a spritesheet texture:

```js
preload() {
    this.load.image('example', 'example.png');
}

create() {
    const texture = this.textures.get('example');

    texture.add(0, 0, 0, 0, 32, 32);
    texture.add(1, 0, 32, 0, 32, 32);
    texture.add(2, 0, 64, 0, 32, 32);

    texture.getFrameNames(); // &#8594; ['0', '1', '2']

    this.add.image(400, 300, 'example', 1);
}
```

More often you add frames to a Canvas Texture or a Dynamic Texture you have drawn to.

Remove a frame with `texture.remove(frameName)`. Make sure no Game Object still uses it.

`this.textures.cloneFrame(key, frameName)` returns a copy of a frame. The copy isn't added to any texture.

### Add atlas

```js
this.textures.addAtlas(key, source, data);
// this.textures.addAtlas(key, source, data, dataSource);
```

- `key` : The unique string-based key of the Texture.
- `source` : An HTML Image element, or an array of them for an atlas with several images.
- `data` : The Texture Atlas data, or an array of them. The format is detected from its shape: a JSON array, a JSON hash, or the decoded data of a [compact texture atlas](#compact-texture-atlas).

  ```js
  {
      frames: [
          {
              filename: 'walk_01',

              // Location of frame image
              frame: {
                  x, y, w, h
              },

              // trimmed
              trimmed:
              sourceSize: {
                  w, h
              },
              spriteSourceSize: {
                  x, y, w, h
              },

              rotated:

              // Custom origin
              anchor:
              pivot: {
                  x, y
              },

              // Other custom properties of this frame ...
          }
      ],

      // Other custom properties of this texture ...
  }
  ```

- `dataSource` : An optional data Image element (normal map).

It returns the Texture, or `null` if the key is in use.

or

```js
this.textures.addAtlas(undefined, texture, data);
// this.textures.addAtlas(undefined, texture, data, dataSource);
```

- `texture` : A Phaser Texture which is already in the Texture Manager. The frames of the atlas data are added to it.

To add a compact texture atlas from text you have, decode it first:

```js
const decoded = Phaser.Textures.Parsers.PCTDecode(text);

this.textures.addAtlas('level1', image, decoded);
```

`PCTDecode` returns `null` if the text isn't a PCT file.

### Add sprite sheet

```js
this.textures.addSpriteSheet(key, source, config);
// this.textures.addSpriteSheet(key, source, config, dataSource);
```

- `key` : The unique string-based key of the Texture.
- `source` : An HTML Image element.
- `config` : The configuration object for this Sprite Sheet.

  ```js
  {
      frameWidth: ,
      frameHeight: ,
      startFrame: 0,
      endFrame: -1,
      margin: 0,
      spacing: 0
  }
  ```

  - `frameHeight` : If you leave it out, it is the same as `frameWidth`.

- `dataSource` : An optional data Image element (normal map).

or

```js
this.textures.addSpriteSheet(undefined, texture, config);
// this.textures.addSpriteSheet(undefined, texture, config, dataSource);
```

- `texture` : A Phaser Texture which is already in the Texture Manager. The frames are added to it.

### Add sprite sheet from an atlas frame

If a sprite sheet was packed into an atlas as one frame, `addSpriteSheetFromAtlas` makes a new texture from that frame, with a frame for each cell:

```js
this.textures.addSpriteSheetFromAtlas('explosion', {
    atlas: 'effects',
    frame: 'explosion-sheet',
    frameWidth: 64,
    frameHeight: 64
});

this.add.sprite(400, 300, 'explosion', 0);
```

The config also takes `startFrame`, `endFrame`, `margin` and `spacing`, as a sprite sheet does.

## Tutorials

- [Normal Maps](https://phaser.io/tutorials/world3d/normal-maps): loads each texture with its normal map, to give flat surfaces relief
- [Low-Resolution Retro Rendering](https://phaser.io/tutorials/world3d/low-resolution): sets a texture to the nearest filter, for hard pixels when it is scaled up
- [High-Resolution Supersampling](https://phaser.io/tutorials/world3d/high-resolution): uses mipmaps and power-of-two textures to stop distant textures shimmering
- [Instancing Stress Test](https://phaser.io/tutorials/world3d/stress-test): takes the frame names of one atlas with `getFrameNames`, and gives each box a frame

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
- [samme](https://github.com/samme)
