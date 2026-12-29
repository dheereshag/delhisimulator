# Video

[Original](https://phaser.io/oss/docs/phaser/concepts/gameobjects/video) · [Guide](../../README.md)

This Game Object is capable of handling playback of a video file, video stream or media stream.

You can optionally 'preload' the video into the Phaser Video Cache:

```js
preload () {
  this.load.video('ripley', 'assets/aliens.mp4');
}

create () {
  this.add.video(400, 300, 'ripley');
}
```

You don't have to 'preload' the video. You can also play it directly from a URL:

```js
create () {
  this.add.video(400, 300).loadURL('assets/aliens.mp4');
}
```

To all intents and purposes, a video is a standard Game Object, just like a Sprite. And as such, you can do all the usual things to it, such as scaling, rotating, cropping, tinting, making interactive, giving a physics body, etc.

Transparent videos are also possible via the WebM file format. If the video file was encoded with an alpha channel, and the browser supports WebM playback (not all of them do), then it will render in-game with full transparency.

The HEVC (H.265) codec also supports transparent video, but only on some devices and browsers, and sometimes the alpha channel is ignored. Don't rely on it.

Playback is handled entirely via the Request Video Frame API, which is supported by most modern browsers. A polyfill is provided for older browsers.

**Autoplaying Videos**

Videos can only autoplay if the browser has been unlocked with an interaction, or satisfies the MEI settings. The policies that control autoplaying are vast and vary between browser. You can, and should, read more about it here: https://developer.mozilla.org/en-US/docs/Web/Media/Autoplay_guide

If your video doesn't contain any audio, then set the noAudio parameter to true when the video is loaded, and it will often allow the video to play immediately:

```js
preload () {
  this.load.video('pixar', 'nemo.mp4', true);
}
```

The 3rd parameter in the load call tells Phaser that the video doesn't contain any audio tracks. Video without audio can autoplay without requiring a user interaction. Video with audio cannot do this unless it satisfies the browsers MEI settings. See the MDN Autoplay Guide for further details.

Or:

```js
create () {
  this.add.video(400, 300).loadURL('assets/aliens.mp4', true);
}
```

You can set the noAudio parameter to true even if the video does contain audio. It will still allow the video to play immediately, but the audio will not start.

More details about video playback and the supported media formats can be found on MDN:

- https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement
- https://developer.mozilla.org/en-US/docs/Web/Media/Formats

## Load video

```javascript
this.load.video(key, url, noAudio);
```

- `url` : A URL, or an array of URLs of the same video in different formats.
- `noAudio` : `true` if the video has no audio track, so that it can autoplay. Default `false`.

Reference: [load video](../loader.md#video)

> **Note**
>
> **Cross-origin.** A browser doesn't let WebGL use a video from another domain, unless it was loaded with CORS. To load one, set the cross-origin value of the Loader before you load it, and serve the video from a server which allows it:
>
> ```javascript
> this.load.setCORS('anonymous');
> this.load.video(key, url);
> ```
>
> Or use `this.add.video(x, y).loadURL(urls, noAudio, 'anonymous')`.
>
> Without CORS, the Video stops, logs a warning, and emits its `VIDEO_ERROR` event.

## Add video object

### Reference video from Video Cache

```javascript
const video = this.add.video(x, y, key);
```

- `key` : Key of the Video this Game Object will play, as stored in the Video Cache.

### Load video from URL

1. Add video object

    ```javascript
    const video = this.add.video(x, y);
    ```

2. Play video from URL

    ```javascript
    video.loadURL(url);
    // video.loadURL(urls, noAudio, crossOrigin);
    ```

    - `noAudio` : Does the video have an audio track? If not you can enable auto-playing on it.
        - `false` : Has audio track. Default behavior.
    - `crossOrigin` : The value to use for the `crossOrigin` property in the video load request.
        - `undefined` : `crossorigin` will not be set in the request. Default behavior.
        - `'anonymous'`
        - `'use-credentials'`

### Load video from MediaStream

```javascript
video.loadMediaStream(stream);
// video.loadMediaStream(stream, noAudio, crossOrigin);
```

- `stream` : The MediaStream object.
- `noAudio` : Does the video have an audio track? If not you can enable auto-playing on it.
  - `false` : Has audio track. Default behavior.
- `crossOrigin` : The value to use for the `crossOrigin` property in the video load request.
  - `undefined` : `crossorigin` will not be set in the request. Default behavior.
  - `'anonymous'`
  - `'use-credentials'`

```javascript
navigator.mediaDevices.getUserMedia({ video: true, audio: false })
    .then((stream) => {
        video.loadMediaStream(stream, true);
        video.play();
    })
    .catch((err) => {

    })
```

- [navigator.mediaDevices.getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)

### Size

- Initial size : 256x256 (`video.setSize(256, 256)`)
- Size after the metadata of the video has loaded : The size of the video

## Play

```javascript
video.play();
// video.play(loop, markerIn, markerOut);
```

- `loop` : Should the video loop automatically when it reaches the end? If you leave it out, the Video keeps its current loop setting, which is `false` until you set it. Please note that not all browsers support _seamless_ video looping for all encoding formats.
- `markerIn`, `markerOut` : Optional in/out marker time, in seconds, for playback of a sequence of the video.

> **Note**
>
> A Video doesn't start by itself. Call `video.play()` to start it.

> **Note**
>
> A video with audio can't start playing until the user has interacted with the browser. Allow for this in the flow of your game. When the browser blocks playback, the Video emits its `VIDEO_LOCKED` event, and `VIDEO_UNLOCKED` once the user has interacted.

## Pause

- Pause

    ```javascript
    video.pause();
    ```

    or

    ```javascript
    video.setPaused();
    // video.setPaused(true);
    ```

- Resume

    ```javascript
    video.resume();
    ```

    or

    ```javascript
    video.setPaused(false);
    ```

## Stop

Stops the video playing and clears all internal event listeners.

```javascript
video.stop();
// video.stop(emitStopEvent);
```

- `emitStopEvent` : `false` to not emit the `VIDEO_STOP` event. Default `true`.

To pause a video and carry on later, use `video.pause()` instead.

`stop` doesn't abort a video which is still downloading. Destroy the Video for that. After `loadURL`, call `video.removeVideoElement()` to remove the video element when you are done with it but want to keep the Game Object.

## Is playing

- Is playing

    ```javascript
    const isPlaying = video.isPlaying();
    ```

- Is paused

    ```javascript
    const isPaused = video.isPaused();
    ```

## Playback time

- Get

    ```javascript
    const playbackTime = video.getCurrentTime();
    ```

    or

    ```javascript
    const t = video.getProgress(); // t: 0~1
    ```

- Set
  - Set to

    ```javascript
    video.setCurrentTime(playbackTime);  // time in seconds
    ```

    or

    ```javascript
    video.seekTo(t); // t: 0~1
    ```

    - Is seeking

        ```javascript
        const isSeeking = video.isSeeking;
        ```

  - Forward

    ```javascript
    video.setCurrentTime('+' + time);  // time in seconds
    // video.setCurrentTime('+2');
    ```

  - Backward

    ```javascript
    video.setCurrentTime('-' + time);  // time in seconds
    // video.setCurrentTime('-2');
    ```

## Playback rate

- Get

    ```javascript
    const rate = video.getPlaybackRate();
    ```

- Set

    ```javascript
    video.setPlaybackRate(rate);
    ```

## Duration

```javascript
const duration = video.getDuration();  // time in seconds
```

## Volume

- Get

    ```javascript
    const volume = video.getVolume();  // volume: 0~1
    ```

- Set

    ```javascript
    video.setVolume(volume);  // volume: 0~1
    ```

## Mute

- Get

    ```javascript
    const muted = video.isMuted();  // muted: true/false
    ```

- Set

    ```javascript
    video.setMute(muted);  // muted: true/false
    ```

## Loop

- Get

    ```javascript
    const loop = video.getLoop();  // loop: true/false
    ```

- Set

    ```javascript
    video.setLoop(loop);  // loop: true/false
    ```

## Video key

- Get

    ```javascript
    const key = video.getVideoKey();
    ```

- Change video key (video source)

    ```javascript
    video.changeSource(key);
    // video.changeSource(key, autoplay, loop, markerIn, markerOut);
    ```

  - `autoplay` : Should the video start playing immediately, once the swap is complete? Default `true`.
  - `loop` : Should the video loop automatically when it reaches the end? Default `false`. **Not all browsers support _seamless_ video looping for all encoding formats**.
  - `markerIn`, `markerOut` : Optional in/out marker time, in _seconds_, for playback of a sequence of the video.

## Marks

- Add mark

    ```javascript
    video.addMarker(key, markerIn, markerOut);
    ```

  - `key` : A unique name to give this marker.
  - `markerIn`, `markerOut` : The time, in seconds, representing the start/end of this marker.
- Play mark

    ```javascript
    video.playMarker(key, loop);
    ```

- Remove mark

    ```javascript
    video.removeMarker(key);
    ```

## Snapshot

A snapshot copies the current frame of the video to a Canvas Texture.

1. Take a snapshot

    ```javascript
    const canvasTexture = video.snapshot();
    // const canvasTexture = video.snapshot(width, height);
    ```

    or

    ```javascript
    const canvasTexture = video.snapshotArea(x, y, srcWidth, srcHeight);
    // const canvasTexture = video.snapshotArea(x, y, srcWidth, srcHeight, destWidth, destHeight);
    ```

    - `x`, `y` : The horizontal/vertical location of the top-left of the area to grab from.
    - `srcWidth`, `srcHeight` : The width/height of area to grab from the video.
    - `destWidth`, `destHeight` : The destination width/height of the grab, allowing you to resize it.
    - `canvasTexture` : Canvas texture object.
2. Save the snapshot texture to the Texture Manager, so that other Game Objects can use it

    ```javascript
    video.saveSnapshotTexture(key);

    this.add.image(x, y, key);
    ```

    - `key` : Texture key.

    Each new snapshot updates every Game Object which uses the texture.

    If another texture already has the key, it is removed from the Texture Manager and destroyed, and the snapshot texture takes the key. Pass `false` as the second argument, `overwrite`, to keep the other texture: the snapshot texture is then not saved, and a warning is logged.

    Destroying the Video removes its snapshot texture from the Texture Manager, unless you saved it. A saved one stays until you call `this.textures.remove(key)`.

## Save texture

Saves the texture of the video to the Texture Manager under the given key, so that other Game Objects can use it. The saved texture is automatically updated as the video plays. If you pause this video, or change its source, then the saved texture updates instantly.

```javascript
const ready = video.saveTexture(key);
// const ready = video.saveTexture(key, flipY, overwrite);
```

- `flipY` : Whether the texture is flipped vertically when it is uploaded in WebGL. Default `true`. Change it if the video is upside down when you use the texture as the input of a Shader.
- `overwrite` : If another texture already has the key, such as the one saved the last time the Scene ran, it is removed from the Texture Manager and destroyed, and this texture takes the key. Default `true`. Pass `false` to keep the other texture: this texture then doesn't take the key, a warning is logged, and `saveTexture` returns `false`.
- `ready` : `true` if the texture is available now. If `false`, wait for the `VIDEO_TEXTURE` event before you use it:

    ```javascript
    video.once(Phaser.GameObjects.Events.VIDEO_TEXTURE, () => {
        this.add.image(x, y, key);
    });
    ```

Destroying the Video removes its texture from the Texture Manager, unless you saved it. A saved texture stays, though it no longer updates, until you call `this.textures.remove(key)`.

## Events

Listen for an event on the Video itself. The constants are in `Phaser.GameObjects.Events`.

```javascript
video.on(Phaser.GameObjects.Events.VIDEO_COMPLETE, (video) => {

}, scope);
```

Every listener is given the Video as its first argument. Some have a second:

- `VIDEO_CREATED` (`'created'`) : Enough of the video has loaded for the browser to draw a frame, and the texture of the Video has been created. Arguments: `video, width, height`.
- `VIDEO_METADATA` (`'metadata'`) : The Video has the metadata of its source. Arguments: `video, event`.
- `VIDEO_TEXTURE` (`'textureready'`) : The Video has finished creating its texture, once it has enough data for its first frame. Arguments: `video, texture`.
- `VIDEO_PLAY` (`'play'`) : The Video begins playback. For a video which needs unlocking, this is when playback begins after the unlock.
- `VIDEO_PLAYING` (`'playing'`) : Playback has started, or started again after a pause or a wait for data.
- `VIDEO_LOCKED` (`'locked'`) : The browser stopped the Video from playing, until the user interacts with the page.
- `VIDEO_UNLOCKED` (`'unlocked'`) : A locked Video was unlocked by a user gesture.
- `VIDEO_LOOP` (`'loop'`) : A Video which is playing has looped.
- `VIDEO_COMPLETE` (`'complete'`) : The Video reached the end of its duration, or its `markerOut`.
- `VIDEO_SEEKING` (`'seeking'`) : The Video begins seeking to a new point in its timeline.
- `VIDEO_SEEKED` (`'seeked'`) : The Video has finished seeking.
- `VIDEO_STALLED` (`'stalled'`) : Playback has stalled, such as when the video is buffering. It follows the `stalled`, `suspend` and `waiting` DOM events. Arguments: `video, event`.
- `VIDEO_STOP` (`'stop'`) : The Video was stopped by a call to `video.stop()`.
- `VIDEO_ERROR` (`'error'`) : The source doesn't exist or is the wrong file type, or the video is from another domain and wasn't loaded with CORS. Arguments: `video, error`.
- `VIDEO_UNSUPPORTED` (`'unsupported'`) : The source isn't in a media format the browser supports. Arguments: `video, error`.

## Other properties

See [game object](../gameobjects.md)

## Create mask

`createBitmapMask` was removed in Phaser 4. To use a Video as a mask, pass it to the Mask filter of the object to be masked:

```javascript
sprite.enableFilters();

sprite.filters.external.addMask(video);
```

The Mask filter needs WebGL. See [mask](../display.md#masks)

## Shader effects

A Video can have filters, which replaced the `preFX` and `postFX` effects of Phaser 3:

```javascript
video.enableFilters();

video.filters.internal.addBlur();
```

Filters need WebGL. See [FX](../fx.md)

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
