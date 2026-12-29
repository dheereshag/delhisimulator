# Tilemaps

[Original](https://phaser.io/oss/docs/phaser/concepts/tilemaps) · [Guide](../README.md)

A tilemap builds a large level out of a small set of square images, called tiles. The map is a grid, and each cell of the grid holds the number of the tile to draw there. Use one for a platformer level, a dungeon, a top-down world, a board, or any level you want to draw in an editor such as [Tiled](https://www.mapeditor.org).

A `Tilemap` holds the map data and is not drawn. You add one or more Tilesets to it, which are the images the tiles are cut from, and then create its layers. A layer is the Game Object which draws the tiles. Most of the methods on this page are on the layer.

## A map from Tiled

This Scene loads a map made in Tiled and its tileset image, draws one layer, and makes a player collide with it. It needs Arcade Physics enabled in the game config.

```js
class Level extends Phaser.Scene {
    preload() {
        this.load.tilemapTiledJSON('level1', 'assets/level1.json');
        this.load.image('tiles', 'assets/tiles.png');
        this.load.image('player', 'assets/player.png');
    }

    create() {
        const map = this.make.tilemap({ key: 'level1' });

        // The name of the tileset in Tiled, then the key of the image
        const tileset = map.addTilesetImage('terrain', 'tiles');

        // The name of the layer in Tiled
        const ground = map.createLayer('Ground', tileset);

        // 'collides' is a custom property, set on tiles in Tiled's tileset editor
        ground.setCollisionByProperty({ collides: true });

        this.player = this.physics.add.sprite(100, 100, 'player');
        this.physics.add.collider(this.player, ground);

        this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        this.cameras.main.startFollow(this.player);
    }
}
```

Many of the snippets below carry on from this one, and use its `map`, `tileset`, `ground` and `this.player`.

## Load a map

### Tiled JSON

Export the map from Tiled as JSON and load it with `this.load.tilemapTiledJSON(key, url)`, as above. Load the tileset image as well: the map file doesn't include it.

How to save the map in Tiled:

- Embed the tilesets in the map. External tileset files are not loaded.
- Set the tile layer format to CSV or to Base64 (uncompressed). A compressed layer is skipped, with a warning in the console.
- Infinite maps are supported.
- Layers inside a group are loaded. Each is named with its group, as in `'Buildings/Roofs'`, and takes on the group's offset, opacity and visibility.

### CSV

A CSV file holds one layer of tile indexes, one row of the map per line. Give the tile size when you make the Tilemap, as the file doesn't have it.

```js
// preload
this.load.tilemapCSV('cave', 'assets/cave.csv');
this.load.image('tiles', 'assets/tiles.png');

// create
const map = this.make.tilemap({ key: 'cave', tileWidth: 32, tileHeight: 32 });
const tileset = map.addTilesetImage('tiles');
const layer = map.createLayer(0, tileset);
```

### Impact

`tilemapImpact` loads a level saved as JSON from Weltmeister, the editor of the Impact engine. Each tileset is named after its image path in the level file.

```js
// preload
this.load.tilemapImpact('level', 'assets/level.json');
this.load.image('tiles', 'assets/tiles.png');

// create
const map = this.make.tilemap({ key: 'level' });
const tileset = map.addTilesetImage('media/tiles.png', 'tiles');   // the image path in the level, then the key
const layer = map.createLayer('main', tileset);                    // the name of the layer in Weltmeister
```

### An array

A map can come from a 2D array of tile indexes, with no file. `-1` is an empty cell, and `0` is the first tile of the tileset.

```js
const level = [
    [ -1, -1, -1, -1, -1 ],
    [ -1,  4, -1, -1, -1 ],
    [  0,  1,  1,  1,  2 ]
];

const map = this.make.tilemap({ data: level, tileWidth: 32, tileHeight: 32 });
const tileset = map.addTilesetImage('tiles');
const layer = map.createLayer(0, tileset);
```

A map made from an array or a CSV file has one layer, at index `0`.

To start with an empty map and fill it from code, see [Blank layers](#blank-layers).

## Create the Tilemap

`this.make.tilemap` takes a config object. `this.add.tilemap` takes the same values as arguments. Both return a `Tilemap`, and neither adds anything to the display list.

```js
const map = this.make.tilemap({
    key: 'level1',      // a loaded map
    // data: [],        // or a 2D array of tile indexes
    // tileWidth: 32,   // for CSV, arrays and blank maps. Default 32
    // tileHeight: 32,
    // width: 10,       // in tiles, for a blank map. Default 10
    // height: 10,
    // insertNull: false
});
```

```js
// this.add.tilemap(key, tileWidth, tileHeight, width, height, data, insertNull)
const map = this.add.tilemap('level1');
```

`insertNull: true` stores each empty cell as `null`, where it is otherwise a Tile with an index of -1. This saves memory on a large map with few tiles.

The Tilemap has the size of the map, and the data read from the file:

```js
map.width;              // in tiles. Also map.height
map.tileWidth;          // in pixels. Also map.tileHeight
map.widthInPixels;      // Also map.heightInPixels
map.orientation;        // a Phaser.Tilemaps.Orientation constant
map.properties;         // the map's custom properties, as saved by Tiled
map.tilesets;           // Tileset[]
map.layers;             // LayerData[], one for each tile layer
map.objects;            // ObjectLayer[]
map.images;             // the image layers of a Tiled map

map.getTileLayerNames();    // Also getObjectLayerNames() and getImageLayerNames()
```

## Tilesets

A Tileset is an image with the tiles laid out on a grid. `addTilesetImage` joins a loaded image to a tileset of the map and returns the `Tileset`.

```js
const tileset = map.addTilesetImage(tilesetName, key);
// map.addTilesetImage(tilesetName, key, tileWidth, tileHeight, tileMargin, tileSpacing, gid, tileOffset)
```

- `tilesetName`: the name the tileset has in Tiled, which is not the file name. If the map has no tileset of that name, the method returns `null` and logs the tilesets the map does have.
- `key`: the key of the image. If you leave it out, the tileset name is used as the key.
- `tileWidth`, `tileHeight`, `tileMargin`, `tileSpacing`: a Tiled map has these already, so pass them only to change them. The margin is the gap around the edge of the image, and the spacing is the gap between tiles. `map.addTilesetImage('terrain', 'tiles', 32, 32, 1, 2)` is for tiles of 32 by 32 pixels, with a margin of 1 pixel and 2 pixels between them.

A map can have several tilesets. Add each one, and give a layer the ones it uses.

```js
const terrain = map.addTilesetImage('terrain', 'terrain-tiles');
const props = map.addTilesetImage('props', 'prop-tiles');

const layer = map.createLayer('Ground', [ terrain, props ]);
```

On a map which didn't come from Tiled, `addTilesetImage` makes a new tileset. The first one starts at index 0. Pass `gid` to say where the next one starts.

```js
const map = this.make.tilemap({ tileWidth: 32, tileHeight: 32, width: 40, height: 30 });

const terrain = map.addTilesetImage('terrain', 'terrain-tiles');
const props = map.addTilesetImage('props', 'prop-tiles', 32, 32, 0, 0, terrain.total);
```

A Tileset uses the whole of its image, laid out as a grid. It can't use the frames of a texture atlas.

### Image collections

Tiled's "Collection of Images" tilesets are read. Each image becomes a Tileset of one tile, named by the path of the image as it is written in the JSON file.

```js
const tree = map.addTilesetImage('../img/tree.png', 'tree');
const layer = map.createLayer('Props', [ tileset, tree ]);
```

### Read a tileset

```js
const tileset = map.getTileset('terrain');

tileset.firstgid;      // the index of its first tile
tileset.total;         // how many tiles it has

tileset.containsTileIndex(12);
tileset.getTileProperties(12);       // the custom properties of a tile
tileset.getTileData(12);             // its animation, type and collision shapes
tileset.getTileCollisionGroup(12);   // the shapes from Tiled's collision editor
```

These methods take a tile index of the map, which is not the ID of the tile in Tiled. See [Tiles](#tiles).

## Layers

`createLayer` makes the Game Object for one tile layer of the map and adds it to the Scene.

```js
const layer = map.createLayer(layerID, tileset);
// map.createLayer(layerID, tileset, x, y, gpu)
```

- `layerID`: the name of the layer in Tiled, or its index. If there is no such layer, the method returns `null` and logs the layer names the map does have.
- `tileset`: a Tileset, the name of one, or an array of either.
- `x`, `y`: where to put the layer. They default to the layer's offset in Tiled.
- `gpu`: `true` makes a [TilemapGPULayer](#tilemapgpulayer).

Each layer of the map can be created once. A second call for the same layer returns `null`.

There are two layer classes. Both extend `TilemapLayerBase`, which has the tile methods, so they are used in the same way.

| Class | Made by | What it is for |
| --- | --- | --- |
| `Phaser.Tilemaps.TilemapLayer` | `createLayer`, `createBlankLayer` | The layer for most maps. It works in WebGL and Canvas, with every map orientation and with several tilesets. It draws only the tiles a camera can see, and a change to a tile shows at once. |
| `Phaser.Tilemaps.TilemapGPULayer` | `createLayer` with `gpu` set to `true` | A layer drawn by a shader, as one quad. It needs WebGL, an orthogonal map and one tileset. Its cost depends on the area of the screen it covers, not on how many tiles are in view. |

`createStaticLayer` and `createDynamicLayer` no longer exist. Use `createLayer`.

A layer is a Game Object, so it has a position, depth, alpha, scale, scroll factor and visibility. Layers are drawn in the order you create them. In WebGL, `layer.setLighting(true)` lights a layer with the [lights](gameobjects/light.md) of the Scene.

```js
const background = map.createLayer('Background', tileset).setScrollFactor(0.5);
const ground = map.createLayer('Ground', tileset);
const foreground = map.createLayer('Foreground', tileset).setDepth(10);

this.player.setDepth(5);
```

### Blank layers

`createBlankLayer` adds an empty layer to a map, to fill from code. It makes a `TilemapLayer`.

```js
const map = this.make.tilemap({ tileWidth: 32, tileHeight: 32, width: 64, height: 24 });
const tileset = map.addTilesetImage('tiles');

const layer = map.createBlankLayer('world', tileset);
// map.createBlankLayer(name, tileset, x, y, width, height, tileWidth, tileHeight)

layer.fill(1, 0, 23, 64, 1);    // a floor of tile 1 along the bottom row
```

The layer is the size of the map unless you pass `width` and `height`, in tiles. The name must not be used by another layer of the map.

The tiles of a `TilemapLayer` are drawn left to right, top to bottom, unless the Tiled map has another render order. When tiles overlap their neighbors, such as tiles taller than the grid, you can change the order with `layer.setRenderOrder`, which takes `'right-down'`, `'left-down'`, `'right-up'` or `'left-up'`.

### Remove a layer or a map

```js
layer.destroy();            // destroys the layer, and takes its data out of the map
layer.destroy(false);       // destroys the layer, and keeps its data, so createLayer can make it again
map.removeAllLayers();      // destroys every layer, and empties the map of layer data
map.destroy();              // destroys the map and its layers
```

### Methods on the Tilemap

Every tile method of a layer is also on the Tilemap, with one more argument at the end which says which layer to use. Without it, the method uses the map's current layer, which is the last one you created, or the one you chose with `map.setLayer`.

```js
layer.putTileAt(5, 10, 4);

// The same, through the map: tile, tileX, tileY, recalculateFaces, layer
map.putTileAt(5, 10, 4, true, 'Ground');
```

Call the methods on the layer where you can. It is shorter, and you can't act on the wrong layer.

## TilemapGPULayer

A `TilemapGPULayer` draws the whole layer with one shader, so the number of tiles on screen makes no difference to its speed. Pass `true` as the fifth argument of `createLayer`.

```js
const gpu = (this.renderer.type === Phaser.WEBGL);

const ground = map.createLayer('Ground', tileset, 0, 0, gpu);
```

It needs WebGL and can't be made under the Canvas renderer. As `Phaser.AUTO` can fall back to Canvas, test the renderer as above, and you get a `TilemapLayer` there.

What it supports:

- One tileset, with one image. If you pass an array, it uses the first.
- Orthogonal maps only, of up to 4096 by 4096 tiles.
- Flipped tiles and animated tiles.
- Tiles rotated by 90, 180 or 270 degrees, since Phaser 4.3. Other angles are rounded to the nearest of these, and a tile which isn't square is stretched to fit its cell when turned by 90 or 270 degrees.
- Layer alpha. The tint, alpha and visibility of single tiles are ignored.
- Reading tiles and collision, as on a `TilemapLayer`.

If the tileset image uses linear filtering, the layer blends smoothly from one tile to the next, with no seams. With nearest filtering, as when `pixelArt` is set in the game config, it draws sharp pixels.

A change to a tile doesn't show until you rebuild the layer's data:

```js
ground.putTileAt(12, 5, 8);
ground.removeTileAt(6, 8);

ground.generateLayerDataTexture();
```

## Tiles

Each cell of a layer holds a `Tile`. A Tile is a small data object, not a Game Object.

```js
const tile = layer.getTileAt(4, 2);

tile.index;         // the tile it shows. -1 is an empty cell
tile.x;             // its position in tiles. Also tile.y
tile.pixelX;        // its position in pixels, from the top left of the layer. Also tile.pixelY
tile.width;         // in pixels. Also tile.height
tile.properties;    // its custom properties
tile.tileset;       // the Tileset its index belongs to
tile.tilemapLayer;  // the layer it is in

// In world coordinates, with the layer's position and scale applied
tile.getLeft();     // Also getRight(), getTop() and getBottom()
tile.getCenterX();  // Also getCenterY()
tile.getBounds();   // a Phaser.Geom.Rectangle
```

> **Note**
>
> In a Tiled map, a tile's `index` is not the ID shown in Tiled's tileset editor. It is that ID plus the `firstgid` of its tileset, which is 1 for the first tileset of a map. Tile 0 in Tiled has an index of 1. Read `firstgid` from `tileset.firstgid`.

### Get tiles

```js
layer.getTileAt(tileX, tileY);            // a Tile, by tile position
layer.getTileAtWorldXY(worldX, worldY);   // a Tile, by a position in the world

layer.hasTileAt(tileX, tileY);            // true if the cell isn't empty
layer.hasTileAtWorldXY(worldX, worldY);
```

Both `getTileAt` methods return `null` for an empty cell and for a position outside the layer, so check the result before you use it. Pass `true` as the third argument to get the Tile of an empty cell, with its index of -1.

A region of tiles, as an array:

```js
// A rectangle of the layer, in tiles. With no arguments, the whole layer
layer.getTilesWithin(tileX, tileY, width, height);

// A rectangle of the world, in pixels
layer.getTilesWithinWorldXY(worldX, worldY, width, height);

// Only some of them
const solid = layer.getTilesWithin(0, 0, 20, 15, { isNotEmpty: true, isColliding: true });
```

The filtering options are `isNotEmpty`, `isColliding` and `hasInterestingFace`. An interesting face is a colliding edge with no colliding tile beside it.

### Tiles inside a shape

`getTilesWithinShape` returns the tiles which a `Circle`, `Rectangle`, `Triangle` or `Line` touches. The shape is in world coordinates.

```js
const blast = new Phaser.Geom.Circle(this.player.x, this.player.y, 96);

layer.getTilesWithinShape(blast, { isNotEmpty: true }).forEach((tile) => {
    layer.removeTileAt(tile.x, tile.y);
});
```

It works on orthogonal layers and, since Phaser 4.3, on isometric layers, where it tests the diamond of each tile. On hexagonal and staggered layers it logs a warning and returns an empty array.

### Search

```js
// The first tile with this index. skip passes over that many matches, reverse starts from the end
const first = layer.findByIndex(findIndex, skip, reverse);

// The first tile the callback returns true for, then every such tile
const exit = layer.findTile(tile => tile.properties.exit);
const breakable = layer.filterTiles(tile => tile.properties.breakable);

// Run a callback on every tile
layer.forEachTile(tile => tile.setAlpha(0.5));
```

`findTile`, `filterTiles` and `forEachTile` can be limited to a region and filtered: `(callback, context, tileX, tileY, width, height, filteringOptions)`.

### Put and remove tiles

```js
layer.putTileAt(index, tileX, tileY);
layer.putTileAtWorldXY(index, worldX, worldY);

layer.removeTileAt(tileX, tileY);
layer.removeTileAtWorldXY(worldX, worldY);
```

- `putTileAt` returns the Tile in that cell, or `null` if the position is outside the layer. The index must belong to one of the map's tilesets.
- `putTileAt` changes the index of the Tile which is already in the cell. The Tile keeps its `properties`, so set them yourself if you use them.
- Pass a Tile in place of an index to copy that Tile, with its properties, flips, rotation, alpha and tint.
- `removeTileAt` leaves `null` in the cell. Pass `false` as the third argument to leave a Tile with an index of -1.

```js
const tile = layer.putTileAt(12, 5, 8);

if (tile) {
    tile.properties = { ...tile.tileset.getTileProperties(12) };
}
```

Several at once, from a row or a grid of indexes:

```js
layer.putTilesAt([
    [ 10, 11, 12 ],
    [ 20, 21, 22 ]
], tileX, tileY);
```

### Change a region

Each of these works on a rectangle given in tiles. Leave the rectangle out to change the whole layer.

```js
layer.fill(index, tileX, tileY, width, height);

// A random index from the array for each tile. An index listed twice is twice as likely
layer.randomize(tileX, tileY, width, height, [ 5, 5, 5, 6, 7 ]);

// The same, with weights
layer.weightedRandomize([
    { index: 5, weight: 6 },
    { index: [ 6, 7 ], weight: 1 }
], tileX, tileY, width, height);

layer.replaceByIndex(findIndex, newIndex, tileX, tileY, width, height);
layer.swapByIndex(indexA, indexB, tileX, tileY, width, height);
layer.shuffle(tileX, tileY, width, height);

// Copy a rectangle of tiles to another place in the layer
layer.copy(srcTileX, srcTileY, width, height, destTileX, destTileY);
```

These change Tiles which exist, so they skip cells which are `null`.

`fill` makes its tiles collide if their index was set to collide by `setCollision` or `setCollisionBetween`. It then updates the collision faces of the tiles around the region as well, unless you pass `false` as its sixth argument, `recalculateFaces`. `randomize`, `weightedRandomize`, `replaceByIndex`, `swapByIndex` and `shuffle` change indexes only, and leave each Tile's collision as it was, so set collision after you use them. See [Collision](#collision).

### How a tile looks

On a `TilemapLayer`, each Tile can be flipped, turned, faded, hidden and tinted. The tint needs WebGL.

```js
tile.flipX = true;
tile.flipY = true;
tile.rotation = Math.PI / 2;    // radians
tile.alpha = 0.5;
tile.visible = false;

tile.tint = 0xff0000;
tile.tintMode = Phaser.TintModes.FILL;
tile.tint2 = 0x0000ff;          // the second color of the two-color tint modes

// The layer can tint a region of tiles, or all of them
layer.setTint(0xff8800);                    // every tile
layer.setTint(0xff8800, 0, 0, 10, 5);       // tileX, tileY, width, height
layer.setTint();                            // clears it
layer.setTintMode(Phaser.TintModes.ADD);    // and setTint2, in the same way
```

A tile which is flipped or rotated in Tiled keeps that when the map is loaded, as its `rotation` and `flipX`.

## Tile properties

Custom properties given to a tile in Tiled's tileset editor are copied to the `properties` object of every Tile which shows it.

```js
const tile = layer.getTileAtWorldXY(this.player.x, this.player.y);

if (tile && tile.properties.water) {
    this.player.setTint(0x6699ff);
}
```

`tile.getTileData()` returns the rest of what Tiled saved for the tile, such as its type and its animation. `tile.getCollisionGroup()` returns the shapes drawn on it in Tiled's collision editor.

## Animated tiles

A tile which was given an animation in Tiled's tile animation editor plays it when the map is drawn. There is nothing to call. Both layer classes animate tiles, under WebGL. The Canvas renderer draws the tile without animating it.

Only the picture changes. The Tile keeps its index, its properties and its collision through every frame.

The animation runs from a timer on the layer:

```js
layer.setTimerPaused(true);     // stop the tile animations of this layer
layer.setTimerPaused(false);
layer.resetTimer();             // start them again from the first frame
```

## World and tile coordinates

A layer converts between world positions, in pixels, and tile positions. It takes its own position, scale and scroll factor into account.

```js
const tileXY = layer.worldToTileXY(worldX, worldY);     // a Vector2
const worldXY = layer.tileToWorldXY(tileX, tileY);      // a Vector2: the top left of the tile

// One axis at a time: worldToTileX, worldToTileY, tileToWorldX and tileToWorldY
const tileX = layer.worldToTileX(worldX);
```

- `worldToTileXY(worldX, worldY, snapToFloor, point, camera)`: the result is rounded down to a whole tile. Pass `false` as `snapToFloor` to keep the fraction.
- Pass your own `Phaser.Math.Vector2` as `point` and it is filled in and returned, so no new one is made.
- The four methods for a single axis work on orthogonal maps. On other maps, use `worldToTileXY` and `tileToWorldXY`.

This draws a box around the tile under the pointer:

```js
const marker = this.add.graphics();

marker.lineStyle(2, 0xffffff);
marker.strokeRect(0, 0, map.tileWidth, map.tileHeight);

this.input.on('pointermove', (pointer) => {
    const tileXY = layer.worldToTileXY(pointer.worldX, pointer.worldY);
    const worldXY = layer.tileToWorldXY(tileXY.x, tileXY.y);

    marker.setPosition(worldXY.x, worldXY.y);
});
```

For the middle of a tile, use `tile.getCenterX()` and `tile.getCenterY()`.

`layer.getTileCorners(tileX, tileY)` returns the corners of a tile as an array of Vector2s, in world coordinates. It works on orthogonal and hexagonal maps.

## Collision

Collision has two steps. First mark which tiles collide. Then give the layer to the physics system.

### Mark the tiles which collide

```js
// Tiles with a custom property of this value
layer.setCollisionByProperty({ collides: true });

// By index
layer.setCollision(5);
layer.setCollision([ 1, 2, 3 ]);
layer.setCollisionBetween(1, 50);           // 1 to 50, including both

// Every tile in the layer, apart from these indexes
layer.setCollisionByExclusion([ -1, 14 ]);

// Tiles which have shapes in Tiled's collision editor
layer.setCollisionFromCollisionGroup();
```

Each takes `false` as its next argument to turn collision off again, as in `layer.setCollision(5, false)`.

`setCollision` and `setCollisionBetween` remember their indexes, so a tile you place later with `putTileAt` or `fill` collides if its index is one of them. `setCollisionByExclusion` remembers the indexes which were in the layer when you called it. `setCollisionByProperty` and `setCollisionFromCollisionGroup` mark only the tiles in the layer when you call them. For a tile you place later, set it yourself:

```js
const tile = layer.putTileAt(12, 5, 8);

tile.setCollision(true);
```

A single Tile can collide on some sides only. The arguments are left, right, up and down.

```js
// A platform you can jump up through and land on
tile.setCollision(false, false, true, false);

tile.resetCollision();      // no collision on any side
```

### Arcade Physics

Add a collider between a Sprite, or a Group, and the layer.

```js
layer.setCollisionByProperty({ collides: true });

this.physics.add.collider(this.player, layer);
this.physics.add.collider(this.enemies, layer);
```

A collider can have a callback. It is given the Sprite and the Tile.

```js
this.physics.add.collider(this.player, layer, (player, tile) => {
    if (tile.properties.spikes) {
        this.scene.restart();
    }
});
```

An overlap tests every tile under the body, including empty tiles and tiles which don't collide, so check the tile in the callback.

```js
this.physics.add.overlap(this.player, layer, (player, tile) => {
    if (tile.index !== -1 && tile.properties.ladder) {
        this.onLadder = true;
    }
});
```

Arcade Physics treats each tile as a rectangle the size of the tile, so tile collision is correct on orthogonal maps only.

See [Arcade Physics](physics/arcade.md) for bodies and colliders.

### Tile callbacks

A callback can be set for a tile index, for a region of the layer, or for one Tile. It runs when a body meets the tile, and is given the Sprite and the Tile.

A collider or an overlap between the body and the layer must exist for it to run. With a collider, it runs for the tiles which collide. With an overlap, it runs for every tile.

```js
this.physics.add.overlap(this.player, layer);

// Every tile with index 26, such as a coin
layer.setTileIndexCallback(26, (sprite, tile) => {
    layer.removeTileAt(tile.x, tile.y);
    this.score += 10;

    return true;
}, this);

// Every tile in a rectangle of the layer: tileX, tileY, width, height
layer.setTileLocationCallback(40, 10, 2, 3, (sprite, tile) => {
    this.levelComplete();
}, this);

// One Tile
tile.setCollisionCallback((sprite, tile) => {
    this.openDoor(tile);
}, this);
```

If the callback returns `true`, the body is not separated from that tile, so it passes through. Return nothing, or `false`, for the usual collision.

Pass `null` as the callback to remove it.

### Matter Physics

Matter needs a body for each tile. Mark the tiles which collide, then convert the layer. Each colliding tile gets a static body.

```js
layer.setCollisionByProperty({ collides: true });

this.matter.world.convertTilemapLayer(layer);
this.matter.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
```

A tile with shapes from Tiled's collision editor gets a body of those shapes. Rectangles and polygons are used as they are, and an ellipse becomes a circle. Any other tile gets a rectangle. A tile which is flipped or rotated has its body flipped and rotated to match.

The body of a tile is at `tile.physics.matterBody`, which is a `Phaser.Physics.Matter.TileBody`.

`convertTilemapLayer` makes the bodies once. For a tile you place later, make its body, and destroy the body of a tile you remove:

```js
const placed = layer.putTileAt(12, 5, 8);

this.matter.add.tileBody(placed);

const old = layer.getTileAt(6, 8);

old.physics.matterBody.destroy();
layer.removeTileAt(6, 8);
```

See [Matter Physics](physics/matter.md).

### See the collision

`renderDebug` draws the tiles of a layer onto a Graphics object, with the colliding tiles and their faces in other colors. It draws once, so clear the Graphics and call it again after the map changes. It is for orthogonal maps.

```js
const debug = this.add.graphics().setDepth(100);

layer.renderDebug(debug, {
    tileColor: null,                                              // don't draw the other tiles
    collidingTileColor: new Phaser.Display.Color(243, 134, 48, 200),
    faceColor: new Phaser.Display.Color(40, 39, 37, 255)
});
```

## Object layers

An object layer in Tiled holds shapes, points and tile objects which are placed freely, not on the grid. Use one to mark where the player starts, and where enemies, pickups and triggers go.

### Game Objects from objects

`createFromObjects` makes a Game Object for each object of a layer and returns them in an array.

```js
const coins = map.createFromObjects('Items', {
    name: 'coin',
    key: 'coin',
    classType: Phaser.Physics.Arcade.Sprite
});

const coinGroup = this.physics.add.staticGroup(coins);

this.physics.add.overlap(this.player, coinGroup, (player, coin) => {
    coin.disableBody(true, true);
});
```

The config says which objects to use and what to make from them:

- `id`, `gid`, `name`, `type`: use one of these to pick objects. With none, every object in the layer is used.
- `classType`: the class to make. The default is `Phaser.GameObjects.Sprite`. It is created with the Scene as its only argument, then given its position and texture.
- `key`, `frame`: the texture to give each Game Object.
- `container`: a Container or Layer to add them to. Otherwise they go in the Scene.
- `scene`: the Scene to make them in. The default is the map's Scene.
- `ignoreTileset`: `true` stops a tile object taking its texture and properties from its tile.
- `sortByY`: `true` sorts the objects by their y position first, so lower objects are drawn over higher ones.

Pass an array of configs to make several kinds of Game Object in one call.

```js
const things = map.createFromObjects('Items', [
    { name: 'coin', key: 'coin' },
    { name: 'gem', key: 'gems', frame: 2 },
    { type: 'enemy', classType: Enemy }
]);
```

Each Game Object takes the name, position, size, rotation, flip and visibility of its object. A custom property of the object is set on the Game Object if it has a property of that name, such as `alpha`. Any other is stored in its Data Manager, so read it with `gameObject.getData('hp')`.

A tile object, which is a tile placed on an object layer, takes its texture from its tileset when you give no `key`. Its frame is the number of the tile within the tileset, so this only works if the tileset image was loaded with `this.load.spritesheet`.

### Read the objects

You can read the objects of a layer and place things yourself.

```js
// The first object the callback returns true for
const spawn = map.findObject('Items', obj => obj.name === 'spawn');

this.player.setPosition(spawn.x, spawn.y);

// Every object the callback returns true for
const triggers = map.filterObjects('Triggers', obj => obj.rectangle);

triggers.forEach((obj) => {
    const zone = this.add.zone(obj.x, obj.y, obj.width, obj.height).setOrigin(0, 0);

    this.physics.add.existing(zone, true);
});

// All of them
const objects = map.getObjectLayer('Items').objects;
```

Each object has `id`, `name`, `type`, `x`, `y`, `width`, `height`, `rotation` (in degrees) and `visible`. One of these says what shape it is: `rectangle`, `ellipse`, `point`, `polygon`, `polyline` or `text`. A polygon or polyline is an array of `{ x, y }` points. A tile object has a `gid`, which is its tile index.

The `properties` of an object are as Tiled saved them, an array of `{ name, type, value }`:

```js
const door = map.findObject('Items', obj => obj.name === 'door');
const target = door.properties.find(prop => prop.name === 'target').value;
```

## Sprites from tiles

`createFromTiles` makes a Sprite at every tile with a given index, and can replace those tiles. Use it for tiles which should be Game Objects in play, such as coins drawn on a tile layer.

```js
// A Sprite for every tile with index 26, and the tiles removed
const coins = layer.createFromTiles(26, -1, { key: 'coin' });
```

- The first argument is an index, or an array of them.
- The second is the index to change those tiles to. `-1` empties them. `null`, or no value, leaves them as they are.
- The third is a config for `this.make.sprite`. Each Sprite is centered on its tile, and takes the tile's rotation, flip, alpha, visibility and tint.

Add `useSpriteSheet: true` to the config to give each Sprite the picture of its tile. For this, the tileset image must have been loaded with `this.load.spritesheet`.

## Image layers

The image layers of a Tiled map are read into `map.images`, and not drawn. Each has a `name`, `image` (the file path saved by Tiled), `x`, `y`, `alpha`, `visible` and `properties`. Load the image yourself and add it.

```js
const sky = map.images.find(image => image.name === 'Sky');

this.add.image(sky.x, sky.y, 'sky')
    .setOrigin(0, 0)
    .setAlpha(sky.alpha)
    .setVisible(sky.visible)
    .setDepth(-1);
```

## Isometric, hexagonal and staggered maps

Phaser reads the orientation from the Tiled map, and a `TilemapLayer` draws it. You load the map and create its layers in the same way as an orthogonal one.

```js
const map = this.make.tilemap({ key: 'iso-level' });
const tileset = map.addTilesetImage('iso-tiles', 'tiles');
const layer = map.createLayer('Ground', tileset);

if (map.orientation === Phaser.Tilemaps.Orientation.ISOMETRIC) {
    // ORTHOGONAL, ISOMETRIC, STAGGERED or HEXAGONAL
}
```

On an isometric map, tile (0, 0) is drawn at the position of the layer, and the map spreads out to the left and right below it. Give `createLayer` an `x`, or scroll the camera, to bring the left half into view.

Use the layer's `worldToTileXY`, `tileToWorldXY` and `getTileAtWorldXY` to convert positions. They use the map's orientation. On these maps, pass `true` as `snapToFloor` to get a whole tile:

```js
this.input.on('pointerdown', (pointer) => {
    const tileXY = layer.worldToTileXY(pointer.worldX, pointer.worldY, true);
    const tile = layer.getTileAt(tileXY.x, tileXY.y);
});
```

On an isometric map there are two places a tile can be picked from. Its top face is the diamond at the top of its image. Its base is the diamond one tile height lower, which is where a tile drawn as a tall block stands. `worldToTileXY` and `getTileAtWorldXY` go by the base. `getIsoTileAtWorldXY` goes by the top face, so use it for flat tiles. Pass `false` as its third argument and it goes by the base as well.

```js
this.input.on('pointerdown', (pointer) => {
    const tile = layer.getIsoTileAtWorldXY(pointer.worldX, pointer.worldY);
});
```

What each kind of map supports:

- Isometric: `getTilesWithinShape`, since Phaser 4.3. `createFromObjects` places objects where Tiled shows them.
- Hexagonal: both stagger axes, and `getTileCorners`. The length of a hexagon's side is at `map.hexSideLength`.
- Staggered: each row is drawn half a tile lower than the last, and every odd row half a tile to the right. This is Stagger Axis Y with Stagger Index Odd in Tiled.

None of the three can use a `TilemapGPULayer`, Arcade Physics tile collision or `renderDebug`.

## Culling

A `TilemapLayer` draws only the tiles inside the camera's view, with one more tile around the edge. You can widen that edge, or turn culling off.

```js
layer.setCullPadding(2, 2);     // tiles to add around the view, across and down
layer.setSkipCull(true);        // draw every tile

layer.tilesDrawn;               // tiles drawn in the last frame
layer.tilesTotal;               // tiles in the layer
```

Widen the padding when tiles are larger than the map's grid, or when the camera is rotated, if tiles vanish at the edge of the screen. An orthogonal layer with a scroll factor other than 1 is not culled.

A `TilemapGPULayer` has no culling, and doesn't need it.

## Tutorials

- [Tilemap First-Person Dungeon](https://phaser.io/tutorials/world3d/tilemap-dungeon): makes a Tilemap from a 2D array, and uses `getTileAt` to stop the player walking through walls
- [High-Resolution Multi-Room Dungeon](https://phaser.io/tutorials/world3d/high-resolution-dungeon): builds a Tilemap from a level written as text, and uses it for collision, doors and a minimap
- [Introducing World3D](https://phaser.io/tutorials/world3d/introducing-world3d): sets up a Tilemap from an array with `addTilesetImage`, with a margin and spacing
- [Procedural Dungeon Generation](https://phaser.io/tutorials/game-mechanics/procedural-generation): carves rooms and corridors into a grid of tile indexes, ready to pass to `this.make.tilemap`
- [Isometric View](https://phaser.io/tutorials/game-mechanics/isometric-view): the math of an isometric grid, written by hand: grid to screen, picking a tile under the pointer, and depth sorting
- [Grid & Tile Movement](https://phaser.io/tutorials/game-mechanics/grid-tile-movement): moves a character from one cell of a grid to the next with tweens
