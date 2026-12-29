# Game Object Components

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/components) · [Guide](../../README.md)

A Game Object is built from components. A component is a set of properties and methods, such as those for alpha or for position, which is mixed in to each Game Object class that needs it. A Sprite has the Alpha, Tint and Transform components, among others. A Container has no texture, so it has no Tint or Texture component.

The components are in the `Phaser.GameObjects.Components` namespace:

Component | What it gives a Game Object
--- | ---
`Alpha` | Alpha, with a value for each corner.
`AlphaSingle` | Alpha, as one value.
`BlendMode` | A blend mode.
`CleanAlpha` | Fades a Graphics object or a Shape as one image.
`ComputedSize` | A size which doesn't come from a texture frame.
`Crop`, `TextureCrop` | A crop rectangle.
`Depth` | A depth, for sorting.
`ElapseTimer` | A timer for shader animation.
`Filters` | Filters, such as blur and glow. `FilterList` is the class which holds them.
`Flip` | Horizontal and vertical flip.
`GetBounds` | Bounds, and points on them.
`Lighting` | Lighting from the lights of the Scene.
`Mask` | A geometry mask, for the Canvas Renderer.
`Origin` | An origin.
`PathFollower` | Movement along a Path.
`RenderNodes` | The render nodes which draw the Game Object in WebGL.
`RenderSteps` | Extra steps which run when the Game Object is drawn in WebGL.
`ScrollFactor` | A scroll factor.
`Size` | A size which comes from a texture frame.
`StencilModifier` | Settings for drawing to the stencil buffer.
`Texture`, `TextureCrop` | A texture and frame.
`Tint` | Tint colors and a tint mode.
`ToJSON` | Builds the JSON object which `toJSON` returns.
`Transform` | Position, scale and rotation.
`TransformMatrix` | The matrix class which the Transform component uses.
`Visible` | Visibility.

