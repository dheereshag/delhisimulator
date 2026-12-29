# Sprite GPU Layer

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/sprite-gpu-layer) · [Guide](../../README.md)

A SpriteGPULayer draws a very large number of sprites from one texture in a single draw call. The sprites are called members. They are not Game Objects: each is a block of numbers in a buffer which lives on the GPU. The buffer is only sent to the GPU when a member changes, so a layer which is filled once and left alone costs almost nothing on the CPU, however many members it has. A layer of a million small sprites will generally run well, though that depends on the device.

Use it for things there are a great many of, which don't change once made: a forest, a crowd, a field of grass, a starfield, falling leaves, a fountain of sparks. Members can move, turn, scale, fade and play frame animations by themselves, as the GPU works these out from the time.

The SpriteGPULayer was added in Phaser 4.0. It needs WebGL.

## Limits

A layer is fast because it does less than a Sprite:

- It uses one texture, which must be a single image. A texture atlas is fine. A multi atlas, which has several images, is not.
- Members have no input, no physics and no events. Tweens don't act on them: they have their own [animations](#animate-members).
- Members are drawn in the order they were added. They have no depth of their own.
- The layer has no position, scale or rotation. Each member has its own, and scrolls with the Camera by its own scroll factor.
- Adding, editing and removing members sends data to the GPU, which takes time. Fill the layer once, and change it as little as you can.
- Each member uses 168 bytes, in the browser's memory and again on the GPU.
- Large members cost more than small ones, as every pixel of every member is drawn. Aim to draw no more than a few million pixels a frame.

## Add sprite GPU layer object

```javascript
const layer = this.add.spriteGPULayer(texture, size);
```

- `texture` : The key of the texture.
- `size` : The most members the layer can hold. The default is 1, so give it.

Add sprite GPU layer from JSON. It is only added to the Scene if `add` is `true`, or you pass `true` as the second argument:

```javascript
const layer = this.make.spriteGPULayer({
    key: 'forest',
    size: 10000,
    // alpha: 1,
    // blendMode: Phaser.BlendModes.NORMAL,
    // visible: true

    add: true
});
```

If your game can run in Canvas, check that `this.renderer.type === Phaser.WEBGL` before you add one.

## Add members

`addMember` adds a member on top of those already in the layer. Make one object, and change it before each call. A new object for every member is much slower when there are many thousands of them.

```javascript
const layer = this.add.spriteGPULayer('forest', 10000);

const member = { x: 0, y: 0, frame: 'tree1' };

for (let i = 0; i < 10000; i++)
{
    member.x = Phaser.Math.Between(0, 8000);
    member.y = Phaser.Math.Between(0, 6000);
    member.frame = (i % 2) ? 'tree1' : 'tree2';

    layer.addMember(member);
}
```

`layer.memberCount` is how many members the layer has, and `layer.size` is how many it can hold. When the layer is full, `addMember` does nothing. `layer.resize(count)` changes the size, and keeps the members unless you pass `true` as a second argument, to clear them.

## Member properties

Every property is optional. These are the defaults:

```javascript
layer.addMember({
    x: 0,
    y: 0,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    alpha: 1,
    originX: 0.5,
    originY: 0.5,
    scrollFactorX: 1,
    scrollFactorY: 1,
    // frame: 'tree1',
    // animation: 'sway',
    tintBlend: 1,
    tintMode: Phaser.TintModes.MULTIPLY,
    tintTopLeft: 0xffffff,
    tintTopRight: 0xffffff,
    tintBottomLeft: 0xffffff,
    tintBottomRight: 0xffffff,
    alphaTopLeft: 1,
    alphaTopRight: 1,
    alphaBottomLeft: 1,
    alphaBottomRight: 1,
    // creationTime: layer.timeElapsed
});
```

