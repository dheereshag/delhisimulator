# Layer

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/layer) · [Guide](../../README.md)

A Layer is a special type of Game Object that acts as a Display List. You can add any type of Game Object to a Layer, just as you would to a Scene. Layers can be used to visually group together 'layers' of Game Objects:

```js
const spaceman = this.add.sprite(150, 300, 'spaceman');
const bunny = this.add.sprite(400, 300, 'bunny');
const elephant = this.add.sprite(650, 300, 'elephant');

const layer = this.add.layer();

layer.add([ spaceman, bunny, elephant ]);
```

The 3 sprites in the example above will now be managed by the Layer they were added to. They are taken off the Display List of the Scene, and the Layer draws them. Therefore, if you then set `layer.setVisible(false)` they would all vanish from the display.

A Layer sorts its children by depth, as the Scene does. Calling the `setDepth` method of a child of a Layer adjusts the depth of that child within the Layer itself, rather than the whole Scene. The Layer can have its depth set as well, which orders it among the other Game Objects of the Scene.

The Layer class also has methods for changing the order of its list, such as `moveUp`, `moveDown`, `sendToBack`, `bringToTop` and so on. These change the order in which children of the same depth are rendered. A child with a higher depth is always drawn above one with a lower depth.

In WebGL, a Layer can have filters, which run on all of its children as one image. This can be far more efficient than adding the filter to each child. See [Shader effects](#shader-effects).

Layers have no position or size within the Scene. This means you cannot enable a Layer for physics or input, or change the position, rotation or scale of a Layer. They also have no scroll factor, texture, tint, origin, crop or bounds.

If you need those kind of features then you should use a Container instead. Containers can be added to Layers, but Layers cannot be added to Containers. A Layer can be added to another Layer.

However, you can set the Alpha, Blend Mode, Depth, Mask and Visible state of a Layer. These settings will impact all children being rendered by the Layer.

A Camera can ignore a Layer, which hides everything in it from that Camera, including what you add to it later. This is a quick way to keep a HUD and the game world on two Cameras:

```js
const ui = this.add.layer();

this.cameras.main.ignore(ui);
```

Since Phaser 4.3, a Layer extends the base Game Object class, so `layer instanceof Phaser.GameObjects.GameObject` is `true`. It still has the list methods shown on this page.

## Add layer

  ```javascript
  const layer = this.add.layer();
  // const layer = this.add.layer(children);
  ```

- `children` : A game object, or an array of game objects, to add to this layer.

## Custom class

```javascript
class MyLayer extends Phaser.GameObjects.Layer {
    constructor(scene, children) {
        super(scene, children);
        // ...
        scene.add.existing(this);
    }
    // ...

    // preUpdate(time, delta) {}
}
```

- `scene.add.existing(gameObject)` : Adds an existing Game Object to this Scene.
  - If the Game Object renders, it will be added to the Display List.
  - If it has a `preUpdate` method, it will be added to the Update List.

Example

```javascript
const layer = new MyLayer(scene, children);
```

## Add child

- Add child

  ```javascript
  layer.add(gameObject);
  // layer.add(gameObjects);
  ```

  - `gameObject` : A game object, or an array of game objects.
- Add child at

  ```javascript
  layer.addAt(gameObject, index);
  ```

- Replace child

  ```javascript
  layer.replace(oldGameObject, newGameObject);
  ```

## Remove child

- Remove child

  ```javascript
  const removed = layer.remove(gameObject);
  ```

- Remove child at

  ```javascript
  const removed = layer.removeAt(index);
  ```

- Remove children between indexes

  ```javascript
  const removed = layer.removeBetween(startIndex, endIndex);
  ```

- Remove all children

  ```javascript
  layer.removeAll();
  ```

Removed game object won't be added to display list of scene, use

```javascript
gameObject.addToDisplayList();
```

to add it back to scene's display list.

## Destroy layer

```javascript
layer.destroy();
```

Also destroys all of its children. A child with `ignoreDestroy` set is removed from the Layer instead.

## Get child

- Get child at

  ```javascript
  const gameObject = layer.getAt(index);
  ```

- Get first child by name

  ```javascript
  const gameObject = layer.getByName(name);
  ```

- Get first child by property

  ```javascript
  const gameObject = layer.getFirst(property, value);
  // const gameObject = layer.getFirst(property, value, startIndex, endIndex);
  ```

- Get random child

  ```javascript
  const gameObject = layer.getRandom();
  // const gameObject = layer.getRandom(startIndex, length);
  ```

- Get all children

  ```javascript
  const gameObjects = layer.getAll();
  ```

- Get index of child

  ```javascript
  const index = layer.getIndex(gameObject);
  ```

- Get child count

  ```javascript
  const count = layer.count(property, value);
  ```

- Get total children count

  ```javascript
  const count = layer.length;
  ```

- Has child

  ```javascript
  const hasChild = layer.exists(gameObject);
  ```

### Iterate

- Get first child (set iterator index to 0)

  ```javascript
  const gameObject = layer.first;
  ```

- Get last child (set iterator index to last)

  ```javascript
  const gameObject = layer.last;
  ```

- Get next child (increase iterator index, until last)

  ```javascript
  const gameObject = layer.next;
  ```

- Get previous child (decrease iterator index, until 0)

  ```javascript
  const gameObject = layer.previous;
  ```

## Move child

- Swap

  ```javascript
  layer.swap(gameObject1, gameObject2);
  ```

- Move to

  ```javascript
  layer.moveTo(gameObject, index);
  ```

- Bring to top

  ```javascript
  layer.bringToTop(gameObject);
  ```

- Send to back

  ```javascript
  layer.sendToBack(gameObject);
  ```

- Move up

  ```javascript
  layer.moveUp(gameObject);
  ```

- Move down

  ```javascript
  layer.moveDown(gameObject);
  ```

- Move child1 above child2

  ```javascript
  layer.moveAbove(child1, child2);
  ```

- Move child1 below child2

  ```javascript
  layer.moveBelow(child1, child2);
  ```

- Sort

  ```javascript
  layer.sort(property);
  ```

  or

  ```javascript
  layer.sort('', (gameObject1, gameObject2) => {
      return 1; // 0, or -1
  });
  ```

- Reverse

  ```javascript
  layer.reverse();
  ```

- Shuffle

  ```javascript
  layer.shuffle();
  ```

> **Note**
>
> A Layer sorts its children by depth before it draws them. These methods only change the order of children which have the same depth.

## For each child

```javascript
layer.each((gameObject) => {

}, scope);
```

## Set property

```javascript
layer.setAll(property, value);
// layer.setAll(property, value, startIndex, endIndex);
```

## Events

`layer.events` is the event emitter of the Scene, the same object as `this.events`. It emits an event each time a game object is added to, or removed from, any display list in the Scene, be that this Layer, another Layer, or the Scene itself.

- On add game object

  ```javascript
  layer.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, (gameObject, scene) => {

      if (gameObject.displayList === layer)
      {
          //  It was added to this Layer
      }

  });
  ```

- On remove game object

  ```javascript
  layer.events.on(Phaser.Scenes.Events.REMOVED_FROM_SCENE, (gameObject, scene) => {

  });
  ```

## Other properties

See [game object](../gameobjects.md)

## Create mask

In WebGL, add a Mask filter to the Layer. The mask can be a texture key or another Game Object:

```javascript
const shape = this.make.graphics();

shape.fillStyle(0xffffff).fillCircle(400, 300, 150);

layer.enableFilters();

layer.filters.external.addMask(shape);
```

The `createBitmapMask` method of earlier versions is gone. In the Canvas Renderer, use `setMask` with a Geometry Mask.

See [mask](../display.md#masks)

## Shader effects

A Layer supports [filters](../fx.md), in WebGL only. The children are drawn together, and the filters run on the result.

```javascript
layer.enableFilters();

layer.filters.external.addBlur();
```

> **Note**
>
> A Layer has no size, so its internal filters are drawn at the size of the Camera, as external filters are.

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
