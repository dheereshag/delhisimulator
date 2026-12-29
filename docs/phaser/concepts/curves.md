# Curves and Paths

[Original](https://phaser.io/oss/docs/phaser/concepts/curves) · [Guide](../README.md)

A Curve is a line through space which you can ask for points: a straight line, an arc of an ellipse, a Bezier curve or a spline. A Path joins several curves end to end and treats them as one. Use them to move an enemy along a route, lay out a track or a rope, space objects evenly along a line, or draw a smooth line through a set of points.

Curves and Paths are data. They aren't Game Objects, and nothing is drawn until you draw them with a [Graphics](gameobjects/graphics.md) object. All of them are in the `Phaser.Curves` namespace, and every point they return is a `Phaser.Math.Vector2`.

## Quick start

This builds a Path, draws it, and sends a Sprite along it.

```js
const path = this.add.path(50, 300);          // the start point

path.lineTo(250, 150);
path.splineTo([ 400, 500, 550, 200, 700, 450 ]);
path.lineTo(750, 300);

const graphics = this.add.graphics();

graphics.lineStyle(2, 0xffffff);
path.draw(graphics);

const ship = this.add.follower(path, 50, 300, 'ship');

ship.startFollow({
    duration: 5000,
    rotateToPath: true,
    yoyo: true,
    repeat: -1
});
```

## Curves

There are five curves. Each extends `Phaser.Curves.Curve`, so they share the methods in the sections below.

### Line

A straight line between two points.

```js
// From an array: x0, y0, x1, y1
const line = new Phaser.Curves.Line([ 100, 100, 500, 300 ]);

// Or from two Vector2s
const other = new Phaser.Curves.Line(new Phaser.Math.Vector2(100, 100), new Phaser.Math.Vector2(500, 300));

line.p0;    // the start point, a Vector2
line.p1;    // the end point
```

### Ellipse

An ellipse, a circle, or an arc of either. Give the center, the two radii, and the angles the curve starts and ends at.

```js
// A circle with a radius of 100
const circle = new Phaser.Curves.Ellipse(400, 300, 100);

// x, y, xRadius, yRadius, startAngle, endAngle, clockwise, rotation
const arc = new Phaser.Curves.Ellipse(400, 300, 200, 100, 0, 180, false, 0);

// Or from a config object
const ellipse = new Phaser.Curves.Ellipse({
    x: 400,
    y: 300,
    xRadius: 200,
    yRadius: 100,
    startAngle: 0,
    endAngle: 360,
    clockwise: false,
    rotation: 0
});
```

- The angles and the rotation are in degrees. Angle 0 is to the right of the center, and 90 is below it.
- `yRadius` defaults to `xRadius`, `startAngle` to 0 and `endAngle` to 360.
- With `clockwise` set to `false`, the default, the curve runs from the start angle up to the end angle. Set it to `true` and the curve runs the other way around the ellipse.

Its values can be read and changed:

```js
ellipse.x = 300;                // the center. Also y, and p0, the same point as a Vector2
ellipse.xRadius = 150;          // Also yRadius
ellipse.startAngle = 45;        // degrees. Also endAngle
ellipse.clockwise = true;
ellipse.angle = 30;             // the rotation, in degrees
ellipse.rotation = Math.PI;     // the same rotation, in radians

ellipse.setXRadius(150).setYRadius(80).setStartAngle(45).setEndAngle(270);
ellipse.setWidth(300).setHeight(160);       // twice the radii
ellipse.setClockwise(true).setRotation(Math.PI);
```

### Quadratic Bezier

A curve from a start point to an end point, bent towards one control point. The curve doesn't pass through the control point.

```js
// From an array of six numbers: start, control, end
const curve = new Phaser.Curves.QuadraticBezier([ 100, 400, 300, 100, 500, 400 ]);

// Or from three Vector2s, in the same order
const start = new Phaser.Math.Vector2(100, 400);
const control = new Phaser.Math.Vector2(300, 100);
const end = new Phaser.Math.Vector2(500, 400);

const other = new Phaser.Curves.QuadraticBezier(start, control, end);

curve.p0;   // start
curve.p1;   // control
curve.p2;   // end
```

### Cubic Bezier

A curve with two control points, which can bend twice, as an S shape does.

```js
// From an array of eight numbers: start, control 1, control 2, end
const curve = new Phaser.Curves.CubicBezier([ 100, 400, 200, 100, 400, 100, 500, 400 ]);

// Or from four Vector2s, in the same order
const start = new Phaser.Math.Vector2(100, 400);
const control1 = new Phaser.Math.Vector2(200, 100);
const control2 = new Phaser.Math.Vector2(400, 100);
const end = new Phaser.Math.Vector2(500, 400);

const other = new Phaser.Curves.CubicBezier(start, control1, control2, end);

curve.p0;   // start
curve.p1;   // control 1
curve.p2;   // control 2
curve.p3;   // end
```

### Spline

A smooth curve which passes through every one of its points, in order. It is the one to use for a route through a list of waypoints.

```js
// Points as a flat list of numbers
const spline = new Phaser.Curves.Spline([ 50, 300, 200, 100, 400, 500, 600, 200, 750, 300 ]);

// Or as pairs, or as Vector2s
const fromPairs = new Phaser.Curves.Spline([ [ 50, 300 ], [ 200, 100 ], [ 400, 500 ] ]);
const fromVectors = new Phaser.Curves.Spline([ new Phaser.Math.Vector2(50, 300), new Phaser.Math.Vector2(200, 100) ]);

spline.points;                  // its points, an array of Vector2s

spline.addPoint(700, 100);      // returns the new Vector2
spline.addPoints([ 750, 300, 780, 500 ]);
```

## Points on a curve

A position on a curve is a number from 0, the start, to 1, the end. There are two ways to turn it into a point.

```js
curve.getPoint(0.5);        // by the curve's own math
curve.getPointAt(0.5);      // by distance along the curve
```

`getPointAt(0.5)` is half way along the length of the curve. `getPoint(0.5)` is not, on most curves: its points bunch up in the tight bends of a Bezier curve, and around the points of a Spline which are close together. Use `getPointAt` to move something at a steady speed. On a Line the two are the same.

Both take a Vector2 as a second argument, and fill it in and return it. Pass one when you call them every frame, so a new Vector2 isn't made each time.

```js
const position = new Phaser.Math.Vector2();

curve.getPointAt(0.25, position);
```

Several points at once, as an array of Vector2s:

```js
curve.getPoints(32);            // 33 points, by the curve's own math
curve.getSpacedPoints(32);      // 33 points, evenly spaced along the curve
curve.getDistancePoints(20);    // evenly spaced points, about 20 pixels apart

curve.getStartPoint();
curve.getEndPoint();
curve.getRandomPoint();
```

`getPoints` and `getSpacedPoints` take the number of divisions, and return one more point than that. Both can take a distance in pixels as their second argument in place of it: `curve.getSpacedPoints(0, 20)` gives a point every 20 pixels or so.

This places 12 coins evenly along a curve:

```js
curve.getSpacedPoints(11).forEach((point) => {
    this.add.image(point.x, point.y, 'coin');
});
```

## Tangents

The tangent is the direction a curve is heading in at a position. It is a Vector2 with a length of 1. Use it to turn an object to face along the curve.

```js
curve.getTangent(0.5);                      // matches getPoint
curve.getTangentAt(0.5);                    // matches getPointAt

const tangent = curve.getTangentAt(0.5);

sprite.rotation = tangent.angle();          // in radians
```

## Length and bounds

```js
const length = curve.getLength();           // in pixels

const bounds = curve.getBounds();           // a Phaser.Geom.Rectangle around the curve

// The value to give getPoint for the position 150 pixels along the curve
const t = curve.getTFromDistance(150);
const point = curve.getPoint(t);
```

A curve measures its length by adding up short straight steps along itself, and keeps the result. `curve.arcLengthDivisions` is the number of steps, 100 by default.

## Change a curve

The points of a curve are Vector2s, so you can move them. Because the lengths are kept, tell the curve when it has changed, or `getPointAt`, `getSpacedPoints` and `getLength` use the old shape.

```js
const curve = new Phaser.Curves.CubicBezier([ 100, 400, 200, 100, 400, 100, 500, 400 ]);

curve.p1.set(200, 500);         // move the first control point

curve.updateArcLengths();
```

If the curve is part of a Path, update the Path as well, after the curve:

```js
path.updateArcLengths();
```

## Paths

A `Phaser.Curves.Path` is a list of curves which acts as one. `this.add.path(x, y)` makes one, starting at that point. It is the same as `new Phaser.Curves.Path(x, y)`.

```js
const path = this.add.path(100, 500);
```

### Add curves

Each of these adds a curve which starts where the Path ends, and returns the Path, so they chain.

```js
path.lineTo(300, 100);

// End point first, then the control point
path.quadraticBezierTo(500, 400, 400, 100);

// End point first, then the two control points
path.cubicBezierTo(700, 100, 550, 400, 650, 400);

// A spline through these points, starting from the end of the path
path.splineTo([ 750, 300, 600, 500 ]);

// xRadius, yRadius, startAngle, endAngle, clockwise, rotation. All angles in degrees
path.ellipseTo(50, 80, 0, 270, false, 0);

// A full circle: radius, clockwise, rotation
path.circleTo(40);
```

- With numbers, `quadraticBezierTo` and `cubicBezierTo` take the end point first. With `Phaser.Math.Vector2` objects, the order is the control points and then the end: `quadraticBezierTo(control, end)` and `cubicBezierTo(control1, control2, end)`.
- `lineTo` also takes a Vector2, or an object with `x` and `y`.
- `splineTo` adds the end of the Path to the front of the array you give it, so don't use that array again.
- `ellipseTo` and `circleTo` have no center to set. The ellipse is placed so that its start angle sits on the end of the Path.

A curve you made yourself is added with `add`. It doesn't have to start where the Path ends.

```js
path.add(new Phaser.Curves.Line([ 100, 100, 300, 100 ]));

path.curves;        // the curves of the path, an array
```

### Gaps

`moveTo` moves the end of the Path without adding a curve, so the next curve starts somewhere else.

```js
const path = this.add.path(100, 100);

path.lineTo(300, 100);
path.moveTo(400, 300);
path.lineTo(600, 300);
```

The gap has no length. `path.draw` leaves it empty, and anything following the Path jumps across it.

### Close a path

`closePath` adds a line from the end of the Path back to its start, if they aren't already at the same point. The Path must have a curve in it.

```js
const path = this.add.path(100, 100);

path.lineTo(500, 100);
path.lineTo(300, 400);
path.closePath();
```

`path.autoClose = true` doesn't add a curve. It makes `getPoints` and `getSpacedPoints` repeat the first point at the end of the array.

## Points on a path

A Path has the same reading methods as a curve. A position from 0 to 1 is a distance along the whole Path, whichever curves it crosses, so 0.5 is half way along its length.

```js
const point = path.getPoint(0.5);           // a Vector2. Takes one to fill in as a second argument
const tangent = path.getTangent(0.5);       // the direction there

path.getLength();                           // the length of the whole path, in pixels
path.getSpacedPoints(40);                   // 41 points, evenly spaced along the path
path.getPoints(12);                         // points along each curve in turn, for drawing. Not evenly spaced
path.getRandomPoint();
path.getStartPoint();
path.getEndPoint();
path.getBounds();                           // a Phaser.Geom.Rectangle
path.getCurveAt(0.5);                       // the curve at that position
```

`path.getPoint` returns `null` for a position above 1, and for a Path with no curves.

## Draw a curve

`draw` strokes a curve, or every curve of a Path, onto a Graphics object, in its current line style.

```js
const graphics = this.add.graphics();

graphics.lineStyle(4, 0x00ff00);

curve.draw(graphics);
path.draw(graphics);
```

The second argument is the number of points used to draw each curve, 32 by default. Raise it for a long curve which looks angular.

```js
path.draw(graphics, 64);
```

`path.draw` strokes each curve by itself, so a thick line shows a notch where two curves meet at a corner. To stroke the Path as one line, with joins at its corners, take its points and stroke those:

```js
graphics.lineStyle(12, 0x00ff00);
graphics.strokePoints(path.getPoints(32));
```

A closed Path can be filled in the same way. The second argument closes the shape.

```js
graphics.fillStyle(0x0000aa);
graphics.fillPoints(path.getPoints(32), true);
```

Both of these join across a gap made by `moveTo`.

To see what you are editing, draw the points of a curve as well:

```js
graphics.fillStyle(0xff0000);

spline.points.forEach((point) => {
    graphics.fillCircle(point.x, point.y, 6);
});
```

A Graphics object keeps what was drawn on it. Call `graphics.clear()` before you draw a curve which has changed.

A single curve can also be shown with the Curve Shape Game Object, `this.add.curve(x, y, curve)`. See [Graphics and Shapes](gameobjects/graphics.md#curve).

## Follow a path

A PathFollower is a Sprite which moves along a Path by itself. `this.add.follower` makes one, and `startFollow` sets it off.

```js
const path = this.add.path(100, 100).lineTo(700, 100).lineTo(700, 500);

const enemy = this.add.follower(path, 100, 100, 'enemy');

enemy.startFollow({
    duration: 4000,
    rotateToPath: true
});
```

See [PathFollower](gameobjects/path-follower.md) for its config and methods.

To move anything else along a Path or a curve, such as a Container, a Text or a camera, tween a number from 0 to 1 and read the point each time it changes.

```js
const path = this.add.path(100, 300).splineTo([ 300, 100, 500, 500, 700, 300 ]);

const position = new Phaser.Math.Vector2();
const tangent = new Phaser.Math.Vector2();
const label = this.add.text(0, 0, 'Hello');

this.tweens.addCounter({
    from: 0,
    to: 1,
    duration: 3000,
    yoyo: true,
    repeat: -1,
    onUpdate: (tween) => {
        const t = tween.getValue();

        path.getPoint(t, position);
        path.getTangent(t, tangent);

        label.setPosition(position.x, position.y);
        label.setRotation(tangent.angle());
    }
});
```

Keep the value from 0 to 1. An ease which overshoots, such as `Back` or `Elastic`, goes past 1, where `path.getPoint` returns `null`.

## Save and load

A Path and every curve has `toJSON`, which returns a plain object you can save. Give that object to a new Path to build it again.

```js
const data = path.toJSON();
const json = JSON.stringify(data);

const copy = new Phaser.Curves.Path(JSON.parse(json));
```

```js
// preload
this.load.json('route', 'assets/route.json');

// create
const route = new Phaser.Curves.Path(this.cache.json.get('route'));
```

A single curve is rebuilt with the `fromJSON` function of its class.

```js
const data = spline.toJSON();

const copy = Phaser.Curves.Spline.fromJSON(data);
```

The gaps made by `moveTo` are saved and loaded with the Path.

## Destroy a path

```js
path.destroy();
```

## Tutorials

- [Formation and Dive](https://phaser.io/tutorials/game-mechanics/formation-and-dive): sends aliens down a Spline towards the player, and turns them with `getTangent`
- [Tower Defence Placement & Range Targeting](https://phaser.io/tutorials/game-mechanics/tower-defense-placement): uses a Spline as the road, and its points to keep towers off it
- [Bonus Stage](https://phaser.io/tutorials/game-mechanics/bonus-stage): flies targets along figure-of-eight curves worked out by hand, with no Curve object
- [Patrol Routes](https://phaser.io/tutorials/game-mechanics/patrol-routes): moves a guard around a loop of waypoints by hand, from one number for its position
