# World3D

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/world3d) · [Guide](../../README.md)

A World3D is one Game Object which holds and draws a 3D world: shapes, billboards, lights and a 3D camera. It was added in Phaser 4.3. It draws its world to a texture of its own, and then shows that texture as an Image does. So it sits in a Scene with your 2D Game Objects, and can be placed, scaled, tinted and given filters like any of them.

It is built for a small, fast, retro style of 3D: a first-person dungeon, a racing game, a low-poly diorama, or a 3D backdrop behind a 2D game. You build models in code from shapes. It has no model loader, no skeletal animation and no physics.

> **Warning**
>
> A World3D needs WebGL. In Canvas it draws nothing.

## Add a World3D

```javascript
const world = this.add.world3D(x, y, width, height);
```

`x` and `y` are its middle in the Scene. `width` and `height` are the size of the texture it draws to.

This Scene needs no assets. A shape with no texture is plain white, for you to tint.

```javascript
class Yard extends Phaser.Scene
{
    create ()
    {
        const { width, height } = this.scale;

        const world = this.add.world3D(width / 2, height / 2, width, height);

        //  The ambient color starts as white, which hides every light. Lower it.
        world.setAmbientColor(0x404858);
        world.setDirectionalLight(-0.5, -1, -0.3, 0xfff0d8, 1);
        world.setBackgroundColor(0x202838);

        //  A floor is a plane. A box is placed by its middle, so y is half its height.
        world.addPlane(0, 0, 0, 40, 40).setTint(0x4a7a4a);
        this.crate = world.addBox(0, 0.5, 0, 1, 1, 1).setTint(0xc08040);

        world.addLight(2, 2, 1, 8, 0xff8040, 2);

        world.camera.setPosition(0, 2.5, 6).lookAt(0, 0.5, 0);
    }

    update (time, delta)
    {
        this.crate.rotationY += delta * 0.001;
    }
}
```

## The space

The world is right-handed, with y up. The camera, and every mesh, faces along its own negative z axis. The units are your own: use 1 for a meter, or for a tile.

Rotations are in radians, as `rotationX`, `rotationY` and `rotationZ`. The one exception is `camera.fov`, which is in degrees.

## Shapes

Each `add` method makes a `Mesh3D` and adds it to the world. Each shape is placed by a different point, so check this table if something is buried in the floor, or floats above it.

| Method | Placed by | Faces |
| --- | --- | --- |
| `addBox(x, y, z, width, height, depth, texture, frame)` | Its middle | |
| `addSphere(x, y, z, radius, texture, frame, segments)` | Its middle | |
| `addCylinder(x, y, z, radius, height, texture, frame, segments)` | Its middle. It stands upright | |
| `addCone(x, y, z, radius, height, texture, frame, segments)` | Its middle, half way up | |
| `addPlane(x, y, z, width, depth, texture, frame)` | Its middle | Up. It can't be seen from below |
| `addQuad(x, y, z, width, height, texture, frame)` | Its middle | Positive z. One sided |
| `addWall(x1, z1, x2, z2, height, y, texture, frame)` | `y` is its bottom | Its front is on your right, going from the first point to the second. One sided |
| `addBillboard(x, y, z, texture, frame)` | The middle of its bottom edge | The camera |
| `addMesh(x, y, z, geometry, texture, frame)` | Where the geometry's own 0, 0, 0 is | |
| `addContainer(x, y, z, children)` | It draws nothing. It is a parent for other meshes | |

```javascript
const floor = world.addPlane(0, 0, 0, 20, 20, 'atlas', 'grass');
const crate = world.addBox(0, 0.5, 0, 1, 1, 1, 'atlas', 'crate');
const ball = world.addSphere(2, 0.5, 0, 0.5);
const wall = world.addWall(-5, -5, 5, -5, 3, 0, 'atlas', 'brick');
```

A plane, a quad and a wall have one side. If one vanishes, you are behind it. Turn it around, or call `setDoubleSided()` on it.

### Mesh3D

A `Mesh3D` is small, and is not a Game Object. It has no `setInteractive`, no events, no depth and no physics body, and it isn't on the display list. Every setter returns the mesh, so calls can be chained.

