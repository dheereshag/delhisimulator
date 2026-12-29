# Math

[Original](https://phaser.io/oss/docs/phaser/concepts/math) · [Guide](../README.md)

Phaser has its own set of math functions for the things games need: angles, distances, random numbers, interpolation, easing, vectors and noise. Phaser uses most of them itself, and you can use them too.

They all live in the `Phaser.Math` namespace. Phaser does not change the native JavaScript `Math` object, so you can use both in your game.

## Constants

```js
Phaser.Math.TAU;        // Math.PI * 2, a full turn
Phaser.Math.PI_OVER_2;  // Math.PI / 2, a quarter turn
Phaser.Math.DEG_TO_RAD; // Math.PI / 180
Phaser.Math.RAD_TO_DEG; // 180 / Math.PI
Phaser.Math.EPSILON;    // 0.000001
Phaser.Math.MIN_SAFE_INTEGER;
Phaser.Math.MAX_SAFE_INTEGER;
```

> **Warning**
>
> Phaser 4 changed `Phaser.Math.TAU`. It is now a full turn, where in Phaser 3 it was a quarter turn. Phaser 4 also removed `Phaser.Math.PI2`: use `TAU` in its place, and `PI_OVER_2` where you used the old `TAU`.

## Basic functions

### Average

The mean average of an array of numbers.

```js
const result = Phaser.Math.Average([ 1, 2, 3, 6 ]); // 3
```

### Median

The median of an array of numbers. The array does not need to be sorted.

```js
const result = Phaser.Math.Median([ 5, 1, 3 ]); // 3
// Phaser.Math.Median([ 4, 1, 3, 2 ]);          // 2.5
```

### Difference

The positive difference between two numbers.

```js
const result = Phaser.Math.Difference(3, 10); // 7
```

### Within

Checks if two numbers are within a `tolerance` of each other.

```js
const result = Phaser.Math.Within(5, 7, 2); // true
// Phaser.Math.Within(5, 8, 2);             // false
```

### Fuzzy

Compare two numbers, allowing for a small error. The `epsilon` is the size of the error to allow. The default is 0.0001.

```js
Phaser.Math.Fuzzy.Equal(a, b);       // a and b are within epsilon of each other
Phaser.Math.Fuzzy.LessThan(a, b);    // a < b + epsilon
Phaser.Math.Fuzzy.GreaterThan(a, b); // a > b - epsilon
// Phaser.Math.Fuzzy.Equal(a, b, epsilon);
```

Round a number up or down, unless it is within `epsilon` of a whole number:

```js
Phaser.Math.Fuzzy.Ceil(5.00001);  // 5
Phaser.Math.Fuzzy.Floor(4.99999); // 5
// Phaser.Math.Fuzzy.Ceil(value, epsilon);
```

### Factorial

The factorial of a whole number.

```js
const result = Phaser.Math.Factorial(5); // 120
```

It returns `NaN` for a number which isn't a whole number of 0 or more, and `Infinity` for a number above 170, as that factorial is too large for a JavaScript number.

### IsEven

Checks if a number is even.

```js
const result = Phaser.Math.IsEven(4); // true
```

### IsEvenStrict

Checks if a number is even. If the `value` is not a number, such as the string `'4'`, it returns `undefined`, where `IsEven` returns `true`.

```js
const result = Phaser.Math.IsEvenStrict(4); // true
```

### Pow2

Functions for powers of two.

- Get the next power of two which is equal to, or greater than, the `value`

  ```js
  const result = Phaser.Math.Pow2.GetNext(3); // 4
  // Phaser.Math.Pow2.GetNext(4.1);           // 8
  // Phaser.Math.Pow2.GetNext(9);             // 16
  ```

- Check if both the `width` and `height` are a power of two

  ```js
  const result = Phaser.Math.Pow2.IsSize(2, 2); // true
  // Phaser.Math.Pow2.IsSize(2, 3);             // false
  // Phaser.Math.Pow2.IsSize(4, 16);            // true
  ```

- Check if the `value` is a power of two

  ```js
  const result = Phaser.Math.Pow2.IsValue(2); // true
  // Phaser.Math.Pow2.IsValue(3);             // false
  // Phaser.Math.Pow2.IsValue(16);            // true
  ```

Since Phaser 4.2 these also have longer names, which do the same: `Pow2.GetPowerOfTwo`, `Pow2.IsSizePowerOfTwo` and `Pow2.IsValuePowerOfTwo`.

## Minimum, maximum

### Interpolation

Get a value between others. The `t` is a number from 0 to 1.

- Linear interpolation (lerp) between two values

  ```js
  const result = Phaser.Math.Linear(0, 100, 0.25); // 25
  ```

- Linear interpolation between two vectors

  ```js
  const result = Phaser.Math.LinearXY(vector0, vector1, t);
  ```

  - `vector0`, `vector1` : Phaser.Math.Vector2 objects.
  - `result` : A new Vector2.

- Smooth interpolation, which starts and ends slowly

  ```js
  const result = Phaser.Math.Interpolation.SmoothStep(t, min, max);
  ```

  - `result` : A value between `min` and `max`.

- Smoother interpolation, which starts and ends more slowly still

  ```js
  const result = Phaser.Math.Interpolation.SmootherStep(t, min, max);
  ```

- Smooth step of a value in a range

  ```js
  const result = Phaser.Math.SmoothStep(x, min, max);
  // Phaser.Math.SmootherStep(x, min, max);
  ```

  - `x` : A value between `min` and `max`.
  - `result` : A value between 0 and 1. It is 0 if `x` is `min` or less, and 1 if `x` is `max` or more.

- Quadratic bezier interpolation

  ```js
  const result = Phaser.Math.Interpolation.QuadraticBezier(t, p0, p1, p2);
  ```

  - `p0` : The start value.
  - `p1` : The control value.
  - `p2` : The end value.

- Cubic bezier interpolation

  ```js
  const result = Phaser.Math.Interpolation.CubicBezier(t, p0, p1, p2, p3);
  ```

  - `p0` : The start value.
  - `p1` : The first control value.
  - `p2` : The second control value.
  - `p3` : The end value.

- Interpolation through an array of values

  ```js
  const values = [ 0, 100, 50 ];

  const a = Phaser.Math.Interpolation.Linear(values, 0.75);    // 75
  const b = Phaser.Math.Interpolation.Bezier(values, 0.5);     // 62.5
  const c = Phaser.Math.Interpolation.CatmullRom(values, 0.5); // 100
  ```

  `Linear` and `CatmullRom` pass through every value. `Bezier` starts at the first value and ends at the last, and uses the others as control values. A [tween](tweens.md) can use these to move a property through a list of values.

### Percentage

- Get how far the `value` is between `min` and `max`, as a number from 0 to 1

  ```js
  const result = Phaser.Math.Percent(50, 0, 200); // 0.25
  // Phaser.Math.Percent(value, min, max, upperMax);
  ```

  - `value` : The value to test. A value below `min` gives 0, and a value above `max` gives 1.
  - `min` : The value which is 0%.
  - `max` : The value which is 100%. If not given, it is `min + 1`.
  - `upperMax` : A value above `max`. If given, the result falls from 1 at `max` back to 0 at `upperMax`.

- Get the value which is a `percent` of the way from `min` to `max`

  ```js
  const result = Phaser.Math.FromPercent(0.25, 0, 200); // 50
  ```

  - `percent` : A number between 0 and 1.

### Clamp

Keep a `value` between `min` and `max`.

```js
const result = Phaser.Math.Clamp(150, 0, 100); // 100
```

### MaxAdd

Add an `amount` to a `value`, with the result no more than `max`.

```js
const result = Phaser.Math.MaxAdd(90, 20, 100); // value, amount, max. The result is 100
```

### MinSub

Subtract an `amount` from a `value`, with the result no less than `min`.

```js
const result = Phaser.Math.MinSub(10, 20, 0); // value, amount, min. The result is 0
```

### Wrap

Wrap a `value` so that it stays between `min` and `max`. The result can equal `min`, but not `max`.

```js
const result = Phaser.Math.Wrap(370, 0, 360); // 10
// Phaser.Math.Wrap(-10, 0, 360);             // 350
// Phaser.Math.Wrap(360, 0, 360);             // 0
```

Use it to keep an object on screen, by wrapping its position:

```js
sprite.x = Phaser.Math.Wrap(sprite.x, 0, 800);
```

### Ease

An ease function takes a number from 0 to 1, and returns a new number which starts at 0 and ends at 1, but changes at a different rate. [Tweens](tweens.md#easing-equations) use them.

```js
const result = Phaser.Math.Easing.Quadratic.In(0.5); // 0.25
```

#### Ease functions

- Linear : `Phaser.Math.Easing.Linear`
- Quadratic : `Phaser.Math.Easing.Quadratic.In`, `Quadratic.Out`, `Quadratic.InOut`
- Cubic : `Phaser.Math.Easing.Cubic.In`, `Cubic.Out`, `Cubic.InOut`
- Quartic : `Phaser.Math.Easing.Quartic.In`, `Quartic.Out`, `Quartic.InOut`
- Quintic : `Phaser.Math.Easing.Quintic.In`, `Quintic.Out`, `Quintic.InOut`
- Sinusoidal : `Phaser.Math.Easing.Sine.In`, `Sine.Out`, `Sine.InOut`
- Exponential : `Phaser.Math.Easing.Expo.In`, `Expo.Out`, `Expo.InOut`
- Circular : `Phaser.Math.Easing.Circular.In`, `Circular.Out`, `Circular.InOut`
- Elastic : `Phaser.Math.Easing.Elastic.In`, `Elastic.Out`, `Elastic.InOut`. Each takes `(v, amplitude, period)`.
- Bounce : `Phaser.Math.Easing.Bounce.In`, `Bounce.Out`, `Bounce.InOut`
- Back : `Phaser.Math.Easing.Back.In`, `Back.Out`, `Back.InOut`. Each takes `(v, overshoot)`.
- Stepped : `Phaser.Math.Easing.Stepped(v, steps)`

#### Get ease function via string

```js
const easeFunction = Phaser.Tweens.Builders.GetEaseFunction(ease);
// Phaser.Tweens.Builders.GetEaseFunction(ease, easeParams);
```

- `ease` : One of the strings below, or a function of your own.
  - `'Linear'`, or `'Power0'`
  - `'Quad'`, or `'Power1'` : Quadratic.Out
  - `'Cubic'`, or `'Power2'` : Cubic.Out
  - `'Quart'`, or `'Power3'` : Quartic.Out
  - `'Quint'`, or `'Power4'` : Quintic.Out
  - `'Sine'` : Sine.Out
  - `'Expo'` : Expo.Out
  - `'Circ'` : Circular.Out
  - `'Elastic'` : Elastic.Out
  - `'Back'` : Back.Out
  - `'Bounce'` : Bounce.Out
  - `'Stepped'`
  - Any of `'Quad'`, `'Cubic'`, `'Quart'`, `'Quint'`, `'Sine'`, `'Expo'`, `'Circ'`, `'Elastic'`, `'Back'` or `'Bounce'`, followed by `.easeIn`, `.easeOut` or `.easeInOut`, such as `'Sine.easeInOut'`
- `easeParams` : An array of the extra arguments to pass to the ease, such as `[ 4 ]` for the steps of `'Stepped'`.

A function of your own takes a value from 0 to 1, and returns the eased value:

```js
const easeFunction = Phaser.Tweens.Builders.GetEaseFunction((v) => v * v);
```

#### Get result

```js
const result = easeFunction(t); // t is from 0 to 1
```

## Round To

### CeilTo

Round a value up, to a given place.

```js
const result = Phaser.Math.CeilTo(123.456);       // 124
// Phaser.Math.CeilTo(123.456, -1);               // 123.5
// Phaser.Math.CeilTo(value, place, base);
```

- `value` : The value to round.
- `place` : The place to round to. A positive number rounds the units, and a negative number rounds the decimals. The default is 0.
- `base` : The base to round in. The default is 10, for decimal.

### FloorTo

Round a value down, to a given place.

```js
const result = Phaser.Math.FloorTo(123.456, -1); // 123.4
// Phaser.Math.FloorTo(value, place, base);
```

It takes the same arguments as `CeilTo`.

### RoundTo

Round a value to a given place.

```js
Phaser.Math.RoundTo(123.456789);     // 123
Phaser.Math.RoundTo(123.456789, -1); // 123.5
Phaser.Math.RoundTo(123.456789, -2); // 123.46
Phaser.Math.RoundTo(123.456789, -3); // 123.457
Phaser.Math.RoundTo(123.456789, 2);  // 100
// Phaser.Math.RoundTo(value, place, base);
```

It takes the same arguments as `CeilTo`.

### RoundAwayFromZero

Round a number away from zero. Positive numbers are rounded up, and negative numbers are rounded down.

```js
Phaser.Math.RoundAwayFromZero(10.5);    // 11
Phaser.Math.RoundAwayFromZero(123.45);  // 124
Phaser.Math.RoundAwayFromZero(-5.45);   // -6
Phaser.Math.RoundAwayFromZero(-123.45); // -124
```

### Snap

Snap a value to a grid, where `gap` is the size of each step of the grid.

- Snap to the nearest step

  ```js
  Phaser.Math.Snap.To(12, 5); // 10
  Phaser.Math.Snap.To(14, 5); // 15
  // Phaser.Math.Snap.To(value, gap, start, divide);
  ```

- Snap up to the next step

  ```js
  Phaser.Math.Snap.Ceil(12, 5); // 15
  // Phaser.Math.Snap.Ceil(value, gap, start, divide);
  ```

- Snap down to the last step

  ```js
  Phaser.Math.Snap.Floor(14, 5); // 10
  // Phaser.Math.Snap.Floor(value, gap, start, divide);
  ```

- `start` : An offset for the grid. The default is 0. With a `gap` of 5 and a `start` of 1, the steps are at 1, 6, 11 and so on.
- `divide` : Set to `true` to get the number of the step, in place of its value. `Phaser.Math.Snap.To(12, 5, 0, true)` is 2.

## Distance

### Get distance between 2 points

```js
const d = Phaser.Math.Distance.Between(x1, y1, x2, y2);
```

or

```js
const d = Phaser.Math.Distance.BetweenPoints(a, b); // a, b: objects with x and y properties, such as two sprites
```

### Get squared distance between two points

This is quicker than the distance, as it has no square root. Use it to compare distances.

```js
const d = Phaser.Math.Distance.Squared(x1, y1, x2, y2);
```

or

```js
const d = Phaser.Math.Distance.BetweenPointsSquared(a, b); // a, b: objects with x and y properties
```

### Get Chebyshev distance (the maximum of the horizontal and vertical distances)

```js
const d = Phaser.Math.Distance.Chebyshev(x1, y1, x2, y2);
```

On a grid, this is the number of moves between two tiles when you can move diagonally.

### Get snake distance (i.e. rectilinear distance, Manhattan distance, the sum of the horizontal and vertical distance)

```js
const d = Phaser.Math.Distance.Snake(x1, y1, x2, y2);
```

On a grid, this is the number of moves between two tiles when you can't move diagonally.

### Get power distance

```js
const d = Phaser.Math.Distance.Power(x1, y1, x2, y2);
// Phaser.Math.Distance.Power(x1, y1, x2, y2, pow);
```

This raises the horizontal and vertical distances to the power of `pow`, adds them, and returns the square root of the sum. The default `pow` is 2, which gives the same result as `Distance.Between`.

### Get speed

Get the speed needed to cover a distance in a given time.

```js
const speed = Phaser.Math.GetSpeed(distance, time);
```

- `distance` : The distance to travel, in pixels.
- `time` : The time to cover the distance in, in **seconds**.
- `speed` : The speed, in pixels per **millisecond**.

Multiply the speed by the `delta` of a Scene's `update` to get the distance to move in that frame:

```js
create ()
{
    this.speed = Phaser.Math.GetSpeed(400, 1); // 400 pixels per second, which is 0.4
}

update (time, delta)
{
    this.ship.x += this.speed * delta;
}
```

## Angle

Phaser measures an angle clockwise. An angle of 0 points to the right, and a quarter turn points down the screen. Unless a function says otherwise, its angles are in radians.

### Degree `<->` Radians

Convert an angle from degrees to radians:

```js
const radians = Phaser.Math.DegToRad(180); // Math.PI
```

Convert an angle from radians to degrees:

```js
const degrees = Phaser.Math.RadToDeg(Math.PI); // 180
```

Neither function wraps the angle. `Phaser.Math.RadToDeg(3 * Math.PI)` is 540.

### Angle between points

The angle of the line from (x1, y1) to (x2, y2), in radians.

```js
const rad = Phaser.Math.Angle.Between(x1, y1, x2, y2);
```

or

```js
const rad = Phaser.Math.Angle.BetweenPoints(point1, point2); // objects with x and y properties
```

To turn a sprite to face the pointer:

```js
sprite.rotation = Phaser.Math.Angle.Between(sprite.x, sprite.y, pointer.worldX, pointer.worldY);
```

`Angle.BetweenY` and `Angle.BetweenPointsY` take the same arguments, and measure the angle from the y axis, so 0 points down the screen.

### Angle between angles

- The shortest angle between two angles, in **degrees**

  ```js
  const deg = Phaser.Math.Angle.ShortestBetween(angle1, angle2);
  ```

  - `angle1`, `angle2` : Angles in degrees, in the range -180 to 180.
  - `deg` : The amount to add to `angle1` to reach `angle2`, between -180 and 180. `ShortestBetween(10, 350)` is -20.

- The shortest angle between two angles, in radians

  ```js
  const rad = Phaser.Math.Angle.GetShortestDistance(angle1, angle2);
  ```

  - `rad` : The amount to add to `angle1` to reach `angle2`, between -PI and PI. A positive result is a clockwise turn.

- The angle between two angles, in one direction only

  ```js
  const cw = Phaser.Math.Angle.GetClockwiseDistance(angle1, angle2);         // 0 to TAU
  const ccw = Phaser.Math.Angle.GetCounterClockwiseDistance(angle1, angle2); // -TAU to 0
  ```

`GetShortestDistance`, `GetClockwiseDistance` and `GetCounterClockwiseDistance` were added in Phaser 4.

### Clockwise to counter-clockwise

Convert an angle from Phaser's format to one which runs counter-clockwise, where 0 is up, a quarter turn is left, a half turn is down and three quarters of a turn is right.

```js
const rad = Phaser.Math.Angle.CounterClockwise(sprite.rotation);
```

Both the argument and the result are in radians.

### Random angle

A random angle in radians, between -PI and PI:

```js
const angle = Phaser.Math.Angle.Random();
```

A random angle in degrees, between -180 and 180:

```js
const angle = Phaser.Math.Angle.RandomDegrees();
```

### Reverse

Turn an angle to face the opposite way, which adds half a turn. The result is between 0 and TAU.

```js
const angle = Phaser.Math.Angle.Reverse(Math.PI / 2); // 3 * Math.PI / 2
```

### Rotate around position

Each of these changes the `point` you give it, and returns it. The `point` is any object with `x` and `y` properties, such as a Vector2 or a sprite.

- Rotate a point around the origin (0, 0)

  ```js
  Phaser.Math.Rotate(point, angle);
  ```

- Rotate a point around `x` and `y`

  ```js
  Phaser.Math.RotateAround(point, x, y, angle);
  ```

- Rotate a point around `x` and `y`, and set its distance from them

  ```js
  Phaser.Math.RotateAroundDistance(point, x, y, angle, distance);
  ```

  The `angle` is added to the angle the point is already at.

- Place a point at an `angle` and `distance` from `x` and `y`

  ```js
  Phaser.Math.RotateTo(point, x, y, angle, distance);
  ```

  Use this to move an object in a circle around another:

  ```js
  update (time)
  {
      Phaser.Math.RotateTo(this.moon, this.planet.x, this.planet.y, time * 0.001, 200);
  }
  ```

### Rotate to angle

Turn `currentAngle` towards `targetAngle` by a fixed step, in the shortest direction.

```js
const rad = Phaser.Math.Angle.RotateTo(currentAngle, targetAngle, lerp);
```

- `lerp` : The most to turn by, in radians. The default is 0.05.
- `rad` : The new angle. Once the two angles are within `lerp` of each other, it is the `targetAngle`.

Call it every frame to turn a sprite towards a target at a steady rate:

```js
update ()
{
    const target = Phaser.Math.Angle.Between(this.turret.x, this.turret.y, this.enemy.x, this.enemy.y);

    this.turret.rotation = Phaser.Math.Angle.RotateTo(this.turret.rotation, target, 0.03);
}
```

### Wrap Angle

- Wrap an angle in radians to the range -PI to PI

  ```js
  const rad = Phaser.Math.Angle.Wrap(angle);
  ```

- Wrap an angle in radians to the range 0 to TAU

  ```js
  const rad = Phaser.Math.Angle.Normalize(angle);
  ```

- Wrap an angle in degrees to the range -180 to 180

  ```js
  const deg = Phaser.Math.Angle.WrapDegrees(270); // -90
  ```

### RotateVec3

Rotate a Vector3 around an axis. This changes the vector you give it, and returns it.

```js
const vector = new Phaser.Math.Vector3(1, 0, 0);
const axis = new Phaser.Math.Vector3(0, 0, 1); // the z axis

Phaser.Math.RotateVec3(vector, axis, Math.PI / 2);

// vector is now (0, 1, 0)
```

- `vector` : The vector to rotate.
- `axis` : The axis to rotate around.
- `angle` : The angle to rotate by, in radians.

## Points

These functions work on positions. Where one takes a point, it takes any object with `x` and `y` properties.

### Centroid and bounds

- The center of a set of points

  ```js
  const points = [ { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 90 } ];

  const center = Phaser.Math.GetCentroid(points); // a Vector2: (50, 30)
  // Phaser.Math.GetCentroid(points, out);
  ```

- The smallest [Rectangle](geometry.md#rectangle) which holds a set of points

  ```js
  const bounds = Phaser.Math.GetVec2Bounds(points); // x: 0, y: 0, width: 100, height: 90
  // Phaser.Math.GetVec2Bounds(points, out);
  ```

Both were added in Phaser 4. They replace `Phaser.Geom.Point.GetCentroid` and `Phaser.Geom.Point.GetRectangleFromPoints`. See [Point](geometry.md#point).

### Grid index to position

Get the column and row of a cell in a grid, from its index. The cells are counted from the top-left, a row at a time.

```js
const cell = Phaser.Math.ToXY(16, 6, 4); // index, width, height. A Vector2: (4, 2)
// Phaser.Math.ToXY(index, width, height, out);
```

### World position to local position

Get where a position in the world is, relative to an object which has been moved, rotated and scaled.

```js
const local = Phaser.Math.TransformXY(x, y, positionX, positionY, rotation, scaleX, scaleY);
// Phaser.Math.TransformXY(x, y, positionX, positionY, rotation, scaleX, scaleY, output);
```

- `x`, `y` : The position in the world.
- `positionX`, `positionY`, `rotation`, `scaleX`, `scaleY` : The position, rotation in radians, and scale of the object.
- `local` : A Vector2, or the `output` object if you gave one.

## Random

### Between minimum and maximum

- A random whole number between `min` and `max`, including both

  ```js
  const value = Phaser.Math.Between(1, 6);
  ```

- A random number between `min` and `max`, which can have a fraction

  ```js
  const value = Phaser.Math.FloatBetween(0.5, 1.5);
  ```

### Random vector

Each of these sets the vector you give it, and returns it.

- Set a Vector2 to a random direction, with a length of `scale`. The default `scale` is 1.

  ```js
  const vec = Phaser.Math.RandomXY(new Phaser.Math.Vector2());
  // Phaser.Math.RandomXY(vector, scale);
  ```

- Set a Vector3 to a random position on the surface of a sphere, with a radius of `radius`. The default `radius` is 1.

  ```js
  const vec = Phaser.Math.RandomXYZ(new Phaser.Math.Vector3());
  // Phaser.Math.RandomXYZ(vector, radius);
  ```

- Set each component of a Vector4 to a random value between `-scale` and `scale`. The default `scale` is 1.

  ```js
  const vec = Phaser.Math.RandomXYZW(new Phaser.Math.Vector4());
  // Phaser.Math.RandomXYZW(vector, scale);
  ```

> **Note**
>
> `Phaser.Math.Between`, `FloatBetween`, `RandomXY`, `RandomXYZ`, `RandomXYZW`, `Angle.Random` and `Angle.RandomDegrees` all use JavaScript's `Math.random`. A seed has no effect on them. For random numbers which you can repeat, use a RandomDataGenerator.

### RandomDataGenerator

A random number generator which takes a seed. Two generators with the same seed give the same numbers in the same order, so you can build the same level twice, or replay a game.

- Get the generator which Phaser creates when the game starts

  ```js
  const rnd = Phaser.Math.RND;
  ```

  `Phaser.Math.RND` does not exist until you create the `Phaser.Game`.

- Set its seed in the game config

  ```js
  const config = {
      // ...
      seed: [ 'my seed' ],
      // ...
  };

  const game = new Phaser.Game(config);
  ```

  If you don't give a seed, Phaser makes one from the time, so each run of the game is different.

- Create a generator of your own

  ```js
  const rnd = new Phaser.Math.RandomDataGenerator([ 'my seed' ]);
  ```

- Set the seed later

  ```js
  rnd.init([ 'another seed' ]);
  // rnd.sow([ 'another seed' ]);
  ```

- `seed` : An array of strings. From Phaser 4.3 it can also be a single string or number, as in `new Phaser.Math.RandomDataGenerator('my seed')`. `sow` only takes an array.

- Save and restore where the generator is in its sequence

  ```js
  const saved = rnd.state(); // a string

  const a = rnd.between(1, 100);

  rnd.state(saved);

  const b = rnd.between(1, 100); // the same as a
  ```

### Get random value

- Random number between 0 and 1

  ```js
  const value = rnd.frac();
  ```

- Random whole number between 0 and 2^32

  ```js
  const value = rnd.integer();
  ```

- Random number between 0 and 2^32, which can have a fraction

  ```js
  const value = rnd.real();
  ```

- Random whole number between `min` and `max`, including both

  ```js
  const value = rnd.between(min, max);
  // rnd.integerInRange(min, max);
  ```

- Random number between `min` and `max`, which can have a fraction

  ```js
  const value = rnd.realInRange(min, max);
  ```

- Random number between -1 and 1

  ```js
  const value = rnd.normal();
  ```

  Every value in the range is as likely as any other. It is not a normal (bell curve) distribution.

- Random angle in degrees, as a whole number between -180 and 180

  ```js
  const angle = rnd.angle();
  ```

- Random angle in radians, between -PI and PI

  ```js
  const angle = rnd.rotation();
  ```

- Random timestamp between `min` and `max`

  ```js
  const timestamp = rnd.timestamp(min, max);
  ```

  - `min` : The default is the start of the year 2000.
  - `max` : The default is the end of the year 2020.

- UUID

  ```js
  const uuid = rnd.uuid();
  ```

- Random sign, which is -1 or 1

  ```js
  const sign = rnd.sign();
  ```

### Get random item

- Random element of an array

  ```js
  const item = rnd.pick(array);
  ```

- Random element of an array, which favors the earlier entries

  ```js
  const item = rnd.weightedPick(array);
  ```

### Shuffle array

This shuffles the array in place, and returns it.

```js
rnd.shuffle(array);
```

## Noise

Phaser 4 added three hash functions. A hash turns numbers into a number which looks random, but the same input always gives the same output. Use one to place objects, or to build a level, in a way which looks random and is the same every time.

They are not for security or encryption.

### Hash

Takes 1 to 4 numbers, and returns a number between 0 and 1.

```js
// Put a tree on about one tile in ten. The same tiles get a tree every time
for (let y = 0; y < 20; y++)
{
    for (let x = 0; x < 20; x++)
    {
        if (Phaser.Math.Hash([ x, y ]) > 0.9)
        {
            this.add.image(x * 32, y * 32, 'tree');
        }
    }
}
```

```js
const value = Phaser.Math.Hash(vector, algorithm);
```

- `vector` : A number, or an array of 1 to 4 numbers.
- `algorithm` : The default is 0.
  - `0` : TRIG. It takes any numbers. The [Noise](gameobjects/noise.md) Game Object uses the same algorithm.
  - `1` : PCG. It only takes whole numbers.
  - `2` : PCG_FLOAT. As PCG, but it takes any numbers.

Nearby inputs give unrelated outputs. For a value which changes smoothly from one place to the next, use `HashSimplex` or `HashCell`.

### HashSimplex

Simplex noise. It takes 1 to 3 numbers, and returns a number between -1 and 1. Inputs which are close together give outputs which are close together, so it suits hills, clouds and motion which drifts.

```js
// The height of the ground across the screen, as a smooth line of hills
for (let x = 0; x < 800; x += 8)
{
    const height = Phaser.Math.HashSimplex([ x / 800 ], { noiseCells: [ 8, 8 ] });

    this.add.rectangle(x, 400 + height * 100, 4, 4, 0xffffff);
}
```

```js
const value = Phaser.Math.HashSimplex(vector, config);
```

- `vector` : A number, or an array of 1 to 3 numbers.
- `config` : Optional. Its properties include:
  - `noiseCells` : The number of cells of noise in the input range 0 to 1, on each axis. The default is `[ 32, 32, 32 ]`. More cells give more hills in the same space.
  - `noiseIterations` : The number of octaves of noise to add together, for more detail. The default is 1.
  - `noiseFlow` : Turns the gradients of the noise, which animates it in place. The default is 0.
  - `noiseWarpAmount` : How much turbulence to add. The default is 0.
  - `noiseSeed` : An array of whole numbers. Each seed gives a different pattern. Without one, the seed is 0 on every axis.

If you set a property which is an array, give it at least as many values as the `vector` has.

### HashCell

Cellular noise, also known as Worley or Voronoi noise. It takes 1 to 4 numbers, and returns the distance to the middle of the nearest cell, which gives a bumpy pattern of cells.

```js
const value = Phaser.Math.HashCell([ x / 800, y / 600 ], { noiseCells: [ 8, 8 ] });
```

```js
const value = Phaser.Math.HashCell(vector, config);
```

- `vector` : A number, or an array of 1 to 4 numbers.
- `config` : Optional. Its properties include:
  - `noiseCells` : The number of cells in the input range 0 to 1, on each axis. The default is `[ 32, 32, 32, 32 ]`.
  - `noiseVariation` : How far the cells move away from a regular grid, on each axis. The default is `[ 1, 1, 1, 1 ]`.
  - `noiseIterations` : The number of octaves of noise to add together. The default is 1.
  - `noiseMode` : `0` for cells with sharp edges, `1` for flat cells, `2` for cells with soft edges. The default is 0.
  - `noiseSeed` : An array of numbers. Each seed gives a different pattern.
  - `algorithm` : The hash to use, as for `Hash`. The default is 0.

If you set a property which is an array, give it at least as many values as the `vector` has.

## Color

The color functions are in `Phaser.Display.Color`. See the [Color](https://phaser.io/oss/docs/phaser/concepts/display/color.md) page for all of them.

```js
// A color object, from a hex string, an rgb string or a number
const color = Phaser.Display.Color.ValueToColor('#ff8800');

color.red;   // 255
color.green; // 136
color.blue;  // 0
color.color; // 0xff8800, a number to pass to setTint or fillStyle

// A color number, from red, green and blue values of 0 to 255
const orange = Phaser.Display.Color.GetColor(255, 136, 0); // 0xff8800

// A color part of the way between two color objects
const mixed = Phaser.Display.Color.Interpolate.ColorWithColor(colorA, colorB, 100, 50);
// mixed is { r, g, b, a, color }, half way from colorA to colorB
```

## Vector

A `Phaser.Math.Vector2` holds an `x` and a `y`. Use it for a position, a direction or a velocity. Phaser 4 also uses it where Phaser 3 used `Phaser.Geom.Point`.

Most methods change the vector and return it, so you can chain them:

```js
const velocity = new Phaser.Math.Vector2(target.x - sprite.x, target.y - sprite.y).normalize().scale(200);
```

### Create vector

```js
const vector = new Phaser.Math.Vector2();       // (0, 0)
// new Phaser.Math.Vector2(x, y);
// new Phaser.Math.Vector2(5);                  // (5, 5)
// new Phaser.Math.Vector2({ x: 10, y: 20 });
```

### Clone vector

```js
const newVector = vector.clone();
```

### Set vector components

- Set (x, y)

  ```js
  vector.set(x, y);
  // vector.setTo(x, y);
  ```

  or

  ```js
  vector.copy({ x: 10, y: 20 });
  // vector.setFromObject({ x: 10, y: 20 });
  ```

- Set angle, keeping the length

  ```js
  vector.setAngle(angle);
  ```

  - `angle` : Angle in radians.

- Rotate

  ```js
  vector.rotate(delta);
  ```

  - `delta` : The angle to rotate by, in radians.

- Project onto another vector

  ```js
  vector.project(src);
  ```

  This changes `vector`. To get the result as a new Vector2, and leave `vector` as it is:

  ```js
  const result = vector.projectUnit(src);
  // vector.projectUnit(src, out);
  ```

  For `projectUnit`, `src` must have a length of 1.

- Set length

  ```js
  vector.setLength(length);
  ```

- Set from polar coordinate

  ```js
  vector.setToPolar(azimuth, radius);
  ```

  - `azimuth` : The angle, in radians.
  - `radius` : The length. The default is 1.

- Round

  ```js
  vector.ceil();  // round x and y up
  vector.floor(); // round x and y down
  ```

- Swap x and y

  ```js
  vector.invert();
  ```

- Reset to (0, 0)

  ```js
  vector.reset();
  ```

### Get vector components

- X, Y

  ```js
  const x = vector.x;
  const y = vector.y;
  ```

- Angle

  ```js
  const angle = vector.angle(); // angle in radians
  ```

- Length

  ```js
  const length = vector.length();
  ```

  or

  ```js
  const lengthSq = vector.lengthSq(); // squared
  ```

### Methods

- Scale

  ```js
  vector.scale(value);
  ```

- Limit the length

  ```js
  vector.limit(max);
  ```

- Normalize, which sets the length to 1

  ```js
  vector.normalize();
  ```

- Negate, which makes x and y negative

  ```js
  vector.negate();
  ```

- Rotate perpendicular

  ```js
  vector.normalizeRightHand(); // (x, y) becomes (-y, x)
  vector.normalizeLeftHand();  // (x, y) becomes (y, -x)
  ```

- Reflect

  - Reflect this vector off a line defined by a normal.

    ```js
    vector.reflect(normal);
    ```

    - `normal` : A vector perpendicular to the line.

  - Reflect this vector across another.

    ```js
    vector.mirror(axis);
    ```

    - `axis` : A vector to reflect across.

- Transform by a matrix

  ```js
  vector.transformMat3(matrix3);
  vector.transformMat4(matrix4);
  ```

#### Vector methods

- Add

  ```js
  vector.add(src); // src: {x, y}
  ```

- Subtract

  ```js
  vector.subtract(src); // src: {x, y}
  ```

- Multiply

  ```js
  vector.multiply(src); // src: {x, y}
  ```

- Divide

  ```js
  vector.divide(src); // src: {x, y}
  ```

- Dot

  ```js
  const value = vector.dot(src); // src: {x, y}
  ```

- Cross

  ```js
  const value = vector.cross(src); // src: {x, y}
  ```

- Equal

  ```js
  const equal = vector.equals(src); // src: {x, y}
  ```

- Fuzzy Equal

  ```js
  const equal = vector.fuzzyEquals(src); // src: {x, y}
  // vector.fuzzyEquals(src, epsilon);   // the default epsilon is 0.0001
  ```

#### Vector points method

- Distance between 2 points.

  ```js
  const distance = vector.distance(src);
  ```

  or

  ```js
  const distanceSq = vector.distanceSq(src); // squared
  ```

- Linearly interpolate between 2 points.

  ```js
  vector.lerp(src, t); // src: {x, y}
  ```

  - `t` : The interpolation percentage, between 0 and 1.

#### Constant

- Zero `(0,0)`

  ```js
  const vector = Phaser.Math.Vector2.ZERO;
  ```

- One `(1,1)`

  ```js
  const vector = Phaser.Math.Vector2.ONE;
  ```

- Right `(1,0)`

  ```js
  const vector = Phaser.Math.Vector2.RIGHT;
  ```

- Left `(-1,0)`

  ```js
  const vector = Phaser.Math.Vector2.LEFT;
  ```

- Up `(0,-1)`

  ```js
  const vector = Phaser.Math.Vector2.UP;
  ```

- Down `(0,1)`

  ```js
  const vector = Phaser.Math.Vector2.DOWN;
  ```

Each constant is one shared object. Don't change it. Call `clone` on it if you need a vector to change:

```js
const direction = Phaser.Math.Vector2.RIGHT.clone().rotate(angle);
```

### 3D math

`Phaser.Math` also has `Vector3`, `Vector4`, `Matrix3`, `Matrix4`, `Quaternion` and `Euler` classes, for 3D math.

## Curve

Curves are in `Phaser.Curves`: Line, Ellipse, Quadratic Bezier, Cubic Bezier and Spline. You can get points along one, draw it, or move a Game Object along it. See the [Curves](curves.md) page.

### Path

A Path joins curves end to end, so that they act as one. See [Paths](curves.md#paths).

## Tutorials

- [Free Aim](https://phaser.io/tutorials/game-mechanics/free-aim): a turret which turns to the pointer and fires along its aim, with `Angle.Between` and `Angle.RotateTo`
- [Homing Projectiles](https://phaser.io/tutorials/game-mechanics/homing-projectiles): missiles which steer towards a moving target, with a limit on how fast they turn
- [Lock-On Targeting](https://phaser.io/tutorials/game-mechanics/lock-on-targeting): a player who strafes around a locked target, using angles, distances and `Linear`
- [Screen Wrap](https://phaser.io/tutorials/game-mechanics/screen-wrap): objects which leave one edge of the screen and come back on the other, with `Math.Wrap`
- [Daily & Seeded Runs](https://phaser.io/tutorials/game-mechanics/daily-seeded-runs): the same level for every player from one seed, with a RandomDataGenerator
- [Dice Rolls & Probability Curves](https://phaser.io/tutorials/game-mechanics/dice-rolls): dice rolled with `RND.between`, and why two dice differ from one
- [Weighted Loot Tables](https://phaser.io/tutorials/game-mechanics/loot-tables): drops chosen by rarity from a table, with `RND.frac` and `RND.pick`
- [Ghost Racing](https://phaser.io/tutorials/game-mechanics/ghost-racing): a recorded lap played back between its samples, with `Linear` and `Angle.RotateTo`

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
