# Stencil

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/stencil) · [Guide](../../README.md)

A Stencil is a Container whose children are drawn into the stencil buffer, not onto the screen. The stencil buffer is a hidden layer of the canvas which holds a number for every pixel, and WebGL only draws a pixel where that number is 0. So the children of a Stencil act like sheets of card held over the screen: nothing drawn after the Stencil shows through them.

Use a Stencil for a sharp-edged mask over many Game Objects, such as a window, a porthole or a reveal. It costs only the draw calls of its children, and one Stencil masks everything drawn after it. A pixel is either in or out, so the edge can't be soft. For a soft edge, or a mask on one Game Object, use the Mask filter: see [masks](https://phaser.io/oss/docs/phaser/concepts/display/masks.md).

Stencil and StencilReference were added in Phaser 4.2. They need WebGL.

## Add a stencil

Pass a position, the Game Objects which make the shape, and options.

```javascript
this.add.image(512, 384, 'sky');

const circle = this.add.circle(0, 0, 150, 0xffffff);
const stencil = this.add.stencil(512, 384, circle);
// const stencil = this.add.stencil(x, y, [ child1, child2 ], options);

//  Drawn everywhere except inside the circle
this.add.image(512, 384, 'nebula');
```

- The children are positioned from the Stencil, as in any [Container](container.md), and are taken off the display list.
- Any Game Object which draws pixels can be a child: a Shape, a Graphics, a Sprite, a Text. Its color isn't used.
- Move, turn or scale the Stencil, or its children, and the cut-out follows.

## Show only inside the shape

By default a Stencil hides what comes after it, where its children draw. Set `stencilInvert` to show only what is inside them.

```javascript
const circle = this.add.circle(0, 0, 150, 0xffffff);
const stencil = this.add.stencil(512, 384, circle, { stencilInvert: true });

//  Drawn only inside the circle
this.add.image(512, 384, 'nebula');
```

This fills the Camera first, then takes the children away, so it costs one more draw.

## What a stencil affects

- A Stencil affects the Game Objects drawn after it: those later in the display list, or with a higher depth. What was drawn before it is left alone.
- It lasts until the end of the frame. It also affects Cameras and Scenes drawn later in that frame, such as a UI Scene on top.
- Hidden parts of an interactive Game Object still get pointer events.

To stop a Stencil part way down the display list, use a StencilReference, or a Stencil in `clear` mode. Both are below.

## End a stencil with a StencilReference

A StencilReference draws a Stencil again, with options of its own. Tell it to subtract the layer the Stencil added, and the Game Objects after it are drawn as normal.

```javascript
const circle = this.add.circle(0, 0, 150, 0xffffff);
const stencil = this.add.stencil(512, 384, circle, { stencilInvert: true });

//  Only inside the circle
this.add.image(512, 384, 'nebula');

this.add.stencilreference(stencil, {
    stencilInvert: true,
    stencilLayerMode: 'subtractLayer'
});

//  Drawn everywhere
this.add.text(20, 20, 'Score: 0');
```

- `this.add.stencilreference(targetStencil, options)` takes the same options as a Stencil.
- Its options start from the defaults, not from those of its target. Copy across what the target uses, such as `stencilInvert`, then change the mode.
- It uses the children and the transform of its target, so it follows a Stencil which moves, or which is in a Container. It has no position of its own.
- Place it after the Game Objects it ends the Stencil for, by the order you add it in, or with `setDepth`.
- `targetStencil` is the Stencil it draws. It draws nothing once that Stencil is destroyed.
- It has `visible` and `setVisible`, to switch it off.
- It can be added to a Layer. Before Phaser 4.3, that threw an error.

## Mask one Game Object

Put a Stencil before the Game Object and a StencilReference after it.

```javascript
const shape = this.add.circle(0, 0, 60, 0xffffff);
const stencil = this.add.stencil(300, 300, shape, { stencilInvert: true });

const hero = this.add.sprite(300, 300, 'hero');

this.add.stencilreference(stencil, {
    stencilInvert: true,
    stencilLayerMode: 'subtractLayer'
});
```

To move a mask with its Game Object, add the Stencil and the Game Object to one Container, the Stencil first, and add the StencilReference after the Container. The StencilReference is drawn with the transform of its Stencil, so it moves with the Container too.

## Options

Pass these in the `options` object, or call the method of the same name: `setStencilLayerMode`, `setStencilInvert`, `setStencilAlphaStrategy`, `setStencilClearValue`, `setStencilValueWrap` and `setStencilCompositeCheck`. Each is also a property.

| Option | Default | What it does |
| --- | --- | --- |
| `stencilLayerMode` | `'addLayer'` | `'addLayer'` adds 1 to the buffer where the children draw. `'subtractLayer'` takes 1 away. `'clear'` sets the whole buffer to `stencilClearValue`. `'clearRegion'` sets it where the children draw. |
| `stencilInvert` | `false` | Applies the layer everywhere the children don't draw. Only for `addLayer` and `subtractLayer`. |
| `stencilAlphaStrategy` | `'dither'` | What to do with partly transparent pixels. See below. |
| `stencilClearValue` | `0` | The value used by `clear` and `clearRegion`, from 0 to 255. |
| `stencilValueWrap` | `true` | Whether the buffer wraps from 255 to 0, and from 0 to 255. |
| `stencilCompositeCheck` | `'auto'` | Whether the children are drawn through a framebuffer first. See below. |

