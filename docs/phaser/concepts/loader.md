# Loader

[Original](https://phaser.io/oss/docs/phaser/concepts/loader) · [Guide](../README.md)

The Loader, as the name implies, is responsible for loading any external assets that your game may require. Common asset types include images, texture atlases, sprite sheets, fonts, audio files and JSON data, but there are many more that Phaser can handle.

By default, every Scene has access to its own Loader instance. The Loader works on a queue-basis, which means you can add as many 'load requests' to it as you like and they all get added to an internal queue. You then tell the Loader to start and it will work through the queue, loading the assets.

Scenes have a special method available to you called 'preload'. This method is called automatically by Phaser when the Scene starts. It's a good place to add all of your game assets to the Loader and you'll see this convention used heavily in our examples. However, you can also add assets to the Loader at any point in your game, not just from within the preload method.

```js
class Level extends Phaser.Scene
{
    preload ()
    {
        this.load.image('player', 'assets/player.png');
        this.load.audio('jump', [ 'assets/jump.ogg', 'assets/jump.mp3' ]);
    }

    create ()
    {
        this.add.image(400, 300, 'player');
        this.sound.play('jump');
    }
}
```

When you add a file to the loader, you have to give it a string-based key. This is a unique identifier for that file and its related resource. For example, if you load an image and give it the key 'player', then you identify that image by the key 'player' from that point on. The keys are case-sensitive and their uniqueness is applied per file type. I.e. a sound file could have the key 'player' as well as an image file. String-based keys is a very important concept in Phaser and you'll see it used throughout the framework.

The files are loaded via built-in browser APIs, which often allows for many files to be downloaded in parallel, depending on the browser and server settings. The Loader is specialised in loading files based on network requests and across a network. It is not for loading files from the local file system, something that all modern web browsers prohibit for security reasons.

As with most systems in Phaser, there are lots of events you can listen for that come from the Loader. These events are naturally centered around the loading progress: such as which files have completed, or maybe failed, and how far along the process is. You can use these events to create loading bars and progress displays for your game.

## Strategy

- Load assets before using them
- Load shared assets in a "boot" or "preload" scene
- Load any non-shared assets in the scene they will be used in
- Use a scene payload to load small assets before the scene `preload()` callback, if needed
- For special cases, run the scene loader manually and access the newly loaded assets in event callbacks
- You can remove assets if they are no longer needed to save some memory

## Assets

Assets need to be loaded before you can use them, but once loaded, they are available everywhere. It doesn't matter which loader or scene loaded them. Once loaded they are in the Texture Manager (`this.textures`) or the asset caches (`this.cache`). See [Cache](loader/cache.md).

Use unique keys (names) for assets.

### Where to load assets

In a single-scene game, you'll load assets in that scene, naturally.

In a multi-scene game, it's convenient to load shared assets in a "boot" or "preloader" scene and then start the other scenes afterwards. Any non-shared assets can be loaded in the scene that uses them, and removed if necessary when that scene shuts down.

### Asset types

Each asset type has a method on the Loader. If you leave out the URL, the Loader makes one from the key and the default extension of the type, so `this.load.image('alien')` loads `alien.png`.

#### Image

- Image

  ```js
  this.load.image(key, url);
  // this.load.image(key, url, xhrSettings);
  ```

  - `url` : Url of texture, or base64 string of Uri.

- Image and normal map

  ```js
  this.load.image(key, [url, normalMapUrl]);
  // this.load.image(key, [url, normalMapUrl], xhrSettings);
  ```

  or

  ```js
  this.load.image({ key: key, url: url, normalMap: normalMapUrl });
  ```

  - `url` : Url of texture, or base64 string of Uri.
  - `normalMapUrl` : Url of normal map.

- SVG

  ```js
  this.load.svg(key, url);
  // this.load.svg(key, url, svgConfig);
  // this.load.svg(key, url, svgConfig, xhrSettings);
  ```

  - `svgConfig` : `{width, height}`, or `{scale}`. The SVG is drawn to a texture at this size.

- Html texture

  ```js
  this.load.htmlTexture(key, url, width, height);
  // this.load.htmlTexture(key, url, width, height, xhrSettings);
  ```

#### Sprite sheet

```js
this.load.spritesheet(key, url, {
    frameWidth: frameWidth,
    // frameHeight: frameHeight,
    // startFrame: startFrame,
    // endFrame: endFrame,
    // margin: margin,
    // spacing: spacing
});
// this.load.spritesheet(key, url, frameConfig, xhrSettings);
```

- `frameWidth` : The width of a frame, in pixels.
- `frameHeight` : The height of a frame. If you leave it out, it is the same as `frameWidth`.
- `startFrame`, `endFrame` : The first and last frame to use. The default is every frame.
- `margin` : The space around the edge of the frames. The default is `0`.
- `spacing` : The space between each frame. The default is `0`.

#### Texture atlas

A texture image and a JSON data file, in the JSON Array or JSON Hash format.

```js
this.load.atlas(key, textureURL, atlasURL);
// this.load.atlas(key, textureURL, atlasURL, textureXhrSettings, atlasXhrSettings);
```

A texture image and an XML data file, as made by software such as Shoebox and Adobe Animate:

```js
this.load.atlasXML(key, textureURL, atlasURL);
// this.load.atlasXML(key, textureURL, atlasURL, textureXhrSettings, atlasXhrSettings);
```

#### Multi file texture atlas

```js
this.load.multiatlas(key, atlasURL);
// this.load.multiatlas(key, atlasURL, path, baseURL, atlasXhrSettings);
```

- `atlasURL` : The absolute or relative URL to load the texture atlas json data file from.
- `path` : Optional path to use when loading the textures defined in the atlas data.
- `baseURL` : Optional Base URL to use when loading the textures defined in the atlas data.

#### Phaser Compact Texture atlas

The Phaser Compact Texture (PCT) format was added in Phaser 4. It is a text format for atlas data, which is much smaller than the same data as JSON. One `.pct` file can describe one or more texture images. The Loader reads the file, then loads each image it names.

```js
this.load.atlasPCT(key, atlasURL);
// this.load.atlasPCT(key, atlasURL, path, baseURL, atlasXhrSettings);
```

- `atlasURL` : The absolute or relative URL to load the PCT data file from.
- `path` : Optional path to use when loading the textures defined in the PCT data.
- `baseURL` : Optional Base URL to use when loading the textures defined in the PCT data.

Use the frames as you would those of any other atlas:

```js
this.load.atlasPCT('level1', 'images/Level1.pct');

// and later in your game ...
this.add.image(x, y, 'level1', 'background');
```

Get the decoded data from cache

```js
const data = this.cache.atlas.get(key);
```

#### Unity texture atlas

```js
this.load.unityAtlas(key, textureURL, atlasURL);
// this.load.unityAtlas(key, textureURL, atlasURL, textureXhrSettings, atlasXhrSettings);
```

#### Aseprite

A texture image and the JSON data file which Aseprite exports with it.

```js
this.load.aseprite(key, textureURL, atlasURL);
// this.load.aseprite(key, textureURL, atlasURL, textureXhrSettings, atlasXhrSettings);
```

Create the animations from the tags in the file, then play one by the name of its tag:

```js
this.anims.createFromAseprite(key);

this.add.sprite(400, 300, key).play('War Cry');
```

#### Compressed texture

This is for the WebGL renderer only. Give one file for each compressed format, in the order you prefer them. The Loader loads the first which the GPU supports. `IMG` is a PNG or JPG to load if none of them are supported.

```js
this.load.texture(key, {
    ASTC: { type: 'PVR', textureURL: 'pic-astc-4x4.pvr' },
    PVRTC: { type: 'PVR', textureURL: 'pic-pvrtc-4bpp-rgba.pvr' },
    S3TC: { type: 'PVR', textureURL: 'pic-dxt5.pvr' },
    IMG: { textureURL: 'pic.png' }
});
// this.load.texture(key, config, xhrSettings);
```

- The format is one of `ETC`, `ETC1`, `ATC`, `ASTC`, `BPTC`, `RGTC`, `PVRTC`, `S3TC`, `S3TCSRGB` or `IMG`.
- `type` : The container format, `'PVR'` or `'KTX'`. If you leave it out, it is read from the file extension.
- `textureURL` : The URL of the texture file. It must include the file extension.
- `atlasURL` : The URL of a texture atlas JSON data file, to load the texture as an atlas.
- `multiAtlasURL`, `multiPath`, `multiBaseURL` : The URL of a multi file texture atlas JSON data file, and the path and base URL of its textures. Use these in place of `textureURL` and `atlasURL`.

#### Animation

```js
this.load.animation(key, url);
// this.load.animation(key, url, dataKey, xhrSettings);
```

#### Audio

```js
this.load.audio(key, urls);
// this.load.audio(key, urls, {instances: 1}, xhrSettings);
```

- `urls` : The absolute or relative URL to load the audio files from, or a blob, or a base64 string of Uri. Give an array of URLs to the same sound in different formats, and the Loader loads the first which the browser can play.
- `config.instances` : Number of audio instances for HTML5Audio. Defaults to `1`.

#### Audio sprite

```js
this.load.audioSprite(key, jsonURL, audioURL, audioConfig);
// this.load.audioSprite(key, jsonURL, audioURL, audioConfig, audioXhrSettings, jsonXhrSettings);
```

- `jsonURL` : The absolute or relative URL to load the json file from.
- `audioURL` : The absolute or relative URL to load the audio file from.
- `audioConfig` : An object containing an `instances` property for HTML5Audio. Defaults to `1`.

#### Video

```js
this.load.video(key, url);
// this.load.video(key, url, noAudio);
```

- `url` : The absolute or relative URL of the video file. Give an array of URLs to the same video in different formats, and the Loader picks the first which the browser can play.
- `noAudio` : Does the video have an audio track? If not you can enable auto-playing on it.
  - `false` : Has audio track, default behavior.

The Loader doesn't download the video. It stores the URL in the video cache, and the Video Game Object loads it when it is needed.

#### Bitmap font

```js
this.load.bitmapFont(key, textureURL, fontDataURL);
// this.load.bitmapFont(key, textureURL, fontDataURL, textureXhrSettings, fontDataXhrSettings);
```

- `textureURL` : The absolute or relative URL to load the font image file from.
- `fontDataURL` : The absolute or relative URL to load the font _xml_ data file from, which created by software such as
  - [Angelcode Bitmap Font Generator](http://www.angelcode.com/products/bmfont/)
  - [Glyph Designer](https://71squared.com/glyphdesigner)
  - [Littera](http://kvazars.com/littera/)

#### Font

Load a font file, such as a TrueType or OpenType font, for use by Text Game Objects.

```js
this.load.font(key, url);
// this.load.font(key, url, format, descriptors, xhrSettings);
```

- `format` : The type of font, such as `'truetype'` or `'opentype'`. The default is `'truetype'`.
- `descriptors` : An object of font descriptors for the browser's `FontFace`, such as `{ style: 'normal', weight: '400' }`.

The font is added to the document. Use the key as the font family:

```js
this.load.font('Nokia', 'assets/nokia.ttf', 'truetype');

// and later in your game ...
this.add.text(x, y, 'Hello World', { fontFamily: 'Nokia', fontSize: 48 });
```

#### Tile map

- JSON : Created using the Tiled Map Editor and selecting JSON as the export format

  ```js
  this.load.tilemapTiledJSON(key, url);
  // this.load.tilemapTiledJSON(key, url, xhrSettings);
  ```

- CSV : Created in a text editor, or a 3rd party app that exports as CSV.

  ```js
  this.load.tilemapCSV(key, url);
  // this.load.tilemapCSV(key, url, xhrSettings);
  ```

- Impact : Created using the Weltmeister level editor.

  ```js
  this.load.tilemapImpact(key, url);
  // this.load.tilemapImpact(key, url, xhrSettings);
  ```

#### Text

```js
this.load.text(key, url);
// this.load.text(key, url, xhrSettings);
```

Get data from cache

```js
const data = this.cache.text.get(key);
```

#### JSON

```js
this.load.json(key, url);
// this.load.json(key, url, dataKey, xhrSettings);
```

- `dataKey` : When the JSON file loads only this property will be stored in the Cache.

Get data from cache

```js
const data = this.cache.json.get(key);
```

#### XML

```js
this.load.xml(key, url);
// this.load.xml(key, url, xhrSettings);
```

#### HTML

```js
this.load.html(key, url);
// this.load.html(key, url, xhrSettings);
```

#### CSS

```js
this.load.css(key, url);
// this.load.css(key, url, xhrSettings);
```

The CSS is added to the document as a `style` element when it has loaded.

#### Scene

```js
this.load.sceneFile(key, url);
// this.load.sceneFile(key, url, xhrSettings);
```

The `key` matches the **class name** in the JavaScript file. The Scene is added to the Scene Manager when the file has loaded.

#### Script

```js
this.load.script(key, url);
// this.load.script(key, url, type, xhrSettings);
```

- `type` : `'script'`, or `'module'`.

#### Scripts

```js
this.load.scripts(key, urlArray);
// this.load.scripts(key, urlArray, xhrSettings);
```

Add scripts in the exact order of `urlArray`.

#### GLSL

```js
this.load.glsl(key, url);
// this.load.glsl(key, url, xhrSettings);
```

A file holds the source of one shader. In Phaser 4 the Loader doesn't class it as a fragment or a vertex shader, so there is no shader type argument, and a file can't hold several shaders. Load a fragment shader and a vertex shader as two files, and give their keys to the [Shader](gameobjects/shader.md) Game Object as `fragmentKey` and `vertexKey`.

Get data from cache

```js
const shader = this.cache.shader.get(key);
const source = shader.glsl;
```

#### Binary

```js
this.load.binary(key, url, dataType); // dataType: Uint8Array
// this.load.binary(key, url, dataType, xhrSettings);
```

- `dataType` : Optional type to cast the binary file to once loaded.
  - `Uint8Array`, `Uint8ClampedArray`, `Uint16Array` `Uint32Array`
  - `Int8Array`, `Int16Array`, `Int32Array`
  - `Float32Array`, `Float64Array`
  - `BigInt64Array`, `BigUint64Array`

Get data from cache

```js
const data = this.cache.binary.get(key);
```

#### Plugin

```js
this.load.plugin(key, url, true); // start plugin when loaded
// this.load.plugin(key, url, start, mapping, xhrSettings);
```

- `url` : File url or class instance.
- `start` : Start the plugin as soon as it has loaded.
- `mapping` : The name of the property on the Scene to put the plugin in.

#### Scene plugin

```js
this.load.scenePlugin(key, url, systemKey, sceneKey);
// this.load.scenePlugin(key, url, systemKey, sceneKey, xhrSettings);
```

- `url` : File url or class instance.
- `systemKey` : The name of the property on `this.sys` to put the plugin in.
- `sceneKey` : The name of the property on the Scene to put the plugin in.

#### File pack

Load files in JSON format.

```js
this.load.pack(key, url);
// this.load.pack(key, url, dataKey, xhrSettings);
```

or

```js
this.load.pack(key, json);
// this.load.pack(key, json, dataKey);
```

- `dataKey` : Only load the files of this section of the pack.

JSON pack file:

```js
{
    'section1': {
        // 'baseURL': '...',         // optional, the base URL of the files
        // 'path': '...',            // optional, extend url by path
        // 'prefix': '...',          // optional, extend key by prefix
        // 'defaultType': 'image',   // optional, default file type
        'files': [
            {
                'type': 'image',
                'key': '...',
                'url': '...'
            },
            {
                'type': 'spritesheet',
                'key': '...',
                'url': '...',
                'frameConfig': { 'frameWidth': 32 }
            }
            // ...
        ]
    },

    'node0': {
        'node1': {
            'node2': {
                'files': [
                    // ....
                ]
            }
        }
    }
    // dataKey: 'node0.node1.node2'
}
```

The `type` of a file is the name of the Loader method which loads it, and the rest of the entry is the config object of that method:

- `animation`
- `aseprite`
- `atlas`
- `atlasPCT`
- `atlasXML`
- `audio`
- `audioSprite`
- `binary`
- `bitmapFont`
- `css`
- `font`
- `glsl`
- `html`
- `htmlTexture`
- `image`
- `json`
- `multiatlas`
- `pack`
- `plugin`
- `sceneFile`
- `scenePlugin`
- `script`
- `scripts`
- `spritesheet`
- `svg`
- `text`
- `texture`
- `tilemapCSV`
- `tilemapImpact`
- `tilemapTiledJSON`
- `unityAtlas`
- `video`
- `xml`

From Phaser 4.3, the files of a section with a `baseURL` load from it. Before that, they loaded from the base URL of the Loader.

Get pack json data from cache

```js
const data = this.cache.json.get(key); // pack json is stored in json cache
```

Event name in `'filecomplete'` event : `'filecomplete-packfile-' + key`

Remove everything a pack loaded from the Texture Manager, the Animation Manager and the caches:

```js
this.load.removePack(key);
// this.load.removePack(key, dataKey);
```

## The loader

Each scene has a loader plugin, `this.load`, for loading assets.

### Set path

The `path` value is added before the filename but after the `baseURL` (if set). Once a path is set it will affect every file added to the Loader from that point on. It does not change any file already in the load queue. To reset it, call this method with no arguments.

#### Usage

```js
this.load.setPath(path);
```

- Example:

  ```js
  this.load.setPath('images/sprites/');
  this.load.image('ball', 'ball.png'); // loads the ball.png file from images/sprites/ball.png
  ```

### Set base URL

The base URL is added before the path and the filename of every file whose URL is not absolute.

```js
this.load.setBaseURL('https://cdn.example.com/');
this.load.image('ball', 'images/ball.png'); // loads https://cdn.example.com/images/ball.png
```

From Phaser 4.3, a file keeps the base URL which the Loader had when the file was added. Call `setBaseURL` before you add the files which should use it.

### Set prefix

The prefix is added to the start of the key of every file added from that point on.

```js
this.load.setPrefix('MENU.');
this.load.image('background', 'menu-background.png');

// and later in your game ...
this.add.image(x, y, 'MENU.background');
```

### Set CORS

Set the `crossOrigin` value used when loading images, such as `'anonymous'`.

```js
this.load.setCORS('anonymous');
```

### Status of loader

- Ready to start loading

  ```js
  const isReady = this.load.isReady();
  ```

- Is loading

  ```js
  const isLoading = this.load.isLoading();
  ```

- Progress, from 0 to 1

  ```js
  const progress = this.load.progress;
  ```

- The number of files to load, and the number which have loaded or failed so far

  ```js
  const total = this.load.totalToLoad;
  const complete = this.load.totalComplete;
  const failed = this.load.totalFailed;
  ```

### Adding files to the loader

Each asset-loading method queues a resource by key and URL. You use the key to identify the asset later.

There is a `(key, url)` argument format:

```js
this.load.image('treasure', 'treasure.png');
```

And an object config format:

```js
this.load.image({ key: 'treasure', url: 'treasure.png' });
```

And an array format:

```js
this.load.spritesheet([
    {
        key: 'mermaid',
        url: 'mermaid.png',
        frameConfig: { frameWidth: 16, frameHeight: 16 }
    },
    {
        key: 'merman',
        url: 'merman.png',
        frameConfig: { frameWidth: 16, frameHeight: 16 }
    }
]);
```

The loader will not add assets with duplicate keys (per asset type) at all:

```js
this.load.image('sky', 'sky1.png');
// 'sky1.png' will be queued and (if loaded) stored as texture key 'sky'

// OOPS:
this.load.image('sky', 'sky2.png');
// 'sky2.png' will not be queued at all
```

Some `key` exceptions:

- For some asset types (`script()`, sometimes `pack()`), you won't use the key again to retrieve anything, so it's not very important which key you choose.
- For `plugin()`, `sceneFile()`, and `scenePlugin()`, `key` must be the global class name of the plugin or scene.

Relative URLs are resolved to the [base URL of the document](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/base), unless you configure the loader's `path` or `baseURL` values.

Each asset-loading method creates a temporary File object for the loader which you can access through the load event handlers if you need. These last only for the duration of the load cycle.

You can write your own asset manifest pretty easily:

```js
const files = {
    animation: [/* … */],
    audio: [/* … */],
    image: [/* … */],
    spritesheet: [/* … */]
};

this.load.animation(files.animation);
this.load.audio(files.audio);
this.load.image(files.image);
this.load.spritesheet(files.spritesheet);
```

A [File Pack](#file-pack) could do as well:

```js
this.load.pack('pack1', {
    section1: {
        files: [
            { type: 'image', key: 'conch', url: 'conch.png' },
            {
                type: 'spritesheet',
                key: 'mermaid',
                url: 'mermaid.png',
                frameConfig: {
                    /* … */
                }
            }
        ]
    }
});
```

A File Pack needs at least one named section (e.g., `section1` above). If you're loading all the pack assets at once, it doesn't really matter what the section names are. To load one section of a pack file, pass its name as the `dataKey` argument of `load.pack()`.

You can add assets to the load queue while the loader is running:

```js
this.load.json('level1', 'level1.json');

this.load.on('filecomplete-json-level1', (key, type, data) =>
{
    this.load.image(data.images);
    this.load.spritesheet(data.spritesheets);
});
```

`load.multiatlas()`, `load.atlasPCT()` and `load.pack()` work this way.

### Load events

#### Events

The events are in `Phaser.Loader.Events`. The Loader removes all of its listeners when the Scene shuts down, so you don't need to remove them yourself.

- Load file complete event

  ```js
  this.load.on(Phaser.Loader.Events.FILE_COMPLETE, (key, type, data) => {});
  ```

  or

  ```js
  this.load.on(Phaser.Loader.Events.FILE_KEY_COMPLETE + type + '-' + key, (key, type, data) => {});

  // For example
  this.load.on('filecomplete-image-player', (key, type, data) => {});
  ```

  `data` is `undefined` for a type made of several files, such as an atlas or a bitmap font.

- Add loading file event

  ```js
  this.load.on(Phaser.Loader.Events.ADD, (key, type, loader, file) => {});
  ```

- Start loading

  ```js
  this.load.once(Phaser.Loader.Events.START, (loader) => {});
  ```

- Loading progressing

  ```js
  this.load.on(Phaser.Loader.Events.PROGRESS, (progress) => {});
  ```

  - `progress` value will increase when a file is loaded, and decrease when a new file loading request is added.

    ```js
    const loader = this.load;
    const total = loader.totalToLoad;
    const remainder = loader.list.size + loader.inflight.size;
    const progress = 1 - remainder / total;
    ```

- Loading file progressing

  ```js
  this.load.on(Phaser.Loader.Events.FILE_PROGRESS, (file, progress) =>
  {
      // const key = file.key;
  });
  ```

- Loading a file object successful

  ```js
  this.load.on(Phaser.Loader.Events.FILE_LOAD, (file) => {});
  ```

- Loading a file object failed

  ```js
  this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file, event) => {});
  ```

- Loading a file object failed and is being tried again. Added in Phaser 4.3.

  ```js
  this.load.on(Phaser.Loader.Events.FILE_LOAD_RETRY, (file, event, retries) => {});
  ```

- All loading completed
  - Before releasing resources

    ```js
    this.load.once(Phaser.Loader.Events.POST_PROCESS, (loader) => {});
    ```

  - After releasing resources

    ```js
    this.load.once(Phaser.Loader.Events.COMPLETE, (loader, totalComplete, totalFailed) => {});
    ```

- Scene's `'preupdate'`, `'update'`, `'postupdate'`, `'render'` events will be triggered during preload stage.

#### Preload stage

Most of the time you will load assets in a scene `preload()` method.

When `preload()` returns, the loader starts automatically, then `create()` is called only after loading finishes. In the meantime the scene is in a `LOADING` state and still updates and renders any of its game objects, but doesn't call scene `update()`. You can show load progress this way.

##### Usage

```js
this.load.image(key, url);
// this.load.image(config); // config: {key, url}
```

Loader in preload stage will start loading automatically by scene.

#### Loading progress

It's best to create any game objects in the load `START` event and destroy them in the load `COMPLETE` event, so that restarting the loader doesn't cause any errors.

```js
preload ()
{
    let bar;

    this.load.once(Phaser.Loader.Events.START, () =>
    {
        bar = this.add.graphics();
    });

    this.load.on(Phaser.Loader.Events.PROGRESS, (progress) =>
    {
        bar.clear();
        bar.fillStyle(0xffffff);
        bar.fillRect(this.scale.width / 2 - 200, this.scale.height / 2 - 12, 400 * progress, 24);
    });

    this.load.once(Phaser.Loader.Events.COMPLETE, () =>
    {
        bar.destroy();
    });

    this.load.image('sky', 'sky.png');
    this.load.atlas('sprites', 'sprites.png', 'sprites.json');
}
```

#### Failed files and retries

If a file fails to load, the Loader tries it again. From Phaser 4.3 it waits before each new try, starting at 100 ms and doubling each time, up to 5 seconds, and it tries a file again up to 5 times by default. When the tries run out, the Loader emits `FILE_LOAD_ERROR` for the file and carries on with the rest. `COMPLETE` is still emitted, with the number of files which failed.

```js
this.load.on(Phaser.Loader.Events.FILE_LOAD_RETRY, (file, event, retries) =>
{
    console.log(`Retrying ${file.key}, attempt ${retries}`);
});

this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file) =>
{
    console.warn(`Could not load ${file.key}`);
});
```

Set the number of tries for every file with `loader.maxRetries` in the game config, or for one file in its `xhrSettings`:

```js
this.load.image({ key: 'map', url: 'map.png', xhrSettings: { maxRetries: 0 } });
```

#### Stopping a load

From Phaser 4.3, the Loader can abort its requests with an `AbortSignal`. Set it on the XHR settings of the Loader to use it for every file, or in the `xhrSettings` of one file.

```js
const controller = new AbortController();

this.load.xhr.signal = controller.signal;

this.load.image('big', 'big.png');

// Later, to stop the files which are still loading
controller.abort();
```

Each aborted file fails without being tried again, so the Loader emits `FILE_LOAD_ERROR` for it. Only files loaded with XHR use the signal. It has no effect on audio loaded as HTML5 Audio, on video, or on images when `imageLoadType` is `'HTMLImageElement'`.

#### Loading after preload stage

To load assets outside of `preload()`, you add files as usual, add listeners for the completion events, and then start the loader yourself.

##### Usage

```js
this.load.image(key, url); // add task
// this.load.image(config); // config: {key, url}
this.load.once(Phaser.Loader.Events.COMPLETE, callback, scope); // add callback of 'complete' event
this.load.start(); // start loading
```

A method which adds files returns the Loader, so the calls can be chained. An array of keys loads each from the URL made from its key, such as `conch.png`.

```js
this.load
    .image([ 'conch', 'treasure', 'trident' ])
    .once(Phaser.Loader.Events.COMPLETE, () =>
    {
        // All files complete
    })
    .start();
```

It's fine if two processes call the loader's `start()` separately. If it's already loading, it won't restart or clear the queue.

Other scenes should listen for "add" events from the game caches or Texture Manager. The event emitter of a cache is its `events` property.

```js
this.cache.audio.events.on(Phaser.Cache.Events.ADD, (cache, key) =>
{
    if (key === 'music')
    {
        this.sound.play('music');
    }
});

this.textures.on('addtexture-map', (texture) =>
{
    // The key is also in `texture.key`.
    this.add.image(0, 0, 'map');
});
```

The caches and the Texture Manager belong to the game, so remove these listeners when the Scene shuts down.

## Scene payload

A scene payload is alternative to `preload()` that lets you load assets right when the scene starts. It's often used when you need to load a few small assets to use **during** `preload()`, and you don't want the trouble of starting an extra scene (and its loader) before that. The payload loads before `init()` and `preload()` are called, so the scene has nothing to show while it downloads, and it's best to keep payloads small.

The pack object structure is the same as a section of a [pack file](#file-pack).

```js
const sceneConfig = {
    pack: {
        files: [
            { type: 'json', key: 'settings', url: 'settings.json' },
            { type: 'image', key: 'bar', url: 'bar.png' }
        ]
    },
    init: function ()
    {
        // Pack has downloaded. 'settings' is in JSON cache.
        this.registry.merge(this.cache.json.get('settings'));
    },
    preload: function ()
    {
        // 'bar' is in the Texture Manager.
        this.load.on(Phaser.Loader.Events.START, () =>
        {
            const loadingBar = this.add.image(0, 0, 'bar');
        });
    }
};
```

## Removing assets

You can remove assets to save memory. Remove any game objects or scene objects (e.g., Sounds) using these assets first!

Remove textures from the Texture Manager:

```js
this.textures.remove('conch');
```

and other assets from their respective caches:

```js
this.cache.audio.remove('chime');
this.cache.json.remove('settings');
```

Removing assets to reuse their keys for different assets is usually a bad idea.

## XHR Settings Object

You have a lot of control over the `xhrSettings` object used by every file loaded. This allows you to modify the timeout, request or credential headers. The object takes the following form:

```js
{
    async: true,
    user: '',
    password: '',
    timeout: 0,
    headers: undefined,
    header: undefined,
    headerValue: undefined,
    requestedWith: undefined,
    overrideMimeType: undefined,
    withCredentials: false,
    maxRetries: 5,
    signal: undefined
}
```

- `user` : Optional username for the XHR request.
- `password` : Optional password for the XHR request.
- `timeout` : Optional XHR timeout value, in ms. `0` is no timeout.
- `headers`, `header`, `headerValue`, `requestedWith` : This value is used to populate the XHR `setRequestHeader`
- `overrideMimeType` : Provide a custom mime-type to use instead of the default.
- `withCredentials` : Whether or not cross-site Access-Control requests should be made using credentials such as cookies, authorization headers or TLS client certificates. _Setting `withCredentials` has no effect on same-site requests._
- `maxRetries` : The number of times to try the file again if it fails to load.
- `signal` : An `AbortSignal` which aborts the request. Added in Phaser 4.3.

A setting which you leave out of the `xhrSettings` of a file is taken from the Loader. The settings of the Loader are in `this.load.xhr`.

## More configurations

More configurations in game config

```js
loader: {
    baseURL: '',
    path: '',
    prefix: '',
    maxParallelDownloads: 32,    // 6 on Android
    crossOrigin: undefined,
    responseType: '',
    async: true,
    user: '',
    password: '',
    timeout: 0,
    maxRetries: 5,
    withCredentials: false,
    imageLoadType: 'XHR',    // 'HTMLImageElement'
    localScheme: [ 'file://', 'capacitor://' ]
},
```

- `prefix` : The default key prefix of the Loader in every Scene. Added in Phaser 4.3.
- `maxRetries` : The number of times to try a file again if it fails to load. The default was 2 before Phaser 4.3.
- `imageLoadType` : Load images with XHR, or by setting the `src` of an image element.
- `localScheme` : The URL schemes which the Loader treats as local files.

A Scene can set any of these for its own Loader, in the `loader` property of its [Scene config](scenes.md#scene-configuration-object).

## Tutorials

- [Loading OBJ Models](https://phaser.io/tutorials/world3d/load-obj-model): loads OBJ files as text, reads them from the text cache, and builds 3D meshes from them
- [Normal Maps](https://phaser.io/tutorials/world3d/normal-maps): loads each texture with its normal map, from a path set with `setPath`

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
- [samme](https://github.com/samme)
