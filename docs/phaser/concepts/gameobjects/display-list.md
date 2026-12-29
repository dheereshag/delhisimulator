# Display List

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/display-list) · [Guide](../../README.md)

Phaser uses a Display List to manage the order in which Game Objects are rendered. Every Scene has its own Display List. When you add a Game Object to a Scene, it is added to the end of the Display List. The list is rendered from start to end, so a Game Object added later is drawn on top of those added before it.

The Display List doesn't position Game Objects in the world. It only holds them, and sets the order they are drawn in.

You can change the position of a Game Object within the Display List with methods such as `sendToBack`, `moveDown`, `bringToTop` and `moveUp`. The order also decides which Game Object gets an input event first, as objects "on the top" get input priority.

The Display List is flat: a Game Object can't be the child of a Sprite or an Image. The Game Objects which hold children are the [Container](../gameobjects.md#parent-containers), the [Layer](layer.md), and the Stencil and CustomContext, which are kinds of Container. A Game Object inside a Container or a Layer is not on the Display List of the Scene. Its parent draws it.

## Accessing the Display List in a Scene

Each Scene has a property called `children`, which is a reference to that Scene's Display List. This `children` property allows you to change each game object's rendering order.

```js
const displayList = this.children;
```

- `this` : Refers to the current scene.
- `children` : Represents the Display List object of the scene.

## Display List methods

Whenever you create a game object (e.g., sprites, images, text) with `this.add`, Phaser adds it to the scene's Display List. You can also add objects to the Display List yourself. Objects added later are rendered above those added earlier, unless you change their depth or move them with the Display List methods.

### Adding Game Objects to the Display List

- Create a new Game Object and add it using the Scene Game Object Factory.

  ```js
  const player = this.add.sprite(400, 300, 'player');
  ```

- Adding an existing Game Object

  ```js
  const player = new Phaser.GameObjects.Sprite(this, x, y, 'player');
  player.addToDisplayList();
  ```

  Or

  ```js
  const player = new Phaser.GameObjects.Sprite(this, x, y, 'player');
  this.children.add(player);
  ```

  - `this` : Refers to the current Scene

### Removing Game Objects from the Display List

- Use `destroy()` to remove a Game Object from your game if you don't ever plan to use it again. `destroy()` also removes it from the Display List, the Update List, input and physics. As long as no reference to the Game Object exists within your own code it should become free for garbage collection by the browser.

  ```js
  const player = this.add.sprite(400, 300, 'player');
  player.destroy();
  ```

- Removing an existing Game Object from the Scene's Display List. It still exists, and you can add it again later.

  ```js
  const player = this.add.sprite(400, 300, 'player');
  player.removeFromDisplayList();
  ```

  Or

  ```js
  const player = this.add.sprite(400, 300, 'player');
  this.children.remove(player);
  ```

All Game Objects on the Display List are destroyed when the Scene shuts down.

### Sorting Game Objects

- Move a Game Object to the top of the Display List.

  ```js
  this.children.bringToTop(gameObject); // gameObject renders above all other objects
  ```

- Move a Game Object to the bottom of the Display List.

  ```js
  this.children.sendToBack(gameObject); // gameObject renders below all other objects
  ```

- Sorting by Depth

  By default Game Objects are created with a depth of 0. A Game Object with a higher depth value will always render in front of one with a lower value. Game Objects with the same depth are rendered in the order of the list.

  - Get Game Object depth

    ```js
    const depth = gameObject.depth; // Returns the depth of this Game Object within the Scene.
    ```

  - Set Game Object depth

    ```js
    gameObject.setDepth(depth);
    ```

  - Example

    ```js
    player.setDepth(2); // Set a higher depth for the player to render above other objects
    background.setDepth(0); // Set a lower depth for the background
    ```

  You don't need to sort the list yourself. When a depth changes, or a Game Object is added or removed, the Display List queues a sort, and runs it once before the Scene is next rendered.

- Moving Game Objects up or down

  - Move a Game Object up one position

    ```js
    this.children.moveUp(gameObject);
    ```

  - Move a Game Object down one position

    ```js
    this.children.moveDown(gameObject);
    ```

- Moving a Game Object next to another

  ```js
  this.children.moveAbove(gameObject1, gameObject2); // Move gameObject1 above gameObject2
  this.children.moveBelow(gameObject1, gameObject2); // Move gameObject1 below gameObject2
  this.children.swap(gameObject1, gameObject2);
  ```

- Moving a Game Object with its own methods

  A Game Object can move itself within the list that holds it:

  ```js
  gameObject.setToTop();
  gameObject.setToBack();
  gameObject.setAbove(otherGameObject);
  gameObject.setBelow(otherGameObject);
  ```

Moving a Game Object in the list only changes its order among Game Objects of the same depth. The depth sort keeps the list order for those, and places a higher depth above a lower one.

### Retrieving a Game Object from the Display List

```js
const gameObject = this.children.getAt(index);
```

- `index` : The position of the game object in the Display List (starting at 0).

Example:

```js
const firstObject = this.children.getAt(0); // Retrieves the first object in the Display List
```

- Get a Game Object by its name

  ```js
  const player = this.children.getByName('player');
  ```

- Get all of the Game Objects, or those with a property set to a value

  ```js
  const all = this.children.getChildren();
  const visible = this.children.getAll('visible', true);
  ```

- Get the number of Game Objects, and the index of one

  ```js
  const total = this.children.length;
  const index = this.children.getIndex(gameObject);
  ```

- Call a function for each Game Object

  ```js
  this.children.each((gameObject) => {
      // ...
  });
  ```

## Tutorials

- [Isometric View](https://phaser.io/tutorials/game-mechanics/isometric-view): blocks, pickups and a player sorted by depth, so each one hides what is behind it
- [Destructible Secret Areas](https://phaser.io/tutorials/game-mechanics/secret-areas): a dark rectangle at a higher depth which hides a room until its wall is broken
- [Hand Management](https://phaser.io/tutorials/game-mechanics/hand-management): a hand of cards where the card under the pointer is raised with `setDepth`
