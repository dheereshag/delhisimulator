/**
 * One pass over the finished picture, at the size of the game's own pixels: heat shimmer, reflections on wet ground,
 * cloud shadows, colour, low sun, fog and lightning, in that order.
 */
export const AIR_FRAGMENT = `
#pragma phaserTemplate(shaderName)
precision highp float;

uniform sampler2D uMainSampler;
uniform vec2 uView;
uniform vec2 uScroll;
uniform float uTime;
uniform float uDrift;
uniform vec3 uGain;
uniform vec3 uLift;
uniform vec3 uTone;
uniform vec4 uFog;
uniform vec4 uHole;
uniform float uPatchy;
uniform float uClouds;
uniform float uHeat;
uniform vec4 uWet;
uniform float uRain;
uniform vec4 uGold;
uniform vec4 uCoin;
uniform float uFlash;
uniform float uFade;

varying vec2 outTexCoord;

#pragma phaserTemplate(fragmentHeader)

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1147));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
    mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x), f.y);
}

float billows(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.03 + 17.0) * 0.3 + noise(p * 4.1 + 5.0) * 0.15;
}

// Ordered dithering keeps soft things in the same fat pixels as everything else.
float bayer2(vec2 p) { p = floor(p); return fract(p.x * 0.5 + p.y * p.y * 0.75); }
float bayer4(vec2 p) { return bayer2(p * 0.5) * 0.25 + bayer2(p); }
float steps(float value, float count, vec2 px) { return floor(value * count + bayer4(px)) / count; }

vec4 view(vec2 px) {
  px = clamp(px, vec2(0.5), uView - 0.5);
  return texture2D(uMainSampler, vec2(px.x, uView.y - px.y) / uView);
}

float near(float distance, float reach) { return step(abs(distance), reach); }

// 1 on tarmac, less on paving, a trace on grass. Mirrors the roads painted in art/ringRoad.ts and art/streetscape.ts.
float wetGround(vec2 at) {
  // The terrace is wet from the parapet down. What is above it is sky.
  if (at.y > 2608.0 && at.y < 2755.0) return 0.0;
  if (at.y > 2208.0) return 0.55;
  if (at.y < 62.0 || (at.y > 102.0 && at.y < 304.0)) return 0.0;
  if (at.y < 304.0) return at.x > 352.0 && at.x < 1376.0 ? 0.8 : 0.0;
  if (at.y < 336.0) return 0.6;
  if (at.y < 417.0) return 1.0;
  vec2 out_ = at - vec2(1104.0, 1328.0);
  float r = length(out_);
  float lanes = max(near(out_.x, 41.0) * step(at.y, 2066.0), step(r, 738.0) * max(near(at.y - 1100.0, 41.0), near(at.y - 1690.0, 41.0)));
  float office = near(abs(out_.x) - 296.0, 160.0) * max(near(at.y - 920.0, 80.0), near(at.y - 1510.0, 80.0));
  return max(max(lanes, near(r - 738.0, 41.0)), at.y < 448.0 ? 0.6 : 0.3) * (1.0 - office);
}

// Every bright thing leaves a broken streak below it.
vec3 reflections(vec2 px, vec2 at) {
  float sway = hash(vec2(floor(at.y), floor(uTime * 4.0))) - 0.5;
  vec3 shine = vec3(0.0);
  for (int i = 1; i <= 13; i++) {
    float up = float(i) * 6.0;
    vec3 lit = view(vec2(px.x + floor(sway * up * 0.2 + 0.5), px.y - up)).rgb;
    float bright = max(lit.r, max(lit.g, lit.b));
    shine += lit * smoothstep(0.55, 1.0, bright) * (1.0 - up / 84.0);
  }
  return shine * (0.45 + 0.55 * step(0.3, hash(floor(at / vec2(3.0, 1.0)))));
}

vec3 soak(vec3 color, vec2 px, vec2 at) {
  float wet = wetGround(at) * uWet.a;
  if (wet < 0.02) return color;
  float film = noise(at * vec2(0.03, 0.13));
  color = mix(color * (1.0 - 0.24 * wet), uWet.rgb, wet * 0.2 * smoothstep(0.35, 0.8, film));
  color += reflections(px, at) * wet * 0.2;
  float drop = step(1.0 - 0.012 * uRain, hash(floor(at / vec2(2.0, 1.0)) + floor(uTime * 14.0) * 7.0));
  return color + drop * wet * 0.3;
}

vec3 grade(vec3 color) {
  color = color * uGain + uLift * (1.0 - color);
  float grey = dot(color, vec3(0.3, 0.59, 0.11));
  color = mix(vec3(grey), color, uTone.x);
  return (color - 0.5) * uTone.y + 0.5;
}

vec3 lowSun(vec3 color, vec2 px, vec2 at) {
  if (uGold.a < 0.01) return color;
  float across = at.x * uCoin.a + at.y * 0.62;
  float shafts = smoothstep(0.52, 0.86, noise(vec2(across * 0.034, uTime * 0.05)) * 0.7 + noise(vec2(across * 0.11, 3.0)) * 0.3);
  float reach = 1.0 - 0.75 * px.y / uView.y;
  return color + uGold.rgb * uGold.a * reach * (0.09 + 0.2 * steps(shafts, 5.0, px));
}

vec3 mist(vec3 color, vec2 px, vec2 at) {
  if (uFog.a < 0.01) return color;
  float far = smoothstep(uHole.z, uHole.z * 2.7, length((px - uHole.xy) * vec2(1.0, 1.4)));
  float bank = billows((at + vec2(uDrift, uDrift * 0.13)) * vec2(0.011, 0.019) + uTime * 0.012);
  float thick = uFog.a * mix(1.0 - uHole.a, 1.0, far) * mix(1.0, 0.35 + 1.3 * bank, uPatchy);
  float lamp = smoothstep(0.7, 1.0, max(color.r, max(color.g, color.b)));
  thick = steps(clamp(thick, 0.0, 0.94) * (1.0 - 0.3 * lamp), 22.0, px);
  return mix(color, uFog.rgb, clamp(thick, 0.0, 0.94));
}

// Smoke turns the sun into something he can look straight at. It hangs in from the top of the picture, behind bars of haze,
// so that nobody takes it for something lying on the road.
vec3 coin(vec3 color, vec2 px) {
  if (uCoin.z < 0.01) return color;
  vec2 from = floor(px - uCoin.xy) + 0.5;
  float away = length(from);
  vec3 disc = mix(vec3(1.0, 0.8, 0.5), vec3(1.0, 0.56, 0.3), clamp(from.y / 15.0, 0.0, 1.0));
  color += disc * uCoin.z * 0.55 * steps(exp(-away * 0.03), 14.0, px);
  float bars = 1.0 - 0.55 * step(0.55, noise(vec2(px.x * 0.05 + uDrift * 0.03, floor(px.y / 2.0) * 0.9)));
  return mix(color, disc, uCoin.z * bars * step(away, 15.5));
}

void main() {
  vec2 px = floor(vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uView) + 0.5;
  vec2 at = floor(px + uScroll);
  vec2 from = px;
  if (uHeat > 0.01) {
    float hot = max(wetGround(at) - 0.3, 0.0) * uHeat;
    from.x += floor(sin(at.y * 0.55 + uTime * 5.0) * hot * 1.5 + 0.5);
    from.y += floor(sin(at.x * 0.09 + at.y * 0.35 - uTime * 6.0) * hot * 1.1 + 0.5);
  }
  vec4 under = view(from);
  vec3 color = soak(under.rgb, px, at);
  if (uClouds > 0.01) {
    float cloud = billows((at + vec2(uDrift * 1.6, uDrift * 0.4)) * vec2(0.0052, 0.0075));
    color *= 1.0 - 0.3 * uClouds * steps(smoothstep(0.5, 0.6, cloud), 4.0, px);
  }
  color *= 1.0 + uTone.z * steps(1.0 - smoothstep(8.0, 52.0, length((px - uHole.xy) * vec2(1.0, 1.3))), 6.0, px);
  color = grade(color);
  color = lowSun(color, px, at);
  color = coin(mist(color, px, at), px);
  color = mix(color, vec3(0.84, 0.89, 1.0), uFlash);
  color = mix(color, vec3(0.047, 0.039, 0.031), uFade);
  gl_FragColor = vec4(clamp(color, 0.0, 1.0) * under.a, under.a);
}
`;
