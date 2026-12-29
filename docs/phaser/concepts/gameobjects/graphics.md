# Graphics

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/graphics) · [Guide](../../README.md)

A Graphics object draws primitive shapes to your game: rectangles, circles, polygons, lines, arcs and curves. A new Graphics object is empty. To draw to it, set a line style or a fill style, or both, then draw paths and fill or stroke them.

```js
const graphics = this.add.graphics();

graphics.lineStyle(5, 0xff00ff, 1);
graphics.beginPath();
graphics.moveTo(100, 100);
graphics.lineTo(200, 200);
graphics.lineTo(100, 200);
graphics.closePath();
graphics.strokePath();
```

There are also methods which draw and fill or stroke common shapes for you.

```js
graphics.lineStyle(5, 0xff00ff, 1);
graphics.fillStyle(0xffffff, 1);
graphics.fillRect(50, 50, 400, 200);
graphics.strokeRect(50, 50, 400, 200);
```

A Graphics object keeps a list of the commands you gave it, and draws them again every frame. Call `clear` to empty the list.

If you only need one shape, such as a rectangle or a circle, use a [Shape](#shapes) Game Object. A Shape has an origin, a size and bounds, which a Graphics object doesn't.

The two renderers draw a Graphics object in different ways. See [How Graphics and Shapes are drawn](#how-graphics-and-shapes-are-drawn). Nothing is baked to a texture automatically. If a complex drawing never changes, you can bake it yourself. See [Generate texture](#generate-texture).

## Basic usage

### Add graphics object

```js
const graphics = this.add.graphics();
```

or

```js
const graphics = this.add.graphics({
  x: 0,
  y: 0,

  // lineStyle: {
  //     width: 1,
  //     color: 0xffffff,
  //     alpha: 1
  // },
  // fillStyle: {
  //     color: 0xffffff,
  //     alpha: 1
  // },

  // lineJoin: 'miter',
  // miterLimit: 10,
  // hardEdges: false,
  // cleanAlpha: false
});
```

- `lineStyle`, `fillStyle` : The default styles. `clear` puts them back.
- `lineJoin`, `miterLimit` : See [Line joins](#line-joins).
- `hardEdges` : See [Hard edges](#hard-edges).
- `cleanAlpha` : See [Clean alpha](#clean-alpha).

`this.make.graphics(config)` makes a Graphics object which isn't on the display list, unless the config has `add: true`. Use it for a mask shape, or to generate a texture.

```js
const graphics = this.make.graphics();
```

### Custom class

- Define class

  ```js
  class MyGraphics extends Phaser.GameObjects.Graphics {
    constructor(scene, options) {
      super(scene, options);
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

  ```js
  const graphics = new MyGraphics(this, options);
  ```

## Drawing commands

### Set line and fill style

A new Graphics object has a line style and a fill style with an alpha of 0, so it draws nothing until you set a style.

- Set line style

  ```js
  graphics.lineStyle(lineWidth, color, alpha); // color: 0xRRGGBB, alpha: 1
  ```

- Set fill style

  ```js
  graphics.fillStyle(color, alpha); // color: 0xRRGGBB, alpha: 1
  ```

- Set default line style and fill style

  ```js
  graphics.setDefaultStyles({
    lineStyle: {
      width: 1,
      color: 0xffffff,
      alpha: 1,
    },
    fillStyle: {
      color: 0xffffff,
      alpha: 1,
    },
  });
  ```

  `clear` sets the styles back to these.

A style applies to everything drawn after it, until you set another.

A Graphics object can't be filled with a texture. The `setTexture` method of Phaser 3 is gone. Fill with a color or a [gradient](#gradients).

### Line joins

Added in Phaser 4.3. A line join is the shape of the corner where two lines of a stroked path meet. It can be `'miter'` (a sharp point, the default), `'bevel'` (a flat cut) or `'round'`.

```js
const graphics = this.add.graphics();

graphics.lineStyle(12, 0xffcc00);
graphics.lineJoin('round');
graphics.strokePoints([ { x: 50, y: 50 }, { x: 150, y: 80 }, { x: 60, y: 140 } ], true);

graphics.lineJoin(); // back to the default join
```

- `graphics.lineJoin(join)` : Sets the join of the paths stroked after it. Call it with no value to go back to `graphics.defaultLineJoin`.
- `graphics.miterLimit(limit)` : Decides which miter joins come to a point and which are cut off. A miter join on a very sharp corner makes a long spike, and the limit cuts those off. `10` gives every join a point unless the path turns back on itself very sharply. `1` cuts every join off, which is how stroked paths were drawn in WebGL before Phaser 4.3. Call it with no value to go back to `graphics.defaultMiterLimit`.
- `graphics.defaultLineJoin` : The join of every path which hasn't been given one. Default `'miter'`.
- `graphics.defaultMiterLimit` : The miter limit of every path which hasn't been given one. Default `10`.

```js
graphics.miterLimit(2);

graphics.defaultLineJoin = 'bevel';
graphics.defaultMiterLimit = 4;
```

The two defaults are read when the Graphics object renders, so changing one also changes the paths you have already drawn. You can set them in the config: `this.add.graphics({ lineJoin: 'round', miterLimit: 4 })`.

Joins apply to `strokePath`, `strokePoints`, `strokeTriangle`, and a closed `arc` or `slice`. A rectangle from `strokeRect` always has square corners: use `strokeRoundedRect` for round ones. The two ends of an open path are cut square.

> **Note**
>
> In WebGL, joins need `render.sdfShapes` in the game config, which is on by default. Without it, or on a path whose points have different line widths, every join is cut off.

### Gradients

Added in Phaser 4.3. A fill or a line can be a linear or radial gradient, with any number of color stops. They work in both renderers.

```js
const graphics = this.add.graphics();

// A linear gradient from (0, 0) to (0, 300)
graphics.fillLinearGradient(0, 0, 0, 300, [ 0x87ceeb, { color: 0xffffff, offset: 0.6 }, 0x2e8b57 ]);
graphics.fillRect(0, 0, 400, 300);

// A radial gradient around (560, 120), from a radius of 0 to a radius of 100
graphics.fillRadialGradient(560, 120, 0, 100, [ 0xffffff, 0xffcc00, { color: 0xff6600, alpha: 0 } ]);
graphics.fillCircle(560, 120, 100);

// A line with a gradient
graphics.lineLinearGradient(6, 0, 0, 800, 0, [ 0xff006e, 0xffbe0b, 0x3a86ff ]);
graphics.strokeRoundedRect(450, 250, 300, 120, 24);
```

- `graphics.fillLinearGradient(x0, y0, x1, y1, stops)` : A fill which runs from `(x0, y0)` to `(x1, y1)`.
- `graphics.fillRadialGradient(x, y, innerRadius, outerRadius, stops)` : A fill which runs outward from `innerRadius` to `outerRadius`, around `(x, y)`.
- `graphics.lineLinearGradient(lineWidth, x0, y0, x1, y1, stops)` : A line style with a linear gradient.
- `graphics.lineRadialGradient(lineWidth, x, y, innerRadius, outerRadius, stops)` : A line style with a radial gradient.
- `stops` : An array. Each stop is a color, or an object `{ color, alpha, offset }`.
  - `offset` : How far along the gradient the stop is, from 0 to 1. Stops without one are spaced evenly.
  - Two stops with the same offset make a hard edge between two colors.

The positions are in the coordinates of the Graphics object, the same as the shapes you draw. The gradient lies across the whole object, and each shape shows the part of it which it covers. `fillStyle` ends a fill gradient and `lineStyle` ends a line gradient.

The older four-corner gradients are still there. They only work in WebGL, and `generateTexture` doesn't draw them.

```js
graphics.fillGradientStyle(topLeft, topRight, bottomLeft, bottomRight, alpha); // alpha: 1
// graphics.fillGradientStyle(topLeft, topRight, bottomLeft, bottomRight, alphaTopLeft, alphaTopRight, alphaBottomLeft, alphaBottomRight);

graphics.lineGradientStyle(lineWidth, topLeft, topRight, bottomLeft, bottomRight, alpha); // alpha: 1
```

### Clear/Erase all drawings

```js
graphics.clear();
```

This removes every command, and sets the line and fill styles back to the defaults, if you gave any.

### Drawing paths

```js
graphics.beginPath();
graphics.moveTo(x, y);
graphics.lineTo(x, y);
graphics.closePath();
graphics.fillPath(); // = graphics.fill()
graphics.strokePath(); // = graphics.stroke()
```

### Drawing rectangles

```js
graphics.fillRectShape(rect); // rect: {x, y, width, height}
graphics.fillRect(x, y, width, height);
graphics.strokeRectShape(rect); // rect: {x, y, width, height}
graphics.strokeRect(x, y, width, height);
```

### Drawing rounded rectangles

```js
graphics.fillRoundedRect(x, y, width, height, radius);
graphics.strokeRoundedRect(x, y, width, height, radius);
```

- `radius` : A number, or an object `{tl, tr, bl, br}`. Default `20`.
  - Positive value : Convex corner.
  - Negative value : Concave corner.

### Drawing triangles

```js
graphics.fillTriangleShape(triangle); // triangle: {x1, y1, x2, y2, x3, y3}
graphics.fillTriangle(x1, y1, x2, y2, x3, y3);
graphics.strokeTriangleShape(triangle); // triangle: {x1, y1, x2, y2, x3, y3}
graphics.strokeTriangle(x1, y1, x2, y2, x3, y3);
```

### Drawing points

```js
graphics.fillPointShape(point, size); // point: {x, y}
graphics.fillPoint(x, y, size);
```

A point is a filled square, `size` pixels wide. Default `1`.

### Drawing lines

```js
graphics.strokeLineShape(line); // line: {x1, y1, x2, y2}
graphics.lineBetween(x1, y1, x2, y2);
```

### Drawing a series of lines

```js
graphics.strokePoints(points, closeShape, closePath, endIndex); // points: [{x, y}, ...]
graphics.fillPoints(points, closeShape, closePath, endIndex); // points: [{x, y}, ...]
```

- `points` : Array of `{x, y}`
- `closeShape` : When `true`, the shape is closed by joining the last point to the first point.
- `closePath` : When `true`, the path is closed before being stroked.
- `endIndex` : The index of `points` to stop drawing at. Defaults to `points.length`.

### Drawing circles

```js
graphics.fillCircleShape(circle); // circle: {x, y, radius}
graphics.fillCircle(x, y, radius);
graphics.strokeCircleShape(circle); // circle: {x, y, radius}
graphics.strokeCircle(x, y, radius);
```

### Drawing ellipses

```js
graphics.strokeEllipseShape(ellipse, smoothness); // ellipse: Phaser.Geom.Ellipse
graphics.strokeEllipse(x, y, width, height, smoothness);
graphics.fillEllipseShape(ellipse, smoothness); // ellipse: Phaser.Geom.Ellipse
graphics.fillEllipse(x, y, width, height, smoothness);
```

- `smoothness` : The number of points around the ellipse. Default `32`. Below 32 it is drawn as a polygon with that many points.

### Drawing arcs

An arc is part of a path. Begin a path, add the arc, then stroke or fill it. The angles are in radians.

```js
graphics.beginPath();
graphics.arc(x, y, radius, startAngle, endAngle, anticlockwise);
graphics.strokePath();
```

```js
graphics.arc(x, y, radius, startAngle, endAngle, anticlockwise, overshoot);
```

- `anticlockwise` : Default `false`.
- `overshoot` : Draws a little past the end angle, so that a thick stroke joins up. Default `0`.

### Drawing pie-chart slices

`slice` begins and closes its own path. The angles are in radians. Fill or stroke it afterwards.

```js
graphics.slice(x, y, radius, startAngle, endAngle, anticlockwise);
graphics.fillPath();
```

```js
graphics.slice(x, y, radius, startAngle, endAngle, anticlockwise, overshoot);
```

### Transfer

These move, scale and turn everything drawn after them. `save` stores the current state and `restore` puts it back.

```js
graphics.save();
graphics.restore();
graphics.translateCanvas(x, y);
graphics.scaleCanvas(x, y);
graphics.rotateCanvas(radians);
```

### Generate texture

`generateTexture` bakes the Graphics object into a texture. Use the texture with an Image or a Sprite, which is cheaper to draw than a complex Graphics object.

```js
const graphics = this.make.graphics();

graphics.fillStyle(0xffffff);
graphics.fillCircle(16, 16, 16);
graphics.generateTexture('dot', 32, 32);
graphics.destroy();

this.add.image(100, 100, 'dot');
```

- `graphics.generateTexture(key, width, height)`
  - `key` : The key of the new texture, or a canvas element to draw to.
  - `width`, `height` : The size of the texture. They default to the size of the game.

The texture is drawn by the Canvas Renderer, in the coordinates of the Graphics object, so draw from `(0, 0)`. Linear and radial gradients are drawn. The four-corner gradients are not. The method returns the Graphics object, not the texture.

Baking is never automatic. Don't call it for a Graphics object which changes often, as each call draws the whole texture again.

### Create mask

A Graphics object can be the shape of a mask. In WebGL, give it to a Mask filter on the Game Object you want to mask.

```js
const shape = this.make.graphics({ hardEdges: true });

shape.fillStyle(0xffffff);
shape.fillCircle(400, 300, 150);

const image = this.add.image(400, 300, 'photo');

image.enableFilters();
image.filters.external.addMask(shape);
```

In the Canvas Renderer, use a Geometry Mask.

```js
const mask = graphics.createGeometryMask();

image.setMask(mask);
```

`setMask` and Geometry Masks only work in the Canvas Renderer. The Bitmap Mask of Phaser 3 is gone: the Mask filter replaces it. See [Masks](https://phaser.io/oss/docs/phaser/concepts/display/masks.md).

## How Graphics and Shapes are drawn

The Canvas Renderer draws a Graphics object or a Shape with the drawing operations of the canvas context.

Since Phaser 4.3 the WebGL Renderer draws these as signed distance fields: circles, ellipses, arcs, slices, rounded rectangles, stroked rectangles, single lines, and each line of a stroked path. Each one is a single quad, and its edge is worked out for every pixel, so it stays smooth at any size or scale.

Filled rectangles, triangles, polygons, stars, grids, the iso shapes and filled paths are still cut into triangles, and go in the same batch. A Graphics object keeps the triangles of each path it fills, and only cuts the path up again when its points change. There is nothing for you to clear or manage.

To turn signed distance fields off for the whole game, so that every shape is made of triangles:

```js
const config = {
  render: {
    sdfShapes: false,
  },
};
```

To turn them off for one Graphics object or Shape:

```js
graphics.setRenderNodeRole('Submitter', 'BatchHandlerTriFlat');

// And back on
graphics.setRenderNodeRole('Submitter', null);
```

### Hard edges

The edge of a signed distance field shape is smoothed across one pixel. `setHardEdges` makes every pixel fully in or fully out, and the shape stays round. Use it for pixel art, or for a mask which needs a crisp edge.

```js
graphics.setHardEdges(); // graphics.hardEdges = true
graphics.setHardEdges(false);
```

A Shape has the same method. It does nothing in the Canvas Renderer, or to a shape drawn with triangles. The game config settings `pixelArt: true` and `antialiasGL: false` give every shape hard edges.

### Clean alpha

When a Graphics object or a Shape has an alpha below 1, the places where its shapes overlap, or where a stroke lies over a fill, are drawn twice and look darker. `setCleanAlpha` draws the whole object first, then fades it once.

```js
this.add.rectangle(300, 200, 200, 100, 0x3a86ff)
  .setStrokeStyle(16, 0xffbe0b)
  .setAlpha(0.5)
  .setCleanAlpha();
```

- `obj.setCleanAlpha(value)` : `true` by default. Also the `cleanAlpha` property, and `cleanAlpha` in the Graphics config.

It is WebGL only. It enables filters on the object, and costs an extra draw to a framebuffer while the alpha is below 1. At an alpha of 1 it costs nothing.

### Path detail

In WebGL, the points of a path which are very close together on screen are combined. `pathDetailThreshold` is the distance, in pixels. Its default is `render.pathDetailThreshold` in the game config, which is `1`.

```js
graphics.pathDetailThreshold = 2;
```

## Shapes

A Shape is a Game Object which draws one shape, without a texture. You can tween it, scale it, give it input or a physics body, and add it to a Container or Group, as with any other Game Object.

The Shapes are: [Arc](#arc), [Circle](#circle), [Curve](#curve), [Ellipse](#ellipse), [Grid](#grid), [IsoBox](#isobox), [IsoTriangle](#isotriangle), [Line](#line), [Polygon](#polygon), [Rectangle](#rectangle), [Star](#star) and [Triangle](#triangle).

```js
const rect = this.add.rectangle(200, 150, 160, 90, 0x3a86ff);
const circle = this.add.circle(400, 150, 50, 0xff006e);
const star = this.add.star(600, 150, 5, 30, 60, 0xffbe0b);
```

### Every Shape

These are the same for every Shape, except where a Shape says otherwise.

#### Custom class

- Define class

  ```js
  class MyRectangle extends Phaser.GameObjects.Rectangle {
    constructor(scene, x, y, width, height, fillColor, fillAlpha) {
      super(scene, x, y, width, height, fillColor, fillAlpha);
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

  ```js
  const rect = new MyRectangle(this, x, y, width, height, fillColor, fillAlpha);
  ```

Every Shape class is in `Phaser.GameObjects`, and takes the same arguments as its `this.add` method, after the Scene.

#### Color

- Fill color

  - Get

    ```js
    const color = shape.fillColor;
    const alpha = shape.fillAlpha;
    ```

  - Set

    ```js
    shape.setFillStyle(color, alpha); // alpha: 1
    ```

  - Clear

    ```js
    shape.setFillStyle();
    ```

- Stroke color

  - Get

    ```js
    const color = shape.strokeColor;
    const alpha = shape.strokeAlpha;
    const lineWidth = shape.lineWidth;
    ```

  - Set

    ```js
    shape.setStrokeStyle(lineWidth, color, alpha); // alpha: 1
    ```

  - Clear

    ```js
    shape.setStrokeStyle();
    ```

A Shape is only filled if you give it a fill color, and only stroked after `setStrokeStyle`. The `isFilled` and `isStroked` properties say which.

> **Warning**
>
> A Shape has no tint methods. Use `shape.setFillStyle(color, alpha)` to change its color.

#### Gradient

Added in Phaser 4.3. A Shape can be filled or stroked with a linear or radial gradient. The stops are the same as for a [Graphics gradient](#gradients).

```js
this.add.rectangle(200, 500, 200, 100)
  .setFillLinearGradient(0, 0, 200, 0, [ 0xff006e, 0x3a86ff ]);

this.add.circle(500, 500, 55)
  .setFillRadialGradient(36, 32, 4, 84, [ 0xffffff, 0xe63946, 0x5c0a14 ]);

this.add.star(700, 500, 5, 30, 60)
  .setStrokeRadialGradient(6, 60, 60, 0, 60, [ 0xffffff, 0xff7b00 ]);
```

- `shape.setFillLinearGradient(x0, y0, x1, y1, stops)`
- `shape.setFillRadialGradient(x, y, innerRadius, outerRadius, stops)`
- `shape.setStrokeLinearGradient(lineWidth, x0, y0, x1, y1, stops)`
- `shape.setStrokeRadialGradient(lineWidth, x, y, innerRadius, outerRadius, stops)`

For a Rectangle, Arc, Circle, Ellipse, Star and Grid, `(0, 0)` is the top-left of the Shape, whatever its origin. A Line, Triangle, Polygon and Curve use the same coordinates as their points. IsoBox and IsoTriangle have no gradients.

A gradient doesn't change when the size of the Shape does. Call the method again. `setFillStyle` removes a fill gradient and `setStrokeStyle` removes a stroke gradient. The gradients are in the `fillGradient` and `strokeGradient` properties.

#### Line join

Added in Phaser 4.3. The corners of a stroked Shape can be `'miter'` (the default), `'bevel'` or `'round'`. See [Line joins](#line-joins).

```js
this.add.star(300, 300, 5, 30, 70)
  .setStrokeStyle(8, 0xffffff)
  .setLineJoin('round');

this.add.triangle(500, 300, 0, 128, 64, 0, 128, 128)
  .setStrokeStyle(8, 0xffffff)
  .setMiterLimit(4);
```

- `shape.setLineJoin(value)` : Also the `lineJoin` property. Default `'miter'`.
- `shape.setMiterLimit(value)` : Also the `miterLimit` property. Default `10`.
- `shape.setClosePath(value)` : Whether the path is closed when it is stroked. Also the `closePath` property. Default `true`. Some Shapes, such as an Ellipse, are always closed.

A Rectangle always has square corners, unless you call `setRounded`.

#### Alpha

- Get

  ```js
  const alpha = shape.alpha;
  ```

- Set

  ```js
  shape.setAlpha(alpha);
  // shape.alpha = alpha;
  ```

A Shape has one alpha for the whole object. If a stroke and a fill overlap and look darker, see [Clean alpha](#clean-alpha).

#### Display size

- Get

  ```js
  const width = shape.displayWidth;
  const height = shape.displayHeight;
  ```

- Set

  ```js
  shape.setDisplaySize(width, height);
  ```

  or

  ```js
  shape.displayWidth = width;
  shape.displayHeight = height;
  ```

The display size changes the scale of the Shape. `shape.width` and `shape.height` are its size before scaling.

#### Create mask

A Shape can be the shape of a mask, in the same way as a [Graphics object](#create-mask). If the Shape is on the display list, hide it, and the mask still works.

```js
const circle = this.add.circle(400, 300, 150, 0xffffff).setVisible(false);

const image = this.add.image(400, 300, 'photo');

image.enableFilters();
image.filters.external.addMask(circle);
```

In the Canvas Renderer, use `shape.createGeometryMask()` and `setMask`.

### Arc

Draws an arc. You can set its start and end angles, and whether it runs clockwise or anticlockwise. With the default angles it is a full circle. The angles are in degrees.

```js
const arc = this.add.arc(x, y, radius, startAngle, endAngle, anticlockwise, fillColor, fillAlpha);
```

- `radius` : Default `128`.
- `startAngle`, `endAngle` : In degrees. Default `0` and `360`.
- `anticlockwise` : Default `false`.

```js
// A quarter of a circle, stroked without the line which closes it
const arc = this.add.arc(400, 300, 80, 0, 90)
  .setStrokeStyle(6, 0xffffff)
  .setClosePath(false);
```

- Radius

  ```js
  const radius = arc.radius;

  arc.setRadius(radius);
  // arc.radius = radius;
  ```

- Start angle, in degrees

  ```js
  const startAngle = arc.startAngle;

  arc.setStartAngle(startAngle);
  // arc.setStartAngle(startAngle, anticlockwise);
  // arc.startAngle = startAngle;
  ```

- End angle, in degrees

  ```js
  const endAngle = arc.endAngle;

  arc.setEndAngle(endAngle);
  // arc.setEndAngle(endAngle, anticlockwise);
  // arc.endAngle = endAngle;
  ```

- Anticlockwise

  ```js
  const anticlockwise = arc.anticlockwise;

  arc.anticlockwise = true;
  ```

- Iterations

  ```js
  arc.setIterations(0.01);
  // arc.iterations = 0.01;
  ```

  The step between the points of the arc, when it is drawn as a polygon. Default `0.01`. A smaller step makes more points. In WebGL an arc is a signed distance field, which is always smooth, and this value does nothing unless it is above `0.03125`, when the arc is drawn as a polygon.

### Circle

Draws a circle. It is an [Arc](#arc) with the default angles, so it has the same properties and methods.

```js
const circle = this.add.circle(x, y, radius, fillColor, fillAlpha);
```

- `radius` : Default `128`.

```js
circle.setRadius(radius);
// circle.radius = radius;
```

### Curve

Draws a curve from the Curves classes, such as a Spline, a Cubic Bezier or an Ellipse curve. See [Curves and Paths](../curves.md).

```js
const spline = new Phaser.Curves.Spline([ 0, 100, 100, 0, 200, 100, 300, 0 ]);

const curve = this.add.curve(400, 300, spline)
  .setStrokeStyle(4, 0xffffff);
```

```js
const curve = this.add.curve(x, y, curve, fillColor, fillAlpha);
```

- `curve` : A `Phaser.Curves.Curve` object.

- Smoothness

  ```js
  const smoothness = curve.smoothness;

  curve.setSmoothness(smoothness);
  // curve.smoothness = smoothness;
  ```

  The number of points used to draw the curve. Default `32`. More points make a smoother curve.

### Ellipse

Draws an ellipse.

```js
const ellipse = this.add.ellipse(x, y, width, height, fillColor, fillAlpha);
```

- `width`, `height` : Default `128`.

- Size

  ```js
  const width = ellipse.width;
  const height = ellipse.height;

  ellipse.setSize(width, height);
  ```

- Smoothness

  ```js
  const smoothness = ellipse.smoothness;

  ellipse.setSmoothness(smoothness);
  // ellipse.smoothness = smoothness;
  ```

  The number of points around the ellipse. Default `64`. In WebGL an ellipse is a signed distance field, which is always smooth, and this value does nothing unless it is below `32`, when the ellipse is drawn as a polygon.

### Grid

Draws a grid of cells. The cells can have a fill color, and a second fill color for every other cell, which makes a chess board. A stroke draws the lines between the cells.

```js
const grid = this.add.grid(x, y, width, height, cellWidth, cellHeight, fillColor, fillAlpha, strokeFillColor, strokeFillAlpha);
```

- `width`, `height` : The size of the grid. Default `128`.
- `cellWidth`, `cellHeight` : The size of one cell. Default `32`.
- `strokeFillColor`, `strokeFillAlpha` : The color and alpha of the lines between the cells. The lines are 1 pixel wide.

```js
const grid = this.add.grid(400, 300, 320, 320, 40, 40, 0x222222)
  .setAltFillStyle(0x444444)
  .setStrokeStyle(2, 0x000000)
  .setStrokeOutside(true);
```

- Alternating color

  ```js
  const color = grid.altFillColor;
  const alpha = grid.altFillAlpha;

  grid.setAltFillStyle(color, alpha);

  // Clear
  grid.setAltFillStyle();
  ```

  `grid.showAltCells` says whether the alternating cells are drawn.

- The lines between the cells

  ```js
  grid.setStrokeStyle(lineWidth, color, alpha);

  // Clear
  grid.setStrokeStyle();
  ```

  The `outlineFillColor` and `outlineFillAlpha` properties and the `setOutlineStyle` method of Phaser 3 are gone. Use `strokeColor`, `strokeAlpha` and `setStrokeStyle`.

- The lines around the outside of the grid

  ```js
  grid.setStrokeOutside(strokeOutside, strokeOutsideIncomplete);
  ```

  - `strokeOutside` : `true` to stroke the outer edges of the grid as well. Default `false`.
  - `strokeOutsideIncomplete` : Whether to stroke the outer edge of a cell which is cut short, where the cells don't divide the grid evenly. Default `true`.

- Cell padding

  ```js
  grid.setCellPadding(value);
  // grid.cellPadding = value;
  ```

  The space around each cell. The gap between two cells is twice this value. Default `0.5`.

- Cell size

  ```js
  grid.cellWidth = cellWidth;
  grid.cellHeight = cellHeight;
  ```

### IsoBox

An IsoBox is an isometric box. Its top, left and right faces each have their own fill color, and you can choose which faces are drawn. It can't be stroked, and has no gradients.

You can't see an IsoBox from underneath, but you can change the angle of the view with `projection`.

```js
const isoBox = this.add.isobox(x, y, size, height, fillTop, fillLeft, fillRight);
```

- `size` : The width of the box, in pixels. Default `48`. The left and right faces are half this wide.
- `height` : The height of the left and right faces. Default `32`.
- `fillTop`, `fillLeft`, `fillRight` : Default `0xeeeeee`, `0x999999` and `0xcccccc`.

- Colors

  ```js
  isoBox.setFillStyle(fillTop, fillLeft, fillRight);

  // isoBox.fillTop = 0xeeeeee;
  // isoBox.fillLeft = 0x999999;
  // isoBox.fillRight = 0xcccccc;
  ```

- Faces

  ```js
  isoBox.setFaces(showTop, showLeft, showRight); // each true by default

  // isoBox.showTop = true;
  // isoBox.showLeft = true;
  // isoBox.showRight = true;
  ```

- Projection

  ```js
  const projection = isoBox.projection;

  isoBox.setProjection(value);
  // isoBox.projection = value;
  ```

  Default `4`.

### IsoTriangle

An IsoTriangle is an isometric pyramid. It has the colors, faces and projection of an [IsoBox](#isobox), and can point up or down. It can't be stroked, and has no gradients.

```js
const isoTriangle = this.add.isotriangle(x, y, size, height, reversed, fillTop, fillLeft, fillRight);
```

- `size` : The width of the triangle, in pixels. Default `48`.
- `height` : Default `32`.
- `reversed` : `true` for a triangle which points down. Default `false`.
- `fillTop`, `fillLeft`, `fillRight` : Default `0xeeeeee`, `0x999999` and `0xcccccc`. The top face is only drawn when the triangle is reversed.

```js
isoTriangle.setFillStyle(fillTop, fillLeft, fillRight);
isoTriangle.setFaces(showTop, showLeft, showRight);
isoTriangle.setProjection(value);
```

- Reverse

  ```js
  const reversed = isoTriangle.isReversed;

  isoTriangle.setReversed(reversed);
  ```

### Line

Draws a line between two points. A Line can be stroked but not filled.

```js
const line = this.add.line(x, y, x1, y1, x2, y2, strokeColor, strokeAlpha);
```

- `x1`, `y1` : The start of the line. Default `0`, `0`.
- `x2`, `y2` : The end of the line. Default `128`, `0`.

The origin of a Line is 0.5, like other Game Objects. For the two points to be offsets from `x` and `y`, set the origin to 0.

```js
const line = this.add.line(100, 100, 0, 0, 200, 50, 0xffffff)
  .setOrigin(0)
  .setLineWidth(4);
```

- End points

  ```js
  line.setTo(x1, y1, x2, y2);
  ```

- Line width

  ```js
  line.setLineWidth(startWidth, endWidth);
  ```

  - `endWidth` : WebGL only. A different width at the end of the line, for a line which tapers. The Canvas Renderer uses `startWidth` for the whole line.

  Set the width of a Line with `setLineWidth`. In WebGL, the line width given to `setStrokeStyle` is not used.

- Color

  ```js
  line.setStrokeStyle(lineWidth, color, alpha);
  ```

To draw several joined lines, use a [Polygon](#polygon).

### Polygon

Draws a polygon from a list of points. The points can be in any of these formats:

- A string of numbers with a space between each: `'40 0 40 20 100 20 100 80 40 80 40 100 0 50'`
- An array of Vector2 objects, or other objects with `x` and `y` properties: `[new Phaser.Math.Vector2(x1, y1), ...]`
- An array of numbers, in pairs: `[x1, y1, x2, y2, ...]`
- An array of arrays, each with two numbers: `[[x1, y1], [x2, y2], ...]`

```js
const polygon = this.add.polygon(x, y, points, fillColor, fillAlpha);
```

```js
const polygon = this.add.polygon(400, 300, [ 0, 50, 40, 0, 100, 20, 100, 80, 40, 100 ], 0x3a86ff)
  .setStrokeStyle(4, 0xffffff);
```

The `x` and `y` of a Polygon are its center by default. The shape may be drawn away from its origin, depending on where its points are.

> **Note**
>
> `getBounds` gives the wrong bounds if any of the points are negative. Use `Phaser.Geom.Polygon.GetAABB(polygon.geom)` instead, and adjust the position of the Rectangle it returns.

- Set points

  ```js
  polygon.setTo(points);
  ```

- Smooth

  ```js
  polygon.smooth(iterations); // iterations: 1
  ```

  Smooths the points of the polygon. More iterations make it smoother, and add more points.

### Rectangle

Draws a rectangle, with square or rounded corners.

```js
const rect = this.add.rectangle(x, y, width, height, fillColor, fillAlpha);
```

- `width`, `height` : Default `128`.

- Size

  ```js
  const width = rect.width;
  const height = rect.height;

  rect.setSize(width, height);
  ```

  Change the size with `setSize`. Setting `rect.width` or `rect.height` alone doesn't rebuild the shape.

- Rounded corners

  ```js
  rect.setRounded(radius); // radius: 16

  // Square corners again
  rect.setRounded(0);
  ```

  The radius is limited by the shorter side of the rectangle. `rect.isRounded` says whether the corners are rounded, and `rect.radius` is the radius.

### Star

Draws a star. You set the number of points, and the radius of its inner and outer points.

```js
const star = this.add.star(x, y, points, innerRadius, outerRadius, fillColor, fillAlpha);
```

- `points` : The number of points. Default `5`.
- `innerRadius` : Default `32`.
- `outerRadius` : Default `64`.

- Points

  ```js
  const points = star.points;

  star.setPoints(points);
  // star.points = points;
  ```

- Inner radius

  ```js
  const innerRadius = star.innerRadius;

  star.setInnerRadius(innerRadius);
  // star.innerRadius = innerRadius;
  ```

- Outer radius

  ```js
  const outerRadius = star.outerRadius;

  star.setOuterRadius(outerRadius);
  // star.outerRadius = outerRadius;
  ```

### Triangle

Draws a triangle from three points.

```js
const triangle = this.add.triangle(x, y, x1, y1, x2, y2, x3, y3, fillColor, fillAlpha);
```

- `x1`, `y1` : Default `0`, `128`.
- `x2`, `y2` : Default `64`, `0`.
- `x3`, `y3` : Default `128`, `128`.

The `x` and `y` of a Triangle are its center by default. The shape may be drawn away from its origin, depending on where its points are.

- Set vertices

  ```js
  triangle.setTo(x1, y1, x2, y2, x3, y3);
  ```

## Tutorials

- [Automap](https://phaser.io/tutorials/game-mechanics/automap): draws a minimap of visited tiles and corridor walls with `fillRect`, `lineBetween` and `strokePath`
- [Shields](https://phaser.io/tutorials/game-mechanics/shields): draws a shield bubble around a ship with `fillCircle`, `strokeCircle` and `arc`
- [Charge Shot](https://phaser.io/tutorials/game-mechanics/charge-shot): draws a charging orb and its power bar with `fillCircle` and `fillRoundedRect`
- [2D Heightmap Terraforming](https://phaser.io/tutorials/game-mechanics/terraforming): redraws columns of terrain and water with `fillRect` as you sculpt them
- [Fast Travel](https://phaser.io/tutorials/game-mechanics/fast-travel): draws the routes between waypoints on a map with stroked paths
- [Light & Shadow](https://phaser.io/tutorials/game-mechanics/light-and-shadow): builds a room and a light meter from Rectangle Shapes
- [Cooldowns](https://phaser.io/tutorials/game-mechanics/cooldowns): makes ability slots from Circle Shapes with a stroke
- [Tech Tree](https://phaser.io/tutorials/game-mechanics/tech-tree): recolors the boxes of a technology graph with `setFillStyle` and `setStrokeStyle`

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
