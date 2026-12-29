# Light

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/light) · [Guide](../../README.md)

A 2D Light created by the `Phaser.GameObjects.LightsManager`, available from within a scene via `this.lights`.

A Light shades every Game Object which has lighting turned on with `setLighting(true)`. If the texture of the Game Object has a normal map, the light uses it to pick out the bumps of the surface. If it has none, the surface is flat, and is shaded by its distance from the light.

```javascript
this.lights.enable();
this.lights.setAmbientColor(0x202020);

const wall = this.add.image(400, 300, 'wall').setLighting(true);

const light = this.lights.addLight(400, 300, 250, 0xffaa66, 2);
```

Two things are needed: `this.lights.enable()`, once in the Scene, and `setLighting(true)` on each Game Object to light. A Game Object with lighting on is drawn black if the Lights Manager is not enabled.

The `Light2D` pipeline of Phaser 3 has been removed. Use `setLighting(true)` in place of `setPipeline('Light2D')`.

> **Warning**
>
> Lights only work in the WebGL Renderer. In the Canvas Renderer, Game Objects are drawn unlit.

> **Note**
>
> Lights cannot be added to Containers. They are placed in the world of the Scene. To make a light follow a Game Object, set its position in the `update` method of the Scene.

## Lights Manager

### Enable Lights Manager

- Enable

    ```javascript
    this.lights.enable();
    ```

- Disable

    ```javascript
    this.lights.disable();
    ```

    or

    ```javascript
    this.lights.active = false;
    ```

### Ambient color

The ambient color is the light which every lit Game Object receives, wherever the lights are. The default is a very dark gray, so anything outside the radius of a light is nearly black.

```javascript
this.lights.setAmbientColor(color);
```

- `color` : Integer color value, such as `0x808080`.

### Get all lights managed by this Lights Manager

```javascript
const lights = this.lights.lights;
```

- `lights` : An array of the Lights.

Get the number of them:

```javascript
const lightsCount = this.lights.getLightCount();
```

### Get all lights seen by the given Camera

```javascript
const visibleLights = this.lights.getLights(camera);
```

- `camera` : The Camera to cull Lights for.
- `visibleLights` : An array of objects. Each has a `light`, and its `distance` from the center of the Camera.

A Light whose circle is outside the view of the Camera is left out. The renderer calls this for each Camera. The number of lights the last call found is in `this.lights.visibleLights`.

### Get maximum number of Lights allowed to appear

```javascript
const maxVisibleLights = this.lights.getMaxVisibleLights();
```

The Lights Manager reads this value when you call `enable`. The default is 10. Set it in the game config. It cannot be changed once the game has started:

```javascript
const config = {
    type: Phaser.WEBGL,
    render: {
        maxLights: 20
    }
};
```

If a Camera can see more lights than this, it draws those nearest to its center. Every light costs time on every lit pixel, so keep the number low.

### Shut down the Lights Manager

Removes all of the Lights. This is called for you when the Scene shuts down.

```javascript
this.lights.shutdown();
```

## Light Game Object

A Light is not on the display list. It has no depth, alpha or blend mode, and it draws nothing itself.

- Add

    ```javascript
    const light = this.lights.addLight(x, y, radius);
    // const light = this.lights.addLight(x, y, radius, color, intensity, z);
    ```

  - `x`, `y` : The horizontal/vertical position of the Light. Default is 0.
  - `radius` : The radius of the Light. Default is 128.
  - `color` : The integer RGB color of the light. Default is `0xffffff`.
  - `intensity` : The intensity of the Light. Default is 1.
  - `z` : The height of the Light above the surface. Default is `radius * 0.1`.
