import * as THREE from 'three';
import { EggVisualStyle } from '../types/incubator';

export type EggAnimationStyle =
  | 'mystery_poise'
  | 'gentle_bob'
  | 'turntable_pulse'
  | 'prism_shimmer'
  | 'orbit_tilt'
  | 'rune_levitate'
  | 'regal_poise'
  | 'heartbeat_surge'
  | 'pendulum_arc'
  | 'celestial_waltz'
  | 'singularity_ascend';

export interface BuiltEgg3D {
  group: THREE.Group;
  topShell: THREE.Group;
  bottomShell: THREE.Group;
  innerCore: THREE.Object3D;
  coreLight: THREE.PointLight;
  crackMaterials: THREE.MeshStandardMaterial[];
  animationStyle: EggAnimationStyle;
  setShellOpacity: (topAlpha: number, bottomAlpha?: number) => void;
  update: (elapsed: number, crackIntensity?: number, tapImpulse?: number, dt?: number) => void;
  dispose: () => void;
}

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

type PrintKind =
  | 'mystery_grid'
  | 'meme_pop'
  | 'stonks_suit'
  | 'astronaut_hull'
  | 'ufo_alien'
  | 'superhero_comic'
  | 'avengers_armor'
  | 'crypto_ton'
  | 'imperial_world'
  | 'cosmic_nebula'
  | 'sovereign_faberge';

