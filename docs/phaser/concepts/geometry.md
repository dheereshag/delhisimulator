# Geometry

[Original](https://phaser.io/oss/docs/phaser/concepts/geometry) · [Guide](../README.md)

Phaser has a set of geometry classes in `Phaser.Geom`: Circle, Ellipse, Line, Polygon, Rectangle and Triangle. The physics and input systems use them, and you can use them in your own games.

Each class has methods, and a set of static functions on its namespace, such as `Phaser.Geom.Rectangle.Union`. With them you can check if a point is inside a circle, get the bounds of an ellipse, or find the nearest point on a line.

`Phaser.Geom.Intersects` holds the intersection functions. They test one shape against another, such as a Circle against a Rectangle, and can return the points where the edges cross.

The geometry classes are not Game Objects. You cannot add them to the Display List, and they have no texture. They are data. To draw one, pass it to a [Graphics](gameobjects/graphics.md) object, as shown in each section below.

Every function which gives you a point, such as `getPoint`, `getPoints` and `getRandomPoint`, returns a `Phaser.Math.Vector2`. See [Vector](math.md#vector).

A shape also works as the hit area of a Game Object. Pass it to `setInteractive` with the shape's `Contains` function. The shape is in the local space of the Game Object:

```js
const sprite = this.add.sprite(400, 300, 'ball');

sprite.setInteractive(new Phaser.Geom.Circle(32, 32, 32), Phaser.Geom.Circle.Contains);
```

## Circle

### Create circle

The `x` and `y` are the center of the circle.

```js
const circle = new Phaser.Geom.Circle(400, 300, 100); // x, y, radius
```

### Clone circle

```js
const circle2 = Phaser.Geom.Circle.Clone(circle);
```

### Draw on Graphics object

- Fill shape

  ```js
  const graphics = this.add.graphics();

  graphics.fillStyle(0x00ff00, 1); // color, alpha
  graphics.fillCircleShape(circle);
  ```

- Stroke shape

  ```js
  graphics.lineStyle(2, 0xffffff, 1); // lineWidth, color, alpha
  graphics.strokeCircleShape(circle);
  ```

### Set circle properties

- All properties

  ```js
  circle.setTo(400, 300, 100); // x, y, radius
  ```

  or copy them from another circle:

  ```js
  Phaser.Geom.Circle.CopyFrom(source, dest);
  ```

  Both circles must already exist.

- Position

  ```js
  circle.setPosition(400, 300);
  ```

  or

  ```js
  circle.x = 400;
  circle.y = 300;
  ```

  or set an edge, which moves the circle and keeps its radius:

  ```js
  circle.left = 0;   // circle.x is now the radius
  circle.top = 0;    // circle.y is now the radius
  // circle.right = 800;
  // circle.bottom = 600;
  ```

  or move it by an amount:

  ```js
  Phaser.Geom.Circle.Offset(circle, 10, 20);      // circle.x += 10, circle.y += 20
  Phaser.Geom.Circle.OffsetPoint(circle, vector); // circle.x += vector.x, circle.y += vector.y
  ```

- Radius

  ```js
  circle.radius = 50;
  ```

  or

  ```js
  circle.diameter = 100; // diameter = 2 * radius
  ```

### Get properties

- Position

  ```js
  const x = circle.x;
  const y = circle.y;
  const left = circle.left;
  const right = circle.right;
  const top = circle.top;
  const bottom = circle.bottom;
  ```

- Radius

  ```js
  const radius = circle.radius;
  const diameter = circle.diameter;
  ```

- Bounds

  ```js
  const bounds = Phaser.Geom.Circle.GetBounds(circle);
  // Phaser.Geom.Circle.GetBounds(circle, bounds); // store the result in a Rectangle you already have
  ```

  - `bounds` : A [Rectangle](#rectangle).

- Area

  ```js
  const area = Phaser.Geom.Circle.Area(circle);
  ```

- Circumference

  ```js
  const circumference = Phaser.Geom.Circle.Circumference(circle);
  ```

- Type

  ```js
  const type = circle.type; // Phaser.Geom.CIRCLE, which is 0
  ```

### Point(s) & shape

- Get a point on the edge of the circle

  ```js
  const point = circle.getPoint(t);
  // circle.getPoint(t, out);
  ```

  - `t` : A value between 0 and 1, where 0 is 0 degrees, 0.5 is 180 degrees and 1 is 360 degrees around the circle.
  - `out` : A Vector2 to store the result in. If not given, a new Vector2 is created.

  or get it from an angle:

  ```js
  const point = Phaser.Geom.Circle.CircumferencePoint(circle, angle); // angle in radians
  // Phaser.Geom.Circle.CircumferencePoint(circle, angle, out);
  ```

- Get a random point inside the circle

  ```js
  const point = circle.getRandomPoint();
  // circle.getRandomPoint(out);
  ```

- Get points around the edge of the circle

  - A set number of points:

    ```js
    const points = circle.getPoints(quantity);
    // circle.getPoints(quantity, null, output);
    ```

  - A point every `stepRate` pixels:

    ```js
    const points = circle.getPoints(0, stepRate);
    // circle.getPoints(0, stepRate, output);
    ```

  - `output` : An array to add the points to. If not given, a new array is created.
  - `stepRate` : The quantity is the circumference of the circle divided by the `stepRate`.

- Point is inside the circle

  ```js
  const isInside = circle.contains(x, y);
  ```

  or

  ```js
  const isInside = Phaser.Geom.Circle.ContainsPoint(circle, vector);
  ```

- Rectangle is inside the circle

  ```js
  const isInside = Phaser.Geom.Circle.ContainsRect(circle, rect); // all 4 corners are inside
  ```

### Empty

- Set empty

  ```js
  circle.setEmpty(); // circle.radius = 0
  ```

- Is empty

  ```js
  const isEmpty = circle.isEmpty(); // circle.radius <= 0
  ```

A circle with a radius of zero or less contains no points.

### Equal

```js
const isEqual = Phaser.Geom.Circle.Equals(circle1, circle2);
```

The position and radius are equal.

### Intersection

#### Circle to [circle](#circle)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.CircleToCircle(circleA, circleB);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetCircleToCircle(circleA, circleB);
  // Phaser.Geom.Intersects.GetCircleToCircle(circleA, circleB, out);
  ```

  The result is an array of Vector2 objects, which is empty if the shapes don't intersect. The same is true of every `Get` function below which returns points.

#### Circle to [rectangle](#rectangle)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.CircleToRectangle(circle, rect);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetCircleToRectangle(circle, rect);
  // Phaser.Geom.Intersects.GetCircleToRectangle(circle, rect, out);
  ```

#### Circle to [triangle](#triangle)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.TriangleToCircle(triangle, circle);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetTriangleToCircle(triangle, circle);
  // Phaser.Geom.Intersects.GetTriangleToCircle(triangle, circle, out);
  ```

#### Circle to [line](#line)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.LineToCircle(line, circle);
  // Phaser.Geom.Intersects.LineToCircle(line, circle, nearest);
  ```

  - `nearest` : A Vector2. If given, it is set to the point on the line nearest to the circle.

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetLineToCircle(line, circle);
  // Phaser.Geom.Intersects.GetLineToCircle(line, circle, out);
  ```

## Ellipse

### Create ellipse

The `x` and `y` are the center of the ellipse.

```js
const ellipse = new Phaser.Geom.Ellipse(400, 300, 200, 100); // x, y, width, height
```

### Clone ellipse

```js
const ellipse2 = Phaser.Geom.Ellipse.Clone(ellipse);
```

### Draw on Graphics object

- Fill shape

  ```js
  const graphics = this.add.graphics();

  graphics.fillStyle(0x00ff00, 1); // color, alpha
  graphics.fillEllipseShape(ellipse);
  ```

- Stroke shape

  ```js
  graphics.lineStyle(2, 0xffffff, 1); // lineWidth, color, alpha
  graphics.strokeEllipseShape(ellipse);
  ```

### Set properties

- All properties

  ```js
  ellipse.setTo(400, 300, 200, 100); // x, y, width, height
  ```

  or copy them from another ellipse:

  ```js
  Phaser.Geom.Ellipse.CopyFrom(source, dest);
  ```

  Both ellipses must already exist.

- Position

  ```js
  ellipse.setPosition(400, 300);
  ```

  or

  ```js
  ellipse.x = 400;
  ellipse.y = 300;
  ```

  or set an edge, which moves the ellipse and keeps its size:

  ```js
  ellipse.left = 0;   // ellipse.x is now half the width
  ellipse.top = 0;    // ellipse.y is now half the height
  // ellipse.right = 800;
  // ellipse.bottom = 600;
  ```

  or move it by an amount:

  ```js
  Phaser.Geom.Ellipse.Offset(ellipse, 10, 20);      // ellipse.x += 10, ellipse.y += 20
  Phaser.Geom.Ellipse.OffsetPoint(ellipse, vector); // ellipse.x += vector.x, ellipse.y += vector.y
  ```

- Width, height

  ```js
  ellipse.setSize(200, 100);
  // ellipse.setSize(200); // height = width
  ```

  or

  ```js
  ellipse.width = 200;
  ellipse.height = 100;
  ```

### Get properties

- Position

  ```js
  const x = ellipse.x;
  const y = ellipse.y;
  const left = ellipse.left;
  const right = ellipse.right;
  const top = ellipse.top;
  const bottom = ellipse.bottom;
  ```

- Width, height

  ```js
  const width = ellipse.width;
  const height = ellipse.height;
  ```

- Radius

  ```js
  const minor = ellipse.getMinorRadius(); // half the smaller of the width and height
  const major = ellipse.getMajorRadius(); // half the larger of the width and height
  ```

- Bounds

  ```js
  const bounds = Phaser.Geom.Ellipse.GetBounds(ellipse);
  // Phaser.Geom.Ellipse.GetBounds(ellipse, bounds); // store the result in a Rectangle you already have
  ```

  - `bounds` : A [Rectangle](#rectangle).

- Area

  ```js
  const area = Phaser.Geom.Ellipse.Area(ellipse);
  ```

- Circumference

  ```js
  const circumference = Phaser.Geom.Ellipse.Circumference(ellipse);
  ```

- Type

  ```js
  const type = ellipse.type; // Phaser.Geom.ELLIPSE, which is 1
  ```

### Point(s) & shape

- Get a point on the edge of the ellipse

  ```js
  const point = ellipse.getPoint(t);
  // ellipse.getPoint(t, out);
  ```

  - `t` : A value between 0 and 1, where 0 is 0 degrees, 0.5 is 180 degrees and 1 is 360 degrees around the ellipse.
  - `out` : A Vector2 to store the result in. If not given, a new Vector2 is created.

  or get it from an angle:

  ```js
  const point = Phaser.Geom.Ellipse.CircumferencePoint(ellipse, angle); // angle in radians
  // Phaser.Geom.Ellipse.CircumferencePoint(ellipse, angle, out);
  ```

- Get a random point inside the ellipse

  ```js
  const point = ellipse.getRandomPoint();
  // ellipse.getRandomPoint(out);
  ```

- Get points around the edge of the ellipse

  - A set number of points:

    ```js
    const points = ellipse.getPoints(quantity);
    // ellipse.getPoints(quantity, null, output);
    ```

  - A point every `stepRate` pixels:

    ```js
    const points = ellipse.getPoints(0, stepRate);
    // ellipse.getPoints(0, stepRate, output);
    ```

  - `output` : An array to add the points to. If not given, a new array is created.
  - `stepRate` : The quantity is the circumference of the ellipse divided by the `stepRate`.

- Point is inside the ellipse

  ```js
  const isInside = ellipse.contains(x, y);
  ```

  or

  ```js
  const isInside = Phaser.Geom.Ellipse.ContainsPoint(ellipse, vector);
  ```

- Rectangle is inside the ellipse

  ```js
  const isInside = Phaser.Geom.Ellipse.ContainsRect(ellipse, rect); // all 4 corners are inside
  ```

### Empty

- Set empty

  ```js
  ellipse.setEmpty(); // ellipse.width = 0, ellipse.height = 0
  ```

- Is empty

  ```js
  const isEmpty = ellipse.isEmpty(); // ellipse.width <= 0 || ellipse.height <= 0
  ```

An ellipse with a width or height of zero or less contains no points.

### Equal

```js
const isEqual = Phaser.Geom.Ellipse.Equals(ellipse1, ellipse2);
```

The position, width and height are equal.

## Line

### Create line

```js
const line = new Phaser.Geom.Line(100, 100, 500, 300); // x1, y1, x2, y2
```

### Clone line

```js
const line2 = Phaser.Geom.Line.Clone(line);
```

### Draw on Graphics object

```js
const graphics = this.add.graphics();

graphics.lineStyle(2, 0xffffff, 1); // lineWidth, color, alpha
graphics.strokeLineShape(line);
```

### Set properties

- All properties

  ```js
  line.setTo(100, 100, 500, 300); // x1, y1, x2, y2
  ```

  or from two objects which have `x` and `y` properties, such as two sprites:

  ```js
  line.setFromObjects(player, enemy);
  ```

  or copy them from another line:

  ```js
  Phaser.Geom.Line.CopyFrom(source, dest);
  ```

- Position

  ```js
  line.x1 = 100;
  line.y1 = 100;
  line.x2 = 500;
  line.y2 = 300;
  ```

  or set an edge, which moves one end of the line:

  ```js
  line.left = 0;     // moves the end with the smaller x
  line.top = 0;      // moves the end with the smaller y
  line.right = 800;  // moves the end with the larger x
  line.bottom = 600; // moves the end with the larger y
  ```

  - Move both ends by an amount

    ```js
    Phaser.Geom.Line.Offset(line, 10, 20);
    // line.x1 += 10, line.y1 += 20, line.x2 += 10, line.y2 += 20
    ```

  - Set the center position

    ```js
    Phaser.Geom.Line.CenterOn(line, 400, 300);
    ```

- Start point, angle, length

  ```js
  Phaser.Geom.Line.SetToAngle(line, x, y, angle, length);
  ```

  - `x`, `y` : The start point.
  - `angle` : The angle of the line, in **radians**. Use `Phaser.Math.DegToRad(degrees)` to convert from degrees.
  - `length` : The length of the line.

- Rotate

  - Rotate around the **midpoint** of the line

    ```js
    Phaser.Geom.Line.Rotate(line, angle);
    ```

  - Rotate around a point

    ```js
    Phaser.Geom.Line.RotateAroundPoint(line, vector, angle);
    ```

    or

    ```js
    Phaser.Geom.Line.RotateAroundXY(line, x, y, angle);
    ```

  The `angle` is the amount to rotate by, in **radians**.

- Extend

  ```js
  Phaser.Geom.Line.Extend(line, left, right);
  ```

  - `left` : The amount to extend the start of the line by. A negative value shortens it.
  - `right` : The amount to extend the end of the line by. If not given, it is the same as `left`.

Each of these static functions changes the line you give it, and returns it.

### Get properties

- Position

  ```js
  const x1 = line.x1;
  const y1 = line.y1;
  const x2 = line.x2;
  const y2 = line.y2;
  const left = line.left;     // min(x1, x2)
  const right = line.right;   // max(x1, x2)
  const top = line.top;       // min(y1, y2)
  const bottom = line.bottom; // max(y1, y2)
  ```

  - Start point

    ```js
    const start = line.getPointA(); // a Vector2
    // line.getPointA(out);
    ```

  - End point

    ```js
    const end = line.getPointB(); // a Vector2
    // line.getPointB(out);
    ```

  - Middle point

    ```js
    const middle = Phaser.Geom.Line.GetMidPoint(line); // a Vector2
    // Phaser.Geom.Line.GetMidPoint(line, out);
    ```

- Length

  ```js
  const length = Phaser.Geom.Line.Length(line);
  ```

  - Width : Abs(x1 - x2)

    ```js
    const width = Phaser.Geom.Line.Width(line);
    ```

  - Height : Abs(y1 - y2)

    ```js
    const height = Phaser.Geom.Line.Height(line);
    ```

- Slope

  - Slope : (y2 - y1) / (x2 - x1)

    ```js
    const slope = Phaser.Geom.Line.Slope(line);
    ```

  - Perpendicular slope : -((x2 - x1) / (y2 - y1))

    ```js
    const perpSlope = Phaser.Geom.Line.PerpSlope(line);
    ```

- Angle

  - Angle of the line, in **radians**

    ```js
    const angle = Phaser.Geom.Line.Angle(line);
    ```

    Use `Phaser.Math.RadToDeg(angle)` to convert it to degrees.

  - Normal angle, which is the angle of the line minus 90 degrees, in radians

    ```js
    const normalAngle = Phaser.Geom.Line.NormalAngle(line);
    ```

  - Normal vector, which has a length of 1

    ```js
    const normal = Phaser.Geom.Line.GetNormal(line); // a Vector2
    // Phaser.Geom.Line.GetNormal(line, out);
    ```

    or

    ```js
    const normalX = Phaser.Geom.Line.NormalX(line);
    const normalY = Phaser.Geom.Line.NormalY(line);
    ```

  - Reflect angle, which is the angle at which `lineA` bounces off `lineB`, in radians

    ```js
    const reflectAngle = Phaser.Geom.Line.ReflectAngle(lineA, lineB);
    ```

- Type

  ```js
  const type = line.type; // Phaser.Geom.LINE, which is 2
  ```

### Point(s) & shape

- Get a point on the line

  ```js
  const point = line.getPoint(t);
  // line.getPoint(t, out);
  ```

  - `t` : A value between 0 and 1, where 0 is the start, 0.5 is the middle and 1 is the end of the line.
  - `out` : A Vector2 to store the result in. If not given, a new Vector2 is created.

- Get a random point on the line

  ```js
  const point = line.getRandomPoint();
  // line.getRandomPoint(out);
  ```

- Get points along the line

  - A set number of points:

    ```js
    const points = line.getPoints(quantity);
    // line.getPoints(quantity, null, output);
    ```

  - A point every `stepRate` pixels:

    ```js
    const points = line.getPoints(0, stepRate);
    // line.getPoints(0, stepRate, output);
    ```

  - `output` : An array to add the points to. If not given, a new array is created.

  The first point is the start of the line. The end of the line is not included.

- Get points using _Bresenham_'s line algorithm

  ```js
  const points = Phaser.Geom.Line.BresenhamPoints(line);
  // Phaser.Geom.Line.BresenhamPoints(line, stepRate, results);
  ```

  This returns every whole-number coordinate on the line, as plain `{ x, y }` objects. It is useful for lines on a grid of tiles. A `stepRate` of 2 returns every other coordinate.

- Get points using an ease

  ```js
  const points = Phaser.Geom.Line.GetEasedPoints(line, ease, quantity);
  // Phaser.Geom.Line.GetEasedPoints(line, ease, quantity, collinearThreshold, easeParams);
  ```

  - `ease` : The name of an [ease function](tweens.md#easing-equations), such as `'Quad.easeIn'`, or a function of the form `function (t) { return value; }`.
  - `quantity` : The number of points to return.
  - `collinearThreshold` : If given, points closer together than this distance are removed, so fewer points may be returned.
  - `easeParams` : An array of parameters to pass to the ease.

- Get the nearest point on the line to another point

  ```js
  const point = Phaser.Geom.Line.GetNearestPoint(line, vector);
  // Phaser.Geom.Line.GetNearestPoint(line, vector, out);
  ```

  The line is treated as if it has no ends, so the result can lie beyond the start or the end.

- Get the shortest distance from the line to a point

  ```js
  const distance = Phaser.Geom.Line.GetShortestDistance(line, vector);
  ```

  This returns `false` if the line has no length.

### Equal

```js
const isEqual = Phaser.Geom.Line.Equals(line1, line2);
```

x1, y1, x2 and y2 are equal.

### Intersection

#### Line to [circle](#circle)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.LineToCircle(line, circle);
  // Phaser.Geom.Intersects.LineToCircle(line, circle, nearest);
  ```

  - `nearest` : A Vector2. If given, it is set to the point on the line nearest to the circle.

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetLineToCircle(line, circle);
  // Phaser.Geom.Intersects.GetLineToCircle(line, circle, out);
  ```

#### Line to [rectangle](#rectangle)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.LineToRectangle(line, rect);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetLineToRectangle(line, rect);
  // Phaser.Geom.Intersects.GetLineToRectangle(line, rect, out);
  ```

#### Line to [triangle](#triangle)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.TriangleToLine(triangle, line);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetTriangleToLine(triangle, line);
  // Phaser.Geom.Intersects.GetTriangleToLine(triangle, line, out);
  ```

#### Line to [line](#line)

- Is intersection

  ```js
  const isIntersection = Phaser.Geom.Intersects.LineToLine(line1, line2);
  ```

- Get intersection point

  ```js
  const out = new Phaser.Math.Vector2();
  const isIntersection = Phaser.Geom.Intersects.LineToLine(line1, line2, out);
  ```

  - `out` : Any object with `x` and `y` properties. It is set to the point of intersection, if there is one.

- Get the intersection point, and how far along the line it is

  ```js
  const hit = Phaser.Geom.Intersects.GetLineToLine(line1, line2);
  // Phaser.Geom.Intersects.GetLineToLine(line1, line2, isRay, out);
  ```

  - `hit` : A `Phaser.Math.Vector3`, or `null` if the lines don't intersect.
    - `hit.x`, `hit.y` : The point of intersection.
    - `hit.z` : How far along `line1` the point is, where 0 is its start and 1 is its end.
  - `isRay` : Set to `true` to treat `line1` as a ray, which carries on past its end. `hit.z` can then be greater than 1.

  To find the nearest of several hits, compare their `z` values.

#### Line to points

- Get the closest intersection between a line and a closed loop of points

  ```js
  const hit = Phaser.Geom.Intersects.GetLineToPoints(line, points);
  // Phaser.Geom.Intersects.GetLineToPoints(line, points, isRay, out);
  ```

  - `points` : An array of objects with `x` and `y` properties. The last point is joined to the first.
  - `hit` : A `Phaser.Math.Vector3`, as `GetLineToLine` returns, or `null`.

See also [Vector to polygon](#vector-to-polygon).

## Point

Phaser 4 removed `Phaser.Geom.Point`. Use a [`Phaser.Math.Vector2`](math.md#vector) instead:

```js
const point = new Phaser.Math.Vector2(100, 200);
```

Every geometry function which took a Point now takes a Vector2, and every function which returned a Point now returns a Vector2. Most functions which only read a point, such as `Phaser.Math.Distance.BetweenPoints`, accept any object with `x` and `y` properties.

The Point functions have these replacements:

| Phaser 3                                  | Phaser 4                                   |
| ----------------------------------------- | ------------------------------------------ |
| `new Phaser.Geom.Point(x, y)`             | `new Phaser.Math.Vector2(x, y)`            |
| `Point.Clone(point)`                      | `vector.clone()`                           |
| `Point.CopyFrom(source, dest)`            | `dest.copy(source)`                        |
| `Point.Equals(a, b)`                      | `a.equals(b)`                              |
| `Point.Ceil(point)`, `Point.Floor(point)` | `vector.ceil()`, `vector.floor()`          |
| `Point.Invert(point)`                     | `vector.invert()`, which swaps `x` and `y` |
| `Point.Negative(point)`                   | `vector.negate()`                          |
| `Point.GetMagnitude(point)`               | `vector.length()`                          |
| `Point.GetMagnitudeSq(point)`             | `vector.lengthSq()`                        |
| `Point.SetMagnitude(point, magnitude)`    | `vector.setLength(magnitude)`              |
| `Point.Project(a, b)`                     | `a.project(b)`, which changes `a`          |
| `Point.ProjectUnit(a, b)`                 | `a.projectUnit(b)`, which returns a new Vector2 |
| `Point.Interpolate(a, b, t)`              | `Phaser.Math.LinearXY(a, b, t)`            |
| `Point.GetCentroid(points)`               | `Phaser.Math.GetCentroid(points)`          |
| `Point.GetRectangleFromPoints(points)`    | `Phaser.Math.GetVec2Bounds(points)`        |

`Phaser.Geom.POINT` is still a constant, with a value of 3, but no shape uses it.

### Draw on Graphics object

```js
const graphics = this.add.graphics();

graphics.fillStyle(0x00ff00, 1); // color, alpha
graphics.fillPointShape(point, 4); // a Vector2, and the size of the square to draw
```

### Points

- Centroid : The center of a set of points

  ```js
  const center = Phaser.Math.GetCentroid(points); // a Vector2
  // Phaser.Math.GetCentroid(points, out);
  ```

- Bounds : The smallest [rectangle](#rectangle) which holds a set of points

  ```js
  const rect = Phaser.Math.GetVec2Bounds(points);
  // Phaser.Math.GetVec2Bounds(points, out);
  ```

- Interpolate : A new Vector2 between two others

  ```js
  const middle = Phaser.Math.LinearXY(vectorA, vectorB, 0.5);
  ```

  Both arguments must be Vector2 objects.

### Intersection

- Point to [line](#line)

  ```js
  const result = Phaser.Geom.Intersects.PointToLine(point, line);
  // Phaser.Geom.Intersects.PointToLine(point, line, lineThickness);
  ```

  - `lineThickness` : How thick the line is. The default is 1. The ends of the line are treated as round.

  ```js
  const result = Phaser.Geom.Intersects.PointToLineSegment(point, line);
  ```

## Polygon

### Create polygon

```js
const polygon = new Phaser.Geom.Polygon(points);
```

- `points` :
  - An array of numbers : `[x0, y0, x1, y1, ...]`
  - An array of objects with `x` and `y` properties : `[{ x: x0, y: y0 }, { x: x1, y: y1 }, ...]`
  - An array of arrays : `[[x0, y0], [x1, y1], ...]`
  - A string, with a single space between each value : `'x0 y0 x1 y1 ...'`

The polygon is closed, so the last point joins the first.

### Clone polygon

```js
const polygon2 = Phaser.Geom.Polygon.Clone(polygon);
```

### Draw on Graphics object

- Fill shape

  ```js
  const graphics = this.add.graphics();

  graphics.fillStyle(0x00ff00, 1); // color, alpha
  graphics.fillPoints(polygon.points, true);
  ```

- Stroke shape

  ```js
  graphics.lineStyle(2, 0xffffff, 1); // lineWidth, color, alpha
  graphics.strokePoints(polygon.points, true);
  ```

### Set properties

```js
polygon.setTo(points);
```

It takes the same formats as the constructor. Call it with no arguments to remove all of the points.

### Get properties

- Points

  ```js
  const points = polygon.points; // an array of { x, y } objects
  ```

- Area

  ```js
  const area = polygon.area;
  ```

  The area is worked out when you call `setTo`. If you change `polygon.points` yourself, call `polygon.calculateArea()` to update it.

- Perimeter

  ```js
  const perimeter = Phaser.Geom.Polygon.Perimeter(polygon);
  ```

- Number array

  ```js
  const numbers = Phaser.Geom.Polygon.GetNumberArray(polygon); // [x0, y0, x1, y1, ...]
  // Phaser.Geom.Polygon.GetNumberArray(polygon, output);
  ```

- AABB : The smallest [rectangle](#rectangle) which holds the polygon

  ```js
  const rect = Phaser.Geom.Polygon.GetAABB(polygon);
  // Phaser.Geom.Polygon.GetAABB(polygon, out);
  ```

- Type

  ```js
  const type = polygon.type; // Phaser.Geom.POLYGON, which is 4
  ```

### Point(s) & shape

- Point is inside the polygon

  ```js
  const isInside = polygon.contains(x, y);
  ```

  or

  ```js
  const isInside = Phaser.Geom.Polygon.ContainsPoint(polygon, vector);
  ```

- Translate : Move every point

  ```js
  Phaser.Geom.Polygon.Translate(polygon, x, y);
  ```

- Reverse the order of the points

  ```js
  Phaser.Geom.Polygon.Reverse(polygon);
  ```

- Smooth : Apply Chaikin's smoothing algorithm to the points. Each call cuts the corners, and adds more points.

  ```js
  Phaser.Geom.Polygon.Smooth(polygon);
  ```

- Simplify : Reduce the number of points, while keeping the shape of the polygon. It uses a combination of the Douglas-Peucker and Radial Distance algorithms.

  ```js
  Phaser.Geom.Polygon.Simplify(polygon);
  // Phaser.Geom.Polygon.Simplify(polygon, tolerance, highestQuality);
  ```

  - `tolerance` : How much to simplify, in the same units as the points. The default is 1.
  - `highestQuality` : Set to `true` for a better result, which takes 10 to 20 times longer. The default is `false`.

  `Translate`, `Reverse`, `Smooth` and `Simplify` all change the polygon you give them, and return it.

- Get points around the edge of the polygon

  - A set number of points:

    ```js
    const points = polygon.getPoints(quantity);
    // polygon.getPoints(quantity, null, output);
    ```

  - A point every `stepRate` pixels:

    ```js
    const points = polygon.getPoints(0, stepRate);
    // polygon.getPoints(0, stepRate, output);
    ```

  - `output` : An array to add the points to. If not given, a new array is created.
  - `stepRate` : The quantity is the perimeter of the polygon divided by the `stepRate`.

- Triangulate : Split a flat array of coordinates into triangles

  ```js
  const indices = Phaser.Geom.Polygon.Earcut([ 0, 0, 100, 0, 100, 100, 0, 100 ]);
  // indices is [ 2, 3, 0, 0, 1, 2 ]
  ```

  Each set of 3 numbers in the result is one triangle. Each number is the index of a point in the array you gave. To get [Triangle](#triangle) objects instead, see [Polygon to triangles](#polygon-to-triangles).

### Vector to polygon

- Get the closest point of intersection between a line and one or more polygons

  ```js
  const hit = Phaser.Geom.Intersects.GetLineToPolygon(line, polygons);
  // Phaser.Geom.Intersects.GetLineToPolygon(line, polygons, isRay, out);
  ```

  - `line` : A [line](#line).
  - `polygons` : A single polygon, or an array of polygons.
  - `isRay` : Set to `true` to treat the line as a ray, which carries on past its end. The default is `false`.
  - `hit` : A `Phaser.Math.Vector4`, or `null` if nothing was hit.
    - `hit.x`, `hit.y` : The point of intersection.
    - `hit.z` : How far along the line the point is, where 0 is its start and 1 is its end.
    - `hit.w` : The index of the polygon which was hit.

- Cast a ray from a point to every corner of the polygons

  ```js
  const hits = Phaser.Geom.Intersects.GetRaysFromPointToPolygon(x, y, polygons);
  ```

  - `x`, `y` : The point to cast the rays from.
  - `polygons` : A single polygon, or an array of polygons.
  - `hits` : An array of `Phaser.Math.Vector4` objects, sorted by angle. It is empty if nothing was hit.
    - `hits[i].x`, `hits[i].y` : The point of intersection.
    - `hits[i].z` : The angle of the ray, in radians.
    - `hits[i].w` : The index of the polygon which was hit.

  Use this for line of sight, or for 2D shadows: the points, in order, are the outline of the area which can be seen from `x`, `y`.

## Rectangle

### Create rectangle

The `x` and `y` are the top-left of the rectangle.

```js
const rect = new Phaser.Geom.Rectangle(100, 100, 200, 150); // x, y, width, height
```

### Create rectangle from points

The rectangle holds all of the given points.

```js
const rect = Phaser.Geom.Rectangle.FromPoints(points);
// Phaser.Geom.Rectangle.FromPoints(points, out);
```

- `points` : An array of points. Each one is `[x, y]`, or an object with `x` and `y` properties.

or from two corners:

```js
const rect = Phaser.Geom.Rectangle.FromXY(x1, y1, x2, y2);
// Phaser.Geom.Rectangle.FromXY(x1, y1, x2, y2, out);
```

### Clone rectangle

```js
const rect2 = Phaser.Geom.Rectangle.Clone(rect);
```

### Draw on Graphics object

- Fill shape

  ```js
  const graphics = this.add.graphics();

  graphics.fillStyle(0x00ff00, 1); // color, alpha
  graphics.fillRectShape(rect);
  ```

- Stroke shape

  ```js
  graphics.lineStyle(2, 0xffffff, 1); // lineWidth, color, alpha
  graphics.strokeRectShape(rect);
  ```

### Set properties

- All properties

  ```js
  rect.setTo(100, 100, 200, 150); // x, y, width, height
  ```

  or copy them from another rectangle:

  ```js
  Phaser.Geom.Rectangle.CopyFrom(source, dest);
  ```

- Position

  ```js
  rect.setPosition(100, 100);
  // rect.setPosition(100); // y = x
  ```

  or

  ```js
  rect.x = 100;
  rect.y = 100;
  ```

  or move it by its center, which keeps its size:

  ```js
  rect.centerX = 400;
  rect.centerY = 300;
  // Phaser.Geom.Rectangle.CenterOn(rect, 400, 300);
  ```

  or move it by an amount:

  ```js
  Phaser.Geom.Rectangle.Offset(rect, 10, 20);      // rect.x += 10, rect.y += 20
  Phaser.Geom.Rectangle.OffsetPoint(rect, vector); // rect.x += vector.x, rect.y += vector.y
  ```

- Edges

  ```js
  rect.left = 50;    // moves the left edge. The right edge stays, so the width changes
  rect.top = 50;     // moves the top edge. The bottom edge stays, so the height changes
  rect.right = 400;  // changes the width
  rect.bottom = 300; // changes the height
  ```

- Size

  ```js
  rect.setSize(200, 150);
  // rect.setSize(200); // height = width
  ```

  or

  ```js
  rect.width = 200;
  rect.height = 150;
  ```

  - Scale

    ```js
    Phaser.Geom.Rectangle.Scale(rect, x, y); // rect.width *= x, rect.height *= y
    // Phaser.Geom.Rectangle.Scale(rect, x); // y = x
    ```

  - Grow to include points

    ```js
    Phaser.Geom.Rectangle.MergePoints(rect, points);
    Phaser.Geom.Rectangle.MergeXY(rect, x, y);
    ```

    - `points` : An array of objects with `x` and `y` properties.

  - Grow to include another rectangle

    ```js
    Phaser.Geom.Rectangle.MergeRect(target, source);
    ```

- Inflate

  ```js
  Phaser.Geom.Rectangle.Inflate(rect, x, y);
  ```

  This adds `x * 2` to the width and `y * 2` to the height, and keeps the center where it was.

- Fit the target rectangle inside the source rectangle

  ```js
  Phaser.Geom.Rectangle.FitInside(target, source);
  ```

  The target keeps its aspect ratio. It is scaled to be as large as it can be inside the source, and centered on it.

- Fit the target rectangle around the source rectangle

  ```js
  Phaser.Geom.Rectangle.FitOutside(target, source);
  ```

  The target keeps its aspect ratio. It is scaled to be as small as it can be while covering the source, and centered on it.

- Ceil

  ```js
  Phaser.Geom.Rectangle.Ceil(rect);    // ceil x, y
  Phaser.Geom.Rectangle.CeilAll(rect); // ceil x, y, width, height
  ```

- Floor

  ```js
  Phaser.Geom.Rectangle.Floor(rect);    // floor x, y
  Phaser.Geom.Rectangle.FloorAll(rect); // floor x, y, width, height
  ```

### Get properties

- Position

  ```js
  const x = rect.x;
  const y = rect.y;
  ```

  - Edges

    ```js
    const left = rect.left;     // rect.x
    const right = rect.right;   // rect.x + rect.width
    const top = rect.top;       // rect.y
    const bottom = rect.bottom; // rect.y + rect.height
    ```

  - Corners

    ```js
    const corners = Phaser.Geom.Rectangle.Decompose(rect);
    // Phaser.Geom.Rectangle.Decompose(rect, out);
    ```

    - `corners` : An array of 4 `{ x, y }` objects: top-left, top-right, bottom-right, bottom-left.

  - Center

    ```js
    const centerX = rect.centerX;
    const centerY = rect.centerY;
    ```

    or

    ```js
    const center = Phaser.Geom.Rectangle.GetCenter(rect); // a Vector2
    // Phaser.Geom.Rectangle.GetCenter(rect, out);
    ```

- Size

  ```js
  const width = rect.width;
  const height = rect.height;
  ```

  or

  ```js
  const size = Phaser.Geom.Rectangle.GetSize(rect); // a Vector2: x is the width, y is the height
  ```

- Area

  ```js
  const area = Phaser.Geom.Rectangle.Area(rect);
  ```

- Perimeter

  ```js
  const perimeter = Phaser.Geom.Rectangle.Perimeter(rect); // 2 * (rect.width + rect.height)
  ```

- Aspect ratio

  ```js
  const aspectRatio = Phaser.Geom.Rectangle.GetAspectRatio(rect); // rect.width / rect.height
  ```

- Lines around the rectangle

  ```js
  const topLine = rect.getLineA();
  const rightLine = rect.getLineB();
  const bottomLine = rect.getLineC();
  const leftLine = rect.getLineD();
  // rect.getLineA(line); // store the result in a Line you already have
  ```

- Type

  ```js
  const type = rect.type; // Phaser.Geom.RECTANGLE, which is 5
  ```

### Point(s) & shape

- Get a point on the edge of the rectangle

  ```js
  const point = rect.getPoint(t);
  // rect.getPoint(t, out);
  ```

  - `t` : A value between 0 and 1. 0 and 1 are the top-left corner, and 0.5 is the bottom-right corner. Values from 0 to 0.5 are on the top or the right side. Values from 0.5 to 1 are on the bottom or the left side.
  - `out` : A Vector2 to store the result in. If not given, a new Vector2 is created.

  or get it from an angle, measured from the center of the rectangle:

  ```js
  const point = Phaser.Geom.Rectangle.PerimeterPoint(rect, angle); // angle in degrees
  // Phaser.Geom.Rectangle.PerimeterPoint(rect, angle, out);
  ```

- Get points around the edge of the rectangle

  - A set number of points:

    ```js
    const points = rect.getPoints(quantity);
    // rect.getPoints(quantity, null, output);
    ```

  - A point every `stepRate` pixels:

    ```js
    const points = rect.getPoints(0, stepRate);
    // rect.getPoints(0, stepRate, output);
    ```

  - `output` : An array to add the points to. If not given, a new array is created.
  - `stepRate` : The quantity is the perimeter of the rectangle divided by the `stepRate`.

  `MarchingAnts` also returns evenly spaced points around the edge, starting at the top-left. Give it either a `step` in pixels, or `null` and a `quantity`:

  ```js
  const points = Phaser.Geom.Rectangle.MarchingAnts(rect, step);
  // Phaser.Geom.Rectangle.MarchingAnts(rect, null, quantity, out);
  ```

- Point is inside the rectangle

  ```js
  const isInside = rect.contains(x, y);
  ```

  or

  ```js
  const isInside = Phaser.Geom.Rectangle.ContainsPoint(rect, vector);
  ```

- Get a random point inside the rectangle

  ```js
  const point = rect.getRandomPoint();
  // rect.getRandomPoint(out);
  ```

- Get a random point inside the `outer` rectangle, but outside the `inner` one

  ```js
  const point = Phaser.Geom.Rectangle.RandomOutside(outer, inner);
  // Phaser.Geom.Rectangle.RandomOutside(outer, inner, out);
  ```

  The `inner` rectangle must be fully inside the `outer` one.

- Rectangle is inside the rectangle

  ```js
  const isInside = Phaser.Geom.Rectangle.ContainsRect(rectA, rectB); // rectB is fully inside rectA
  ```

### Multiple rectangles

- Is overlapping

  ```js
  const isOverlapping = Phaser.Geom.Rectangle.Overlaps(rectA, rectB);
  ```

- Get the rectangle where two rectangles overlap

  ```js
  const rect = Phaser.Geom.Rectangle.Intersection(rectA, rectB);
  // Phaser.Geom.Rectangle.Intersection(rectA, rectB, out);
  ```

  If they don't overlap, the result has a width and height of zero.

- Get the rectangle which holds two rectangles

  ```js
  const rect = Phaser.Geom.Rectangle.Union(rectA, rectB);
  // Phaser.Geom.Rectangle.Union(rectA, rectB, out);
  ```

### Empty

- Set empty

  ```js
  rect.setEmpty(); // rect.x = 0, rect.y = 0, rect.width = 0, rect.height = 0
  ```

- Is empty

  ```js
  const isEmpty = rect.isEmpty(); // rect.width <= 0 || rect.height <= 0
  ```

### Equal

- The position, width and height are the same

  ```js
  const isEqual = Phaser.Geom.Rectangle.Equals(rect1, rect2);
  ```

- The width and height are the same

  ```js
  const isEqual = Phaser.Geom.Rectangle.SameDimensions(rect1, rect2);
  ```

### Intersection

#### Rectangle to [circle](#circle)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.CircleToRectangle(circle, rect);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetCircleToRectangle(circle, rect);
  // Phaser.Geom.Intersects.GetCircleToRectangle(circle, rect, out);
  ```

#### Rectangle to [rectangle](#rectangle)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.RectangleToRectangle(rectA, rectB);
  ```

  or test a rectangle against four edges, without making a second rectangle:

  ```js
  const result = Phaser.Geom.Intersects.RectangleToValues(rect, left, right, top, bottom);
  // Phaser.Geom.Intersects.RectangleToValues(rect, left, right, top, bottom, tolerance);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetRectangleToRectangle(rectA, rectB);
  // Phaser.Geom.Intersects.GetRectangleToRectangle(rectA, rectB, out);
  ```

- Get the rectangle where they overlap

  ```js
  const rect = Phaser.Geom.Intersects.GetRectangleIntersection(rectA, rectB);
  // Phaser.Geom.Intersects.GetRectangleIntersection(rectA, rectB, out);
  ```

#### Rectangle to [triangle](#triangle)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.RectangleToTriangle(rect, triangle);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetRectangleToTriangle(rect, triangle);
  // Phaser.Geom.Intersects.GetRectangleToTriangle(rect, triangle, out);
  ```

#### Rectangle to [line](#line)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.LineToRectangle(line, rect);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetLineToRectangle(line, rect);
  // Phaser.Geom.Intersects.GetLineToRectangle(line, rect, out);
  ```

## Triangle

### Create triangle

```js
const triangle = new Phaser.Geom.Triangle(400, 100, 500, 300, 300, 300); // x1, y1, x2, y2, x3, y3
```

### Clone triangle

```js
const triangle2 = Phaser.Geom.Triangle.Clone(triangle);
```

### Equilateral triangle

The `x` and `y` are the top point of the triangle, and `length` is the length of each side.

```js
const triangle = Phaser.Geom.Triangle.BuildEquilateral(x, y, length);
```

### Right triangle

The `x` and `y` are the corner with the right angle, which becomes the first point of the triangle. The second point is `height` above it, and the third is `width` to its right. Negative values put them on the other side.

```js
const triangle = Phaser.Geom.Triangle.BuildRight(x, y, width, height);
```

### [Polygon](#polygon) to triangles

```js
const triangles = Phaser.Geom.Triangle.BuildFromPolygon(data);
// Phaser.Geom.Triangle.BuildFromPolygon(data, holes, scaleX, scaleY, out);
```

- `data` : A flat array of coordinates, such as `[x0, y0, x1, y1, x2, y2, ...]`. For a Polygon, use `Phaser.Geom.Polygon.GetNumberArray(polygon)`.
- `holes` : An array of the indices at which holes start, or `null`.
- `scaleX`, `scaleY` : Multiply the points of the triangles by these amounts. The default is 1.
- `triangles` : An array of Triangle objects.

### Draw on Graphics object

- Fill shape

  ```js
  const graphics = this.add.graphics();

  graphics.fillStyle(0x00ff00, 1); // color, alpha
  graphics.fillTriangleShape(triangle);
  ```

- Stroke shape

  ```js
  graphics.lineStyle(2, 0xffffff, 1); // lineWidth, color, alpha
  graphics.strokeTriangleShape(triangle);
  ```

### Set properties

- All properties

  ```js
  triangle.setTo(400, 100, 500, 300, 300, 300); // x1, y1, x2, y2, x3, y3
  ```

  or copy them from another triangle:

  ```js
  Phaser.Geom.Triangle.CopyFrom(source, dest);
  ```

- Position

  ```js
  triangle.x1 = 400;
  triangle.y1 = 100;
  triangle.x2 = 500;
  triangle.y2 = 300;
  triangle.x3 = 300;
  triangle.y3 = 300;
  ```

  or set an edge, which moves the whole triangle:

  ```js
  triangle.left = 0;
  triangle.top = 0;
  // triangle.right = 800;
  // triangle.bottom = 600;
  ```

  or move it by an amount:

  ```js
  Phaser.Geom.Triangle.Offset(triangle, 10, 20); // adds 10 to x1, x2 and x3, and 20 to y1, y2 and y3
  ```

  or move its center to a position:

  ```js
  Phaser.Geom.Triangle.CenterOn(triangle, 400, 300);
  // Phaser.Geom.Triangle.CenterOn(triangle, 400, 300, Phaser.Geom.Triangle.InCenter);
  ```

  The center is the centroid, unless you pass another function as the fourth argument.

- Rotate

  - Rotate around the incenter of the triangle

    ```js
    Phaser.Geom.Triangle.Rotate(triangle, angle);
    ```

  - Rotate around a point

    ```js
    Phaser.Geom.Triangle.RotateAroundPoint(triangle, vector, angle);
    ```

    or

    ```js
    Phaser.Geom.Triangle.RotateAroundXY(triangle, x, y, angle);
    ```

  The `angle` is the amount to rotate by, in **radians**.

### Get properties

- Position

  ```js
  const x1 = triangle.x1;
  const y1 = triangle.y1;
  const x2 = triangle.x2;
  const y2 = triangle.y2;
  const x3 = triangle.x3;
  const y3 = triangle.y3;
  const left = triangle.left;
  const right = triangle.right;
  const top = triangle.top;
  const bottom = triangle.bottom;
  ```

  or

  ```js
  const points = Phaser.Geom.Triangle.Decompose(triangle); // 3 { x, y } objects
  // Phaser.Geom.Triangle.Decompose(triangle, out);
  ```

- Perimeter

  ```js
  const perimeter = Phaser.Geom.Triangle.Perimeter(triangle);
  ```

- Area

  ```js
  const area = Phaser.Geom.Triangle.Area(triangle);
  ```

- Lines around the triangle

  ```js
  const line12 = triangle.getLineA(); // from (x1, y1) to (x2, y2)
  const line23 = triangle.getLineB(); // from (x2, y2) to (x3, y3)
  const line31 = triangle.getLineC(); // from (x3, y3) to (x1, y1)
  // triangle.getLineA(line); // store the result in a Line you already have
  ```

- Centroid

  ```js
  const center = Phaser.Geom.Triangle.Centroid(triangle); // a Vector2
  // Phaser.Geom.Triangle.Centroid(triangle, out);
  ```

- Incenter

  ```js
  const center = Phaser.Geom.Triangle.InCenter(triangle); // a Vector2
  // Phaser.Geom.Triangle.InCenter(triangle, out);
  ```

- Circumcenter

  ```js
  const center = Phaser.Geom.Triangle.CircumCenter(triangle); // a Vector2
  // Phaser.Geom.Triangle.CircumCenter(triangle, out);
  ```

- Circumcircle

  ```js
  const circle = Phaser.Geom.Triangle.CircumCircle(triangle); // a Circle
  // Phaser.Geom.Triangle.CircumCircle(triangle, out);
  ```

- Type

  ```js
  const type = triangle.type; // Phaser.Geom.TRIANGLE, which is 6
  ```

### Point(s) & shape

- Get a point on the edge of the triangle

  ```js
  const point = triangle.getPoint(t);
  // triangle.getPoint(t, out);
  ```

  - `t` : A value between 0 and 1. 0 and 1 are the first point. Values between them go around the perimeter of the triangle.
  - `out` : A Vector2 to store the result in. If not given, a new Vector2 is created.

- Get a random point inside the triangle

  ```js
  const point = triangle.getRandomPoint();
  // triangle.getRandomPoint(out);
  ```

- Get points around the edge of the triangle

  - A set number of points:

    ```js
    const points = triangle.getPoints(quantity);
    // triangle.getPoints(quantity, null, output);
    ```

  - A point every `stepRate` pixels:

    ```js
    const points = triangle.getPoints(0, stepRate);
    // triangle.getPoints(0, stepRate, output);
    ```

  - `output` : An array to add the points to. If not given, a new array is created.
  - `stepRate` : The quantity is the perimeter of the triangle divided by the `stepRate`.

- Point is inside the triangle

  ```js
  const isInside = triangle.contains(x, y);
  ```

  or

  ```js
  const isInside = Phaser.Geom.Triangle.ContainsPoint(triangle, vector);
  ```

  - Points inside the triangle

    ```js
    const inside = Phaser.Geom.Triangle.ContainsArray(triangle, points);
    // Phaser.Geom.Triangle.ContainsArray(triangle, points, returnFirst, out);
    ```

    - `points` : An array of objects with `x` and `y` properties.
    - `returnFirst` : Set to `true` to return only the first point which is inside.
    - `inside` : An array of new `{ x, y }` objects, one for each point inside the triangle.

### Equal

```js
const isEqual = Phaser.Geom.Triangle.Equals(triangle1, triangle2);
```

All three points are equal.

### Intersection

#### Triangle to [circle](#circle)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.TriangleToCircle(triangle, circle);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetTriangleToCircle(triangle, circle);
  // Phaser.Geom.Intersects.GetTriangleToCircle(triangle, circle, out);
  ```

#### Triangle to [rectangle](#rectangle)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.RectangleToTriangle(rect, triangle);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetRectangleToTriangle(rect, triangle);
  // Phaser.Geom.Intersects.GetRectangleToTriangle(rect, triangle, out);
  ```

#### Triangle to [triangle](#triangle)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.TriangleToTriangle(triangleA, triangleB);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetTriangleToTriangle(triangleA, triangleB);
  // Phaser.Geom.Intersects.GetTriangleToTriangle(triangleA, triangleB, out);
  ```

#### Triangle to [line](#line)

- Is intersection

  ```js
  const result = Phaser.Geom.Intersects.TriangleToLine(triangle, line);
  ```

- Get intersection points

  ```js
  const points = Phaser.Geom.Intersects.GetTriangleToLine(triangle, line);
  // Phaser.Geom.Intersects.GetTriangleToLine(triangle, line, out);
  ```

## Tutorials

- [Vision Cones](https://phaser.io/tutorials/game-mechanics/vision-cones): guards whose cones of sight are cut short by walls, with `Phaser.Geom.Intersects`
- [Hitscan vs Projectile](https://phaser.io/tutorials/game-mechanics/hitscan-vs-projectile): an instant beam tested against a target with a Line and `LineToRectangle`
- [Random Encounters & Step Accumulators](https://phaser.io/tutorials/game-mechanics/random-encounters): patches of tall grass as Rectangles, and a check for the player inside them

## Author Credits

Content on this page includes work by:
- [RexRainbow](https://github.com/rexrainbow)
