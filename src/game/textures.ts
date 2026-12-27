import Phaser from 'phaser';

type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function makeTexture(scene: Phaser.Scene, key: string, w: number, h: number, draw: DrawFn): Phaser.Textures.CanvasTexture | null {
  if (scene.textures.exists(key)) {
    return null;
  }
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return null;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  draw(ctx, w, h);
  tex.refresh();
  return tex;
}

function drawAmanFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: 'down' | 'up' | 'left' | 'right',
  step: 0 | 1 | 2
): void {
  const skin = '#b57b52';
  const skinShade = '#8d5b3a';
  const hair = '#1c1816';
  const shirt = '#7f9fb8';
  const shirtLight = '#9ab7cc';
  const shirtShade = '#5b758c';
  const pants = '#383d46';
  const pantsShade = '#252930';
  const chappal = '#4c3424';
  const bob = step === 0 ? 0 : -1;

  // Soft grounded shadow under feet
  px(ctx, ox + 3, oy + 21, 10, 2, 'rgba(0,0,0,0.28)');

  // Legs & chappals
  const leftLegY = step === 1 ? 17 : step === 2 ? 19 : 18;
  const rightLegY = step === 2 ? 17 : step === 1 ? 19 : 18;
  px(ctx, ox + 4, oy + leftLegY, 3, 3, pants);
  px(ctx, ox + 9, oy + rightLegY, 3, 3, pantsShade);
  px(ctx, ox + 4, oy + leftLegY + 3, 3, 1, chappal);
  px(ctx, ox + 9, oy + rightLegY + 3, 3, 1, chappal);

  // Torso (worn faded blue cotton tee)
  px(ctx, ox + 3, oy + 11 + bob, 10, 7, shirt);
  px(ctx, ox + 4, oy + 11 + bob, 5, 2, shirtLight);
  px(ctx, ox + 3, oy + 16 + bob, 10, 2, shirtShade);
  // Arm sleeves / hands
  const armSwing = step === 1 ? 1 : step === 2 ? -1 : 0;
  if (dir === 'left' || dir === 'right') {
    const ax = dir === 'left' ? 7 + armSwing : 6 - armSwing;
    px(ctx, ox + ax, oy + 12 + bob, 3, 4, shirtShade);
    px(ctx, ox + ax, oy + 16 + bob, 3, 2, skin);
  } else {
    px(ctx, ox + 2, oy + 12 + bob + (armSwing > 0 ? 1 : 0), 2, 4, shirtShade);
    px(ctx, ox + 2, oy + 16 + bob + (armSwing > 0 ? 1 : 0), 2, 1, skin);
    px(ctx, ox + 12, oy + 12 + bob + (armSwing < 0 ? 1 : 0), 2, 4, shirtShade);
    px(ctx, ox + 12, oy + 16 + bob + (armSwing < 0 ? 1 : 0), 2, 1, skin);
  }

  // Head & neck
  px(ctx, ox + 6, oy + 9 + bob, 4, 2, skinShade);
  px(ctx, ox + 4, oy + 3 + bob, 8, 7, skin);
  px(ctx, ox + 4, oy + 8 + bob, 8, 2, skinShade);

  // Hair (slightly messy dark Indian hair)
  px(ctx, ox + 3, oy + 1 + bob, 10, 4, hair);
  px(ctx, ox + 4, oy + 0 + bob, 7, 1, hair);
  px(ctx, ox + 10, oy + 1 + bob, 2, 1, '#2f2926');

  if (dir === 'down') {
    px(ctx, ox + 3, oy + 4 + bob, 1, 2, hair);
    px(ctx, ox + 12, oy + 4 + bob, 1, 2, hair);
    // Eyes & stubble
    px(ctx, ox + 5, oy + 6 + bob, 2, 1, '#1a1412');
    px(ctx, ox + 9, oy + 6 + bob, 2, 1, '#1a1412');
    px(ctx, ox + 6, oy + 9 + bob, 4, 1, '#5a3a26');
  } else if (dir === 'up') {
    px(ctx, ox + 4, oy + 4 + bob, 8, 4, hair);
    px(ctx, ox + 5, oy + 8 + bob, 6, 1, skinShade);
  } else if (dir === 'left') {
    px(ctx, ox + 9, oy + 4 + bob, 3, 4, hair);
    px(ctx, ox + 5, oy + 6 + bob, 2, 1, '#1a1412');
    px(ctx, ox + 4, oy + 7 + bob, 1, 2, skinShade);
  } else {
    px(ctx, ox + 4, oy + 4 + bob, 3, 4, hair);
    px(ctx, ox + 9, oy + 6 + bob, 2, 1, '#1a1412');
    px(ctx, ox + 11, oy + 7 + bob, 1, 2, skinShade);
  }
}

