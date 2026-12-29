# Custom Context

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/custom-context) · [Guide](../../README.md)

A CustomContext is a Container which changes how its children are drawn. Phaser draws every Game Object through a DrawingContext, which holds settings of the renderer: the scissor box which clips drawing to a rectangle, the stencil test, the alpha strategy, the color channels which are written. A CustomContext takes a copy of the DrawingContext in use, passes it to a function of yours to change, and draws its children with the result. Game Objects outside it are drawn as before.

Use one to clip a group of Game Objects to a rectangle, such as a list which scrolls inside a panel, to let some Game Objects ignore a [Stencil](stencil.md), or to change how the alpha of some Game Objects is drawn.

CustomContext was added in Phaser 4.2. It needs WebGL. It reaches into the settings of the renderer, so change only what you need to.

## Add a custom context

```javascript
const customContext = this.add.customcontext(x, y, children, callback);
```

- `x`, `y` : The position of the CustomContext. Its children are positioned from it, as in any [Container](container.md).
- `children` : An array of Game Objects to add to it.
- `callback` : A function which is given the DrawingContext to change.

```javascript
const list = this.add.text(120, 120, 'Line 1\nLine 2\nLine 3\nLine 4');

const customContext = this.add.customcontext(0, 0, [ list ], (drawingContext) =>
{
    drawingContext.setScissorBox(100, 100, 400, 60);
});
```

A CustomContext is a Container, so it has `add`, `remove`, `list`, a position, rotation, scale, alpha, depth and the rest. See [container](container.md).

## The callback

The callback is called every frame, for each Camera, just before the children are drawn. Its one argument is a copy of the DrawingContext in use. What you change on the copy applies to the children of the CustomContext, and to nothing else.

```javascript
const callback = (drawingContext) =>
{
    //  Change the drawingContext here
};
```

Change it with its methods which start with `set`. These are the ones you are likely to want:

| Method | What it sets |
| --- | --- |
| `setScissorBox(x, y, width, height)` | The rectangle which drawing is clipped to. |
| `setScissorEnable(enable)` | Whether drawing is clipped to the scissor box. |
| `setAlphaStrategy(alphaStrategy)` | How alpha is drawn: `'keep'`, `'dither'` or a number from 0 to 1. |
| `setColorWritemask(r, g, b, a)` | Which color channels are written. Each is `true` or `false`. |
| `setStencil(enabled, func, funcRef, funcMask, opFail, opZfail, opZpass, clear, writeMask)` | The stencil test and what it writes. The values are WebGL constants. |

The methods of a DrawingContext which don't start with `set` are for the renderer to call.

The callback is in the `customContextCallback` property. Set it to another function to change it, or to `null` to draw the children with no change.

```javascript
customContext.customContextCallback = (drawingContext) =>
{
    drawingContext.setAlphaStrategy('dither');
};

customContext.customContextCallback = null;
```

## Clip to a rectangle

`setScissorBox` clips everything the children draw to a rectangle. Nothing outside it is drawn.

```javascript
const panel = { x: 100, y: 100, width: 400, height: 300 };

const list = this.add.container(panel.x, panel.y);

for (let i = 0; i < 30; i++)
{
    list.add(this.add.text(10, i * 32, 'Item ' + i));
}

this.add.customcontext(0, 0, [ list ], (drawingContext) =>
{
    drawingContext.setScissorBox(panel.x, panel.y, panel.width, panel.height);
});

this.input.on(Phaser.Input.Events.POINTER_WHEEL, (pointer, over, deltaX, deltaY) =>
{
    list.y = Phaser.Math.Clamp(list.y - deltaY, panel.y + panel.height - 30 * 32, panel.y);
});
```

- The box is in pixels of the game canvas, measured from its top left. It doesn't move with the Camera, or with the CustomContext, and it isn't rotated or scaled.
- A Camera clips its Game Objects to its own viewport with the scissor box. Your box replaces that one, so the children can be drawn outside the viewport of their Camera.
- When the Camera has filters, or an alpha below 1, it is drawn to a texture of its own size. The box is then measured from the top left of the Camera.
- The scissor box doesn't change input. An interactive child still gets pointer events where it is clipped away.

## Ignore a stencil

A [Stencil](stencil.md) masks every Game Object drawn after it. To leave some of them out, put them in a CustomContext which turns the stencil test off.

```javascript
this.add.stencil(512, 384, this.add.circle(0, 0, 200, 0xffffff), { stencilInvert: true });

//  Only inside the circle
this.add.image(512, 384, 'background');

//  Drawn everywhere
const hero = this.add.sprite(512, 384, 'hero');

this.add.customcontext(0, 0, [ hero ], (drawingContext) =>
{
    drawingContext.state.stencil.enabled = false;
});

//  Only inside the circle again
this.add.image(600, 400, 'tree');
```

## Alpha strategy

The alpha strategy is how a partly transparent pixel is drawn. The default, `'keep'`, blends it with what is behind. `'dither'` draws a pattern of solid pixels in its place, and a number from 0 to 1 leaves out the pixels with an alpha below it. Both give hard pixels with no blending, which looks grainy.

```javascript
const ghost = this.add.sprite(200, 200, 'ghost').setAlpha(0.5);

this.add.customcontext(0, 0, [ ghost ], (drawingContext) =>
{
    drawingContext.setAlphaStrategy('dither');
});
```

Most Game Objects follow the alpha strategy. Shader, Gradient, Noise and PointLight Game Objects, and shaders of your own, don't.

The `render.alphaStrategy` property of the game config sets it for the whole game. A CustomContext sets it for a few Game Objects.

## Color channels

`setColorWritemask` chooses which of the red, green, blue and alpha channels the children write to.

```javascript
this.add.customcontext(0, 0, [ this.add.image(512, 384, 'logo') ], (drawingContext) =>
{
    //  Draw the red channel only
    drawingContext.setColorWritemask(true, false, false, true);
});
```

## Custom contexts inside each other

A CustomContext can be the child of another. The inner one is given the DrawingContext which the outer one changed, and can change it again.

```javascript
const inner = this.add.customcontext(0, 0, [ this.add.image(400, 500, 'donut') ], (drawingContext) =>
{
    //  Back to the whole canvas
    drawingContext.setScissorBox(0, 0, this.scale.width, this.scale.height);
});

this.add.customcontext(0, 0, [ this.add.image(400, 250, 'starfield'), inner ], (drawingContext) =>
{
    drawingContext.setScissorBox(0, 250, this.scale.width, 350);
});
```

## What to leave alone

- Don't make a new framebuffer in the callback. It would be made every frame, and nothing would reach the screen. To draw to a texture, use a [Render Texture](render-texture.md).
- The blend mode of the DrawingContext is set again for each child, from the blend mode of that child. Set the blend mode on the children.

## Canvas

In the Canvas Renderer a CustomContext is a plain Container. Its children are drawn, and the callback is never called. A game with `type: Phaser.AUTO` can fall back to Canvas, so check `this.renderer.type === Phaser.WEBGL` where the effect matters.
