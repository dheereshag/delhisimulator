# Stamp

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/stamp) · [Guide](../../README.md)

A Stamp is an [Image](image.md) which ignores the Camera. It is drawn at its own position, scale and rotation, whatever the Camera's scroll, zoom and rotation are. Use it for parts of a HUD which must stay put when the Camera shakes, zooms or turns: a health bar, a score panel, a frame around the screen.

Phaser also uses a Stamp inside itself, to draw texture frames into a Dynamic Texture. That is where its name comes from.

The Stamp was added in Phaser 4.0. It works in both WebGL and Canvas.

## Load texture

```javascript
this.load.image(key, url);
```

Reference: [load image](../loader.md#image)

## Add stamp object

```javascript
const stamp = this.add.stamp(x, y, key);
// const stamp = this.add.stamp(x, y, key, frame);
```

- `x`, `y` : The position on screen. The Camera doesn't change it. The origin is the center.

Add stamp from JSON

```javascript
const stamp = this.make.stamp({
    x: 0,
    y: 0,
    key: '',
    // frame: '',

    // angle: 0,
    // alpha: 1,
    // flipX: true,
    // flipY: true,
    // scale : {
    //    x: 1,
    //    y: 1
    //},
    // origin: {x: 0.5, y: 0.5},

    add: true
});
```

## Stamp or scroll factor

An Image with a scroll factor of 0 stays in place when the Camera scrolls, but it still zooms and rotates with the Camera. A Stamp does neither.

```javascript
// Zooms and rotates with the Camera
this.add.image(400, 560, 'hud', 'bar').setScrollFactor(0);

// Never moves
this.add.stamp(400, 560, 'hud', 'bar');

this.cameras.main.setZoom(1.5).setRotation(0.1);
```

A Stamp ignores its own scroll factor, as it never scrolls. It also ignores the position, scale and rotation of a Container it is in.

## Change a stamp

A Stamp has the properties and methods of an Image: position, scale, rotation, origin, flip, alpha, tint, crop, depth, blend mode, texture and frame.

```javascript
// A health bar which shrinks from the right
const bar = this.add.stamp(200, 40, 'hud', 'track-red').setOrigin(0, 0.5);

bar.scaleX = health / maxHealth;
```

## Lighting

A Stamp can be lit by the Scene's [lights](light.md), though the Camera doesn't move it.

```javascript
this.lights.enable();
this.lights.addLight(400, 300, 512, 0xffffff, 2);

this.add.stamp(400, 500, 'panel').setLighting(true);
```

## Cameras

Every Camera in the Scene draws a Stamp. To leave it out of a Camera, such as a minimap, tell that Camera to ignore it.

```javascript
const minimap = this.cameras.add(600, 0, 200, 150);

minimap.ignore(stamp);
```

## Custom class

```javascript
class MyStamp extends Phaser.GameObjects.Stamp {
    constructor(scene, x, y, texture, frame) {
        super(scene, x, y, texture, frame);
        // ...
        scene.add.existing(this);
    }
    // ...

    // preUpdate(time, delta) {}
}
```

- `scene.add.existing(gameObject)` : Adds an existing Game Object to a Scene.
  - If the Game Object renders, it will be added to the Display List.
  - If it has a `preUpdate` method, it will be added to the Update List.

Example

```javascript
const stamp = new MyStamp(this, x, y, key);
```

## The stamp method

The `stamp` method of a Render Texture or Dynamic Texture is not this Game Object. It draws a frame of a texture into the texture, once.

```javascript
const rt = this.add.renderTexture(400, 300, 256, 256);

rt.stamp('coin', null, 128, 128);
rt.render();
```

See [Render Texture](render-texture.md).

## Texture

See [game object - texture](../gameobjects.md#textures)

## Other properties

See [Image](image.md) and [game object](../gameobjects.md).