interface MaterialTexBundle {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

/**
 * Natural chicken-egg profile matching the INCUBATOR header outline.
 */
function makeLogoEggPoints(targetHeight = 1.92, stepsPerHalf = 24): THREE.Vector2[] {
  const scale = targetHeight / 23.0;
  const midY = 14.0;
  const toVec = (svgX: number, svgY: number) =>
    new THREE.Vector2(Math.max(0.0008, (svgX - 12.0) * scale), (midY - svgY) * scale);

  const lowerCurve = new THREE.CubicBezierCurve(
    toVec(12.0, 25.5),
    toVec(16.7, 25.5),
    toVec(20.2, 21.6),
    toVec(20.2, 16.2)
  );
  const upperCurve = new THREE.CubicBezierCurve(
    toVec(20.2, 16.2),
    toVec(20.2, 9.2),
    toVec(16.4, 2.5),
    toVec(12.0, 2.5)
  );

  const lowerPts = lowerCurve.getPoints(stepsPerHalf);
  const upperPts = upperCurve.getPoints(stepsPerHalf).slice(1);
  const pts = [...lowerPts, ...upperPts];
  pts[0].x = 0.0008;
  pts[pts.length - 1].x = 0.0008;
  return pts;
}

// Sculpted subtly beveled 3D '?' geometry for front-only mystery egg emblem
function createSculptedQuestionMarkGeometry(): {
  hookGeo: THREE.ExtrudeGeometry;
  dotGeo: THREE.SphereGeometry;
} {
  const s = new THREE.Shape();
  // Clean modern rounded-serif '?' hook traced clockwise
  s.moveTo(-0.145, 0.145);
  s.bezierCurveTo(-0.145, 0.295, -0.02, 0.34, 0.045, 0.34);
  s.bezierCurveTo(0.165, 0.34, 0.215, 0.245, 0.215, 0.165);
  s.bezierCurveTo(0.215, 0.055, 0.115, 0.015, 0.065, -0.04);
  s.bezierCurveTo(0.035, -0.072, 0.036, -0.105, 0.036, -0.135);
  s.lineTo(-0.048, -0.135);
  s.bezierCurveTo(-0.048, -0.072, -0.025, -0.015, 0.035, 0.042);
  s.bezierCurveTo(0.085, 0.088, 0.115, 0.118, 0.115, 0.168);
  s.bezierCurveTo(0.115, 0.222, 0.075, 0.255, 0.015, 0.255);
  s.bezierCurveTo(-0.048, 0.255, -0.068, 0.205, -0.068, 0.145);
  s.closePath();

  const hookGeo = new THREE.ExtrudeGeometry(s, {
    steps: 1,
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 4,
    curveSegments: 20,
  });

  const dotGeo = new THREE.SphereGeometry(0.056, 20, 16);
  return { hookGeo, dotGeo };
}

function makeExtrudedShape(
  drawFn: (s: THREE.Shape) => void,
  depth = 0.04,
  bevelSize = 0.012
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  drawFn(shape);
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createMaterialTextures(
  kind: PrintKind,
  primary: string,
  secondary: string,
  accent: string
): MaterialTexBundle {
  const size = 512;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, size, size);

  let eCanvas: HTMLCanvasElement | null = null;
  let eCtx: CanvasRenderingContext2D | null = null;
  const ensureEmissive = () => {
    if (!eCanvas) {
      eCanvas = document.createElement('canvas');
      eCanvas.width = size;
      eCanvas.height = size;
      eCtx = eCanvas.getContext('2d')!;
      eCtx.fillStyle = '#000000';
      eCtx.fillRect(0, 0, size, size);
    }
    return eCtx!;
  };

  const grad = cCtx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, secondary);
  grad.addColorStop(0.45, primary);
  grad.addColorStop(1, '#070D1A');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  if (kind === 'mystery_grid') {
    const ec = ensureEmissive();
    const radial = cCtx.createLinearGradient(0, 0, size, size);
    radial.addColorStop(0, '#0E2447');
    radial.addColorStop(0.5, '#091326');
    radial.addColorStop(1, '#1A1442');
    cCtx.fillStyle = radial;
    cCtx.fillRect(0, 0, size, size);

    cCtx.strokeStyle = `${accent}36`;
    cCtx.lineWidth = 2;
    ec.strokeStyle = `${accent}66`;
    ec.lineWidth = 1.8;
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        const cx = col * 64 + 32;
        const cy = r * 64 + 32;
        [cCtx, ec].forEach((ctx) => {
          ctx.beginPath();
          ctx.moveTo(cx, cy - 22);
          ctx.lineTo(cx + 22, cy);
          ctx.lineTo(cx, cy + 22);
          ctx.lineTo(cx - 22, cy);
          ctx.closePath();
          ctx.stroke();
        });
      }
    }
    rCtx.fillStyle = '#2A2A2A';
    rCtx.fillRect(0, 0, size, size);
  } else if (kind === 'meme_pop') {
    // Glossy Pepe-emerald & comic pop-art halftone dots + gold crown zigzag
    const memeGrad = cCtx.createLinearGradient(0, 0, 0, size);
    memeGrad.addColorStop(0, '#4ADE80');
    memeGrad.addColorStop(0.48, primary);
    memeGrad.addColorStop(1, '#0F3D23');
    cCtx.fillStyle = memeGrad;
    cCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = '#383838';
    rCtx.fillRect(0, 0, size, size);

    // Comic halftone dot bands
    for (let y = 72; y < size - 60; y += 28) {
      for (let x = 14; x < size; x += 28) {
        const rad = y > 180 && y < 340 ? 5.5 : 3.2;
        cCtx.fillStyle = y % 56 === 16 ? `${accent}70` : '#FFFFFF2C';
        cCtx.beginPath();
        cCtx.arc(x + ((y / 28) % 2) * 14, y, rad, 0, Math.PI * 2);
        cCtx.fill();

        bCtx.fillStyle = '#B8B8B8';
        bCtx.beginPath();
        bCtx.arc(x + ((y / 28) % 2) * 14, y, rad * 0.85, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
    // Lower festive gold pop collar stripe
    cCtx.fillStyle = `${accent}C8`;
    cCtx.fillRect(0, 310, size, 16);
  } else if (kind === 'stonks_suit') {
    // Dark tailored suit pinstripes + bright Stonks green trading candlestick chart band
    const ec = ensureEmissive();
    cCtx.fillStyle = '#0F172A';
    cCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#404040';
    rCtx.fillRect(0, 0, size, size);

    // Suit pinstripes
    cCtx.strokeStyle = '#60A5FA30';
    cCtx.lineWidth = 2;
    for (let x = 8; x < size; x += 18) {
      cCtx.beginPath();
      cCtx.moveTo(x, 0);
      cCtx.lineTo(x, size);
      cCtx.stroke();
    }

    // Trading grid & candlestick chart across equatorial belt
    cCtx.fillStyle = '#071526';
    cCtx.fillRect(0, 178, size, 152);
    cCtx.strokeStyle = '#1E3A5F';
    cCtx.lineWidth = 1.5;
    for (let y = 190; y <= 318; y += 32) {
      cCtx.beginPath();
      cCtx.moveTo(0, y);
      cCtx.lineTo(size, y);
      cCtx.stroke();
    }

    for (let i = 0; i < 16; i++) {
      const cx = 16 + i * 32;
      const isBull = i % 4 !== 1;
      const col = isBull ? '#22C55E' : '#EF4444';
      const barH = 26 + ((i * 17) % 46);
      const barY = 290 - ((i * 7) % 58) - barH * 0.4;
      cCtx.strokeStyle = col;
      cCtx.lineWidth = 2.5;
      cCtx.beginPath();
      cCtx.moveTo(cx, barY - 14);
      cCtx.lineTo(cx, barY + barH + 14);
      cCtx.stroke();

      cCtx.fillStyle = col;
      cCtx.fillRect(cx - 7, barY, 14, barH);
      ec.fillStyle = isBull ? '#22C55E99' : '#EF444466';
      ec.fillRect(cx - 7, barY, 14, barH);
    }
  } else if (kind === 'astronaut_hull') {
    // NASA / SpaceX pearlescent white ceramic hull + cobalt/amber mission stripes + panel rivets
    const ec = ensureEmissive();
    const hullGrad = cCtx.createLinearGradient(0, 0, 0, size);
    hullGrad.addColorStop(0, '#F8FAFC');
    hullGrad.addColorStop(0.58, '#E2E8F0');
    hullGrad.addColorStop(1, '#334155');
    cCtx.fillStyle = hullGrad;
    cCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = '#2E2E2E';
    rCtx.fillRect(0, 0, size, size);

    // Spacecraft hull panel seams
    cCtx.strokeStyle = '#64748B';
    cCtx.lineWidth = 2.5;
    bCtx.strokeStyle = '#4A4A4A';
    bCtx.lineWidth = 3;
    [130, 225, 325, 405].forEach((y) => {
      [cCtx, bCtx].forEach((ctx) => {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      });
    });
    for (let x = 0; x < size; x += 64) {
      [cCtx, bCtx].forEach((ctx) => {
        ctx.beginPath();
        ctx.moveTo(x, 130);
        ctx.lineTo(x, 405);
        ctx.stroke();
      });
    }

    // Mission stripes (Aerospace Cobalt + EVA Amber)
    cCtx.fillStyle = '#0284C7';
    cCtx.fillRect(0, 292, size, 18);
    cCtx.fillStyle = accent;
    cCtx.fillRect(0, 314, size, 10);
    ec.fillStyle = '#38BDF844';
    ec.fillRect(0, 294, size, 14);
  } else if (kind === 'ufo_alien') {
    // Dark stealth alien UFO metal + neon green crop-circle geometric circuits
    const ec = ensureEmissive();
    const ufoGrad = cCtx.createLinearGradient(0, 0, 0, size);
    ufoGrad.addColorStop(0, '#312E81');
    ufoGrad.addColorStop(0.5, '#111827');
    ufoGrad.addColorStop(1, '#060A17');
    cCtx.fillStyle = ufoGrad;
    cCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#3A3A3A';
    rCtx.fillRect(0, 0, size, size);

    // Alien radial glyph rings
    cCtx.strokeStyle = `${accent}AA`;
    ec.strokeStyle = `${accent}CC`;
    cCtx.lineWidth = 2.5;
    ec.lineWidth = 2.5;
    for (let i = 0; i < 8; i++) {
      const cx = i * 64 + 32;
      const cy = 205;
      [cCtx, ec, bCtx].forEach((ctx, idx) => {
        if (idx === 2) ctx.strokeStyle = '#D4D4D4';
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy - 26);
        ctx.lineTo(cx, cy + 26);
        ctx.stroke();
      });
    }
  } else if (kind === 'superhero_comic') {
    // Superhero comic suit: crimson upper cowl with spider-web geometry + midnight blue lower suit + gold belt accent
    const ec = ensureEmissive();
    cCtx.fillStyle = '#B91C1C';
    cCtx.fillRect(0, 0, size, 276);
    cCtx.fillStyle = '#1E3A8A';
    cCtx.fillRect(0, 276, size, size - 276);

    rCtx.fillStyle = '#3E3E3E';
    rCtx.fillRect(0, 0, size, size);

    // Crisp Spider-web / heroic suit lattice on crimson cowl
    cCtx.strokeStyle = '#18181B';
    cCtx.lineWidth = 3;
    bCtx.strokeStyle = '#585858';
    bCtx.lineWidth = 3;
    for (let x = 0; x <= size; x += 32) {
      [cCtx, bCtx].forEach((ctx) => {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 276);
        ctx.stroke();
      });
    }
    for (let y = 38; y < 270; y += 38) {
      [cCtx, bCtx].forEach((ctx) => {
        ctx.beginPath();
        for (let x = 0; x <= size; x += 32) {
          const sag = y + ((x / 32) % 2 === 0 ? 0 : 12);
          if (x === 0) ctx.moveTo(x, sag);
          else ctx.quadraticCurveTo(x - 16, sag + 10, x, sag);
        }
        ctx.stroke();
      });
    }

    // Comic halftone shading on lower midnight blue suit
    cCtx.fillStyle = '#3B82F644';
    for (let y = 296; y < size - 40; y += 22) {
      for (let x = 10; x < size; x += 22) {
        cCtx.beginPath();
        cCtx.arc(x, y, 4, 0, Math.PI * 2);
        cCtx.fill();
      }
    }

    // Electric Gold Utility Stripe
    cCtx.fillStyle = accent;
    cCtx.fillRect(0, 264, size, 20);
    ec.fillStyle = `${accent}AA`;
    ec.fillRect(0, 266, size, 14);
  } else if (kind === 'avengers_armor') {
    // Iron Man Hot-Rod Crimson + 24K Gold precision armor plates + glowing Arc Cyan lines
    const ec = ensureEmissive();
    cCtx.fillStyle = '#991B1B';
    cCtx.fillRect(0, 0, size, size);

    // Gold shoulder & helmet armor sections
    cCtx.fillStyle = '#D97706';
    cCtx.fillRect(0, 82, size, 64);
    cCtx.fillRect(0, 296, size, 44);
    cCtx.fillStyle = '#FBBF24';
    cCtx.fillRect(0, 92, size, 12);

    rCtx.fillStyle = '#242424';
    rCtx.fillRect(0, 0, size, size);

    // Machined titanium panel seams
    cCtx.strokeStyle = '#3F120E';
    cCtx.lineWidth = 4;
    bCtx.strokeStyle = '#484848';
    bCtx.lineWidth = 4;
    [82, 146, 224, 296, 340].forEach((y) => {
      [cCtx, bCtx].forEach((ctx) => {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      });
    });

    // Cyan Arc-Reactor energy conduits
    ec.strokeStyle = '#38BDF8CC';
    ec.lineWidth = 4;
    cCtx.strokeStyle = '#7DD3FC';
    cCtx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const x = i * 64 + 32;
      [ec, cCtx].forEach((ctx) => {
        ctx.beginPath();
        ctx.moveTo(x, 146);
        ctx.lineTo(x, 296);
        ctx.stroke();
      });
    }
  } else if (kind === 'crypto_ton') {
    // TON Royal Sapphire & Gold blockchain circuit network
    const ec = ensureEmissive();
    const tonGrad = cCtx.createLinearGradient(0, 0, 0, size);
    tonGrad.addColorStop(0, '#0EA5E9');
    tonGrad.addColorStop(0.45, '#1E3A8A');
    tonGrad.addColorStop(1, '#07112B');
    cCtx.fillStyle = tonGrad;
    cCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#2E2E2E';
    rCtx.fillRect(0, 0, size, size);

    // Hexagonal blockchain grid
    cCtx.strokeStyle = `${accent}AA`;
    ec.strokeStyle = '#38BDF8BB';
    bCtx.strokeStyle = '#D0D0D0';
    cCtx.lineWidth = 2.5;
    ec.lineWidth = 2.2;
    bCtx.lineWidth = 3;
    const step = 64;
    for (let y = 64; y <= size - 64; y += step) {
      for (let x = 0; x < size; x += step) {
        const cx = x + (y % 128 === 0 ? 32 : 0);
        [cCtx, ec, bCtx].forEach((ctx) => {
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const px = cx + Math.cos(a) * 24;
            const py = y + Math.sin(a) * 24;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        });
      }
    }
  } else if (kind === 'imperial_world') {
    // Banknote Guilloche emerald & 24K presidential gold filigree
    const ec = ensureEmissive();
    const impGrad = cCtx.createLinearGradient(0, 0, 0, size);
    impGrad.addColorStop(0, '#047857');
    impGrad.addColorStop(0.5, '#064E3B');
    impGrad.addColorStop(1, '#031E18');
    cCtx.fillStyle = impGrad;
    cCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#323232';
    rCtx.fillRect(0, 0, size, size);

    cCtx.strokeStyle = `${accent}A8`;
    cCtx.lineWidth = 2.2;
    bCtx.strokeStyle = '#CACACA';
    bCtx.lineWidth = 2.5;
    for (let y = 70; y < size - 60; y += 36) {
      [cCtx, bCtx].forEach((ctx) => {
        ctx.beginPath();
        for (let x = 0; x <= size; x += 8) {
          const py = y + Math.sin((x / size) * Math.PI * 8) * 14;
          if (x === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.stroke();
      });
    }
    cCtx.fillStyle = '#F59E0B';
    cCtx.fillRect(0, 236, size, 32);
    ec.fillStyle = '#FBBF2466';
    ec.fillRect(0, 240, size, 24);
  } else if (kind === 'cosmic_nebula') {
    const ec = ensureEmissive();
    rCtx.fillStyle = '#242424';
    rCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 16; i++) {
      const px = (i * 97 + 40) % size;
      const py = (i * 139 + 50) % size;
      const rad = 72 + (i % 4) * 28;
      const ng = cCtx.createRadialGradient(px, py, 6, px, py, rad);
      ng.addColorStop(0, i % 2 === 0 ? `${accent}BB` : `${secondary}AA`);
      ng.addColorStop(1, 'transparent');
      cCtx.fillStyle = ng;
      cCtx.fillRect(0, 0, size, size);

      const eg = ec.createRadialGradient(px, py, 4, px, py, rad * 0.72);
      eg.addColorStop(0, `${secondary}88`);
      eg.addColorStop(1, 'transparent');
      ec.fillStyle = eg;
      ec.fillRect(0, 0, size, size);
    }
    for (let s = 0; s < 110; s++) {
      const sx = (s * 149) % size;
      const sy = (s * 211) % size;
      const r = s % 5 === 0 ? 3 : 1.5;
      cCtx.fillStyle = '#FFFFFF';
      cCtx.beginPath();
      cCtx.arc(sx, sy, r, 0, Math.PI * 2);
      cCtx.fill();
      ec.fillStyle = '#FFFFFFCC';
      ec.beginPath();
      ec.arc(sx, sy, r, 0, Math.PI * 2);
      ec.fill();
    }
  } else {
    // sovereign_faberge: Imperial royal violet-gold diamond guilloche
    const ec = ensureEmissive();
    const royGrad = cCtx.createLinearGradient(0, 0, 0, size);
    royGrad.addColorStop(0, '#581C87');
    royGrad.addColorStop(0.5, '#3B0764');
    royGrad.addColorStop(1, '#140526');
    cCtx.fillStyle = royGrad;
    cCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#262626';
    rCtx.fillRect(0, 0, size, size);

    cCtx.strokeStyle = '#F59E0B';
    bCtx.strokeStyle = '#E0E0E0';
    ec.strokeStyle = '#FDE04788';
    cCtx.lineWidth = 3;
    bCtx.lineWidth = 4;
    ec.lineWidth = 2;

    for (let y = 0; y <= size; y += 48) {
      for (let x = 0; x <= size; x += 48) {
        [cCtx, bCtx, ec].forEach((ctx) => {
          ctx.beginPath();
          ctx.moveTo(x, y - 24);
          ctx.lineTo(x + 24, y);
          ctx.lineTo(x, y + 24);
          ctx.lineTo(x - 24, y);
          ctx.closePath();
          ctx.stroke();
        });
      }
    }
  }

  const setupTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    colorMap: setupTex(cCanvas, true),
    bumpMap: setupTex(bCanvas, false),
    roughnessMap: setupTex(rCanvas, false),
    emissiveMap: eCanvas ? setupTex(eCanvas, true) : undefined,
  };
}

