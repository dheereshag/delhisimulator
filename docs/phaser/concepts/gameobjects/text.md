# Text

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/text) · [Guide](../../README.md)

A Text object makes its own hidden canvas and draws text to it with the Canvas `fillText` API. It then makes a texture from this canvas, which is drawn to your game.

Because it uses the Canvas API you can use the features of that API, such as gradient fills, strokes and shadows. You can also use web fonts.

The font name must be quoted if it has spaces, digits or special characters in it, both when you create the Text object and when you call `setFont` or `setFontFamily`:

```js
this.add.text(0, 0, 'Hello World', { fontFamily: 'Georgia, "Goudy Bookletter 1911", Times, serif' });
```

```js
this.add.text(0, 0, 'Hello World', { font: '"Press Start 2P"' });
```

A Text object can only use a font which the browser has already loaded. See [Web fonts](#web-fonts).

A note on performance: every time the text or its style changes, the Text object draws its canvas again, and in WebGL uploads the new texture to the GPU. This is slow if you do it often, or have many Text objects. If you run into performance problems, use [Bitmap Text](bitmap-text.md) instead, which is batched and doesn't use the Canvas API.

## Add text object

```javascript
const txt = this.add.text(x, y, 'hello');
// const txt = this.add.text(x, y, 'hello', { fontFamily: 'Arial', fontSize: 64, color: '#00ff00' });
```

The text can be a string, or an array of strings, one for each line. The origin of a Text object is its top-left, `(0, 0)`.

Default style

```javascript
{
    fontFamily: 'Courier',
    fontSize: '16px',
    fontStyle: '',
    backgroundColor: null,
    color: '#fff',
    stroke: '#fff',
    strokeThickness: 0,
    shadow: {
        offsetX: 0,
        offsetY: 0,
        color: '#000',
        blur: 0,
        stroke: false,
        fill: false
    },
    align: 'left',  // 'left'|'center'|'right'|'justify'
    padding: {
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
    },
    maxLines: 0,
    lineSpacing: 0,
    letterSpacing: 0,
    fixedWidth: 0,
    fixedHeight: 0,
    resolution: 0,
    rtl: false,
    testString: '|MÉqgy',
    baselineX: 1.2,
    baselineY: 1.4,
    wordWrap: {
        width: null,
        callback: null,
        callbackScope: null,
        useAdvancedWrap: false
    },
    metrics: false,
    // metrics: {
    //     ascent: 0,
    //     descent: 0,
    //     fontSize: 0
    // },
}
```

- `fontSize` : A string such as `'16px'`, or a number of pixels.
- `color` : `fill` is another name for it.
- `font` : Sets the style, size and family at once, as in CSS: `'bold 24px Arial'`.
- `resolution` : `0` is treated as `1`. See [Resolution](#resolution).

Add text from a config object

```javascript
const txt = this.make.text({
    x: 100,
    y: 100,
    padding: {
        left: 64,
        right: 16,
        top: 20,
        bottom: 40
        //x: 32,    // 32px padding on the left/right
        //y: 16     // 16px padding on the top/bottom
    },
    text: 'Text\nGame Object\nCreated from config',
    style: {
        fontSize: '64px',
        fontFamily: 'Arial',
        color: '#ffffff',
        align: 'center',  // 'left'|'center'|'right'|'justify'
        backgroundColor: '#ff00ff'
    },
    // origin: {x: 0.5, y: 0.5},
    add: true
});
```

## Web fonts

The Loader can load a font file. The key is the name of the font family to use in the style.

```javascript
preload ()
{
    this.load.font('Nokia', 'assets/fonts/nokia.ttf', 'truetype');
}

create ()
{
    this.add.text(100, 100, 'Hello', { fontFamily: 'Nokia', fontSize: 32 });
}
```

- `this.load.font(key, url, format, descriptors)`
  - `format` : The type of the font, such as `'truetype'` or `'opentype'`. Default `'truetype'`.
  - `descriptors` : An optional object of font descriptors, such as `{ weight: '700' }`.

You can also use a font from the CSS of the page, with `@font-face` or a font service. The browser only loads such a font when something first uses it. A Text object created before the font arrives is drawn and measured with another font, and doesn't correct itself. Wait for the font before you start your Scene, or load it with `this.load.font`.

## Custom class

- Define class

    ```javascript
    class MyText extends Phaser.GameObjects.Text {
        constructor(scene, x, y, text, style) {
            super(scene, x, y, text, style);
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
- Create instance

    ```javascript
    const txt = new MyText(this, x, y, 'hello', style);
    ```

## Word wrap

- Wrap by width

    ```javascript
    const txt = this.make.text({
        x: 400,
        y: 100,
        text: 'The sky above the port was the color of television, tuned to a dead channel.',
        origin: { x: 0.5, y: 0.5 },
        style: {
            font: 'bold 25px Arial',
            color: 'white',
            wordWrap: { width: 300 }
        }
    });
    ```

- Wrap by callback

    ```javascript
    const txt = this.make.text({
        x: 400,
        y: 300,
        text: 'The sky above the port was the color of television, tuned to a dead channel.',
        origin: 0.5,
        style: {
            font: 'bold 30px Arial',
            color: 'white',
            wordWrap: { callback: wordWrap, callbackScope: this }
        }
    });

    function wordWrap (text, textObject)
    {
        // The first parameter is the string to wrap
        // The second parameter is the Text Game Object

        // This puts each word on its own line
        const words = text.split(' ');

        // Return an array of lines, or a string with line breaks (\n) in it
        return words;
    }
    ```

- Wrap width
  - Get

    ```javascript
    const width = txt.style.wordWrapWidth;
    const useAdvancedWrap = txt.style.wordWrapUseAdvanced;
    ```

  - Set

    ```javascript
    txt.setWordWrapWidth(width);
    // txt.setWordWrapWidth(width, useAdvancedWrap);
    ```

    - `width` : The widest a line can be, in pixels. `null` removes the wrapping.
    - `useAdvancedWrap` : `true` to collapse spaces and trim the white space from each line. Default `false`.

- Wrap callback
  - Get

    ```javascript
    const callback = txt.style.wordWrapCallback;
    const scope = txt.style.wordWrapCallbackScope;
    ```

  - Set

    ```javascript
    txt.setWordWrapCallback(callback, scope);
    ```

- Get the wrapped lines

    ```javascript
    const lines = txt.getWrappedText();
    // const lines = txt.getWrappedText(text);
    ```

    Returns an array of strings, one for each line.

## Content

- Get

    ```javascript
    const content = txt.text;
    ```

- Set

    ```javascript
    txt.setText(text);
    // txt.text = text;
    ```

  - `text` : A string, or an array of strings, one for each line.

- Append

    ```javascript
    txt.appendText(text);
    // txt.text += '\n' + text;
    ```

    or

    ```javascript
    txt.appendText(text, false);
    // txt.text += text;
    ```

## Set style

```javascript
txt.setStyle(style);
txt.setFont(font);
txt.setFontFamily(family);
txt.setFontSize(size);
txt.setFontStyle(style);
```

- `setStyle` merges the given style into the current one. A `padding`, `lineSpacing` or `letterSpacing` in it is set on the Text, as their own methods do.
- `setFont` takes a CSS font string, such as `'bold 24px Arial'`, or an object with `fontFamily`, `fontSize` and `fontStyle`. A string without a size, such as `'Arial'`, only sets the family.

Each of these draws the text again. To change several things at once, pass them all to `setStyle`.

## Set align

```javascript
txt.setAlign(align);
```

- `align` : `'left'`, `'center'`, `'right'`, `'justify'`

Alignment only shows when the text has more than one line.

## Color

- Text color
  - Get

    ```javascript
    const color = txt.style.color;
    ```

  - Set

    ```javascript
    txt.setColor(color);
    ```

    or

    ```javascript
    txt.setFill(color);
    ```

  - Gradient

    ```javascript
    const txt = this.add.text(100, 300, 'GOLD', { fontFamily: 'Arial', fontSize: 64 });

    const gradient = txt.context.createLinearGradient(0, 0, 0, txt.height);

    gradient.addColorStop(0, '#fff6a0');
    gradient.addColorStop(1, '#c58a00');

    txt.setFill(gradient);
    ```

- Stroke color, thickness
  - Get

    ```javascript
    const color = txt.style.stroke;
    const thickness = txt.style.strokeThickness;
    ```

  - Set

    ```javascript
    txt.setStroke(color, thickness);
    ```

  - Clear

    ```javascript
    txt.setStroke();
    ```

- Background color
  - Get

    ```javascript
    const color = txt.style.backgroundColor;
    ```

  - Set

    ```javascript
    txt.setBackgroundColor(color);
    ```

- Shadow
  - Get

    ```javascript
    const color = txt.style.shadowColor;
    const offsetX = txt.style.shadowOffsetX;
    const offsetY = txt.style.shadowOffsetY;
    const blur = txt.style.shadowBlur;
    const stroke = txt.style.shadowStroke;
    const enabled = txt.style.shadowFill;
    ```

  - Set

    ```javascript
    txt.setShadow(x, y, color, blur, shadowStroke, shadowFill);
    txt.setShadowOffset(x, y);
    txt.setShadowColor(color);
    txt.setShadowBlur(blur);
    txt.setShadowStroke(enabled);
    txt.setShadowFill(enabled);
    ```

- Tint

    ```javascript
    txt.setTint(0xff0000);
    txt.clearTint();
    ```

    A tint is WebGL only. See [Tint](../gameobjects.md#tint).

## Line spacing

This value is *added* to the height of the font when calculating the overall line height.

- Get

   ```javascript
   const lineSpacing = txt.lineSpacing;
   ```

- Set

   ```javascript
   txt.setLineSpacing(value);
   ```

## Letter spacing

- Get

   ```javascript
   const letterSpacing = txt.letterSpacing;
   ```

- Set

   ```javascript
   txt.setLetterSpacing(value);
   ```

  - `value` : Positive or negative value.

> **Note**
>
> With any letter spacing other than 0, the Text object draws its characters one at a time, in place of one draw for the whole string. This is slow with long strings, or with many Text objects.

## Padding

- Get

    ```javascript
    const left = txt.padding.left;
    const top = txt.padding.top;
    const right = txt.padding.right;
    const bottom = txt.padding.bottom;
    ```

- Set

    ```javascript
    txt.setPadding(left, top, right, bottom);
    // txt.setPadding(padding); // padding: {left, top, right, bottom} or {x, y}
    ```

## Max lines

- Get

    ```javascript
    const maxLines = txt.style.maxLines;
    ```

- Set

    ```javascript
    txt.setMaxLines(max);
    ```

  `0` shows every line.

## Fixed size

- Get

    ```javascript
    const width = txt.style.fixedWidth;
    const height = txt.style.fixedHeight;
    ```

- Set

    ```javascript
    txt.setFixedSize(width, height);
    ```

  `0` makes that side fit the text.

## Resolution

The resolution of the canvas the text is drawn to. Raise it for sharper text when the Text object is scaled up, or the Camera zooms in. A higher resolution uses more memory.

```javascript
const txt = this.add.text(x, y, 'hello', { fontSize: 32, resolution: 2 });

txt.setResolution(2);
```

## Test string

Set the test string to use when measuring the font.

```javascript
txt.style.setTestString(text);
```

## RTL

- Set `rtl` in the style config when you create the Text object
- Change `rtl` at runtime

    ```javascript
    txt.setRTL(rtl).setText(newContent);
    ```

  - `setRTL` also swaps left and right alignment. It doesn't draw the text again, so call it before you set new content, or call `txt.updateText()` after it.

## Other properties

See [game object](../gameobjects.md)

## Create mask

`createBitmapMask` was removed in Phaser 4. To use a Text object as a mask, pass it to the Mask filter of the object to be masked:

```javascript
image.enableFilters();

image.filters.external.addMask(txt);
```

The Mask filter needs WebGL. See [mask](../display.md#masks)

## Shader effects

A Text object can have filters, which replaced the `preFX` and `postFX` effects of Phaser 3:

```javascript
txt.enableFilters();

txt.filters.internal.addGlow(0xffff00, 4);
```

Filters need WebGL. See [FX](../fx.md)

## Tutorials

- [Text Parser](https://phaser.io/tutorials/game-mechanics/text-parser): shows typed commands and a word-wrapped log of replies with `setText`
- [Branching Dialogue](https://phaser.io/tutorials/game-mechanics/branching-dialogue): fills a speech box and a list of choices from a dialogue graph
- [Arcade High-Score Tables & Initial Entry](https://phaser.io/tutorials/game-mechanics/high-score-table): cycles the letters of three initials and updates a banner with `setText` and `setColor`
- [Arcade Scoring & Rolling Counters](https://phaser.io/tutorials/game-mechanics/score): pops up floating point values over each enemy
- [Collection Log](https://phaser.io/tutorials/game-mechanics/collection-log): labels the cards of a bestiary and its detail panel
- [Dice Rolls & Probability Curves](https://phaser.io/tutorials/game-mechanics/dice-rolls): prints roll totals and the counts of a histogram

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
