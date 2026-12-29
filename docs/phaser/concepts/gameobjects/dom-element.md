# Dom Element

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/dom-element) · [Guide](../../README.md)

DOM Element Game Objects are a way to control and manipulate HTML Elements over the top of your game.

In order for DOM Elements to display you have to enable them by adding the following to your game configuration object:

```js
dom: {
  createContainer: true
}
```

You must also have a `parent` container for Phaser. This is specified by the `parent` property in the game config. When these two things are added, Phaser will automatically create a DOM Container div that is positioned over the top of the game canvas. This div is sized to match the canvas, and if the canvas size changes, as a result of settings within the Scale Manager, the dom container is resized accordingly. Without providing a `parent`, the DOM Container _will not_ be created.

> **Warning**
>
> Creating a DOM Element without a DOM Container throws the error `No DOM Container set in game config`.

You can create a DOM Element by either passing in `DOMStrings`, or by passing in a reference to an existing Element that you wish to be placed under the control of Phaser. For example:

```js
this.add.dom(x, y, 'div', 'background-color: lime; width: 220px; height: 100px; font: 48px Arial', 'Phaser');
```

The above code will insert a div element into the DOM Container at the given x/y coordinate. The DOMString in the 4th argument sets the initial CSS style of the div and the final argument is the inner text. In this case, it will create a lime colored div that is 220px by 100px in size with the text Phaser in it, in an Arial font.

You should nearly always, without exception, use explicitly sized HTML Elements, in order to fully control alignment and positioning of the elements next to regular game content.

Rather than specify the CSS and HTML directly you can use the `load.html` File Loader to load it into the cache and then use the `createFromCache` method instead. You can also use `createFromHTML` and various other methods available in this class to help construct your elements.

Once the element has been created you can then control it like you would any other Game Object. You can set its position, scale, rotation, alpha and other properties. It will move as the main Scene Camera moves and be clipped at the edge of the canvas. It's important to remember some limitations of DOM Elements: The obvious one is that they appear above your game canvas. You cannot blend them into the display list, meaning you cannot have a DOM Element, then a Sprite, then another DOM Element behind it.

They also cannot be enabled for input. To do that, you have to use the `addListener` method to add native event listeners directly. The final limitation is to do with cameras. The DOM Container is sized to match the game canvas entirely and clipped accordingly. DOM Elements respect camera scrolling and scrollFactor settings, but if you change the size of the camera so it no longer matches the size of the canvas, they won't be clipped accordingly.

DOM Game Objects can be added to a Phaser Container, however you should only nest them **one level deep**. Any further down the chain and they will ignore all root container properties.

Also, all DOM Elements are inserted into the same DOM Container, regardless of which Scene they are created in.

Note that you should only have DOM Elements in a Scene with a _single_ Camera. If you require multiple cameras, use parallel scenes to achieve this.

You can use DOM Elements to line up native HTML with your Phaser Game Objects. For example, a login form for a multiplayer game on your title screen, a text input box for a high score table, a banner ad from another service, or high resolution text and UI. Remember that this is standard HTML and CSS floating over the top of your game, and treat it accordingly.

## Configuration

- Set `parent` to divId
- Set `dom.createContainer` to `true`.

```javascript
const config = {
    // ...
    parent: divId,
    // fullscreenTarget: divId, // For fullscreen
    dom: {
        createContainer: true,
        // pointerEvents: 'none'
    },
    input: {
        mouse: {
            target: divId
        },
        touch: {
            target: divId
        },
    },
    // ...
}
const game = new Phaser.Game(config);
```