export function buildEgg3D(visual: EggVisualStyle): BuiltEgg3D {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();
  const topShell = new THREE.Group();
  const bottomShell = new THREE.Group();
  const innerCore = new THREE.Group();
  group.add(bottomShell, topShell, innerCore);

  const glow = new THREE.Color(visual.glowColor);
  const accent = new THREE.Color(visual.accentColor);
  const secondary = new THREE.Color(visual.secondaryColor);

  const coreLight = new THREE.PointLight(glow, 1.8, 5.2, 2);
  coreLight.position.set(0, 0.1, 0.45);
  innerCore.add(coreLight);

  const coreGeo = track(new THREE.OctahedronGeometry(0.28, 1));
  const coreMat = track(
    new THREE.MeshStandardMaterial({
      color: accent,
      emissive: glow,
      emissiveIntensity: 2.3,
      roughness: 0.14,
      metalness: 0.3,
    })
  );
  innerCore.add(new THREE.Mesh(coreGeo, coreMat));

  const crackMaterials: THREE.MeshStandardMaterial[] = [];

  interface EggMatSpec {
    print: PrintKind;
    metalness: number;
    roughness: number;
    clearcoat: number;
    iridescence?: number;
    sheen?: number;
    anisotropy?: number;
    bumpScale: number;
    animationStyle: EggAnimationStyle;
  }

  const specs: Record<string, EggMatSpec> = {
    mystery_question: {
      print: 'mystery_grid',
      metalness: 0.85,
      roughness: 0.14,
      clearcoat: 1.0,
      iridescence: 0.95,
      bumpScale: 0.015,
      animationStyle: 'mystery_poise',
    },
    organic_pod: {
      print: 'meme_pop',
      metalness: 0.14,
      roughness: 0.16,
      clearcoat: 1.0,
      sheen: 0.35,
      bumpScale: 0.022,
      animationStyle: 'gentle_bob',
    },
    mechanical_gear: {
      print: 'stonks_suit',
      metalness: 0.72,
      roughness: 0.24,
      clearcoat: 0.78,
      anisotropy: 0.75,
      bumpScale: 0.024,
      animationStyle: 'turntable_pulse',
    },
    crystal_cluster: {
      print: 'astronaut_hull',
      metalness: 0.28,
      roughness: 0.14,
      clearcoat: 1.0,
      bumpScale: 0.026,
      animationStyle: 'prism_shimmer',
    },
    shadow_cage: {
      print: 'ufo_alien',
      metalness: 0.82,
      roughness: 0.2,
      clearcoat: 0.9,
      iridescence: 0.6,
      bumpScale: 0.024,
      animationStyle: 'orbit_tilt',
    },
    magical_rune: {
      print: 'superhero_comic',
      metalness: 0.3,
      roughness: 0.22,
      clearcoat: 0.95,
      bumpScale: 0.026,
      animationStyle: 'rune_levitate',
    },
    golden_filigree: {
      print: 'avengers_armor',
      metalness: 0.9,
      roughness: 0.16,
      clearcoat: 0.96,
      anisotropy: 0.8,
      bumpScale: 0.028,
      animationStyle: 'regal_poise',
    },
    alien_chrysalis: {
      print: 'ufo_alien',
      metalness: 0.62,
      roughness: 0.18,
      clearcoat: 0.95,
      iridescence: 0.85,
      bumpScale: 0.022,
      animationStyle: 'orbit_tilt',
    },
    dragon_scales: {
      print: 'crypto_ton',
      metalness: 0.72,
      roughness: 0.18,
      clearcoat: 0.98,
      iridescence: 0.45,
      bumpScale: 0.028,
      animationStyle: 'heartbeat_surge',
    },
    ancient_monolith: {
      print: 'imperial_world',
      metalness: 0.65,
      roughness: 0.22,
      clearcoat: 0.88,
      bumpScale: 0.026,
      animationStyle: 'pendulum_arc',
    },
    divine_seraph: {
      print: 'sovereign_faberge',
      metalness: 0.9,
      roughness: 0.14,
      clearcoat: 1.0,
      iridescence: 0.65,
      bumpScale: 0.02,
      animationStyle: 'regal_poise',
    },
    cosmic_astrolabe: {
      print: 'cosmic_nebula',
      metalness: 0.58,
      roughness: 0.14,
      clearcoat: 1.0,
      iridescence: 0.95,
      bumpScale: 0.016,
      animationStyle: 'celestial_waltz',
    },
    mythic_singularity: {
      print: 'sovereign_faberge',
      metalness: 0.92,
      roughness: 0.12,
      clearcoat: 1.0,
      iridescence: 0.92,
      bumpScale: 0.028,
      animationStyle: 'singularity_ascend',
    },
  };

  const spec = specs[visual.modelId] || specs.organic_pod;
  const bundle = createMaterialTextures(
    spec.print,
    visual.primaryColor,
    visual.secondaryColor,
    visual.accentColor
  );
  track(bundle.colorMap);
  track(bundle.bumpMap);
  track(bundle.roughnessMap);
  if (bundle.emissiveMap) track(bundle.emissiveMap);

  const shellMat = track(
    new THREE.MeshPhysicalMaterial({
      map: bundle.colorMap,
      bumpMap: bundle.bumpMap,
      bumpScale: spec.bumpScale,
      roughnessMap: bundle.roughnessMap,
      emissive: bundle.emissiveMap ? glow : new THREE.Color('#000000'),
      emissiveMap: bundle.emissiveMap,
      emissiveIntensity: bundle.emissiveMap ? 0.85 : 0,
      metalness: spec.metalness,
      roughness: spec.roughness,
      clearcoat: spec.clearcoat,
      clearcoatRoughness: 0.08,
      iridescence: spec.iridescence || 0,
      iridescenceIOR: 1.65,
      sheen: spec.sheen || 0,
      sheenColor: accent,
      anisotropy: spec.anisotropy || 0,
    })
  );

  const topShellMat = shellMat;
  const botShellMat = track(shellMat.clone());

  // Chicken-egg silhouette matching the header logo
  const pts = makeLogoEggPoints(1.92, 24);
  const splitIdx = Math.floor(pts.length * 0.44);
  const splitY = pts[splitIdx].y;
  const bellyRadius = pts[splitIdx].x;

  const botGeo = track(new THREE.LatheGeometry(pts.slice(0, splitIdx + 1), 48));
  const topGeo = track(new THREE.LatheGeometry(pts.slice(splitIdx), 48));
  const botMesh = new THREE.Mesh(botGeo, botShellMat);
  const topMesh = new THREE.Mesh(topGeo, topShellMat);

  // Inner luminous shell lining so splitting the egg reveals a solid glowing interior (never invisible backface)
  const topInnerMat = track(
    new THREE.MeshStandardMaterial({
      color: secondary,
      emissive: glow,
      emissiveIntensity: 0.45,
      metalness: 0.35,
      roughness: 0.42,
      side: THREE.BackSide,
    })
  );
  const botInnerMat = track(topInnerMat.clone());

  const botInnerMesh = new THREE.Mesh(botGeo, botInnerMat);
  botInnerMesh.scale.setScalar(0.974);
  const topInnerMesh = new THREE.Mesh(topGeo, topInnerMat);
  topInnerMesh.scale.setScalar(0.974);

  bottomShell.add(botMesh, botInnerMesh);
  topShell.add(topMesh, topInnerMesh);

  // Tracked accessory material factory + separate top/bottom fade tracking
  const extraMats: THREE.Material[] = [];
  const topFadeMats: THREE.Material[] = [topShellMat, topInnerMat];
  const botFadeMats: THREE.Material[] = [botShellMat, botInnerMat];
  const makeMat = (params: THREE.MeshStandardMaterialParameters) => {
    const m = track(new THREE.MeshStandardMaterial(params));
    extraMats.push(m);
    return m;
  };

  const trimGoldMat = makeMat({
    color: '#FBBF24',
    metalness: 0.92,
    roughness: 0.16,
  });
  const trimWhiteMat = makeMat({
    color: '#F8FAFC',
    metalness: 0.12,
    roughness: 0.18,
    emissive: new THREE.Color('#FFFFFF'),
    emissiveIntensity: 0.25,
  });
  const trimDarkMetal = makeMat({
    color: '#0F172A',
    metalness: 0.86,
    roughness: 0.22,
  });
  const trimGlowMat = makeMat({
    color: secondary,
    emissive: glow,
    emissiveIntensity: 1.65,
    metalness: 0.35,
    roughness: 0.18,
  });

  const orbiters: { obj: THREE.Object3D; speedX: number; speedY: number; speedZ: number }[] = [];

  // =========================================================================
  // DEEPLY THEMATIC 3D SCULPTURES PER PACK
  // =========================================================================
  if (visual.modelId === 'mystery_question') {
    const waistGeo = track(new THREE.TorusGeometry(bellyRadius + 0.014, 0.016, 12, 56));
    const waist = new THREE.Mesh(waistGeo, trimGoldMat);
    waist.rotation.x = Math.PI / 2;
    waist.position.y = splitY;
    bottomShell.add(waist);

    // Subtly 3D-extruded beveled '?' emblem mounted cleanly on ONLY the front (+Z) curvature
    const { hookGeo, dotGeo } = createSculptedQuestionMarkGeometry();
    track(hookGeo);
    track(dotGeo);

    const qFrontMat = makeMat({
      color: '#FFFFFF',
      emissive: glow,
      emissiveIntensity: 0.42,
      metalness: 0.25,
      roughness: 0.14,
    });
    const qRimMat = makeMat({
      color: accent,
      emissive: glow,
      emissiveIntensity: 0.85,
      metalness: 0.72,
      roughness: 0.18,
    });

    const qGroup = new THREE.Group();
    const hookBack = new THREE.Mesh(hookGeo, qRimMat);
    hookBack.scale.set(1.06, 1.06, 0.88);
    hookBack.position.z = -0.008;

    const hookFront = new THREE.Mesh(hookGeo, qFrontMat);
    hookFront.position.z = 0.006;

    const dotBack = new THREE.Mesh(dotGeo, qRimMat);
    dotBack.scale.set(1.12, 1.12, 0.65);
    dotBack.position.set(0.0, -0.245, 0.012);

    const dotFront = new THREE.Mesh(dotGeo, qFrontMat);
    dotFront.scale.set(0.92, 0.92, 0.62);
    dotFront.position.set(0.0, -0.245, 0.025);

    qGroup.add(hookBack, hookFront, dotBack, dotFront);
    // Seated flush against upper-front egg contour (+Z only)
    qGroup.position.set(-0.015, 0.15, bellyRadius - 0.055);
    qGroup.rotation.x = -0.2;
    qGroup.scale.setScalar(1.08);
    topShell.add(qGroup);
  } else if (visual.modelId === 'organic_pod') {
    // 1) MEME STARTER CAPSULE: Iconic MLG Deal-With-It Pixel Sunglasses + Cute Shiba/Cat Ears + Gold Meme Coin Belt
    const belt = new THREE.Mesh(
      track(new THREE.TorusGeometry(bellyRadius + 0.016, 0.022, 12, 56)),
      trimGoldMat
    );
    belt.rotation.x = Math.PI / 2;
    belt.position.y = splitY;
    bottomShell.add(belt);

    // Cute sculpted meme cat/doge ears at top-left & top-right
    const earGeo = track(new THREE.ConeGeometry(0.14, 0.25, 4));
    const innerEarMat = makeMat({ color: '#FDA4AF', roughness: 0.35, metalness: 0.05 });
    const innerEarGeo = track(new THREE.ConeGeometry(0.075, 0.15, 4));
    [-1, 1].forEach((side) => {
      const earGrp = new THREE.Group();
      const outer = new THREE.Mesh(earGeo, makeMat({ color: '#F59E0B', roughness: 0.28, metalness: 0.2 }));
      const inner = new THREE.Mesh(innerEarGeo, innerEarMat);
      inner.position.set(0, -0.01, 0.04);
      earGrp.add(outer, inner);
      earGrp.position.set(side * 0.34, 0.84, 0.02);
      earGrp.rotation.set(0.15, side * 0.2, -side * 0.44);
      topShell.add(earGrp);
    });

    // Deal-With-It Pixel Sunglasses across upper front brow
    const shades = new THREE.Group();
    const frameGeo = track(new THREE.BoxGeometry(0.24, 0.11, 0.06));
    const bridgeGeo = track(new THREE.BoxGeometry(0.14, 0.035, 0.05));
    const glintGeo = track(new THREE.BoxGeometry(0.055, 0.028, 0.066));
    [-1, 1].forEach((side) => {
      const lens = new THREE.Mesh(frameGeo, trimDarkMetal);
      lens.position.set(side * 0.17, 0, 0);
      const glint1 = new THREE.Mesh(glintGeo, trimWhiteMat);
      glint1.position.set(side * 0.17 - 0.04, 0.02, 0.005);
      const glint2 = new THREE.Mesh(glintGeo, trimWhiteMat);
      glint2.scale.set(0.65, 0.85, 1);
      glint2.position.set(side * 0.17 + 0.02, -0.015, 0.005);
      shades.add(lens, glint1, glint2);
    });
    const bridge = new THREE.Mesh(bridgeGeo, trimDarkMetal);
    bridge.position.set(0, 0.025, 0);
    shades.add(bridge);
    shades.position.set(0, 0.28, bellyRadius - 0.03);
    topShell.add(shades);

    // Gold Meme Coin Medallion on lower chest
    const coin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 24)), trimGoldMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.set(0, splitY, bellyRadius + 0.02);
    bottomShell.add(coin);
  } else if (visual.modelId === 'mechanical_gear') {
    // 2) INTERNET CULTURE / STONKS MOGUL: Suit Collar + Power Tie + Sleek Aviator Shades + 3D Rising Green Stonks Arrow
    const tieMat = makeMat({
      color: '#16A34A',
      emissive: new THREE.Color('#22C55E'),
      emissiveIntensity: 0.75,
      metalness: 0.35,
      roughness: 0.24,
    });
    const tieGeo = track(
      makeExtrudedShape((s) => {
        s.moveTo(-0.06, 0.16);
        s.lineTo(0.06, 0.16);
        s.lineTo(0.09, -0.14);
        s.lineTo(0, -0.28);
        s.lineTo(-0.09, -0.14);
        s.closePath();
      }, 0.035, 0.008)
    );
    const tie = new THREE.Mesh(tieGeo, tieMat);
    tie.position.set(0, -0.12, bellyRadius - 0.02);
    tie.rotation.x = 0.2;
    bottomShell.add(tie);

    // Crisp white shirt lapels
    const lapelGeo = track(new THREE.BoxGeometry(0.14, 0.24, 0.04));
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(lapelGeo, trimWhiteMat);
      lapel.position.set(side * 0.1, 0.03, bellyRadius - 0.02);
      lapel.rotation.set(0.12, side * 0.22, side * 0.38);
      bottomShell.add(lapel);
    });

    // Sleek dark chrome shades across upper front
    const visorBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.11, 0.08)), trimDarkMetal);
    visorBar.position.set(0, 0.3, bellyRadius - 0.04);
    topShell.add(visorBar);

    // Rising Neon Green Stonks Arrow orbiting/wrapping the waist
    const arrowGeo = track(
      makeExtrudedShape((s) => {
        s.moveTo(-0.28, -0.12);
        s.lineTo(-0.08, 0.02);
        s.lineTo(0.04, -0.05);
        s.lineTo(0.22, 0.12);
        s.lineTo(0.16, 0.17);
        s.lineTo(0.32, 0.22);
        s.lineTo(0.28, 0.04);
        s.lineTo(0.24, 0.08);
        s.lineTo(0.04, -0.12);
        s.lineTo(-0.08, -0.04);
        s.lineTo(-0.28, -0.18);
        s.closePath();
      }, 0.035, 0.008)
    );
    const arrowMesh = new THREE.Mesh(arrowGeo, tieMat);
    arrowMesh.position.set(0, 0.07, bellyRadius + 0.035);
    topShell.add(arrowMesh);
  } else if (visual.modelId === 'crystal_cluster') {
    // 3) ORBITAL EXPLORER: Authentic Astronaut EVA Helmet Egg (Curved Gold Reflective Visor + Comms + Thrusters + Orbiting Moon)
    const bezelMat = makeMat({ color: '#1E293B', metalness: 0.78, roughness: 0.25 });
    const goldVisorMat = makeMat({
      color: '#F59E0B',
      emissive: new THREE.Color('#B45309'),
      emissiveIntensity: 0.35,
      metalness: 0.96,
      roughness: 0.06,
    });

    // Dark helmet bezel frame around curved visor
    const bezelGeo = track(new THREE.TorusGeometry(0.34, 0.036, 12, 40));
    const bezel = new THREE.Mesh(bezelGeo, bezelMat);
    bezel.scale.set(1.22, 0.88, 1);
    bezel.position.set(0, 0.2, bellyRadius - 0.12);
    bezel.rotation.x = -0.18;
    topShell.add(bezel);

    // Wide mirrored gold EVA dome visor
    const visorGeo = track(new THREE.SphereGeometry(0.35, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.48));
    const visor = new THREE.Mesh(visorGeo, goldVisorMat);
    visor.scale.set(1.16, 0.84, 0.78);
    visor.rotation.x = Math.PI / 2 - 0.18;
    visor.position.set(0, 0.2, bellyRadius - 0.14);
    topShell.add(visor);

    // Astronaut side Comms Ear-Pods
    const earPodGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 18));
    earPodGeo.rotateZ(Math.PI / 2);
    const ledGeo = track(new THREE.SphereGeometry(0.035, 10, 10));
    [-1, 1].forEach((side) => {
      const pod = new THREE.Mesh(earPodGeo, bezelMat);
      pod.position.set(side * (bellyRadius + 0.01), 0.18, 0);
      const led = new THREE.Mesh(ledGeo, trimGlowMat);
      led.position.set(side * (bellyRadius + 0.055), 0.18, 0.04);
      topShell.add(pod, led);
    });

    // Twin lower Rocket Thruster Nozzles
    const thrusterGeo = track(new THREE.CylinderGeometry(0.06, 0.1, 0.16, 16));
    const flameMat = makeMat({
      color: '#38BDF8',
      emissive: new THREE.Color('#38BDF8'),
      emissiveIntensity: 2.0,
      roughness: 0.15,
    });
    const flameGeo = track(new THREE.ConeGeometry(0.06, 0.14, 12));
    flameGeo.rotateX(Math.PI);
    [-1, 1].forEach((side) => {
      const noz = new THREE.Mesh(thrusterGeo, bezelMat);
      noz.position.set(side * 0.44, -0.58, -0.22);
      noz.rotation.set(0.3, 0, side * 0.25);
      const flm = new THREE.Mesh(flameGeo, flameMat);
      flm.position.set(side * 0.46, -0.7, -0.26);
      flm.rotation.set(0.3, 0, side * 0.25);
      bottomShell.add(noz, flm);
    });

    // Orbiting mini silver satellite
    const orbitGrp = new THREE.Group();
    const orbRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.96, 0.012, 8, 60)), trimGlowMat);
    const moon = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.065, 14, 14)),
      makeMat({ color: '#E2E8F0', metalness: 0.4, roughness: 0.4 })
    );
    moon.position.set(0.96, 0, 0);
    orbitGrp.add(orbRing, moon);
    orbitGrp.rotation.set(Math.PI / 2.4, 0.25, 0);
    topShell.add(orbitGrp);
    orbiters.push({ obj: orbitGrp, speedX: 0, speedY: 0, speedZ: 1.05 });
  } else if (visual.modelId === 'shadow_cage') {
    // 4) DEEP SPACE FLEET: UFO Flying Saucer Egg (Wide Beveled Saucer Disc + 12 Plasma Lights + Twin Alien Antennae + Tractor Ring)
    const saucerDiscGeo = track(new THREE.CylinderGeometry(bellyRadius + 0.28, bellyRadius + 0.18, 0.09, 44));
    const saucerDisc = new THREE.Mesh(saucerDiscGeo, trimDarkMetal);
    saucerDisc.position.y = splitY;
    bottomShell.add(saucerDisc);

    const rimTrim = new THREE.Mesh(
      track(new THREE.TorusGeometry(bellyRadius + 0.24, 0.025, 10, 56)),
      trimGlowMat
    );
    rimTrim.rotation.x = Math.PI / 2;
    rimTrim.position.y = splitY;
    bottomShell.add(rimTrim);

    const domeLightGeo = track(new THREE.SphereGeometry(0.042, 12, 12));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const bulb = new THREE.Mesh(domeLightGeo, trimGlowMat);
      bulb.position.set(
        Math.cos(a) * (bellyRadius + 0.23),
        splitY + 0.04,
        Math.sin(a) * (bellyRadius + 0.23)
      );
      bottomShell.add(bulb);
    }

    // Twin Alien Antennae at top crown
    const antStemGeo = track(new THREE.CylinderGeometry(0.018, 0.024, 0.26, 10));
    const antOrbGeo = track(new THREE.SphereGeometry(0.048, 12, 12));
    [-1, 1].forEach((side) => {
      const ant = new THREE.Group();
      const stem = new THREE.Mesh(antStemGeo, trimDarkMetal);
      stem.position.y = 0.13;
      const orb = new THREE.Mesh(antOrbGeo, trimGlowMat);
      orb.position.y = 0.26;
      ant.add(stem, orb);
      ant.position.set(side * 0.22, 0.88, 0);
      ant.rotation.z = -side * 0.32;
      topShell.add(ant);
    });

    // Hovering green tractor-beam halo beneath
    const beamRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.56, 0.018, 10, 48)),
      trimGlowMat
    );
    beamRing.rotation.x = Math.PI / 2;
    beamRing.position.y = -0.96;
    bottomShell.add(beamRing);
    orbiters.push({ obj: beamRing, speedX: 0, speedY: 0, speedZ: 1.4 });
  } else if (visual.modelId === 'magical_rune') {
    // 5) STREET HEROES EGG: Iconic Superhero Style!
    // Sharp angular white Spider/Hero Mask Eyes + Dark Bat Cowl Wing-Ears + Tactical Gold Utility Belt + Bold Lightning Crest
    const eyeFrameMat = makeMat({ color: '#09090B', metalness: 0.4, roughness: 0.3 });
    const eyeLensMat = makeMat({
      color: '#FFFFFF',
      emissive: new THREE.Color('#E0F2FE'),
      emissiveIntensity: 1.15,
      metalness: 0.1,
      roughness: 0.12,
    });

    // Sharp angular Spider/Hero eyes
    const eyeShapeGeo = track(
      makeExtrudedShape((s) => {
        s.moveTo(-0.14, -0.05);
        s.lineTo(0.11, 0.08);
        s.lineTo(0.08, -0.05);
        s.quadraticCurveTo(-0.03, -0.1, -0.14, -0.05);
      }, 0.035, 0.008)
    );
    const eyeOuterGeo = track(
      makeExtrudedShape((s) => {
        s.moveTo(-0.165, -0.065);
        s.lineTo(0.13, 0.105);
        s.lineTo(0.1, -0.07);
        s.quadraticCurveTo(-0.04, -0.125, -0.165, -0.065);
      }, 0.028, 0.008)
    );

    [-1, 1].forEach((side) => {
      const eyeGrp = new THREE.Group();
      const frame = new THREE.Mesh(eyeOuterGeo, eyeFrameMat);
      const lens = new THREE.Mesh(eyeShapeGeo, eyeLensMat);
      lens.position.z = 0.012;
      eyeGrp.add(frame, lens);
      if (side < 0) eyeGrp.scale.x = -1;
      eyeGrp.position.set(side * 0.2, 0.24, bellyRadius - 0.06);
      eyeGrp.rotation.y = side * 0.28;
      eyeGrp.rotation.x = -0.15;
      topShell.add(eyeGrp);
    });

    // Sculpted Bat/Hero cowl wing-ears flanking the upper shell
    const cowlEarGeo = track(
      makeExtrudedShape((s) => {
        s.moveTo(-0.06, -0.14);
        s.lineTo(0.05, -0.14);
        s.lineTo(0.08, 0.22);
        s.lineTo(-0.04, 0.02);
        s.closePath();
      }, 0.045, 0.01)
    );
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(cowlEarGeo, eyeFrameMat);
      if (side < 0) ear.scale.x = -1;
      ear.position.set(side * 0.44, 0.78, -0.04);
      ear.rotation.z = -side * 0.22;
      topShell.add(ear);
    });

    // Tactical Gold Utility Belt + Pouches
    const utilityBelt = new THREE.Mesh(
      track(new THREE.TorusGeometry(bellyRadius + 0.02, 0.032, 10, 56)),
      trimGoldMat
    );
    utilityBelt.rotation.x = Math.PI / 2;
    utilityBelt.position.y = splitY;
    bottomShell.add(utilityBelt);

    const pouchGeo = track(new THREE.BoxGeometry(0.09, 0.08, 0.05));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const pouch = new THREE.Mesh(pouchGeo, trimGoldMat);
      pouch.position.set(
        Math.cos(a) * (bellyRadius + 0.035),
        splitY,
        Math.sin(a) * (bellyRadius + 0.035)
      );
      pouch.rotation.y = -a + Math.PI / 2;
      bottomShell.add(pouch);
    }

    // Bold 3D Jagged Gold Lightning Bolt Crest on front chest
    const boltGeo = track(
      makeExtrudedShape((s) => {
        s.moveTo(0.02, 0.22);
        s.lineTo(-0.1, 0.02);
        s.lineTo(0.0, 0.02);
        s.lineTo(-0.06, -0.22);
        s.lineTo(0.11, -0.01);
        s.lineTo(0.01, -0.01);
        s.closePath();
      }, 0.04, 0.01)
    );
    const boltCrest = new THREE.Mesh(boltGeo, trimGlowMat);
    boltCrest.position.set(0, -0.05, bellyRadius + 0.035);
    topShell.add(boltCrest);
  } else if (visual.modelId === 'golden_filigree') {
    // 6) AVENGERS VAULT: Iron Man MK-X Gold Faceplate + Glowing Cyan Multi-Ring Arc Reactor + Mini Captain Star Shield
    const arcCyanMat = makeMat({
      color: '#E0F7FF',
      emissive: new THREE.Color('#38BDF8'),
      emissiveIntensity: 2.35,
      metalness: 0.25,
      roughness: 0.08,
    });

    // Iron Man Gold Faceplate Cheek & Brow Plate with glowing eye slits
    const faceplateGeo = track(
      makeExtrudedShape((s) => {
        s.moveTo(-0.26, 0.16);
        s.lineTo(-0.08, 0.1);
        s.lineTo(0.08, 0.1);
        s.lineTo(0.26, 0.16);
        s.lineTo(0.22, -0.14);
        s.lineTo(0.1, -0.22);
        s.lineTo(-0.1, -0.22);
        s.lineTo(-0.22, -0.14);
        s.closePath();
      }, 0.03, 0.01)
    );
    const faceplate = new THREE.Mesh(faceplateGeo, trimGoldMat);
    faceplate.position.set(0, 0.34, bellyRadius - 0.09);
    faceplate.rotation.x = -0.24;
    topShell.add(faceplate);

    const slitGeo = track(new THREE.BoxGeometry(0.11, 0.032, 0.04));
    [-1, 1].forEach((side) => {
      const slit = new THREE.Mesh(slitGeo, arcCyanMat);
      slit.position.set(side * 0.11, 0.37, bellyRadius - 0.055);
      slit.rotation.set(-0.24, side * 0.15, -side * 0.12);
      topShell.add(slit);
    });

    // Multi-ring Glowing Cyan Arc Reactor dead center on chest
    const reactorGrp = new THREE.Group();
    const outerBezel = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.18, 0.028, 12, 36)),
      trimGoldMat
    );
    const coreDisc = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.13, 0.13, 0.035, 24)),
      arcCyanMat
    );
    coreDisc.rotation.x = Math.PI / 2;
    const innerRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.08, 0.015, 10, 28)),
      trimDarkMetal
    );
    innerRing.position.z = 0.02;
    reactorGrp.add(outerBezel, coreDisc, innerRing);
    reactorGrp.position.set(0, -0.05, bellyRadius + 0.028);
    topShell.add(reactorGrp);

    // Armored gold waist collar
    const waist = new THREE.Mesh(
      track(new THREE.TorusGeometry(bellyRadius + 0.02, 0.026, 12, 56)),
      trimGoldMat
    );
    waist.rotation.x = Math.PI / 2;
    waist.position.y = splitY;
    bottomShell.add(waist);

    // Mini Captain Star-Shield on the back
    const shieldGrp = new THREE.Group();
    const sRed = makeMat({ color: '#DC2626', metalness: 0.78, roughness: 0.2 });
    const sBlue = makeMat({ color: '#1D4ED8', metalness: 0.78, roughness: 0.2 });
    const rOuter = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 28)), sRed);
    rOuter.rotation.x = Math.PI / 2;
    const rMid = new THREE.Mesh(track(new THREE.CylinderGeometry(0.17, 0.17, 0.034, 28)), trimWhiteMat);
    rMid.rotation.x = Math.PI / 2;
    const rCore = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 24)), sBlue);
    rCore.rotation.x = Math.PI / 2;
    shieldGrp.add(rOuter, rMid, rCore);
    shieldGrp.position.set(0, 0.06, -(bellyRadius + 0.02));
    topShell.add(shieldGrp);
  } else if (visual.modelId === 'dragon_scales') {
    // 7) CRYPTO FOUNDERS (TON + Telegram + Vitalik + CZ):
    // Bevelled Glowing TON Sapphire Diamond + Telegram Origami Paper Plane Crest + Gold Blockchain Node Collar
    const tonGlassMat = makeMat({
      color: '#38BDF8',
      emissive: new THREE.Color('#0284C7'),
      emissiveIntensity: 1.45,
      metalness: 0.35,
      roughness: 0.08,
    });

    // Beveled TON Diamond crystal front center
    const diamondGeo = track(new THREE.OctahedronGeometry(0.21, 0));
    const tonCrystal = new THREE.Mesh(diamondGeo, tonGlassMat);
    tonCrystal.scale.set(0.92, 1.28, 0.42);
    tonCrystal.position.set(0, 0.04, bellyRadius + 0.025);
    topShell.add(tonCrystal);

    // Sculpted Telegram Origami Paper Plane Crest angled near upper brow/crown
    const planeGeo = track(
      makeExtrudedShape((s) => {
        s.moveTo(-0.24, -0.02);
        s.lineTo(0.26, 0.14);
        s.lineTo(0.06, -0.18);
        s.lineTo(-0.02, -0.06);
        s.closePath();
      }, 0.03, 0.008)
    );
    const tgPlane = new THREE.Mesh(planeGeo, trimWhiteMat);
    tgPlane.position.set(0.24, 0.54, bellyRadius - 0.16);
    tgPlane.rotation.set(-0.25, 0.35, 0.15);
    topShell.add(tgPlane);

    // Gold blockchain node belt
    const band = new THREE.Mesh(
      track(new THREE.TorusGeometry(bellyRadius + 0.018, 0.02, 12, 52)),
      trimGoldMat
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = splitY;
    bottomShell.add(band);

    const nodeGeo = track(new THREE.BoxGeometry(0.06, 0.06, 0.06));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const node = new THREE.Mesh(nodeGeo, trimGoldMat);
      node.position.set(
        Math.cos(a) * (bellyRadius + 0.028),
        splitY,
        Math.sin(a) * (bellyRadius + 0.028)
      );
      node.rotation.y = -a;
      bottomShell.add(node);
    }
  } else if (visual.modelId === 'ancient_monolith') {
    // 8) WORLD ICONS (Trump, Elon Mars, Satoshi):
    // Imperial Gold Laurel Seal + Red Presidential Silk Sash + Orbiting Silver Mars Starship Rocket
    const redSilkMat = makeMat({ color: '#DC2626', metalness: 0.25, roughness: 0.35 });
    const sash = new THREE.Mesh(
      track(new THREE.TorusGeometry(bellyRadius + 0.02, 0.036, 12, 56)),
      redSilkMat
    );
    sash.rotation.set(Math.PI / 2.25, 0.42, 0);
    sash.position.y = splitY + 0.04;
    bottomShell.add(sash);

    // Presidential Gold Seal Medallion
    const sealRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.18, 0.026, 12, 32)),
      trimGoldMat
    );
    const sealCoin = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.14, 0.14, 0.035, 24)),
      trimGoldMat
    );
    sealCoin.rotation.x = Math.PI / 2;
    const sealGrp = new THREE.Group();
    sealGrp.add(sealRing, sealCoin);
    sealGrp.position.set(0, 0.05, bellyRadius + 0.022);
    topShell.add(sealGrp);

    // Orbiting Silver Mars Starship Rocket on gold trajectory ring
    const orbitGrp = new THREE.Group();
    const orbitRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.95, 0.015, 10, 60)),
      trimGoldMat
    );
    const rocketGrp = new THREE.Group();
    const rBody = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 14)),
      trimWhiteMat
    );
    const rNose = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.04, 0.08, 14)),
      trimWhiteMat
    );
    rNose.position.y = 0.13;
    const rFlame = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.035, 0.09, 10)),
      trimGlowMat
    );
    rFlame.rotation.x = Math.PI;
    rFlame.position.y = -0.13;
    rocketGrp.add(rBody, rNose, rFlame);
    rocketGrp.position.set(0.95, 0, 0);
    orbitGrp.add(orbitRing, rocketGrp);
    orbitGrp.rotation.set(Math.PI / 2.35, -0.3, 0);
    topShell.add(orbitGrp);
    orbiters.push({ obj: orbitGrp, speedX: 0, speedY: 0, speedZ: 0.9 });
  } else if (visual.modelId === 'cosmic_astrolabe') {
    // 9) COSMIC TITANS: Winged Solar Paragon Crest + Triple Astrolabe Orbital Rings + Glowing Moons
    const crestGeo = track(
      makeExtrudedShape((s) => {
        s.moveTo(-0.14, 0.14);
        s.lineTo(0.14, 0.14);
        s.lineTo(0.22, 0.02);
        s.lineTo(0, -0.2);
        s.lineTo(-0.22, 0.02);
        s.closePath();
      }, 0.035, 0.01)
    );
    const crest = new THREE.Mesh(crestGeo, trimGoldMat);
    crest.position.set(0, 0.08, bellyRadius + 0.024);
    topShell.add(crest);

    const r1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.92, 0.016, 12, 64)), trimGoldMat);
    r1.rotation.set(Math.PI / 2.6, 0.35, 0);
    const r2 = new THREE.Mesh(track(new THREE.TorusGeometry(1.03, 0.014, 12, 64)), trimGlowMat);
    r2.rotation.set(-Math.PI / 3, 0.45, 0);
    const r3 = new THREE.Mesh(track(new THREE.TorusGeometry(1.13, 0.012, 12, 64)), trimGoldMat);
    r3.rotation.set(0.3, Math.PI / 2.3, 0);
    topShell.add(r1, r2, r3);
    orbiters.push(
      { obj: r1, speedX: 0, speedY: 0, speedZ: 1.0 },
      { obj: r2, speedX: 0, speedY: 0, speedZ: -1.3 },
      { obj: r3, speedX: 0.85, speedY: 0.4, speedZ: 0 }
    );
  } else if (visual.modelId === 'mythic_singularity') {
    // 10) SOVEREIGN LEGENDS: Imperial Fabergé Gold Ribs + Tall Jeweled Royal Crown + Sovereign Halos
    const crownGroup = new THREE.Group();
    crownGroup.position.y = 1.04;
    const baseCrown = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.25, 0.028, 10, 32)),
      trimGoldMat
    );
    baseCrown.rotation.x = Math.PI / 2;
    crownGroup.add(baseCrown);
    const spikeGeo = track(new THREE.ConeGeometry(0.044, 0.16, 4));
    const jewelGeo = track(new THREE.OctahedronGeometry(0.034, 0));
    const rubyMat = makeMat({
      color: '#EF4444',
      emissive: new THREE.Color('#DC2626'),
      emissiveIntensity: 1.4,
      roughness: 0.1,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, trimGoldMat);
      spike.position.set(Math.cos(a) * 0.25, 0.09, Math.sin(a) * 0.25);
      const jewel = new THREE.Mesh(jewelGeo, i % 2 === 0 ? rubyMat : trimGlowMat);
      jewel.position.set(Math.cos(a) * 0.25, 0.19, Math.sin(a) * 0.25);
      crownGroup.add(spike, jewel);
    }
    topShell.add(crownGroup);
    orbiters.push({ obj: crownGroup, speedX: 0, speedY: 0.85, speedZ: 0 });

    // Front Imperial Gem Crest
    const royalGem = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.18, 0)), rubyMat);
    royalGem.scale.set(0.9, 1.25, 0.45);
    royalGem.position.set(0, 0.06, bellyRadius + 0.024);
    topShell.add(royalGem);

    const r1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.98, 0.018, 12, 64)), trimGlowMat);
    r1.rotation.set(Math.PI / 2.4, 0.4, 0);
    const r2 = new THREE.Mesh(track(new THREE.TorusGeometry(1.1, 0.014, 12, 64)), trimGoldMat);
    r2.rotation.set(-Math.PI / 2.6, -0.35, 0);
    topShell.add(r1, r2);
    orbiters.push(
      { obj: r1, speedX: 0, speedY: 0, speedZ: 1.35 },
      { obj: r2, speedX: 0, speedY: 0, speedZ: -1.05 }
    );
  }

  // Inner shell lining and core glow illuminate the seam naturally without protruding outer bars

  const baseShellOpacity = shellMat.opacity;
  // Categorize accessory materials into top vs bottom fade lists by mesh parent
  const topUsed = new Set<THREE.Material>(topFadeMats);
  const botUsed = new Set<THREE.Material>(botFadeMats);
  topShell.traverse((obj) => {
    const m = (obj as THREE.Mesh).material;
    if (m && !Array.isArray(m) && extraMats.includes(m)) topUsed.add(m);
  });
  bottomShell.traverse((obj) => {
    const m = (obj as THREE.Mesh).material;
    if (m && !Array.isArray(m) && extraMats.includes(m)) botUsed.add(m);
  });

  // Fallback: if an extraMat was only cloned or shared, add to both only if needed
  const topFadeList = Array.from(topUsed);
  const botFadeList = Array.from(botUsed);
  // Ensure materials used on BOTH shells clone for bottom so top fading never snaps bottom
  const sharedExtras = topFadeList.filter((m) => m !== topShellMat && m !== botShellMat && botUsed.has(m));
  if (sharedExtras.length > 0) {
    const remap = new Map<THREE.Material, THREE.Material>();
    for (const m of sharedExtras) {
      const cloned = track(m.clone());
      remap.set(m, cloned);
    }
    bottomShell.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && !Array.isArray(mesh.material) && remap.has(mesh.material)) {
        mesh.material = remap.get(mesh.material)!;
      }
    });
    for (const [orig, cloned] of remap.entries()) {
      const idx = botFadeList.indexOf(orig);
      if (idx >= 0) botFadeList[idx] = cloned;
    }
  }

  let currentTopAlpha = 1;
  let currentBotAlpha = 1;

  const applyAlphaToList = (list: THREE.Material[], clamped: number, primaryShellMat: THREE.Material) => {
    for (const m of list) {
      const keepTransparent = Boolean(m.userData?.alwaysTransparent);
      m.transparent = keepTransparent || clamped < 0.999;
      m.depthWrite = !keepTransparent && clamped >= 0.999;
      m.opacity = m === primaryShellMat ? clamped * baseShellOpacity : clamped;
    }
  };

  return {
    group,
    topShell,
    bottomShell,
    innerCore,
    coreLight,
    crackMaterials,
    animationStyle: spec.animationStyle,
    setShellOpacity: (topAlpha: number, bottomAlpha = topAlpha) => {
      currentTopAlpha = Math.max(0, Math.min(1, topAlpha));
      currentBotAlpha = Math.max(0, Math.min(1, bottomAlpha));
      applyAlphaToList(topFadeList, currentTopAlpha, topShellMat);
      applyAlphaToList(botFadeList, currentBotAlpha, botShellMat);

      const coreAlpha = Math.min(currentTopAlpha, currentBotAlpha);
      coreMat.transparent = coreAlpha < 0.999;
      coreMat.depthWrite = coreAlpha >= 0.999;
      coreMat.opacity = coreAlpha;
      innerCore.visible = coreAlpha > 0.015;
    },
    update: (elapsed: number, crackIntensity = 0, tapImpulse = 0, dt = 0.016) => {
      innerCore.rotation.y = elapsed * 1.45;
      innerCore.rotation.x = Math.sin(elapsed * 0.9) * 0.4;
      topInnerMat.emissiveIntensity = 0.42 + crackIntensity * 2.2 + tapImpulse * 1.1;
      botInnerMat.emissiveIntensity = 0.42 + crackIntensity * 2.2 + tapImpulse * 1.1;

      const stepDt = Math.min(0.05, Math.max(0.001, dt));
      for (let i = 0; i < orbiters.length; i++) {
        const o = orbiters[i];
        const boost = 1 + crackIntensity * 2.2 + tapImpulse * 1.8;
        if (o.speedX) o.obj.rotation.x += o.speedX * stepDt * boost;
        if (o.speedY) o.obj.rotation.y += o.speedY * stepDt * boost;
        if (o.speedZ) o.obj.rotation.z += o.speedZ * stepDt * boost;
      }

      if (bundle.emissiveMap) {
        let eInt = 0.68 + Math.sin(elapsed * 2.1) * 0.35 + tapImpulse * 1.0;
        if (spec.animationStyle === 'heartbeat_surge') {
          const lub = Math.pow(Math.max(0, Math.sin(elapsed * 2.6)), 8);
          const dub = Math.pow(Math.max(0, Math.sin(elapsed * 2.6 - 0.55)), 10);
          eInt = 0.45 + (lub + dub * 0.85) * 1.6 + tapImpulse * 1.4;
        } else if (spec.animationStyle === 'rune_levitate') {
          eInt = 0.55 + Math.pow((Math.sin(elapsed * 2.2) + 1) * 0.5, 2) * 1.15 + tapImpulse * 1.2;
        } else if (spec.animationStyle === 'singularity_ascend') {
          eInt = 0.65 + Math.sin(elapsed * 4.2) * 0.5 + tapImpulse * 1.4;
        }
        topShellMat.emissiveIntensity = eInt;
        botShellMat.emissiveIntensity = eInt;
      }

      coreLight.intensity = (1.5 + crackIntensity * 4.2 + tapImpulse * 2.4) * Math.min(currentTopAlpha, currentBotAlpha);

      if (crackIntensity > 0 && currentTopAlpha > 0.01) {
        const ribOp = Math.min(1, crackIntensity * 0.95) * currentTopAlpha;
        crackMaterials.forEach((m) => {
          m.opacity = ribOp;
          m.emissiveIntensity = crackIntensity * 3.2;
        });
      } else if (crackMaterials[0]?.opacity > 0) {
        crackMaterials.forEach((m) => {
          m.opacity = 0;
          m.emissiveIntensity = 0;
        });
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
