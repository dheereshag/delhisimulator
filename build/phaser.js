// Phaser 4.3 registers scene plugins, factories and loaders when their modules run.
// Keep this list in sync with DelhiScene and the production smoke tests.
import 'phaser-src/events/EventEmitter';
import 'phaser-src/cameras/2d/CameraManager';
import 'phaser-src/gameobjects/GameObjectCreator';
import 'phaser-src/gameobjects/GameObjectFactory';
import 'phaser-src/scene/ScenePlugin';
import 'phaser-src/gameobjects/DisplayList';
import 'phaser-src/gameobjects/UpdateList';
import 'phaser-src/time/Clock';
import 'phaser-src/data/DataManagerPlugin';
import 'phaser-src/input/InputPlugin';
import 'phaser-src/loader/LoaderPlugin';
import 'phaser-src/tweens/TweenManager';
import 'phaser-src/gameobjects/lights/LightsPlugin';
import 'phaser-src/physics/arcade/ArcadePhysics';

import 'phaser-src/gameobjects/blitter/BlitterFactory';
import 'phaser-src/gameobjects/graphics/GraphicsFactory';
import 'phaser-src/gameobjects/image/ImageFactory';
import 'phaser-src/gameobjects/sprite/SpriteFactory';
import 'phaser-src/gameobjects/particles/ParticleEmitterFactory';
import 'phaser-src/gameobjects/zone/ZoneFactory';
import 'phaser-src/loader/filetypes/ImageFile';
import 'phaser-src/loader/filetypes/TilemapJSONFile';
import 'phaser-src/tilemaps/TilemapCreator';

import constants from 'phaser-src/const';
import Game from 'phaser-src/core/Game';
import Scene from 'phaser-src/scene/Scene';
import CoreEvents from 'phaser-src/core/events';
import SceneEvents from 'phaser-src/scene/events';
import Scale from 'phaser-src/scale';
import Keyboard from 'phaser-src/input/keyboard';
import BlendModes from 'phaser-src/renderer/BlendModes';
import Color from 'phaser-src/display/color';
import Image from 'phaser-src/gameobjects/image/Image';
import Sprite from 'phaser-src/gameobjects/sprite/Sprite';
import ObjectEvents from 'phaser-src/gameobjects/events';
import FilterController from 'phaser-src/filters/Controller';
import BaseFilterShader from 'phaser-src/renderer/webgl/renderNodes/filters/BaseFilterShader';
import QuadraticBezier from 'phaser-src/curves/QuadraticBezierCurve';
import Rectangle from 'phaser-src/geom/rectangle/Rectangle';
import Vector2 from 'phaser-src/math/Vector2';
import Clamp from 'phaser-src/math/Clamp';
import Linear from 'phaser-src/math/Linear';
import FloatBetween from 'phaser-src/math/FloatBetween';
import BetweenPoints from 'phaser-src/math/distance/DistanceBetweenPoints';
import RandomDataGenerator from 'phaser-src/math/random-data-generator/RandomDataGenerator';

export default {
  ...constants, Game, Scene, Scale, BlendModes,
  Core: { Events: CoreEvents }, Scenes: { Events: SceneEvents },
  Input: { Keyboard }, Display: { Color }, GameObjects: { Image, Sprite, Events: ObjectEvents },
  Curves: { QuadraticBezier }, Geom: { Rectangle },
  Filters: { Controller: FilterController }, Renderer: { WebGL: { RenderNodes: { BaseFilterShader } } },
  Math: { Vector2, Clamp, Linear, FloatBetween, RandomDataGenerator, Distance: { BetweenPoints } },
};