```javascript
stencil.setStencilInvert(true);
stencil.setStencilLayerMode('subtractLayer');
```

## Layers

The buffer starts each frame at 0. Each Stencil in `addLayer` mode adds 1 where its children draw, and each in `subtractLayer` mode takes 1 away. Game Objects are drawn only where the result is 0, so you can cover the screen and then cut holes in the cover.

```javascript
const { width, height } = this.scale;

//  Cover the whole screen
this.add.stencil(0, 0, this.add.rectangle(width / 2, height / 2, width, height, 0xffffff));

//  Cut two holes in the cover
this.add.stencil(300, 300, this.add.circle(0, 0, 100, 0xffffff), { stencilLayerMode: 'subtractLayer' });
this.add.stencil(700, 400, this.add.star(0, 0, 5, 40, 90, 0xffffff), { stencilLayerMode: 'subtractLayer' });

//  Drawn only in the holes
this.add.image(width / 2, height / 2, 'nebula');
```

- Children of one Stencil which overlap each add a layer, so the overlap counts twice. Keep them apart when you subtract or invert.
- The buffer has 8 bits. With `stencilValueWrap` on, adding to 255 gives 0, and subtracting from 0 gives 255, which hides. Set it to `false` and the value stops at 0 and 255, so subtracting where there is no layer does nothing.

## Clear the stencil buffer

A Stencil in `clear` mode sets the whole buffer to `stencilClearValue`. It doesn't draw its children, so it needs none. With the default value of 0, it ends every Stencil drawn before it.

```javascript
this.add.stencil(0, 0, [], { stencilLayerMode: 'clear' });
```

A Stencil in `clearRegion` mode sets the buffer to `stencilClearValue` only where its children draw. Use it to rub out part of the layers, or to set an area to a value.

```javascript
this.add.stencil(512, 384, this.add.circle(0, 0, 80, 0xffffff), { stencilLayerMode: 'clearRegion' });
```

## Children with alpha

A pixel of the stencil buffer is on or off, so the alpha of a child can't be kept. `stencilAlphaStrategy` says what to do with its partly transparent pixels:

- `'dither'` keeps a pattern of them, so a fade becomes a scatter of dots. This is the default.
- A number from 0 to 1 leaves out the pixels with an alpha below it.
- `'keep'` counts every pixel the child draws, even the transparent ones. A Sprite then cuts out its whole rectangle.

```javascript
const brush = this.add.image(0, 0, 'brush');

this.add.stencil(400, 300, brush, { stencilAlphaStrategy: 0.5 });
```

Shader, Gradient and Noise children ignore the alpha strategy, and count every pixel of their rectangle. Set `stencilCompositeCheck` to `true` to draw them through a framebuffer which applies it. A PointLight ignores it too, and counts its whole square. Compositing doesn't help a PointLight: it writes no alpha, so through a framebuffer it draws nothing to the stencil.

Since Phaser 4.3, Graphics and Shape children always have hard edges in a Stencil.

## Stencils inside stencils

A Stencil which holds another Stencil draws its children through a framebuffer first. This costs more draw calls, and the edges are rougher. `stencilCompositeCheck` is `'auto'` by default, which looks for this each frame. Set it to `false` if you know there are none, or `true` if there are, to skip the search.

Use few Stencils, and don't put one inside another unless you need to.

## Add from a config

```javascript
const stencil = this.make.stencil({
    x: 512,
    y: 384,
    children: [ this.add.circle(0, 0, 150, 0xffffff) ],
    options: { stencilInvert: true },
    add: true
});

const reference = this.make.stencilreference({
    targetStencil: stencil,
    options: { stencilInvert: true, stencilLayerMode: 'subtractLayer' },
    add: true
});
```

## Game config

```javascript
const config = {
    type: Phaser.WEBGL,
    render: {
        stencil: true,
        stencilAlphaStrategy: 'dither'
    }
};
```

- `stencil` is `true` by default. Set it to `false` to make no stencil buffers, which saves memory. Stencils then do nothing.
- `stencilAlphaStrategy` is the alpha strategy of each new Stencil and StencilReference.

## Canvas

In the Canvas Renderer a Stencil is a plain Container, so its children are drawn on screen, and a StencilReference draws nothing. A game with `type: Phaser.AUTO` can fall back to Canvas, so check first:

```javascript
if (this.renderer.type === Phaser.WEBGL)
{
    this.add.stencil(512, 384, this.add.circle(0, 0, 150, 0xffffff));
}
```

In Canvas, mask with a Geometry Mask: see [masks](https://phaser.io/oss/docs/phaser/concepts/display/masks.md).

## More control

To leave some Game Objects out of a Stencil, put them in a [CustomContext](custom-context.md) which turns the stencil test off.
