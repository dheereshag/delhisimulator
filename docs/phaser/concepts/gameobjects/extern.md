# Extern

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/extern) · [Guide](../../README.md)

An Extern is a Game Object which hands the drawing over to you. It sits on the display list like any other Game Object. When the renderer reaches it, Phaser draws what it has batched so far, calls the `render` function of the Extern, and then puts its own WebGL state back and carries on with the rest of the display list.

Use an Extern to draw with your own WebGL calls, or with another library which draws with WebGL, such as a 3D engine, in between the Game Objects of a Scene. It is the safe place for WebGL calls which draw, bind or change a setting. Phaser keeps a record of the WebGL state, and such a call made anywhere else changes the state without Phaser knowing.

An Extern needs WebGL. In the Canvas Renderer it draws nothing, and its `render` function is never called. To write a fragment shader, you don't need an Extern: see [shader](shader.md).

## Add an extern

```javascript
const extern = this.add.extern();
```

`this.add.extern` takes no arguments. Game Objects added before the Extern are drawn under what it draws, and those added after it are drawn over it. Its depth works too.

A game with `type: Phaser.AUTO` can fall back to Canvas, where an Extern does nothing. If your `render` function needs set-up of its own, check before you do it:

```javascript
if (this.renderer.type === Phaser.WEBGL)
{
    //  Add the Extern here
}
```

## The render function

Set `render` to a function of your own. It is called once for each Camera, each frame.

```javascript
extern.render = (renderer, drawingContext, calcMatrix, displayList, displayListIndex) =>
{
    const gl = renderer.gl;

    //  Your WebGL calls
};
```

- `renderer` : The WebGL Renderer. `renderer.gl` is the WebGL context.
- `drawingContext` : What Phaser is drawing to. `drawingContext.width` and `drawingContext.height` are its size, `drawingContext.camera` is the Camera, and `drawingContext.framebuffer` is its framebuffer.
- `calcMatrix` : The transform of the Extern, as the Camera sees it. It is a `TransformMatrix`, with the properties `a`, `b`, `c`, `d`, `tx` and `ty`.
- `displayList`, `displayListIndex` : The list which is being drawn, and where the Extern is in it.

The context is WebGL 1.

### What Phaser does before and after

Before `render` is called, Phaser:

- draws the batch it was building
- sets the blend mode to normal
- unbinds the vertex array object, and every texture unit

After `render` returns, Phaser:

- clears the depth buffer
- sets the WebGL settings it tracks back to what they were: the blend, scissor, stencil, viewport, depth test, face culling, color mask, clear color and texture upload settings
- unbinds the program, buffers, framebuffer, vertex array object and every texture unit, so that it binds what it needs next afresh

A setting which Phaser doesn't track, such as the depth mask, stays as you leave it. Put those back yourself before you return.

### Bind the framebuffer first

Phaser doesn't always draw straight to the canvas. A Camera with filters, or an Extern with filters, is drawn to a framebuffer. Bind the framebuffer of the drawing context at the start of `render`, and set the viewport to its size:

```javascript
extern.render = (renderer, drawingContext) =>
{
    const gl = renderer.gl;

    renderer.glWrapper.updateBindingsFramebuffer({
        bindings: { framebuffer: drawingContext.framebuffer }
    }, true);

    gl.viewport(0, 0, drawingContext.width, drawingContext.height);

    //  Your WebGL calls
};
```

## Draw with WebGL

This draws one colored triangle, between a background and a logo. The shader program and the buffer are made once, in `create`, which changes no state. The buffer is bound and filled in `render`, because binding a buffer does change the state.

```javascript
create ()
{
    this.add.image(512, 384, 'background');

    const gl = this.renderer.gl;

    const compile = (type, source) =>
    {
        const shader = gl.createShader(type);

        gl.shaderSource(shader, source);
        gl.compileShader(shader);

        return shader;
    };

    const program = gl.createProgram();

    gl.attachShader(program, compile(gl.VERTEX_SHADER, `
        attribute vec2 aPosition;
        void main ()
        {
            gl_Position = vec4(aPosition, 0.0, 1.0);
        }
    `));

    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `
        precision mediump float;
        void main ()
        {
            gl_FragColor = vec4(1.0, 0.5, 0.0, 1.0);
        }
    `));

    gl.linkProgram(program);

    const aPosition = gl.getAttribLocation(program, 'aPosition');
    const buffer = gl.createBuffer();
    const vertices = new Float32Array([ 0, 0.5, -0.5, -0.5, 0.5, -0.5 ]);

    const extern = this.add.extern();

    extern.render = (renderer, drawingContext) =>
    {
        renderer.glWrapper.updateBindingsFramebuffer({
            bindings: { framebuffer: drawingContext.framebuffer }
        }, true);

        gl.viewport(0, 0, drawingContext.width, drawingContext.height);

        gl.useProgram(program);

        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

        gl.enableVertexAttribArray(aPosition);
        gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.disableVertexAttribArray(aPosition);
    };

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
    });

    this.add.image(512, 384, 'logo');
}
```

What you make with WebGL calls is yours to free. Phaser doesn't know about the program or the buffer, so delete them when the Scene shuts down.

## Custom class

Extend the Extern and write the `render` method. An Extern is on the update list while it is in a Scene, so its `preUpdate` is called every frame too.

```javascript
class MyExtern extends Phaser.GameObjects.Extern {
    constructor(scene) {
        super(scene);
        // ...
        scene.add.existing(this);
    }

    preUpdate(time, delta) {
        //  Called every frame, before the Scene is drawn
    }

    render(renderer, drawingContext, calcMatrix, displayList, displayListIndex) {
        //  Your WebGL calls
    }
}
```

```javascript
const extern = new MyExtern(this);
```

## Use its position

An Extern has a position, rotation, scale, origin, size, alpha, tint, blend mode, flip and texture, as an Image does. None of them change what is drawn unless your `render` reads them. `calcMatrix` holds the position, rotation and scale, together with the Camera.

```javascript
extern.setPosition(300, 200);

extern.render = (renderer, drawingContext, calcMatrix) =>
{
    const x = calcMatrix.tx;
    const y = calcMatrix.ty;

    const alpha = extern.alpha;

    //  Draw at x, y, which are pixels from the top left
};
```

Its depth, visibility and scroll factor work as usual. `extern.setVisible(false)` stops `render` being called.

## Another WebGL library

A library can draw to the canvas of the game if it lets you give it a canvas and a context. Pass it `this.game.canvas` and `this.game.context`, make its scene in `create`, and call its own render from the Extern.

```javascript
const view = this.add.extern();

view.render = (renderer, drawingContext) =>
{
    //  1. Tell the library to forget the WebGL state it remembers, if it keeps one

    renderer.glWrapper.updateBindingsFramebuffer({
        bindings: { framebuffer: drawingContext.framebuffer }
    }, true);

    //  2. Call the render function of the library
};
```

- The library must work with a WebGL 1 context.
- Stop it clearing the canvas before it draws, or it wipes what Phaser drew under it.
- A library which remembers the WebGL state will be wrong about it, as Phaser has drawn since. Reset it at the start of each `render`.

## Filters

An Extern takes filters like any other Game Object. Use the external list, which covers the whole Camera. Your `render` must bind the framebuffer of the drawing context, as above, so that what you draw goes to the filter.

```javascript
extern.enableFilters();

const blur = extern.filters.external.addBlur();
```
