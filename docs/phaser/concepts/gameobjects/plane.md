# Plane

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/plane) · [Guide](../../README.md)

The Plane Game Object was removed in Phaser 4, along with the Mesh Game Object it was built on. `this.add.plane` no longer exists, and nothing replaces it directly. Which object to use depends on what you used a Plane for.

## A quad or grid you bend in 2D

Use a [Mesh2D](mesh.md). It draws textured triangles from a list of vertices, and you can move each vertex every frame. Build it as a quad, or as a grid with as many cells as you need:

```js
const vertices = [
    -150, -100, 0, 0,
     150, -100, 1, 0,
    -150,  100, 0, 1,
     150,  100, 1, 1
];

const indices = [
    0, 1, 2, 0,
    1, 2, 3, 0
];

const mesh = this.add.mesh2d(400, 300, 'logo', vertices, indices, true);

//  Move the top right corner
mesh.vertices[4] = 200;
mesh.vertices[5] = -160;
```

A Mesh2D is flat. It has no 3D rotation and no perspective, so to tilt it as a Plane did you must work out where each vertex goes yourself. It also has no animation component, and no `uvScroll`, `uvScale` or checkerboard methods.

## A plane in 3D

Use a [World3D](world3d.md). It is a Game Object which holds a 3D world, with its own 3D camera, so what is in it is drawn with perspective. `addQuad` adds an upright rectangle and `addPlane` adds a level one, such as a floor. Both return a mesh you can turn around all three axes:

```js
create ()
{
    const { width, height } = this.scale;

    const world = this.add.world3D(width / 2, height / 2, width, height);

    //  x, y, z, width, height, texture
    this.card = world.addQuad(0, 0, 0, 2, 2, 'logo').setDoubleSided();

    world.camera.setPosition(0, 0, 4).lookAt(0, 0, 0);
}

update (time, delta)
{
    this.card.rotationY += delta * 0.001;
}
```

Sizes and positions in a World3D are in its own units, not pixels, and rotations are in radians. `setTextureRepeat` repeats the texture across a mesh, as the tiled option of a Plane did:

```js
world.addPlane(0, -1, 0, 16, 16, 'tiles').setTextureRepeat(16);
```

Both Mesh2D and World3D are WebGL only.

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
