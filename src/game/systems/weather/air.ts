import Phaser from 'phaser';
import type { Rgb } from '../../light.ts';
import { AIR_FRAGMENT } from './airShader.ts';

const NODE = 'FilterDelhiAir';
const CLEAR: Rgb = [0, 0, 0];

/** What the shader is given for one frame. Shares run from 0 to 1. */
export class AirFilter extends Phaser.Filters.Controller {
  view = [1, 1];
  scroll = [0, 0];
  time = 0;
  /** Pixels the wind has carried the clouds and the fog. */
  drift = 0;
  gain: Rgb = [1, 1, 1];
  lift: Rgb = CLEAR;
  /** Saturation, contrast, and how much brighter it is around him, so that he is never lost in the dark. */
  tone = [1, 1, 0];
  fog: Rgb = CLEAR;
  fogDensity = 0;
  /** Where he stands on the screen. Fog is thinner by `clearing` within `sight` pixels of him. */
  hole = [0, 0];
  sight = 100;
  clearing = 0;
  patchy = 0;
  clouds = 0;
  heat = 0;
  wetSky: Rgb = CLEAR;
  wet = 0;
  rain = 0;
  gold: Rgb = CLEAR;
  goldStrength = 0;
  /** Where the smoky sun hangs on the screen, and how plainly it shows. */
  sun = [0, 0];
  coin = 0;
  /** Which way the shafts of low sun lean: 1 from the east, -1 from the west. */
  side = 1;
  flash = 0;
  /** The camera fades to black before the fog is drawn, so the fog has to be told. */
  fade = 0;

  constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    super(camera, NODE);
  }
}

class AirNode extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super(NODE, manager, undefined, AIR_FRAGMENT);
  }

  override setupUniforms(air: AirFilter): void {
    const uniforms = {
      uView: air.view, uScroll: air.scroll, uTime: air.time, uDrift: air.drift,
      uGain: air.gain, uLift: air.lift, uTone: air.tone,
      uFog: [...air.fog, air.fogDensity], uHole: [...air.hole, air.sight, air.clearing], uPatchy: air.patchy,
      uClouds: air.clouds, uHeat: air.heat, uWet: [...air.wetSky, air.wet], uRain: air.rain,
      uGold: [...air.gold, air.goldStrength], uCoin: [...air.sun, air.coin, air.side], uFlash: air.flash, uFade: air.fade,
    };
    for (const [name, value] of Object.entries(uniforms)) this.programManager.setUniform(name, value);
  }
}

/** Puts the filter on the camera. Canvas has no filters, so there the plain overlays have to do. */
export function addAir(scene: Phaser.Scene): AirFilter | null {
  if (scene.renderer.type !== Phaser.WEBGL) return null;
  const { renderNodes } = scene.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  if (!renderNodes.hasNode(NODE)) renderNodes.addNodeConstructor(NODE, AirNode);
  const camera = scene.cameras.main;
  const air = new AirFilter(camera);
  camera.filters.external.add(air);
  return air;
}