- `dom.pointerEvents` : The CSS `pointer-events` value of the DOM Container. Default `'none'`.
- `input.mouse.target`, `input.touch.target` : The element Phaser listens to for mouse and touch events. The default is the game canvas. See [Interactive with other game objects](#interactive-with-other-game-objects).

The DOM Container is always in front of the canvas. The `dom.behindCanvas` setting was removed in Phaser 4.3, as it was never used.

## Add DOM element object

```javascript
const domElement = this.add.dom(x, y, element, style, innerText);
```

- `element` : One of these. Optional.
  - An existing DOM element.
  - A string which starts with `#`, such as `'#login'`. The element with that id is taken from the page.
  - Any other string is a tag name, such as `'div'`, and a new element of that type is created.
- `style` : Either a DOMString that holds the CSS styles to be applied to the element, or an object the styles will be read from. Optional.
- `innerText` : The text of the element. Optional.

The origin of a DOM Element is its center, `(0.5, 0.5)`.

### Add html string

1. Load html string in preload stage

    ```javascript
    this.load.html(key, url);
    ```

    Reference: [load html](../loader.md#html)
1. Add DOM element object with html string from cache

    ```javascript
    const domElement = this.add.dom(x, y).createFromCache(key);  // elementType = 'div'
    // const domElement = this.add.dom(x, y).createFromCache(key, elementType);
    ```

   - Add DOM element object with html string

    ```javascript
    const domElement = this.add.dom(x, y).createFromHTML(htmlString);  // elementType = 'div'
    // const domElement = this.add.dom(x, y).createFromHTML(htmlString, elementType);
    ```

    - `elementType` : The tag name of the element into which all of the html will be inserted. Defaults to a plain div tag.

### Create element

```javascript
this.add.dom(x, y).createElement(tagName);
// this.add.dom(x, y).createElement(tagName, style, innerText);
```

- `tagName` : A string that specifies the type of element to be created. For example, `'div'`
- `style` : Either a DOMString that holds the CSS styles to be applied to the created element, or an object the styles will be read from. Optional.
- `innerText` : A DOMString that holds the text that will be set as the innerText of the created element. Optional.

### Add existing DOM

1. Create DOM element

    ```javascript
    const el = document.createElement('div');
    // el.style = '...';
    // el.innerText = '...';
    ```

1. Add to scene

   ```javascript
   const domElement = this.add.dom(x, y, el);
   // const domElement = this.add.dom(x, y, el, style, innerText);
   ```

## Custom class

```javascript
class MyDOMElement extends Phaser.GameObjects.DOMElement {
    constructor(scene, x, y, element, style, innerText) {
        super(scene, x, y, element, style, innerText);
        // ...
        scene.add.existing(this);
    }
    // ...

    // preUpdate(time, delta) {}
}
```

- `scene.add.existing(gameObject)` : Adds an existing Game Object to the Scene.
  - If the Game Object renders, it will be added to the Display List.
  - If it has a `preUpdate` method, it will be added to the Update List.

Example

```javascript
const domElement = new MyDOMElement(this, x, y, element);
```

## Event of DOM element

- Add listener

    ```javascript
    domElement.addListener(eventName);
    ```

  - `eventName` : Event name
    - Single string. ex. `'click'`
    - Event name joined with `' '`
- Add event handler

    ```javascript
    const callback = function(event) {
        // event.target.name
    };
    domElement.on(eventName, callback, scope);
    // domElement.once(eventName, callback, scope);
    ```

    Reference: [event emitter](../events.md#the-event-emitter)
- Remove listener

    ```javascript
    domElement.removeListener(eventName);
    ```

  - `eventName` : Event name
    - Single string. ex. `'click'`
    - Event name joined with `' '`

For example, to read a form when its button is clicked:

```javascript
const form = this.add.dom(400, 300).createFromCache('loginForm');

form.addListener('click');

form.on('click', (event) => {
    if (event.target.name === 'loginButton')
    {
        const input = form.getChildByName('username');

        console.log(input.value);
    }
});
```

## Get child

- Get child by name

    ```javascript
    const child = domElement.getChildByName(name)
    ```

- Get child by id

    ```javascript
    const child = domElement.getChildByID(id)
    ```

- Get child by property

    ```javascript
    const child = domElement.getChildByProperty(property, value)
    ```

Each returns the first child element which matches, or `null`.

## Set inner html string

```javascript
domElement.setHTML(html);
```

To set plain text, which is not read as HTML:

```javascript
domElement.setText(text);
```

## Set class name

```javascript
domElement.setClassName(className);
```

## DOM Element

Each DOM element object has 1 DOM element.

- Set

   ```javascript
   domElement.setElement(el);
   // domElement.setElement(el, style, innerText);
   ```

- Get

   ```javascript
   const el = domElement.node;
   ```

- Remove

   ```javascript
   domElement.removeElement();
   ```

   This takes the element out of the DOM, and sets `domElement.node` to `null`.

## Depth

```javascript
domElement.setDepth(value);
```

## Set size

```javascript
const style = domElement.node.style;
style.width = width + 'px';
style.height = height + 'px';
domElement.updateSize();
```

`domElement.width` and `domElement.height` are the size of the element, and are read-only. `updateSize` reads them from the element again.

## Skew

```javascript
domElement.setSkew(x, y);
```

or

```javascript
domElement.skewX = x;
domElement.skewY = y;
```

The values are in radians.

## Rotate 3d

The rotate3d() CSS function defines a transformation that rotates an element around a fixed axis in 3D space, without deforming it.

```javascript
domElement.rotate3d.set(x, y, z, a);
```

or

```javascript
domElement.rotate3d.x = x;
domElement.rotate3d.y = y;
domElement.rotate3d.z = z;
domElement.rotate3d.w = a;
```

- `x`, `y`, `z` : The axis to turn around.
- `a` : The angle, in the unit of `domElement.rotate3dAngle`, which is `'deg'` by default.

[Reference](https://developer.mozilla.org/en-US/docs/Web/CSS/transform-function/rotate3d)

For the rotation to have depth, set a perspective. It is shared by every DOM Element.

```javascript
domElement.setPerspective(800);
```

## Interactive with other game objects

1. DOM Elements are in the DOM Container, which is in front of the game canvas. A DOM Element is always drawn above every other kind of Game Object.
1. The DOM Container ignores the pointer, because its `pointer-events` style is `none`. Each DOM Element takes the pointer, because its own is `auto`. A pointer which is over a DOM Element goes to that element, and not to the canvas under it.
1. To let the pointer pass through a DOM Element to the game, set its `pointerEvents` property:

    ```javascript
    domElement.pointerEvents = 'none';
    ```

1. By default Phaser listens for mouse and touch events on the game canvas. Set `input.mouse.target` and `input.touch.target` in the game config to the parent element for Phaser to listen there, as in [Configuration](#configuration).
1. Use DOM Elements in a Scene with a single Camera.

## Other properties

See [game object](../gameobjects.md)

A DOM Element isn't drawn to the canvas. It has no texture or tint, and masks and filters don't apply to it.

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
