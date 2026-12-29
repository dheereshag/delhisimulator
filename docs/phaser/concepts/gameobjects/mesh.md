# Mesh2D

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/mesh) · [Guide](../../README.md)

A Mesh2D Game Object draws a set of textured triangles. You give it a list of vertices, and a list of triangles which join them. Use it for what a Sprite can't draw: a quad whose corners you move, a grid you bend or ripple, or a textured shape with any outline.

The Phaser 3 Mesh Game Object, and the OBJ loader, were removed in Phaser 4. Mesh2D was added in Phaser 4.2 and draws 2D meshes. 3D models are now drawn with the [World3D Game Object](world3d.md).

Mesh2D is WebGL only. In Canvas it draws nothing.

## Add a mesh

Load a texture, then pass the vertices and indices to `this.add.mesh2d`:

```js
preload ()
{
    this.load.image('logo', 'assets/logo.png');
}

create ()
{
    //  x, y, u, v for each vertex
    const vertices = [
        -150, -100, 0, 0,    // 0: top left
         150, -100, 1, 0,    // 1: top right
        -150,  100, 0, 1,    // 2: bottom left
         150,  100, 1, 1     // 3: bottom right
    ];

    //  a, b, c, page for each triangle
    const indices = [
        0, 1, 2, 0,
        1, 2, 3, 0
    ];

    const mesh = this.add.mesh2d(this.scale.width / 2, this.scale.height / 2, 'logo', vertices, indices, true);
}
```

The arguments are `x`, `y`, `texture`, `vertices`, `indices` and `flipV`.

To make one without adding it to the display list, use `this.make.mesh2d`:

```js
const mesh = this.make.mesh2d({
    x: 400,
    y: 300,
    key: 'logo',
    vertices: vertices,
    indices: indices,
    flipV: true
}, false);
```

## Vertices

`vertices` is a flat array of numbers, four for each vertex: `x`, `y`, `u`, `v`.

- `x` and `y` are the position of the vertex in pixels, measured from the position of the mesh. The mesh's position, rotation and scale then move every vertex.
- `u` and `v` are the point of the texture drawn at that vertex. They run from 0 to 1 across the whole texture, not across a frame.

In WebGL, `v` is 0 at the bottom of the texture and 1 at the top. If your data has `v` as 0 at the top, as most 2D data does, pass `true` as `flipV`, or call `setFlipV`:

```js
mesh.setFlipV(true);
```

`flipV` only changes the texture coordinates. It doesn't move the vertices.

## Indices

`indices` is a flat array of numbers, four for each triangle: `a`, `b`, `c`, `page`.

- `a`, `b` and `c` are the three vertices of the triangle. Each is the number of a vertex: 0 is the first four numbers in `vertices`, 1 is the next four, and so on.
- `page` is which image of the texture the triangle uses. It is 0, unless the texture is a multi atlas with more than one image.

Vertices can be shared. The quad above has four vertices and two triangles, which both use vertices 1 and 2.

## A grid

A grid of vertices gives you a surface to bend. This makes one with 16 by 8 cells:

```js
const cols = 16;
const rows = 8;
const width = 320;
const height = 200;

const vertices = [];
const indices = [];

for (let row = 0; row <= rows; row++)
{
    for (let col = 0; col <= cols; col++)
    {
        const u = col / cols;
        const v = row / rows;

        vertices.push((u - 0.5) * width, (v - 0.5) * height, u, v);
    }
}

const stride = cols + 1;

for (let row = 0; row < rows; row++)
{
    for (let col = 0; col < cols; col++)
    {
        const i = row * stride + col;

        indices.push(i, i + 1, i + stride, 0);
        indices.push(i + 1, i + stride, i + stride + 1, 0);
    }
}

this.flag = this.add.mesh2d(this.scale.width / 2, this.scale.height / 2, 'flag', vertices, indices, true);

this.flag.buildOrderedIndices(1, true);

//  Keep the y of every vertex at rest
this.restY = vertices.filter((value, index) => index % 4 === 1);
```

## Move the vertices

The mesh reads its `vertices` array every time it renders, so change the numbers in it and the mesh changes. This waves the grid above like a flag:

```js
update (time)
{
    const vertices = this.flag.vertices;

    for (let i = 0; i < vertices.length; i += 4)
    {
        const x = vertices[i];

        vertices[i + 1] = this.restY[i / 4] + Math.sin(time * 0.004 + x * 0.03) * 12;
    }
}
```

You can change the `u` and `v` numbers in the same way, to slide the texture across the mesh.

