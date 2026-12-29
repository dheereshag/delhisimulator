# Container

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/container) · [Guide](../../README.md)

A Container, as the name implies, can 'contain' other types of Game Object. When a Game Object is added to a Container, the Container becomes responsible for the rendering of it. By default it will be removed from the Display List and instead added to the Container's own internal list.

The position of the Game Object automatically becomes relative to the position of the Container.

The transform point of a Container is [0, 0] (local space) and that cannot be changed. The children you add to the Container should be positioned with this value in mind. I.e. you should treat [0, 0] as being the _center_ of the Container, and position children positively and negatively around it as required.

When the Container is rendered, all of its children are rendered as well, in the order in which they exist within the Container. The `depth` of a child is ignored. Container children can be reordered using methods such as `moveUp`, `moveDown` and `sendToBack`.

If you modify a transform property of the Container, such as `x` or `rotation`, then it will automatically influence all children as well. The alpha and visibility of the Container apply to its children too.

Containers can include other Containers for deeply nested transforms. A Container can't hold a [Layer](layer.md): `add` throws an error if you try. A Layer can hold a Container.

In WebGL, a Container is masked with the Mask filter, as any other Game Object is, and so are its children. A Container can also be used as the mask. In the Canvas Renderer, a Container can have a Geometry Mask, but its children cannot. See [Create mask](#create-mask).

Containers can be enabled for input. Because they do not have a texture you need to give them a size, or a shape to use as their hit area. Container children can also be enabled for input, independent of the Container.

If input enabling a child you should not set both the origin and a negative scale factor on the child, or the input area will become misaligned.

Containers can be given a physics body for either Arcade Physics or Matter Physics. An Arcade Physics body on a child of a Container works while the Container, and each of its ancestors, is not rotated or scaled. Otherwise put the body on the Container itself:

```javascript
container.setSize(64, 64);

this.physics.add.existing(container);
```

Containers have a cost. The transform of each child is combined with that of the Container every frame, and the deeper you nest them, the more it costs. This is especially true for input events. You also lose the ability to sort Container children by depth. Don't use one where a [Layer](layer.md) or a [Group](group.md) would do.

## Add container

```javascript
const container = this.add.container(x, y);
// const container = this.add.container(x, y, children); // children: a game object, or an array of game objects
```

## Custom class

- Define class

    ```javascript
    class MyContainer extends Phaser.GameObjects.Container {
        constructor(scene, x, y, children) {
            super(scene, x, y, children);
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

- Create instance

    ```javascript
    const container = new MyContainer(scene, x, y, children);
    ```

## Destroy container

```javascript
container.destroy();
```

Also destroy all children game objects.

## Set properties

Reference [game object](../gameobjects.md), to set position, angle, visible, alpha, etc...

A Container has a single alpha value. It has no tint, no origin to set and no per-corner alpha.

## Set size

```javascript
container.setSize(width, height);
```

Default `width` and `height` is 0. The size doesn't scale or clip the children. It is used for input and for physics bodies, and is centered on the position of the Container.

Get a rectangle which holds all of the children. Children with no bounds, such as Graphics objects, are skipped. It can be slow for a Container with many children, so don't call it every frame:

```javascript
const bounds = container.getBounds();  // a Phaser.Geom.Rectangle
```

## Set scroll factor

```javascript
container.setScrollFactor(x, y);
```

This keeps the Container, and what it draws, in place as the Camera scrolls. Children which take input need the scroll factor too, as their hit tests use their own:

```javascript
const hud = this.add.container(16, 16, [ this.add.text(0, 0, 'Score: 0') ]);

hud.setScrollFactor(0);

hud.each((child) => child.setScrollFactor(0));
```

`container.setScrollFactor(x, y, true)` is meant to set the scroll factor of the children as well. In Phaser 4.3 it misses children whose scroll factor has never been set, so use `each`, as above.

## Hit area

Give the Container a size, and `setInteractive` uses a rectangle of that size, centered on its position:

```javascript
container.setSize(220, 64);

container.setInteractive();
```

Or assign a hit area with a shape of your own, such as a circle:

```javascript
container.setInteractive(new Phaser.Geom.Circle(0, 0, radius), Phaser.Geom.Circle.Contains);
```

A Container with no size and no shape can't be made interactive. `setInteractive` logs a warning.

```javascript
container.disableInteractive();  // disable
```

## Non-exclusive

```javascript
container.setExclusive(false);
```

A Game Object can then be in this Container and in others, or on the Display List, at the same time, and is drawn once for each. A non-exclusive Container doesn't take its children off the Display List, doesn't set their `parentContainer`, and doesn't destroy them when it is destroyed. Input and physics bodies don't work for a child as it is drawn by such a Container.

## Children

### Add child

```javascript
container.add(child);  // child: a game object or an array of game objects
```

```javascript
container.addAt(child, index);
```

A child can be in one Container at a time. Adding it to another moves it.

### Child exists in container

```javascript
const hasChild = container.exists(child);
```

### Get child

```javascript
const children = container.list;  // The array of children. Don't change it directly.
const total = container.length;
```

```javascript
const child = container.getAt(index);
const index = container.getIndex(child);
```

```javascript
const firstChild = container.first;
const nextChild = container.next;
const prevChild = container.previous;
const lastChild = container.last;
```

```javascript
const child = container.getByName(name);
```

```javascript
const child = container.getRandom(startIndex, length);
```

```javascript
const child = container.getFirst(property, value, startIndex, endIndex);
// value: the value to test the property against. Must pass a strict (`===`) comparison check.
```

```javascript
const children = container.getAll(property, value, startIndex, endIndex);
// value: the value to test the property against. Must pass a strict (`===`) comparison check.
```

```javascript
const amount = container.count(property, value, startIndex, endIndex);
// value: the value to test the property against. Must pass a strict (`===`) comparison check.
```

### Sort children

Sort the contents of this Container so the items are in order based on the given property. For example: `sort('alpha')` would sort the elements based on the value of their alpha property.

```javascript
container.sort(property);
```

```javascript
container.sort(property, (childA, childB) => {
    return 0; // 0, 1, -1
});
```

A Container draws its children in list order and ignores their `depth`. To draw them by depth, sort the list each time a depth changes:

```javascript
container.sort('depth');
```

### Remove child

```javascript
container.remove(child);
// container.remove(child, true);  // remove child object and destroy it
```

```javascript
container.removeAt(index);
// container.removeAt(index, true);  // remove child object and destroy it
```

```javascript
container.removeBetween(startIndex, endIndex);
// container.removeBetween(startIndex, endIndex, true);  // remove children objects and destroy them
```

```javascript
container.removeAll();
// container.removeAll(true);  // remove all children objects and destroy them
```

A child removed from the container without being destroyed is put back on the scene's display list.

### Order of child

```javascript
container.moveTo(child, index);
```

```javascript
container.bringToTop(child);
```

```javascript
container.sendToBack(child);
```

```javascript
container.moveUp(child);
```

```javascript
container.moveDown(child);
```

```javascript
container.moveAbove(child1, child2);  // Move child1 above child2
```

```javascript
container.moveBelow(child1, child2);  // Move child1 below child2
```

```javascript
container.swap(child1, child2);
```

```javascript
container.reverse();
```

```javascript
container.shuffle();
```

A child can also move itself:

```javascript
child.setToTop();
child.setToBack();
child.setAbove(otherChild);
child.setBelow(otherChild);
```

### Replace child

```javascript
container.replace(oldChild, newChild);
// container.replace(oldChild, newChild, true);  // destroy oldChild
```

### Set properties

```javascript
container.setAll(property, value, startIndex, endIndex);
```

### For each child

- Iterate current children list

    ```javascript
    container.iterate(callback);
    // container.iterate(callback, context);
    // container.iterate(callback, context, arg0, arg1, ...);
    ```

  - `callback` :

        ```javascript
        function(child, arg0, arg1, ...) {

        }
        ```

- Iterate a copy of current children list

    ```javascript
    container.each(callback);
    // container.each(callback, context);
    // container.each(callback, context, arg0, arg1, ...);
    ```

  - `callback` :

        ```javascript
        function(child, arg0, arg1, ...) {

        }
        ```

### Get world position, rotation, scale

```javascript
const matrix = child.getWorldTransformMatrix();
const x = matrix.tx;
const y = matrix.ty;
const rotation = matrix.rotation;
const scaleX = matrix.scaleX;
const scaleY = matrix.scaleY;
```

Convert a point in the world into the local space of the Container:

```javascript
const local = container.pointToContainer({ x: pointer.worldX, y: pointer.worldY });
```

## Other properties

See [game object](../gameobjects.md)

## Create mask

In WebGL, add a Mask filter to the Container. The mask can be a texture key or another Game Object:

```javascript
const shape = this.make.graphics();

shape.fillStyle(0xffffff).fillCircle(400, 300, 150);

container.enableFilters();

container.filters.external.addMask(shape);
```

The `createBitmapMask` method of earlier versions is gone. In the Canvas Renderer, use `setMask` with a Geometry Mask.

See [mask](../display.md#masks)

## Shader effects

A Container supports [filters](../fx.md), in WebGL only. The children are drawn together, and the filters run on the result, so a glow goes around all of them as one shape.

```javascript
container.enableFilters();

container.filters.external.addGlow(0xffff00);
```

> **Note**
>
> A Container which has not been given a size has no bounds for its filters to fit. Its internal filters are drawn at the size of the Camera, as external filters are.

## Compare with [group object](group.md)

- Container and group objects both have a list of children.
- Container has position, angle, alpha, visible, ...etc, but group does not.
- Container controls properties of children (position, angle, alpha, visible, ...etc), but group won't.
- A game object could be added to many groups, but it only could be added to one container (`exclusive` mode).
- A container draws its children. A group does not: its members stay on the display list.

## Tutorials

- [Ship Customisation & Loadouts](https://phaser.io/tutorials/game-mechanics/customisation): the parts of a ship layered in one Container
- [Hand Management](https://phaser.io/tutorials/game-mechanics/hand-management): cards made of a sprite, a cost badge and labels, which lift and turn as one
- [Deck Building](https://phaser.io/tutorials/game-mechanics/deck-building): a deck Container which is emptied with `removeAll(true)` and filled again
- [Variable Player Powers](https://phaser.io/tutorials/game-mechanics/variable-player-powers): a preview stage whose contents are swapped for each faction
- [Upgrade Shop Between Levels](https://phaser.io/tutorials/game-mechanics/upgrade-shop-between-levels): a shop screen in one Container, shown and hidden with `setVisible`
- [Achievements & Toast Notifications](https://phaser.io/tutorials/game-mechanics/achievements): one toast Container reused for every unlock banner

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