The `FX`, `PostPipeline` and `Pipeline` components of earlier versions are gone. Filters replace the first two, and [render nodes](#render-nodes-component) and the [Lighting Component](#lighting-component) replace the third.

Every Game Object has the Filters and RenderSteps components, as the base Game Object class includes them.

## Alpha Component

The Alpha Component is responsible for setting the alpha value of a Game Object. This is a value between 0 and 1. A value of 1 is fully opaque, whereas a value of 0 is fully transparent. By default, Game Objects have an alpha value of 1.

The current local alpha value of a Game Object is stored in its `alpha` property:

```js
const alpha = player.alpha;
```

To set the alpha you can use the chainable `setAlpha` method:

```js
player.setAlpha(alpha);
```

Or, you can set the `alpha` property directly:

```js
player.alpha = alpha;
```

By default, Game Objects will have an alpha value of 1. This means they will be fully visible. You can reset the alpha of a Game Object either by setting its `alpha` property to 1, or by calling the chainable `clearAlpha` method:

```js
player.clearAlpha();
```

You can use this property to create effects such as a Game Object 'fading out' over time, or to make a Game Object appear to be semi-transparent. As an internal optimization, Game Objects with an alpha value of 0 will be skipped by the renderer.

### Per Vertex Alpha

For some Game Objects it's possible to set a different alpha value per corner. This is known as vertex alpha. It allows you to create effects such as a Game Object fading out from one corner to another, or to make a Game Object appear to be semi-transparent at one corner, but not the other. Not all Game Objects support vertex alpha, but those that do will have a `setAlpha` method that accepts 4 values, one for each corner.

The corners are given in the order: Top Left, Top Right, Bottom Left and Bottom Right:

```js
player.setAlpha(topLeft, topRight, bottomLeft, bottomRight);
```

You can also set the properties directly:

```js
player.alphaTopLeft = topLeft;
player.alphaTopRight = topRight;
player.alphaBottomLeft = bottomLeft;
player.alphaBottomRight = bottomRight;
```

The ability to set per-vertex alpha is a WebGL only feature.

Some Game Objects, such as Container, Layer, Graphics, the Shapes, Rope, NineSlice and the Particle Emitter, have the `AlphaSingle` component instead. It has the `alpha` property, `setAlpha(value)` and `clearAlpha`, and no corner values.

### Clean Alpha

The alpha of a Graphics object or a Shape is given to each thing it draws. Where two of them overlap, such as where the outline of a shape crosses its fill, the one underneath shows through, and the overlap is darker than the rest.

Clean alpha, added in Phaser 4.3, draws the object at an alpha of 1 to a texture, then draws that texture once at the alpha of the object. The whole object fades evenly:

```js
const graphics = this.add.graphics();

graphics.fillStyle(0xff0000);
graphics.fillCircle(300, 300, 100);
graphics.fillCircle(400, 300, 100);

graphics.setCleanAlpha();
graphics.setAlpha(0.5);
```

You can also set the `cleanAlpha` property directly:

```js
graphics.cleanAlpha = true;
```

Clean alpha has a cost, so only set it on objects which need it. While the alpha of the object is below 1, it is drawn to a texture the size of the Camera, which takes a draw call of its own. An object with an alpha of 1 is drawn as normal. It uses the filters of the Game Object, and calls `enableFilters` when it is set. It is a WebGL only feature and does nothing in the Canvas Renderer.

### Alpha and Parents

When a Game Object has its alpha property set it will multiply its alpha value with that of its parent Container, if it has one. For example, if you have a parent Game Object with an alpha value of 0.5, and a child with an alpha value of 0.5, then the child will be rendered at 0.25 alpha as it's multiplied with the parent's alpha:

```js
container.setAlpha(0.5);
child.setAlpha(0.5);
```

## Blend Mode Component

The Blend Mode Component allows Game Objects to set a blend mode which is used during rendering. Blend modes allow for different types of combining / blending of the pixels in Game Objects with those of the background.

The current blend mode of a Game Object is stored in its `blendMode` numeric property:

```js
const blendMode = sprite.blendMode;
```

You can set the blend mode of a Game Object using the chainable `setBlendMode` method:

```js
sprite.setBlendMode(mode);
```

Or, you can set the `blendMode` property directly:

```js
sprite.blendMode = mode;
```

The mode value can be one of the `BlendModes` constants, such as `Phaser.BlendModes.SCREEN`. It can also be a string, such as `SCREEN`, or an integer, such as `3`. If you give a string, it must be all upper-case and match exactly those available in the `BlendModes` constants list. If you give an integer, it must be a valid Blend Mode constant ID from the list below.

The default value is zero, which is the `NORMAL` blend mode.

### Blend Mode Constants

The available blend modes are:

ID | Constant | Description
--- | --- | ---
0 | `NORMAL` | Normal blend mode. For Canvas and WebGL.
1 | `ADD` | Add blend mode. For Canvas and WebGL.
2 | `MULTIPLY` | Multiply blend mode. For Canvas and WebGL.
3 | `SCREEN` | Screen blend mode. For Canvas and WebGL.
4 | `OVERLAY` | Overlay blend mode. For Canvas only.
5 | `DARKEN` | Darken blend mode. For Canvas only.
6 | `LIGHTEN` | Lighten blend mode. For Canvas only.
7 | `COLOR_DODGE` | Color dodge blend mode. For Canvas only.
8 | `COLOR_BURN` | Color burn blend mode. For Canvas only.
9 | `HARD_LIGHT` | Hard light blend mode. For Canvas only.
10 | `SOFT_LIGHT` | Soft light blend mode. For Canvas only.
11 | `DIFFERENCE` | Difference blend mode. For Canvas only.
12 | `EXCLUSION` | Exclusion blend mode. For Canvas only.
13 | `HUE` | Hue blend mode. For Canvas only.
14 | `SATURATION` | Saturation blend mode. For Canvas only.
15 | `COLOR` | Color blend mode. For Canvas only.
16 | `LUMINOSITY` | Luminosity blend mode. For Canvas only.
17 | `ERASE` | Erase blend mode. For Canvas and WebGL.
18 | `SOURCE_IN` | Source in blend mode. For Canvas only.
19 | `SOURCE_OUT` | Source out blend mode. For Canvas only.
20 | `SOURCE_ATOP` | Source atop blend mode. For Canvas only.
21 | `DESTINATION_OVER` | Destination over blend mode. For Canvas only.
22 | `DESTINATION_IN` | Destination in blend mode. For Canvas only.
23 | `DESTINATION_OUT` | Destination out blend mode. For Canvas only.
24 | `DESTINATION_ATOP` | Destination atop blend mode. For Canvas only.
25 | `LIGHTER` | Lighter blend mode. For Canvas only.
26 | `COPY` | Copy blend mode. For Canvas only.
27 | `XOR` | Xor blend mode. For Canvas only.

### Canvas vs. WebGL

The Canvas Renderer supports all blend modes. However, the WebGL Renderer only supports the following blend modes:

* `NORMAL`
* `ADD`
* `MULTIPLY`
* `SCREEN`
* `ERASE`

If you set a blend mode that is not supported by the WebGL Renderer, it will instead use the `NORMAL` blend mode.

Under WebGL you can create your own custom blend modes, with the `addBlendMode` method of the renderer. To mix a Game Object with a texture using one of the other modes in WebGL, use the [Blend filter](../fx.md#blend).

The Canvas Renderer will use the Canvas `globalCompositeOperation` feature which is part of the browsers Canvas API. This is why it has so many additional blend modes available.

### WebGL Performance Considerations

The Phaser WebGL Renderer uses the built-in GL blending functions, which are fast. They are more limited in scope than those of the Canvas Renderer, which is why you only have 5 available by default. A change of blend mode ends the current batch. So, if you have a series of Game Objects that are together in a batch, but one of them has a blend mode different from the rest, the renderer will draw the batch so far, set the blend mode, draw that one Game Object, then start a new batch for the rest.

If you need to change blend modes often, try to organize your Game Objects so that those with the same blend mode are next to each other on the display list. They can then be drawn in as few batches as possible.

## Bounds Component

The Bounds Component, `GetBounds`, provides methods which return bounds related values from a Game Object.

The 'bounds' of a Game Object can be summed-up as a rectangle that fully encapsulates the visual bounds of the Game Object, taking into account its scale and rotation.

Not all Game Objects have a bounds. For example, the Graphics Game Object does not have an instrinsic bounds because of the way in which it works. However, most texture-based Game Objects, such as Sprites, Text and TileSprites can return their bounds.

If the Game Object has a parent container, then its bounds will be factored based on its influence from the Container.

The bounds of a Game Object can be obtained by calling its `getBounds` method:

```js
const bounds = sprite.getBounds();
```

This will return a `Phaser.Geom.Rectangle`, where the `x` and `y` values are the top-left of the bounds, and the `width` and `height` values are the width and height of the bounds.

You can also pass in a Rectangle object to the `getBounds` method, and it will set the values based on the bounds of the Game Object:

```js
const rect = new Phaser.Geom.Rectangle();

sprite.getBounds(rect);
```

If you don't pass in a Rectangle then a new instance will be created and returned to you. So, if you need to call this method frequently, pass in a Rectangle instance to help ease object creation.

Every time you call this method the bounds are calculated fresh. They are not cached internally, or updated automatically. So be aware of this if you are using bounds in any kind of update loop, or at scale.

### Bounds Related Points

As well as the `getBounds` method, there are also a number of other methods available that return specific points from the bounds of the Game Object. If you don't require the full bounds then getting just the point you do need is more efficient.

These methods are:

* `getTopLeft`
* `getTopCenter`
* `getTopRight`
* `getLeftCenter`
* `getCenter`
* `getRightCenter`
* `getBottomLeft`
* `getBottomCenter`
* `getBottomRight`

They all operate in the same way. You can optionally pass them a Vector2 instance in which to store the resulting point, or they can create one for you. They all also have the `includeParent` boolean, which allows them to involve a parent container, if the Game Object has one, in the calculations, or not.

For example, here is how to use the `getTopLeft` method without factoring in a parent:

```js
const point = sprite.getTopLeft();
```

And here is how to use it, but factor in a parent:

```js
const point = sprite.getTopLeft(undefined, true);
```

And here is how to use it, but factor in a parent, and store the result in a pre-created Vector2:

```js
const point = new Phaser.Math.Vector2();

sprite.getTopLeft(point, true);
```

All of the listed methods can be used in this way.

None of the bounds methods allow you to set the bounds. They are all 'read only' methods.

## Crop Component

The Crop Component allows texture-based Game Objects to 'crop' themselves. A crop is a rectangle that limits the area of the texture frame that is visible during rendering.

Cropping a Game Object does not change its size, dimensions, physics body or hit area, it just visually changes what you can see of it during the render-pass.

The current crop state of a Game Object is stored in its `isCropped` boolean:

```js
const isCropped = player.isCropped;
```

To crop a Game Object you can use the chainable `setCrop` method:

```js
player.setCrop(x, y, width, height);
```

It takes four arguments that represent the x/y coordinate to start the crop from, and the width and height of the crop. A crop is always a rectangle and cannot be any other shape.

The coordinates are relative to the Game Object, so 0 x 0 is the top-left of the Game Object texture frame.

Instead of passing in numeric values, you can provide a single Rectangle Geometry object as the first and only parameter:

```js
const rect = new Phaser.Geom.Rectangle(x, y, width, height);

player.setCrop(rect);
```

Note that this is a Geometry object, not a Rectangle Shape Game Object.

Once set, to adjust the crop you can call the `setCrop` method again with new values, or pass in an updated Rectangle instance.

If you wish to remove the crop from a Game Object, resetting it to show the entire texture again, call the `setCrop` method with no arguments:

```js
player.setCrop();
```

### Crop Limitations

Internally, the crop works by adjusting the textures UV coordinates prior to rendering. Therefore the crop can only ever be a rectangle that fits inside the existing texture area.

You cannot crop a Game Object to show more of the texture than originally allowed, or use any other shape than a rectangle.

Because it works by adjusting the UV coordinates, it is a very fast way to mask a Game Object, if a rectangular mask is all you need.

Sprite, Image, Video and Text can be cropped. A Game Object which has the plain `Texture` component, such as TileSprite, BitmapText or NineSlice, has no `setCrop` method.

## Depth Component

The Depth Component allows Game Objects to be sorted within the Scene based on their 'depth' value, allowing them to move in front or behind other Game Objects. In some game frameworks this is known as the 'z-index'.

When a Scene Camera is preparing to render each frame, it will sort all the renderable Game Objects in the Scene based on their depth value. Those with the lowest depth values are rendered first, with the Game Objects with the highest depth values being rendered last, or 'on top' of the earlier ones.

By default, all Game Objects are given a depth value of zero, meaning they are all sorted based on their creation order, and placement in the Display List. The Depth Component allows you to override this.

The current depth of a Game Object is stored in its `depth` numeric property:

```js
const depth = sprite.depth;
```

You can set the depth of a Game Object using the chainable `setDepth` method:

```js
sprite.setDepth(value);
```

Or, you can modify the `depth` property directly:

```js
sprite.depth = value;
```

The value can be any number, either an integer or a float. The default value is zero.

There is no upper or lower bounds on what the value can be and the numbers do not have to be assigned consecutively. If it's easier for you to give a Game Object a depth of 1000, and another a depth of 500, then you're free to do so.

You can also bind the depth property to a Game Objects position. For example, it's quite common to bind the depth of a Game Object to its `y` position, so that the higher it is in the Scene, the higher its depth value:

```js
update ()
{
    sprite.setDepth(sprite.y);
}
```

If two or more Game Objects share the same `depth` value, then they are sorted based on their index within the Display List. The first one in the list is rendered first, and so on.

### Move in the List

The Depth Component also has four methods which move a Game Object within the list that holds it, be that the Display List of the Scene, a Layer or a Container. They don't change its `depth` value, so they only reorder Game Objects of the same depth:

```js
sprite.setToTop();
sprite.setToBack();
sprite.setAbove(otherSprite);
sprite.setBelow(otherSprite);
```

`setAbove` and `setBelow` need both Game Objects to be in the same list.

### Depth Updates

When the `depth` property of any Game Object is modified, the Depth Component tells the Scene that it needs to run a depth sort on the Display List. This is done by the component calling the `DisplayList.queueDepthSort` method and it happens automatically, you don't need to do anything else.

Because sorting the rendering list can be a costly operation if there are a lot of Game Objects, Phaser will queue the depth sort and only execute it at render time. If no Game Objects have had their depth changed since the last frame, the depth sort is skipped entirely.

Creating new Game Objects, or removing existing ones, will also cause the depth sort to be queued.

### Depth and Containers

Container Game Objects can have their depth property set just like any other Game Object and it will influence at which point they are rendered. However, when a child is placed inside a Container, its own depth value is ignored. The children are drawn in the order of the Container's list.

If you wish to adjust the order of children within a Container, there are methods to do this, such as `moveUp`, `moveDown`, `sendToBack` and so on, or you can sort the list by depth yourself with `container.sort('depth')`. See [Container](container.md) for more details.

A [Layer](layer.md) does sort its children by depth.

## Elapse Timer Component

The Elapse Timer Component counts time, in milliseconds, for Game Objects which animate on the GPU. SpriteGPULayer and the tilemap layers have it. The time is in the `timeElapsed` property.

```js
//  Pause and resume the animation
layer.setTimerPaused(true);
layer.setTimerPaused(false);

//  Start the timer again from zero
layer.resetTimer();
```

The timer goes back to zero after a set period, which is one hour by default, to keep the numbers given to the shader small. Change it with `setTimerResetPeriod`, which takes a time in milliseconds.

## Filters Component

Filters are effects such as blur, glow, shadow and color changes. Every Game Object has this component, and it works in WebGL only. The `filters` property is `null` until you call `enableFilters`, and stays `null` in the Canvas Renderer:

```js
sprite.enableFilters();

sprite.filters.internal.addBlur();
sprite.filters.external.addGlow(0xffff00);
```

`filters.internal` and `filters.external` are both lists of filters. Internal filters run on the Game Object before it is moved, rotated and scaled. External filters run on it as it appears on screen.

A Game Object with filters is drawn to a texture by a Camera of its own, which is in the `filterCamera` property. The component has these methods to control that:

- `setRenderFilters(value)` : Turn the filters off, with `false`, and on again, without removing them.
- `setFiltersAutoFocus(value)` : Should the filter Camera frame the Game Object on each render? The default is `true`.
- `setFiltersFocusContext(value)` : Frame the whole drawing context, which is usually the size of the game, in place of the Game Object. Use it for Game Objects with no size.
- `setFiltersForceComposite(value)` : Always draw the Game Object to a texture, even when it has no active filters.
- `setFilterSize(width, height)` : Set the size of the texture the internal filters are drawn to. Turn off auto focus first, or it is set again on the next render.
- `focusFilters()` and `focusFiltersOverride(x, y, width, height)` : Frame the Game Object, or a region you choose, by hand.
- `willRenderFilters()` : Returns `true` if the filters will run on the next render.

See [Filters](../fx.md) for the list of filters and how to use them.

## Flip Component

The Flip Component allows for texture-based Game Objects to 'flip' themselves either horizontally, vertically or both. As the name implies, this means the texture being displayed by the Game Object is inverted on the respective axis.

The current flip of a Game Object is stored in its `flipX` and `flipY` boolean properties:

```js
const flipX = player.flipX;
const flipY = player.flipY;
```

To set the flipped state of a Game Object you can use the chainable `setFlip`, `setFlipX` and `setFlipY` methods:

```js
player.setFlip(x, y);
player.setFlipX(x);
player.setFlipY(y);
```

Or, you can set the `flipX` and `flipY` properties directly:

```js
player.flipX = true;
player.flipY = false;
```

### Toggle and Reset a Flip

There are two helper methods available which will toggle the current flipX or flipY state:

```js
player.toggleFlipX();
player.toggleFlipY();
```

You can reset the flipped state of a Game Object by calling the `resetFlip` method:

```js
player.resetFlip();
```

### Flip vs. Scale

As you may have read in the Scale section of the guide, you can achieve the same visual effect as Flip by setting the scale to a negative value.

However, flip works independently of scale and is set as a boolean, not a ratio. This allows you to flip a Game Object based on an event, such as a patrolling enemy reaching a wall, irrespective of its scale value.

Game Objects always flip based on the center of their texture frame. You cannot set the origin of a flip.

## Lighting Component

The Lighting Component lets a Game Object be lit by the lights of the Scene. It is a WebGL only feature. Sprite, Image, Text, BitmapText, TileSprite, Video, Blitter, Graphics, the Shapes, Mesh2D, the Particle Emitter, SpriteGPULayer and the tilemap layers have it.

The current state is stored in the `lighting` boolean property, which is `false` by default. Set it with the chainable `setLighting` method:

```js
this.lights.enable();
this.lights.addLight(400, 300, 200);

sprite.setLighting(true);
```

Self-shadowing makes the raised detail of a texture cast small shadows on the surface itself. It only shows while lighting is on:

```js
sprite.setSelfShadow(true);
```

`setSelfShadow` takes three arguments: `enabled`, `penumbra` and `diffuseFlatThreshold`. A lower `penumbra` gives a sharper shadow, and its default is 0.5. Pass `null` as `enabled` to use the `render.selfShadow` setting of the game config.

In earlier versions lighting was turned on with `setPipeline('Light2D')`. That method is gone.

See [Light](light.md) for more.

## Mask Component

A mask controls which pixels of a Game Object are visible during rendering. Anything outside of the mask is not rendered.

The Mask Component is for the Canvas Renderer only, and the only mask it takes is a Geometry Mask. In WebGL, `setMask` logs a warning and does nothing. Use the Mask filter there:

```js
const shape = this.make.graphics();

shape.fillStyle(0xffffff).fillCircle(400, 300, 150);

sprite.enableFilters();

sprite.filters.external.addMask(shape);
```

The Bitmap Mask of earlier versions, and the `createBitmapMask` method, are gone. The Mask filter replaces them. See [Masks](../display.md#masks) for the Mask filter and for the Stencil Game Object, which is another way to mask in WebGL.

The rest of this section is about the Geometry Mask.

The current mask of a Game Object is stored in its `mask` property:

```js
const mask = sprite.mask;
```

Create a mask from a Graphics object, or a Shape, with `createGeometryMask`. Then set it on a Game Object using the chainable `setMask` method:

```js
const shape = this.make.graphics();

shape.fillCircle(400, 300, 150);

const mask = shape.createGeometryMask();

sprite.setMask(mask);
```

Or, you can set the `mask` property directly:

```js
sprite.mask = mask;
```

To remove a mask, you can either call the chainable `clearMask` method:

```js
sprite.clearMask();
```

Or, set the `mask` property to `null`:

```js
sprite.mask = null;
```

When using the `clearMask` method you also have the option of destroying the mask currently attached to the Game Object:

```js
sprite.clearMask(true);
```

### How Masks Work in Phaser

Masks are global objects. They are not bound to, and don't belong to, any one Game Object. You can use the same mask on as many different Game Objects as you like, at the same time.

Masks are created and positioned in world space only. They are not applied relative to the Game Object they are masking. For example, if you create a mask positioned at world coordinates 200x300, then it will be positioned at 200x300 regardless of where the Game Object it is masking is.

Masks themselves are not Game Objects. They do not live on the display list and have no Transform component, so you cannot set their rotation or scale as you would a Sprite. To change a Geometry Mask, change the Graphics object it was made from, or give it another with its `setShape` method.

### Geometry Mask

A Geometry Mask uses the path information from a Graphics Game Object, or a Shape, to define its shape. It uses the 'clipping path' feature of the Canvas API.

Graphics Game Objects have lots of methods for making these paths, including `lineTo`, `arc`, `ellipse` and more. See [Graphics](graphics.md) for details.

Because it uses path data, you cannot do 'per pixel' masking with this type of mask. It can't make a mask from a sprite with a gradient texture, for example. For that you need the Mask filter, in WebGL.

### Performance Considerations

When using Geometry Masks, keep in mind the complexity of the path, i.e. how many points it has in it. The more complex the path, the longer the masked Game Objects take to render. Don't apply a mask to a Game Object that doesn't yet need it.

## Origin Component

By default most Game Objects are _centered_ on their `x` and `y` coordinates. This means that if you create a Sprite at the coordinates 300x200, then the _center_ of the Sprite will be placed at 300x200.

In some game frameworks the default origin is the top-left, and in others the bottom-left. It is also sometimes known as the 'anchor point' or 'pivot point'. However, in Phaser it's called the origin and it defaults to the center. You can change this via the methods available from the Origin Component.

The current origin of a Game Object is stored in its `originX` and `originY` numeric properties:

```js
const originX = player.originX;
const originY = player.originY;
```

To set the origin of a Game Object you can use the chainable `setOrigin` method:

```js
player.setOrigin(x, y);
```

Or, you can set the `originX` and `originY` properties directly:

```js
player.originX = 0.5;
player.originY = 0.5;
```

The values are given as a normalized value between 0 and 1. For example, setting the origin to 0.5 means it will be placed exactly in the center of the Game Object, no matter what its dimensions. A value of 0 would be the top-left of the Game Object, and 1 would be the bottom-right.

The origin controls both the placement of the Game Object and also the point around which it rotates. If you wanted to rotate a Game Object around its top-left corner, you would set its origin to be 0x0.

Or, if you wanted to position a Game Object in the bottom-right of the screen, you could set the origin to be 1x1 and its position to be the width and height of the game:

```js
player.setOrigin(1, 1);
player.setPosition(this.scale.width, this.scale.height);
```

If you call `setOrigin` with one argument, it is used for both axes. With no arguments, both are set to 0.5.

Game Objects can only have one origin. For example, they do not have one origin for rotation and another for position, or scale. If you need this, add your Game Object to a Container, and offset it within the Container.

### The Display Origin

Phaser also offers what is known as the Display Origin. This is a way to set the origin of a Game Object using pixel values instead of normalized ones. The range of the values is between 0 and the base width or height of the Game Object.

To set the display origin of a Game Object you can use the chainable `setDisplayOrigin` method:

```js
player.setDisplayOrigin(x, y);
```

Or, you can set the `displayOriginX` and `displayOriginY` properties directly:

```js
player.displayOriginX = 256;
player.displayOriginY = 128;
```

### Custom Frame Pivot

Some software, such as Texture Packer, allows you to define a specific 'pivot point' for a texture frame. This is then exported in the JSON data that Texture Packer creates. Phaser will look for these custom pivot points and then set the origin of the Game Object to match it. This is done via the method `setOriginFromFrame`:

```js
player.setOriginFromFrame();
```

This is called automatically if you create a Sprite and provide it with a texture frame that has a custom pivot point in the data. But you can also call it directly, if you need to.

## Path Follower Component

The Path Follower Component moves a Game Object along a Path. The PathFollower Game Object, made with `this.add.follower`, is a Sprite with this component. See [PathFollower](path-follower.md).

## Render Nodes Component

The Pipeline Component of earlier versions, with its `setPipeline`, `resetPipeline` and `setPipelineData` methods, is gone. In WebGL a Game Object is now drawn by render nodes, and the Render Nodes Component holds the ones it uses. The Canvas Renderer does not use them.

Each render node fills a role, such as `'Submitter'`, `'Transformer'` or `'Texturer'`. A Game Object has a default node for each of its roles, in its `defaultRenderNodes` property. You can swap in another for a role with the chainable `setRenderNodeRole` method, and the swaps are held in `customRenderNodes`:

```js
sprite.setRenderNodeRole('Submitter', myNode);
```

The node can be a RenderNode instance, or the name of one known to the renderer. Pass `null` to go back to the default node for that role:

```js
sprite.setRenderNodeRole('Submitter', null);
```

### Render Node Data

The `renderNodeData` property is an object which holds data for the render nodes to read as they draw. Pass an object as the third argument of `setRenderNodeRole`, or set one value with `setRenderNodeData`:

```js
sprite.setRenderNodeData(myNode, 'key', value);
```

Most games never need to change a render node. Lighting, which used to need a pipeline, is now turned on with `setLighting`, and effects are added with filters. Writing your own render node needs a good understanding of WebGL and GLSL shaders.

## Render Steps Component

Every Game Object has the Render Steps Component. It is a WebGL only feature. It holds a list of functions which run, in order, when the Game Object is drawn. Each one is responsible for calling the next. This is how filters draw a Game Object to a texture before it reaches the screen.

You can add a step of your own with `addRenderStep`. Give it an index of 0 to run it first:

```js
sprite.addRenderStep((renderer, gameObject, drawingContext, parentMatrix, renderStep, displayList, displayListIndex) => {

    //  Your code here, then run the next step
    gameObject.renderWebGLStep(renderer, gameObject, drawingContext, parentMatrix, renderStep + 1, displayList, displayListIndex);

}, 0);
```

## Scroll Factor Component

The Scroll Factor Component allows you to control the scroll factor of a Game Object. The "scroll factor" is how much influence a camera will exert upon a Game Object as the camera scrolls around the game world.

As covered in the Transform section, Game Objects have a position within the world. This position is combined with the Scene camera and used to calculate where the Game Object should be rendered on-screen. If the camera is moving around the world, the Game Object will appear to move with it, even though its position hasn't changed, simply by virtue of the fact that the camera is now looking at another part of the world.

The scroll factor allows you to modify the relationship between the Game Objects position and how the Camera projects it. Setting a scroll factor never changes the position of the Game Object, or any related physics bodies, it just changes where they are rendered by the camera.

The current scroll factor of a Game Object is stored in its `scrollFactorX` and `scrollFactorY` numeric properties:

```js
const scrollFactorX = player.scrollFactorX;
const scrollFactorY = player.scrollFactorY;
```

To set the scroll factor of a Game Object you can use the chainable `setScrollFactor` method:

```js
player.setScrollFactor(x, y);
```

Or, you can set the `scrollFactorX` and `scrollFactorY` properties directly:

```js
player.scrollFactorX = 0.5;
player.scrollFactorY = 0.5;
```

The default value for each axis is 1. This means as the camera scrolls, the Game Object will appear to move at the exact same rate.

A value of zero will stop the Game Object from being influenced by the camera. This will effectively 'lock' it in place on the screen. This can be useful if you wish to create a UI or other interface element that remains in the same place regardless of where the camera is looking.

A value of 0.5 will make the Game Object move at half the rate of the camera. The scroll factor can be any value from zero and above, although realistically you would likely clamp it to a value between 0 and 1.

## Size Component

The Size Component is responsible for managing both the base and display size of a Game Object.

Most Game Objects have an instrinsic, or base size. For texture-based Game Objects, such as Sprites, the size is set automatically to match the size of the texture frame the Sprite is using. When the frame changes, the size is updated automatically. Some Game Objects have a size that you specify upon creation, such as the Tile Sprite.

It is very rare for you to need to change the base size of a Game Object. However, there are some Game Objects, such as Containers, which do not have a base size. In these cases, the `setSize` method is used to set the size of the Game Object.

The current base size of a Game Object is stored in its `width` and `height` numeric properties:

```js
const width = player.width;
const height = player.height;
```

To set the size you can use the chainable `setSize` method:

```js
player.setSize(width, height);
```

Or, you can set the `width` and `height` properties directly:

```js
player.width = 128;
player.height = 128;
```

The size is used in lots of internal places, from creating input hit areas, to physics bodies, to calculating the bounds of a Game Object. As mentioned, it's not common to adjust it, however the properties are public should you need to. Just be aware it may have unintended consequences.

### Display Size

Unlike the Game Object's size, its Display Size was created specifically for you to modify  as needed.

The Display Size is, for a texture-based Game Object, its frame size multiplied by its local scale. For example, if a Sprite has a 128x128 texture frame set and a scale of 2.0, then its display width and height would be 256x256.

The current display size of a Game Object is stored in its `displayWidth` and `displayHeight` numeric properties:

```js
const width = player.displayWidth;
const height = player.displayHeight;
```

To set the size you can use the chainable `setDisplaySize` method:

```js
player.setDisplaySize(width, height);
```

Or, you can set the `displayWidth` and `displayHeight` properties directly:

```js
player.displayWidth = 128;
player.displayHeight = 128;
```

The values are given in pixels.

Setting these values, either directly or via the method, will adjust the local _scale_ of the Game Object. It provides a way for you to set the size in pixels that you wish the Game Object to be displayed at, rather than as a scale ratio.

### Parent Size

A Game Object Container has no size by default. You can set its size via the `setSize` method, but it will only impact the Container itself, not any of its children. If you wish to set the size of the Container and all children, you should scale it instead.

If a Game Object has a parent Container then the display size of the parent is automatically factored in to the Game Object's size. For example, if you have a Sprite that is 128x128 in size, but its parent Container has a scale of 0.5, then the Sprite will be displayed at 64x64 pixels. This is because it's scaled by the Container.

If you set the display width or height of a Game Object to zero, it will be skipped for rendering. This is because the Game Object has no dimensions, so it cannot be seen. Therefore, to optimize the rendering pass, Phaser will skip it entirely.

### Size and Computed Size

There are two size components, with the same properties and methods. `Size` is for Game Objects which take their size from a texture frame, such as Sprite and Image. It also has the `setSizeToFrame` method, which sets the size back to that of the current frame. `ComputedSize` is for Game Objects whose size you give, or which work it out themselves, such as Container, TileSprite, Text and Shader.

## Stencil Modifier Component

The Stencil and StencilReference Game Objects, added in Phaser 4.2, draw to the stencil buffer, to mask what is drawn after them. The Stencil Modifier Component holds their settings. It is a WebGL only feature.

```js
const stencil = this.add.stencil(0, 0, [ shape ]);

stencil.setStencilInvert(true);
```

Property | Default | Method
--- | --- | ---
`stencilLayerMode` | `'addLayer'` | `setStencilLayerMode`
`stencilInvert` | `false` | `setStencilInvert`
`stencilAlphaStrategy` | `'dither'` | `setStencilAlphaStrategy`
`stencilCompositeCheck` | `'auto'` | `setStencilCompositeCheck`
`stencilClearValue` | `0` | `setStencilClearValue`
`stencilValueWrap` | `true` | `setStencilValueWrap`

The layer mode is one of `'addLayer'`, `'subtractLayer'`, `'clear'` or `'clearRegion'`. See [Stencil](stencil.md) for what each setting does.

## Texture Component

The Texture Component gives a Game Object a texture and a frame of it to draw. They are stored in the `texture` and `frame` properties:

```js
const key = sprite.texture.key;
const frameName = sprite.frame.name;
```

Change them with the chainable `setTexture` and `setFrame` methods:

```js
sprite.setTexture('enemies', 'bat1');

sprite.setFrame('bat2');
```

The frame can be the name of a frame, its index, or a Frame object. `setFrame` has two more arguments, `updateSize` and `updateOrigin`, which are both `true` by default. They set the size of the Game Object to that of the new frame, and its origin to the pivot of the frame, if it has one.

Sprite, Image and Video have the `TextureCrop` component, which is the Texture Component with `setCrop` added. See the [Crop Component](#crop-component).

## Tint Component

The Tint Component colors a Game Object as it is drawn. It is a WebGL only feature. Sprite, Image, Text, BitmapText, TileSprite and Video have it.

Set a tint with the chainable `setTint` method. With one color, the whole Game Object is tinted. With four, each corner has its own, in the order top-left, top-right, bottom-left and bottom-right:

```js
sprite.setTint(0xff0000);

sprite.setTint(0xff0000, 0xff0000, 0x0000ff, 0x0000ff);
```

The colors are stored in the `tintTopLeft`, `tintTopRight`, `tintBottomLeft` and `tintBottomRight` properties, which are 0xffffff by default. The `tint` property sets all four, and reads the top-left one. `isTinted` is `true` if any of the colors, or the tint mode, isn't at its default.

Remove the tint with `clearTint`. It sets the colors back to white, the second tint back to black, and the tint mode back to `MULTIPLY`:

```js
sprite.clearTint();
```

### Tint Modes

The tint mode sets how the tint color is mixed with the color of the texture. It is stored in the `tintMode` property, and set with the chainable `setTintMode` method:

```js
sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
```

Constant | Description
--- | ---
`Phaser.TintModes.MULTIPLY` | The tint is multiplied with the texture color. This is the default.
`Phaser.TintModes.FILL` | The tint replaces the texture color. The alpha of the texture is kept.
`Phaser.TintModes.ADD` | The tint is added to the texture color.
`Phaser.TintModes.SCREEN` | The tint brightens the dark areas of the texture.
`Phaser.TintModes.OVERLAY` | The tint brightens the light areas and darkens the dark areas.
`Phaser.TintModes.HARD_LIGHT` | As `OVERLAY`, with the tint and the texture color swapped.
`Phaser.TintModes.MULTIPLY_TWO` | The tint is multiplied with the texture color, and the second tint with its inverse. Added in Phaser 4.2.
`Phaser.TintModes.MULTIPLY_ADD` | The tint is multiplied with the texture color, then the second tint is added. Added in Phaser 4.3.

The `setTintFill` method of earlier versions only logs an error now. Use `setTint(color).setTintMode(Phaser.TintModes.FILL)`.

### The Second Tint

The last two modes use a second tint, which you set with `setTint2`. It takes one color or four, as `setTint` does, and its colors are stored in `tint2TopLeft`, `tint2TopRight`, `tint2BottomLeft` and `tint2BottomRight`, which are 0x000000 by default.

With `MULTIPLY_TWO`, the first tint colors the light areas of the texture and the second the dark areas:

```js
sprite.setTint(0xffcc00).setTint2(0x330066).setTintMode(Phaser.TintModes.MULTIPLY_TWO);
```

## Transform Component

The Transform Component is responsible for managing the position, scale and rotation of a Game Object.

Most Game Objects have this component, but you can test for it programatically by checking if the `hasTransformComponent` property exists and is `true`:

```js
if (player.hasTransformComponent)
{
    //  This Game Object has a Transform Component
}
```

### Position

The current local position of a Game Object is stored in its `x` and `y` properties.

```js
const x = player.x;
const y = player.y;
```

You can set the position using the chainable `setPosition`, `setX` and `setY` methods:

```js
player.setPosition(x, y);
player.setX(x);
player.setY(y);
```

Or, you can set the `x` and `y` properties directly:

```js
player.x = x;
player.y = y;
```

They can be either negative or positive values, and whole numbers or floats.

The position of a Game Object is always relative to its parent Container, if it has one. If it doesn't have a parent, then the position is its location within the Game World.

For example:

```js
container.setPosition(300, 200);
child.setPosition(100, 100);
```

In the code above, the Container is positioned at 300 x 200 in the game world. The child of the Container is positioned at 100 x 100. This means that the child will appear at 400 x 300 in the game world, because its position is relative to the Container.

```js
container.setPosition(300, 200);
child.setPosition(-100, -100);
```

In this code, the child will appear at 200 x 100 in the game world, because it has a negative position, relative to its parent.

The position is always set and returned as a number. This allows you to use the position directly in further calculations, or manipulate it as you would any other number:

```js
enemy.x = player.x;
enemy.y = player.y - 100;
```

See the Origin Component to learn how Phaser knows which point of the Game Object to use as its x/y anchor.

Phaser also has two additional position related properties: `z` and `w`. You can set these optional values when calling `setPosition`, or they have their own chainable methods `setZ` and `setW`. These properties are not typically used internally by Phaser, but are made available should you require them for more advanced position, such as depth sorting.

The `copyPosition` method allows you to copy a Game Objects position directly to another object:

```js
enemy.copyPosition(player);
```

The target object can be any object that has public `x` and `y` properties, such as another Game Object, or a Vector2.

You can also set the Game Object to have a random position with the `setRandomPosition` method:

```js
enemy.setRandomPosition();
```

By default, if you don't provide any parameters, the Game Object will be given a position anywhere within the size of the game, as set by the Scale Manager. However, you can also pass in x, y, width and height parameters to the method, to control a rectangle in which the random position will be set:

```js
enemy.setRandomPosition(100, 100, 600, 400);
```

The Geometry classes have a variety of similar methods, for positioning objects within geometric shapes, however this method is handy if you just want to quickly position an object anywhere on-screen.

### Scale

The current local scale of a Game Object is stored in its `scaleX` and `scaleY` properties.

```js
const scaleX = player.scaleX;
const scaleY = player.scaleY;
```

You can set the scale using the chainable `setScale` method:

```js
player.setScale(x, y);
```

Or, you can set the `scaleX` and `scaleY` properties directly:

```js
player.scaleX = x;
player.scaleY = y;
```

There is also a special property called `scale` which allows you to set both the x and y scale at the same time, to the same value:

```js
player.scale = 2;
```

Scale values can be either negative or positive, and whole numbers or floats.

By default, Game Objects have a scale value of 1, meaning they will be rendered at the same size as their texture frame. By adjusting the scale properties you can make them appear bigger or smaller. The number you give is multiplied by their base size. For example, a scale value of 0.5 would halve the displayed size of the Game Object, where as a value of 2 would double it.

Setting a scale does not change the actual underlying size of the Game Object. If you were to read the width or height of a Game Object after adjusting its scale, the returned values would be the un-scaled original sizes. You can read more about this in the Size Component section.

The scale is always set and returned as a number. This allows you to use the scale directly in further calculations, or manipulate it as you would any other number.

Scaling takes place around the origin of the Game Object, as rotation does. By default this is its center.

The scale of a Game Object is always relative to its parent Container, if it has one.

For example:

```js
container.setScale(2, 2);
```

In the code above, the Container is scaled by 2 on each axis, meaning all of its children will be doubled in size.

```js
container.setScale(2, 2);
child.setScale(2, 2);
```

In this code, the child will appear at 4 times its base size, because its own scale of 2 is multiplied by the scale of 2 it inherits from its parent.

If you scale any axis of a Game Object to zero, it will be skipped for rendering. This is because a Game Object with a scale of zero has no dimensions, so it cannot be seen. Therefore, to optimize the rendering pass, Phaser will skip those Game Objects entirely.

If you scale a Game Object negatively, an interesting effect happens. The Game Object will appear flipped. For example:

```js
player.scaleX = -1;
```

This will render the Game Object as if it was flipped horizontally. This is handy for characters that need to face in two directions but you only need to store the textures drawn in one direction, using the negative scale them to render the opposites at run-time. Note that Phaser also has a 'Flip Component' that can be used to flip a Game Object without adjusting its scale.

When you scale a texture based Game Object it's important to understand that the renderer will need to 'guess' at any pixels that are now present because of the increased size of the Game Object. For example, if you have a 16x16 texture and you scale it by 4, it will appear as 64x64 on screen. All of those extra pixels that didn't exist before in the original texture are created by the GPU during the rendering process. A similar thing happens if you scale a texture down. The GPU has to decide which pixels to not display and tries to create an average that best represents the orignal image.

Art software can apply special filters when resizing images to create more refined results. WebGL and Canvas favor speed over visual fidelity, as they have to do this every frame. If you see a drop in visual quality worse than you were expecting, consider using a smaller, or larger, texture that was pre-scaled in an art package instead.

### Rotation

The current local rotation of a Game Object is stored in its `rotation` property:

```js
const rotation = player.rotation;
```

The `rotation` value is always in radians. If you prefer to work with degrees, you can use the `angle` property instead:

```js
const angle = player.angle;
```

To set the rotation, or angle, you can use the chainable `setRotation` and `setAngle` methods:

```js
player.setRotation(rotation);
player.setAngle(angle);
```

Or, you can set the `rotation` and `angle` properties directly:

```js
player.rotation = rotation;
player.angle = angle;
```

A rotation of 0 points East, to the right, and 3.14 (or 180 degrees) is West, to the left. South is 1.57, or 90 degrees and North is -1.57 (or -90 degrees). If you visualize the rotation as a circle, the bottom half is positive and the top half is negative. A positive rotation turns the Game Object clockwise.

Rotation in Phaser always takes place around the origin of the Game Object. By default Game Objects rotate around their center. If you change the origin, you change the point of both position and rotation. You cannot set a rotation point apart from the origin.

The rotation of a Game Object is always relative to its parent Container, if it has one.

For example:

```js
container.setRotation(0.75);
```

In the code above, the Container is rotated by 0.75 radians, meaning all of its children will be rotated by the same amount.

```js
container.setRotation(0.75);
child.setRotation(0.75);
```

In this code, the child will be rotated by 1.5 radians in total, because it inherits the rotation from its parent, then adds its own.

The `rotation` property only contains the local rotation value. If you wish to get the sum rotation of the Game Object taking into account all of its ancestors, you can use the `getParentRotation` method:

```js
const rotation = player.getParentRotation();
```

This will return the total rotation of all parent Containers, in radians. If you need the world rotation, then add the Game Objects rotation to the final value:

```js
const rotation = player.getParentRotation() + player.rotation;
```

### Local and World Transforms

The Transform Component has a couple of methods that allow you to return a Transform Matrix instance that has been set to be either the local or world transform for the Game Object.

A Transform Matrix is a matrix used to perform affine transformations. In Phaser, the operations are performed in the order of Translation, Rotation and then Scale, always in that order.

The method `getLocalTransformMatrix` will return a purely local Transform Matrix:

```js
const matrix = player.getLocalTransformMatrix();
```

This matrix will not include any transforms from parent Containers. It will only contain the transforms of the Game Object itself.

The method `getWorldTransformMatrix` will return a Transform Matrix that contains the Game Objects local transforms, multiplied with those of all of its parent Containers:

```js
const matrix = player.getWorldTransformMatrix();
```

Both methods have the option to be passed Transform Matrix instances. If given, the values will be set in those, instead of a new instance being created and returned. If you are calling either of these methods a lot, i.e. in a constant update loop, or en-masse, then you should create some temporary matrices to pass to them, to avoid the constant creation of new objects:

```js
const tempMatrix = new Phaser.GameObjects.Components.TransformMatrix();

player.getLocalTransformMatrix(tempMatrix);
```

Or:

```js
const tempMatrix = new Phaser.GameObjects.Components.TransformMatrix();
const tempParentMatrix = new Phaser.GameObjects.Components.TransformMatrix();

player.getWorldTransformMatrix(tempMatrix, tempParentMatrix);
```

If you only need a position, `getWorldPoint` returns the position of the Game Object in the world, with all of its parent Containers taken into account, as a Vector2:

```js
const point = player.getWorldPoint();
```

`getLocalPoint` goes the other way. It takes a position in the world, and returns where that is within the Game Object, measured from its top-left:

```js
const local = player.getLocalPoint(pointer.worldX, pointer.worldY);
```

## Visible Component

The Visible Component is responsible for setting the visible state of a Game Object.

A Game Object with a visible state of `true` is rendered to the display, whereas one with a visible state of `false` is not. By default, Game Objects have a visible state of `true`.

The current local visible state of a Game Object is stored in its `visible` boolean property:

```js
const visible = player.visible;
```

To set the visible state you can use the chainable `setVisible` method:

```js
player.setVisible(visible);
```

Or, you can set the `visible` boolean directly:

```js
player.visible = false;
```

By default, Game Objects will have a visible state of `true`. This means they will be rendered.

Being able to toggle the visibility of a Game Object is very useful for quickly showing or hiding Game Objects, without impacting their positions or other properties.

Hidden Game Objects are skipped by the renderer, saving cycle time, but still retain their internal position and state. This means that you can hide a Game Object, then make it visible again at a later stage, without having to reposition it or set other properties again.

An invisible Game Object is still updated, however. For example, if you had an animated Sprite that was playing through an animation sequence, then setting it to be invisible would not cause the animation to pause as it would still be updating. The same goes for other actions, such as tweens, or physics collisions. The visible state is purely a rendering toggle.

### Parent Visibility

If a Game Object has a parent Container, then the visible state of the parent will control if any of its children are rendered, or not. An invisible parent will skip rendering of all children, regardless of their own visible settings. However, if the parent is visible, then the child's visibility will be used instead.

## Tutorials

- [Collection Log](https://phaser.io/tutorials/game-mechanics/collection-log): sprites shown as silhouettes with the `FILL` tint mode until they are found
- [Dash with Afterimages and Invulnerability](https://phaser.io/tutorials/game-mechanics/dash): a knight tinted solid cyan while it dashes, with tinted afterimages behind it
- [Turn-Based Combat](https://phaser.io/tutorials/game-mechanics/turn-based-combat): a hit flash made with `setTint` and `setTintMode`, cleared after a short delay
- [Battle Pass](https://phaser.io/tutorials/game-mechanics/battle-pass): a progress bar filled by cropping an image with `setCrop`
- [Isometric View](https://phaser.io/tutorials/game-mechanics/isometric-view): blocks and a player sorted with `setDepth` and placed with `setOrigin`
- [New Game+ (NG+)](https://phaser.io/tutorials/game-mechanics/new-game-plus): a glow filter on the hero and the enemies, with a check for the Canvas Renderer
