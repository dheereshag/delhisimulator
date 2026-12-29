# Point Light

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/point-light) · [Guide](../../README.md)

A PointLight is a Game Object which draws a round glow of colored light. Its color is added to whatever is drawn behind it, brightest in the middle and fading to nothing at its radius. It is cheap to draw, and many of them are drawn in one batch.

Use it for the look of a light: a torch, a lamp, a muzzle flash, a spark, a glowing gem. It doesn't light other Game Objects. For that, use the Lights of a Scene: see [How it differs from a Light](#how-it-differs-from-a-light).

A PointLight needs WebGL. In the Canvas Renderer it draws nothing.

## Add a point light

```javascript
const light = this.add.pointlight(x, y, color, radius, intensity, attenuation);
```

- `x`, `y` : The position of the center of the light.
- `color` : The color of the light, as a number such as `0xff8800`. The default is `0xffffff`.
- `radius` : The radius of the light, in pixels. The default is 128.
- `intensity` : How bright the light is. The default is 1.
- `attenuation` : How far the bright middle of the light spreads. The default is 0.1.

```javascript
const torch = this.add.pointlight(300, 200, 0xff8800, 96, 0.6);
```

`this.lights.addPointLight(x, y, color, radius, intensity, attenuation)` does the same, and returns the same Game Object. It doesn't need the Lights of the Scene to be enabled.

Add a point light from a config

```javascript
const light = this.make.pointlight({
    x: 300,
    y: 200,
    color: 0xff8800,
    radius: 96,
    intensity: 0.6,
    attenuation: 0.1,

    add: true
});
```

## Custom class

```javascript
class Torch extends Phaser.GameObjects.PointLight {
    constructor(scene, x, y, color, radius, intensity, attenuation) {
        super(scene, x, y, color, radius, intensity, attenuation);
        // ...
        scene.add.existing(this);
    }
    // ...
}
```

## Color

`color` is a `Phaser.Display.Color` object, not a number. Change it with the methods of that object.

```javascript
light.color.setTo(255, 0, 0);    // red, green, blue, each from 0 to 255
```

To set it from a number:

```javascript
Phaser.Display.Color.IntegerToColor(0x00ffcc, light.color);
```

## Radius

```javascript
light.radius = 200;

const radius = light.radius;
```

The radius is in pixels of the world, so a light grows and shrinks with the zoom of the Camera. Setting it also sets the `width` and `height` of the light, to twice the radius.

Change the size of a light with its radius, not its scale. The scale changes the square the light is drawn in, but not the light.

## Intensity

```javascript
light.intensity = 0.5;
```

The color of the light is multiplied by the intensity. Values above 1 are allowed.

## Attenuation

```javascript
light.attenuation = 0.05;
```

Use small values, around 0.1. A higher value makes the light brighter, with a wider solid middle. A lower value makes it dimmer and softer.

## Alpha

```javascript
light.setAlpha(0.5);
```

The alpha fades the whole light, from 0 for no light to 1 for all of it.

## Animate a light

`radius`, `intensity`, `attenuation` and `alpha` are plain numbers, so a tween can change them. This makes a torch flicker:

```javascript
const torch = this.add.pointlight(300, 200, 0xff8800, 96, 0.6);

this.tweens.add({
    targets: torch,
    radius: 110,
    intensity: 0.8,
    duration: 120,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut'
});
```

## Other properties

A PointLight has a position, depth, scroll factor, visibility and blend mode. See [game object](../gameobjects.md).

```javascript
light.setPosition(x, y).setDepth(10).setScrollFactor(0);
```

Its origin is always its center, and it has no `setOrigin`. It has no texture, tint or size to set.

## Many point lights

PointLights which are next to each other on the display list are drawn together in one batch. A Game Object of another kind between two of them splits the batch. So when you have many, keep them together: give them a depth which nothing else has, or add them to a [Layer](layer.md) of their own.

```javascript
const lights = this.add.layer();

for (let i = 0; i < 100; i++)
{
    const x = Phaser.Math.Between(0, this.scale.width);
    const y = Phaser.Math.Between(0, this.scale.height);

    lights.add(this.add.pointlight(x, y, 0x61cd6b, 64, 0.25));
}
```

A few lights mixed in with other Game Objects are fine as they are.

## How it differs from a Light

A Scene also has Lights, made with `this.lights.addLight`: see [light](light.md). The two aren't connected.

| | PointLight | Light |
| --- | --- | --- |
| What it is | A Game Object on the display list | An object held by `this.lights`, not a Game Object |
| What it does | Draws a glow on top of what is behind it | Shades the Game Objects which have `setLighting(true)` |
| Normal maps | Not used | Used, to pick out the bumps of a surface |
| Needs `this.lights.enable()` | No | Yes |
| Limit | None | `maxLights` in the render config, 10 by default |
| Cost | A quad for each light, batched | Work for every lit pixel, for every light |
| Depth and order | Set by its depth, like any Game Object | None: it lights every lit Game Object |
| Arguments | `x, y, color, radius, intensity, attenuation` | `x, y, radius, color, intensity, z` |

Mind the order of the arguments: a PointLight takes its color before its radius, and a Light takes its radius first.

A glow over a wall doesn't show the shape of the wall. For that, use a Light and a normal map. The two work well together: a Light to shade the room, and a PointLight on the lamp itself, so the lamp looks lit.

## In a Stencil

A PointLight makes a poor shape for a [Stencil](stencil.md). As a child of one, it cuts out the whole square it is drawn in, not its round glow. Use a circle Shape there.
