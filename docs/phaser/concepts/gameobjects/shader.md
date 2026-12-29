# Shader

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/shader) · [Guide](../../README.md)

A Shader Game Object draws a rectangle with your own GLSL fragment shader. It is on the display list like any other Game Object, so you can position, rotate and scale it, set its depth, put it in a Container, make it interactive and give it filters.

```js
create ()
{
    const { width, height } = this.scale;

    this.add.shader({
        name: 'Rainbow',
        fragmentSource: `
            precision mediump float;

            uniform float uTime;

            varying vec2 outTexCoord;

            void main ()
            {
                vec3 color = 0.5 + 0.5 * cos(uTime + outTexCoord.xyx + vec3(0.0, 2.0, 4.0));

                gl_FragColor = vec4(color, 1.0);
            }
        `,
        setupUniforms: (setUniform) =>
        {
            setUniform('uTime', this.game.loop.getDuration());
        }
    }, width / 2, height / 2, width, height);
}
```

A Shader is WebGL only. Each one ends the current batch and is drawn with a draw call of its own, so use them for backgrounds and special effects, not for hundreds of objects.

Phaser 4 has Game Objects built on the Shader which need no GLSL from you: the Gradient (`this.add.gradient`), the Noise objects (such as `this.add.noise` and `this.add.noisesimplex2d`) and, from Phaser 4.3, the Sky (`this.add.sky`).

The Shader changed a great deal in Phaser 4:

- It is created from a config object, which holds the shader source, or the keys of loaded source, and the functions which set its uniforms.
- No uniforms are set for you, apart from `uProjectionMatrix`. The `time`, `resolution`, `mouse`, `date`, `sampleRate` and `iChannel0` to `iChannel3` uniforms are gone. You declare and set your own.
- `setChannel0` to `setChannel3`, `setSampler2D`, `setSampler2DBuffer`, `setPointer` and the `uniforms` object are gone. Textures are passed as a list, and uniforms are set with `setUniform`.
- A `BaseShader` only holds GLSL source. It no longer holds a vertex and fragment pair, or a list of uniforms.

## Load GLSL

```js
this.load.glsl(key, url);
```