| | |
| --- | --- |
| Place and turn | `x`, `y`, `z`, `setPosition`, `rotationX`, `rotationY`, `rotationZ`, `setRotation(x, y, z)`, `lookAt(x, y, z)` |
| Size | `setSize(width, height, depth)`, `setScale(x, y, z)`, `scaleX`, `scaleY`, `scaleZ` |
| Look | `setTint(color)`, `setAlpha(value)`, `setVisible(value)`, `setBlendMode('ADD')` |
| Texture | `setTexture(key, frame)`, `setFrame(frame)`, `setTextureRepeat(x, y)`, `setTextureScroll(x, y)` |
| Drawing | `setLighting(false)`, `setDoubleSided()`, `setTransparent()`, `setReflection(amount)`, `setGlow(amount)`, `setCastShadow(value)` |
| Yours | `name`, `data`, `body`. Phaser never reads them |
| Remove | `destroy()` |

Tweens work on a mesh:

```javascript
this.tweens.add({
    targets: door,
    rotationY: 1.5,
    duration: 600
});
```

A solid mesh leaves out the pixels of its texture which have an alpha under 0.5, which suits sprites and fences. A mesh with an alpha under 1, a blend mode, or `setTransparent()` is drawn after the solid ones, sorted from far to near. Keep those few, as they batch badly.

## Build a model from shapes

A model is a container, with shapes added to it. The position, rotation and scale of a child are measured from its parent.

```javascript
const car = world.addContainer(0, 0, 0);

car.add([
    world.addBox(0, 0.6, 0, 1.6, 0.5, 3.2).setTint(0xd03030),
    world.addBox(0, 1.05, 0.3, 1.3, 0.5, 1.4).setTint(0x90b0d0)
]);

//  A cylinder stands upright, so a wheel is one turned on to its side,
//  inside a container, which is the thing that rolls.
const wheels = [ [ -0.9, -1 ], [ 0.9, -1 ], [ -0.9, 1 ], [ 0.9, 1 ] ].map(([ x, z ]) =>
{
    const wheel = world.addContainer(x, 0.4, z);

    wheel.add(world.addCylinder(0, 0, 0, 0.4, 0.3, null, null, 12).setRotation(0, 0, Math.PI / 2).setTint(0x202020));

    car.add(wheel);

    return wheel;
});
```

Then move the whole car, and roll each wheel, in `update`. Forward is negative z.

```javascript
car.z -= 2 * delta / 1000;

wheels.forEach(wheel =>
{
    wheel.rotationX -= 5 * delta / 1000;
});
```

- `parent.add(child)` takes a mesh or an array of them, and `parent.remove(child)` lets one go. A child can have children, to any depth. Destroying a parent destroys its children.
- `setSize` doesn't reach the children, and `setScale` does. To grow a whole model, scale its container.
- `clone()` copies a mesh and its children: `const second = car.clone().setPosition(4, 0, 0);`
- To turn a part around a point which isn't its middle, such as a door on its hinge, put it in a container at that point, offset the part inside it, and turn the container.
- `getWorldPoint(x, y, z, out)` takes a point in the space of a mesh to the world, such as the end of a gun barrel. `getLocalPoint` goes the other way. `getForward(out)` gives the direction a mesh faces.
- `getBounds()` gives the box around a mesh and its children, in the world, as `{ minX, minY, minZ, maxX, maxY, maxZ }`.

A child is still batched with every other mesh of its shape and texture. 100 cars cost the draw calls of one.

## Lathe and extrude

A lathe turns an outline around the y axis. An extrude gives a flat outline a depth. Each makes a geometry, kept under a key, which `addMesh` then uses. Make it once, and use it for as many meshes as you like.

```javascript
//  The points are x, the distance from the axis, and y, the height.
//  An x of 0 at an end closes that end.
world.createLathe('vase', [ 0, 0, 0.3, 0, 0.5, 0.5, 0.2, 1.1, 0.3, 1.3, 0, 1.3 ], 16);

//  An outline with x to the right and y up, then its depth along z.
world.createExtrude('ramp', [ 0, 0, 4, 0, 4, 2 ], 3);

world.addMesh(0, 0, 0, 'vase').setTint(0xc08060);
world.addMesh(5, 0, 0, 'ramp');
```

A wheel, a column, a tower, a dome and a chess piece are lathes. A star, an arrow, a gear, an arch, a ramp and a flight of stairs are extrudes. `createExtrude` takes an optional array of holes as its fourth argument.

