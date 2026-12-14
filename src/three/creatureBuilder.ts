import * as THREE from 'three';
import { CreatureDefinition, CreaturePattern } from '../types/incubator';

export interface BuiltCreature3D {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  headGroup: THREE.Group;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  tailGroup?: THREE.Object3D;
  tentacles: THREE.Object3D[];
  haloParts: THREE.Object3D[];
  eyes: THREE.Object3D[];
  burstGroup: THREE.Group;
  burstMat: THREE.MeshStandardMaterial;
  creature: CreatureDefinition;
  update: (elapsed: number, tapImpulse: number, specialImpulse: number) => void;
  dispose: () => void;
}

function makePatternTextures(
  id: string,
  pattern: CreaturePattern,
  primary: string,
  secondary: string,
  accent: string
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture; emissiveMap?: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 512;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, secondary);
  grad.addColorStop(0.45, primary);
  grad.addColorStop(1, '#09101E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  let eCanvas: HTMLCanvasElement | null = null;
  let eCtx: CanvasRenderingContext2D | null = null;
  const getECtx = () => {
    if (!eCanvas) {
      eCanvas = document.createElement('canvas');
      eCanvas.width = 512;
      eCanvas.height = 512;
      eCtx = eCanvas.getContext('2d')!;
      eCtx.fillStyle = '#000000';
      eCtx.fillRect(0, 0, 512, 512);
    }
    return eCtx!;
  };

  // Bespoke high-craft garment / skin surface textures
  if (id === 'cr-web-hero') {
    // Spider-Man black webbing grid over red/blue suit
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 340, 512, 172);
    ctx.strokeStyle = 'rgba(12, 16, 28, 0.85)';
    ctx.lineWidth = 3;
    bCtx.strokeStyle = '#B8B8B8';
    bCtx.lineWidth = 3;
    for (let x = 0; x <= 512; x += 36) {
      [ctx, bCtx].forEach((c) => {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, 512);
        c.stroke();
      });
    }
    for (let y = 0; y <= 512; y += 36) {
      [ctx, bCtx].forEach((c) => {
        c.beginPath();
        c.moveTo(0, y);
        c.quadraticCurveTo(256, y + 14, 512, y);
        c.stroke();
      });
    }
  } else if (id === 'cr-shield-captain') {
    // Captain tactical suit with crimson & white stripes at waist
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? secondary : '#F8FAFC';
      ctx.fillRect(i * 86, 310, 86, 130);
    }
    bCtx.strokeStyle = '#A8A8A8';
    bCtx.lineWidth = 4;
    bCtx.strokeRect(18, 40, 476, 250);
  } else if (id === 'cr-donald-trump' || id === 'cr-golden-trump' || id === 'cr-stonks-guy' || id === 'cr-diamond-hands' || id === 'cr-sigma-cat' || id === 'cr-michael-saylor' || id === 'cr-ton-architect') {
    // Tailored fine pinstripe wool suit weave
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle =
      id === 'cr-golden-trump' ? 'rgba(255, 245, 190, 0.35)' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    bCtx.strokeStyle = '#9C9C9C';
    bCtx.lineWidth = 1.5;
    for (let x = 8; x < 512; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(x, 0);
      bCtx.lineTo(x, 512);
      bCtx.stroke();
    }
  } else if (id === 'cr-nyan-cat') {
    // Strawberry Pop-Tart icing & colorful sugar sprinkles
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = primary;
    ctx.fillRect(46, 46, 420, 420);
    const sprinkleCols = ['#38BDF8', '#FACC15', '#4ADE80', '#FFFFFF', '#FB7185'];
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle = sprinkleCols[i % sprinkleCols.length];
      const sx = 68 + ((i * 83) % 376);
      const sy = 68 + ((i * 131) % 376);
      ctx.fillRect(sx, sy, 14, 6);
    }
  } else if (id === 'cr-panther-king' || id === 'cr-keanu-cyber') {
    // Carbon vibranium / cyberweave hex armor
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = `${accent}66`;
    ctx.lineWidth = 2.5;
    bCtx.strokeStyle = '#BDBDBD';
    bCtx.lineWidth = 2.5;
    for (let y = 0; y < 512; y += 32) {
      for (let x = 0; x < 512; x += 32) {
        [ctx, bCtx].forEach((c) => c.strokeRect(x + ((y / 32) % 2) * 16, y, 22, 22));
      }
    }
  } else if (pattern === 'spots') {
    for (let i = 0; i < 42; i++) {
      const cx = (i * 89 + 20) % 512;
      const cy = (i * 137 + 14) % 512;
      const r = 8 + (i % 10);
      ctx.fillStyle = i % 2 === 0 ? `${accent}44` : `${secondary}55`;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      bCtx.fillStyle = '#989898';
      bCtx.beginPath();
      bCtx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
      bCtx.fill();
    }
  } else if (pattern === 'stripes') {
    ctx.fillStyle = `${secondary}55`;
    bCtx.fillStyle = '#9A9A9A';
    for (let i = 0; i < 12; i++) {
      ctx.fillRect(0, i * 44, 512, 14);
      bCtx.fillRect(0, i * 44, 512, 10);
    }
  } else if (pattern === 'scales') {
    ctx.strokeStyle = `${accent}88`;
    ctx.lineWidth = 3;
    bCtx.strokeStyle = '#B0B0B0';
    bCtx.lineWidth = 3;
    for (let r = 0; r < 11; r++) {
      for (let c = 0; c < 11; c++) {
        [ctx, bCtx].forEach((cnv) => {
          cnv.beginPath();
          cnv.arc(c * 52 + (r % 2) * 26, r * 48, 22, 0, Math.PI);
          cnv.stroke();
        });
      }
    }
  } else if (pattern === 'circuits') {
    const ec = getECtx();
    ctx.strokeStyle = `${accent}99`;
    ctx.lineWidth = 2.5;
    bCtx.strokeStyle = '#B4B4B4';
    bCtx.lineWidth = 2.5;
    ec.strokeStyle = `${accent}CC`;
    ec.lineWidth = 2.2;
    for (let i = 0; i < 18; i++) {
      const x = ((i * 73) % 440) + 24;
      const y = ((i * 97) % 440) + 24;
      [ctx, bCtx, ec].forEach((c) => {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 36, y);
        c.lineTo(x + 52, y + 24);
        c.stroke();
      });
    }
  } else if (pattern === 'runes') {
    const ec = getECtx();
    ctx.strokeStyle = `${accent}AA`;
    ctx.lineWidth = 3;
    bCtx.strokeStyle = '#B5B5B5';
    bCtx.lineWidth = 3;
    ec.strokeStyle = `${accent}CC`;
    ec.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const x = 36 + i * 68;
      [ctx, bCtx, ec].forEach((c) => {
        c.beginPath();
        c.moveTo(x, 140);
        c.lineTo(x + 16, 184);
        c.lineTo(x, 228);
        c.lineTo(x - 16, 184);
        c.closePath();
        c.stroke();
      });
    }
  } else if (pattern === 'nebula') {
    const ec = getECtx();
    for (let i = 0; i < 100; i++) {
      const col = i % 3 === 0 ? accent : '#FFFFFFBB';
      const x = (i * 127) % 512;
      const y = (i * 199) % 512;
      const rad = i % 6 === 0 ? 3.4 : 1.6;
      [ctx, ec].forEach((c) => {
        c.fillStyle = col;
        c.beginPath();
        c.arc(x, y, rad, 0, Math.PI * 2);
        c.fill();
      });
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = 4;

  let emissiveMap: THREE.CanvasTexture | undefined;
  if (eCanvas) {
    emissiveMap = new THREE.CanvasTexture(eCanvas);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.anisotropy = 4;
  }
  return { map, bumpMap, emissiveMap };
}

// Smooth contoured designer-toy torso via LatheGeometry (broad shoulders -> tapered waist -> soft hem)
function makeSculptedTorsoGeometry(
  topRadius = 0.285,
  midRadius = 0.255,
  waistRadius = 0.23,
  height = 0.56
): THREE.LatheGeometry {
  const half = height * 0.5;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -half),
    new THREE.Vector2(waistRadius * 0.92, -half),
    new THREE.Vector2(waistRadius * 1.04, -half + 0.08),
    new THREE.Vector2(midRadius, 0),
    new THREE.Vector2(topRadius, half - 0.1),
    new THREE.Vector2(topRadius * 0.72, half - 0.02),
    new THREE.Vector2(0.11, half),
    new THREE.Vector2(0.0, half),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

// Sculpted trouser/boot geometry via LatheGeometry
function makeSculptedLegGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, -0.17),
    new THREE.Vector2(0.082, -0.17),
    new THREE.Vector2(0.088, -0.12),
    new THREE.Vector2(0.072, -0.08),
    new THREE.Vector2(0.078, 0.02),
    new THREE.Vector2(0.092, 0.14),
    new THREE.Vector2(0, 0.15),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

// Tailored jacket lapel ExtrudeGeometry
function makeLapelGeometry(side: -1 | 1): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.16);
  s.lineTo(side * 0.14, 0.14);
  s.lineTo(side * 0.1, 0.02);
  s.lineTo(side * 0.12, -0.02);
  s.lineTo(side * 0.03, -0.22);
  s.lineTo(0, -0.24);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.024,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.008,
    bevelThickness: 0.008,
  });
}

// Flowing contoured cape
function makeCapeGeometry(width = 0.76, height = 0.88): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.34, 0);
  s.lineTo(width * 0.34, 0);
  s.bezierCurveTo(width * 0.56, -height * 0.45, width * 0.64, -height * 0.82, width * 0.46, -height);
  s.lineTo(0, -height * 0.91);
  s.lineTo(-width * 0.46, -height);
  s.bezierCurveTo(-width * 0.64, -height * 0.82, -width * 0.56, -height * 0.45, -width * 0.34, 0);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.034,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.012,
    bevelThickness: 0.012,
  });
}

// Crisp origami TON paper plane
function makePaperPlaneGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.22);
  s.lineTo(0.19, -0.14);
  s.lineTo(0.032, -0.09);
  s.lineTo(0, -0.18);
  s.lineTo(-0.032, -0.09);
  s.lineTo(-0.19, -0.14);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.007,
    bevelThickness: 0.007,
  });
}

// Scalloped bat/cyber wing
function makeScallopedWingGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.24, 0.32, 0.58, 0.36, 0.72, 0.12);
  shape.bezierCurveTo(0.56, 0.02, 0.44, -0.06, 0.52, -0.18);
  shape.bezierCurveTo(0.36, -0.1, 0.22, -0.18, 0.28, -0.26);
  shape.bezierCurveTo(0.14, -0.14, 0.05, -0.1, 0, -0.04);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.01,
    bevelThickness: 0.01,
  });
}

// Beveled lightning bolt crest
function makeBoltGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0.02, 0.12);
  s.lineTo(-0.06, 0.01);
  s.lineTo(0.0, 0.01);
  s.lineTo(-0.03, -0.12);
  s.lineTo(0.07, -0.01);
  s.lineTo(0.01, -0.01);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.02,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.004,
    bevelThickness: 0.004,
  });
}

// Beveled swept pompadour wave for Donald Trump
function makeTrumpHairWaveGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.27, 0.02);
  s.bezierCurveTo(-0.28, 0.19, -0.08, 0.26, 0.14, 0.22);
  s.bezierCurveTo(0.3, 0.19, 0.33, 0.09, 0.25, 0.03);
  s.bezierCurveTo(0.16, 0.09, -0.08, 0.08, -0.27, 0.02);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.28,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.028,
    bevelThickness: 0.028,
  });
}

// Shield Vibranium star
function makeStarGeometry(outerR = 0.08, innerR = 0.034): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.018,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.003,
    bevelThickness: 0.003,
  });
}

// Sculpted Iron-armor contoured faceplate (brow ridge, cheekbones, jawline)
function makeFaceMaskPlateGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.18, 0.21);
  s.lineTo(-0.07, 0.14);
  s.lineTo(0.07, 0.14);
  s.lineTo(0.18, 0.21);
  s.lineTo(0.22, 0.04);
  s.lineTo(0.16, -0.14);
  s.lineTo(0.09, -0.24);
  s.lineTo(-0.09, -0.24);
  s.lineTo(-0.16, -0.14);
  s.lineTo(-0.22, 0.04);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.018,
    bevelThickness: 0.018,
  });
}

// Curved cylindrical wrap visor (replaces flat boxy visors)
function makeCurvedVisorGeometry(
  radius = 0.345,
  height = 0.115,
  arcAngle = Math.PI * 0.54
): THREE.CylinderGeometry {
  return new THREE.CylinderGeometry(
    radius,
    radius,
    height,
    24,
    1,
    false,
    -arcAngle * 0.5,
    arcAngle
  );
}

// Superhero pentagonal diamond crest (Solar Paragon)
function makePentagonCrestGeometry(w = 0.14, h = 0.16): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.65, h * 0.55);
  s.lineTo(w * 0.65, h * 0.55);
  s.lineTo(w, h * 0.1);
  s.lineTo(0, -h * 0.72);
  s.lineTo(-w, h * 0.1);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.024,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.005,
    bevelThickness: 0.005,
  });
}

// Expressive beveled Spider-mask eye lens frame/shape
function makeHeroEyeLensGeometry(scale = 1): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.085 * scale, -0.03 * scale);
  s.lineTo(0.078 * scale, 0.058 * scale);
  s.lineTo(0.054 * scale, -0.032 * scale);
  s.quadraticCurveTo(-0.015 * scale, -0.068 * scale, -0.085 * scale, -0.03 * scale);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.018,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.004,
    bevelThickness: 0.004,
  });
}

// Iconic beveled bat chest crest
function makeBatCrestGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.045);
  s.lineTo(0.025, 0.02);
  s.quadraticCurveTo(0.075, 0.055, 0.16, 0.028);
  s.quadraticCurveTo(0.115, -0.025, 0.07, -0.018);
  s.quadraticCurveTo(0.035, -0.055, 0, -0.04);
  s.quadraticCurveTo(-0.035, -0.055, -0.07, -0.018);
  s.quadraticCurveTo(-0.115, -0.025, -0.16, 0.028);
  s.quadraticCurveTo(-0.075, 0.055, -0.025, 0.02);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.02,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.004,
    bevelThickness: 0.004,
  });
}

