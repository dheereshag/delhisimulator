# Capture Frame

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/capture-frame) · [Guide](../../README.md)

A CaptureFrame draws nothing. When its turn comes in the display list, it copies what has been drawn so far into a texture. Game Objects which come after it can then show that texture, by its key, with filters on it.

Use it for effects which need a picture of the Scene behind them: a reflection in water, a pane of frosted glass, a heat haze, a magnifying lens, a security monitor. The copy is made every frame, so the picture is live.

The CaptureFrame was added in Phaser 4.0. It needs WebGL.

## Add capture frame object

A CaptureFrame can only copy from a framebuffer, and by default a Camera draws straight to the canvas. So first tell the Camera to draw through a framebuffer, with `setForceComposite`:

```javascript
this.cameras.main.setForceComposite(true);

const captureFrame = this.add.captureFrame(key);
```

- `key` : The key of the texture to make. It must not be in use by another texture.

Add capture frame from JSON. Only `key`, `depth`, `visible` and `add` are read, and it is only added to the Scene if `add` is `true`:

```javascript
const captureFrame = this.make.captureFrame({
    key: 'capture',
    // depth: 0,
    // visible: true,

    add: true
});
```

If your game can run in Canvas, check that `this.renderer.type === Phaser.WEBGL` before you add one.

## What is captured

Everything drawn before the CaptureFrame is in the texture. Everything drawn after it is not.

```javascript
this.cameras.main.setForceComposite(true);

// Captured
this.add.image(400, 300, 'background');
this.add.sprite(200, 400, 'player');

this.add.captureFrame('capture');

// Not captured. This shows the capture, upside down.
this.add.image(400, 300, 'capture').setFlipY(true);
```

The order is the order of the display list, so a `depth` on any of these objects changes what is captured. The CaptureFrame has a depth too:

```javascript
captureFrame.setDepth(10);
```

The texture is a picture of what the Camera has drawn, as it is on screen, and is the size of the Camera's framebuffer. It doesn't move with the world. If the Camera scrolls, give the Game Object which shows the texture a scroll factor of 0, to keep it lined up with the Scene.

## Show the capture

The texture is used like any other. This makes a pane of frosted glass: an Image shows the capture, cropped to a panel, with a Blur [filter](../fx.md).

```javascript
this.cameras.main.setForceComposite(true);

this.add.image(400, 300, 'background');

this.add.captureFrame('backdrop');

const glass = this.add.image(400, 300, 'backdrop');

glass.setCrop(170, 190, 460, 220);
glass.enableFilters();
glass.filters.internal.addBlur(1, 3, 3, 2);
```

This makes a reflection in water, in a game 800 by 600. The Scene is drawn in the top half of the game. An Image shows the capture upside down, so the top half lands in the bottom half, tinted and rippled by a Displacement filter. A Mask filter keeps it to the water. `ripples` is the key of a displacement texture.

```javascript
this.cameras.main.setForceComposite(true);

this.add.image(400, 150, 'hills');

this.add.captureFrame('scene');

const reflection = this.add.image(400, 300, 'scene')
    .setFlipY(true)
    .setTint(0xaabbcc);

const water = this.add.rectangle(400, 450, 800, 300, 0xffffff).setVisible(false);

reflection.enableFilters();
reflection.filters.internal.addDisplacement('ripples', 0.02, 0.01);
reflection.filters.external.addMask(water);
```

## Where it can be used

A CaptureFrame works wherever the drawing is going to a framebuffer:

- In a Scene whose Camera has `forceComposite` set, as above.
- In a Scene whose Camera has filters, or an alpha between 0 and 1.
- Inside a Container which has filters. It then captures only the objects in that Container which were drawn before it.
- When drawn to a [Dynamic Texture](render-texture.md).

Anywhere else it captures nothing, and logs a warning to the console, once.

Don't put filters on the CaptureFrame itself. It would capture the empty framebuffer of its own filters.

## Stop capturing

Set `visible` to `false` and the CaptureFrame stops capturing.

```javascript
captureFrame.setVisible(false);
```

## The texture

`captureFrame.captureTexture` is the texture. It is removed from the Texture Manager when the CaptureFrame is destroyed, which includes when its Scene shuts down, so a Scene which restarts can use the same key again.

> **Note**
>
> Before Phaser 4.3 the texture stayed in the Texture Manager, and a Scene which restarted had to remove it with `this.textures.remove(key)` first.

## Other properties

A CaptureFrame has a depth, a blend mode and a visible state. It has no position or size. `setAlpha` and `setScrollFactor` are there so that it can be handled like other Game Objects, and do nothing.

See [game object](../gameobjects.md).
