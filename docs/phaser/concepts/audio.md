# Audio

[Original](https://phaser.io/oss/docs/phaser/concepts/audio) · [Guide](../README.md)

Web browsers can play audio in two different ways. The first is the Audio Tag. This is an HTML tag you can put on a web page, with UI controls to play and pause audio files. The second is the Web Audio API. This is a JavaScript API that lets you create and control audio directly from your code. It can do much more than the Audio Tag, and every modern browser has it.

Phaser has a built-in Sound Manager that plays audio files in your game. It uses the Web Audio API if the browser has it. If not, it falls back to the Audio Tag, which Phaser calls HTML5 Audio. You use the same API to play audio either way.

As with WebGL vs. Canvas, there are things that only Web Audio can do, such as panning a sound left and right, and positional audio, where a sound follows an object across the game world. It is also much better at playing lots of short sound effects in quick succession, such as gunshots or explosions. HTML5 Audio plays one copy of a sound at a time, unless you load more.

You can pick which audio system you'd like to use in the Game Configuration, or disable audio entirely. Not all games need audio, after all.

The Phaser Sound Manager is a global system. It belongs to the Game instance, and `this.sound` is the same object in every Scene. If you start to play a sound in one Scene, it won't stop just because you change to another Scene. This gives you a lot of control, but also means you need to stop looping sounds when you're done with them, or they'll keep playing.

```js
preload ()
{
    //  The first format the browser can play is loaded
    this.load.audio('coin', [ 'assets/coin.ogg', 'assets/coin.mp3' ]);
    this.load.audio('theme', [ 'assets/theme.ogg', 'assets/theme.m4a' ]);
}

create ()
{
    //  A sound effect: added, played, and destroyed when it completes
    this.sound.play('coin', { volume: 0.6 });

    //  Music, loops, or anything you control later
    this.music = this.sound.add('theme', { loop: true, volume: 0.5 });
    this.music.play();
}
```

## Autoplay

Browsers won't play sound until the user clicks, taps or presses a key on the page. You can check the Sound Manager's `locked` property for this.

Chrome gives a console warning if the game boots using Web Audio:

> The AudioContext was not allowed to start. It must be resumed (or created) after a user gesture on the page

That's normal. Phaser resumes the audio context on the first user gesture. If you don't need sound in your game, disable audio and you won't see this warning.

You can also create the game from a click/tap to avoid this problem.

Some browsers give a console error when playing a locked sound fails, and some don't.

- [Autoplay guide for media and Web Audio APIs](https://developer.mozilla.org/en-US/docs/Web/Media/Autoplay_guide)

## Configuration

### Web audio

Web Audio is the default. To reuse an `AudioContext` you already have, such as when a page makes a new game without reloading, pass it as `context`:

```js
const config = {
    // ....
    audio: {
        context: audioContext
    }
    // ....
};
const game = new Phaser.Game(config);
```

### Disable web audio

This makes Phaser use HTML5 Audio.

```js
const config = {
    // ....
    audio: {
        disableWebAudio: true
    }
    // ....
};
const game = new Phaser.Game(config);
```

### Disable all audio

```js
const config = {
    // ....
    audio: {
        noAudio: true
    }
    // ....
};
const game = new Phaser.Game(config);
```

With no audio, `this.load.audio` loads nothing, and every call to `this.sound` does nothing, so the rest of your code doesn't need to change.

## Loading audio files

See details in [Media container formats](https://developer.mozilla.org/en-US/docs/Web/Media/Formats/Containers) and [Web audio codec guide](https://developer.mozilla.org/en-US/docs/Web/Media/Formats/Audio_codecs). If you're publishing a game you should probably support at least [MP3](https://developer.mozilla.org/en-US/docs/Web/Media/Formats/Containers#mpegmpeg-2).

When loading audio, Phaser matches the media type (taken from the extension of the URL, or given by you) with the device's support for that type. Give an array of URLs and the first one the device can play is loaded. If there's no match, **nothing** is downloaded, Phaser logs a warning in the console, and creating or playing a sound with that key throws an error.

```js
this.load.audio(key, urls, config, xhrSettings);
```

- `key` : The key to use for this file, or a file configuration object, or array of them.
- `urls` : The absolute or relative URL to load the audio file from, or an array of them, one for each format.
  - A URL with no file extension can be given as an object: `{ type: 'ogg', url: 'sounds/theme' }`.
- `config` : An object with an `instances` property, for HTML5 Audio. It is how many copies of the sound can play at once, and defaults to 1.
- `xhrSettings` : An XHR Settings configuration object. Used in place of the Loader's default XHR Settings.

```js
this.load.audio('theme', [ 'assets/theme.ogg', 'assets/theme.mp3' ]);
this.load.audio('shot', 'assets/shot.mp3', { instances: 4 });
```

Web Audio decodes each file as it loads, which can take a while for long music.

### Decode audio

Decode audio data into a format ready for playback via Web Audio. The audio data can be a base64 encoded string, an audio media-type data uri, or an ArrayBuffer instance. The decoded audio is added to the audio cache under `key`. This is for Web Audio only.

```js
this.sound.decodeAudio(key, audioData);
```

- `audioData` : Audio data
  - A base64 encoded string
  - An audio media-type data uri
  - An ArrayBuffer instance

Or

```js
this.sound.decodeAudio(audioFiles);
```

- `audioFiles` : An array of `{key, data}`
  - `data` : Audio data
    - A base64 encoded string
    - An audio media-type data uri
    - An ArrayBuffer instance

Decoding takes time, so wait for one of the events below before you play the sound.

### Decoded events

- Finished decoding an audio data

  ```js
  this.sound.on(Phaser.Sound.Events.DECODED, (key) => {});
  ```

- Finished decoding all audio data

  ```js
  this.sound.once(Phaser.Sound.Events.DECODED_ALL, () => {});
  ```

## Unlock audio

Phaser unlocks the audio for you on the first input event, so you don't need to call `this.sound.unlock()` yourself.

- With Web Audio, the audio context starts suspended, and `this.sound.locked` is `true`. The first touch, mouse button or key press on the page resumes it, once, for the whole game. Sounds you played before then start when it resumes, all at once.
- With HTML5 Audio, on a touch device, the audio isn't loaded until a tap. Each tap loads the audio which is still locked, then runs the actions which were waiting for it, such as `play`. Audio loaded by a later Scene stays locked until the next tap, so load all of your audio before the first tap, in a preloader Scene. This was fixed in Phaser 4.3. In Phaser 4.0 to 4.2, HTML5 Audio never played on a touch device.

The Sound Manager emits the `UNLOCKED` event the first time it is unlocked. Use it to start the music of a title screen:

```js
if (this.sound.locked)
{
    this.sound.once(Phaser.Sound.Events.UNLOCKED, () =>
    {
        this.music.play();
    });
}
else
{
    this.music.play();
}
```

## Play sound

Sound instance will be destroyed when playback ends.

```js
this.sound.play(key);
```

or

```js
this.sound.play(key, config);
/*
const sound = this.sound.add(key);
sound.play(config);
*/
```

`this.sound.play` returns `true` if the sound started to play, not the sound itself. To pause, stop or change a sound later, [create a sound instance](#create-sound-instance).

Don't use it for a looping sound. The sound is only destroyed when it completes, and a loop never does.

## Position of the Spatial Audio listener

A sound which has a `source` in its [configuration](#sound-instance-configuration) is placed in space, and is heard from the position of the listener. It gets quieter as it moves away from the listener, and pans to the side it is on.

Sets the `x` and `y` position of the Spatial Audio listener on this Web Audio context.

```js
this.sound.setListenerPosition(x, y);
```

- `x`, `y` : The x/y position of the Spatial Audio listener. If you leave them out, it is the center of the game canvas.

The listener starts at 0, 0, in `this.sound.listenerPosition`. In a game which scrolls, set it to the position of the player on each update:

```js
create ()
{
    this.player = this.add.sprite(100, 300, 'player');

    const enemy = this.add.sprite(900, 300, 'enemy');

    const roar = this.sound.add('roar', {
        loop: true,
        source: {
            refDistance: 100,
            follow: enemy
        }
    });

    roar.play();
}

update ()
{
    this.sound.setListenerPosition(this.player.x, this.player.y);
}
```

The default `refDistance` is 1, and positions are in pixels, so a sound fades out within a few pixels unless you raise it.

> **Note**
>
> Web audio only

Only a sound with a `source` is affected by the listener. Before Phaser 4.3, every sound was, so moving the listener away from 0, 0 made music and other sounds quieter.

## Sound instance

### Create sound instance

Adds a new sound into the sound manager.

```js
const music = this.sound.add(key);
```

```js
const music = this.sound.add(key, config);
```

- `config` : An optional config object containing default sound settings.

It throws an error if no audio with that key is in the cache, so load it first.

A sound doesn't belong to a Scene. A looping sound keeps playing after its Scene stops, and if the Scene starts again it adds a second copy. To keep music playing across Scenes, reuse the sound which is already there:

```js
create ()
{
    let music = this.sound.get('theme');

    if (!music)
    {
        music = this.sound.add('theme', { loop: true, volume: 0.5 });
    }

    if (!music.isPlaying)
    {
        music.play();
    }
}
```

To stop a sound with its Scene, stop it when the Scene shuts down:

```js
this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
{
    music.stop();
});
```

When you are done with a sound, call `music.destroy()`. Don't use the sound after that.

#### Sound instance configuration

```js
{
    mute: false,
    volume: 1,
    rate: 1,
    detune: 0,
    seek: 0,
    loop: false,
    delay: 0,
    pan: 0,

    // source of the spatial sound
    source: {
        x: 0,
        y: 0,
        z: 0,
        panningModel: 'equalpower',
        distanceModel: 'inverse',
        orientationX: 0,
        orientationY: 0,
        orientationZ: -1,
        refDistance: 1,
        maxDistance: 10000,
        rolloffFactor: 1,
        coneInnerAngle: 360,
        coneOuterAngle: 0,
        coneOuterGain: 0,
        follow: undefined
    }
}
```

- `volume` : A value between 0 and 1.
- `rate` : The speed of playback. 1 is normal speed.
- `detune` : Detuning of the sound, in [cents](https://en.wikipedia.org/wiki/Cent_%28music%29).
- `seek` : The position to start playback from, in seconds.
- `delay` : The time to wait before the sound starts, in seconds, not milliseconds.
- `pan` : A value between -1 (left) and 1 (right). Web Audio only.
- `source` : Source of the spatial sound. Web Audio only. Leave it out for a sound which is not placed in space.
  - `x`, `y` : The horizontal/vertical position of the audio in a right-hand Cartesian coordinate system.
  - `z` : Represents the longitudinal (back and forth) position of the audio in a right-hand Cartesian coordinate system.
  - `panningModel` : An enumerated value determining which spatialization algorithm to use to position the audio in 3D space.
    - `'equalpower'`
    - `'HRTF'`
  - `distanceModel` : Which algorithm reduces the volume of the audio as it moves away from the listener.
    - `'inverse'`
    - `'linear'`
    - `'exponential'`
  - `orientationX`, `orientationY` : The horizontal/vertical position of the audio source's vector in a right-hand Cartesian coordinate system.
  - `orientationZ` : Represents the longitudinal (back and forth) position of the audio source's vector in a right-hand Cartesian coordinate system.
  - `refDistance` : A double value representing the reference distance for reducing volume as the audio source moves further from the listener. For distances greater than this the volume will be reduced based on `rolloffFactor` and `distanceModel`.
  - `maxDistance` : The maximum distance between the audio source and the listener, after which the volume is not reduced any further.
  - `rolloffFactor` : A double value describing how quickly the volume is reduced as the source moves away from the listener. This value is used by all distance models.
  - `coneInnerAngle` : The angle, in degrees, of a cone inside of which there will be no volume reduction.
  - `coneOuterAngle` : The angle, in degrees, of a cone outside of which the volume will be reduced by a constant value, defined by the `coneOuterGain` property.
  - `coneOuterGain` : The amount of volume reduction outside the cone defined by the `coneOuterAngle` attribute. Its default value is `0`, meaning that no sound can be heard. A value between `0` and `1`.
  - `follow` : Set this Sound object to automatically track the position of this object. Can be a Phaser Game Object, a Vector2, a Vector3 or anything with public `x` and `y` properties. With `follow`, the `x`, `y` and `z` of the `source` are not used. Since Phaser 4.3 the sound follows the `z` of the object too, if it has one, and a Game Object always does.

### Play sound instance

- Start playing

  ```js
  music.play();
  ```

  If the sound is already playing, it starts again from the beginning.

- Start playing with configuration

  ```js
  music.play(config);
  ```

  - [config](#sound-instance-configuration)
- Stop

  ```js
  music.stop();
  ```

- Pause

  ```js
  music.pause();
  ```

- Resume

  ```js
  music.resume();
  ```

`play`, `stop`, `pause` and `resume` return `true` if they did something, and `false` if they did not, such as when you pause a sound which is not playing.

### Methods

#### Mute

- Set

  ```js
  music.setMute(mute); // mute: true/false
  // music.mute = mute;
  ```

- Get

  ```js
  const mute = music.mute;
  ```

#### Volume

- Set

  ```js
  music.setVolume(volume); // volume: 0 to 1
  // music.volume = volume;
  ```

- Get

  ```js
  const volume = music.volume;
  ```

#### Detune

Detunes the sound, in [cents](https://en.wikipedia.org/wiki/Cent_%28music%29). The range of the value is -1200 to 1200. 100 cents is one semitone.

- Set

  ```js
  music.setDetune(detune); // detune: -1200 to 1200
  // music.detune = detune;
  ```

- Get

  ```js
  const detune = music.detune;
  ```

#### Playback rate

- Set

  ```js
  music.setRate(rate); // rate: 1.0(normal speed), 0.5(half speed), 2.0(double speed)
  // music.rate = rate;
  ```

- Get

  ```js
  const rate = music.rate;
  ```

#### Seek to

- Seek to

  ```js
  music.setSeek(time); // time: playback time, in seconds
  // music.seek = time;
  ```

  This only works while the sound is playing or paused. To start a sound part of the way in, use `music.play({ seek: 5 })`.

- Get current playback time

  ```js
  const time = music.seek; // return 0 when playback ends
  ```

#### Loop

- Set

  ```js
  music.setLoop(loop); // loop: true/false
  // music.loop = loop;
  ```

- Get

  ```js
  const loop = music.loop;
  ```

#### Pan

Moves the sound between the left and right speakers. Web Audio only.

- Set

  ```js
  music.setPan(pan); // pan: -1 (left) to 1 (right)
  // music.pan = pan;
  ```

- Get

  ```js
  const pan = music.pan;
  ```

#### Position

The position of a sound which has a `source`, and doesn't `follow` an object. Web Audio only.

```js
music.x = x;
music.y = y;
```

### Properties

- Duration : duration of this sound, or of the marker it is playing, in seconds

  ```js
  const duration = music.duration;
  ```

- Total duration : duration of the whole sound, in seconds

  ```js
  const totalDuration = music.totalDuration;
  ```

- Is playing

  ```js
  const isPlaying = music.isPlaying;
  ```

- Is paused

  ```js
  const isPaused = music.isPaused;
  ```

- Asset key

  ```js
  const key = music.key;
  ```

### Events

The names of the events are in `Phaser.Sound.Events`.

- Start playing

  ```js
  music.once(Phaser.Sound.Events.PLAY, (music) => {});
  ```

- Playback end. A looping sound never completes.

  ```js
  music.once(Phaser.Sound.Events.COMPLETE, (music) => {});
  ```

- Looping. Emitted each time the sound loops.

  ```js
  music.on(Phaser.Sound.Events.LOOPED, (music) => {});
  ```

- Pause

  ```js
  music.once(Phaser.Sound.Events.PAUSE, (music) => {});
  ```

- Resume

  ```js
  music.once(Phaser.Sound.Events.RESUME, (music) => {});
  ```

- Stop

  ```js
  music.once(Phaser.Sound.Events.STOP, (music) => {});
  ```

- Set mute

  ```js
  music.once(Phaser.Sound.Events.MUTE, (music, mute) => {});
  ```

- Set volume

  ```js
  music.once(Phaser.Sound.Events.VOLUME, (music, volume) => {});
  ```

- Set detune

  ```js
  music.once(Phaser.Sound.Events.DETUNE, (music, detune) => {});
  ```

- Set play-rate

  ```js
  music.once(Phaser.Sound.Events.RATE, (music, rate) => {});
  ```

- Seek to

  ```js
  music.once(Phaser.Sound.Events.SEEK, (music, time) => {});
  ```

- Set loop

  ```js
  music.once(Phaser.Sound.Events.LOOP, (music, loop) => {});
  ```

- Set pan

  ```js
  music.once(Phaser.Sound.Events.PAN, (music, pan) => {});
  ```

- Destroyed

  ```js
  music.once(Phaser.Sound.Events.DESTROY, (music) => {});
  ```

## Play marked sound

A marker is a named part of a sound. Sound instance will be destroyed when playback ends.

```js
this.sound.play(key, marker);
```

- `marker` : Marked section of a sound represented by name, and optionally start time, duration, and config object.

```js
this.sound.play('track', { name: 'intro', start: 0, duration: 4 });
```

### Marker

```js
{
    name: '',
    start: 0,
    duration: music.duration,
    config: {
        mute: false,
        volume: 1,
        rate: 1,
        detune: 0,
        seek: 0,
        loop: false,
        delay: 0,
        pan: 0
    }
}
```

- `start` : Where the marker starts in the sound, in seconds.
- `duration` : The length of the marker, in seconds. If you leave it out, the marker runs to the end of the sound.

## Markers in sound instance

### Add marker

```js
music.addMarker(marker);
```

[Marker](#marker)

It returns `false`, and adds nothing, if the sound already has a marker with that name. Change a marker with `music.updateMarker(marker)`, and remove one with `music.removeMarker(markerName)`.

### Play marked sound

```js
music.play(markerName);
```

```js
music.play(markerName, config);
```

[config](#sound-instance-configuration)

Markers can split one piece of music into an intro and a loop:

```js
const track = this.sound.add('track');

track.addMarker({ name: 'intro', start: 0, duration: 4 });
track.addMarker({ name: 'loop', start: 4, duration: 16, config: { loop: true } });

track.play('intro');

track.once(Phaser.Sound.Events.COMPLETE, () =>
{
    track.play('loop');
});
```

## Audio sprite

An audio sprite is one audio file which holds many sounds, and a JSON file which says where each of them starts and ends. The JSON is in the format of the [audiosprite](https://github.com/tonistiigi/audiosprite) tool.

### Load audio sprite

```js
this.load.audioSprite(key, jsonURL, audioURL, audioConfig);
```

- `jsonURL` : The URL of the JSON file.
- `audioURL` : The URL of the audio file, or an array of them, one for each format. If you leave it out, the `resources` of the JSON file are used.

```js
this.load.audioSprite('sfx', 'assets/sfx.json', [ 'assets/sfx.ogg', 'assets/sfx.mp3' ]);
```

See [loader](loader.md#audio-sprite)

Format of the JSON file

```js
{
    resources: urls, // an array of audio files
    spritemap: {
        markerName0: {
            start: 0,
            end: 0,
            loop: false
        },
        markerName1: {
            start: 0,
            end: 0,
            loop: false
        }
        // ...
    }
}
```

`start` and `end` are in seconds.

### Play sound

Create a sound instance then play the marked section, this sound instance will be destroyed when playback ends.

```js
this.sound.playAudioSprite(key, markerName, config);
```

[config](#sound-instance-configuration)

### Sound instance

Create a sound instance with markers.

```js
const music = this.sound.addAudioSprite(key, config);
```

[config](#sound-instance-configuration)

### Play sound instance

```js
music.play(markerName);
```

```js
music.play(markerName, config);
```

[config](#sound-instance-configuration)

## Sound manager

The global values and those of each sound combine. The playback rate of a sound is its own `rate` times that of the Sound Manager, and both detune values are applied.

### Mute

- Set

  ```js
  this.sound.setMute(mute); // mute: true/false
  // this.sound.mute = mute;
  ```

- Get

  ```js
  const mute = this.sound.mute;
  ```

### Volume

- Set

  ```js
  this.sound.setVolume(volume); // volume: 0 to 1
  // this.sound.volume = volume;
  ```

- Get

  ```js
  const volume = this.sound.volume;
  ```

### Detune

Sets the detuning of all sounds, in [cents](https://en.wikipedia.org/wiki/Cent_%28music%29).

- Set

  ```js
  this.sound.setDetune(detune); // detune: -1200 to 1200
  // this.sound.detune = detune;
  ```

- Get

  ```js
  const detune = this.sound.detune;
  ```

### Playback rate

- Set

  ```js
  this.sound.setRate(rate); // rate: 1.0(normal speed), 0.5(half speed), 2.0(double speed)
  // this.sound.rate = rate;
  ```

- Get

  ```js
  const rate = this.sound.rate;
  ```

### Get music instance

- Get first by key

  ```js
  const music = this.sound.get(key); // music instance, or null
  ```

- Get all by key

  ```js
  const musicArray = this.sound.getAll(key); // an array, empty if there are none
  ```

- Get all

  ```js
  const musicArray = this.sound.getAll();
  ```

- Get all playing

  ```js
  const musicArray = this.sound.getAllPlaying();
  ```

- Is a sound with this key playing

  ```js
  const isPlaying = this.sound.isPlaying(key);
  ```

### Remove music instance

- Remove a sound instance, and destroy it

  ```js
  const removed = this.sound.remove(music); // true if it was removed
  ```

- Remove by key

  ```js
  const removed = this.sound.removeByKey(key);
  ```

  - `removed` : The number of matching sound objects that were removed.
- Remove all

  ```js
  this.sound.removeAll();
  ```

### Stop music instance

- Stop by key

  ```js
  const stopped = this.sound.stopByKey(key);
  ```

  - `stopped` : How many sounds were stopped.
- Stop all

  ```js
  this.sound.stopAll();
  ```

### Pause and resume all

```js
this.sound.pauseAll();
this.sound.resumeAll();
```

By default the Sound Manager pauses every sound when the game loses focus, such as when the player changes to another tab, and resumes them when it comes back. Set `this.sound.pauseOnBlur` to `false` to keep them playing.

### Sound manager events

The Sound Manager emits its own events. Their constants have a different name to their string: `GLOBAL_MUTE` is `'mute'`, not `'globalmute'`, so use the constants.

```js
this.sound.on(Phaser.Sound.Events.GLOBAL_MUTE, (soundManager, mute) => {});
this.sound.on(Phaser.Sound.Events.GLOBAL_VOLUME, (soundManager, volume) => {});
this.sound.on(Phaser.Sound.Events.GLOBAL_RATE, (soundManager, rate) => {});
this.sound.on(Phaser.Sound.Events.GLOBAL_DETUNE, (soundManager, detune) => {});
this.sound.on(Phaser.Sound.Events.PAUSE_ALL, (soundManager) => {});
this.sound.on(Phaser.Sound.Events.RESUME_ALL, (soundManager) => {});
this.sound.on(Phaser.Sound.Events.STOP_ALL, (soundManager) => {});
this.sound.on(Phaser.Sound.Events.UNLOCKED, (soundManager) => {});
```

The Sound Manager outlives every Scene, so remove your listeners from it when the Scene shuts down:

```js
create ()
{
    this.sound.on(Phaser.Sound.Events.GLOBAL_MUTE, this.updateMuteIcon, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    {
        this.sound.off(Phaser.Sound.Events.GLOBAL_MUTE, this.updateMuteIcon, this);
    });
}
```

## Analyser

Web Audio API has the ability to extract frequency, waveform, and other data from your audio source, which can then be used to create [visualizations](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Visualizations_with_Web_Audio_API). This needs Web Audio: with HTML5 Audio, `this.sound.context` is not there.

1. Create analyser node

   ```js
   const analyser = this.sound.context.createAnalyser();
   ```

2. Configure analyser node

   ```js
   analyser.smoothingTimeConstant = 1;
   analyser.fftSize = 8192;
   analyser.minDecibels = -90;
   analyser.maxDecibels = -10;
   ```

   - `smoothingTimeConstant` : Averaging constant with the last analysis frame.
     - `0`(no time averaging) ~ `1`. Default value is `0.8`.
   - `fftSize` : Window size.
     - `32`, `64`, `128`, `256`, `512`, `1024`, `2048`, `4096`, `8192`, `16384`, and `32768`. Defaults to `2048`.
   - `minDecibels` : Minimum _decibel_ value for scaling the FFT analysis data.
     - `0` dB is the loudest possible sound, `-10` dB is a 10th of that, etc. The default value is `-100` dB
   - `maxDecibels` : Maximum _decibel_ value for scaling the FFT analysis data.
     - The default value is `-30` dB.
3. Set source of analyser node
   - Global volume node -> analyser node

     ```js
     this.sound.masterVolumeNode.connect(analyser);
     ```

   - A sound instance -> analyser node

     ```js
     music.volumeNode.connect(analyser);
     ```

   These nodes are already connected to the output, so don't connect the analyser to `this.sound.context.destination`, or the sound will be played twice.

4. Create output data array

   ```js
   const dataArrayLength = analyser.frequencyBinCount;
   const dataArray = new Uint8Array(dataArrayLength);
   ```

5. Get output data

   ```js
   analyser.getByteTimeDomainData(dataArray);
   ```

   - Retrieve output data

     ```js
     for (let i = 0; i < dataArrayLength; i++) {
       const data = dataArray[i];
     }
     ```

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
- [samme](https://github.com/samme)
