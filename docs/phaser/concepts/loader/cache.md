# Cache

[Original](https://phaser.io/oss/docs/phaser/concepts/loader/cache) · [Guide](../../README.md)

When a file is downloaded by the Loader it nearly always ends up stored in an internal Phaser Cache. There are different caches for different file types. For example, JSON files are stored in the JSON cache, Binary files in the Binary Cache, and so on. These caches are created automatically when the Phaser Game instance first starts up. Files are stored in them using unique string-based keys. If the file has come from the Loader, it will use the same key you used there, to store it in the Cache with.

The Phaser Cache is different to any cache that the browser itself may maintain, in that it only persists for the duration of your game. Once your game has been destroyed, either directly by you, or via a page navigation, the Phaser Cache is cleared. Unlike the browser cache, you are free to add to, and remove items from, any of the Phaser caches at will.

Items stored in a Phaser Cache are global, which means they can be accessed from any Scene in your game. Scenes do not maintain their own set of caches. Instead, they all share the same global set. This is important to understand, because it means that if you load a file in one Scene, it will be available in all other Scenes too.

Mostly, you don't need to worry about interacting with the Phaser Cache. It's primarily an internal system that is used by other systems, such as the Loader, to store and retrieve data. However, there are times when you may want to interact with it directly, and it has a public API for doing exactly this.

```js
class Level extends Phaser.Scene
{
    preload ()
    {
        this.load.json('level1', 'levels/level1.json');
    }

    create ()
    {
        const level = this.cache.json.get('level1');
    }
}
```

## The caches

The Cache Manager is `this.cache` in a Scene, or `game.cache`. It holds one cache for each type of data. The keys of one cache are separate from those of the others, so a JSON file and a text file can share a key.

| Cache | Filled by the [Loader](../loader.md) method |
| --- | --- |
| `this.cache.json` | `json`, `pack`, `animation`, and the JSON data of `aseprite` and `audioSprite` |
| `this.cache.text` | `text` |
| `this.cache.xml` | `xml` |
| `this.cache.binary` | `binary` |
| `this.cache.html` | `html` |
| `this.cache.audio` | `audio`, `audioSprite` |
| `this.cache.video` | `video` |
| `this.cache.shader` | `glsl` |
| `this.cache.tilemap` | `tilemapTiledJSON`, `tilemapCSV`, `tilemapImpact` |
| `this.cache.bitmapFont` | `bitmapFont` |
| `this.cache.atlas` | `atlasPCT`. This cache was added in Phaser 4. |
| `this.cache.physics` | No Loader method. It is empty unless you add to it. |

Images, sprite sheets and texture atlases are not kept in a cache. They are in the [Texture Manager](../textures.md), which is `this.textures`.

## Usage

- Getting cache data

  ```js
  const cache = this.cache.text;
  const data = cache.get(key);
  ```

- Adding cache data

  ```js
  const cache = this.cache.text;
  cache.add(key, data);
  ```

  If the key is already in the cache, its data is replaced.

- Removing cache data

  ```js
  const cache = this.cache.text;
  cache.remove(key);
  ```

  This only removes the entry from the cache. It does not destroy anything which uses the data.

- Verifying cache data

  ```js
  const cache = this.cache.text;
  const hasData = cache.exists(key);
  // const hasData = cache.has(key);
  ```

- Getting all of the keys in a cache

  ```js
  const cache = this.cache.text;
  const keys = cache.getKeys();
  ```

## Custom caches

Make a cache of your own with `addCustom`. It returns the cache, which is also kept in `this.cache.custom` under its name. If a cache with that name already exists, it is returned.

```js
const levels = this.cache.addCustom('levels');

levels.add('level1', { width: 40, height: 30 });

// and later, in any Scene ...
const level = this.cache.custom.levels.get('level1');
```

## Events

A cache emits its events from its `events` property. The names are in `Phaser.Cache.Events`.

- Adding an item

  ```js
  cache.events.on(Phaser.Cache.Events.ADD, (cache, key, item) => {});
  ```

- Removing an item

  ```js
  cache.events.on(Phaser.Cache.Events.REMOVE, (cache, key, item) => {});
  ```

The caches belong to the game, so a listener added in a Scene stays after the Scene stops. Remove it when the Scene shuts down.

```js
create ()
{
    const onAdd = (cache, key) =>
    {
        if (key === 'music')
        {
            this.sound.play('music');
        }
    };

    this.cache.audio.events.on(Phaser.Cache.Events.ADD, onAdd);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        this.cache.audio.events.off(Phaser.Cache.Events.ADD, onAdd);
    });
}
```
