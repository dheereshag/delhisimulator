# Bitmap Text

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/bitmap-text) · [Guide](../../README.md)

A Bitmap Text Game Object draws text from a texture, such as a PNG file, which holds every character of a font. This is an example of a Bitmap Text texture:

![image](https://cdn.phaser.games/oss-docs/assets/3b86f065116c9dec-d-wamp-www-phaser-docusaurus-docs-docs-p.png)

The texture comes with an XML file which describes the font. It has the position of each character in the texture, so the renderer knows how to cut them out, and the kerning data.

Because the font comes from a texture, it doesn't need to be installed on the player's system, or loaded as a web font. But you can do less with it than with a [Text](text.md) object. You can't give a Bitmap Text a stroke or a fill pattern, and it can only show the characters which are in the texture. If your game supports several languages, the font textures must have the characters for all of them.

In WebGL a Bitmap Text is very fast to draw. Unlike a Text object, changing its content costs nothing extra, because the texture doesn't change. You can also prepare a font in an image editor, with fills and any other effect, in a style which would be very hard to get from a web font.

## Bitmap Text Creation Software

To make the files of a bitmap font you need another app. Here are three of the most common:

* [BMFont](http://www.angelcode.com/products/bmfont/) (Windows, free)
* [Glyph Designer](https://www.71squared.com/en/glyphdesigner) (macOS, commercial)
* [SnowB BMF](https://snowb.org/) (web-based, free)

The font data must be in the BMFont XML format. BMFont saves its data as XML in a file with a `.fnt` extension, which you can rename to `.xml`.

### From an image and font data

Bitmap font generators make an image and an XML data file. Use `load.bitmapFont()`:

```js
this.load.bitmapFont('key', 'font.png', 'font.xml');
```

To make text with more than one line, put `\n`, `\r` or `\r\n` in the string.

### From an atlas and font data

If the image of the font is a frame in a texture atlas, load the atlas and the XML data separately, then call `ParseFromAtlas()` to make the font.

```js
preload ()
{
    this.load.atlas('atlas', 'atlas.png', 'atlas.json');
    this.load.xml('fontData', 'font.xml');
}

create ()
{
    Phaser.GameObjects.BitmapText.ParseFromAtlas(this, 'key', 'atlas', 'fontFrame', 'fontData');

    this.add.bitmapText(0, 0, 'key', 'Hello');
}
```

* `Phaser.GameObjects.BitmapText.ParseFromAtlas(scene, fontName, textureKey, frameKey, xmlKey, xSpacing, ySpacing)`
  * `fontName` : The key of the new font.
  * `textureKey`, `frameKey` : The atlas and the frame which has the font image.
  * `xmlKey` : The key of the XML data.
  * `xSpacing`, `ySpacing` : Space to add between each letter, and to the line height.

### From a "retro font" image

A retro font is an image of characters which are all the same size, in a grid, with no data file. Load the image and then call `RetroFont.Parse()` with a config which describes the grid. See [Load bitmap font](#load-bitmap-font).

## Bitmap text

These are the Game Objects which draw text with the font. There are two classes, `BitmapText` and `DynamicBitmapText`. You can change the text of both at any time. The difference is that a DynamicBitmapText has a callback which can change each character as it is drawn, and it can crop and scroll its text. See [Dynamic bitmap text](#dynamic-bitmap-text). It takes more time to draw, so use a BitmapText unless you need these.

### Load bitmap font

* Load bitmap font from texture and xml configuration

    ```js
    this.load.bitmapFont(key, textureURL, xmlURL);
    ```

  * Reference: [load bitmap font](../loader.md#bitmap-font)
  * The loaded texture has a frame for each character, named after the character. You can use it with an Image or a Sprite.

        ```js
        this.add.image(x, y, key, char);
        ```

- Load retro bitmap font from texture and a config object
    1. Load texture in *preload* stage

        ```js
        this.load.image(key, url);
        ```

        Reference: [load image](../loader.md#image)
    2. Add retro bitmap font

        ```js
        const config = {
            // image
            image: '',
            offset: {
                x: 0,
                y: 0
            },
            // characters
            width: 32,
            height: 32,
            chars: '',
            charsPerRow: 10,
            // spacing
            spacing: {
                x: 0,
                y: 0
            },
            lineSpacing: 0
        }
        this.cache.bitmapFont.add(key, Phaser.GameObjects.RetroFont.Parse(this, config));
        ```

        * Image :
            * `image` : The key of the image containing the font.
            * `offset` : If the font set doesn't start at the top left of the given image, specify the X/Y coordinate offset here.
        * Characters :
            * `width` : The width of each character in the font set.
            * `height` : The height of each character in the font set.
            * `chars` : The characters used in the font set, in display order.
                * [Default characters set](#default-characters-set-of-retro-font)
            * `charsPerRow` : The number of characters per row in the font set. If not given charsPerRow will be the image width / characterWidth.
        * Spacing :
            * `spacing` : If the characters in the font set have horizontal/vertical spacing between them set the required amount here.
            * `lineSpacing` : The amount of vertical space to add to the line height of the font.

### Add bitmap text object

```js
const txt = this.add.bitmapText(x, y, key, text);
// const txt = this.add.bitmapText(x, y, key, text, size, align);
```

* `text` : A string, or an array of strings, one for each line.
* `size` : The size of the font. If not given, the size the font was made at.
* `align` : The alignment of the text in a *multi-line* BitmapText object.
  * `0` : Left aligned (default). `Phaser.GameObjects.BitmapText.ALIGN_LEFT`
  * `1` : Middle aligned. `Phaser.GameObjects.BitmapText.ALIGN_CENTER`
  * `2` : Right aligned. `Phaser.GameObjects.BitmapText.ALIGN_RIGHT`

Add text from a config object

```js
const txt = this.make.bitmapText({
    x: 0,
    y: 0,
    text: 'Text\nGame Object\nCreated from config',
    font: '',
    size: false,
    align: 0,
    // origin: {x: 0.5, y: 0.5},
    add: true
});
```

### Custom class

* Define class

    ```js
    class MyText extends Phaser.GameObjects.BitmapText {
        constructor(scene, x, y, key, text, size, align) {
            super(scene, x, y, key, text, size, align);
            // ...
            scene.add.existing(this);
        }
        // ...

        // preUpdate(time, delta) {}
    }
    ```

  * `scene.add.existing(gameObject)` : Adds an existing Game Object to the Scene.
    * If the Game Object renders, it will be added to the Display List.
    * If it has a `preUpdate` method, it will be added to the Update List.
* Create instance

    ```js
    const txt = new MyText(this, x, y, key, text);
    ```

### Set text

```js
txt.setText('...');
```

or

```js
txt.text = '...';
```

### Set align

* Left aligned

    ```js
    txt.setLeftAlign();
    ```

- Middle aligned

    ```js
    txt.setCenterAlign();
    ```

- Right aligned

    ```js
    txt.setRightAlign();
    ```

or

```js
txt.align = align;
```

* `align` :
  * `0` : Left aligned (default)
  * `1` : Middle aligned
  * `2` : Right aligned

### Set letter spacing

```js
txt.setLetterSpacing(spacing);
```

or

```js
txt.letterSpacing = spacing;
```

Can be a positive value to increase the space, or negative to reduce it.

### Set line spacing

```js
txt.setLineSpacing(spacing);
```

or

```js
txt.lineSpacing = spacing;
```

Can be a positive value to increase the space, or negative to reduce it. The value is in the units of the font, so it scales with the font size.

### Set font size

```js
txt.setFontSize(size);
```

or

```js
txt.fontSize = size;
```

### Set font

```js
txt.setFont(key);
// txt.setFont(key, size, align);
```

### Tint

See [Tint](../gameobjects.md#tint).

### Color of characters

These tint some of the characters of a BitmapText. They are WebGL only, and do nothing on a DynamicBitmapText.

* By character

    ```js
    txt.setCharacterTint(start, length, tintMode, color);
    // txt.setCharacterTint(start, length, tintMode, topLeft, topRight, bottomLeft, bottomRight);
    ```

  * `start` : Index starting character. Default `0`.
    * `< 0` : Counts back from the end of the text.
  * `length` : Number of characters to tint. Default `1`.
    * `-1` : All characters from `start`
  * `tintMode` : How the color is mixed with the character. A value from `Phaser.TintModes`: `MULTIPLY` (default), `FILL`, `ADD`, `SCREEN`, `OVERLAY` or `HARD_LIGHT`.
  * `color`, or `topLeft, topRight, bottomLeft, bottomRight` : Color integer. Give one color, or all four. Leave it out to remove the tint.
* By word

    ```js
    txt.setWordTint(word, count, tintMode, color);
    // txt.setWordTint(word, count, tintMode, topLeft, topRight, bottomLeft, bottomRight);
    ```

  * `word` : The word to search for.
    * A string
    * An index of the word in the words array.
  * `count` : Number of matching words to tint. Default `1`.
    * `-1` : All matching words
  * `tintMode` : As above.
  * `color`, or `topLeft, topRight, bottomLeft, bottomRight` : Color integer.

```js
// The first 5 characters, filled with red
txt.setCharacterTint(0, 5, Phaser.TintModes.FILL, 0xff0000);

// Every 'gold' in the text, tinted yellow
txt.setWordTint('gold', -1, Phaser.TintModes.MULTIPLY, 0xffff00);

// Remove the tint from the first 5 characters
txt.setCharacterTint(0, 5);
```

In Phaser 3 the third argument was a `tintFill` boolean. It is now a tint mode: use `Phaser.TintModes.FILL` in place of `true`, and `Phaser.TintModes.MULTIPLY` in place of `false`.

### Drop shadow effect

```js
txt.setDropShadow(x, y, color, alpha);
```

or

```js
txt.dropShadowX = x;
txt.dropShadowY = y;
txt.dropShadowColor = color;
txt.dropShadowAlpha = alpha;
```

* `x`, `y` : The horizontal/vertical offset of the drop shadow. Default `0`.
* `color` : The color of the drop shadow. Default `0x000000`.
* `alpha` : The alpha of the drop shadow. Default `0.5`.

Call `txt.setDropShadow()` with no arguments to remove the shadow.

> **Note**
>
> WebGL only. A DynamicBitmapText doesn't draw a drop shadow.

### Wrap

* Wrap

    ```js
    txt.setMaxWidth(width);
    // txt.setMaxWidth(width, wordWrapCharCode);
    ```

  * `width` : Line width in pixels.
  * `wordWrapCharCode` : The character code to check for when word wrapping. Defaults to 32 (the *space* character)
* Disable wrapping

    ```js
    txt.setMaxWidth(0);
    ```

A line is only broken at the wrap character. Text without one isn't wrapped.

### Get bounds

```js
const width = txt.width;
const height = txt.height;
```

or

```js
const bounds = txt.getTextBounds(round);
// bounds = {
//     local: {
//         x: 0,
//         y: 0,
//         width: 0,
//         height: 0
//     },
//     global: {
//         x: 0,
//         y: 0,
//         width: 0,
//         height: 0
//     },
//     lines: {
//         shortest: 0,
//         longest: 0,
//         lengths: null,
//         height: 0
//     },
//     wrappedText: '',
//     words: [],
//     characters: [],
//     scale: 0,
//     scaleX: 0,
//     scaleY: 0
// };
```

* `round` : Set `true` to round the results to the nearest integer.
* `local` : The position and size of the BitmapText, from the font size alone.
* `global` : The position and size of the BitmapText, with the position and scale of the Game Object.
* `lines` : The BitmapText line data.
* `wrappedText` : The text after wrapping, with `'\n'` between the lines.
* `characters` : Information of each character.

    ```js
    {
        char, code, i, idx, x, y, w, h, t, b, r, line, glyph
    }
    ```

  * `char` : Character (string).
  * `code`: Character code (number)
  * `i` : Index of the character in the wrapped text
  * `idx` : Index of the character in the text
  * `x` , `y` : Position of this character in the BitmapText
  * `w`, `h` : Width/height of this character
  * `t`, `b` : The top/bottom of the line this character is on.
  * `r` : The right-most point of this character, including xAdvance.
  * `line` : The line number the character appears on.
  * `glyph` : The data of this character in the font.
* `words` : Information of each word.

    ```js
    {
        word, i, x, y, w, h
    }
    ```

  * `word` : Word string.
  * `i` : Index of start character
  * `x`, `y` : Position of the word in the BitmapText
  * `w` , `h` : Width/height of word
* `scale` : The scale of the font, from the font size.
* `scaleX`, `scaleY` : The scale of the Game Object.

#### Get information of character

```js
const data = txt.getCharacterAt(x, y);
// const data = txt.getCharacterAt(x, y, camera);
```

* `x`, `y` : World position.
* `camera` : The Camera which is being tested against. Default is the main Camera of the Scene.
* `data` : Information of the character at that position, as in `characters` above, or `null` if there is no character there.

### Dynamic bitmap text

A DynamicBitmapText is made in the same way, and has the same text, font, alignment and spacing methods.

```js
const txt = this.add.dynamicBitmapText(x, y, key, text, size);
```

* Display callback

    The callback is called for each character before it is drawn. Change the values of the object it is given, and return the object.

    ```js
    txt.setDisplayCallback((data) => {
        data.y += Math.sin(data.index + this.time.now / 200) * 8;

        return data;
    });
    ```

  * `data` :
    * `parent` : The DynamicBitmapText.
    * `index` : Index of the character.
    * `charCode` : Character code.
    * `x`, `y` : Position of the character.
    * `scale`, `rotation` : Scale and rotation of the character.
    * `tint` : An object with `topLeft`, `topRight`, `bottomLeft` and `bottomRight` colors. WebGL only.
    * `tintMode` : The tint mode of the character.
    * `data` : Your own data, from `txt.callbackData`.
* Crop and scroll

    ```js
    txt.setSize(width, height);

    txt.setScrollX(value);
    txt.setScrollY(value);
    // txt.scrollX = value;
    // txt.scrollY = value;
    ```

    `setSize` sets the size of a crop, and only the characters inside it are drawn. The scroll values move the text inside the crop.

### Other properties

See [game object](../gameobjects.md)

### Create mask

`createBitmapMask` was removed in Phaser 4. To use a Bitmap Text as a mask, pass it to the Mask filter of the object to be masked:

```js
image.enableFilters();

image.filters.external.addMask(txt);
```

The Mask filter needs WebGL. See [mask](../display.md#masks)

### Shader effects

A Bitmap Text can have filters, which replaced the `postFX` effects of Phaser 3:

```js
txt.enableFilters();

txt.filters.internal.addGlow(0xffff00, 4);
```

Filters need WebGL. See [FX](../fx.md)

## Appendix

### Default characters set of retro font

* `Phaser.GameObjects.RetroFont.TEXT_SET1` :

    ```
    ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~'
    ```

- `Phaser.GameObjects.RetroFont.TEXT_SET2` :

    ```
    ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    ```

- `Phaser.GameObjects.RetroFont.TEXT_SET3` :

    ```
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 '
    ```

- `Phaser.GameObjects.RetroFont.TEXT_SET4` :

    ```
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789'
    ```

- `Phaser.GameObjects.RetroFont.TEXT_SET5` :

    ```
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ.,/() \'!?-*:0123456789'
    ```

- `Phaser.GameObjects.RetroFont.TEXT_SET6` :

    ```
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ!?:;0123456789"(),-.\' '
    ```

- `Phaser.GameObjects.RetroFont.TEXT_SET7` :

    ```
    'AGMSY+:4BHNTZ!;5CIOU.?06DJPV,(17EKQW")28FLRX-\'39'
    ```

- `Phaser.GameObjects.RetroFont.TEXT_SET8` :

    ```
    '0123456789 .ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    ```

- `Phaser.GameObjects.RetroFont.TEXT_SET9` :

    ```
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ()-0123456789.:,\'"?!'
    ```

- `Phaser.GameObjects.RetroFont.TEXT_SET10` :

    ```
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    ```

- `Phaser.GameObjects.RetroFont.TEXT_SET11` :

    ```
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ.,"-+!?()\':;0123456789'
    ```

## Tutorials

- [Arcade Scoring & Rolling Counters](https://phaser.io/tutorials/game-mechanics/score): shows a score which rolls up like an odometer, with a Bitmap Text and `setText`

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
- [samme](https://github.com/samme)