export function buildCreature3D(creature: CreatureDefinition): BuiltCreature3D {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  const headGroup = new THREE.Group();
  group.add(bodyRoot);
  bodyRoot.add(headGroup);

  const primaryCol = new THREE.Color(creature.primaryColor);
  const secondaryCol = new THREE.Color(creature.secondaryColor);
  const accentCol = new THREE.Color(creature.accentColor);
  const eyeCol = new THREE.Color(creature.eyeColor);

  const id = creature.id;
  const textures = makePatternTextures(
    id,
    creature.pattern,
    creature.primaryColor,
    creature.secondaryColor,
    creature.accentColor
  );
  track(textures.map);
  track(textures.bumpMap);
  if (textures.emissiveMap) track(textures.emissiveMap);

  const isMetalHero =
    id === 'cr-iron-knight' ||
    id === 'cr-infinite-iron' ||
    id === 'cr-saturn-bot' ||
    id === 'cr-cyber-durov' ||
    id === 'cr-galactic-ufo' ||
    id === 'cr-golden-trump' ||
    id === 'cr-singularity-doge' ||
    id === 'cr-mars-rover' ||
    id === 'cr-silver-surfer' ||
    id === 'cr-star-titan' ||
    id === 'cr-aqua-trident' ||
    id === 'cr-diamond-durov' ||
    id === 'cr-genesis-elon';

  const mainMat = track(
    new THREE.MeshPhysicalMaterial({
      map: textures.map,
      bumpMap: textures.bumpMap,
      bumpScale: 0.015,
      emissive: textures.emissiveMap ? accentCol : new THREE.Color('#000000'),
      emissiveMap: textures.emissiveMap,
      emissiveIntensity: textures.emissiveMap ? 0.65 : 0,
      roughness: isMetalHero ? 0.2 : 0.36,
      metalness: isMetalHero ? 0.84 : 0.14,
      clearcoat: 0.62,
      clearcoatRoughness: 0.16,
    })
  );

  const flatPrimaryMat = track(
    new THREE.MeshPhysicalMaterial({
      color: primaryCol,
      bumpMap: textures.bumpMap,
      bumpScale: 0.008,
      roughness: isMetalHero ? 0.2 : 0.36,
      metalness: isMetalHero ? 0.84 : 0.12,
      clearcoat: 0.52,
    })
  );

  const secondaryMat = track(
    new THREE.MeshPhysicalMaterial({
      color: secondaryCol,
      roughness: isMetalHero ? 0.18 : 0.34,
      metalness: isMetalHero ? 0.86 : 0.14,
      clearcoat: 0.6,
    })
  );

  const glowMat = track(
    new THREE.MeshStandardMaterial({
      color: accentCol,
      emissive: accentCol,
      emissiveIntensity: 1.75,
      roughness: 0.15,
      metalness: 0.25,
    })
  );

  const goldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#FBBF24',
      roughness: 0.16,
      metalness: 0.92,
      clearcoat: 0.8,
    })
  );

  const chromeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#E2E8F0',
      roughness: 0.14,
      metalness: 0.94,
      clearcoat: 0.9,
    })
  );

  const whiteMat = track(
    new THREE.MeshStandardMaterial({
      color: '#F8FAFC',
      roughness: 0.22,
      metalness: 0.06,
    })
  );

  const darkMat = track(
    new THREE.MeshStandardMaterial({
      color: '#0D1322',
      roughness: 0.24,
      metalness: 0.42,
    })
  );

  const pinkMat = track(
    new THREE.MeshStandardMaterial({
      color: '#FB7185',
      roughness: 0.35,
    })
  );

  const skinMat = track(
    new THREE.MeshPhysicalMaterial({
      color:
        id === 'cr-donald-trump'
          ? '#F4BA8D'
          : id === 'cr-golden-trump'
          ? '#FBBF24'
          : '#F3C8A8',
      roughness: 0.38,
      metalness: id === 'cr-golden-trump' ? 0.82 : 0.04,
      clearcoat: 0.28,
    })
  );

  const eyeWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.1,
    })
  );
  const pupilMat = track(
    new THREE.MeshStandardMaterial({
      color: '#070B14',
      roughness: 0.06,
      metalness: 0.35,
    })
  );
  const irisBlueMat = track(
    new THREE.MeshStandardMaterial({
      color: '#2563EB',
      roughness: 0.15,
    })
  );
  const glowingEyeMat = track(
    new THREE.MeshStandardMaterial({
      color: eyeCol,
      emissive: eyeCol,
      emissiveIntensity: 1.85,
      roughness: 0.12,
    })
  );

  let leftWing: THREE.Object3D | undefined;
  let rightWing: THREE.Object3D | undefined;
  let tailGroup: THREE.Object3D | undefined;
  let throatPouch: THREE.Object3D | undefined;
  let popMouthGroup: THREE.Object3D | undefined;
  let rightPropObj: THREE.Object3D | undefined;
  let leftPropObj: THREE.Object3D | undefined;
  const tentacles: THREE.Object3D[] = [];
  const haloParts: THREE.Object3D[] = [];
  const eyes: THREE.Object3D[] = [];
  const floatingProps: {
    obj: THREE.Object3D;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
    spin: number;
    figure8?: boolean;
  }[] = [];

  const addExpressiveEyes = (
    parent: THREE.Group,
    y: number,
    z: number,
    spacing = 0.135,
    radius = 0.06,
    mode: 'human' | 'cute' | 'slit' = 'cute',
    browMat?: THREE.Material,
    browTilt = 0.12
  ) => {
    [-1, 1].forEach((side) => {
      const eyeWrap = new THREE.Group();
      eyeWrap.position.set(side * spacing, y, z);

      if (mode === 'slit') {
        const slit = new THREE.Mesh(
          track(new THREE.BoxGeometry(radius * 1.9, radius * 0.62, 0.032)),
          glowingEyeMat
        );
        slit.rotation.z = side * -0.15;
        eyeWrap.add(slit);
      } else {
        const sclera = new THREE.Mesh(track(new THREE.SphereGeometry(radius, 18, 16)), eyeWhiteMat);
        sclera.scale.set(0.95, 1.04, 0.56);
        eyeWrap.add(sclera);

        if (mode === 'human') {
          const iris = new THREE.Mesh(
            track(new THREE.SphereGeometry(radius * 0.68, 14, 14)),
            irisBlueMat
          );
          iris.scale.z = 0.45;
          iris.position.z = radius * 0.38;
          eyeWrap.add(iris);
        }

        const pupil = new THREE.Mesh(
          track(new THREE.SphereGeometry(radius * (mode === 'human' ? 0.42 : 0.65), 14, 14)),
          pupilMat
        );
        pupil.position.z = radius * 0.48;
        const glint = new THREE.Mesh(
          track(new THREE.SphereGeometry(radius * 0.22, 10, 10)),
          eyeWhiteMat
        );
        glint.position.set(-radius * 0.2, radius * 0.24, radius * 0.78);
        eyeWrap.add(pupil, glint);
      }

      if (browMat) {
        const brow = new THREE.Mesh(
          track(new THREE.CapsuleGeometry(0.016, radius * 1.35, 4, 8)),
          browMat
        );
        brow.rotation.z = Math.PI / 2 + side * browTilt;
        brow.position.set(0, radius * 1.25, radius * 0.35);
        eyeWrap.add(brow);
      }

      parent.add(eyeWrap);
      eyes.push(eyeWrap);
    });
  };

  const addDesignerAviators = (
    parent: THREE.Group,
    y: number,
    z: number,
    frameMat: THREE.Material,
    lensMat: THREE.Material
  ) => {
    const glasses = new THREE.Group();
    glasses.position.set(0, y, z);

    const lensShape = new THREE.Shape();
    lensShape.moveTo(-0.08, 0.045);
    lensShape.lineTo(0.08, 0.045);
    lensShape.bezierCurveTo(0.095, -0.02, 0.05, -0.07, 0.0, -0.068);
    lensShape.bezierCurveTo(-0.06, -0.065, -0.09, -0.015, -0.08, 0.045);
    lensShape.closePath();

    const lensGeo = track(
      new THREE.ExtrudeGeometry(lensShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.008,
        bevelThickness: 0.008,
      })
    );

    [-1, 1].forEach((side) => {
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(side * 0.125, 0, 0);
      lens.rotation.y = side * 0.12;
      glasses.add(lens);

      const temple = new THREE.Mesh(track(new THREE.BoxGeometry(0.014, 0.014, 0.24)), frameMat);
      temple.position.set(side * 0.215, 0.032, -0.11);
      glasses.add(temple);
    });

    const bridge = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.018, 0.02)), frameMat);
    bridge.position.set(0, 0.032, 0.012);
    const browBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.014, 0.018)), frameMat);
    browBar.position.set(0, 0.052, 0.014);
    glasses.add(bridge, browBar);
    parent.add(glasses);
  };

  // Sculpted designer-toy body builder with tailored cuffs, multi-part footwear, and articulated fingers
  const addSculptedCollectorBody = (options: {
    torsoMat: THREE.Material;
    armMat: THREE.Material;
    legMat: THREE.Material;
    handMat?: THREE.Material;
    shirtAndTieMat?: THREE.Material;
    lapels?: boolean;
    suitButtons?: boolean;
    capeMat?: THREE.Material;
    beltMat?: THREE.Material;
    buckleMat?: THREE.Material;
    shoulderArmorMat?: THREE.Material;
    bootColorMat?: THREE.Material;
  }) => {
    const {
      torsoMat,
      armMat,
      legMat,
      handMat = skinMat,
      shirtAndTieMat,
      lapels,
      suitButtons,
      capeMat,
      beltMat = darkMat,
      buckleMat = goldMat,
      shoulderArmorMat,
      bootColorMat = darkMat,
    } = options;

    // Sculpted Legs + Ankle Cuff + Multi-part Sneaker/Boot (Vamp, Toe Cap, Tread Sole)
    const legGeo = track(makeSculptedLegGeometry());
    const ankleCuffGeo = track(new THREE.TorusGeometry(0.086, 0.016, 10, 20));
    const shoeGeo = track(new THREE.CapsuleGeometry(0.086, 0.11, 10, 16));
    const toeCapGeo = track(new THREE.SphereGeometry(0.084, 14, 12));
    const soleGeo = track(new THREE.CapsuleGeometry(0.088, 0.125, 8, 14));
    [-0.145, 0.145].forEach((x) => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(x, -0.45, 0);

      const ankleCuff = new THREE.Mesh(ankleCuffGeo, beltMat);
      ankleCuff.rotation.x = Math.PI / 2;
      ankleCuff.position.set(x, -0.565, 0);

      const shoe = new THREE.Mesh(shoeGeo, bootColorMat);
      shoe.position.set(x, -0.615, 0.045);
      shoe.rotation.x = Math.PI / 2;

      const toeCap = new THREE.Mesh(toeCapGeo, bootColorMat);
      toeCap.scale.set(1.0, 0.72, 1.05);
      toeCap.position.set(x, -0.625, 0.11);

      const sole = new THREE.Mesh(soleGeo, whiteMat);
      sole.scale.set(1.06, 0.34, 1.08);
      sole.rotation.x = Math.PI / 2;
      sole.position.set(x, -0.665, 0.048);

      bodyRoot.add(leg, ankleCuff, shoe, toeCap, sole);
    });

    // Sculpted Lathe Torso + Waist Hem Trim
    const torso = new THREE.Mesh(track(makeSculptedTorsoGeometry(0.288, 0.256, 0.228, 0.56)), torsoMat);
    torso.position.y = -0.1;
    const hemTrim = new THREE.Mesh(track(new THREE.TorusGeometry(0.225, 0.016, 10, 32)), torsoMat);
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.position.y = -0.37;
    bodyRoot.add(torso, hemTrim);

    // Belt + Metallic Frame Buckle + Side Belt Loops
    const belt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.242, 0.245, 0.052, 26)), beltMat);
    belt.position.y = -0.32;
    const buckleFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.072, 0.036)), buckleMat);
    buckleFrame.position.set(0, -0.32, 0.24);
    const buckleInner = new THREE.Mesh(track(new THREE.BoxGeometry(0.056, 0.04, 0.04)), beltMat);
    buckleInner.position.set(0, -0.32, 0.242);
    bodyRoot.add(belt, buckleFrame, buckleInner);

    // Tailored Shirt Collar + Knot + Tie + Beveled Lapels + Buttons
    if (shirtAndTieMat) {
      const shirtV = new THREE.Mesh(track(new THREE.ConeGeometry(0.125, 0.34, 4)), whiteMat);
      shirtV.rotation.z = Math.PI;
      shirtV.rotation.y = Math.PI / 4;
      shirtV.position.set(0, 0.04, 0.185);
      bodyRoot.add(shirtV);

      [-1, 1].forEach((side) => {
        const collarWing = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.055, 0.025)), whiteMat);
        collarWing.position.set(side * 0.065, 0.168, 0.215);
        collarWing.rotation.set(0.3, side * 0.32, side * -0.45);
        bodyRoot.add(collarWing);
      });

      const tieKnot = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.06, 0.036)), shirtAndTieMat);
      tieKnot.position.set(0, 0.135, 0.252);
      const tieBlade = new THREE.Mesh(track(new THREE.BoxGeometry(0.066, 0.33, 0.024)), shirtAndTieMat);
      tieBlade.position.set(0, -0.045, 0.256);
      const tieTip = new THREE.Mesh(track(new THREE.ConeGeometry(0.044, 0.075, 4)), shirtAndTieMat);
      tieTip.rotation.z = Math.PI;
      tieTip.rotation.y = Math.PI / 4;
      tieTip.position.set(0, -0.245, 0.256);
      bodyRoot.add(tieKnot, tieBlade, tieTip);
    }

    if (lapels) {
      ([-1, 1] as const).forEach((side) => {
        const lapel = new THREE.Mesh(track(makeLapelGeometry(side)), torsoMat);
        lapel.position.set(side * 0.035, 0.01, 0.235);
        lapel.rotation.y = side * 0.2;
        bodyRoot.add(lapel);
      });
    }

    if (suitButtons) {
      [-0.14, -0.22].forEach((by) => {
        const btn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 12)), buckleMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(0.048, by, 0.246);
        bodyRoot.add(btn);
      });
      const pocketSquare = new THREE.Mesh(track(new THREE.BoxGeometry(0.068, 0.036, 0.018)), whiteMat);
      pocketSquare.position.set(-0.145, 0.045, 0.232);
      pocketSquare.rotation.z = 0.14;
      bodyRoot.add(pocketSquare);
    }

    // Neck + Collar Rim
    const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.115, 0.11, 18)), skinMat);
    neck.position.set(0, 0.2, 0);
    const neckRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.128, 0.02, 10, 24)), torsoMat);
    neckRim.rotation.x = Math.PI / 2;
    neckRim.position.set(0, 0.168, 0);
    bodyRoot.add(neck, neckRim);

    // Articulated Upper Arm + Forearm + Cuff + Sculpted Hand (Palm, Curled Fingers, Thumb)
    const upperArmGeo = track(new THREE.CapsuleGeometry(0.078, 0.14, 10, 14));
    const forearmGeo = track(new THREE.CapsuleGeometry(0.072, 0.13, 10, 14));
    const elbowRimGeo = track(new THREE.TorusGeometry(0.076, 0.012, 8, 18));
    const cuffGeo = track(new THREE.CylinderGeometry(0.082, 0.082, 0.042, 16));
    const palmGeo = track(new THREE.SphereGeometry(0.072, 14, 14));
    const fingersGeo = track(new THREE.CapsuleGeometry(0.036, 0.052, 6, 10));
    const thumbGeo = track(new THREE.CapsuleGeometry(0.022, 0.042, 4, 8));

    [-1, 1].forEach((side) => {
      const armWrap = new THREE.Group();
      armWrap.position.set(side * 0.34, 0.1, 0);
      armWrap.rotation.z = side * 0.26;

      const shoulderJoint = new THREE.Mesh(track(new THREE.SphereGeometry(0.086, 14, 14)), armMat);
      shoulderJoint.position.y = 0.01;
      armWrap.add(shoulderJoint);

      if (shoulderArmorMat) {
        const pauldron = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.118, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58)),
          shoulderArmorMat
        );
        pauldron.rotation.z = side * -0.45;
        pauldron.position.y = 0.035;
        armWrap.add(pauldron);
      }

      const upperArm = new THREE.Mesh(upperArmGeo, armMat);
      upperArm.position.y = -0.095;
      const elbowRim = new THREE.Mesh(elbowRimGeo, shoulderArmorMat || armMat);
      elbowRim.rotation.x = Math.PI / 2;
      elbowRim.position.y = -0.175;
      const forearm = new THREE.Mesh(forearmGeo, armMat);
      forearm.position.set(0, -0.23, 0.015);
      forearm.rotation.x = -0.12;

      const cuff = new THREE.Mesh(cuffGeo, shirtAndTieMat ? whiteMat : armMat);
      cuff.position.set(0, -0.305, 0.028);

      const hand = new THREE.Group();
      hand.position.set(0, -0.37, 0.038);
      const palm = new THREE.Mesh(palmGeo, handMat);
      palm.scale.set(0.95, 1.05, 0.82);
      const fingers = new THREE.Mesh(fingersGeo, handMat);
      fingers.rotation.z = Math.PI / 2;
      fingers.position.set(0, -0.046, 0.02);
      const thumb = new THREE.Mesh(thumbGeo, handMat);
      thumb.position.set(-side * 0.055, 0.012, 0.046);
      thumb.rotation.z = side * 0.65;
      hand.add(palm, fingers, thumb);

      armWrap.add(upperArm, elbowRim, forearm, cuff, hand);
      bodyRoot.add(armWrap);
      tentacles.push(armWrap);
    });

    if (capeMat) {
      const cape = new THREE.Mesh(track(makeCapeGeometry(0.78, 0.9)), capeMat);
      cape.position.set(0, 0.18, -0.22);
      cape.rotation.x = 0.15;
      const claspL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 14)), buckleMat);
      claspL.rotation.x = Math.PI / 2;
      claspL.position.set(-0.19, 0.145, 0.17);
      const claspR = claspL.clone();
      claspR.position.x = 0.19;
      bodyRoot.add(cape, claspL, claspR);
      tailGroup = cape;
    }
  };

  // =========================================================================
  // SCULPTED CHARACTER IMPLEMENTATIONS
  // =========================================================================

  if (id === 'cr-pepe-frog' || id === 'cr-clown-pepe' || id === 'cr-platinum-pepe') {
    const isClown = id === 'cr-clown-pepe';
    const isImperial = id === 'cr-platinum-pepe';
    const hoodieBlue = track(
      new THREE.MeshPhysicalMaterial({
        color: isClown ? '#F43F5E' : isImperial ? '#7E22CE' : '#1D4ED8',
        roughness: isImperial ? 0.32 : 0.46,
        metalness: isImperial ? 0.25 : 0.05,
        clearcoat: 0.25,
      })
    );
    addSculptedCollectorBody({
      torsoMat: hoodieBlue,
      armMat: hoodieBlue,
      legMat: flatPrimaryMat,
      handMat: flatPrimaryMat,
      capeMat: isImperial ? track(new THREE.MeshStandardMaterial({ color: '#6D28D9', roughness: 0.36 })) : undefined,
      beltMat: isImperial ? goldMat : darkMat,
      shoulderArmorMat: isImperial ? goldMat : undefined,
    });

    if (isClown) {
      // Polka-dot bow tie & circus pom-pom buttons
      const bowL = new THREE.Mesh(track(new THREE.ConeGeometry(0.065, 0.11, 4)), glowMat);
      bowL.rotation.z = -Math.PI / 2;
      bowL.position.set(-0.06, 0.145, 0.25);
      const bowR = bowL.clone();
      bowR.rotation.z = Math.PI / 2;
      bowR.position.x = 0.06;
      const bowCenter = new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 12, 12)), goldMat);
      bowCenter.position.set(0, 0.145, 0.26);
      bodyRoot.add(bowL, bowR, bowCenter);
      [-0.02, -0.14].forEach((py) => {
        const pom = new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 12, 12)), goldMat);
        pom.position.set(0, py, 0.265);
        bodyRoot.add(pom);
      });
    } else {
      // Plush Hoodie Collar Fold + White Drawstrings + Gold TON Pendant + Kangaroo Pocket
      const hoodFold = new THREE.Mesh(track(new THREE.TorusGeometry(0.19, 0.058, 14, 28)), hoodieBlue);
      hoodFold.rotation.x = Math.PI / 2.25;
      hoodFold.position.set(0, 0.17, -0.05);
      const pocket = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.16, 0.075)), hoodieBlue);
      pocket.position.set(0, -0.19, 0.205);
      bodyRoot.add(hoodFold, pocket);

      [-0.072, 0.072].forEach((dx) => {
        const string = new THREE.Mesh(track(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 8)), whiteMat);
        string.position.set(dx, 0.04, 0.255);
        const aglet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 0.036, 8)), goldMat);
        aglet.position.set(dx, -0.08, 0.258);
        bodyRoot.add(string, aglet);
      });

      const chain = new THREE.Mesh(track(new THREE.TorusGeometry(0.185, 0.022, 12, 32)), goldMat);
      chain.rotation.x = Math.PI / 2.15;
      chain.position.set(0, 0.175, 0.055);
      const pendant = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.06, 0)), glowMat);
      pendant.position.set(0, 0.09, 0.248);
      bodyRoot.add(chain, pendant);
    }

    // Sculpted Frog Head + Breathing Throat Pouch
    headGroup.position.set(0, 0.46, 0);
    const frogHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.36, 28, 24)), flatPrimaryMat);
    frogHead.scale.set(1.2, 0.82, 1.0);
    headGroup.add(frogHead);

    const throat = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 20, 16)), secondaryMat);
    throat.scale.set(1.15, 0.65, 0.9);
    throat.position.set(0, -0.15, 0.15);
    headGroup.add(throat);
    throatPouch = throat;

    const redLipMat = track(new THREE.MeshStandardMaterial({ color: '#E11D48', roughness: 0.32 }));
    const mouthCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, -0.02, 0.28),
      new THREE.Vector3(-0.08, -0.075, 0.355),
      new THREE.Vector3(0.08, -0.075, 0.355),
      new THREE.Vector3(0.22, -0.02, 0.28),
    ]);
    const mouth = new THREE.Mesh(track(new THREE.TubeGeometry(mouthCurve, 20, 0.026, 10, false)), redLipMat);
    headGroup.add(mouth);

    if (isClown) {
      // Glossy red clown nose & rainbow curly wig puffs!
      const clownNose = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.072, 16, 16)),
        track(new THREE.MeshPhysicalMaterial({ color: '#EF4444', roughness: 0.14, clearcoat: 0.9 }))
      );
      clownNose.position.set(0, 0.05, 0.365);
      headGroup.add(clownNose);

      const wigCols = ['#EF4444', '#F59E0B', '#38BDF8', '#A855F7', '#F43F5E'];
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI * 0.88 + (i / 9) * Math.PI * 0.76;
        const puffMat = track(new THREE.MeshStandardMaterial({ color: wigCols[i % wigCols.length], roughness: 0.4 }));
        const puff = new THREE.Mesh(track(new THREE.SphereGeometry(0.115, 14, 14)), puffMat);
        puff.position.set(Math.cos(ang) * 0.42, 0.16 + Math.sin(i * 1.3) * 0.05, Math.sin(ang) * 0.16 - 0.06);
        headGroup.add(puff);
      }
    } else {
      [-0.04, 0.04].forEach((nx) => {
        const nos = new THREE.Mesh(track(new THREE.SphereGeometry(0.016, 8, 8)), darkMat);
        nos.position.set(nx, 0.06, 0.345);
        headGroup.add(nos);
      });
    }

    if (isImperial) {
      const crown = new THREE.Group();
      crown.position.set(0, 0.44, 0);
      const cRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.024, 10, 28)), goldMat);
      cRing.rotation.x = Math.PI / 2;
      crown.add(cRing);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sp = new THREE.Mesh(track(new THREE.ConeGeometry(0.04, 0.12, 4)), glowMat);
        sp.position.set(Math.cos(a) * 0.18, 0.075, Math.sin(a) * 0.18);
        crown.add(sp);
      }
      headGroup.add(crown);
      floatingProps.push({ obj: crown, baseX: 0, baseY: 0.44, baseZ: 0, phase: 0, spin: 0.85 });

      const scepter = new THREE.Group();
      const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 12)), goldMat);
      const orb = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.085, 0)), glowMat);
      orb.position.y = 0.4;
      scepter.add(rod, orb);
      scepter.position.set(0.48, -0.08, 0.16);
      scepter.rotation.z = -0.22;
      bodyRoot.add(scepter);
      rightPropObj = scepter;
    }

    // Heavy-lidded Pepe eyes
    [-1, 1].forEach((side) => {
      const bulge = new THREE.Mesh(track(new THREE.SphereGeometry(0.135, 18, 18)), flatPrimaryMat);
      bulge.position.set(side * 0.16, 0.215, 0.13);
      const eyeWrap = new THREE.Group();
      eyeWrap.position.set(side * 0.16, 0.215, 0.23);
      const white = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 16, 16)), eyeWhiteMat);
      white.scale.set(1.18, 0.88, 0.65);
      const pupil = new THREE.Mesh(track(new THREE.SphereGeometry(0.048, 14, 14)), pupilMat);
      pupil.position.set(side * 0.012, -0.005, 0.046);
      const lid = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.095, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.46)),
        flatPrimaryMat
      );
      lid.position.set(0, 0.015, -0.004);
      eyeWrap.add(white, pupil, lid);
      headGroup.add(bulge, eyeWrap);
      eyes.push(eyeWrap);
    });
  } else if (
    id === 'cr-doge-shiba' ||
    id === 'cr-cheems-bonk' ||
    id === 'cr-laika-cosmo' ||
    id === 'cr-singularity-doge'
  ) {
    const isCosmo = id === 'cr-laika-cosmo';
    const isEmperor = id === 'cr-singularity-doge';
    const isSamurai = id === 'cr-cheems-bonk';

    const suitMat = isCosmo
      ? flatPrimaryMat
      : isEmperor
      ? goldMat
      : isSamurai
      ? track(new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.45 }))
      : flatPrimaryMat;

    addSculptedCollectorBody({
      torsoMat: suitMat,
      armMat: suitMat,
      legMat: suitMat,
      handMat: secondaryMat,
      beltMat: isEmperor ? glowMat : darkMat,
      capeMat: isEmperor ? track(new THREE.MeshStandardMaterial({ color: '#6D28D9', roughness: 0.38 })) : undefined,
      shoulderArmorMat: isEmperor ? goldMat : undefined,
    });

    // Cream chest fur bib
    const chestFur = new THREE.Mesh(track(new THREE.SphereGeometry(0.19, 16, 16)), secondaryMat);
    chestFur.scale.set(1.05, 1.25, 0.45);
    chestFur.position.set(0, -0.02, 0.21);
    bodyRoot.add(chestFur);

    headGroup.position.set(0, 0.48, 0);
    const shibaHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.35, 28, 24)), flatPrimaryMat);
    shibaHead.scale.set(1.08, 0.94, 1.0);
    headGroup.add(shibaHead);

    // Cream cheeks & snout with pink tongue
    const muzzle = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 20, 18)), secondaryMat);
    muzzle.scale.set(1.18, 0.78, 0.96);
    muzzle.position.set(0, -0.09, 0.25);
    headGroup.add(muzzle);

    [-1, 1].forEach((side) => {
      const cheek = new THREE.Mesh(track(new THREE.SphereGeometry(0.125, 16, 14)), secondaryMat);
      cheek.position.set(side * 0.17, -0.1, 0.21);
      headGroup.add(cheek);
    });

    const nose = new THREE.Mesh(track(new THREE.SphereGeometry(0.056, 14, 14)), darkMat);
    nose.scale.set(1.22, 0.85, 0.92);
    nose.position.set(0, -0.035, 0.42);
    headGroup.add(nose);

    const tongue = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.03, 0.04, 4, 8)), pinkMat);
    tongue.position.set(0.01, -0.16, 0.365);
    tongue.rotation.x = 0.4;
    headGroup.add(tongue);

    // Dual-layer pointed Shiba ears (outer tan + inner soft pink)
    const outerEarGeo = track(new THREE.ConeGeometry(0.13, 0.25, 4));
    const innerEarGeo = track(new THREE.ConeGeometry(0.075, 0.17, 4));
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(outerEarGeo, flatPrimaryMat);
      ear.position.set(side * 0.24, 0.29, 0.02);
      ear.rotation.z = side * -0.32;
      ear.rotation.y = side * 0.3;
      const earIn = new THREE.Mesh(innerEarGeo, pinkMat);
      earIn.position.set(side * 0.23, 0.27, 0.07);
      earIn.rotation.z = side * -0.32;
      earIn.rotation.y = side * 0.3;
      headGroup.add(ear, earIn);
    });

    addExpressiveEyes(headGroup, 0.065, 0.31, 0.14, 0.056, 'cute', secondaryMat, 0.18);

    // Fluffy curled Shiba tail
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.32, -0.22),
      new THREE.Vector3(0.02, -0.16, -0.38),
      new THREE.Vector3(0.05, 0.02, -0.34),
      new THREE.Vector3(0.02, 0.04, -0.22),
    ]);
    const tail = new THREE.Mesh(track(new THREE.TubeGeometry(tailCurve, 22, 0.068, 12, false)), flatPrimaryMat);
    bodyRoot.add(tail);
    tailGroup = tail;

    if (id === 'cr-doge-shiba') {
      const collar = new THREE.Mesh(track(new THREE.TorusGeometry(0.185, 0.024, 10, 26)), darkMat);
      collar.rotation.x = Math.PI / 2.15;
      collar.position.set(0, 0.165, 0.045);
      const coin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.095, 0.032, 26)), goldMat);
      coin.rotation.x = Math.PI / 2;
      coin.position.set(0, 0.08, 0.258);
      const coinRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.082, 0.012, 8, 24)), glowMat);
      coinRim.position.set(0, 0.08, 0.272);
      bodyRoot.add(collar, coin, coinRim);
    }

    if (isSamurai) {
      const headband = new THREE.Mesh(track(new THREE.TorusGeometry(0.355, 0.032, 10, 32)), glowMat);
      headband.rotation.x = Math.PI / 2;
      headband.position.y = 0.165;
      const knot = new THREE.Mesh(track(new THREE.SphereGeometry(0.045, 10, 10)), glowMat);
      knot.position.set(0, 0.165, -0.355);
      headGroup.add(headband, knot);

      const katanaGroup = new THREE.Group();
      const woodMat = track(new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.42 }));
      const blade = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.032, 0.64, 12)), woodMat);
      blade.position.y = 0.29;
      const guard = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.068, 0.022, 16)), goldMat);
      const grip = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.026, 0.19, 10)), darkMat);
      grip.position.y = -0.1;
      const pommel = new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 10, 10)), goldMat);
      pommel.position.y = -0.2;
      katanaGroup.add(blade, guard, grip, pommel);
      katanaGroup.position.set(0.42, -0.15, 0.16);
      katanaGroup.rotation.z = -0.45;
      katanaGroup.rotation.x = 0.25;
      bodyRoot.add(katanaGroup);
      rightPropObj = katanaGroup;
    }

    if (isCosmo) {
      const bubbleMat = track(
        new THREE.MeshPhysicalMaterial({
          color: '#BAE6FD',
          roughness: 0.05,
          metalness: 0.08,
          transparent: true,
          opacity: 0.3,
          clearcoat: 1,
        })
      );
      const bubble = new THREE.Mesh(track(new THREE.SphereGeometry(0.47, 26, 22)), bubbleMat);
      const neckRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.28, 0.036, 12, 28)), goldMat);
      neckRing.rotation.x = Math.PI / 2;
      neckRing.position.y = -0.24;
      headGroup.add(bubble, neckRing);

      const consoleBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.16, 0.075)), whiteMat);
      consoleBox.position.set(0, 0.02, 0.245);
      const led1 = new THREE.Mesh(track(new THREE.SphereGeometry(0.026, 10, 10)), glowMat);
      led1.position.set(0.05, 0.04, 0.286);
      const led2 = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 10, 10)), goldMat);
      led2.position.set(-0.04, 0.04, 0.286);

      const pack = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.36, 0.18)), whiteMat);
      pack.position.set(0, -0.04, -0.28);
      const packStripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.05, 0.19)), glowMat);
      packStripe.position.set(0, 0.08, -0.285);
      bodyRoot.add(consoleBox, led1, led2, pack, packStripe);
    }

    if (isEmperor) {
      const crown = new THREE.Group();
      crown.position.set(0, 0.5, 0);
      const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.2, 0.026, 10, 28)), goldMat);
      ring.rotation.x = Math.PI / 2;
      crown.add(ring);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(track(new THREE.ConeGeometry(0.042, 0.14, 4)), glowMat);
        spike.position.set(Math.cos(a) * 0.2, 0.08, Math.sin(a) * 0.2);
        crown.add(spike);
      }
      headGroup.add(crown);
      floatingProps.push({ obj: crown, baseX: 0, baseY: 0.5, baseZ: 0, phase: 0, spin: 0.9 });

      const halo = new THREE.Mesh(track(new THREE.TorusGeometry(0.82, 0.022, 10, 48)), glowMat);
      halo.rotation.set(Math.PI / 2.3, 0.2, 0);
      bodyRoot.add(halo);
      haloParts.push(halo);
    }
  } else if (id === 'cr-pop-cat' || id === 'cr-nyan-cat' || id === 'cr-sigma-cat' || id === 'cr-comet-fox') {
    const isNyan = id === 'cr-nyan-cat';
    const isSigma = id === 'cr-sigma-cat';
    const isFox = id === 'cr-comet-fox';
    const crimsonTieMat = track(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.28 }));

    addSculptedCollectorBody({
      torsoMat: isSigma ? darkMat : mainMat,
      armMat: isSigma ? darkMat : isFox ? flatPrimaryMat : secondaryMat,
      legMat: isSigma ? darkMat : flatPrimaryMat,
      handMat: secondaryMat,
      shirtAndTieMat: isSigma ? crimsonTieMat : undefined,
      lapels: isSigma,
      suitButtons: isSigma,
      beltMat: isFox ? secondaryMat : darkMat,
      buckleMat: isFox ? glowMat : goldMat,
    });

    if (isNyan) {
      // Frosted Pop-Tart shell backpack & 5-band shimmering rainbow trail!
      const tartBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.52, 0.2)), mainMat);
      tartBack.position.set(0, -0.05, -0.18);
      bodyRoot.add(tartBack);

      const rainbowCols = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#A855F7'];
      const rainbowGroup = new THREE.Group();
      rainbowCols.forEach((col, i) => {
        const band = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.065, 0.05, 0.44)),
          track(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45 }))
        );
        band.position.set(0, 0.11 - i * 0.044, -0.45);
        rainbowGroup.add(band);
      });
      bodyRoot.add(rainbowGroup);
      tailGroup = rainbowGroup;
    } else if (isFox) {
      // Fluffy plasma-tipped fox tail
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.34, -0.2),
        new THREE.Vector3(0.06, -0.18, -0.4),
        new THREE.Vector3(0.02, 0.02, -0.38),
      ]);
      const foxTail = new THREE.Mesh(track(new THREE.TubeGeometry(tailCurve, 18, 0.078, 12, false)), flatPrimaryMat);
      const tailTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.092, 14, 14)), glowMat);
      tailTip.position.set(0.02, 0.02, -0.38);
      const tailWrap = new THREE.Group();
      tailWrap.add(foxTail, tailTip);
      bodyRoot.add(tailWrap);
      tailGroup = tailWrap;
    } else if (!isSigma) {
      const catCollar = new THREE.Mesh(track(new THREE.TorusGeometry(0.16, 0.022, 10, 24)), pinkMat);
      catCollar.rotation.x = Math.PI / 2.15;
      catCollar.position.set(0, 0.17, 0.045);
      const bell = new THREE.Mesh(track(new THREE.SphereGeometry(0.048, 14, 14)), goldMat);
      bell.position.set(0, 0.115, 0.23);
      bodyRoot.add(catCollar, bell);
    }

    headGroup.position.set(0, 0.47, 0);
    const catHead = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.35, 28, 24)),
      isFox ? flatPrimaryMat : isSigma ? darkMat : secondaryMat
    );
    catHead.scale.set(isFox ? 1.12 : 1.08, 0.95, 0.98);
    headGroup.add(catHead);

    if (isFox) {
      const foxSnout = new THREE.Mesh(track(new THREE.ConeGeometry(0.12, 0.24, 12)), secondaryMat);
      foxSnout.rotation.x = Math.PI / 2;
      foxSnout.position.set(0, -0.08, 0.34);
      const bubbleMat = track(
        new THREE.MeshPhysicalMaterial({
          color: '#BAE6FD',
          roughness: 0.05,
          metalness: 0.08,
          transparent: true,
          opacity: 0.28,
          clearcoat: 1,
        })
      );
      const bubble = new THREE.Mesh(track(new THREE.SphereGeometry(0.47, 26, 22)), bubbleMat);
      const neckRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.28, 0.032, 12, 28)), glowMat);
      neckRing.rotation.x = Math.PI / 2;
      neckRing.position.y = -0.24;
      headGroup.add(foxSnout, bubble, neckRing);
    }

    if (!isSigma && !isFox) {
      [-0.06, 0, 0.06].forEach((sx, idx) => {
        const stripe = new THREE.Mesh(
          track(new THREE.CapsuleGeometry(0.015, idx === 1 ? 0.08 : 0.055, 4, 8)),
          flatPrimaryMat
        );
        stripe.position.set(sx, 0.23, 0.28);
        stripe.rotation.x = -0.45;
        headGroup.add(stripe);
      });
    }

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(
        track(new THREE.ConeGeometry(isFox ? 0.13 : 0.115, isFox ? 0.27 : 0.21, 4)),
        isSigma ? darkMat : flatPrimaryMat
      );
      ear.position.set(side * 0.22, 0.3, 0);
      ear.rotation.z = side * -0.35;
      const earIn = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.068, 0.14, 4)),
        isFox ? secondaryMat : pinkMat
      );
      earIn.position.set(side * 0.21, 0.28, 0.055);
      earIn.rotation.z = side * -0.35;
      headGroup.add(ear, earIn);

      [-1, 1].forEach((row) => {
        const w = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.005, 0.005, 0.16, 6)),
          isSigma ? whiteMat : darkMat
        );
        w.rotation.z = Math.PI / 2 + side * row * 0.12;
        w.position.set(side * 0.28, -0.05 + row * 0.025, 0.28);
        headGroup.add(w);
      });
    });

    const catNose = new THREE.Mesh(track(new THREE.ConeGeometry(0.036, 0.04, 3)), isFox ? darkMat : pinkMat);
    catNose.rotation.x = Math.PI / 2;
    catNose.rotation.z = Math.PI;
    catNose.position.set(0, isFox ? -0.06 : -0.01, isFox ? 0.45 : 0.355);
    headGroup.add(catNose);

    if (isSigma) {
      addDesignerAviators(headGroup, 0.075, 0.31, goldMat, darkMat);
    } else {
      addExpressiveEyes(headGroup, 0.09, 0.31, 0.14, 0.06, 'cute');
    }

    if (id === 'cr-pop-cat') {
      const mouthWrap = new THREE.Group();
      mouthWrap.position.set(0, -0.115, 0.345);
      const mouthOuter = new THREE.Mesh(track(new THREE.TorusGeometry(0.08, 0.024, 12, 24)), pinkMat);
      mouthOuter.scale.set(0.84, 1.25, 1);
      const mouthInner = new THREE.Mesh(track(new THREE.SphereGeometry(0.07, 14, 14)), darkMat);
      mouthInner.scale.set(0.76, 1.15, 0.35);
      mouthInner.position.z = -0.015;
      mouthWrap.add(mouthOuter, mouthInner);
      headGroup.add(mouthWrap);
      popMouthGroup = mouthWrap;
    }
  } else if (
    id === 'cr-stonks-guy' ||
    id === 'cr-gigachad' ||
    id === 'cr-troll-face' ||
    id === 'cr-wojak-feels' ||
    id === 'cr-diamond-hands'
  ) {
    const isChad = id === 'cr-gigachad';
    const isTroll = id === 'cr-troll-face';
    const isWojak = id === 'cr-wojak-feels';
    const isDiamond = id === 'cr-diamond-hands';
    const suitMat = isChad
      ? track(new THREE.MeshPhysicalMaterial({ color: '#1F2937', roughness: 0.4, clearcoat: 0.35 }))
      : mainMat;
    const tieMat = track(
      new THREE.MeshStandardMaterial({ color: isDiamond ? '#38BDF8' : '#38AFFF', roughness: 0.3 })
    );

    addSculptedCollectorBody({
      torsoMat: suitMat,
      armMat: suitMat,
      legMat: darkMat,
      handMat: isDiamond ? glowMat : skinMat,
      shirtAndTieMat: isChad || isWojak ? undefined : tieMat,
      lapels: !isChad && !isWojak,
      suitButtons: !isChad && !isWojak,
    });

    if (isWojak) {
      const hoodFold = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.048, 12, 24)), suitMat);
      hoodFold.rotation.x = Math.PI / 2.25;
      hoodFold.position.set(0, 0.17, -0.04);
      bodyRoot.add(hoodFold);
    }

    headGroup.position.set(0, 0.49, 0);
    const faceMat = isChad
      ? track(new THREE.MeshPhysicalMaterial({ color: '#9CA3AF', metalness: 0.38, roughness: 0.34, clearcoat: 0.4 }))
      : isTroll || isWojak
      ? whiteMat
      : skinMat;
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.31, 28, 24)), faceMat);
    head.scale.set(isTroll ? 1.08 : 0.94, isTroll ? 0.96 : 1.08, 0.96);
    headGroup.add(head);

    const nose = new THREE.Mesh(track(new THREE.ConeGeometry(0.032, 0.08, 8)), faceMat);
    nose.rotation.x = Math.PI * 0.42;
    nose.position.set(0, -0.03, 0.31);
    headGroup.add(nose);

    if (isChad) {
      const jaw = new THREE.Mesh(track(new THREE.BoxGeometry(0.31, 0.16, 0.25)), faceMat);
      jaw.position.set(0, -0.17, 0.075);
      const chinCleft = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 12, 12)), faceMat);
      chinCleft.position.set(0, -0.22, 0.205);
      const beard = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.2, 0.16, 20, 1, false, -1.2, 2.4)), darkMat);
      beard.position.set(0, -0.16, 0.06);
      const hair = new THREE.Mesh(track(makeTrumpHairWaveGeometry()), darkMat);
      hair.scale.set(0.95, 0.85, 1.0);
      hair.position.set(0, 0.16, -0.14);
      headGroup.add(jaw, chinCleft, beard, hair);
      addDesignerAviators(headGroup, 0.045, 0.28, chromeMat, darkMat);
    } else if (isTroll) {
      // Mischievous wide crescent grin & cheek dimples
      const grinCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.24, -0.04, 0.24),
        new THREE.Vector3(-0.1, -0.14, 0.33),
        new THREE.Vector3(0.1, -0.14, 0.33),
        new THREE.Vector3(0.24, -0.04, 0.24),
      ]);
      const grin = new THREE.Mesh(track(new THREE.TubeGeometry(grinCurve, 20, 0.025, 10, false)), darkMat);
      [-1, 1].forEach((side) => {
        const cheek = new THREE.Mesh(track(new THREE.SphereGeometry(0.07, 12, 12)), faceMat);
        cheek.position.set(side * 0.21, -0.02, 0.24);
        headGroup.add(cheek);
      });
      headGroup.add(grin);
      addExpressiveEyes(headGroup, 0.08, 0.29, 0.115, 0.042, 'human', darkMat, -0.22);
    } else if (isWojak) {
      // Cozy crimson cuffed knit beanie
      const beanieMat = track(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.65 }));
      const beanie = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.325, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        beanieMat
      );
      beanie.position.y = 0.04;
      const cuff = new THREE.Mesh(track(new THREE.TorusGeometry(0.305, 0.048, 12, 28)), beanieMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 0.09;
      headGroup.add(beanie, cuff);
      addExpressiveEyes(headGroup, 0.015, 0.295, 0.11, 0.04, 'human', darkMat, 0.18);
    } else if (isDiamond) {
      const hair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.325, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54)),
        darkMat
      );
      headGroup.add(hair);
      addDesignerAviators(headGroup, 0.045, 0.285, chromeMat, glowMat);

      // Oversized glowing faceted diamond fists + hovering gem!
      [-0.44, 0.44].forEach((dx) => {
        const fist = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.145, 0)), glowMat);
        fist.position.set(dx, -0.28, 0.1);
        bodyRoot.add(fist);
      });
      const diamond = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.16, 0)), glowMat);
      diamond.scale.set(0.95, 1.3, 0.95);
      diamond.position.set(0.58, 0.16, 0.16);
      bodyRoot.add(diamond);
      floatingProps.push({ obj: diamond, baseX: 0.58, baseY: 0.16, baseZ: 0.16, phase: 0.2, spin: 1.6 });
    } else {
      addDesignerAviators(headGroup, 0.045, 0.28, secondaryMat, darkMat);
      const arrowGroup = new THREE.Group();
      const shaft = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.34, 0.05)), glowMat);
      shaft.rotation.z = -0.45;
      const tip = new THREE.Mesh(track(new THREE.ConeGeometry(0.09, 0.16, 4)), glowMat);
      tip.position.set(0.1, 0.16, 0);
      tip.rotation.z = -0.45;
      arrowGroup.add(shaft, tip);
      arrowGroup.position.set(0.56, 0.15, 0.15);
      bodyRoot.add(arrowGroup);
      floatingProps.push({ obj: arrowGroup, baseX: 0.56, baseY: 0.15, baseZ: 0.15, phase: 0.4, spin: 0.8 });
    }
  } else if (
    id === 'cr-astro-cadet' ||
    id === 'cr-cosmic-astronaut' ||
    id === 'cr-nebula-sentinel' ||
    id === 'cr-moon-walker' ||
    id === 'cr-star-marine' ||
    id === 'cr-nova-valkyrie' ||
    id === 'cr-silver-surfer'
  ) {
    const isCosmic = id === 'cr-cosmic-astronaut';
    const isNebula = id === 'cr-nebula-sentinel';
    const isMoon = id === 'cr-moon-walker';
    const isMarine = id === 'cr-star-marine';
    const isNova = id === 'cr-nova-valkyrie';
    const isSurfer = id === 'cr-silver-surfer';

    addSculptedCollectorBody({
      torsoMat: isSurfer ? chromeMat : mainMat,
      armMat: isSurfer ? chromeMat : mainMat,
      legMat: isSurfer ? chromeMat : flatPrimaryMat,
      handMat: isSurfer ? chromeMat : secondaryMat,
      beltMat: secondaryMat,
      buckleMat: glowMat,
      capeMat: isNebula ? glowMat : undefined,
      shoulderArmorMat: isSurfer ? undefined : secondaryMat,
      bootColorMat: isSurfer ? chromeMat : secondaryMat,
    });

    if (isSurfer) {
      // Gleaming stellar surfboard angled under feet + cosmic orbit ring
      const board = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.24, 1.05, 10, 20)), chromeMat);
      board.scale.set(1.0, 1.0, 0.18);
      board.rotation.x = Math.PI / 2;
      board.rotation.z = 0.28;
      board.position.set(0, -0.71, 0.04);
      const boardTrim = new THREE.Mesh(track(new THREE.TorusGeometry(0.68, 0.018, 8, 40)), glowMat);
      boardTrim.rotation.set(Math.PI / 2.2, 0.18, 0);
      bodyRoot.add(board, boardTrim);
      haloParts.push(boardTrim);

      headGroup.position.set(0, 0.49, 0);
      const chromeHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 28, 24)), chromeMat);
      headGroup.add(chromeHead);
      addExpressiveEyes(headGroup, 0.03, 0.3, 0.115, 0.05, 'slit');
    } else {
      // Chest Life-Support Telemetry Console + Dual Oxygen Hoses
      const chestBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.25, 0.19, 0.088)), secondaryMat);
      chestBox.position.set(0, 0.01, 0.242);
      const screenPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.09, 0.015)), darkMat);
      screenPlate.position.set(-0.02, 0.02, 0.286);
      const chestLight = new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 12, 12)), glowMat);
      chestLight.position.set(0.085, 0.03, 0.292);
      const chestLight2 = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 10, 10)), goldMat);
      chestLight2.position.set(0.085, -0.03, 0.292);
      bodyRoot.add(chestBox, screenPlate, chestLight, chestLight2);

      [-1, 1].forEach((side) => {
        const hoseCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.12, 0.15, 0.19),
          new THREE.Vector3(side * 0.24, 0.18, 0.02),
          new THREE.Vector3(side * 0.15, 0.06, -0.25),
        ]);
        const hose = new THREE.Mesh(track(new THREE.TubeGeometry(hoseCurve, 14, 0.022, 8, false)), darkMat);
        bodyRoot.add(hose);
      });

      const jetpack = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.42, 0.18)), secondaryMat);
      jetpack.position.set(0, -0.03, -0.28);
      const packVent = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.12, 0.2)), darkMat);
      packVent.position.set(0, 0.06, -0.29);
      bodyRoot.add(jetpack, packVent);
      [-0.1, 0.1].forEach((x) => {
        const nozzle = new THREE.Mesh(track(new THREE.ConeGeometry(0.06, 0.18, 12)), glowMat);
        nozzle.rotation.x = Math.PI;
        nozzle.position.set(x, -0.3, -0.28);
        bodyRoot.add(nozzle);
      });

      headGroup.position.set(0, 0.49, 0);
      const helmet = new THREE.Mesh(track(new THREE.SphereGeometry(0.36, 28, 24)), mainMat);
      const collarRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.24, 0.032, 12, 28)), secondaryMat);
      collarRing.rotation.x = Math.PI / 2;
      collarRing.position.y = -0.24;
      const visorBezel = new THREE.Mesh(track(new THREE.TorusGeometry(0.275, 0.024, 10, 32)), secondaryMat);
      visorBezel.scale.set(1.06, 0.78, 1);
      visorBezel.position.set(0, 0.01, 0.215);
      headGroup.add(helmet, collarRing, visorBezel);

      [-1, 1].forEach((side) => {
        const pod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 16)), secondaryMat);
        pod.rotation.z = Math.PI / 2;
        pod.position.set(side * 0.355, 0.01, 0);
        const podLed = new THREE.Mesh(track(new THREE.SphereGeometry(0.024, 10, 10)), glowMat);
        podLed.position.set(side * 0.39, 0.01, 0.02);
        headGroup.add(pod, podLed);
      });

      const visorMat = track(
        new THREE.MeshPhysicalMaterial({
          color: isCosmic ? '#A855F7' : isNebula || isMarine || isNova ? '#38BDF8' : '#FBBF24',
          emissive: isCosmic ? '#7C3AED' : isNebula || isMarine || isNova ? '#0284C7' : '#B45309',
          emissiveIntensity: 0.48,
          metalness: 0.96,
          roughness: 0.05,
          clearcoat: 1.0,
        })
      );
      const visor = new THREE.Mesh(track(new THREE.SphereGeometry(0.295, 24, 20)), visorMat);
      visor.scale.set(1.06, 0.78, 0.72);
      visor.position.set(0, 0.01, 0.165);
      headGroup.add(visor);

      if (isMoon) {
        const staff = new THREE.Group();
        const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.78, 10)), chromeMat);
        const beacon = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.075, 0)), glowMat);
        beacon.position.y = 0.42;
        staff.add(pole, beacon);
        staff.position.set(0.46, -0.08, 0.16);
        staff.rotation.z = -0.18;
        bodyRoot.add(staff);
        rightPropObj = staff;
      }

      if (isMarine) {
        const launcher = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.085, 0.34, 14)), darkMat);
        launcher.rotation.x = Math.PI / 2;
        launcher.position.set(0.32, 0.26, 0.06);
        const muzzleGlow = new THREE.Mesh(track(new THREE.TorusGeometry(0.072, 0.016, 8, 20)), glowMat);
        muzzleGlow.position.set(0.32, 0.26, 0.23);
        bodyRoot.add(launcher, muzzleGlow);
      }

      if (isNova) {
        const wGeo = track(makeScallopedWingGeometry());
        const lw = new THREE.Mesh(wGeo, glowMat);
        lw.position.set(-0.24, 0.08, -0.24);
        lw.rotation.y = Math.PI - 0.3;
        const rw = new THREE.Mesh(wGeo, glowMat);
        rw.position.set(0.24, 0.08, -0.24);
        rw.rotation.y = 0.3;
        bodyRoot.add(lw, rw);
        leftWing = lw;
        rightWing = rw;
      }

      if (isCosmic) {
        const saturnRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.84, 0.024, 10, 48)), glowMat);
        saturnRing.rotation.set(Math.PI / 2.4, 0.35, 0);
        bodyRoot.add(saturnRing);
        haloParts.push(saturnRing);
      }
    }
  } else if (id === 'cr-ufo-alien' || id === 'cr-galactic-ufo' || id === 'cr-void-alien') {
    const isSaucer = id === 'cr-galactic-ufo';
    const isVoid = id === 'cr-void-alien';
    if (isSaucer) {
      const saucerHull = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.76, 0.44, 0.18, 36)),
        chromeMat
      );
      saucerHull.position.y = -0.25;
      const saucerRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.75, 0.032, 10, 44)), glowMat);
      saucerRim.rotation.x = Math.PI / 2;
      saucerRim.position.y = -0.24;
      const glassDome = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.54, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58)),
        track(
          new THREE.MeshPhysicalMaterial({
            color: '#7DD3FC',
            roughness: 0.06,
            transparent: true,
            opacity: 0.28,
            clearcoat: 1,
          })
        )
      );
      glassDome.position.y = -0.18;
      bodyRoot.add(saucerHull, saucerRim, glassDome);
      haloParts.push(saucerRim);
    } else {
      addSculptedCollectorBody({
        torsoMat: isVoid ? mainMat : secondaryMat,
        armMat: flatPrimaryMat,
        legMat: secondaryMat,
        handMat: flatPrimaryMat,
        capeMat: isVoid ? secondaryMat : undefined,
      });
    }

    headGroup.position.set(0, isSaucer ? 0.25 : 0.48, 0);
    const alienHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.35, 24, 20)), flatPrimaryMat);
    alienHead.scale.set(0.95, 1.15, 0.96);
    headGroup.add(alienHead);

    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.118, 16, 16)), isVoid ? glowMat : pupilMat);
      eye.scale.set(0.75, 1.25, 0.5);
      eye.position.set(side * 0.14, 0.02, 0.29);
      eye.rotation.z = side * 0.28;
      headGroup.add(eye);
      eyes.push(eye);

      const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.02, 0.2, 8)), secondaryMat);
      stem.position.set(side * 0.13, 0.42, 0);
      stem.rotation.z = side * -0.25;
      const orb = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 12, 12)), glowMat);
      orb.position.set(side * 0.17, 0.52, 0);
      headGroup.add(stem, orb);
    });

    if (isVoid) {
      for (let r = 0; r < 3; r++) {
        const ang = (r / 3) * Math.PI * 2;
        const rune = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.08, 0)), glowMat);
        rune.position.set(Math.cos(ang) * 0.64, 0.15, Math.sin(ang) * 0.64);
        bodyRoot.add(rune);
        floatingProps.push({
          obj: rune,
          baseX: Math.cos(ang) * 0.64,
          baseY: 0.15,
          baseZ: Math.sin(ang) * 0.64,
          phase: r * 1.6,
          spin: 1.5,
        });
      }
    }
  } else if (id === 'cr-saturn-bot' || id === 'cr-mars-rover') {
    const isRover = id === 'cr-mars-rover';
    const sphereCore = new THREE.Mesh(
      track(isRover ? new THREE.CylinderGeometry(0.34, 0.38, 0.44, 8) : new THREE.SphereGeometry(0.38, 28, 24)),
      mainMat
    );
    bodyRoot.add(sphereCore);
    const lensRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.16, 0.026, 10, 28)), isRover ? chromeMat : goldMat);
    lensRing.position.set(0, 0.03, 0.35);
    const optic = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 18, 18)), glowMat);
    optic.scale.set(1, 1, 0.5);
    optic.position.set(0, 0.03, 0.34);
    bodyRoot.add(lensRing, optic);
    eyes.push(optic);

    const wingGeo = track(new THREE.BoxGeometry(0.56, 0.22, 0.03));
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(wingGeo, secondaryMat);
      wing.position.set(side * 0.66, 0, 0);
      bodyRoot.add(wing);
      if (side < 0) leftWing = wing;
      else rightWing = wing;
    });

    if (isRover) {
      // Rover dish antenna + 4 planetary tread pods
      const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 10)), chromeMat);
      mast.position.set(0.16, 0.34, -0.05);
      const dish = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.09, 16)), secondaryMat);
      dish.position.set(0.16, 0.46, -0.03);
      dish.rotation.x = 0.7;
      bodyRoot.add(mast, dish);

      [-0.28, 0.28].forEach((wx) => {
        [-0.18, 0.18].forEach((wz) => {
          const wheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14)), darkMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, -0.34, wz);
          bodyRoot.add(wheel);
        });
      });
    } else {
      const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.76, 0.028, 12, 48)), goldMat);
      ring.rotation.set(Math.PI / 2.3, 0.25, 0);
      bodyRoot.add(ring);
      haloParts.push(ring);
    }
  } else if (
    id === 'cr-web-hero' ||
    id === 'cr-bat-vigilante' ||
    id === 'cr-flash-bolt' ||
    id === 'cr-iron-knight' ||
    id === 'cr-infinite-iron' ||
    id === 'cr-thunder-god' ||
    id === 'cr-shield-captain' ||
    id === 'cr-solar-superman' ||
    id === 'cr-shadow-ninja' ||
    id === 'cr-aqua-trident' ||
    id === 'cr-emerald-lantern' ||
    id === 'cr-gamma-titan' ||
    id === 'cr-panther-king' ||
    id === 'cr-mystic-sorcerer' ||
    id === 'cr-star-titan' ||
    id === 'cr-astral-phoenix'
  ) {
    const isBat = id === 'cr-bat-vigilante';
    const isIron = id === 'cr-iron-knight' || id === 'cr-infinite-iron';
    const isThunder = id === 'cr-thunder-god';
    const isShield = id === 'cr-shield-captain';
    const isFlash = id === 'cr-flash-bolt';
    const isSolar = id === 'cr-solar-superman';
    const isWeb = id === 'cr-web-hero';
    const isNinja = id === 'cr-shadow-ninja';
    const isAqua = id === 'cr-aqua-trident';
    const isLantern = id === 'cr-emerald-lantern';
    const isGamma = id === 'cr-gamma-titan';
    const isPanther = id === 'cr-panther-king';
    const isMystic = id === 'cr-mystic-sorcerer';
    const isTitan = id === 'cr-star-titan';
    const isPhoenix = id === 'cr-astral-phoenix';

    const capeMat = isBat
      ? track(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4 }))
      : isThunder || isSolar || isMystic
      ? track(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.42 }))
      : isPhoenix
      ? goldMat
      : undefined;

    addSculptedCollectorBody({
      torsoMat: mainMat,
      armMat:
        isShield || isSolar || isWeb || isGamma || isPanther || isNinja
          ? flatPrimaryMat
          : secondaryMat,
      legMat: isWeb ? secondaryMat : isGamma ? secondaryMat : flatPrimaryMat,
      handMat: isIron || isWeb || isBat || isFlash || isPanther || isNinja || isLantern
        ? flatPrimaryMat
        : isGamma
        ? flatPrimaryMat
        : isTitan
        ? goldMat
        : skinMat,
      capeMat,
      beltMat: isBat || isSolar || isAqua || isTitan ? goldMat : darkMat,
      shoulderArmorMat: isIron || isThunder || isTitan || isPhoenix || isAqua ? secondaryMat : undefined,
    });

    if (isIron) {
      const reactor = new THREE.Mesh(track(new THREE.CylinderGeometry(0.088, 0.088, 0.04, 24)), glowMat);
      reactor.rotation.x = Math.PI / 2;
      reactor.position.set(0, 0.02, 0.265);
      const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.098, 0.02, 10, 28)), goldMat);
      rim.position.set(0, 0.02, 0.275);
      const chestPlateL = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.14, 0.045)), secondaryMat);
      chestPlateL.position.set(-0.14, 0.04, 0.24);
      chestPlateL.rotation.z = -0.18;
      const chestPlateR = chestPlateL.clone();
      chestPlateR.position.x = 0.14;
      chestPlateR.rotation.z = 0.18;
      bodyRoot.add(reactor, rim, chestPlateL, chestPlateR);
    } else if (isFlash) {
      const emblemDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 0.024, 24)), whiteMat);
      emblemDisc.rotation.x = Math.PI / 2;
      emblemDisc.position.set(0, 0.02, 0.264);
      const emblemRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.11, 0.014, 8, 24)), goldMat);
      emblemRim.position.set(0, 0.02, 0.274);
      const bolt = new THREE.Mesh(track(makeBoltGeometry()), glowMat);
      bolt.position.set(0, 0.02, 0.28);
      bodyRoot.add(emblemDisc, emblemRim, bolt);
    } else if (isShield) {
      const star = new THREE.Mesh(track(makeStarGeometry(0.085, 0.036)), whiteMat);
      star.position.set(0, 0.02, 0.272);
      [-0.14, 0.14].forEach((hx) => {
        const strap = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.42, 0.03)), darkMat);
        strap.position.set(hx, -0.02, 0.245);
        bodyRoot.add(strap);
      });
      bodyRoot.add(star);
    } else if (isSolar) {
      const crestPlate = new THREE.Mesh(track(makePentagonCrestGeometry(0.14, 0.16)), goldMat);
      crestPlate.position.set(0, 0.03, 0.265);
      const innerGem = new THREE.Mesh(track(makePentagonCrestGeometry(0.1, 0.115)), secondaryMat);
      innerGem.position.set(0, 0.03, 0.276);
      const sBolt = new THREE.Mesh(track(makeBoltGeometry()), goldMat);
      sBolt.scale.setScalar(0.75);
      sBolt.position.set(0, 0.03, 0.292);
      bodyRoot.add(crestPlate, innerGem, sBolt);
    } else if (isBat) {
      const batCrest = new THREE.Mesh(track(makeBatCrestGeometry()), goldMat);
      batCrest.position.set(0, 0.03, 0.268);
      bodyRoot.add(batCrest);
      for (let i = -2; i <= 2; i++) {
        if (i === 0) continue;
        const cap = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.022, 0.032, 4, 8)), goldMat);
        cap.position.set(i * 0.085, -0.32, 0.242);
        bodyRoot.add(cap);
      }
    } else if (isWeb) {
      const spiderCore = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.048, 0)), darkMat);
      spiderCore.scale.set(0.75, 1.35, 0.4);
      spiderCore.position.set(0, 0.03, 0.268);
      bodyRoot.add(spiderCore);
      [-1, 1].forEach((side) => {
        [-0.04, 0.04].forEach((ly, row) => {
          const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.016, 0.02)), darkMat);
          leg.position.set(side * 0.068, 0.03 + ly, 0.264);
          leg.rotation.z = side * (row === 0 ? -0.45 : 0.45);
          bodyRoot.add(leg);
        });
      });
    } else if (isThunder) {
      [-0.14, 0.14].forEach((dx) => {
        [-0.08, 0.04].forEach((dy) => {
          const disc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, 0.022, 18)), chromeMat);
          disc.rotation.x = Math.PI / 2;
          disc.position.set(dx, dy, 0.255);
          bodyRoot.add(disc);
        });
      });
    } else if (isLantern) {
      const ringBadge = new THREE.Mesh(track(new THREE.TorusGeometry(0.085, 0.02, 10, 24)), glowMat);
      ringBadge.position.set(0, 0.03, 0.27);
      const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.022, 0.022)), glowMat);
      topBar.position.set(0, 0.11, 0.27);
      const botBar = topBar.clone();
      botBar.position.y = -0.05;
      bodyRoot.add(ringBadge, topBar, botBar);

      const lantern = new THREE.Group();
      const lCore = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.09, 0.18, 12)), glowMat);
      const lRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.085, 0.015, 8, 18)), darkMat);
      lRim.rotation.x = Math.PI / 2;
      lantern.add(lCore, lRim);
      lantern.position.set(0.55, 0.14, 0.16);
      bodyRoot.add(lantern);
      floatingProps.push({ obj: lantern, baseX: 0.55, baseY: 0.14, baseZ: 0.16, phase: 0.2, spin: 1.2 });
    } else if (isPanther) {
      const collar = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.022, 10, 28)), glowMat);
      collar.rotation.x = Math.PI / 2.15;
      collar.position.set(0, 0.17, 0.045);
      bodyRoot.add(collar);
      for (let t = -3; t <= 3; t++) {
        const fang = new THREE.Mesh(track(new THREE.ConeGeometry(0.018, 0.065, 4)), glowMat);
        fang.rotation.z = Math.PI;
        fang.position.set(t * 0.045, 0.09 - Math.abs(t) * 0.01, 0.248);
        bodyRoot.add(fang);
      }
    } else if (isMystic) {
      const amulet = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.065, 0)), goldMat);
      amulet.position.set(0, 0.04, 0.268);
      bodyRoot.add(amulet);

      [-0.48, 0.48].forEach((mx, idx) => {
        const mandala = new THREE.Group();
        const r1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.014, 8, 24)), glowMat);
        const r2 = new THREE.Mesh(track(new THREE.TorusGeometry(0.12, 0.012, 8, 16)), goldMat);
        mandala.add(r1, r2);
        mandala.position.set(mx, -0.05, 0.22);
        bodyRoot.add(mandala);
        floatingProps.push({ obj: mandala, baseX: mx, baseY: -0.05, baseZ: 0.22, phase: idx * 1.4, spin: idx === 0 ? 2.2 : -2.2 });
      });
    } else if (isTitan) {
      // Infinity Gauntlet on right hand inlaid with 6 colored glowing gems!
      const gauntlet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.105, 0.095, 0.22, 14)), goldMat);
      gauntlet.position.set(0.42, -0.22, 0.08);
      bodyRoot.add(gauntlet);
      const gemCols = ['#EF4444', '#38BDF8', '#A855F7', '#F97316', '#22C55E', '#FACC15'];
      gemCols.forEach((gc, gi) => {
        const gem = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.025, 10, 10)),
          track(new THREE.MeshStandardMaterial({ color: gc, emissive: gc, emissiveIntensity: 1.6 }))
        );
        gem.position.set(0.42 + (gi - 2.5) * 0.028, -0.26, 0.175);
        bodyRoot.add(gem);
      });
    } else if (isGamma) {
      // Gamma-charged oversized fists
      [-0.44, 0.44].forEach((gx) => {
        const bigFist = new THREE.Mesh(track(new THREE.SphereGeometry(0.125, 16, 16)), flatPrimaryMat);
        bigFist.position.set(gx, -0.27, 0.08);
        bodyRoot.add(bigFist);
      });
    }

    headGroup.position.set(0, 0.49, 0);
    const headBaseMat =
      isThunder || isSolar || isShield || isAqua || isMystic ? skinMat : flatPrimaryMat;
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 28, 24)), headBaseMat);
    headGroup.add(head);

    if (isIron) {
      const maskPlate = new THREE.Mesh(track(makeFaceMaskPlateGeometry()), secondaryMat);
      maskPlate.position.set(0, 0.01, 0.245);
      const chinGuard = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.11, 0.08, 16)), flatPrimaryMat);
      chinGuard.position.set(0, -0.22, 0.22);
      headGroup.add(maskPlate, chinGuard);
      addExpressiveEyes(headGroup, 0.045, 0.315, 0.105, 0.052, 'slit');
    } else if (isBat || isPanther) {
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(track(new THREE.ConeGeometry(0.068, isPanther ? 0.2 : 0.28, 4)), flatPrimaryMat);
        ear.position.set(side * 0.2, isPanther ? 0.32 : 0.36, 0);
        ear.rotation.z = side * (isPanther ? -0.22 : -0.08);
        headGroup.add(ear);
      });
      if (isBat) {
        const jawOpen = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 18, 14)), skinMat);
        jawOpen.scale.set(1.05, 0.72, 0.72);
        jawOpen.position.set(0, -0.14, 0.185);
        const noseGuard = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.08, 0.05)), flatPrimaryMat);
        noseGuard.position.set(0, -0.02, 0.31);
        headGroup.add(jawOpen, noseGuard);
      }
      addExpressiveEyes(headGroup, 0.055, 0.31, 0.115, 0.055, 'slit');
    } else if (isWeb) {
      const frameGeo = track(makeHeroEyeLensGeometry(1.18));
      const innerGeo = track(makeHeroEyeLensGeometry(0.92));
      [-1, 1].forEach((side) => {
        const eyeGrp = new THREE.Group();
        const frame = new THREE.Mesh(frameGeo, darkMat);
        const lens = new THREE.Mesh(innerGeo, whiteMat);
        lens.position.z = 0.01;
        eyeGrp.add(frame, lens);
        if (side < 0) eyeGrp.scale.x = -1;
        eyeGrp.position.set(side * 0.13, 0.04, 0.295);
        eyeGrp.rotation.y = side * 0.24;
        headGroup.add(eyeGrp);
        eyes.push(eyeGrp);
      });
    } else if (isFlash) {
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(track(makeBoltGeometry()), goldMat);
        wing.position.set(side * 0.33, 0.08, 0);
        wing.rotation.y = side * Math.PI * 0.45;
        headGroup.add(wing);
      });
      const chinStrap = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.022, 8, 22, Math.PI)), flatPrimaryMat);
      chinStrap.rotation.x = Math.PI * 0.65;
      chinStrap.position.set(0, -0.15, 0.16);
      headGroup.add(chinStrap);
      addExpressiveEyes(headGroup, 0.04, 0.31, 0.11, 0.05, 'slit');
    } else if (isThunder) {
      const helm = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.34, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        chromeMat
      );
      const browRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.332, 0.02, 8, 32)), chromeMat);
      browRim.rotation.x = Math.PI / 2;
      browRim.position.y = 0.04;
      const beard = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 16, 14)), goldMat);
      beard.scale.set(1.0, 0.85, 0.82);
      beard.position.set(0, -0.16, 0.11);
      headGroup.add(helm, browRim, beard);
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(track(makeScallopedWingGeometry()), whiteMat);
        wing.scale.set(0.32, 0.5, 0.6);
        wing.position.set(side * 0.32, 0.14, 0);
        wing.rotation.y = side < 0 ? Math.PI : 0;
        headGroup.add(wing);
      });
      addExpressiveEyes(headGroup, 0.02, 0.3, 0.115, 0.048, 'slit');

      const hammer = new THREE.Group();
      const handle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.026, 0.42, 12)), goldMat);
      const grip = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 12)), darkMat);
      grip.position.y = -0.08;
      const block = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 8)), chromeMat);
      block.rotation.z = Math.PI / 2;
      block.position.y = 0.2;
      hammer.add(handle, grip, block);
      hammer.position.set(0.46, -0.1, 0.18);
      hammer.rotation.z = -0.35;
      bodyRoot.add(hammer);
      rightPropObj = hammer;
    } else if (isShield) {
      const helm = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.34, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        flatPrimaryMat
      );
      const chinStrap = new THREE.Mesh(track(new THREE.TorusGeometry(0.2, 0.018, 8, 22, Math.PI)), darkMat);
      chinStrap.rotation.x = Math.PI * 0.65;
      chinStrap.position.set(0, -0.15, 0.14);
      headGroup.add(helm, chinStrap);
      addExpressiveEyes(headGroup, 0.02, 0.3, 0.115, 0.048, 'human', darkMat, 0.12);

      const shield = new THREE.Group();
      const sOuter = new THREE.Mesh(track(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 34)), secondaryMat);
      const sMid = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.24, 0.046, 34)), whiteMat);
      const sCenter = new THREE.Mesh(track(new THREE.CylinderGeometry(0.145, 0.145, 0.052, 34)), flatPrimaryMat);
      const sStar = new THREE.Mesh(track(makeStarGeometry(0.09, 0.038)), whiteMat);
      sStar.rotation.x = -Math.PI / 2;
      sStar.position.y = 0.032;
      shield.add(sOuter, sMid, sCenter, sStar);
      shield.rotation.x = Math.PI / 2;
      shield.rotation.z = 0.25;
      shield.position.set(-0.46, -0.05, 0.2);
      bodyRoot.add(shield);
      leftPropObj = shield;
    } else if (isNinja) {
      const headband = new THREE.Mesh(track(new THREE.TorusGeometry(0.325, 0.036, 10, 32)), secondaryMat);
      headband.rotation.x = Math.PI / 2;
      headband.position.y = 0.13;
      const tail1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.28, 0.016)), secondaryMat);
      tail1.position.set(0.08, 0.05, -0.35);
      tail1.rotation.z = 0.28;
      headGroup.add(headband, tail1);
      addExpressiveEyes(headGroup, 0.035, 0.31, 0.11, 0.048, 'slit');

      [-1, 1].forEach((side) => {
        const blade = new THREE.Group();
        const steel = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 0.54, 0.012)), chromeMat);
        steel.position.y = 0.25;
        const hilt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 8)), secondaryMat);
        blade.add(steel, hilt);
        blade.position.set(side * 0.42, -0.1, 0.16);
        blade.rotation.z = side * -0.45;
        bodyRoot.add(blade);
      });
    } else if (isAqua) {
      const hair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.335, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        goldMat
      );
      const tiara = new THREE.Mesh(track(new THREE.ConeGeometry(0.05, 0.13, 4)), goldMat);
      tiara.position.set(0, 0.28, 0.24);
      headGroup.add(hair, tiara);
      addExpressiveEyes(headGroup, 0.025, 0.3, 0.115, 0.048, 'human', goldMat, 0.14);

      const trident = new THREE.Group();
      const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 10)), goldMat);
      const cross = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.028, 0.028)), glowMat);
      cross.position.y = 0.42;
      trident.add(shaft, cross);
      [-0.09, 0, 0.09].forEach((px) => {
        const prong = new THREE.Mesh(track(new THREE.ConeGeometry(0.024, 0.18, 6)), glowMat);
        prong.position.set(px, 0.51, 0);
        trident.add(prong);
      });
      trident.position.set(0.46, -0.02, 0.14);
      trident.rotation.z = -0.18;
      bodyRoot.add(trident);
      rightPropObj = trident;
    } else if (isLantern) {
      const hair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.335, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        darkMat
      );
      const mask = new THREE.Mesh(track(makeCurvedVisorGeometry(0.33, 0.095, Math.PI * 0.52)), glowMat);
      mask.position.set(0, 0.04, 0.01);
      headGroup.add(hair, mask);
    } else if (isGamma) {
      const brow = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.07, 0.09)), flatPrimaryMat);
      brow.position.set(0, 0.12, 0.26);
      const hair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.34, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        darkMat
      );
      headGroup.add(brow, hair);
      addExpressiveEyes(headGroup, 0.03, 0.305, 0.115, 0.048, 'slit');
    } else if (isMystic) {
      const hair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.335, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        darkMat
      );
      const goatee = new THREE.Mesh(track(new THREE.ConeGeometry(0.08, 0.12, 8)), darkMat);
      goatee.rotation.z = Math.PI;
      goatee.position.set(0, -0.22, 0.24);
      headGroup.add(hair, goatee);
      addExpressiveEyes(headGroup, 0.03, 0.3, 0.115, 0.046, 'human', darkMat, 0.16);
    } else if (isTitan) {
      const helm = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.34, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.54)),
        goldMat
      );
      const crest = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.18, 0.24)), goldMat);
      crest.position.set(0, 0.32, 0.04);
      headGroup.add(helm, crest);
      addExpressiveEyes(headGroup, 0.03, 0.305, 0.115, 0.05, 'slit');
    } else if (isPhoenix) {
      const crownRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.24, 0.022, 10, 32)), glowMat);
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.set(0, 0.42, 0);
      headGroup.add(crownRing);
      haloParts.push(crownRing);
      addExpressiveEyes(headGroup, 0.03, 0.31, 0.115, 0.052, 'slit');
    } else if (isSolar) {
      const hair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.34, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        darkMat
      );
      const curl = new THREE.Mesh(track(new THREE.TorusGeometry(0.06, 0.02, 8, 16, Math.PI)), darkMat);
      curl.position.set(0.04, 0.18, 0.3);
      const jaw = new THREE.Mesh(track(new THREE.SphereGeometry(0.21, 16, 14)), skinMat);
      jaw.scale.set(0.95, 0.72, 0.85);
      jaw.position.set(0, -0.14, 0.1);
      headGroup.add(hair, curl, jaw);
      addExpressiveEyes(headGroup, 0.03, 0.3, 0.115, 0.05, 'slit');
    }

    if (id === 'cr-infinite-iron' || isPhoenix) {
      const wGeo = track(makeScallopedWingGeometry());
      const lw = new THREE.Mesh(wGeo, glowMat);
      lw.position.set(-0.24, 0.08, -0.24);
      lw.rotation.y = Math.PI - 0.3;
      const rw = new THREE.Mesh(wGeo, glowMat);
      rw.position.set(0.24, 0.08, -0.24);
      rw.rotation.y = 0.3;
      bodyRoot.add(lw, rw);
      leftWing = lw;
      rightWing = rw;
    }
  } else {
    // =========================================================================
    // WORLD & CRYPTO ICONS (Trump, Durov, Elon, Vitalik, CZ, Satoshi, Saylor, Zuck, MrBeast, Keanu, TON Whale)
    // =========================================================================
    const isTrump = id === 'cr-donald-trump' || id === 'cr-golden-trump';
    const isDurov =
      id === 'cr-pavel-durov' ||
      id === 'cr-cyber-durov' ||
      id === 'cr-telegram-founder' ||
      id === 'cr-diamond-durov';
    const isElon = id === 'cr-elon-mars' || id === 'cr-genesis-elon';
    const isVitalik = id === 'cr-vitalik-eth';
    const isSatoshi = id === 'cr-satoshi-oracle';
    const isTonWhale = id === 'cr-ton-architect';
    const isSaylor = id === 'cr-michael-saylor';
    const isZuck = id === 'cr-zuck-meta';
    const isBeast = id === 'cr-mrbeast-gold';
    const isKeanu = id === 'cr-keanu-cyber';

    const crimsonTieMat = track(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.28 }));
    const goldTieMat = track(new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.22 }));
    const suitMat =
      isTrump || isTonWhale || isSaylor || id === 'cr-genesis-elon'
        ? mainMat
        : isDurov && id === 'cr-pavel-durov'
        ? darkMat
        : mainMat;

    addSculptedCollectorBody({
      torsoMat: suitMat,
      armMat: suitMat,
      legMat: darkMat,
      shirtAndTieMat: isTrump
        ? crimsonTieMat
        : id === 'cr-cz-binance' || isSaylor || isTonWhale
        ? goldTieMat
        : undefined,
      lapels: isTrump || id === 'cr-cz-binance' || isSaylor || isTonWhale,
      suitButtons: isTrump || id === 'cr-cz-binance' || isSaylor || isTonWhale,
      capeMat: id === 'cr-genesis-elon' ? crimsonTieMat : undefined,
      shoulderArmorMat:
        id === 'cr-cyber-durov' || id === 'cr-genesis-elon' || id === 'cr-diamond-durov'
          ? glowMat
          : undefined,
    });

    headGroup.position.set(0, 0.49, 0);
    const face = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.32, 28, 24)),
      id === 'cr-diamond-durov' ? mainMat : skinMat
    );
    face.scale.set(0.96, 1.07, 0.96);
    headGroup.add(face);

    const nose = new THREE.Mesh(track(new THREE.ConeGeometry(0.032, 0.08, 8)), skinMat);
    nose.rotation.x = Math.PI * 0.42;
    nose.position.set(0, -0.03, 0.32);
    headGroup.add(nose);
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 10, 10)), skinMat);
      ear.scale.set(0.55, 1.0, 0.75);
      ear.position.set(side * 0.31, -0.01, 0);
      headGroup.add(ear);
    });

    if (isTrump) {
      const trumpHairMat = track(
        new THREE.MeshPhysicalMaterial({
          color: '#FBBF24',
          roughness: 0.28,
          metalness: id === 'cr-golden-trump' ? 0.85 : 0.2,
          clearcoat: 0.45,
        })
      );
      const hairDome = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.335, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        trumpHairMat
      );
      const pompadour = new THREE.Mesh(track(makeTrumpHairWaveGeometry()), trumpHairMat);
      pompadour.position.set(0.01, 0.14, -0.04);
      pompadour.rotation.z = -0.08;
      const chin = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 16, 12)), skinMat);
      chin.scale.set(1.02, 0.68, 0.75);
      chin.position.set(0, -0.15, 0.13);
      headGroup.add(hairDome, pompadour, chin);

      addExpressiveEyes(headGroup, 0.03, 0.3, 0.115, 0.048, 'human', trumpHairMat, 0.15);

      const pin = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.038, 0.024)), goldMat);
      pin.position.set(0.135, 0.085, 0.255);
      bodyRoot.add(pin);

      if (id === 'cr-golden-trump') {
        const crown = new THREE.Group();
        crown.position.set(0, 0.52, 0);
        const cRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.19, 0.025, 10, 28)), goldMat);
        cRing.rotation.x = Math.PI / 2;
        crown.add(cRing);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const sp = new THREE.Mesh(track(new THREE.ConeGeometry(0.042, 0.13, 4)), glowMat);
          sp.position.set(Math.cos(a) * 0.19, 0.08, Math.sin(a) * 0.19);
          crown.add(sp);
        }
        headGroup.add(crown);
        floatingProps.push({ obj: crown, baseX: 0, baseY: 0.52, baseZ: 0, phase: 0, spin: 0.9 });
      }
    } else if (isDurov) {
      const collar = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.132, 0.148, 0.115, 22)),
        id === 'cr-telegram-founder' ? goldMat : darkMat
      );
      collar.position.set(0, 0.2, 0);
      const collarRib = new THREE.Mesh(track(new THREE.TorusGeometry(0.136, 0.018, 10, 24)), darkMat);
      collarRib.rotation.x = Math.PI / 2;
      collarRib.position.set(0, 0.25, 0);
      bodyRoot.add(collar, collarRib);

      const hair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.335, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.54)),
        darkMat
      );
      const hairSweep = new THREE.Mesh(track(makeTrumpHairWaveGeometry()), darkMat);
      hairSweep.scale.set(0.92, 0.72, 0.96);
      hairSweep.position.set(0, 0.15, -0.11);
      headGroup.add(hair, hairSweep);

      if (id === 'cr-cyber-durov' || id === 'cr-diamond-durov') {
        const visor = new THREE.Mesh(track(makeCurvedVisorGeometry(0.335, 0.11, Math.PI * 0.58)), glowMat);
        visor.position.set(0, 0.045, 0.01);
        const visorFrame = new THREE.Mesh(track(new THREE.TorusGeometry(0.338, 0.014, 8, 28, Math.PI * 0.58)), chromeMat);
        visorFrame.rotation.x = Math.PI / 2;
        visorFrame.rotation.z = Math.PI * 0.21;
        visorFrame.position.set(0, 0.1, 0.01);
        headGroup.add(visor, visorFrame);

        const wGeo = track(makeScallopedWingGeometry());
        const lw = new THREE.Mesh(wGeo, glowMat);
        lw.position.set(-0.24, 0.08, -0.24);
        lw.rotation.y = Math.PI - 0.3;
        const rw = new THREE.Mesh(wGeo, glowMat);
        rw.position.set(0.24, 0.08, -0.24);
        rw.rotation.y = 0.3;
        bodyRoot.add(lw, rw);
        leftWing = lw;
        rightWing = rw;

        if (id === 'cr-diamond-durov') {
          const crown = new THREE.Group();
          crown.position.set(0, 0.5, 0);
          const cRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.024, 10, 28)), goldMat);
          cRing.rotation.x = Math.PI / 2;
          crown.add(cRing);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const sp = new THREE.Mesh(track(new THREE.ConeGeometry(0.038, 0.12, 4)), glowMat);
            sp.position.set(Math.cos(a) * 0.18, 0.075, Math.sin(a) * 0.18);
            crown.add(sp);
          }
          headGroup.add(crown);
          floatingProps.push({ obj: crown, baseX: 0, baseY: 0.5, baseZ: 0, phase: 0, spin: 0.9 });
        }
      } else {
        addDesignerAviators(headGroup, 0.045, 0.295, goldMat, darkMat);
      }

      if (id === 'cr-telegram-founder') {
        const notCoin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, 0.038, 28)), goldMat);
        notCoin.rotation.x = Math.PI / 2;
        notCoin.position.set(-0.52, 0.16, 0.16);
        bodyRoot.add(notCoin);
        floatingProps.push({ obj: notCoin, baseX: -0.52, baseY: 0.16, baseZ: 0.16, phase: 0.7, spin: 1.6 });
      }

      const planeMat = track(
        new THREE.MeshPhysicalMaterial({
          color: '#38AFFF',
          emissive: '#0284C7',
          emissiveIntensity: 1.45,
          roughness: 0.08,
          metalness: 0.35,
          clearcoat: 1,
        })
      );
      const planeMesh = new THREE.Mesh(track(makePaperPlaneGeometry()), planeMat);
      planeMesh.position.set(0.55, 0.18, 0.16);
      planeMesh.rotation.set(0.2, -0.35, -0.3);
      bodyRoot.add(planeMesh);
      floatingProps.push({
        obj: planeMesh,
        baseX: 0.55,
        baseY: 0.18,
        baseZ: 0.16,
        phase: 0.2,
        spin: 1.4,
        figure8: true,
      });
    } else if (isSatoshi) {
      const hood = new THREE.Mesh(track(new THREE.SphereGeometry(0.38, 24, 20)), darkMat);
      hood.scale.set(1.05, 1.09, 1.06);
      const hoodFold = new THREE.Mesh(track(new THREE.TorusGeometry(0.295, 0.045, 12, 32)), darkMat);
      hoodFold.position.set(0, 0.01, 0.22);
      const visor = new THREE.Mesh(track(makeCurvedVisorGeometry(0.355, 0.105, Math.PI * 0.5)), glowMat);
      visor.position.set(0, 0.04, 0.025);
      headGroup.add(hood, hoodFold, visor);

      const sigil = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.075, 0)), glowMat);
      sigil.scale.set(0.85, 1.25, 0.35);
      sigil.position.set(0, 0.02, 0.265);
      bodyRoot.add(sigil);

      const coin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.155, 0.155, 0.042, 28)), goldMat);
      coin.rotation.x = Math.PI / 2;
      const coinRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.135, 0.015, 8, 28)), glowMat);
      const coinGrp = new THREE.Group();
      coinGrp.add(coin, coinRim);
      coinGrp.position.set(0.55, 0.16, 0.15);
      bodyRoot.add(coinGrp);
      floatingProps.push({ obj: coinGrp, baseX: 0.55, baseY: 0.16, baseZ: 0.15, phase: 0.5, spin: 1.7 });
    } else if (isTonWhale) {
      const crown = new THREE.Group();
      crown.position.set(0, 0.45, 0);
      const cRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.022, 10, 28)), goldMat);
      cRing.rotation.x = Math.PI / 2;
      crown.add(cRing);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const sp = new THREE.Mesh(track(new THREE.ConeGeometry(0.036, 0.11, 4)), glowMat);
        sp.position.set(Math.cos(a) * 0.18, 0.07, Math.sin(a) * 0.18);
        crown.add(sp);
      }
      headGroup.add(crown);
      addDesignerAviators(headGroup, 0.045, 0.295, goldMat, darkMat);

      const tonGem = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.15, 0)), glowMat);
      tonGem.position.set(0.55, 0.16, 0.16);
      bodyRoot.add(tonGem);
      floatingProps.push({ obj: tonGem, baseX: 0.55, baseY: 0.16, baseZ: 0.16, phase: 0.2, spin: 1.4 });
    } else if (isSaylor) {
      const hair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.335, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        chromeMat
      );
      headGroup.add(hair);
      addExpressiveEyes(headGroup, 0.035, 0.305, 0.115, 0.052, 'slit');

      // Laser eye beams!
      [-0.115, 0.115].forEach((lx) => {
        const laser = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.028, 0.32, 10)), glowMat);
        laser.rotation.x = Math.PI / 2;
        laser.position.set(lx, 0.035, 0.46);
        headGroup.add(laser);
      });

      const btcCoin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 28)), goldMat);
      btcCoin.rotation.x = Math.PI / 2;
      btcCoin.position.set(0.56, 0.16, 0.16);
      bodyRoot.add(btcCoin);
      floatingProps.push({ obj: btcCoin, baseX: 0.56, baseY: 0.16, baseZ: 0.16, phase: 0.3, spin: 1.6 });
    } else if (isZuck) {
      const curlyHair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.34, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54)),
        track(new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.55 }))
      );
      const visor = new THREE.Mesh(track(makeCurvedVisorGeometry(0.34, 0.11, Math.PI * 0.56)), glowMat);
      visor.position.set(0, 0.04, 0.01);
      const chain = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.02, 10, 28)), goldMat);
      chain.rotation.x = Math.PI / 2.15;
      chain.position.set(0, 0.17, 0.055);
      headGroup.add(curlyHair, visor);
      bodyRoot.add(chain);
    } else if (isBeast) {
      const hair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.335, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        track(new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.45 }))
      );
      headGroup.add(hair);
      addExpressiveEyes(headGroup, 0.03, 0.3, 0.115, 0.048, 'human', darkMat, 0.12);

      // Sleek 24K golden USDT briefcase!
      const briefcase = new THREE.Group();
      const box = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.24, 0.1)), goldMat);
      const handle = new THREE.Mesh(track(new THREE.TorusGeometry(0.06, 0.014, 8, 16, Math.PI)), darkMat);
      handle.position.y = 0.13;
      briefcase.add(box, handle);
      briefcase.position.set(0.45, -0.26, 0.14);
      briefcase.rotation.y = -0.3;
      bodyRoot.add(briefcase);
      rightPropObj = briefcase;
    } else if (isKeanu) {
      const longHair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.35, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.65)),
        darkMat
      );
      longHair.position.y = 0.02;
      headGroup.add(longHair);
      addDesignerAviators(headGroup, 0.045, 0.295, chromeMat, darkMat);

      const neonKatana = new THREE.Group();
      const blade = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.68, 0.016)), glowMat);
      blade.position.y = 0.32;
      const hilt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.18, 10)), darkMat);
      neonKatana.add(blade, hilt);
      neonKatana.position.set(0.46, -0.08, 0.16);
      neonKatana.rotation.z = -0.38;
      bodyRoot.add(neonKatana);
      rightPropObj = neonKatana;
    } else {
      const hair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.335, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        darkMat
      );
      headGroup.add(hair);
      addExpressiveEyes(headGroup, 0.03, 0.3, 0.115, 0.046, 'human', darkMat, 0.1);

      if (isVitalik || id === 'cr-cz-binance') {
        const zipper = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, 0.42, 0.02)), chromeMat);
        zipper.position.set(0, -0.08, 0.255);
        bodyRoot.add(zipper);

        const rimGeo = track(new THREE.TorusGeometry(0.082, 0.012, 8, 24));
        [-1, 1].forEach((side) => {
          const rim = new THREE.Mesh(rimGeo, darkMat);
          rim.position.set(side * 0.115, 0.03, 0.315);
          headGroup.add(rim);
        });
        const bridge = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 0.012, 0.014)), darkMat);
        bridge.position.set(0, 0.03, 0.318);
        headGroup.add(bridge);

        const gem = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.145, 0)), glowMat);
        gem.scale.set(0.8, 1.35, 0.8);
        gem.position.set(0.55, 0.16, 0.16);
        bodyRoot.add(gem);
        floatingProps.push({ obj: gem, baseX: 0.55, baseY: 0.16, baseZ: 0.16, phase: 0.3, spin: 1.5 });
      }

      if (isElon) {
        const zipper = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 0.44, 0.02)), chromeMat);
        zipper.position.set(0, -0.08, 0.255);
        const marsPatch = new THREE.Mesh(track(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 18)), glowMat);
        marsPatch.rotation.x = Math.PI / 2;
        marsPatch.position.set(-0.13, 0.04, 0.24);
        bodyRoot.add(zipper, marsPatch);

        const rocketMat = id === 'cr-genesis-elon' ? goldMat : chromeMat;
        const rocket = new THREE.Group();
        const hull = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.068, 0.38, 18)), rocketMat);
        const noseCone = new THREE.Mesh(track(new THREE.ConeGeometry(0.06, 0.15, 18)), rocketMat);
        noseCone.position.y = 0.26;
        const thrust = new THREE.Mesh(track(new THREE.ConeGeometry(0.048, 0.13, 12)), glowMat);
        thrust.rotation.x = Math.PI;
        thrust.position.y = -0.23;
        rocket.add(hull, noseCone, thrust);
        for (let f = 0; f < 4; f++) {
          const fin = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.11, 0.014)), darkMat);
          const ang = (f / 4) * Math.PI * 2;
          fin.position.set(Math.cos(ang) * 0.068, -0.11, Math.sin(ang) * 0.068);
          fin.rotation.y = -ang;
          rocket.add(fin);
        }
        rocket.position.set(0.55, 0.14, 0.16);
        bodyRoot.add(rocket);
        floatingProps.push({ obj: rocket, baseX: 0.55, baseY: 0.14, baseZ: 0.16, phase: 0.1, spin: 1.0 });
      }
    }
  }

  // Subtle floating showcase base ring
  const baseRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.58, 0.016, 10, 48)),
    track(
      new THREE.MeshStandardMaterial({
        color: accentCol,
        emissive: accentCol,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.5,
      })
    )
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = -0.7;
  bodyRoot.add(baseRing);
  haloParts.push(baseRing);

  // Tap/Reaction Spark Burst
  const burstGroup = new THREE.Group();
  const burstGeo = track(new THREE.OctahedronGeometry(0.048, 0));
  const burstMat = track(
    new THREE.MeshStandardMaterial({
      color: accentCol,
      emissive: accentCol,
      emissiveIntensity: 2.0,
      transparent: true,
      opacity: 0,
    })
  );
  const sparkVectors: THREE.Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const spark = new THREE.Mesh(burstGeo, burstMat);
    burstGroup.add(spark);
    sparkVectors.push(new THREE.Vector3(Math.cos(a), 0.25 + (i % 3) * 0.25, Math.sin(a)).normalize());
  }
  group.add(burstGroup);

  const baseScale = Math.max(0.85, Math.min(1.22, creature.scale || 1));
  group.scale.setScalar(baseScale);

  return {
    group,
    bodyRoot,
    headGroup,
    leftWing,
    rightWing,
    tailGroup,
    tentacles,
    haloParts,
    eyes,
    burstGroup,
    burstMat,
    creature,
    update: (elapsed: number, tapImpulse: number, specialImpulse: number) => {
      const tapSin = Math.sin(tapImpulse * Math.PI);
      const specSin = Math.sin(specialImpulse * Math.PI);

      // Unique per-character choreography!
      let bodyY = Math.sin(elapsed * 2.1) * 0.04 + tapSin * 0.16 + specSin * 0.24;
      let bodyRotY = Math.sin(elapsed * 0.85) * 0.08 + specialImpulse * Math.PI * 2;
      let bodyRotZ = Math.sin(elapsed * 1.3) * 0.03;
      let headRotX = Math.sin(elapsed * 1.6) * 0.03 - tapImpulse * 0.12;
      let headRotY = Math.sin(elapsed * 1.2) * 0.09;
      let headRotZ = Math.cos(elapsed * 1.0) * 0.04;

      if (id === 'cr-pepe-frog' || id === 'cr-clown-pepe' || id === 'cr-platinum-pepe') {
        bodyY = Math.max(0, Math.sin(elapsed * 1.8)) * 0.03 + tapSin * 0.22 + specSin * 0.28;
        headRotX = Math.sin(elapsed * 1.4) * 0.05 - tapSin * 0.2;
        if (throatPouch) {
          const puff = 1 + (Math.sin(elapsed * 2.6) * 0.5 + 0.5) * 0.22 + tapSin * 0.35;
          throatPouch.scale.set(1.15 * puff, 0.65 * puff, 0.9 * puff);
        }
      } else if (
        id === 'cr-doge-shiba' ||
        id === 'cr-cheems-bonk' ||
        id === 'cr-laika-cosmo' ||
        id === 'cr-singularity-doge' ||
        id === 'cr-comet-fox'
      ) {
        headRotZ = Math.sin(elapsed * 1.9) * 0.14 + tapSin * 0.18;
        headRotY = Math.sin(elapsed * 2.3) * 0.14;
        if (tailGroup) {
          tailGroup.rotation.y = Math.sin(elapsed * (9.5 + tapImpulse * 8)) * 0.28;
        }
        if (rightPropObj) {
          rightPropObj.rotation.z = -0.45 - tapSin * 0.9;
          rightPropObj.rotation.x = 0.25 + tapSin * 0.55;
        }
      } else if (id === 'cr-pop-cat' || id === 'cr-nyan-cat') {
        bodyY = Math.abs(Math.sin(elapsed * 3.2)) * 0.05 + tapSin * 0.2;
        headRotX = -Math.abs(Math.sin(elapsed * 3.2)) * 0.08 - tapSin * 0.22;
        if (popMouthGroup) {
          const pop = 0.65 + (Math.sin(elapsed * 3.2) * 0.5 + 0.5) * 0.65 + tapSin * 0.6;
          popMouthGroup.scale.set(0.9 + pop * 0.2, pop, 1);
        }
      } else if (id === 'cr-donald-trump' || id === 'cr-golden-trump') {
        bodyRotY = Math.sin(elapsed * 0.7) * 0.14 + specialImpulse * Math.PI * 2;
        headRotY = Math.sin(elapsed * 1.4) * 0.16;
        if (tentacles[1]) {
          tentacles[1].rotation.x = -0.55 - Math.sin(elapsed * 4.2) * 0.22 - tapSin * 0.5;
          tentacles[1].rotation.z = 0.28 + Math.cos(elapsed * 3.5) * 0.08;
        }
      } else if (
        id === 'cr-pavel-durov' ||
        id === 'cr-cyber-durov' ||
        id === 'cr-telegram-founder' ||
        id === 'cr-diamond-durov'
      ) {
        bodyY = Math.sin(elapsed * 1.6) * 0.055 + tapSin * 0.15 + specSin * 0.24;
        bodyRotY = Math.sin(elapsed * 0.6) * 0.07 + specialImpulse * Math.PI * 2;
      } else if (id === 'cr-flash-bolt') {
        bodyY = Math.sin(elapsed * 6.5) * 0.035 + tapSin * 0.18;
        bodyRotZ = -0.06 + Math.sin(elapsed * 9.0) * 0.03;
        bodyRotY = Math.sin(elapsed * 4.0) * 0.12 + tapImpulse * Math.PI * 2 + specialImpulse * Math.PI * 2;
      } else if (id === 'cr-web-hero' || id === 'cr-shadow-ninja' || id === 'cr-panther-king') {
        bodyY = Math.sin(elapsed * 3.6) * 0.05 + tapSin * 0.24;
        headRotY = Math.sin(elapsed * 2.8) * 0.18;
      } else if (id === 'cr-thunder-god' || id === 'cr-aqua-trident' || id === 'cr-keanu-cyber') {
        if (rightPropObj) {
          rightPropObj.rotation.z = -0.35 + tapSin * 1.15;
          rightPropObj.position.y = -0.1 + tapSin * 0.32;
        }
      } else if (id === 'cr-shield-captain') {
        if (leftPropObj) {
          leftPropObj.position.z = 0.2 + tapSin * 0.24;
          leftPropObj.position.x = -0.46 + tapSin * 0.2;
        }
      } else if (
        id === 'cr-astro-cadet' ||
        id === 'cr-cosmic-astronaut' ||
        id === 'cr-ufo-alien' ||
        id === 'cr-galactic-ufo' ||
        id === 'cr-moon-walker' ||
        id === 'cr-star-marine' ||
        id === 'cr-nova-valkyrie' ||
        id === 'cr-silver-surfer' ||
        id === 'cr-void-alien'
      ) {
        bodyY = Math.sin(elapsed * 1.5) * 0.08 + tapSin * 0.16;
        bodyRotZ = Math.sin(elapsed * 0.9) * 0.08;
        bodyRotXSafe();
      }

      function bodyRotXSafe() {
        bodyRoot.rotation.x = Math.cos(elapsed * 1.1) * 0.05;
      }
      if (
        id !== 'cr-astro-cadet' &&
        id !== 'cr-cosmic-astronaut' &&
        id !== 'cr-ufo-alien' &&
        id !== 'cr-galactic-ufo' &&
        id !== 'cr-moon-walker' &&
        id !== 'cr-star-marine' &&
        id !== 'cr-nova-valkyrie' &&
        id !== 'cr-silver-surfer' &&
        id !== 'cr-void-alien'
      ) {
        bodyRoot.rotation.x = 0;
      }

      bodyRoot.position.y = bodyY;
      bodyRoot.rotation.y = bodyRotY;
      bodyRoot.rotation.z = bodyRotZ;

      headGroup.rotation.y = headRotY;
      headGroup.rotation.z = headRotZ;
      headGroup.rotation.x = headRotX;

      if (leftWing && rightWing) {
        const flap = Math.sin(elapsed * 5.2 + tapImpulse * 4) * 0.24;
        leftWing.rotation.y = Math.PI - 0.3 - flap;
        rightWing.rotation.y = 0.3 + flap;
      }

      if (tailGroup && id !== 'cr-doge-shiba' && id !== 'cr-cheems-bonk' && id !== 'cr-laika-cosmo' && id !== 'cr-singularity-doge') {
        tailGroup.rotation.x = 0.15 + Math.sin(elapsed * 2.8) * 0.07 + tapSin * 0.12;
      }

      for (let i = 0; i < tentacles.length; i++) {
        if ((id === 'cr-donald-trump' || id === 'cr-golden-trump') && i === 1) continue;
        const side = i % 2 === 0 ? -1 : 1;
        tentacles[i].rotation.x = Math.sin(elapsed * 2.4 + i) * 0.14 - tapSin * 0.45;
        tentacles[i].rotation.z = side * (0.26 + Math.sin(elapsed * 1.8) * 0.06);
      }

      for (let i = 0; i < haloParts.length; i++) {
        haloParts[i].rotation.z = elapsed * (i % 2 === 0 ? 0.65 : -0.8);
      }

      for (let i = 0; i < floatingProps.length; i++) {
        const fp = floatingProps[i];
        if (fp.figure8) {
          fp.obj.position.x = fp.baseX + Math.sin(elapsed * 1.4 + fp.phase) * 0.12;
          fp.obj.position.y = fp.baseY + Math.sin(elapsed * 2.8 + fp.phase) * 0.08 + tapSin * 0.14;
          fp.obj.position.z = fp.baseZ + Math.cos(elapsed * 1.4 + fp.phase) * 0.1;
          fp.obj.rotation.y = elapsed * fp.spin;
          fp.obj.rotation.z = -0.3 + Math.sin(elapsed * 2.2) * 0.16;
        } else {
          fp.obj.position.y = fp.baseY + Math.sin(elapsed * 2.8 + fp.phase) * 0.065 + tapSin * 0.1;
          fp.obj.rotation.y = elapsed * fp.spin;
        }
      }

      const blinkRate = id === 'cr-pepe-frog' ? 1.15 : 1.6;
      const blink = Math.sin(elapsed * blinkRate) > 0.97 ? 0.14 : 1;
      for (let i = 0; i < eyes.length; i++) {
        eyes[i].scale.y = blink;
      }

      const burstPhase = Math.max(tapImpulse, specialImpulse);
      if (burstPhase > 0.01) {
        burstMat.opacity = Math.sin(burstPhase * Math.PI);
        const dist = (1 - burstPhase) * 1.15;
        for (let i = 0; i < burstGroup.children.length; i++) {
          const child = burstGroup.children[i];
          const v = sparkVectors[i];
          child.position.set(v.x * dist, v.y * dist + 0.1, v.z * dist);
          child.rotation.set(elapsed * 4, elapsed * 3, 0);
        }
      } else {
        burstMat.opacity = 0;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
