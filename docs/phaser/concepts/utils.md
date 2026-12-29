# Utils

[Original](https://phaser.io/oss/docs/phaser/concepts/utils) · [Guide](../README.md)

`Phaser.Utils` is a set of helper functions for arrays, objects, strings and Base64 data. Phaser uses them itself, and you can use them in your game.

Phaser also has a small set of data structures in `Phaser.Structs`. See [Phaser.Structs](#phaserstructs) at the end of this page.

## Phaser.Utils.Array

Functions for working with arrays. Unless it says otherwise, each function changes the array you give it.

Many of them treat the array as a list of things drawn from back to front, as the Display List is. The "top" is the end of the array, and the "back" is the start. To move an item "up" is to move it towards the end.

### Adding elements

- Add an item to the end of an array.

  ```js
  Phaser.Utils.Array.Add(array, item, limit, callback, context);
  ```

  - `item` : The item, or an array of items, to add. An item which is already in the array is not added again.
  - `limit` : Optional. The most items the array can hold.
  - `callback` : Optional. Called with each item which was added.
  - `context` : Optional. The context in which the callback is called.

  It returns the item, or an array of the items, which it added, or `null` if it added none.

  ```js
  const array = [ 1, 2, 3 ];

  Phaser.Utils.Array.Add(array, 4);
  // array is [ 1, 2, 3, 4 ]

  Phaser.Utils.Array.Add(array, 2);
  // returns null, as 2 is already in the array
  ```

- Add an item to an array at an index.

  ```js
  Phaser.Utils.Array.AddAt(array, item, index, limit, callback, context);
  ```

  - `index` : The index to add the item at. The default is 0, the start of the array.

  ```js
  const array = [ 1, 2, 3 ];

  Phaser.Utils.Array.AddAt(array, 4, 1);
  // array is [ 1, 4, 2, 3 ]
  ```

### Removing elements

- Remove an item from an array.

  ```js
  Phaser.Utils.Array.Remove(array, item, callback, context);
  ```

  - `item` : The item, or an array of items, to remove.
  - `callback` : Optional. Called with each item which was removed.
  - `context` : Optional. The context in which the callback is called.

  It removes the first occurrence of the item. It returns the item, or an array of the items, which it removed, or `null` if it removed none.

  ```js
  const array = [ 1, 2, 3, 2 ];

  Phaser.Utils.Array.Remove(array, 2);
  // array is [ 1, 3, 2 ]
  ```

- Remove the item at an index, and return it.

  ```js
  Phaser.Utils.Array.RemoveAt(array, index, callback, context);
  ```

  - `index` : The index of the item to remove. If it is not in the array, the function throws an error.

  ```js
  const array = [ 1, 2, 3 ];

  Phaser.Utils.Array.RemoveAt(array, 1);
  // array is [ 1, 3 ]
  ```

- Remove the items from `startIndex` up to, but not including, `endIndex`, and return them in an array.

  ```js
  Phaser.Utils.Array.RemoveBetween(array, startIndex, endIndex, callback, context);
  ```

  ```js
  const array = [ 1, 2, 3, 4, 5 ];

  Phaser.Utils.Array.RemoveBetween(array, 1, 3);
  // returns [ 2, 3 ]
  // array is [ 1, 4, 5 ]
  ```

- Remove a random item, and return it.

  ```js
  Phaser.Utils.Array.RemoveRandomElement(array, start, length);
  ```

  - `start` : The index to start choosing from. The default is 0.
  - `length` : The number of items, from `start`, to choose from. The default is the rest of the array.

  It returns `undefined` if there are no items in the range.

  ```js
  const array = [ 1, 2, 3 ];

  const item = Phaser.Utils.Array.RemoveRandomElement(array);
  // item is 1, 2 or 3, and array has the other two
  ```

- Remove the item at an index, and return it. This is a faster version of `array.splice(index, 1)`.

  ```js
  Phaser.Utils.Array.SpliceOne(array, index);
  ```

  ```js
  const array = [ 1, 2, 3 ];

  Phaser.Utils.Array.SpliceOne(array, 1);
  // returns 2
  // array is [ 1, 3 ]
  ```

### Moving elements

- Move an item to a new index.

  ```js
  Phaser.Utils.Array.MoveTo(array, item, index);
  ```

  ```js
  const array = [ 1, 2, 3, 4 ];

  Phaser.Utils.Array.MoveTo(array, 3, 1);
  // array is [ 1, 3, 2, 4 ]
  ```

- Move an item up by one place, towards the end of the array.

  ```js
  Phaser.Utils.Array.MoveUp(array, item);
  ```

  ```js
  const array = [ 1, 2, 3 ];

  Phaser.Utils.Array.MoveUp(array, 2);
  // array is [ 1, 3, 2 ]
  ```

- Move an item down by one place, towards the start of the array.

  ```js
  Phaser.Utils.Array.MoveDown(array, item);
  ```

  ```js
  const array = [ 1, 2, 3 ];

  Phaser.Utils.Array.MoveDown(array, 2);
  // array is [ 2, 1, 3 ]
  ```

- Move an item so that it is directly above `baseElement`, which is the place after it. If the item is already above `baseElement`, it isn't moved.

  ```js
  Phaser.Utils.Array.MoveAbove(array, item, baseElement);
  ```

  ```js
  const array = [ 1, 2, 3, 4 ];

  Phaser.Utils.Array.MoveAbove(array, 1, 3);
  // array is [ 2, 3, 1, 4 ]
  ```

- Move an item so that it is directly below `baseElement`, which is the place before it. If the item is already below `baseElement`, it isn't moved.

  ```js
  Phaser.Utils.Array.MoveBelow(array, item, baseElement);
  ```

  ```js
  const array = [ 1, 2, 3, 4 ];

  Phaser.Utils.Array.MoveBelow(array, 4, 2);
  // array is [ 1, 4, 2, 3 ]
  ```

### Sorting & Shuffling

- Shuffle an array into a random order.

  ```js
  Phaser.Utils.Array.Shuffle(array);
  ```

  ```js
  const deck = [ 'ace', 'king', 'queen', 'jack' ];

  Phaser.Utils.Array.Shuffle(deck);
  // deck is in a random order, such as [ 'queen', 'ace', 'jack', 'king' ]
  ```

- Sort an array of strings by the digits in each string. All other characters are ignored.

  ```js
  Phaser.Utils.Array.SortByDigits(array);
  ```

  ```js
  const array = [ 'item20', 'item5', 'item100', 'item1' ];

  Phaser.Utils.Array.SortByDigits(array);
  // array is [ 'item1', 'item5', 'item20', 'item100' ]
  ```

- Sort an array, keeping items which compare as equal in the order they were in.

  ```js
  Phaser.Utils.Array.StableSort(array, compare);
  ```

  - `compare` : The comparison function, as for `Array.sort`.

  ```js
  const array = [ 5, 2, 9, 1 ];

  Phaser.Utils.Array.StableSort(array, (a, b) => a - b);
  // array is [ 1, 2, 5, 9 ]
  ```

- Put the k-th smallest item at index `k`, without sorting the whole array. After the call, every item before index `k` is no larger than the item at `k`, and every item after it is no smaller.

  ```js
  Phaser.Utils.Array.QuickSelect(array, k, left, right, compare);
  ```

  - `k` : The index to place the item at.
  - `left` : Optional. The start of the range to work on. The default is 0.
  - `right` : Optional. The end of the range to work on. The default is the last index.
  - `compare` : Optional. A comparison function, as for `Array.sort`.

  ```js
  const array = [ 10, 4, 5, 8, 6, 11, 26 ];

  Phaser.Utils.Array.QuickSelect(array, 2);
  // array[2] is 6, the third smallest value
  ```

> **Note**
>
> `Shuffle`, `GetRandom` and `RemoveRandomElement` use JavaScript's `Math.random`, so a seed has no effect on them. For a shuffle or a pick which you can repeat from a seed, use `Phaser.Math.RND.shuffle(array)` and `Phaser.Math.RND.pick(array)`. See [RandomDataGenerator](math.md#randomdatagenerator).

### Retrieving Elements

- Get the first item in an array which matches. If none matches, it returns `null`.

  ```js
  Phaser.Utils.Array.GetFirst(array, property, value, startIndex, endIndex);
  ```

  - `property` : Optional. The property to test on each item.
  - `value` : Optional. The value the property must be equal to (`===`). If not given, an item matches if it has the property at all.
  - `startIndex` : Optional. The index to search from. The default is 0.
  - `endIndex` : Optional. The index to search up to, but not including. The default is the length of the array.

  ```js
  const array = [
      { name: 'apple', color: 'red' },
      { name: 'banana', color: 'yellow' },
      { name: 'grape', color: 'purple' },
      { name: 'strawberry', color: 'red' },
      { name: 'squash', color: 'yellow' },
      { name: 'eggplant', color: 'purple' }
  ];

  Phaser.Utils.Array.GetFirst(array, 'color', 'yellow');
  // { name: 'banana', color: 'yellow' }

  Phaser.Utils.Array.GetFirst(array);
  // { name: 'apple', color: 'red' }

  Phaser.Utils.Array.GetFirst(array, 'color', 'purple', 3, 6);
  // { name: 'eggplant', color: 'purple' }
  ```

- Get every item in an array which matches, as a new array. It takes the same arguments as `GetFirst`.

  ```js
  Phaser.Utils.Array.GetAll(array, property, value, startIndex, endIndex);
  ```

  ```js
  Phaser.Utils.Array.GetAll(array, 'color', 'yellow');
  // [ { name: 'banana', color: 'yellow' }, { name: 'squash', color: 'yellow' } ]
  ```

- Get a random item from an array. It returns `null` if the array is empty.

  ```js
  Phaser.Utils.Array.GetRandom(array, startIndex, length);
  ```

  - `startIndex` : Optional. The index to start choosing from. The default is 0.
  - `length` : Optional. The number of items, from `startIndex`, to choose from. The default is the rest of the array.

  ```js
  const array = [ 1, 2, 3, 4, 5 ];

  const any = Phaser.Utils.Array.GetRandom(array);
  // one of the five

  const some = Phaser.Utils.Array.GetRandom(array, 2, 2);
  // 3 or 4
  ```

- Find the value in a sorted array which is closest to a number. If two values are as close as each other, it returns the larger.

  ```js
  Phaser.Utils.Array.FindClosestInSorted(value, array, key);
  ```

  - `value` : The number to search for.
  - `array` : The array to search, which must be sorted from low to high.
  - `key` : Optional. If the array holds objects, the name of the property to compare.

  ```js
  Phaser.Utils.Array.FindClosestInSorted(5, [ 1, 3, 7, 10 ]);
  // 7

  const array = [
      { id: 1, value: 10 },
      { id: 2, value: 20 },
      { id: 3, value: 30 },
      { id: 4, value: 40 }
  ];

  Phaser.Utils.Array.FindClosestInSorted(35, array, 'value');
  // { id: 4, value: 40 }
  ```

### Array Creation

- Flatten an array of arrays, however deep, into one new array.

  ```js
  Phaser.Utils.Array.Flatten(array, output);
  ```

  - `output` : Optional. An array to add the results to.

  ```js
  const flat = Phaser.Utils.Array.Flatten([ [ 1, 2 ], [ 3, [ 4, 5 ] ] ]);
  // [ 1, 2, 3, 4, 5 ]
  ```

- Create an array of the numbers from `start` to `end`, including both.

  ```js
  Phaser.Utils.Array.NumberArray(start, end, prefix, suffix);
  ```

  - `prefix`, `suffix` : Optional. Strings to put before and after each number. The array then holds strings.

  ```js
  Phaser.Utils.Array.NumberArray(1, 5);
  // [ 1, 2, 3, 4, 5 ]

  Phaser.Utils.Array.NumberArray(1, 3, 'frame_', '.png');
  // [ 'frame_1.png', 'frame_2.png', 'frame_3.png' ]
  ```

- Create an array of the numbers from `start` up to, but not including, `end`, in steps of `step`.

  ```js
  Phaser.Utils.Array.NumberArrayStep(start, end, step);
  ```

  - `start` : The start of the range. The default is 0.
  - `end` : The end of the range. If you give only one argument, it is the `end`, and `start` is 0.
  - `step` : The amount to go up or down by. The default is 1.

  ```js
  Phaser.Utils.Array.NumberArrayStep(1, 10, 2);
  // [ 1, 3, 5, 7, 9 ]

  Phaser.Utils.Array.NumberArrayStep(4);
  // [ 0, 1, 2, 3 ]
  ```

- Create an array of every pairing of the items in two arrays. Each entry is an object of the form `{ a, b }`.

  ```js
  Phaser.Utils.Array.Range(a, b, options);
  ```

  - `options` : Optional. An object with any of these properties:
    - `qty` : The number of copies of each pair. The default is 1.
    - `repeat` : The number of times to repeat the whole set, after the first. Set to -1 to repeat until `max` is reached. The default is 0.
    - `yoyo` : Follow the set with a copy of it in reverse order. The default is `false`.
    - `random` : Shuffle the result. The default is `false`.
    - `randomB` : Shuffle `b` before making the pairs. The default is `false`.
    - `max` : The most entries to create. The default is 0, for no limit.

  ```js
  const a = [ 1, 2 ];
  const b = [ 'A', 'B' ];

  Phaser.Utils.Array.Range(a, b);
  /*
  [
      { a: 1, b: 'A' },
      { a: 1, b: 'B' },
      { a: 2, b: 'A' },
      { a: 2, b: 'B' }
  ]
  */

  Phaser.Utils.Array.Range(a, b, { repeat: -1, max: 5 });
  /*
  [
      { a: 1, b: 'A' },
      { a: 1, b: 'B' },
      { a: 2, b: 'A' },
      { a: 2, b: 'B' },
      { a: 1, b: 'A' }
  ]
  */
  ```

  With `{ repeat: 1, yoyo: true }` the result has 16 entries: the four pairs, the four in reverse, and then all eight again.

### Array Manipulation

- Move an item to the top of the array, which is its end.

  ```js
  Phaser.Utils.Array.BringToTop(array, item);
  ```

  ```js
  const array = [ 1, 2, 3 ];

  Phaser.Utils.Array.BringToTop(array, 1);
  // array is [ 2, 3, 1 ]
  ```

- Move an item to the back of the array, which is its start.

  ```js
  Phaser.Utils.Array.SendToBack(array, item);
  ```

  ```js
  const array = [ 1, 2, 3 ];

  Phaser.Utils.Array.SendToBack(array, 3);
  // array is [ 3, 1, 2 ]
  ```

- Swap the places of two items. You give the items, not their indexes.

  ```js
  Phaser.Utils.Array.Swap(array, item1, item2);
  ```

  ```js
  const array = [ 1, 2, 3, 4, 5 ];

  Phaser.Utils.Array.Swap(array, 2, 5);
  // array is [ 1, 5, 3, 4, 2 ]
  ```

### Bulk Operations

- Count the items which have a property equal to a value.

  ```js
  Phaser.Utils.Array.CountAllMatching(array, property, value, startIndex, endIndex);
  ```

  - `property` : The property to test on each item.
  - `value` : The value the property must be equal to (`===`).
  - `startIndex` : Optional. The index to search from. The default is 0.
  - `endIndex` : Optional. The index to search up to, but not including. The default is the length of the array.

  ```js
  const enemies = [ { alive: true }, { alive: false }, { alive: true } ];

  const count = Phaser.Utils.Array.CountAllMatching(enemies, 'alive', true);
  // 2
  ```

- Call a function for each item in an array.

  ```js
  Phaser.Utils.Array.Each(array, callback, context, ...args);
  ```

  - `callback` : The function to call. It is given the item, and then any `args`.
  - `context` : The context in which the callback is called.
  - `args` : Optional. Any more arguments are passed to the callback, after the item.

  ```js
  const array = [ 1, 2, 3 ];
  const context = { multiplier: 2 };

  Phaser.Utils.Array.Each(array, function (item, factor)
  {
      console.log(item * factor * this.multiplier);
  }, context, 5);

  // Logs 10, 20, 30
  ```

- Call a function for each item from `startIndex` up to, but not including, `endIndex`.

  ```js
  Phaser.Utils.Array.EachInRange(array, callback, context, startIndex, endIndex, ...args);
  ```

  ```js
  const array = [ 1, 2, 3, 4, 5 ];

  Phaser.Utils.Array.EachInRange(array, (item) =>
  {
      console.log(item);
  }, null, 1, 4);

  // Logs 2, 3, 4
  ```

- Set a property to the same value on every item in an array. Only items which already have the property are changed.

  ```js
  Phaser.Utils.Array.SetAll(array, property, value, startIndex, endIndex);
  ```

  - `property` : The property to set.
  - `value` : The value to set it to.
  - `startIndex` : Optional. The index to start from. The default is 0.
  - `endIndex` : Optional. The index to go up to, but not including. The default is the length of the array.

  ```js
  const array = [ { hp: 1 }, { hp: 2 }, { hp: 3 }, { hp: 4 } ];

  Phaser.Utils.Array.SetAll(array, 'hp', 10, 1, 3);
  // array is [ { hp: 1 }, { hp: 10 }, { hp: 10 }, { hp: 4 } ]
  ```

- Replace an item in an array with another. It returns `true` if the item was replaced. It does nothing, and returns `false`, if `oldItem` is not in the array, or `newItem` already is.

  ```js
  Phaser.Utils.Array.Replace(array, oldItem, newItem);
  ```

  ```js
  const array = [ 1, 2, 3 ];

  Phaser.Utils.Array.Replace(array, 2, 4);
  // array is [ 1, 4, 3 ]
  ```

### Rotation

- Move items from the start of the array to its end.

  ```js
  Phaser.Utils.Array.RotateLeft(array, total);
  ```

  - `total` : The number of items to move. The default is 1.

  ```js
  const array = [ 1, 2, 3, 4 ];

  Phaser.Utils.Array.RotateLeft(array, 2);
  // array is [ 3, 4, 1, 2 ]
  ```

- Move items from the end of the array to its start.

  ```js
  Phaser.Utils.Array.RotateRight(array, total);
  ```

  ```js
  const array = [ 1, 2, 3, 4 ];

  Phaser.Utils.Array.RotateRight(array, 1);
  // array is [ 4, 1, 2, 3 ]
  ```

Both return the last item which was moved.

### Safe Range

- Check that a range of indexes is inside an array. The `startIndex` must be 0 or more and less than `endIndex`, and `endIndex` must be no more than the length of the array.

  ```js
  Phaser.Utils.Array.SafeRange(array, startIndex, endIndex, throwError);
  ```

  - `throwError` : Optional. Set to `true` to throw an error if the range is not safe. The default is `false`, which returns `false`.

  ```js
  const array = [ 1, 2, 3 ];

  Phaser.Utils.Array.SafeRange(array, 0, 3);
  // true

  Phaser.Utils.Array.SafeRange(array, 0, 4);
  // false
  ```

### Matrix

`Phaser.Utils.Array.Matrix` has functions for a matrix, which is an array of rows, where each row is an array of the same length. A level made of tiles, or the shape of a puzzle piece, is a matrix.

```js
const matrix = [
    [ 1, 2, 3 ],
    [ 4, 5, 6 ]
];

const Matrix = Phaser.Utils.Array.Matrix;

Matrix.RotateLeft(matrix);
// [ [ 3, 6 ], [ 2, 5 ], [ 1, 4 ] ]

Matrix.RotateRight(matrix);
// [ [ 4, 1 ], [ 5, 2 ], [ 6, 3 ] ]

Matrix.Rotate180(matrix);
// [ [ 6, 5, 4 ], [ 3, 2, 1 ] ]

Matrix.TransposeMatrix(matrix);
// [ [ 1, 4 ], [ 2, 5 ], [ 3, 6 ] ]
```

Each of these four returns a new matrix, and leaves the one you gave it as it was. `Matrix.RotateMatrix(matrix, direction)` does the same as the rotate functions, where `direction` is 90, 180, 270, -90, -180 or -270, or one of the strings `'rotateLeft'`, `'rotateRight'` or `'rotate180'`. A `direction` of 90 is the same as `RotateLeft`.

The next three change the matrix you give them:

```js
Matrix.ReverseRows(matrix);
// Reverses the items in each row: [ [ 3, 2, 1 ], [ 6, 5, 4 ] ]

Matrix.ReverseColumns(matrix);
// Reverses the order of the rows: [ [ 4, 5, 6 ], [ 1, 2, 3 ] ]

Matrix.Translate(matrix, x, y);
// Moves the items x places to the right and y places down. Items which leave one side come back on the other
```

`Matrix.CheckMatrix(matrix)` returns `true` if the value is an array of arrays which all have the same length. `Matrix.MatrixToString(matrix)` returns the matrix as a string, laid out as a table, which is handy to log.

## Phaser.Utils.Base64

Functions to convert between an ArrayBuffer and a Base64 string. Use them to store or send binary data, such as an image or a sound, as text.

### ArrayBufferToBase64

Convert an ArrayBuffer to a Base64 string. If you give a `mediaType`, the result is a data URI.

```js
Phaser.Utils.Base64.ArrayBufferToBase64(arrayBuffer, mediaType);
```

- `mediaType` : Optional. A media type, such as `'audio/ogg'` or `'image/jpeg'`.

```js
const buffer = new Uint8Array([ 72, 101, 108, 108, 111 ]).buffer; // the bytes of "Hello"

const base64 = Phaser.Utils.Base64.ArrayBufferToBase64(buffer);
// 'SGVsbG8='

const uri = Phaser.Utils.Base64.ArrayBufferToBase64(buffer, 'text/plain');
// 'data:text/plain;base64,SGVsbG8='
```

### Base64ToArrayBuffer

Convert a Base64 string, with or without a data URI at the start, to an ArrayBuffer.

```js
Phaser.Utils.Base64.Base64ToArrayBuffer(base64);
```

```js
const arrayBuffer = Phaser.Utils.Base64.Base64ToArrayBuffer('SGVsbG8=');

const bytes = new Uint8Array(arrayBuffer);
// 72, 101, 108, 108, 111

const text = String.fromCharCode(...bytes);
// 'Hello'
```

## Phaser.Utils.Objects

Functions to copy and merge objects, and to read values from them. Phaser uses the `Get` functions to read its config objects, and you can use them to read your own.

### Clone

Create a shallow copy of an object. An array in the object is copied, one level deep. A nested object is not copied: the copy and the original share it.

```js
Phaser.Utils.Objects.Clone(object);
```

```js
const original = { a: 1, b: [ 2, 3 ], c: { d: 4 } };

const copy = Phaser.Utils.Objects.Clone(original);

// copy.b is a new array
// copy.c is the same object as original.c
```

### DeepCopy

Create a deep copy of an object or an array. Every nested object and array is copied too, so the copy shares nothing with the original.

```js
Phaser.Utils.Objects.DeepCopy(source);
```

```js
const original = {
    a: 1,
    b: [ 2, 3, { d: 4 } ],
    c: { e: 5, f: [ 6, 7 ] }
};

const copy = Phaser.Utils.Objects.DeepCopy(original);

// copy.c.f is a new array
```

### Extend

Copy the properties of one or more objects onto a target object, and return the target. Later objects overwrite earlier ones.

```js
Phaser.Utils.Objects.Extend(target, source1, source2);
Phaser.Utils.Objects.Extend(true, target, source1, source2);
```

- `target` : The object to copy the properties to.
- `source1`, `source2`, ... : One or more objects to copy the properties from.
- Pass `true` as the first argument for a deep copy, which merges nested objects, where a shallow copy replaces them.

A shallow copy. The `b` of `obj2` replaces the `b` of `obj1`:

```js
const obj1 = { a: 1, b: { c: 2 } };
const obj2 = { b: { d: 3 }, e: 4 };

const result = Phaser.Utils.Objects.Extend({}, obj1, obj2);
// { a: 1, b: { d: 3 }, e: 4 }
```

A deep copy. The two `b` objects are merged:

```js
const result = Phaser.Utils.Objects.Extend(true, {}, obj1, obj2);
// { a: 1, b: { c: 2, d: 3 }, e: 4 }
```

### GetAdvancedValue

Get a value from an object, as `GetValue` does, and then work out a result from it. This lets a config object ask for a random value.

```js
Phaser.Utils.Objects.GetAdvancedValue(source, key, defaultValue);
```

- `source` : The object to get the value from.
- `key` : The name of the property. It can use periods to reach a nested property, such as `'a.b'`.
- `defaultValue` : The value to return if the property is not there.

The result depends on what the property holds:

- A function : The function is called with the `key`, and its return value is the result.
- An array : A random element of the array.
- An object with a `randInt` property, such as `{ randInt: [ 5, 10 ] }` : A random whole number between the two values.
- An object with a `randFloat` property, such as `{ randFloat: [ 0.1, 0.9 ] }` : A random number between the two values.
- Anything else : The value as it is.

```js
const config = {
    frame: [ 'red', 'green', 'blue' ],
    speed: { randInt: [ 5, 10 ] },
    scale: { randFloat: [ 0.1, 0.9 ] },
    name: (key) => key + ' processed',
    lives: 3
};

Phaser.Utils.Objects.GetAdvancedValue(config, 'frame', 'red');   // 'red', 'green' or 'blue'
Phaser.Utils.Objects.GetAdvancedValue(config, 'speed', 0);       // a whole number from 5 to 10
Phaser.Utils.Objects.GetAdvancedValue(config, 'scale', 1);       // a number from 0.1 to 0.9
Phaser.Utils.Objects.GetAdvancedValue(config, 'name', '');       // 'name processed'
Phaser.Utils.Objects.GetAdvancedValue(config, 'lives', 1);       // 3
Phaser.Utils.Objects.GetAdvancedValue(config, 'shield', 100);    // 100, the default
```

The random values come from `Phaser.Math.RND`, so the game must be running.

### GetFastValue

Get a property from the top level of an object, or a default value. It is quicker than `GetValue`, as it does not look inside nested objects.

```js
Phaser.Utils.Objects.GetFastValue(source, key, defaultValue);
```

- `source` : The object to get the value from.
- `key` : The name of the property.
- `defaultValue` : The value to return if the `source` is not an object, or the property is not there, or is `undefined`.

```js
const config = { a: 10, c: undefined };

Phaser.Utils.Objects.GetFastValue(config, 'a', 0);  // 10
Phaser.Utils.Objects.GetFastValue(config, 'c', 0);  // 0, as c is undefined
Phaser.Utils.Objects.GetFastValue(config, 'd', 0);  // 0, as there is no d
Phaser.Utils.Objects.GetFastValue(null, 'a', 0);    // 0, as the source is not an object
```

### GetMinMaxValue

Get a number from an object, kept between a minimum and a maximum.

```js
Phaser.Utils.Objects.GetMinMaxValue(source, key, min, max, defaultValue);
```

- `source` : The object to get the value from.
- `key` : The name of the property.
- `min` : The lowest value to return.
- `max` : The highest value to return.
- `defaultValue` : The value to use if the property is not there. If not given, it is `min`.

```js
const config = { speed: 120 };

Phaser.Utils.Objects.GetMinMaxValue(config, 'speed', 50, 100, 75);  // 100
Phaser.Utils.Objects.GetMinMaxValue(config, 'speed', 50, 150, 75);  // 120
Phaser.Utils.Objects.GetMinMaxValue(config, 'power', 50, 100, 75);  // 75
Phaser.Utils.Objects.GetMinMaxValue(config, 'power', 50, 100);      // 50
```

### GetValue

Get a value from an object, or a default value if it is not there. The `key` can use periods to reach a nested property.

```js
Phaser.Utils.Objects.GetValue(source, key, defaultValue, altSource);
```

- `source` : The object to get the value from.
- `key` : The name of the property, such as `'x'` or `'a.b.c'`.
- `defaultValue` : The value to return if the property is not there.
- `altSource` : Optional. A second object to look in, if the property is not in `source`.

```js
const source = { a: { b: { c: 10 } }, x: 5 };
const altSource = { y: 15 };

Phaser.Utils.Objects.GetValue(source, 'a.b.c', 0);         // 10
Phaser.Utils.Objects.GetValue(source, 'x', 0);             // 5
Phaser.Utils.Objects.GetValue(source, 'a.b.z', 0);         // 0, the default
Phaser.Utils.Objects.GetValue(source, 'y', 0, altSource);  // 15, from altSource
```

### HasAll

Check if an object has all of the given properties.

```js
Phaser.Utils.Objects.HasAll(source, keys);
```

```js
const obj = { a: 1, b: 2, c: 3 };

Phaser.Utils.Objects.HasAll(obj, [ 'a', 'b' ]);  // true
Phaser.Utils.Objects.HasAll(obj, [ 'a', 'd' ]);  // false
```

### HasAny

Check if an object has any of the given properties.

```js
Phaser.Utils.Objects.HasAny(source, keys);
```

```js
const obj = { a: 1, b: 2, c: 3 };

Phaser.Utils.Objects.HasAny(obj, [ 'a', 'd' ]);  // true
Phaser.Utils.Objects.HasAny(obj, [ 'x', 'y' ]);  // false
```

### HasValue

Check if an object has a property of its own with the given name. It does not look at the value of the property, so it is `true` even if the value is `undefined`.

```js
Phaser.Utils.Objects.HasValue(source, key);
```

```js
const obj = { name: 'Alice', age: 25 };

Phaser.Utils.Objects.HasValue(obj, 'name');    // true
Phaser.Utils.Objects.HasValue(obj, 'gender');  // false
```

### IsPlainObject

Check if a value is a plain object, which is one made with `{}` or `new Object()`.

```js
Phaser.Utils.Objects.IsPlainObject(object);
```

```js
Phaser.Utils.Objects.IsPlainObject({});                         // true
Phaser.Utils.Objects.IsPlainObject(new Object());               // true
Phaser.Utils.Objects.IsPlainObject([]);                         // false, an array
Phaser.Utils.Objects.IsPlainObject(null);                       // false
Phaser.Utils.Objects.IsPlainObject(new Phaser.Math.Vector2());  // false, an instance of a class
```

### Merge

Create a new object with all of the properties of `obj1` and `obj2`. If a property is in both, the value from `obj1` is used. This is a shallow copy, so nested objects are shared.

```js
Phaser.Utils.Objects.Merge(obj1, obj2);
```

```js
const obj1 = { a: 1, b: 2 };
const obj2 = { b: 3, c: 4 };

const result = Phaser.Utils.Objects.Merge(obj1, obj2);
// { a: 1, b: 2, c: 4 }
```

Neither `obj1` nor `obj2` is changed.

### MergeRight

Create a new object with the properties of `obj1`. If a property is also in `obj2`, the value from `obj2` is used. A property which is only in `obj2` is left out.

```js
Phaser.Utils.Objects.MergeRight(obj1, obj2);
```

```js
const obj1 = { a: 1, b: 2, c: 3 };
const obj2 = { b: 20, c: 30, d: 40 };

const result = Phaser.Utils.Objects.MergeRight(obj1, obj2);
// { a: 1, b: 20, c: 30 }
```

Neither `obj1` nor `obj2` is changed.

### Pick

Create a new object with only the given properties of an object. A key which the object does not have is left out.

```js
Phaser.Utils.Objects.Pick(source, keys);
```

```js
const person = { name: 'Alice', age: 30, city: 'New York', occupation: 'Engineer' };

const result = Phaser.Utils.Objects.Pick(person, [ 'name', 'city' ]);
// { name: 'Alice', city: 'New York' }
```

### SetValue

Set the value of a property which an object already has. The `key` can use periods to reach a nested property. It returns `true` if the value was set.

It does not create properties. If the property, or any part of the path to it, is not there, it changes nothing and returns `false`.

```js
Phaser.Utils.Objects.SetValue(source, key, value);
```

- `source` : The object to set the value in.
- `key` : The name of the property, such as `'lives'` or `'a.b.c'`.
- `value` : The value to set.

```js
const obj = { a: { b: { c: 10 } }, lives: 3 };

Phaser.Utils.Objects.SetValue(obj, 'a.b.c', 20);  // true. obj.a.b.c is 20
Phaser.Utils.Objects.SetValue(obj, 'lives', 5);   // true. obj.lives is 5
Phaser.Utils.Objects.SetValue(obj, 'a.x.y', 50);  // false. There is no obj.a.x
Phaser.Utils.Objects.SetValue(obj, 'score', 1);   // false. There is no obj.score
```

## Phaser.Utils.String

Functions to format, pad and change strings.

### Format

Replace the markers `%1`, `%2` and so on in a string with the values in an array. `%1` is the first value.

```js
Phaser.Utils.String.Format(string, values);
```

```js
const result = Phaser.Utils.String.Format('The %1 is worth %2 gold', [ 'Sword', 500 ]);
// 'The Sword is worth 500 gold'
```

### Pad

Pad a string, or a number, to a given length with a character.

```js
Phaser.Utils.String.Pad(str, len, pad, dir);
```

- `str` : The string, or number, to pad.
- `len` : The length of the result. The default is 0.
- `pad` : The character to pad with. The default is a space.
- `dir` : Where to add the padding. The default is 3.
  - `1` : On the left.
  - `2` : On the right.
  - `3` : On both sides.

```js
Phaser.Utils.String.Pad('7', 3, '0', 1);  // '007'
Phaser.Utils.String.Pad('7', 3, '0', 2);  // '700'
Phaser.Utils.String.Pad('7', 3, '0', 3);  // '070'

// A score with leading zeros
Phaser.Utils.String.Pad(42, 6, '0', 1);   // '000042'
```

### RemoveAt

Remove the character at an index from a string.

```js
Phaser.Utils.String.RemoveAt(string, index);
```

```js
const result = Phaser.Utils.String.RemoveAt('Phaser', 2);
// 'Phser'
```

### Reverse

Reverse a string.

```js
Phaser.Utils.String.Reverse(string);
```

```js
const result = Phaser.Utils.String.Reverse('Phaser');
// 'resahP'
```

### UppercaseFirst

Make the first letter of a string a capital.

```js
Phaser.Utils.String.UppercaseFirst(string);
```

```js
const result = Phaser.Utils.String.UppercaseFirst('phaser');
// 'Phaser'
```

### UUID

Create a random RFC4122 version 4 universally unique identifier (UUID).

The string has the form `xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx`, where each `x` is a random hexadecimal digit from 0 to f, and `y` is one from 8 to b.

```js
const uuid = Phaser.Utils.String.UUID();
// such as '3b42e58f-0d1c-4b2a-b8f7-e123456789ab'
```

## Phaser.Utils.NOOP and NULL

Two functions which do nothing, to use where a function is needed but you have nothing to call. `Phaser.Utils.NOOP` returns `undefined`, and `Phaser.Utils.NULL` returns `null`.

```js
const config = {
    onHit: Phaser.Utils.NOOP
};
```

## Phaser.Structs

`Phaser.Structs` holds the data structures which Phaser uses inside. They are `List`, `Map`, `ProcessQueue`, `RTree` and `Size`.

Phaser 4 removed `Phaser.Structs.Set`. Use a JavaScript `Set` in its place.

### Map

A set of keys, each with a value. The keys are strings.

```js
const map = new Phaser.Structs.Map([ [ 'gold', 10 ], [ 'gems', 2 ] ]);

map.set('keys', 1);     // adds a key, or changes its value. Returns the map

map.get('gold');        // 10
map.has('gems');        // true
map.contains(10);       // true, as a key has this value
map.size;               // 3
map.keys();             // [ 'gold', 'gems', 'keys' ]
map.values();           // [ 10, 2, 1 ]

map.each((key, value) =>
{
    console.log(key, value);

    // return false to stop the loop
});

map.delete('gems');
map.clear();
```

`map.merge(otherMap, override)` copies the entries of another Map into this one. A key which both have keeps its value, unless `override` is `true`.

A JavaScript `Map` does much the same, and takes keys of any type.

### List

An ordered list of items, in which each item can only appear once. It has methods to add, remove, find, sort and move its items, most of which call the [Phaser.Utils.Array](#phaserutilsarray) functions above. The [Display List](gameobjects/display-list.md) of a Scene is a List.

### Size

A width and a height which can hold an aspect ratio, fit inside or cover another size, snap to a grid, and stay between a minimum and a maximum. The [Scale Manager](scale-manager.md) uses it.

```js
const size = new Phaser.Structs.Size(800, 600, Phaser.Structs.Size.FIT);

size.fitTo(1920, 1080);
// size.width is 1440 and size.height is 1080: as large as it can be inside 1920 x 1080, at the same aspect ratio

size.envelop(1920, 1080);
// size.width is 1920 and size.height is 1440: as small as it can be while covering 1920 x 1080
```

The aspect modes are `Size.NONE`, `Size.WIDTH_CONTROLS_HEIGHT`, `Size.HEIGHT_CONTROLS_WIDTH`, `Size.FIT` and `Size.ENVELOP`.

### ProcessQueue

A list for items which are added and removed while the list is being looped through. An item you `add` or `remove` waits until the next call to `update`, which then moves it in or out of the active list. Arcade Physics uses one to hold its colliders.

### RTree

A spatial index of rectangles, which finds the rectangles in an area without testing them all. Arcade Physics uses one to find the bodies which may collide.

## Tutorials

- [Shuffled Decks & Shuffle Bags](https://phaser.io/tutorials/game-mechanics/shuffled-decks): a deck of cards dealt without repeats, shuffled with `Phaser.Utils.Array.Shuffle`
- [Sliding Tile Puzzles](https://phaser.io/tutorials/game-mechanics/sliding-tiles): a puzzle mixed up with `Shuffle` and `GetRandom`, in a way which can always be solved
- [Falling Blocks](https://phaser.io/tutorials/game-mechanics/falling-blocks): a block game which picks its next piece with `GetRandom`
- [Active Time Battle (ATB)](https://phaser.io/tutorials/game-mechanics/active-time-battle): a battle in which each enemy picks a target with `GetRandom`
