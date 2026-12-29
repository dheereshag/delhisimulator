# Path Follower

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/path-follower) · [Guide](../../README.md)

A PathFollower is a Sprite which moves itself along a Path. Give it a Path, tell it how long the trip takes, and it places itself on the Path each frame. It can turn to face the way it is going, go there and back, repeat, and start part way along.

Use one for an enemy on a patrol route, a wave of ships flying an attack pattern, a platform on a track, or a character walking through a cutscene. It is a Sprite, so it has animations, tint, alpha, scale and everything else a [Sprite](sprite.md) has.

See [curves and paths](../curves.md) for how to build a Path.

## Add a path follower

```javascript
const path = this.add.path(100, 100).lineTo(900, 100).lineTo(900, 600);

const follower = this.add.follower(path, x, y, key);
// const follower = this.add.follower(path, x, y, key, frame);
```

- `path` : The Path to follow.
- `x`, `y` : The position of the follower. See [Position on the path](#position-on-the-path).
- `key`, `frame` : The texture, as for a Sprite.

The follower doesn't move until you call `startFollow`.

## Custom class

```javascript
class Enemy extends Phaser.GameObjects.PathFollower {
    constructor(scene, path, x, y, texture, frame) {
        super(scene, path, x, y, texture, frame);
        // ...
        scene.add.existing(this);
    }
    // ...

    // preUpdate(time, delta) {
    //     super.preUpdate(time, delta);
    // }
}
```

A follower moves in its `preUpdate`, so it has to be in the Scene, and a `preUpdate` of your own has to call `super.preUpdate(time, delta)`.

## Start following

Pass the time the whole Path takes, in milliseconds:

```javascript
follower.startFollow(4000);
```

Or pass a config:

```javascript
follower.startFollow({
    duration: 4000,
    from: 0,
    to: 1,
    startAt: 0,
    positionOnPath: false,
    rotateToPath: false,
    rotationOffset: 0,

    // ease: 'Linear',
    // delay: 0,
    // repeat: 0,
    // yoyo: false,
    // onComplete: () => {}
});
```

- `duration` : The time to go from `from` to `to`, in milliseconds. The default is 1000.
- `from`, `to` : The part of the Path to follow. 0 is its start and 1 is its end.
- `startAt` : Where to start, from 0 to 1 through the trip. You can also pass this as the second argument: `follower.startFollow(config, 0.5)`.
- `positionOnPath` : Set to `true` to move the follower onto the Path. See [Position on the path](#position-on-the-path).
- `rotateToPath` : Set to `true` to turn the follower to face the way it is moving.
- `rotationOffset` : An angle in degrees to add to that rotation.

Following is run by a number tween, and the config is passed on to it. So any tween property works here: `ease`, `delay`, `repeat`, `yoyo`, `repeatDelay`, `hold`, and callbacks such as `onComplete` and `onUpdate`. See [tweens](../tweens.md).

```javascript
follower.startFollow({
    duration: 6000,
    ease: 'Sine.easeInOut',
    yoyo: true,
    repeat: -1,
    rotateToPath: true
});
```

- A callback gets the tween as its first argument, not the follower.
- Use an ease which stays between 0 and 1. `Back` and `Elastic` go past the ends of the Path, where there is no point to move to.
- If you set `startAt`, the follower uses `onStart` to jump there, and then calls an `onStart` callback of your own.
- `startFollow` copies the config object you pass, and doesn't change it, so followers which start at different places can share one.

## Position on the path

The follower keeps the distance it had from the start of the Path when `startFollow` was called. A follower made at the start point runs along the Path. A follower made 50 pixels below the start point follows the same route, 50 pixels below it. So one Path can carry a formation:

```javascript
const path = this.add.path(100, 100).splineTo([ 300, 200, 500, 100, 700, 300 ]);

for (let i = 0; i < 5; i++)
{
    const ship = this.add.follower(path, 100, 100 + i * 40, 'ship');

    ship.startFollow({ duration: 5000, yoyo: true, repeat: -1 });
}
```

Set `positionOnPath` to move the follower to the start point first. Then the position you made it at doesn't matter:

```javascript
const enemy = this.add.follower(path, 0, 0, 'enemy');

enemy.startFollow({ duration: 5000, positionOnPath: true });
```

`pathVector` is a Vector2 which holds the position the follower was last given. `pathOffset` is a Vector2 which holds its distance from the Path. Both are `null` until `startFollow` is called.

## Rotate to the path

```javascript
follower.startFollow({
    duration: 4000,
    rotateToPath: true,
    rotationOffset: 90
});
```

The follower is turned so that the right of its texture points the way it is moving. If your picture faces up, set `rotationOffset` to 90.

You can change this while it is following:

```javascript
follower.setRotateToPath(true, 90);    // value, offset in degrees

const rotates = follower.rotateToPath;
const offset = follower.pathRotationOffset;
```

## Pause, resume and stop

```javascript
follower.pauseFollow();
follower.resumeFollow();
follower.stopFollow();
```

`isFollowing` returns `true` while the follower is moving. It is `false` when it is paused, stopped or finished.

```javascript
if (follower.isFollowing())
{
    follower.pauseFollow();
}
else
{
    follower.resumeFollow();
}
```

## When it reaches the end

Use `onComplete`. On the update after it finishes, the follower is placed once where its tween ended: the `to` point of the Path, or the `from` point if it yoyos. After that it is left where it is, so you can move it. That placement would undo a position set in `onComplete` itself, so to move it there, stop its tween and clear it first:

```javascript
follower.startFollow({
    duration: 4000,
    onComplete: () =>
    {
        follower.pathTween.stop();
        follower.pathTween = null;

        follower.setPosition(100, 500);
    }
});
```

## Change path

`setPath` gives the follower another Path. If the follower has been started before, it starts following the new Path at once, with the config it last used.

```javascript
follower.setPath(path2);
```

Or pass a new config, or a duration:

```javascript
follower.setPath(path2, { duration: 2000, positionOnPath: true });
```

The Path it is on is `follower.path`.

## The tween

`pathTween` is the tween which moves the follower. It is `null` until `startFollow` is called. Use it to read how far along the follower is, or to change its speed:

```javascript
const t = follower.pathTween.getValue();    // From 0 to 1 along the Path

follower.pathTween.setTimeScale(2);          // Twice as fast
```

`pathConfig` is the config it was started with.

## Destroy

Destroying a follower removes its tween from the Tween Manager and destroys it, so a follow which repeats forever ends with it:

```javascript
follower.destroy();
```

## Follow a path with another Game Object

Only a PathFollower follows a Path by itself. To move a Text, a Container or any other Game Object along one, tween a number from 0 to 1 and read the point from the Path:

```javascript
const path = this.add.path(100, 100).lineTo(900, 100);
const point = new Phaser.Math.Vector2();
const label = this.add.text(0, 0, 'Hello');

this.tweens.addCounter({
    from: 0,
    to: 1,
    duration: 3000,
    onUpdate: (tween) =>
    {
        path.getPoint(tween.getValue(), point);

        label.setPosition(point.x, point.y);
    }
});
```
