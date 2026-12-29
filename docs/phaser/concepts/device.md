# Device

[Original](https://phaser.io/oss/docs/phaser/concepts/device) · [Guide](../README.md)

The Device object holds what Phaser found out about the browser and the device when the game started: the operating system, the browser, the input it has, and the audio and video formats it can play. Reach it with `this.sys.game.device` in a Scene, or `game.device`.

```js
class Level extends Phaser.Scene
{
    create ()
    {
        const device = this.sys.game.device;

        if (!device.os.desktop)
        {
            this.createTouchButtons();
        }
    }

    createTouchButtons ()
    {
        // Add the on-screen controls here
    }
}
```

The operating system and browser are worked out from the user agent string of the browser, so treat them as a best guess. The values are set once and don't change while the game runs.

## OS

- Platform

    ```js
    this.sys.game.device.os.android      // Is running on android?
    this.sys.game.device.os.chromeOS     // Is running on chromeOS?
    this.sys.game.device.os.cordova      // Is the game running under Apache Cordova?
    this.sys.game.device.os.crosswalk    // Is the game running under the Intel Crosswalk XDK?
    this.sys.game.device.os.desktop      // Is running on a desktop?
    this.sys.game.device.os.ejecta       // Is the game running under Ejecta?
    this.sys.game.device.os.electron     // Is the game running under GitHub Electron?
    this.sys.game.device.os.iOS          // Is running on iOS?
    this.sys.game.device.os.iPad         // Is running on iPad?
    this.sys.game.device.os.iPhone       // Is running on iPhone?
    this.sys.game.device.os.kindle       // Is running on an Amazon Kindle?
    this.sys.game.device.os.linux        // Is running on linux?
    this.sys.game.device.os.macOS        // Is running on macOS?
    this.sys.game.device.os.node         // Is the game running under Node.js?
    this.sys.game.device.os.nodeWebkit   // Is the game running under Node-Webkit?
    this.sys.game.device.os.webApp       // Set to true if running as a WebApp, i.e. within a WebView
    this.sys.game.device.os.windows      // Is running on windows?
    this.sys.game.device.os.windowsPhone // Is running on a Windows Phone?
    ```

    `desktop` is `true` on Windows, macOS, Linux and chromeOS. An iPad which says it is a Mac is found by its touch screen, and is set as `iOS` and `iPad`.

- Major version number of ios

    ```js
    const version = this.sys.game.device.os.iOSVersion;
    ```

- Pixel-ratio of the host device

    ```js
    const pixelRatio = this.sys.game.device.os.pixelRatio;
    ```

## Browser

- Platform

    ```js
    this.sys.game.device.browser.chrome       // Is running in Chrome?
    this.sys.game.device.browser.edge         // Is running in Microsoft Edge browser?
    this.sys.game.device.browser.firefox      // Is running in Firefox?
    this.sys.game.device.browser.ie           // Is running in Internet Explorer 11 or less (not Edge)?
    this.sys.game.device.browser.mobileSafari // Is running in Mobile Safari?
    this.sys.game.device.browser.opera        // Is running in Opera?
    this.sys.game.device.browser.safari       // Is running in Safari?
    this.sys.game.device.browser.silk         // Is running in the Silk browser (as used on the Amazon Kindle)?
    this.sys.game.device.browser.trident      // Is running a Trident version of Internet Explorer (IE11 or earlier)?
    ```

- Version

    ```js
    const chromeVersion = this.sys.game.device.browser.chromeVersion;
    const firefoxVersion = this.sys.game.device.browser.firefoxVersion;
    const ieVersion = this.sys.game.device.browser.ieVersion;
    const safariVersion = this.sys.game.device.browser.safariVersion;
    const tridentVersion = this.sys.game.device.browser.tridentVersion;
    ```

- Does the browser appear to support ES2019

    ```js
    const es2019 = this.sys.game.device.browser.es2019;
    ```

## Input

```js
const touch = this.sys.game.device.input.touch;           // Is touch input supported?
const gamepads = this.sys.game.device.input.gamepads;     // Is the Gamepad API available?
const mspointer = this.sys.game.device.input.mspointer;   // Is the Microsoft Pointer API available?
const wheelEvent = this.sys.game.device.input.wheelEvent; // 'wheel', 'mousewheel', 'DOMMouseScroll' or null
```

`touch` is also `true` on a laptop with a touch screen, so don't use it alone to tell a phone from a desktop.

## Features

```js
const canvas = this.sys.game.device.features.canvas;                       // Is the Canvas API available?
const canvasBitBltShift = this.sys.game.device.features.canvasBitBltShift; // Can a canvas copy a region onto itself? null if not known
const file = this.sys.game.device.features.file;                           // Are the File, FileReader, FileList and Blob APIs available?
const fileSystem = this.sys.game.device.features.fileSystem;               // Is the FileSystem API available?
const getUserMedia = this.sys.game.device.features.getUserMedia;           // Is the getUserMedia API available?
const littleEndian = this.sys.game.device.features.littleEndian;           // Does the device use little-endian byte order?
const localStorage = this.sys.game.device.features.localStorage;           // Is localStorage available?
const pointerLock = this.sys.game.device.features.pointerLock;             // Is the Pointer Lock API available?
const stableSort = this.sys.game.device.features.stableSort;               // Is Array.sort stable in this browser?
const support32bit = this.sys.game.device.features.support32bit;           // Can canvas image data be read and written as 32-bit values?
const vibration = this.sys.game.device.features.vibration;                 // Is the Vibration API available?
const webGL = this.sys.game.device.features.webGL;                         // Is WebGL available?
const worker = this.sys.game.device.features.worker;                       // Are Web Workers available?
```

For example, only save to local storage if the browser has it:

```js
if (this.sys.game.device.features.localStorage)
{
    localStorage.setItem('highscore', String(this.score));
}
```

## Fullscreen

```js
const available = this.sys.game.device.fullscreen.available; // Does the browser support the Fullscreen API?
const keyboard = this.sys.game.device.fullscreen.keyboard;   // Can the keyboard be used in fullscreen mode?
const active = this.sys.game.device.fullscreen.active;       // Is the browser in fullscreen mode now?
const request = this.sys.game.device.fullscreen.request;     // The name of the browser method which enters fullscreen
const cancel = this.sys.game.device.fullscreen.cancel;       // The name of the browser method which leaves fullscreen
```

The [Scale Manager](scale-manager.md#full-screen) uses these. It has the same object as `this.scale.fullscreen`.

## Canvas features

```js
const supportInverseAlpha = this.sys.game.device.canvasFeatures.supportInverseAlpha;   // Does the canvas support inverted alpha?
const supportNewBlendModes = this.sys.game.device.canvasFeatures.supportNewBlendModes; // Does the canvas support the newer blend modes, such as multiply?
```

## Audio

```js
const flac = this.sys.game.device.audio.flac;
const aac = this.sys.game.device.audio.aac;
const dolby = this.sys.game.device.audio.dolby;
const m4a = this.sys.game.device.audio.m4a;
const mp3 = this.sys.game.device.audio.mp3;
const ogg = this.sys.game.device.audio.ogg;
const opus = this.sys.game.device.audio.opus;
const wav = this.sys.game.device.audio.wav;
const webm = this.sys.game.device.audio.webm;
const webAudio = this.sys.game.device.audio.webAudio;   // Does this device have the Web Audio API?
const audioData = this.sys.game.device.audio.audioData; // Can this device play HTML Audio tags?
```

## Video

```js
const h264Video = this.sys.game.device.video.h264;  // Can this device play h264 mp4 video files?
const hlsVideo = this.sys.game.device.video.hls;    // Can this device play hls video files?
const movVideo = this.sys.game.device.video.mov;    // Can this device play mov video files?
const mp4Video = this.sys.game.device.video.mp4;    // Can this device play h264 mp4 video files?
const m4vVideo = this.sys.game.device.video.m4v;    // Can this device play m4v (typically mp4) video files?
const oggVideo = this.sys.game.device.video.ogg;    // Can this device play ogg video files?
const vp9Video = this.sys.game.device.video.vp9;    // Can this device play vp9 video files?
const webmVideo = this.sys.game.device.video.webm;  // Can this device play webm video files?
```

`getVideoURL` takes a URL, or an array of URLs, and returns the first which the browser can play, as an object with `url` and `type` properties. It returns `null` if the browser can play none of them. The type is read from the file extension of the URL.

```js
const video = this.sys.game.device.video.getVideoURL([ 'intro.webm', 'intro.mp4' ]);

if (video)
{
    console.log(video.url, video.type);
}
```

## Author Credits

Content on this page includes work by:

- [RexRainbow](https://github.com/rexrainbow)