The depth of an extrude is half to each side of its position. An extrude 6 deep, placed at a z of 0, runs from -3 to 3.

For flat faces, which the light picks out one by one, add `flat` to the key of a built-in shape. The number is its segments.

```javascript
world.addMesh(0, 1, 0, 'sphere8flat');
world.addMesh(3, 1, 0, 'cylinder6flat');
```

`createGeometry(key, vertices, uvs, indices, normals, colors)` makes a shape from your own vertices. Only `vertices` is needed. A geometry holds up to 65,535 vertices. This is also how to show a model from a file: read it yourself, and pass its arrays in.

### Faces in the same place flicker

If two faces lie in the same plane and overlap, the GPU can't tell which is in front, and they flicker in stripes. This is z-fighting. When you build from shapes:

- Don't let the top of one box lie level with a floor it overlaps. Stop it just short. 0.02 is enough.
- Let shapes meet edge to edge, or push one well into the other.
- For a mark on a surface, such as a sign or a road line, use a decal.

## Textures

Every `add` method takes a texture key and a frame. Frames of an atlas work everywhere.

```javascript
const floor = world.addPlane(0, 0, 0, 32, 32, 'atlas', 'stone');

//  Repeat the frame 32 times across the mesh
floor.setTextureRepeat(32);

//  Move it, for water or a conveyor
floor.setTextureScroll(0.5, 0);
```

`addBox` takes an array of frames in place of one, all from one texture. Give six, for the right, left, top, bottom, front and back, or three, for the top, the bottom and the sides.

```javascript
world.addBox(0, 0.5, 0, 1, 1, 1, 'atlas', [ 'crate-top', 'crate-bottom', 'crate-side' ]);
```

Meshes which share a geometry and a texture image are one draw call. So pack the textures of a world into one atlas when you can. `world.drawCalls` holds the count for the last frame.

A normal map needs no call. Load the texture with one, and every mesh which shows it is lit with it. `world.normalStrength` scales them all, and 0 turns them off.

```javascript
this.load.image('brick', [ 'brick.png', 'brick-n.png' ]);
```

For a chunky, low resolution look, make the world small and scale it up, in a game with `pixelArt: true` in its config:

```javascript
const world = this.add.world3D(400, 300, 320, 240).setDisplaySize(800, 600);
```

## Lights and fog

```javascript
//  The ambient color starts as 0xffffff
world.setAmbientColor(0x202028);

//  The direction it shines in, its color and its intensity. It is off by default.
world.setDirectionalLight(-0.5, -1, -0.3, 0xfff4dc, 1.2);

//  Color, near and far
world.setFog(0x202028, 10, 60);

//  x, y, z, radius, color, intensity
const lamp = world.addLight(0, 3, 0, 10, 0xffaa66, 2);

//  The same, then the angle of its cone and how soft its edge is
const beam = world.addSpotLight(0, 6, 0, 14, 0xffffff, 3, 0.6, 0.4).lookAt(4, 0, 2);
```

Lights add to the ambient color, which starts as white. Until you lower it, a light changes nothing you can see.

A light fades to nothing at its radius. An intensity above 1 is fine, and is how to get strong color. A `Light3D` has `setPosition`, `setRadius`, `setColor`, `setIntensity` and `setVisible`, and `world.removeLight(light)` removes one.

A spot light shines straight down until you call `setDirection(x, y, z)` or `lookAt(x, y, z)`. `setCone(angle, softness)` turns any light into a spot light.

A light can follow a mesh. The offset turns with the mesh, so a headlight turns with its car.

```javascript
lamp.startFollow(mesh, 0, 0.5, 0);
```

Only the nearest lights to the camera are drawn. `world.maxLights` sets how many, and is 8 by default. For more than that, such as a light on every rocket or torch, call `setTiledLights`. Every light in view is then drawn, up to 255, and each pixel works out only the lights which reach it.

```javascript
world.setTiledLights();
```

`world.lightsDropped` should stay at 0. If it doesn't, too many lights overlap in one place, so give them a smaller radius. `clearTiledLights()` turns it off.

These are not the lights of the [Lights system](light.md). `this.lights` and the 2D `setLighting(true)` do nothing to a World3D. `mesh.setLighting(false)` makes a mesh ignore the 3D lights, and show its texture at full brightness.