- `x`, `y`, `rotation`, `scaleX`, `scaleY`, `alpha` : As on a Sprite. The rotation is in radians. Each can be a number, or an [animation](#animate-members).
- `originX`, `originY` : The point of the frame which is placed at `x`, `y`.
- `scrollFactorX`, `scrollFactorY` : How much the member moves with the Camera. Use different values for layers of parallax.
- `frame` : The name or number of a frame of the texture. The default is the first frame.
- `animation` : The name of a [frame animation](#frame-animations), in place of `frame`.
- `tintTopLeft`, `tintTopRight`, `tintBottomLeft`, `tintBottomRight` : The tint color of each corner.
- `tintMode` : How the tint is mixed in, from `Phaser.TintModes`.
- `tintBlend` : How much of the tint is used, from 0 for none to 1 for all of it. It can be an animation, which is how you animate a tint.
- `alphaTopLeft`, `alphaTopRight`, `alphaBottomLeft`, `alphaBottomRight` : The alpha of each corner. `alpha` multiplies them all.
- `creationTime` : The time the member's animations count from. The default is the layer's time when the member was added.

## Animate members

In place of a number, `x`, `y`, `rotation`, `scaleX`, `scaleY`, `alpha` and `tintBlend` can each be an animation. The value starts at `base` and moves by `amplitude` over `duration` milliseconds, shaped by `ease`.

```javascript
layer.addMember({
    frame: 'leaf',
    x: { base: 400, amplitude: 60, duration: 1500, ease: 'Sine.easeInOut' },
    y: { base: 0, amplitude: 600, duration: 4000, ease: 'Linear', yoyo: false },
    rotation: { base: -0.5, amplitude: 1, duration: 800, ease: 'Sine.easeInOut' }
});
```

An animation has these properties. `ease` and `duration` have no useful default, so always give them:

```javascript
{
    base: 0,
    amplitude: 0,
    duration: 1000,
    delay: 0,
    ease: 'Linear',
    yoyo: true,
    loop: true
}
```

- `base` : The value at the start. The default is 0.
- `amplitude` : How far the value moves from `base`. It can be negative. The default is 0.
- `duration` : How long one run takes, in milliseconds. With no duration, the value stays at `base`.
- `delay` : How late the animation runs, in milliseconds. Give members different delays so they don't all move together.
- `ease` : The name of the ease. With no ease, the value stays at `base`.
- `yoyo` : If `true`, which is the default, the animation runs forward, then backward. If `false`, it starts again from `base`.
- `loop` : If `true`, which is the default, the animation repeats forever. If `false`, the animation carries on past its end without starting again, for effects which play once, and `yoyo` is ignored.

The eases are `Linear`, `Stepped` and `Gravity`, and `Quad`, `Cubic`, `Quart`, `Quint`, `Sine`, `Expo`, `Circ`, `Back`, `Bounce` and `Smoothstep`. Each of those ten can end in `.easeIn`, `.easeOut` or `.easeInOut`, as in `'Cubic.easeIn'`. The name alone is the same as `.easeOut`. There is no `Elastic`.

Each ease you use adds code to the layer's shader, which is built again the first time a member uses a new one. Use as few as you need, and add a member with each one when you fill the layer.

### Gravity

The `Gravity` ease throws a member and lets it fall. In place of `amplitude` it has a `velocity`, in pixels per second, which must be a whole number, and a `gravityFactor` from -1 to 1, which multiplies `layer.gravity`. That is 1024 pixels per second squared by default.

```javascript
const spark = {
    x: { base: 400, amplitude: 0, duration: 2000, ease: 'Linear', yoyo: false },
    y: { base: 500, velocity: 0, duration: 2000, ease: 'Gravity', yoyo: false },
    alpha: { base: 1, amplitude: -1, duration: 2000, ease: 'Quad.easeIn', yoyo: false }
};

for (let i = 0; i < 2000; i++)
{
    const delay = Math.random() * 2000;

    spark.x.amplitude = Phaser.Math.Between(-300, 300);
    spark.x.delay = delay;

    spark.y.velocity = Phaser.Math.Between(-900, -500);
    spark.y.delay = delay;

    spark.alpha.delay = delay;

    layer.addMember(spark);
}
```

### Frame animations

A member can cycle through frames of the texture. First give the layer its animations with `setAnimations`, which takes an array. Each entry is a Phaser Animation, or an object with a `name`, a `duration` in milliseconds and an array of frame names. Call it before you add members which use them.

```javascript
const walk = this.anims.create({
    key: 'walk',
    frames: this.anims.generateFrameNames('crowd', { prefix: 'walk', start: 1, end: 8 }),
    frameRate: 10
});

layer.setAnimations([
    walk,
    { name: 'wave', duration: 600, frames: [ 'wave1', 'wave2', 'wave3' ] }
]);

layer.addMember({ x: 100, y: 300, animation: 'walk' });
layer.addMember({ x: 200, y: 300, animation: 'wave' });
```

`animation` can also be an object, with the name as its `base`, to set a `duration` and a `delay` for that member:

```javascript
layer.addMember({
    x: 300,
    y: 300,
    animation: { base: 'walk', duration: 1000, delay: Math.random() * 1000 }
});
```

These are not Phaser Animations. They loop forever on the GPU. They emit no events, can't be paused one at a time, and ignore the duration of each frame. The frames must come from the layer's texture.

### The layer's timer

Every animation runs from `layer.timeElapsed`, which counts the milliseconds since the layer was made.

```javascript
layer.setTimerPaused(true);    // Freeze every member
layer.setTimerPaused(false);
layer.resetTimer();            // Back to 0
```

The timer goes back to 0 after an hour, as large numbers lose precision on the GPU. Animations can jump when it does. To stop that, set the period to a time every animation fits into a whole number of times:

```javascript
// Every duration in this layer divides into 60 seconds
layer.setTimerResetPeriod(60000);
```

## Edit members

A member is known by its index: 0 for the first one added, 1 for the next, and so on.

`getMember` returns a copy of a member, as an object like the one you added. Changing the copy changes nothing. `editMember` replaces a member, and any property you leave out goes back to its default. So to change one property, get the member, change it, and put it back:

```javascript
const member = layer.getMember(5);

member.frame = 'tree2';

layer.editMember(5, member);
```

A property which is animated comes back as an animation object, so its position is in `member.x.base`, not `member.x`. The same goes for a `frame` or an `animation` which was given as an object: its name is in `base`.

`removeMembers` takes members out, and `insertMembers` puts new ones in at an index, under the members which follow. Both move every later member, so the indexes of those change.

```javascript
layer.removeMembers(5);        // One member
layer.removeMembers(5, 10);    // Ten members, from index 5

// One member, or an array of them
layer.insertMembers(0, { x: 100, y: 100, frame: 'tree1' });
```

If the indexes must stay the same, such as for a grid, hide a member in place of removing it:

```javascript
layer.editMember(5, { scaleX: 0, scaleY: 0, alpha: 0 });
```

The buffer is split into 24 segments, and only the segments with changed members are sent to the GPU, when the layer is next drawn. A few edits to members which are close together cost little. Edits spread across the whole layer, every frame, cost a lot.

### Raw data

For many edits a frame, work on the numbers directly. `getMemberData` copies a member's data into `layer.nextMember`, which you can read and write through `layer.nextMemberF32`. `patchMember` writes it back. The first number is the base of `x`, and the fifth is the base of `y`.

```javascript
const data = layer.getMemberData(5);

layer.nextMemberF32[0] += 10;    // x
layer.nextMemberF32[4] += 10;    // y

layer.patchMember(5, data);
```

## Lighting

A layer can be lit by the Scene's [lights](light.md). Load its texture with a normal map for the lights to pick out its surface.

```javascript
this.lights.enable();
this.lights.addLight(400, 300, 600, 0xffffff, 2);

const layer = this.add.spriteGPULayer('spider', 8000).setLighting(true);
```

## Layer properties

The layer has an alpha, a blend mode, a depth and a visible state, which apply to all of its members.

```javascript
layer.setAlpha(0.8);
layer.setBlendMode(Phaser.BlendModes.ADD);
layer.setDepth(10);
layer.setVisible(false);
```

## Textures

If members are lined up edge to edge, such as tiles, thin seams can show between them when the texture's size is not a power of two.

- With pixel art or rounded pixels, use a texture whose width and height are powers of two, such as 1024 by 512.
- With smooth scaling, add a pixel of padding around each frame, or use a power of two texture.
- If the frames don't touch each other on screen, any texture will do.

## Other properties

See [game object](../gameobjects.md).
