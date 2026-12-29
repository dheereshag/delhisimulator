# Actions

[Original](https://phaser.io/oss/docs/phaser/concepts/actions) · [Guide](../README.md)

In Phaser, Actions are functions that typically perform a single task by combining multiple Phaser features together, such as placing a set of sprites along a Line, or rotating a set of sprites around a given point. Actions run across an array of Game Objects, allowing you to perform the same action on them all, often with optional offsets. Some Actions are meant to be called once, while others are designed to be called continuously as part of an update loop.

Actions are available under the `Phaser.Actions` namespace and are all static functions, so you can call them directly.

```js
const stars = this.add.group({ key: 'star', repeat: 11 }).getChildren();

const circle = new Phaser.Geom.Circle(400, 300, 200);

Phaser.Actions.PlaceOnCircle(stars, circle);
```

Most Actions return the array you gave them. The exceptions are Get First and Get Last, which return one item or `null`, Shift Position, which returns a position, and the Add Effect Bloom, Add Effect Shine and Add Mask Shape Actions, which return an array of what they made.

The items don't have to be Game Objects. Any object with the properties an Action changes will do, such as `x` and `y`.

## Applying an Action to a Group

If you wish to apply an Action to a Group, you can do so by calling the Group's `getChildren()` method when invoking the Action. For example, to set the alpha of all children in a Group to 0.5 you could do:

```js
Phaser.Actions.SetAlpha(myGroup.getChildren(), 0.5);
```

`getChildren()` returns a new array each time you call it. The Actions change the Game Objects in that array, so this works for all of them but Shuffle, which would only shuffle the copy.

A Group also has methods of its own which call the Actions for you, such as `setXY`, `incX`, `setAlpha`, `setDepth`, `playAnimation`, `shiftPosition` and `shuffle`. See [Group actions](gameobjects/group.md#group-actions).

```js
myGroup.setAlpha(0.5);
```

## Step, Index and Direction

As well as the array of Game Objects to manipulate, lots of Actions also take the following optional parameters:

- `step`
- `index`
- `direction`

The `step` parameter is an optional amount that is added to the `value` passed into the Action, multiplied by the iteration counter. For example, if you pass in an array of 10 sprites to the `SetX` Action, and set the `value` to be 100, then every Sprite will be given the same x coordinate of 100. But if you set the `step` parameter to 50, then the first sprite will have a position of 100, the second will be at 150, the third at 200 and so on, as the `step` value (50) is multiplied by the array iteration. This gives each object a different value from a single call.

```js
Phaser.Actions.SetX(myObjects, 100, 50);
```

The `index` parameter controls the offset to start from in the given array. When you call an Action function, you pass in an array of Game Objects to modify. The `index` parameter allows you to skip 'n' number of items in the array, as defined by the starting `index` and only apply the Action to the remaining entries. By default, the `index` is zero, which means it will run the Action across every entry in the array. The `index` should never exceed the length of the Game Objects array.

The `direction` parameter allows you to adjust the order in which you iterate through the Game Objects array. The default value is `1` which means it will iterate from the `index` to the end of the array. If you set the `direction` to be `-1` it will iterate from the `index` back to the start of the array instead. With the default `index` of 0 that changes only the first item, so pass the last index of the array as the `index` to cover all of it in reverse:

```js
Phaser.Actions.SetX(myObjects, 100, 50, myObjects.length - 1, -1);
```

If an Action allows you to specify the Step, Index and Direction, please refer back to here for details.

Some Actions allow you to specify 2 step values, such as the Set Scale Action. This is because the step is split across both the `x` and `y` properties of the Action. In the case of Set Scale, the first step value is applied to the `scaleX` property and the second to the `scaleY` property. Please cross-reference the documentation for the Action you're using to see if it supports this.

In the Actions which take two values, such as Set XY, Set Scale, Set Origin, Set Scroll Factor, Inc XY and Scale XY, the second value is the same as the first if you leave it out, or pass `undefined` or `null`. Pass 0 if you mean zero.

## Actions List

### Add Effect Bloom

Adds a bloom effect to a Camera, a Game Object, or an array of them. Bloom makes the bright parts of an image spread their light over what is around them. This Action needs WebGL.

```js
Phaser.Actions.AddEffectBloom(this.cameras.main);
```

```js
const [ bloom ] = Phaser.Actions.AddEffectBloom(this.cameras.main, {
    threshold: 0.6,
    blurRadius: 4
});
```

- `items` : A Camera, a Game Object, or an array of them.
- `config` : Optional settings.
  - `threshold` : Colors darker than this add nothing to the bloom. From 0 to 1. Default 0.5.
  - `blurRadius` : The radius of the blur which spreads the light. Default 2.
  - `blurSteps` : The number of steps of the blur. Default 4.
  - `blurQuality` : 0 (low), 1 (medium) or 2 (high). Default 0.
  - `blendAmount` : How much of the bloom is blended over the image. Default 1.
  - `blendMode` : The blend mode of the bloom. Default `Phaser.BlendModes.ADD`.
  - `useInternal` : Set `true` to add the filters to the internal filter list of the target. By default they go on the external list.

The Action builds the bloom from filters, and returns an array with one object for each target: `{ item, parallelFilters, threshold, blur }`. Change the properties of those filters to animate the bloom. Set `bloom.parallelFilters.active = false` to turn it off, or call `bloom.parallelFilters.destroy()` to remove it.

Bloom works best on a whole Camera, or on a Game Object with a solid texture. See [Filters](fx.md).

### Add Effect Shine

Adds a shine to a Camera, a Game Object, or an array of them: a highlight which moves across the target, again and again. This Action needs WebGL.

```js
const coin = this.add.sprite(200, 200, 'coin');

Phaser.Actions.AddEffectShine(coin, { duration: 1500, yoyo: true });
```

- `items` : A Camera, a Game Object, or an array of them.
- `config` : Optional settings.
  - `radius` : The width of the shine, as a part of the size of the target. Default 0.5.
  - `direction` : The direction the shine moves in, in radians. 0 is to the right, and it increases clockwise. Default 0.5.
  - `scale` : How far the shine moves, as a part of the size of the target. Default 2.
  - `colorFactor` : Four numbers, for red, green, blue and alpha, which the shiny part of the image is multiplied by. Values above 1 make a brighter shine. Default `[ 1.15, 0.85, 0.85, 1 ]`.
  - `duration` : The time the shine takes to cross the target, in ms. Default 2000.
  - `repeatDelay` : The time to wait before each repeat, in ms.
  - `ease` : The ease of the movement.
  - `yoyo` : Set `true` to move the shine back and forth.
  - `displacementMap` : The key of a texture which distorts the shine, for a scuffed surface.
  - `displacement` : The strength of the displacement map. Default 0.1.
  - `reveal` : Set `true` to show only the part of the image under the shine.
  - `useExternal` : Set `true` to add the shine to the external filter list of the target. By default it goes on the internal list.

It returns an array with one object for each target: `{ item, gradient, dynamicTexture, tween, parallelFilters, blendFilter }`. The tween moves the shine, so pause it or change its time scale to control the shine. The tween and the texture are destroyed when the target is.

### Add Mask Shape

Masks a Camera, a Game Object, or an array of them, with a shape. This Action needs WebGL.

```js
Phaser.Actions.AddMaskShape(this.cameras.main, {
    shape: 'circle',
    scaleMode: -1,
    blurRadius: 4,
    padding: 8
});
```

- `items` : A Camera, a Game Object, or an array of them.
- `config` : Optional settings.
  - `shape` : `'circle'`, `'ellipse'`, `'square'` or `'rectangle'`. Default `'circle'`.
  - `aspectRatio` : The width of an ellipse or rectangle, divided by its height. Default 1.
  - `invert` : Set `true` to show what is outside the shape, such as for a border.
  - `scaleMode` : How the shape is fitted to the region, as in Fit To Region. Default 0, which stretches the shape on each axis to fill the region, so a circle becomes an ellipse. Use -1 to keep its proportions.
  - `region` : A Rectangle to fit the shape to. By default it is the size of the game, or the size of the Game Object if `useInternal` is set.
  - `padding` : Shrinks the region on every side by this many pixels, to leave room for the blur.
  - `blurRadius` : The radius of a blur for the edge of the mask. Default 0, which is no blur.
  - `blurSteps` : The number of steps of the blur. Default 4.
  - `blurQuality` : 0 (low), 1 (medium) or 2 (high). Default 0.
  - `useInternal` : Set `true` to add the mask to the internal filter list of the target, so that it follows a Game Object. By default it goes on the external list.

It returns an array of the Mask filters it made, one for each target. See the Mask filter in [Filters](fx.md#mask).

### Align To

Takes an array of Game Objects and aligns them next to each other. The first item isn't moved. The second is aligned next to the first, the third next to the second, and so on.

```js
Phaser.Actions.AlignTo(items, position, [offsetX], [offsetY]);
```

- `items` : The array of items to be updated by this action.
- `position` : The position to align the items with. This is an align constant, such as `Phaser.Display.Align.LEFT_CENTER`.
- `offsetX` : Optional horizontal offset from the position.
- `offsetY` : Optional vertical offset from the position.

For example, to lay the items out in a row, each to the right of the one before it, with a gap of 8 pixels:

```js
Phaser.Actions.AlignTo(myObjects, Phaser.Display.Align.RIGHT_CENTER, 8);
```

### Angle

The Angle Action will _add_ the given value to the `angle` property of an array of Game Objects.

```js
Phaser.Actions.Angle(myObjects, 90);
```

As covered in the Game Objects guide, the `angle` sets the angle of rotation of a Game Object in degrees.

Because this Action is additive it means you can call it in an `update` loop, or similar, and keep incrementing the angle of the objects by small amounts.

```js
update ()
{
    Phaser.Actions.Angle(this.myObjects, 1);
}
```

This Action supports the optional `step`, `index` and `direction` parameters. See the "Step, Index and Direction" section for details.

### Call

The Call Action will take an array of Game Objects and pass them to the given callback:

```js
Phaser.Actions.Call(myObjects, callback, context);
```

The `callback` is a function that will be invoked for each Game Object in the array. It will be sent the Game Object itself as its only argument.

You can do the same thing with the native `forEach` method, which also passes the index and the array to the callback:

```js
myObjects.forEach(callback, context);
```

### Fit To Region

Moves and scales a Game Object, or an array of them, to fit a rectangle. It is a quick way to make a background fill the game, whatever the size of its texture or its origin.

```js
Phaser.Actions.FitToRegion(items, [scaleMode], [region], [itemCoverage]);
```

- `items` : A Game Object, or an array of them. Each must have a position and a scale.
- `scaleMode` : How the item is scaled.
  - `0` : Each axis is scaled to fill the region, so the item can be stretched. This is the default.
  - `-1` : Both axes are scaled by the same amount, so the item fits inside the region.
  - `1` : Both axes are scaled by the same amount, so the item covers the region.
- `region` : A Rectangle, or any object with `x`, `y`, `width` and `height`. By default it is the size of the game.
- `itemCoverage` : An object with any of `width`, `height`, `originX` and `originY`, to use in place of those of the item. This is for a Game Object which has no size or origin of its own, such as a Container.

```js
const { width, height } = this.scale;

// Cover the whole game with a background, with some of it off screen if it doesn't fit
Phaser.Actions.FitToRegion(this.add.image(0, 0, 'sky'), 1);

// Fit a logo inside the top half of the game, keeping its proportions
const top = new Phaser.Geom.Rectangle(0, 0, width, height / 2);

Phaser.Actions.FitToRegion(this.add.image(0, 0, 'logo'), -1, top);
```

The rotation of the item is ignored. A negative scale becomes positive, so flip the item with `setFlip` if you need to.

### Get First and Get Last

The Get First Action will take an array of Game Objects along with a comparison object. It will iterate the array and return the first Game Object that matches all conditions in the comparison object:

```js
const first = Phaser.Actions.GetFirst(myObjects, { scaleX: 0.5, alpha: 1 });
```

In the example above, the first Game Object that has a `scaleX` value of 0.5 and an `alpha` value of 1 will be returned. If no Game Object in the array matches the conditions, `null` is returned.

The comparison can also include references to other objects. For example, to get the first Game Object that has a specific texture, you can do:

```js
const fireTexture = this.textures.get('fire');

const first = Phaser.Actions.GetFirst(myObjects, { texture: fireTexture });
```

The comparison object can have as many properties as you like. Each property in the comparison object must map to a property on the Game Object, i.e. `visible`, `x`, `y`, `scaleX`, etc. If you include a property that Game Objects do not have, it will likely never return a match. The comparison cannot match against nested properties, such as `texture.name`. Comparisons are strict, so `===` is used to compare the values.

The Get Last Action works in exactly the same way, but returns the _last_ Game Object from the array that matches the comparison object. It does this by starting at the end of the array and iterating towards the start.

Both take an optional third argument, `index`. Get First starts its search from this index, and Get Last stops its search at it.

### Grid Align

Takes an array of Game Objects, or any objects that have public `x` and `y` properties, and then aligns them based on the grid configuration given to this action.

```js
Phaser.Actions.GridAlign(items, options);
```

- `items` : The array of items to be updated by this action.
- `options` : The GridAlign Configuration object.
  - `width`: The width of the grid in items (not pixels). -1 means lay all items out horizontally, regardless of quantity. Default -1.
  - `height` : The height of the grid in items (not pixels). -1 means lay all items out vertically, regardless of quantity. Default -1.
  - `cellWidth` : The width of the cell, in pixels, in which the item is positioned. Default 1.
  - `cellHeight` : The height of the cell, in pixels, in which the item is positioned. The same as `cellWidth` if you leave it out.
  - `position` : The alignment position. One of the `Phaser.Display.Align` consts such as `TOP_LEFT` or `RIGHT_CENTER`. Default `TOP_LEFT`.
  - `x` : Optionally place the top-left of the final grid at this coordinate.
  - `y` : Optionally place the top-left of the final grid at this coordinate.

Set only `width` and the grid has as many rows as it needs. If you set both `width` and `height`, the items which don't fit in the grid are left where they were.

```js
// 5 columns of 64x64 cells, with each item in the middle of its cell
Phaser.Actions.GridAlign(myObjects, {
    width: 5,
    cellWidth: 64,
    cellHeight: 64,
    x: 100,
    y: 100,
    position: Phaser.Display.Align.CENTER
});
```

### Inc Alpha

The Inc Alpha Action will _add_ the given value to the `alpha` property of an array of Game Objects.

```js
Phaser.Actions.IncAlpha(myObjects, 0.1);
```

As covered in the Game Objects guide, the `alpha` property controls the alpha value of a Game Object, where 0 is fully transparent and 1 is fully opaque.

Because this Action is additive it means you can call it in an `update` loop, or similar, to keep incrementing the alpha of the objects by small amounts.

```js
update ()
{
    Phaser.Actions.IncAlpha(this.myObjects, -0.01);
}
```

This Action supports the optional `step`, `index` and `direction` parameters. See the "Step, Index and Direction" section for details.

### Inc X, Inc Y and Inc XY

The Inc X Action will _add_ the given value to the `x` property of an array of Game Objects.

```js
Phaser.Actions.IncX(myObjects, 10);
```

In the example above, all Game Objects in the array will have 10 added to their current `x` value.

The Inc Y Action will _add_ the given value to the `y` property of an array of Game Objects.

```js
Phaser.Actions.IncY(myObjects, 10);
```

In this example, all Game Objects in the array will have 10 added to their current `y` value.

Both of these Actions are additive which means you can call them in an `update` loop, or similar, to keep incrementing the position of the objects by small amounts.

Both Inc X and Inc Y Actions support the optional `step`, `index` and `direction` parameters. See the "Step, Index and Direction" section for details.

The Inc XY Action will _add_ the given values to the `x` and `y` properties of an array of Game Objects.

```js
Phaser.Actions.IncXY(myObjects, 4, 6);
```

In the example above, all Game Objects in the array will have 4 added to their current `x` value and 6 added to their current `y` value.

This Action is additive which means you can call it in an `update` loop, or similar, to keep incrementing the position of the objects by small amounts.

This Action supports the optional `index` and `direction` parameters. See the "Step, Index and Direction" section for details. It also supports `step`, however this is specified as two different values, `stepX` and `stepY`, which are added to the `x` and `y` values respectively, multiplied by the iteration counter:

```js
Phaser.Actions.IncXY(myObjects, 4, 6, 1.25, 1.5);
```

In the example above, the first Game Object has 4 added to its `x` and 6 to its `y`, the second has 5.25 and 7.5 added, the third 6.5 and 9, and so on.

If you wish to set the positions of the Game Objects rather than increment them, see the Set XY Actions instead.

### Place On Circle

The Place on Circle Action takes an array of Game Objects and positions them on evenly spaced points around the circumference of the given circle.

```js
const circle = new Phaser.Geom.Circle(400, 300, 200);

Phaser.Actions.PlaceOnCircle(myObjects, circle, startAngle, endAngle);
```

The `circle` argument can be any object that has public `x`, `y` and `radius` properties, however for strongly-typed languages this Action will expect you to pass a `Phaser.Geom.Circle` object, or one that extends it. To use a Circle Shape Game Object, pass its `geom` property.

The `startAngle` and `endAngle` arguments are optional and allow you to control where the placement starts and ends. They default to 0 and 6.28, a full circle. The angles are given in radians where the value 0 is to the right and increases clockwise. So, for example, if you wanted to display an arc of Game Objects from the top of the circle to the bottom, you could use:

```js
Phaser.Actions.PlaceOnCircle(myObjects, circle, Math.PI * 1.5, Math.PI * 0.5);
```

The Game Objects are positioned in the order in which they appear in the array. The first Game Object in the array will be placed at the `startAngle` point on the circle, with the next Game Object placed at the next point around the circle, and so on. The angle between two Game Objects is the range of the angles divided by the number of Game Objects, so the last one is placed one step before the `endAngle`. They are positioned by adjusting their `x` and `y` coordinates, so their Origin will play a role in how they are displayed in relation to these points.

If you modify the underlying circle object after calling this Action, it will have no effect on the Game Objects that were positioned on it until you call this Action again. Should you wish to animate the process, you can call this Action in an `update`, tween or timed loop while modifying the circle shape.

### Place On Ellipse

The Place on Ellipse Action takes an array of Game Objects and positions them on evenly spaced points around the perimeter of the given ellipse.

```js
const ellipse = new Phaser.Geom.Ellipse(400, 300, 200, 300);

Phaser.Actions.PlaceOnEllipse(myObjects, ellipse, startAngle, endAngle);
```

The `ellipse` argument can be any object that has public `x`, `y`, `width` and `height` properties, however for strongly-typed languages this Action will expect you to pass a `Phaser.Geom.Ellipse` object, or one that extends it. To use an Ellipse Shape Game Object, pass its `geom` property.

The `startAngle` and `endAngle` arguments are optional and allow you to control where the placement starts and ends. They default to 0 and 6.28, a full turn. The angles are given in radians where the value 0 is to the right and increases clockwise. So, for example, if you wanted to display an arc of Game Objects from the top of the ellipse to the bottom, you could use:

```js
Phaser.Actions.PlaceOnEllipse(myObjects, ellipse, Math.PI * 1.5, Math.PI * 0.5);
```

The Game Objects are positioned in the order in which they appear in the array. The first Game Object in the array will be placed at the `startAngle` point on the ellipse, with the next Game Object placed at the next point around the ellipse, and so on. As with Place On Circle, the last one is placed one step before the `endAngle`. They are positioned by adjusting their `x` and `y` coordinates, so their Origin will play a role in how they are displayed in relation to these points.

If you modify the underlying ellipse object after calling this Action, it will have no effect on the Game Objects that were positioned on it until you call this Action again. Should you wish to animate the process, you can call this Action in an `update`, tween or timed loop while modifying the ellipse shape.

### Place On Line

The Place on Line Action takes an array of Game Objects and positions them on evenly spaced points along the length of the given line.

```js
const line = new Phaser.Geom.Line(100, 100, 700, 500);

Phaser.Actions.PlaceOnLine(myObjects, line);
```

The `line` argument can be any object that has public `x1`, `y1`, `x2` and `y2` properties, however for strongly-typed languages this Action will expect you to pass a `Phaser.Geom.Line` object, or one that extends it.

The Game Objects are positioned in the order in which they appear in the array. The first Game Object in the array will be placed at the `x1` and `y1` point on the line, with the next Game Object placed at the next point along the line, and so on. The gap between two Game Objects is the length of the line divided by the number of Game Objects, so the last one is placed one step before the `x2` and `y2` point. They are positioned by adjusting their `x` and `y` coordinates, so their Origin will play a role in how they are displayed in relation to these points.

This Action has an optional `ease` parameter, which is the name of an [easing equation](tweens.md#easing-equations), or a function. The Game Objects are then spaced by the ease, not evenly. For example, `'Sine.easeInOut'` bunches them towards the two ends of the line:

```js
Phaser.Actions.PlaceOnLine(myObjects, line, 'Sine.easeInOut');
```

If you modify the underlying line object after calling this Action, it will have no effect on the Game Objects that were positioned on it until you call this Action again. Should you wish to animate the process, you can call this Action in an `update`, tween or timed loop while modifying the line shape.

### Place On Rectangle

The Place on Rectangle Action takes an array of Game Objects and positions them on evenly spaced points around the perimeter of the given rectangle.

```js
const rect = new Phaser.Geom.Rectangle(100, 100, 600, 400);

Phaser.Actions.PlaceOnRectangle(myObjects, rect);
```

The `rect` argument should be an instance of a `Phaser.Geom.Rectangle` object, or one that extends it.

Placement starts from the top-left of the rectangle and continues around it in a clockwise direction. The Game Objects are positioned in the order in which they appear in the array. The first Game Object in the array will be placed at the top-left of the rectangle, with the next Game Object placed at the next point around the rectangle, and so on until it wraps around to the top-left point again. They are positioned by adjusting their `x` and `y` coordinates, so their Origin will play a role in how they are displayed in relation to these points.

This Action also has an optional `shift` parameter. This allows you to control the starting point of the placement. By default, the first Game Object in the array is positioned at the first point on the perimeter. But the `shift` parameter allows you to start the placement from a different point. For example, if you set `shift` to be 1, then the first Game Object in the array will be placed at the second point on the perimeter, instead of the first. If you set `shift` to be 2, then the first Game Object in the array will be placed at the third point on the perimeter, and so on. A negative `shift` moves the start the other way. The Game Objects will still wrap around the full perimeter of the rectangle, regardless of the `shift` value.

```js
Phaser.Actions.PlaceOnRectangle(myObjects, rect, 2);
```

If you modify the underlying rectangle object after calling this Action, it will have no effect on the Game Objects that were positioned on it until you call this Action again. Should you wish to animate the process, you can call this Action in an `update`, tween or timed loop while modifying the rectangle shape, or the `shift` value.

### Place On Triangle

The Place on Triangle Action takes an array of Game Objects and positions them on evenly spaced points around the perimeter of the given triangle.

```js
const triangle = new Phaser.Geom.Triangle(400, 100, 100, 500, 700, 500);

Phaser.Actions.PlaceOnTriangle(myObjects, triangle);
```

The `triangle` argument can be any object that has public `x1`, `y1`, `x2`, `y2`, `x3` and `y3` properties, however for strongly-typed languages this Action will expect you to pass a `Phaser.Geom.Triangle` object, or one that extends it. To use a Triangle Shape Game Object, pass its `geom` property.

The Game Objects are positioned in the order in which they appear in the array. The first Game Object in the array will be placed at the `x1` and `y1` point on the triangle, with the next Game Object placed at the next point around the triangle, and so on until it reaches the starting point again. The points on each side of the triangle are calculated using Bresenham's line algorithm, with overlaps removed.

The Game Objects are positioned by adjusting their `x` and `y` coordinates, so their Origin will play a role in how they are displayed in relation to these points.

This Action has an optional `stepRate` parameter, which controls how many points are sampled along each side. It defaults to 1. A higher value samples fewer points, which are further apart, and a lower value samples more.

If you modify the underlying triangle object after calling this Action, it will have no effect on the Game Objects that were positioned on it until you call this Action again. Should you wish to animate the process, you can call this Action in an `update`, tween or timed loop while modifying the triangle shape.

### Play Animation

The Play Animation Action will start playing the given animation on all Game Objects in the array.

```js
Phaser.Actions.PlayAnimation(myObjects, key);
```

The `key` is the key of an animation, an Animation instance, or a play configuration object, as you would pass to the `play` method of a Sprite. See [Animations](animations.md).

This Action will check to ensure that the Game Object has an Animation State component before trying to play the animation. If it doesn't, it will be skipped.

The Action has an optional `ignoreIfPlaying` parameter. If set to `true` it will not start the animation if the Game Object is already playing the given animation. The default value is `false`.

### Property Value Inc

Takes an array of Game Objects, or any objects that have a public property as defined in `key`, and then _adds_ the given value to it. The optional `step` property is applied incrementally, multiplied by each item in the array.

```js
Phaser.Actions.PropertyValueInc(items, key, value, [step], [index], [direction]);
```

- `items` : The array of items to be updated by this action.
- `key` : The property to be updated.
- `value` : The amount to be added to the property.
- `step` : This is added to the value amount, multiplied by the iteration counter.
- `index` : An optional offset to start searching from within the items array.
- `direction` : The direction to iterate through the array. 1 is from the index to the end, -1 from the index to the beginning.

### Property Value Set

Takes an array of Game Objects, or any objects that have a public property as defined in `key`, and then sets it to the given value. The optional `step` property is applied incrementally, multiplied by each item in the array.

```js
Phaser.Actions.PropertyValueSet(items, key, value, [step], [index], [direction]);
```

- `items` : The array of items to be updated by this action.
- `key` : The property to be updated.
- `value` : The amount to set the property to.
- `step` : This is added to the value amount, multiplied by the iteration counter.
- `index` : An optional offset to start searching from within the items array.
- `direction` : The direction to iterate through the array. 1 is from the index to the end, -1 from the index to the beginning.

### Random Circle

The Random Circle Action takes an array of Game Objects and positions them at random locations within a circle shape.

```js
const circle = new Phaser.Geom.Circle(400, 300, 200);

Phaser.Actions.RandomCircle(myObjects, circle);
```

The `circle` argument can be any object that has public `x`, `y` and `radius` properties, however for strongly-typed languages this Action will expect you to pass a `Phaser.Geom.Circle` object, or one that extends it.

The Game Objects are positioned in the order in which they appear in the array. The first Game Object in the array will be placed at a random point within the circle, with the next Game Object placed at the next random point within the circle, and so on until it reaches the end of the array. They are positioned by adjusting their `x` and `y` coordinates, so their Origin will play a role in how they are displayed in relation to these points.

This Action does not try to fit the bounds of the Game Object within the circle, it only places them by their position, so it's entirely possible that your Game Objects will extend outside of the circle depending on their size. The random positions chosen from the circle are uniformly distributed, meaning that it's just as likely to return a point within the center of the circle as it is on the edge of the circle.

If you modify the underlying circle object after calling this Action, it will have no effect on the Game Objects that were positioned within it until you call this Action again. Note that calling this Action multiple times will always result in you getting different random positions back.

### Random Ellipse

The Random Ellipse Action takes an array of Game Objects and positions them at random locations within an ellipse shape.

```js
const ellipse = new Phaser.Geom.Ellipse(400, 300, 200, 300);

Phaser.Actions.RandomEllipse(myObjects, ellipse);
```

The `ellipse` argument can be any object that has public `x`, `y`, `width` and `height` properties, however for strongly-typed languages this Action will expect you to pass a `Phaser.Geom.Ellipse` object, or one that extends it.

The Game Objects are positioned in the order in which they appear in the array. The first Game Object in the array will be placed at a random point within the ellipse, with the next Game Object placed at the next random point within the ellipse, and so on until it reaches the end of the array. They are positioned by adjusting their `x` and `y` coordinates, so their Origin will play a role in how they are displayed in relation to these points.

This Action does not try to fit the bounds of the Game Object within the ellipse, it only places them by their position, so it's entirely possible that your Game Objects will extend outside of the ellipse depending on their size.

If you modify the underlying ellipse object after calling this Action, it will have no effect on the Game Objects that were positioned within it until you call this Action again. Note that calling this Action multiple times will always result in you getting different random positions back.

### Random Line

The Random Line Action takes an array of Game Objects and positions them at random locations along the length of a line segment.

```js
const line = new Phaser.Geom.Line(100, 100, 700, 500);

Phaser.Actions.RandomLine(myObjects, line);
```

The `line` argument can be any object that has public `x1`, `y1`, `x2` and `y2` properties, however for strongly-typed languages this Action will expect you to pass a `Phaser.Geom.Line` object, or one that extends it.

The Game Objects are positioned in the order in which they appear in the array. The first Game Object in the array will be placed at a random point on the line, with the next Game Object placed at the next random point on the line, and so on until it reaches the end of the array. They are positioned by adjusting their `x` and `y` coordinates, so their Origin will play a role in how they are displayed in relation to these points.

If you modify the underlying line object after calling this Action, it will have no effect on the Game Objects that were previously positioned on it until you call this Action again. Note that calling this Action multiple times will always result in you getting different random positions back.

### Random Rectangle

The Random Rectangle Action takes an array of Game Objects and positions them at random locations within a rectangle shape.

```js
const rect = new Phaser.Geom.Rectangle(100, 100, 600, 400);

Phaser.Actions.RandomRectangle(myObjects, rect);
```

The `rect` argument can be any object that has public `x`, `y`, `width` and `height` properties, however for strongly-typed languages this Action will expect you to pass a `Phaser.Geom.Rectangle` object, or one that extends it.

The Game Objects are positioned in the order in which they appear in the array. The first Game Object in the array will be placed at a random point within the rectangle, with the next Game Object placed at the next random point within the rectangle, and so on until it reaches the end of the array. They are positioned by adjusting their `x` and `y` coordinates, so their Origin will play a role in how they are displayed in relation to these points.

This Action does not try to fit the bounds of the Game Object within the rectangle, it only places them by their position, so it's entirely possible that your Game Objects will extend outside of the rectangle depending on their size.

If you modify the underlying rectangle object after calling this Action, it will have no effect on the Game Objects that were positioned within it until you call this Action again. Note that calling this Action multiple times will always result in you getting different random positions back.

### Random Triangle

The Random Triangle Action takes an array of Game Objects and positions them at random locations within a triangle shape.

```js
const triangle = new Phaser.Geom.Triangle(400, 100, 100, 500, 700, 500);

Phaser.Actions.RandomTriangle(myObjects, triangle);
```

The `triangle` argument can be any object that has public `x1`, `y1`, `x2`, `y2`, `x3` and `y3` properties, however for strongly-typed languages this Action will expect you to pass a `Phaser.Geom.Triangle` object, or one that extends it.

The Game Objects are positioned in the order in which they appear in the array. The first Game Object in the array will be placed at a random point within the triangle, with the next Game Object placed at the next random point within the triangle, and so on until it reaches the end of the array. They are positioned by adjusting their `x` and `y` coordinates, so their Origin will play a role in how they are displayed in relation to these points.

This Action does not try to fit the bounds of the Game Object within the triangle, it only places them by their position, so it's entirely possible that your Game Objects will extend outside of the triangle depending on their size.

If you modify the underlying triangle object after calling this Action, it will have no effect on the Game Objects that were positioned within it until you call this Action again. Note that calling this Action multiple times will always result in you getting different random positions back.

### Rotate

The Rotate Action will _add_ the given value to the `rotation` property of an array of Game Objects.

```js
Phaser.Actions.Rotate(myObjects, 0.5);
```

As covered in the Game Objects guide, the `rotation` sets the angle of rotation of a Game Object in radians.

Because this Action is additive it means you can call it in an `update` loop, or similar, and keep incrementing the rotation of the objects by small amounts.

This Action supports the optional `step`, `index` and `direction` parameters. See the "Step, Index and Direction" section for details.

### Rotate Around

Rotates each item around the given point by the given angle in radians. It changes the position of the items, not their `rotation`.

```js
Phaser.Actions.RotateAround(items, point, angle);
```

- `items` : An array of Game Objects. The contents of this array are updated by this Action.
- `point` : Any object with public x and y properties.
- `angle` : The angle to rotate by, in radians.

Call it in an `update` loop to make the items orbit the point:

```js
update ()
{
    Phaser.Actions.RotateAround(this.myObjects, { x: 400, y: 300 }, 0.01);
}
```

### Rotate Around Distance

Rotates an array of Game Objects around a point by the given angle, and places each of them at the given distance from it.

```js
Phaser.Actions.RotateAroundDistance(items, point, angle, distance);
```

- `items` : An array of Game Objects. The contents of this array are updated by this Action.
- `point` : Any object with public x and y properties.
- `angle` : The angle to rotate by, in radians.
- `distance` : The distance from the point of rotation in pixels. If it is 0, the items are not moved.

### Scale X, Y and XY

The Scale Actions will _add_ the given value to the `scaleX` or `scaleY` properties of an array of Game Objects.

```js
Phaser.Actions.ScaleX(myObjects, 0.5);
Phaser.Actions.ScaleY(myObjects, 0.5);
Phaser.Actions.ScaleXY(myObjects, 0.5, 0.25);
```

In the example above, all Game Objects in the array will have 0.5 added to their current `scaleX` value. The Scale Y Action will do the same for the `scaleY` property. The Scale XY Action adds its first value to the `scaleX` property and its second to the `scaleY` property. You can pick whichever action suits your needs.

Because these Actions are additive it means you can call them in an `update` loop, or similar, and keep modifying the scale of the objects by small amounts.

Scale X and Scale Y support the optional `step`, `index` and `direction` parameters. Scale XY takes `stepX` and `stepY` in place of `step`. See the "Step, Index and Direction" section for details.

### Set Alpha

The Set Alpha Action will set the `alpha` property of an array of Game Objects to the given value:

```js
Phaser.Actions.SetAlpha(myObjects, 0.5);
```

As covered in the Game Objects guide, the `alpha` property controls the alpha value of a Game Object, where 0 is fully transparent and 1 is fully opaque.

The Set Alpha Action does not test to see if the Game Object has an Alpha component. It just sets the property regardless, so be careful about the array of items you pass.

This Action supports the optional `step`, `index` and `direction` parameters. See the "Step, Index and Direction" section for details.

### Set Blend Mode

The Set Blend Mode Action will set the `blendMode` property of an array of Game Objects to the given value:

```js
Phaser.Actions.SetBlendMode(myObjects, Phaser.BlendModes.ADD);
```

Please see the Blend Modes section of the guide for details about the different modes available.

The Set Blend Mode Action does not test to see if the Game Object supports blend modes. It just sets the property regardless, so be careful about the array of items you pass.

This Action supports the optional `index` and `direction` parameters. See the "Step, Index and Direction" section for details. Note that it does not include `step` support.

### Set Depth

The Set Depth Action will set the `depth` property of an array of Game Objects to the given value:

```js
Phaser.Actions.SetDepth(myObjects, 100);
```

As covered in the Game Objects guide, the `depth` property controls the rendering order of a Game Object, where the higher the value, the more it will be rendered on-top of other Game Objects.

The Set Depth Action does not test to see if the Game Object has a Depth component. It just sets the property regardless, so be careful about the array of items you pass.

This Action supports the optional `step`, `index` and `direction` parameters. See the "Step, Index and Direction" section for details.

### Set Hit Area

Calls `setInteractive` on each of the Game Objects, to enable them for input with the same hit area and callback. See [Input](input.md).

```js
Phaser.Actions.SetHitArea(items, [hitArea], [callback]);
```

- `items` : An array of Game Objects. The contents of this array are updated by this Action.
- `hitArea` : Either an input configuration object, or a geometric shape that defines the hit area for the Game Object. If not given it will try to create a Rectangle based on the texture frame.
- `callback` : The callback that determines if the pointer is within the Hit Area shape or not. If you provide a shape you must also provide a callback.

### Set Origin

The Set Origin Action will set the `originX` and `originY` properties of an array of Game Objects to the given values, and then update their display origin:

```js
Phaser.Actions.SetOrigin(myObjects, 0, 0.5);
```

In the example above, all Game Objects in the array will have their `originX` property set to 0 and their `originY` property set to 0.5. If you leave out the second value, both are set to the first.

The Set Origin Action calls the `updateDisplayOrigin` method of each item, so only pass it Game Objects which have an Origin component.

This Action supports the optional `stepX`, `stepY`, `index` and `direction` parameters. See the "Step, Index and Direction" section for details.

### Set Rotation

The Set Rotation Action will set the `rotation` property of an array of Game Objects to the given value:

```js
Phaser.Actions.SetRotation(myObjects, 1.5707);
```

As covered in the Game Objects guide, the `rotation` sets the angle of rotation of a Game Object in radians.

The Set Rotation Action does not test to see if the Game Object has a Transform component. It just sets the property regardless, so be careful about the array of items you pass.

This Action supports the optional `step`, `index` and `direction` parameters. See the "Step, Index and Direction" section for details.

### Set Scale

The Set Scale Action will set the `scaleX` and `scaleY` properties of an array of Game Objects to the given values:

```js
Phaser.Actions.SetScale(myObjects, 0.5, 0.25);
```

In the example above, all Game Objects in the array will have their `scaleX` property set to 0.5 and their `scaleY` property set to 0.25.

The Set ScaleX Action will set the `scaleX` property of an array of Game Objects to the given value:

```js
Phaser.Actions.SetScaleX(myObjects, 0.5);
```

In the example above, all Game Objects in the array will have their `scaleX` property set to 0.5. Their `scaleY` properties will remain untouched.

The Set ScaleY Action will set the `scaleY` property of an array of Game Objects to the given value:

```js
Phaser.Actions.SetScaleY(myObjects, 0.25);
```

In the example above, all Game Objects in the array will have their `scaleY` property set to 0.25. Their `scaleX` properties will remain untouched.

The Set Scale Actions do not test to see if the Game Object has a Transform component. It just sets the properties regardless, so be careful about the array of items you pass.

Set Scale supports the optional `stepX`, `stepY`, `index` and `direction` parameters. Set ScaleX and Set ScaleY take a single `step` in place of the two. See the "Step, Index and Direction" section for details.

### Set Scroll Factor

The Set Scroll Factor Action will set the `scrollFactorX` and `scrollFactorY` properties of an array of Game Objects to the given values:

```js
Phaser.Actions.SetScrollFactor(myObjects, 1, 0);
```

In the example above, all Game Objects in the array will have their `scrollFactorX` property set to 1 and their `scrollFactorY` property set to 0.

The Set ScrollFactorX Action will set the `scrollFactorX` property of an array of Game Objects to the given value:

```js
Phaser.Actions.SetScrollFactorX(myObjects, 1);
```

In the example above, all Game Objects in the array will have their `scrollFactorX` property set to 1. Their `scrollFactorY` properties will remain untouched.

The Set ScrollFactorY Action will set the `scrollFactorY` property of an array of Game Objects to the given value:

```js
Phaser.Actions.SetScrollFactorY(myObjects, 0);
```

In the example above, all Game Objects in the array will have their `scrollFactorY` property set to 0. Their `scrollFactorX` properties will remain untouched.

The Set Scroll Factor Actions do not test to see if the Game Object has a Scroll Factor component. It just sets the properties regardless, so be careful about the array of items you pass.

Set Scroll Factor supports the optional `stepX`, `stepY`, `index` and `direction` parameters. Set ScrollFactorX and Set ScrollFactorY take a single `step` in place of the two. See the "Step, Index and Direction" section for details.

### Set Tint

The Set Tint Action takes an array of Game Objects and calls the `setTint` method on each of them:

```js
Phaser.Actions.SetTint(myObjects, 0xff0000);
```

As covered in the Game Objects guide, tinting allows you to change the color of a Game Object by applying a tint to it. A tint works by taking the original pixel color values from the Game Object, and then multiplying each of them by the color value of the tint. You can provide either one color value, in which case the whole Game Object will be tinted in that color. Or you can provide a color per corner:

```js
Phaser.Actions.SetTint(myObjects, 0xff0000, 0x00ff00, 0x0000ff, 0xff00ff);
```

In the example above the Game Object will be tinted with a red color in the top-left corner, green in the top-right, blue in the bottom-left and magenta in the bottom-right. The colors are blended together across the extent of the Game Object.

The Set Tint Action does not test to see if the Game Object has a Tint component. It calls the method regardless, so be careful about the array of items you pass.

### Set Visible

The Set Visible Action will set the `visible` property of an array of Game Objects to the given value:

```js
Phaser.Actions.SetVisible(myObjects, false);
```

As covered in the Game Objects guide, the `visible` property controls if a Game Object is rendered or not.

This Action supports the optional `index` and `direction` parameters. See the "Step, Index and Direction" section for details. Note that it does not include `step` support.

### Set XY

The Set XY Action will set the `x` and `y` properties of an array of Game Objects to the given values:

```js
Phaser.Actions.SetXY(myObjects, 100, 200);
```

In the example above, all Game Objects in the array will have their `x` property set to 100 and their `y` property set to 200.

The Set X Action will set the `x` property of an array of Game Objects to the given value:

```js
Phaser.Actions.SetX(myObjects, 100);
```

In the example above, all Game Objects in the array will have their `x` property set to 100. Their `y` properties will remain untouched.

The Set Y Action will set the `y` property of an array of Game Objects to the given value:

```js
Phaser.Actions.SetY(myObjects, 200);
```

In the example above, all Game Objects in the array will have their `y` property set to 200. Their `x` properties will remain untouched.

The Set XY Actions do not test to see if the Game Object has a Transform component. It just sets the properties regardless, so be careful about the array of items you pass.

Set XY supports the optional `stepX`, `stepY`, `index` and `direction` parameters. Set X and Set Y take a single `step` in place of the two. See the "Step, Index and Direction" section for details.

If you wish to increment the positions of the Game Objects rather than set them, see the Inc X, Inc Y and Inc XY Actions instead.

### Shift Position

The Shift Position Action takes an array of Game Objects and then iterates through them, adjusting their `x` and `y` positions to be that of the entry next to them in the array. One Game Object is the 'head' item. By default it is the **last** one in the array. The position of the head is set to the `x` and `y` values you pass to this Action:

```js
Phaser.Actions.ShiftPosition(myObjects, 400, 300);
```

In the example above, the last Game Object in the array will be positioned at 400 x 300. The Game Object before it in the array will have its position set to whatever position the last Game Object had before it was moved, and so on. At the start of the array, the first Game Object will have its position set to that of the second.

You can pass in the `direction` parameter, which controls which end of the array is the head. The default value is 0, which means the last item is the head. If you pass in a value of 1 the first item in the array is the head, and each of the others takes the position of the one before it.

```js
Phaser.Actions.ShiftPosition(myObjects, 400, 300, 1);
```

The Action returns a Vector2 that contains the position which the Game Object at the tail end had before the Action was called. Pass an object as the fifth argument, `output`, to have the position stored in it.

A good way to think about this Action is with the classic Nokia Snake game. When the snake moves, the 'head' of the snake moves in one direction and then all tail pieces shift to be in the position of the previous tail segment. This Action can be used to replicate this effect.

### Shuffle

The Shuffle Action will take an array, which can be of anything, but is primarily meant for Game Objects, and shuffles the contents of it:

```js
Phaser.Actions.Shuffle(myObjects);
```

The contents of the array are shuffled in place. No new array is created.

To shuffle a Group, call `myGroup.shuffle()`.

### Smooth Step and Smoother Step

Sets a property of each Game Object to a value from the smoothstep function, `Phaser.Math.SmoothStep`, or the smootherstep function, `Phaser.Math.SmootherStep`, based on its position in the array.

```js
Phaser.Actions.SmoothStep(items, property, min, max, [inc]);
Phaser.Actions.SmootherStep(items, property, min, max, [inc]);
```

- `items` : An array of Game Objects. The contents of this array are updated by this Action.
- `property` : The property of the Game Object to set.
- `min` : The left edge of the smoothstep. It should be smaller than `max`.
- `max` : The right edge of the smoothstep.
- `inc` : Should the property value be incremented (`true`) or set (`false`)?

The values are between 0 and 1, not between `min` and `max`. The input for each Game Object is its index multiplied by `(max - min) / items.length`, and the function returns 0 for an input at or below `min`, 1 for an input at or above `max`, and eases between them. So with a `min` of 0, the Game Objects are given values which ease from 0 to just below 1:

```js
Phaser.Actions.SmoothStep(myObjects, 'alpha', 0, 1);
```

To spread values between two numbers of your own, use the Spread Action.

### Spread

The Spread Action takes an array of Game Objects and sets a property of each of them to a value between `min` and `max`, in even steps. The first Game Object is given `min` and the last is given `max`.

```js
Phaser.Actions.Spread(items, property, min, max, [inc]);
```

- `items` : An array of Game Objects. The contents of this array are updated by this Action.
- `property` : The property of the Game Object to spread.
- `min` : The minimum value.
- `max` : The maximum value.
- `inc` : Should the values be added to the property (`true`) or set (`false`)? The default is `false`.

For example, to make the alpha of an array of Sprites go from 0 to 1:

```js
Phaser.Actions.Spread(myObjects, 'alpha', 0, 1);
```

If the array has only one item, it is given the value half way between `min` and `max`.

### Toggle Visible

The Toggle Visible Action will take an array of Game Objects and then toggle the 'visible' state of each of them:

```js
Phaser.Actions.ToggleVisible(myObjects);
```

If the Game Object is visible it will be set to invisible. If it is invisible it will be set to visible.

The Toggle Visible Action does not test to see if the Game Object has a visible property. It just sets the property regardless, so be careful about the array of items you pass.

### Wrap In Rectangle

The Wrap In Rectangle Action takes an array of Game Objects and wraps their `x` and `y` positions to keep them inside the given rectangle. A Game Object which leaves one side of the rectangle comes back in at the opposite side.

```js
const rect = new Phaser.Geom.Rectangle(0, 0, 800, 600);

Phaser.Actions.WrapInRectangle(myObjects, rect);
```

The optional `padding` parameter is added to each side of the rectangle. Use it to let a Game Object move fully out of view before it wraps:

```js
Phaser.Actions.WrapInRectangle(myObjects, rect, 32);
```

Call this Action in an `update` loop, after you have moved the Game Objects:

```js
update ()
{
    Phaser.Actions.IncX(this.myObjects, 2);
    Phaser.Actions.WrapInRectangle(this.myObjects, this.rect, 32);
}
```