- Add a cone light. See [Cone lights](#cone-lights).

    ```javascript
    const light = this.lights.addConeLight(x, y, radius, color, intensity, rotation, innerAngle, outerAngle, z);
    ```

- Add Point Light
  - A Point Light is a Game Object which draws a glow. It does not light other Game Objects or use their normal maps, and it is not counted as one of the lights of the Lights Manager. This makes it fast to draw, and good for effects such as flickering torches or muzzle flashes. See [Point Light](point-light.md).

    ```javascript
    const pointLight = this.lights.addPointLight(x, y, color, radius, intensity, attenuation);
    ```

  - `x`, `y` : The horizontal/vertical position of the Point Light.
  - `color` : The integer RGB color of the light. Default is `0xffffff`.
  - `radius` : The radius of the light. Default is 128.
  - `intensity` : The intensity of the light. Default is 1.
  - `attenuation` : How far the bright middle of the light spreads. A higher value makes it brighter, with a wider solid middle. Default is 0.1.
- Remove

    ```javascript
    this.lights.removeLight(light);
    ```

### Position

- Set

    ```javascript
    light.setPosition(x, y);
    ```

    or

    ```javascript
    light.x = x;
    light.y = y;
    ```

- Get

    ```javascript
    const x = light.x;
    const y = light.y;
    ```

A Light scrolls with the Camera, as a Game Object does. Give it a scroll factor of 0 to fix it to the screen:

```javascript
light.setScrollFactor(0);
```

### Height

The `z` of a Light is its height above the surface it lights. A low light picks out the bumps of a normal map strongly. A higher one lights the surface more evenly. The height counts towards the distance of the light, so a light whose `z` is as large as its radius lights nothing.

- Set

    ```javascript
    light.setZ(z);
    // light.z = z;
    ```

    or, as a fraction of the radius

    ```javascript
    light.setZNormal(0.25);
    // light.zNormal = 0.25;
    ```

- Get

    ```javascript
    const z = light.z;
    const zNormal = light.zNormal;
    ```

### Color

- Set
  - Red, green, blue : 0 ~ 1

    ```javascript
    light.color.set(red, green, blue);
    ```

    or

    ```javascript
    light.color.r = red;
    light.color.g = green;
    light.color.b = blue;
    ```

  - Integer value

    ```javascript
    light.setColor(colorInteger);
    ```

- Get
  - Red, green, blue : 0 ~ 1

    ```javascript
    const red = light.color.r;
    const green = light.color.g;
    const blue = light.color.b;
    ```

### Size

The light fades to nothing at its radius.

- Set

    ```javascript
    light.setRadius(radius);
    // light.radius = radius;
    ```

    or

    ```javascript
    light.diameter = diameter;
    // light.width = diameter;
    // light.height = diameter;
    // light.displayWidth = diameter;
    // light.displayHeight = diameter;
    ```

- Get

    ```javascript
    const radius = light.radius;
    ```

    or

    ```javascript
    const diameter = light.diameter;
    // const diameter = light.displayWidth;
    // const diameter = light.displayHeight;
    // const diameter = light.width;
    // const diameter = light.height;
    ```

### Intensity

The intensity multiplies the brightness of the light. Values above 1 are allowed.

- Set

    ```javascript
    light.setIntensity(intensity);
    ```

    or

    ```javascript
    light.intensity = intensity;
    ```

- Get

    ```javascript
    const intensity = light.intensity;
    ```

The properties of a Light can be tweened, to make it flicker or pulse:

```javascript
this.tweens.add({
    targets: light,
    intensity: 3,
    duration: 400,
    yoyo: true,
    repeat: -1
});
```

### Visible

A hidden light is turned off.

```javascript
light.setVisible(false);
// light.visible = false;
```

## Cone lights

A cone light is a Light which only shines in one direction, as a flashlight, a headlight or a searchlight does. It lights the same Game Objects as any other Light. Cone lights were added in Phaser 4.2.

```javascript
const light = this.lights.addConeLight(
    400,                        // x
    300,                        // y
    320,                        // radius
    0xffcc88,                   // color
    2,                          // intensity
    0,                          // rotation
    Phaser.Math.DegToRad(30),   // inner angle
    Phaser.Math.DegToRad(60)    // outer angle
);
```

- `rotation` : The direction of the cone, in radians. `0` points right, `Math.PI / 2` points down and `-Math.PI / 2` points up. Default is 0.
- `innerAngle` : The width of the part of the cone which is fully lit, in radians. Default is `Math.PI / 4`.
- `outerAngle` : The width of the whole cone, in radians. The light fades out between the inner and outer angles. Leave it out and the cone has a hard edge.
- `z` : The height of the Light. Default is `radius * 0.1`.

Both angles are the full width of the cone, not half of it.

Any Light can be made into a cone, and back again:

```javascript
const light = this.lights.addLight(400, 300, 320, 0xffcc88, 2);

light.setCone(rotation, innerAngle, outerAngle);

light.disableCone();
```

Change the direction, or the width:

```javascript
light.setConeRotation(rotation);
light.setConeAngles(innerAngle, outerAngle);
```

Read the cone from its properties:

```javascript
const enabled = light.coneEnabled;
const rotation = light.coneRotation;
const innerAngle = light.coneInnerAngle;
const outerAngle = light.coneOuterAngle;
```

To carry a cone light, set its position and rotation each frame:

```javascript
create ()
{
    this.lights.enable();
    this.lights.setAmbientColor(0x080808);

    this.player = this.add.sprite(400, 300, 'player').setLighting(true);

    this.flashlight = this.lights.addConeLight(
        this.player.x, this.player.y, 360, 0xffd28a, 2.5,
        this.player.rotation,
        Phaser.Math.DegToRad(35),
        Phaser.Math.DegToRad(75)
    );
}

update ()
{
    this.flashlight.setPosition(this.player.x, this.player.y);
    this.flashlight.setConeRotation(this.player.rotation);
}
```

If the art of the player points up, take a quarter turn off: `this.player.rotation - Math.PI / 2`.

## Game object

### Load texture with normal map

```javascript
this.load.image(key, [url, normalMapUrl]);
```

- `url` : Url of texture.
- `normalMapUrl` : Url of normal map.

A sprite sheet and an atlas take a normal map in the same way:

```javascript
this.load.spritesheet(key, [url, normalMapUrl], { frameWidth: 32, frameHeight: 48 });
this.load.atlas(key, [url, normalMapUrl], atlasUrl);
```

Or give it in a config object:

```javascript
this.load.image({
    key: 'door',
    url: 'door.png',
    normalMap: 'door_n.png'
});
```

The normal map must be the same size as the texture, with its frames in the same places.

### Enable lighting

```javascript
gameObject.setLighting(true);
```

Turn it off again:

```javascript
gameObject.setLighting(false);
```

Read it from the `lighting` property:

```javascript
const isLit = gameObject.lighting;
```

These Game Objects can be lit: Image, Sprite, Text, Bitmap Text, Tile Sprite, Render Texture, Blitter, Video, Particle Emitter, Graphics, the Shape objects, Stamp, Mesh2D, SpriteGPULayer and the Tilemap layers. A Container and a Layer cannot be lit: turn lighting on for their children.

A Tilemap layer uses the normal map of its tileset image. Graphics and Shape objects have no texture, so they are always lit as a flat surface.

Lit Game Objects are batched together only while they use the same texture. Put lit art which is drawn together in one atlas, with one normal map.

### Self-shadows

With self-shadows on, the bumps of a lit Game Object cast shadows on itself. It works out the height of the surface from the brightness of the texture. It needs a texture, so it has no effect on Graphics or Shape objects.

```javascript
gameObject.setSelfShadow(enabled, penumbra, diffuseFlatThreshold);
```

- `enabled` : `true` or `false`. Pass `null` to use the value from the game config.
- `penumbra` : The softness of the edge of the shadow. A lower value is sharper, and more jagged. Default is 0.5.
- `diffuseFlatThreshold` : The brightness of the texture at which the surface counts as flat, from 0 to 1. Default is 1/3.

An argument you leave out keeps its value.

```javascript
gameObject.setSelfShadow(true);
```

To turn self-shadows on for every lit Game Object, set it in the game config:

```javascript
const config = {
    type: Phaser.WEBGL,
    render: {
        selfShadow: true
    }
};
```

> **Note**
>
> Before Phaser 4.3, the `penumbra` and `diffuseFlatThreshold` values were swapped when they were drawn. To keep the look of a game made with an earlier version, swap them: `setSelfShadow(true, 1 / 3, 0.5)`.

## Image-based lighting

The ImageLight filter lights a Game Object from a panorama image, in place of the lights of the Scene. See [Filters](../fx.md#imagelight).

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