## Sky, reflections, shadows and glow

Each of these is off until you call it, and uses no GPU memory until then.

```javascript
//  A 2:1 panorama behind everything, which turns with the camera
world.setSky('panorama');

//  0 to 1. The mesh reflects the sky, or the texture given to setEnvironment
ball.setReflection(0.3);

//  The directional light casts shadows over a square 32 units across, from a map of 1024 pixels
world.setShadows(32, 1024);

//  Meshes told to glow spread their color past their edges
world.setGlow();
lava.setGlow(1).setLighting(false);
```

- A reflection shows the sky picture, not the world around the mesh.
- Shadows need the directional light. The square is in front of the camera, or around `world.shadowTarget`, if you set it to a mesh. A smaller square gives sharper shadows. A map of 1024 uses 8 MB of GPU memory, and 2048 uses 32 MB.
- Point and spot lights cast no shadows. A billboard casts one only after `setCastShadow(true)`.
- `clearSky`, `clearShadows` and `clearGlow` turn each off, and free its memory.

## Billboards

A billboard is a flat picture which turns to face the camera: a tree, an enemy, a pickup. It is 1 unit high, and stands on its position.

```javascript
const tree = world.addBillboard(3, 0, -5, 'atlas', 'tree').setSize(2, 3);

//  Sized from its frame: 0.02 units for each pixel
const enemy = world.addBillboard(0, 0, -8, 'knight').setSizeToFrame(0.02);

//  A Phaser animation, as a Sprite plays one
enemy.play('walk');
```

It turns around the y axis only, as a tree does. `setUpright(false)` makes it face the camera fully. `setOrigin(0.5, 0.5)` centers it on its position, for an orb or a flare. It also has `setFlip(x, y)`.

## Particles

The particles of a 3D emitter are moved by the GPU, and each emitter is one draw call.

```javascript
const fire = world.addParticles(0, 0.5, 0, 'flares', {
    frame: 'yellow',
    lifespan: { min: 400, max: 800 },
    frequency: 30,
    speed: { min: 0.5, max: 1.5 },
    spread: 15,
    size: { start: 0.5, end: 0.1 },
    alpha: { start: 1, end: 0 },
    tint: { start: 0xffe080, end: 0xff2000 },
    blendMode: 'ADD',
    maxParticles: 60
});
```

Its config keys are not those of the 2D [Particle Emitter](particles.md). `direction` defaults to up, `spread` is in degrees, `size` is in units of the world, and gravity is `gravityY`, such as -9. It never holds more than `maxParticles`. `explode(count, x, y, z)` throws a burst, and `startFollow(mesh, x, y, z)` makes a trail.

## Picking and decals

`hitTestPointer` finds the mesh under a Pointer. A decal is a mark on a surface, such as a scorch or a bullet hole, which is lit as the surface is and doesn't flicker against it.

```javascript
this.input.on('pointerdown', (pointer) =>
{
    const hit = world.hitTestPointer(pointer);

    if (hit)
    {
        //  hit.mesh, hit.distance, hit.x, hit.y, hit.z, and the direction the face it met points in
        world.addDecal(hit.x, hit.y, hit.z, hit.normalX, hit.normalY, hit.normalZ, 0.5, 'marks', 'scorch');
    }
});
```

- `world.raycast(ray, maxDistance, meshes)` does the same for any ray, which is an object with an `origin` and a `direction`, both a `Phaser.Math.Vector3`. `world.camera.getRay(x, y)` and `world.getPointerRay(pointer)` make one. Use it for shots and line of sight.
- Both test a box around each mesh, not its triangles. That is exact for boxes, walls and floors, and loose for a sphere or a lathe.
- Decals aren't removed for you. Keep a list, and destroy the oldest.
- `world.isPointerOver(pointer)` says if a Pointer is over the World3D at all.

## Terrain

`addTerrain` makes hills from a heightmap, as one mesh and one draw call.

```javascript
//  x, y, z, width, height, depth, heights, texture, frame, segments
const terrain = world.addTerrain(0, 0, 0, 200, 20, 200, 'heightmap', 'grass', null, 96);

terrain.setTextureRepeat(40);

//  Keep something on the ground
player.y = terrain.getHeightAt(player.x, player.z);
```