Each file is one piece of GLSL: a fragment shader, a vertex shader, or a snippet. It is stored in the shader cache, `this.cache.shader`, as a [BaseShader](#baseshader). Phaser doesn't read a shader type or any other data from the file, so the shader bundles of Phaser 3 aren't split up.

```js
preload ()
{
    this.load.glsl('marble', 'assets/shaders/marble.frag');
}

create ()
{
    const source = this.cache.shader.get('marble').glsl;
}
```

You can also keep the GLSL in a string in your code, as the first example does.

Reference: [loader](../loader.md)

## Add shader object

```js
const shader = this.add.shader(config, x, y, width, height, textures);
```

- `config` : A config object, described below. It can also be the key of a fragment shader in the shader cache, which is the same as `{ fragmentKey: key }`.
- `x`, `y` : Position. The default is 0, 0.
- `width`, `height` : Size. The default is 128 by 128.
- `textures` : Optional array of texture keys, or Textures, for the shader to read. See [Textures](#textures).

The origin of a Shader is 0.5, so it is placed by its center.

```js
this.add.shader('marble', 400, 300, 512, 512);
```

### Config

| Property | What it is |
| --- | --- |
| `name` | The name of the Shader's render node, and of its shader program unless `shaderName` is set. The default is `'ShaderQuad'`. |
| `shaderName` | The name the compiled shader program is stored under. Shaders with the same name and the same source share one program. A Shader with the same name as another, but a different source, has a number added to its name, such as `ShaderQuad_1`, and compiles a program of its own. |
| `fragmentSource` | The fragment shader, as a string. |
| `fragmentKey` | The key of the fragment shader in the shader cache. Used if `fragmentSource` isn't given. |
| `vertexSource`, `vertexKey` | The same, for the vertex shader. Leave them out to use Phaser's own, which is what you want in almost every case. |
| `initialUniforms` | An object of uniform names and values, set once when the Shader is created. |
| `setupUniforms` | A function which sets uniforms, called every time the Shader renders. See [Uniforms](#uniforms). |
| `shaderAdditions` | An array of pieces of GLSL to insert into the shader. See [Shader additions](#shader-additions). |
| `updateShaderConfig` | A function called every time the Shader renders, before `setupUniforms`, to turn shader additions on and off. |

If you give no fragment shader, or the key isn't in the cache, the Shader draws Phaser's default fragment shader, which is a color gradient. No warning is logged.

### Add shader object from JSON

```js
const shader = this.make.shader({
    x: 400,
    y: 300,
    width: 512,
    height: 512,
    config: {
        name: 'Marble',
        fragmentKey: 'marble'
    },

    // angle: 0,
    // scale : {
    //    x: 1,
    //    y: 1
    //},
    // origin: {x: 0.5, y: 0.5},

    add: true
});
```

- `config` : The Shader config object, or the key of a fragment shader in the shader cache. Without it, the Shader uses the default shader source, as `this.add.shader` does.
- `textures` : An array of texture keys, or Textures, for the shader to use. See [Textures](#textures).
- `width`, `height` : Size. The default is 128 by 128.
- `x`, `y`, `scale.x`, `scale.y` :
  - A number
  - A callback to get return value

    ```js
    function() { return 0; }
    ```

  - Random integer between min and max

    ```js
    { randInt: [min, max] }
    ```

  - Random float between min and max

    ```js
    { randFloat: [min, max] }
    ```

## Writing the fragment shader

Phaser's vertex shader gives your fragment shader one input:

```glsl
varying vec2 outTexCoord;
```

It runs from 0 to 1 across the Shader. `x` is 0 at the left edge. `y` is 0 at the bottom edge and 1 at the top, as WebGL has it, which is the other way up to Phaser's own coordinates.

Keep these in mind:

- Declare the precision, such as `precision mediump float;`, at the top of every fragment shader, or it won't compile.
- Phaser draws with premultiplied alpha. For a color which is partly transparent, write `vec4(rgb * alpha, alpha)` to `gl_FragColor`.
- `gl_FragCoord` is in the pixels of the framebuffer being drawn to, from its bottom left. It isn't relative to the Shader, so use `outTexCoord` to find where you are in the rectangle.
- A uniform which the shader declares but never uses is removed when it compiles. Setting a uniform which doesn't exist does nothing, and logs no error.

## Uniforms

`setupUniforms` is called every time the Shader renders. It is given a `setUniform(name, value)` function, and the current drawing context. Use it for values which change:

```js
const shader = this.add.shader({
    name: 'Plasma',
    fragmentKey: 'plasma',
    setupUniforms: (setUniform, drawingContext) =>
    {
        const pointer = this.input.activePointer;

        setUniform('time', this.game.loop.getDuration());
        setUniform('resolution', [ shader.width, shader.height ]);
        setUniform('mouse', [ pointer.x, pointer.y ]);
    }
}, 400, 300, 512, 512);
```

These three are the uniforms most shaders written for Phaser 3, or for sites such as Shadertoy, expect to be given. `getDuration` returns the time the game has run, in seconds.

`initialUniforms` sets values once, when the Shader is created:

```js
const shader = this.add.shader({
    name: 'Glow',
    fragmentKey: 'glow',
    initialUniforms: {
        uColor: [ 1, 0.5, 0 ],
        uStrength: 2
    }
}, 400, 300, 256, 256);
```

To set a uniform at any other time, call `setUniform`. The value is kept until you change it:

```js
shader.setUniform('uStrength', 4);
```

`getUniform` reads a value back:

```js
const strength = shader.getUniform('uStrength');
```

A `float`, `int` or `sampler2D` takes a number. A `vec2`, `vec3`, `vec4` or matrix takes an array. For a uniform which is an array, add `[0]` to its name, as in `'uPoints[0]'`, and pass one flat array.

## Textures

Pass the textures the shader reads as the last argument of `this.add.shader`. Each goes into a texture unit by its place in the list: the first in unit 0, the second in unit 1. Set each `sampler2D` uniform to the unit of its texture:

```js
preload ()
{
    this.load.image('logo', 'assets/logo.png');
}

create ()
{
    this.add.shader({
        name: 'Ripple',
        fragmentSource: `
            precision mediump float;

            uniform sampler2D uImage;
            uniform float uTime;

            varying vec2 outTexCoord;

            void main ()
            {
                vec2 uv = outTexCoord;

                uv.x += sin(uv.y * 20.0 + uTime * 3.0) * 0.01;

                gl_FragColor = texture2D(uImage, uv);
            }
        `,
        initialUniforms: {
            uImage: 0
        },
        setupUniforms: (setUniform) =>
        {
            setUniform('uTime', this.game.loop.getDuration());
        }
    }, 400, 300, 256, 256, [ 'logo' ]);
}
```

`setTextures` replaces the whole list:

```js
shader.setTextures([ 'logo', 'noise' ]);
```

A shader samples the whole image of a texture, not a frame.

> **Note**
>
> A texture only repeats, when a shader samples it outside 0 to 1, if its width and height are both powers of two. Any other texture is clamped to its edge.

### Texture coordinates

By default `outTexCoord` covers 0 to 1. `setTextureCoordinates` changes the value it has at each corner of the Shader, in the order top left, top right, bottom left, bottom right, each as x then y:

```js
//  Show the texture twice across and twice down
shader.setTextureCoordinates(0, 2, 2, 2, 0, 0, 2, 0);

//  Back to the default
shader.setTextureCoordinates();
```

To show one frame of an atlas, take the coordinates from the frame. The texture is the first in the Shader's list, unless you pass another:

```js
shader.setTextureCoordinatesFromFrame('crate');
shader.setTextureCoordinatesFromFrame('crate', 'atlas');
```

## Shader additions

A shader can have lines which mark places where more GLSL may be inserted:

```glsl
#pragma phaserTemplate(fragmentHeader)
```

A shader addition is an object which names GLSL to insert at those places. With additions you can build a shader from parts, and turn parts on and off.

Phaser's default fragment shader has these places, among others: `fragmentHeader`, above `main`, and `fragmentProcess`, inside `main`, where the color is in a `vec4` called `fragColor`. So you can make a Shader from additions alone:

```js
const stripes = {
    name: 'Stripes',
    additions: {
        fragmentHeader: 'uniform float uTime;',
        fragmentProcess: 'fragColor.rgb *= step(0.5, fract(outTexCoord.x * 10.0 + uTime));'
    }
};

const shader = this.add.shader({
    name: 'Stripes',
    shaderAdditions: [ stripes ],
    setupUniforms: (setUniform) =>
    {
        setUniform('uTime', this.game.loop.getDuration());
    }
}, 400, 300, 400, 300);
```

Each addition has a `name`, an `additions` object of place and GLSL, and optionally `tags` and `disable`. An addition with `disable` set to `true` is left out of the shader. `updateShaderConfig` is called before every render, so it can turn additions on and off as the game runs. Add it to the config above:

```js
updateShaderConfig: (drawingContext, gameObject, renderNode) =>
{
    const addition = renderNode.programManager.getAddition('Stripes');

    addition.disable = !gameObject.showStripes;
}
```

Then set `shader.showStripes` to `true` or `false` in your own code.

Phaser compiles one shader program for each set of additions in use, and stores it under the names of those additions. If you change the GLSL of an addition, change its name too, or the stored program is used.

## Custom class

- Define class

    ```js
    class MyShader extends Phaser.GameObjects.Shader {
        constructor(scene, config, x, y, width, height, textures) {
            super(scene, config, x, y, width, height, textures);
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
- Create instance

    ```js
    const shader = new MyShader(scene, config, x, y, width, height, textures);
    ```

## Output

By default a Shader draws to the display list. `setRenderToTexture` makes it draw to a texture of its own instead, the size of the Shader. Give it a key, and the texture is added to the Texture Manager, for any Game Object to use:

```js
const shader = this.add.shader('marble', 0, 0, 256, 256);

shader.setRenderToTexture('marbleTexture');

this.add.image(400, 300, 'marbleTexture');
```

- The Shader no longer appears itself, and its position, rotation and scale are ignored.
- While it is on the display list, it draws to its texture every frame, so the texture is animated.
- If it isn't on the display list, call `shader.renderImmediate()` each time the texture should be drawn again.
- `shader.texture` is the Texture, if you gave a key. `shader.glTexture` is the WebGL texture.

Destroying the Shader destroys its texture, so first destroy, or change the texture of, any object which uses it.

If the texture only needs drawing now and then, draw the Shader into a [Dynamic Texture](render-texture.md) instead:

```js
//  A Shader is placed by its center, so this fills the texture
const shader = this.make.shader({ config: 'marble', x: 128, y: 128, width: 256, height: 256, add: false });

const dynamic = this.textures.addDynamicTexture('marbleTexture', 256, 256);

dynamic.clear().draw(shader).render();
```

## Alpha and blend mode

A Shader has no alpha. `setAlpha` does nothing, so to fade a Shader, give the shader a uniform and multiply the color by it.

It does have a blend mode:

```js
shader.setBlendMode(Phaser.BlendModes.ADD);
```

## Filters and masks

A Shader can have filters, as any Game Object can:

```js
shader.enableFilters();

shader.filters.internal.addBlur();
```

`createBitmapMask` was removed in Phaser 4. To mask a Shader, add a Mask filter to it. To use a Shader as the mask of another object, pass the Shader to that object's Mask filter:

```js
sprite.enableFilters();

sprite.filters.external.addMask(shader);
```

See [mask](../display.md#masks)

## Other properties

See [game object](../gameobjects.md)

## BaseShader

A `BaseShader` holds the GLSL source of one loaded file. The GLSL File Loader makes one for each file, and you can add your own to the shader cache:

```js
const baseShader = new Phaser.Display.BaseShader(key, glsl, metadata);

this.cache.shader.add(key, baseShader);
```

- `key` : The key of this shader.
- `glsl` : The GLSL source.
- `metadata` : Optional object of your own data. Phaser doesn't use it.

The source is in `baseShader.glsl`. Use the key as the `fragmentKey` or `vertexKey` of a Shader config.

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