## Use a frame from an atlas

A Mesh2D doesn't use frames: its texture coordinates are for the whole texture. To show one frame of an atlas, take the coordinates from the frame:

```js
const frame = this.textures.getFrame('atlas', 'crate');

//  A frame's v0 is its top edge and v1 its bottom, in WebGL's bottom-up coordinates
const vertices = [
    -64, -64, frame.u0, frame.v0,
     64, -64, frame.u1, frame.v0,
    -64,  64, frame.u0, frame.v1,
     64,  64, frame.u1, frame.v1
];

const page = frame.sourceIndex;

const indices = [
    0, 1, 2, page,
    1, 2, 3, page
];

const mesh = this.add.mesh2d(400, 300, 'atlas', vertices, indices);
```

Leave `flipV` as `false` here, as the frame's coordinates are already the way WebGL wants them. This is for frames which the atlas packer didn't rotate.

## How the mesh is drawn

A Mesh2D can draw in three ways. Pick the one which suits your mesh, as the default is the slowest.

### Ordered indices

Phaser draws Sprites as quads, in batches. Two triangles which share an edge make a quad, so a mesh made of such pairs can go into the same batch as your Sprites, Images and Text.

`buildOrderedIndices` works out the pairs once, and stores them in `indicesOrdered`. A triangle with no partner becomes a quad of its own.

```js
mesh.buildOrderedIndices(2, true);
```

The first argument is the strategy:

- `0`: Every triangle becomes its own quad. The quickest to build, and the most to draw.
- `1`: Each triangle is paired with the next one in the list, if they share an edge. Use it when your triangles are already listed in pairs, as in the grid above.
- `2`: Each triangle is checked against all the others. The slowest to build, and the least to draw.

The second argument sets `useOrderedIndices`, which tells the mesh to draw from `indicesOrdered`. You can also set it later:

```js
mesh.setUseOrderedIndices(true);
```

Use this for a mesh whose triangles don't change. You can still move its vertices. If you change `indices`, call `buildOrderedIndices` again.

### Triangles

`setRenderAsTriangles` draws each triangle as it is, with a render node made for triangles:

```js
mesh.setRenderAsTriangles(true);
```

Use this when the list of triangles changes often, so there is no time to order it. A mesh drawn this way doesn't batch with Sprites.

### The default

With neither set, every triangle is drawn as a quad of its own, each frame. It works, but it draws four vertices for every triangle.

## Tint and alpha

A Mesh2D has one tint color and one alpha for the whole mesh:

```js
mesh.setTint(0xff8800);
mesh.setTintMode(Phaser.TintModes.FILL);
mesh.setAlpha(0.5);

mesh.clearTint();
```

`setTint2(color)` sets the second color, which the `MULTIPLY_TWO` and `MULTIPLY_ADD` tint modes use.
## Lighting

A Mesh2D can be lit by the Scene's lights. Load the texture with a normal map, turn the lights on, and call `setLighting`:

```js
preload ()
{
    this.load.image('gold', [ 'assets/gold.png', 'assets/gold-n.png' ]);
}

create ()
{
    this.lights.enable();
    this.lights.addLight(400, 300, 300, 0xffffff, 2);

    const mesh = this.add.mesh2d(400, 300, 'gold', vertices, indices, true);

    mesh.setLighting(true);
}
```

The normal map is drawn with the same texture coordinates as the texture. If you bend the mesh a long way, or turn its texture coordinates, the light seems to come from the wrong direction.

See the [Light](light.md) guide.

## Transform and display

A Mesh2D has the transform, depth, blend mode, scroll factor and visible components, so you move and order it as you do a Sprite:

```js
mesh.setPosition(400, 300);
mesh.setRotation(0.5);
mesh.setScale(2);
mesh.setDepth(10);
mesh.setScrollFactor(0);
mesh.setBlendMode(Phaser.BlendModes.ADD);
mesh.setVisible(false);
```

It rotates and scales around its position, which is the point 0, 0 of its vertices. Its origin and its `flipX` and `flipY` properties don't change how it is drawn.

## Interactive

A Mesh2D has no size of its own: its `width` and `height` are 0 until you call `setSize`. Give it a hit area when you make it interactive. The hit area is in the same space as the vertices:

```js
mesh.setInteractive(new Phaser.Geom.Rectangle(-150, -100, 300, 200), Phaser.Geom.Rectangle.Contains);

mesh.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () =>
{
    mesh.setTint(0xff0000);
});
```

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