export function registerGameTextures(scene: Phaser.Scene): void {
  // --- Aman spritesheet: 12 frames (down 0-2, up 3-5, left 6-8, right 9-11) ---
  const amanTex = makeTexture(scene, 'aman', 16 * 12, 24, (ctx) => {
    const dirs: Array<'down' | 'up' | 'left' | 'right'> = ['down', 'up', 'left', 'right'];
    dirs.forEach((dir, di) => {
      ([0, 1, 2] as const).forEach((step, si) => {
        drawAmanFrame(ctx, (di * 3 + si) * 16, 0, dir, step);
      });
    });
  });
  if (amanTex) {
    scene.textures.addSpriteSheet('', amanTex, { frameWidth: 16, frameHeight: 24 });
  }

  // Sleeping head poking out on mattress
  makeTexture(scene, 'aman-sleep', 28, 30, (ctx) => {
    // Rumpled checked sheet over torso
    px(ctx, 2, 11, 24, 17, '#7d4c3b');
    px(ctx, 2, 14, 24, 2, '#9a6550');
    px(ctx, 2, 20, 24, 2, '#9a6550');
    px(ctx, 7, 11, 2, 17, '#63392b');
    px(ctx, 17, 11, 2, 17, '#63392b');
    px(ctx, 2, 11, 24, 2, '#b9937e');
    // Head on pillow
    px(ctx, 7, 3, 12, 9, '#b57b52');
    px(ctx, 6, 2, 14, 5, '#1c1816');
    px(ctx, 8, 8, 3, 1, '#1a1412');
    px(ctx, 13, 8, 3, 1, '#1a1412');
    px(ctx, 10, 10, 4, 1, '#6f472d');
  });

  // --- Floor & Wall Tiles (16x16) ---
  makeTexture(scene, 'tile-terrazzo-0', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#878177');
    px(ctx, 0, 0, 16, 1, '#797369');
    px(ctx, 0, 0, 1, 16, '#797369');
    const chips = [
      [2, 3, '#a8a095'],
      [6, 2, '#6d675f'],
      [11, 5, '#9d9384'],
      [4, 9, '#625c54'],
      [9, 11, '#b1a89a'],
      [13, 13, '#726a60'],
      [7, 7, '#a59c90'],
      [13, 2, '#655f57'],
    ] as const;
    for (const [x, y, c] of chips) px(ctx, x, y, 2, 1, c);
  });

  makeTexture(scene, 'tile-terrazzo-1', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#817b72');
    px(ctx, 0, 0, 16, 1, '#736d64');
    px(ctx, 0, 0, 1, 16, '#736d64');
    // Hairline crack
    px(ctx, 4, 4, 3, 1, '#58524a');
    px(ctx, 7, 5, 2, 1, '#58524a');
    px(ctx, 9, 6, 3, 1, '#58524a');
    px(ctx, 2, 12, 2, 1, '#a69d90');
    px(ctx, 11, 10, 2, 2, '#999082');
    px(ctx, 12, 3, 1, 1, '#aba295');
  });

  makeTexture(scene, 'tile-wall-cap', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#231f1b');
    px(ctx, 0, 12, 16, 4, '#3a342e');
    px(ctx, 0, 12, 16, 1, '#4b433b');
  });

  makeTexture(scene, 'tile-wall-plaster-0', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#8c9684'); // faded lime-green Indian plaster
    px(ctx, 0, 0, 16, 2, '#737d6c');
    px(ctx, 0, 13, 16, 3, '#5c6055'); // damp baseboard
    px(ctx, 0, 13, 16, 1, '#494c44');
    px(ctx, 3, 4, 4, 2, '#808a78');
    px(ctx, 11, 8, 3, 2, '#7a8371');
  });

  makeTexture(scene, 'tile-wall-plaster-1', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#899381');
    px(ctx, 0, 0, 16, 2, '#697262');
    // Water seepage stain (seelan)
    px(ctx, 2, 2, 7, 5, '#6b705e');
    px(ctx, 4, 7, 4, 3, '#636857');
    px(ctx, 1, 4, 2, 2, '#5a5f4f');
    px(ctx, 12, 3, 2, 6, '#717865'); // peeling plaster patch
    px(ctx, 0, 13, 16, 3, '#55594e');
    px(ctx, 0, 13, 16, 1, '#44483f');
  });

  makeTexture(scene, 'tile-wall-divider', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#342f29');
    px(ctx, 0, 1, 16, 3, '#595449');
    px(ctx, 0, 5, 16, 10, '#6a6559');
    px(ctx, 0, 14, 16, 2, '#413b33');
    px(ctx, 4, 7, 3, 2, '#5d574c');
  });

  makeTexture(scene, 'tile-corridor-0', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#65625b');
    px(ctx, 0, 0, 16, 1, '#58554e');
    px(ctx, 0, 0, 1, 16, '#58554e');
    px(ctx, 3, 5, 3, 2, '#5d5a53');
    px(ctx, 10, 11, 2, 2, '#6e6b63');
  });

  makeTexture(scene, 'tile-corridor-1', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#605d56');
    px(ctx, 0, 0, 16, 1, '#524f49');
    px(ctx, 0, 0, 1, 16, '#524f49');
    px(ctx, 2, 3, 4, 3, '#524f48'); // damp puddle-ish patch
    px(ctx, 11, 8, 3, 1, '#4d4a44');
  });

  makeTexture(scene, 'tile-facade', 16, 16, (ctx) => {
    // Weathered ochre/terracotta Delhi exterior plaster
    px(ctx, 0, 0, 16, 16, '#8b684f');
    px(ctx, 0, 0, 16, 2, '#5e4332');
    px(ctx, 0, 13, 16, 3, '#6d503d');
    px(ctx, 2, 4, 5, 2, '#7d5c45');
    px(ctx, 10, 7, 4, 3, '#7a5943');
    px(ctx, 0, 15, 16, 1, '#3f3025');
  });

  makeTexture(scene, 'tile-roof', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#3b322b');
    px(ctx, 0, 0, 16, 1, '#483e36');
    px(ctx, 3, 4, 3, 2, '#332b25');
    px(ctx, 10, 10, 4, 2, '#332b25');
  });

  makeTexture(scene, 'tile-curb', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#7a7266');
    px(ctx, 0, 11, 16, 3, '#4c463f'); // kerb edge
    px(ctx, 0, 14, 16, 2, '#2d2d2a'); // shallow naali drain
    px(ctx, 4, 14, 3, 1, '#475248'); // stagnant glint
    px(ctx, 12, 14, 2, 1, '#3c453d');
    px(ctx, 2, 3, 3, 1, '#8c8376');
    px(ctx, 10, 6, 2, 2, '#696258');
  });

  makeTexture(scene, 'tile-gully-0', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#59534c');
    px(ctx, 2, 3, 2, 1, '#686057');
    px(ctx, 9, 7, 3, 1, '#4b453f');
    px(ctx, 4, 12, 2, 1, '#6e655b');
    px(ctx, 13, 2, 1, 2, '#4a443e');
  });

  makeTexture(scene, 'tile-gully-1', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#544e47');
    // Dusty sand patch
    px(ctx, 3, 4, 6, 3, '#6e6252');
    px(ctx, 11, 10, 3, 2, '#665b4c');
    px(ctx, 1, 12, 2, 1, '#443f39');
  });

  makeTexture(scene, 'tile-opposite-top', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#2a2824'); // opposite drain edge
    px(ctx, 0, 2, 16, 3, '#665d53'); // ledge
    px(ctx, 0, 5, 16, 11, '#785f4b');
    px(ctx, 0, 5, 16, 1, '#8d725c');
    px(ctx, 2, 8, 12, 8, '#53585e'); // rolled-down shop shutter base
    for (let y = 9; y < 16; y += 2) {
      px(ctx, 2, y, 12, 1, '#41464c');
    }
  });

  makeTexture(scene, 'tile-opposite-lower', 16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#4f4034');
    px(ctx, 0, 0, 16, 2, '#3d3026');
    px(ctx, 3, 5, 10, 7, '#34302b');
    px(ctx, 4, 6, 8, 5, '#47505a');
    px(ctx, 7, 6, 1, 5, '#2b2824');
    px(ctx, 4, 8, 8, 1, '#2b2824');
  });

  // --- Doors & Windows ---
  makeTexture(scene, 'door-room-closed', 32, 16, (ctx) => {
    px(ctx, 0, 0, 32, 16, '#342c25');
    px(ctx, 1, 1, 30, 14, '#5e3c28'); // weathered wood
    px(ctx, 3, 2, 12, 12, '#6d4731');
    px(ctx, 17, 2, 12, 12, '#6a452f');
    px(ctx, 5, 4, 8, 8, '#533523');
    px(ctx, 19, 4, 8, 8, '#533523');
    // Iron bolt (kundi) & handle
    px(ctx, 13, 8, 6, 2, '#a7adb3');
    px(ctx, 15, 7, 2, 4, '#7d838a');
    // Peeling paint speck
    px(ctx, 6, 12, 4, 2, '#7d8678');
  });

  makeTexture(scene, 'door-room-open', 32, 16, (ctx) => {
    // Threshold floor + swung door edge on left
    px(ctx, 0, 0, 32, 16, '#65625b');
    px(ctx, 0, 0, 2, 16, '#3d2a1e');
    px(ctx, 2, 0, 4, 16, '#5e3c28');
    px(ctx, 30, 0, 2, 16, '#3d2a1e');
    px(ctx, 6, 14, 24, 2, 'rgba(0,0,0,0.2)');
  });

  makeTexture(scene, 'door-gate-closed', 32, 16, (ctx) => {
    px(ctx, 0, 0, 32, 16, '#363638');
    px(ctx, 0, 0, 32, 2, '#5a5f63');
    px(ctx, 0, 14, 32, 2, '#222426');
    for (let x = 2; x < 31; x += 4) {
      px(ctx, x, 2, 2, 12, '#596e75'); // painted iron grill bars
    }
    px(ctx, 0, 7, 32, 2, '#43545a');
    px(ctx, 14, 6, 4, 4, '#a69a74'); // padlock
  });

  makeTexture(scene, 'door-gate-open', 32, 16, (ctx) => {
    px(ctx, 0, 0, 32, 16, '#7a7266');
    px(ctx, 0, 0, 3, 16, '#4c5f65');
    px(ctx, 29, 0, 3, 16, '#4c5f65');
    px(ctx, 3, 1, 2, 14, '#3a4a4f');
    px(ctx, 3, 12, 26, 4, '#8b8376'); // concrete stoop edge
  });

  makeTexture(scene, 'door-neighbor', 32, 16, (ctx) => {
    px(ctx, 0, 0, 32, 16, '#3b2e26');
    px(ctx, 2, 1, 28, 14, '#4e595e');
    px(ctx, 4, 2, 11, 12, '#5c696f');
    px(ctx, 17, 2, 11, 12, '#59666b');
    // Nameplate "102"
    px(ctx, 11, 3, 10, 4, '#d8c9a3');
    px(ctx, 13, 4, 6, 2, '#3a2c22');
    // Padlock
    px(ctx, 14, 9, 4, 4, '#b8a04d');
    px(ctx, 15, 7, 2, 2, '#91979c');
  });

  makeTexture(scene, 'window-barred', 32, 16, (ctx) => {
    px(ctx, 0, 0, 32, 16, '#4b453d');
    px(ctx, 2, 2, 28, 12, '#d8b47f'); // hazy ochre morning sky
    px(ctx, 2, 2, 28, 4, '#e5c695');
    px(ctx, 2, 10, 28, 4, '#b58d61'); // distant rooftop smog
    // Iron grill bars
    for (let x = 6; x < 28; x += 5) {
      px(ctx, x, 2, 1, 12, '#2b2f33');
    }
    px(ctx, 2, 7, 28, 1, '#2b2f33');
    px(ctx, 0, 14, 32, 2, '#696256'); // sill
  });

  // --- Room Props ---
  makeTexture(scene, 'prop-mattress', 32, 32, (ctx) => {
    px(ctx, 1, 2, 30, 28, 'rgba(0,0,0,0.28)');
    px(ctx, 2, 2, 28, 27, '#51372a'); // wooden charpai rim
    px(ctx, 3, 3, 26, 25, '#c4b89f'); // stained mattress base
    // Flat pillow
    px(ctx, 6, 4, 16, 6, '#e2dac8');
    px(ctx, 6, 8, 16, 2, '#bfb5a0');
    // Rumpled Indian checked chadar
    px(ctx, 3, 12, 26, 16, '#7d4c3b');
    px(ctx, 3, 15, 26, 2, '#9a6550');
    px(ctx, 3, 22, 26, 2, '#9a6550');
    px(ctx, 8, 12, 2, 16, '#62382a');
    px(ctx, 18, 12, 2, 16, '#62382a');
    px(ctx, 3, 12, 26, 2, '#b9937e');
  });

  makeTexture(scene, 'prop-stool', 16, 16, (ctx) => {
    px(ctx, 2, 4, 12, 11, 'rgba(0,0,0,0.25)');
    px(ctx, 3, 3, 10, 9, '#5e564d'); // worn plastic/wood stool
    px(ctx, 4, 4, 8, 7, '#756b5e');
    px(ctx, 3, 12, 2, 3, '#3c3630');
    px(ctx, 11, 12, 2, 3, '#3c3630');
  });

  makeTexture(scene, 'prop-phone-off', 10, 12, (ctx) => {
    px(ctx, 2, 2, 6, 8, '#1a1c20');
    px(ctx, 3, 3, 4, 6, '#2d3740');
    px(ctx, 4, 4, 2, 1, '#4b5563'); // crack line
    px(ctx, 5, 5, 1, 2, '#4b5563');
  });

  makeTexture(scene, 'prop-phone-ring', 10, 12, (ctx) => {
    px(ctx, 1, 1, 8, 10, 'rgba(255, 198, 92, 0.35)');
    px(ctx, 2, 2, 6, 8, '#1a1c20');
    px(ctx, 3, 3, 4, 6, '#ffc857');
    px(ctx, 4, 4, 2, 2, '#fff7d6');
    px(ctx, 3, 7, 4, 1, '#e66c3a');
  });

  makeTexture(scene, 'prop-almirah', 16, 32, (ctx) => {
    // Classic dusty teal/slate Godrej steel almirah
    px(ctx, 0, 2, 16, 30, 'rgba(0,0,0,0.25)');
    px(ctx, 1, 1, 14, 29, '#4c6564');
    px(ctx, 1, 1, 14, 3, '#617d7b');
    px(ctx, 8, 4, 1, 25, '#2e3e3d');
    px(ctx, 6, 15, 1, 4, '#b8b2a2');
    px(ctx, 10, 15, 1, 4, '#b8b2a2');
    // Rust patches
    px(ctx, 2, 26, 4, 3, '#7b4832');
    px(ctx, 11, 24, 3, 4, '#73412d');
    px(ctx, 2, 29, 2, 2, '#2d3938');
    px(ctx, 12, 29, 2, 2, '#2d3938');
  });

  makeTexture(scene, 'prop-stove', 32, 16, (ctx) => {
    // Cement kitchenette slab + single gas burner + steel tiffin
    px(ctx, 0, 2, 32, 14, 'rgba(0,0,0,0.25)');
    px(ctx, 0, 1, 32, 13, '#5c5851');
    px(ctx, 0, 1, 32, 2, '#79746b');
    // Gas stove body
    px(ctx, 2, 3, 14, 9, '#a9b0b5');
    px(ctx, 3, 4, 12, 7, '#8f969c');
    px(ctx, 6, 5, 6, 5, '#292c30'); // burner grate
    px(ctx, 8, 7, 2, 1, '#58626b');
    px(ctx, 12, 10, 2, 2, '#292c30'); // knob
    // Steel 3-tier tiffin beside stove
    px(ctx, 20, 3, 8, 10, '#c2c8cc');
    px(ctx, 21, 3, 2, 10, '#dde3e6');
    px(ctx, 20, 6, 8, 1, '#6f767a');
    px(ctx, 20, 9, 8, 1, '#6f767a');
    px(ctx, 22, 1, 4, 2, '#8b9196');
  });

  makeTexture(scene, 'prop-cylinder', 16, 16, (ctx) => {
    // Red Indane-style LPG cylinder
    px(ctx, 3, 4, 10, 11, '#a93930');
    px(ctx, 4, 4, 3, 10, '#c74c41');
    px(ctx, 3, 8, 10, 2, '#852b24');
    px(ctx, 5, 1, 6, 3, '#6e231d');
    px(ctx, 6, 2, 4, 2, '#c7c2b2');
  });

  makeTexture(scene, 'prop-bucket', 16, 16, (ctx) => {
    // Faded blue plastic balti + steel mug
    px(ctx, 3, 13, 10, 2, 'rgba(0,0,0,0.25)');
    px(ctx, 3, 4, 10, 10, '#3a71a3');
    px(ctx, 4, 5, 8, 3, '#5da3c9'); // water surface
    px(ctx, 4, 6, 2, 1, '#9fd3ea');
    px(ctx, 2, 3, 12, 2, '#2c5a84'); // rim
    px(ctx, 11, 2, 4, 4, '#b8bec2'); // small steel mug
    px(ctx, 12, 3, 2, 2, '#7d8388');
  });

  makeTexture(scene, 'prop-calendar', 12, 14, (ctx) => {
    px(ctx, 1, 1, 10, 12, '#efe5cf');
    px(ctx, 1, 1, 10, 4, '#b84237'); // red header
    px(ctx, 3, 6, 2, 1, '#5a5044');
    px(ctx, 7, 6, 2, 1, '#5a5044');
    px(ctx, 3, 8, 2, 1, '#5a5044');
    px(ctx, 7, 8, 2, 1, '#c93a32'); // circled rent day!
    px(ctx, 3, 10, 6, 1, '#5a5044');
  });

  makeTexture(scene, 'prop-towel', 10, 14, (ctx) => {
    px(ctx, 4, 0, 2, 2, '#3c3630'); // nail
    px(ctx, 2, 2, 6, 10, '#c4864b');
    px(ctx, 2, 2, 6, 2, '#d69d63');
    px(ctx, 2, 8, 6, 1, '#9e6633');
    px(ctx, 2, 10, 6, 1, '#9e6633');
  });

  makeTexture(scene, 'prop-chappals', 14, 10, (ctx) => {
    px(ctx, 1, 2, 4, 6, '#396294');
    px(ctx, 2, 3, 2, 2, '#e2e6eb');
    px(ctx, 7, 3, 4, 6, '#396294');
    px(ctx, 8, 4, 2, 2, '#e2e6eb');
  });

  makeTexture(scene, 'prop-switch', 10, 12, (ctx) => {
    px(ctx, 1, 2, 8, 8, '#cfc5ad');
    px(ctx, 2, 3, 6, 6, '#dfd6bf');
    px(ctx, 4, 4, 2, 4, '#8d836f');
    px(ctx, 4, 5, 2, 2, '#3f3930');
  });

  makeTexture(scene, 'prop-switch-on', 10, 12, (ctx) => {
    px(ctx, 1, 2, 8, 8, '#cfc5ad');
    px(ctx, 2, 3, 6, 6, '#e8dfca');
    px(ctx, 4, 4, 2, 4, '#8d836f');
    px(ctx, 4, 4, 2, 2, '#4f9c5f'); // tiny green indicator
  });

  makeTexture(scene, 'prop-tubelight', 48, 8, (ctx) => {
    px(ctx, 0, 2, 48, 4, '#6e7275');
    px(ctx, 3, 2, 42, 4, '#b8c0c4');
  });

  makeTexture(scene, 'prop-tubelight-on', 48, 8, (ctx) => {
    px(ctx, 0, 1, 48, 6, 'rgba(218, 240, 255, 0.35)');
    px(ctx, 0, 2, 48, 4, '#d9f0ff');
    px(ctx, 3, 3, 42, 2, '#ffffff');
  });

  makeTexture(scene, 'prop-fan', 44, 44, (ctx) => {
    // 3 ceiling fan blades drawn centered on (22, 22)
    ctx.save();
    ctx.translate(22, 22);
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      px(ctx, -3, -20, 6, 17, '#3f362e');
      px(ctx, -2, -19, 4, 15, '#6d5e50');
    }
    ctx.restore();
    px(ctx, 18, 18, 8, 8, '#2b241e');
    px(ctx, 19, 19, 6, 6, '#877666');
  });

  // --- Corridor Props ---
  makeTexture(scene, 'prop-shoe-rack', 32, 16, (ctx) => {
    px(ctx, 1, 2, 30, 13, '#57402e');
    px(ctx, 2, 3, 28, 4, '#36271c');
    px(ctx, 2, 9, 28, 4, '#36271c');
    // Assorted chappals/sneakers
    px(ctx, 4, 5, 5, 2, '#41698c');
    px(ctx, 12, 4, 6, 3, '#c9b79f');
    px(ctx, 21, 5, 6, 2, '#7d4438');
    px(ctx, 5, 11, 6, 2, '#2d3138');
    px(ctx, 15, 10, 5, 3, '#8b7355');
  });

  makeTexture(scene, 'prop-drum', 16, 16, (ctx) => {
    px(ctx, 2, 2, 12, 13, '#2d5f94');
    px(ctx, 3, 2, 4, 12, '#3d79b5');
    px(ctx, 2, 6, 12, 2, '#1f446b');
    px(ctx, 2, 11, 12, 1, '#1f446b');
    px(ctx, 1, 1, 14, 2, '#224970'); // lid
  });

  makeTexture(scene, 'prop-meter', 14, 16, (ctx) => {
    px(ctx, 1, 2, 12, 12, '#4e5459');
    px(ctx, 3, 4, 8, 5, '#25292d');
    px(ctx, 4, 5, 6, 3, '#b8c499'); // readout
    px(ctx, 5, 10, 4, 2, '#c74d42');
    // Tangled wires hanging down
    px(ctx, 3, 14, 1, 2, '#1b1d20');
    px(ctx, 7, 14, 1, 2, '#a3392e');
    px(ctx, 10, 14, 1, 2, '#2f5f8f');
  });

  makeTexture(scene, 'prop-stairs-hint', 12, 24, (ctx) => {
    px(ctx, 0, 0, 12, 24, '#34302c');
    px(ctx, 2, 2, 8, 20, '#1e1c1a');
    for (let y = 3; y < 22; y += 4) {
      px(ctx, 2, y, 8, 2, '#5a6166'); // iron bars
    }
    px(ctx, 4, 11, 4, 3, '#a8965c');
  });

  // --- Delhi Gully Props ---
  makeTexture(scene, 'prop-scooter', 32, 22, (ctx) => {
    px(ctx, 3, 16, 26, 4, 'rgba(0,0,0,0.28)');
    // Old Bajaj/Chetak-inspired silhouette
    px(ctx, 5, 12, 6, 6, '#1f2022'); // front wheel
    px(ctx, 21, 12, 6, 6, '#1f2022'); // rear wheel
    px(ctx, 6, 6, 5, 8, '#6a7f87'); // front apron
    px(ctx, 9, 10, 10, 5, '#596b73'); // footboard
    px(ctx, 17, 7, 10, 7, '#6f858d'); // rounded rear body
    px(ctx, 15, 6, 9, 3, '#2d2825'); // worn seat
    px(ctx, 7, 3, 4, 3, '#26292d'); // handlebar
    px(ctx, 5, 5, 2, 2, '#d9d2b0'); // headlight
  });

  const dogTex = makeTexture(scene, 'prop-dog', 24 * 2, 16, (ctx) => {
    for (let f = 0; f < 2; f++) {
      const ox = f * 24;
      const breath = f === 1 ? 1 : 0;
      px(ctx, ox + 3, 11, 18, 3, 'rgba(0,0,0,0.25)');
      px(ctx, ox + 4, 6 - breath, 14, 7 + breath, '#a67b4d'); // curled body
      px(ctx, ox + 6, 5 - breath, 10, 3, '#c49663');
      px(ctx, ox + 3, 8, 5, 4, '#8c653e'); // head
      px(ctx, ox + 3, 7, 2, 2, '#5c3f23'); // ear
      px(ctx, ox + 17, 9, 4, 2, '#8c653e'); // tail
    }
  });
  if (dogTex) {
    scene.textures.addSpriteSheet('', dogTex, { frameWidth: 24, frameHeight: 16 });
  }

  makeTexture(scene, 'prop-tapri', 64, 42, (ctx) => {
    // Blue tarpaulin awning over shuttered wooden chai tapri
    px(ctx, 0, 2, 64, 38, 'rgba(0,0,0,0.28)');
    // Back timber stall
    px(ctx, 4, 10, 56, 26, '#5c412d');
    px(ctx, 6, 14, 52, 20, '#3e4246'); // pulled-down metal shutter
    for (let y = 16; y < 34; y += 3) {
      px(ctx, 6, y, 52, 1, '#2b2f33');
    }
    // Hand-painted yellow signboard "CHAI ₹10"
    px(ctx, 10, 12, 44, 9, '#dfb443');
    px(ctx, 10, 12, 44, 1, '#9c7822');
    // Pixel lettering approximation for CHAI 10
    px(ctx, 14, 14, 3, 5, '#7a251d');
    px(ctx, 15, 15, 2, 3, '#dfb443');
    px(ctx, 19, 14, 1, 5, '#7a251d');
    px(ctx, 21, 14, 1, 5, '#7a251d');
    px(ctx, 19, 16, 3, 1, '#7a251d');
    px(ctx, 24, 14, 3, 5, '#7a251d');
    px(ctx, 25, 15, 1, 1, '#dfb443');
    px(ctx, 29, 14, 1, 5, '#7a251d');
    px(ctx, 35, 14, 4, 1, '#1f2326'); // ₹
    px(ctx, 35, 15, 4, 1, '#1f2326');
    px(ctx, 37, 16, 2, 3, '#1f2326');
    px(ctx, 42, 14, 1, 5, '#1f2326'); // 1
    px(ctx, 45, 14, 3, 5, '#1f2326'); // 0
    px(ctx, 46, 15, 1, 3, '#dfb443');
    // Wooden bench & crate in front
    px(ctx, 10, 32, 26, 6, '#705036');
    px(ctx, 42, 31, 12, 7, '#2d5c8c'); // milk crate
    // Blue tarp awning top
    px(ctx, 0, 2, 64, 10, '#2a5a91');
    for (let x = 0; x < 64; x += 8) {
      px(ctx, x, 2, 4, 10, '#366fad');
    }
    px(ctx, 0, 11, 64, 2, '#1d416b');
  });

  // Smog / dust mote particle
  makeTexture(scene, 'particle-smog', 2, 2, (ctx) => {
    px(ctx, 0, 0, 2, 2, '#e8cfa0');
  });
}