`heights` is the key of an image in which brighter is higher, or rows of numbers from 0 to 1.

## A dungeon from a Tilemap

`addTilemapLayer` makes a box for each tile of a [Tilemap](../tilemaps.md) layer, or a flat plane if its height is 0. Use the Tilemap itself for collision.

```javascript
//  tilemap, layer, tileSize, height, y
world.addTilemapLayer(map, 'Floor', 1, 0, 0);
world.addTilemapLayer(map, 'Walls', 1, 2, 0);
```

## The camera

`world.camera` is a `Camera3D`.

```javascript
world.camera.setPosition(0, 2, 6);
world.camera.lookAt(0, 1, 0);

world.camera.moveForward(1);
world.camera.moveRight(0.5);

//  fov in degrees, near and far
world.camera.setPerspective(60, 0.1, 500);

//  Or an orthographic view, for an isometric look: its height in units, near and far
world.camera.setOrthographic(12, 0.1, 500);
```

`camera.project(x, y, z)` gives the pixel a point in the world is drawn at, to place a 2D label over a 3D thing.

### Camera controls

The world has three controls, and updates them itself. Use one at a time.

```javascript
//  Drag to turn around a point, wheel or pinch to zoom
world.createOrbitControl({ target: { x: 0, y: 1, z: 0 }, minPitch: 0, autoRotate: 0.1 });

//  W, A, S, D and the mouse
world.createFreeControl({ fly: false, speed: 4, pointerLock: true });

//  Stays behind a mesh, and glides after it
world.createFollowControl({ target: car, distance: 8, height: 3, lerp: 0.1 });
```

They know nothing of walls or the ground. After the free control moves the camera, put it back yourself in `update`, if it has gone where it shouldn't.

## Collision and physics

A World3D has no physics. For a game on a grid, use a Tilemap for collision. For hills, use `getHeightAt`. For shots, use `raycast`. For anything else, measure distances, or step a 3D physics library yourself and copy each body to its mesh with `mesh.setTransform(position, quaternion)`.

## Performance

- A mesh which doesn't change costs nothing each frame.
- There is one draw call for each geometry and texture image, however many meshes use them. Reuse geometry keys, share an atlas, and read `world.drawCalls`.
- Fewer segments are faster, and suit the style: `world.addSphere(x, y, z, radius, null, null, 8)`.
- For a very large level, `world.setCulling(120)` leaves out the parts the camera can't see, in cubes of that size. Use a cube the size of a large room, or more. Small cubes are slower than none.
- `world.remove(mesh)`, `world.removeAll()` and `mesh.destroy()` free things. Destroying the World3D frees everything in it.
- The world is a texture of a fixed size. Call `world.resize(width, height)` if the game is resized.

## Tutorials

There are 36 World3D tutorials, each with an example to run. Start with these:

- [Introducing World3D](https://phaser.io/tutorials/world3d/introducing-world3d): a first world, and how it fits in a Scene.
- [3D Primitives and Shapes](https://phaser.io/tutorials/world3d/shapes): a lit diorama from the seven built-in shapes.
- [Parent and Child Mesh Hierarchies](https://phaser.io/tutorials/world3d/parent-and-child-meshes): models built from parts which move together.
- [Lathe and Extrude Geometry](https://phaser.io/tutorials/world3d/lathe-and-extrude): props made from lists of 2D points.
- [Loading OBJ Models](https://phaser.io/tutorials/world3d/load-obj-model): parse an OBJ file, and show it with `createGeometry`.
- [Point Lights, Directional Light, and Fog](https://phaser.io/tutorials/world3d/lights-and-fog): light a world.
- [Free-Fly and Walk Controls](https://phaser.io/tutorials/world3d/free-control): move a camera with the keyboard and mouse.
- [3D Picking and Raycasting](https://phaser.io/tutorials/world3d/picking): find what the pointer is over.
- [Tilemap First-Person Dungeon](https://phaser.io/tutorials/world3d/tilemap-dungeon): a dungeon to walk around, from a Tilemap.
- [3D Rigid-Body Physics with Crashcat](https://phaser.io/tutorials/world3d/crashcat-physics): add a physics library.

The rest are in [the World3D tutorials](https://phaser.io/tutorials/world3d).
