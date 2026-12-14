import * as THREE from 'three';
import { RarityVisualConfig } from './rarityEffects';

interface AmbientSeed {
  angle: number;
  radius: number;
  eccentricity: number;
  tiltX: number;
  tiltZ: number;
  yOffset: number;
  driftSpeed: number;
  scale: number;
  twinkleSpeed: number;
  phase: number;
}

interface WispSeed {
  angle: number;
  radius: number;
  yAmp: number;
  speed: number;
  scale: number;
  phase: number;
}

interface PetalSeed {
  dx: number;
  dy: number;
  dz: number;
  speed: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  flutterFreq: number;
  flutterAmp: number;
  scale: number;
  delay: number;
}

interface EmberSeed {
  dx: number;
  dy: number;
  dz: number;
  speed: number;
  lift: number;
  swayFreq: number;
  scale: number;
  delay: number;
}

export interface HatchVfxSystem {
  group: THREE.Group;
  pedestalGroup: THREE.Group;
  updateAmbient: (
    elapsed: number,
    stage: 'reveal' | 'charge' | 'still' | 'break' | 'emerge' | 'presentation',
    progress: number,
    centerY?: number
  ) => void;
  updateChargeRing: (opacity: number, scale: number, elapsed: number) => void;
  updateBurst: (burstElapsed: number, fadeAfter?: number) => void;
  updatePedestal: (opacity: number, elapsed: number, pedestalTopY: number) => void;
  updateShockwave: (burstElapsed: number) => void;
  updateFlash: (opacity: number, scale: number, beamOpacity?: number) => void;
  reset: () => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _vec = new THREE.Vector3();
const _euler = new THREE.Euler();
const _color = new THREE.Color();

function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftGlowTexture(coreColor: string, edgeColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 126);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.22, coreColor);
  grad.addColorStop(0.56, `${edgeColor}66`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLightBeamTexture(colorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const vGrad = ctx.createLinearGradient(0, 256, 0, 0);
  vGrad.addColorStop(0, 'rgba(0,0,0,0)');
  vGrad.addColorStop(0.18, `${colorHex}D0`);
  vGrad.addColorStop(0.55, `${colorHex}55`);
  vGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 128, 256);

  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0, 'rgba(0,0,0,0)');
  hGrad.addColorStop(0.5, 'rgba(255,255,255,1)');
  hGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Curved organic silk/gold petal geometry so rupture particles flutter gracefully
 * like wind-caught blossoms/embers instead of rigid spiky polygons.
 */
function createCurvedPetalGeometry(baseSize: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(baseSize * 1.1, baseSize * 1.75, 2, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const ny = y / (baseSize * 0.875); // -1 .. 1
    // Taper ends into an organic leaf/petal curve + subtle S-bend cup
    const widthTaper = Math.max(0.14, Math.cos(ny * Math.PI * 0.44));
    const zCup = Math.sin(ny * Math.PI) * baseSize * 0.24 - Math.abs(x) * 0.22;
    pos.setX(i, x * widthTaper);
    pos.setZ(i, zCup);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createHatchVfxSystem(
  config: RarityVisualConfig,
  creatureAccent: string
): HatchVfxSystem {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // 1. Grounded contact shadow disc
  const shadowTex = track(createRadialShadowTexture());
  const shadowGeo = track(new THREE.PlaneGeometry(3.2, 3.2));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    })
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -1.04;
  group.add(contactShadow);

  // 2. Luxury collectible pedestal (smoothly reveals under character)
  const pedestalGroup = new THREE.Group();
  pedestalGroup.visible = false;

  const baseGeo = track(new THREE.CylinderGeometry(0.88, 1.02, 0.13, 48));
  const baseMat = track(
    new THREE.MeshStandardMaterial({
      color: '#0D1524',
      metalness: 0.86,
      roughness: 0.24,
      transparent: true,
      opacity: 0,
    })
  );
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = -0.065;
  baseMesh.receiveShadow = true;

  const capGeo = track(new THREE.CylinderGeometry(0.8, 0.86, 0.032, 48));
  const capMat = track(
    new THREE.MeshStandardMaterial({
      color: '#16233A',
      metalness: 0.72,
      roughness: 0.2,
      transparent: true,
      opacity: 0,
    })
  );
  const capMesh = new THREE.Mesh(capGeo, capMat);
  capMesh.position.y = 0.016;
  capMesh.receiveShadow = true;

  const ringGeo = track(new THREE.TorusGeometry(0.83, 0.016, 12, 64));
  const ringMat = track(
    new THREE.MeshStandardMaterial({
      color: config.pedestalRingColor,
      emissive: new THREE.Color(config.pedestalRingColor),
      emissiveIntensity: config.pedestalGlowIntensity,
      metalness: 0.4,
      roughness: 0.2,
      transparent: true,
      opacity: 0,
    })
  );
  const glowRing = new THREE.Mesh(ringGeo, ringMat);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = 0.024;

  pedestalGroup.add(baseMesh, capMesh, glowRing);

  let outerRingMat: THREE.MeshStandardMaterial | null = null;
  if (config.hasPrismaticHalo) {
    const outerRingGeo = track(new THREE.TorusGeometry(0.98, 0.009, 10, 64));
    outerRingMat = track(
      new THREE.MeshStandardMaterial({
        color: config.secondaryRimColor,
        emissive: new THREE.Color(config.secondaryRimColor),
        emissiveIntensity: 1.15,
        transparent: true,
        opacity: 0,
      })
    );
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = -0.018;
    pedestalGroup.add(outerRing);
  }
  group.add(pedestalGroup);

  // 3. Soft Gaussian Volumetric Glow Sprite + Subtle Vertical Aurora Core Beam (no floating torus rings around egg)
  const glowTex = track(createSoftGlowTexture(config.burstCoreColor, config.innerGlowColor));
  const flashMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const flashSprite = new THREE.Sprite(flashMat);
  flashSprite.position.set(0, 0.08, 0);
  group.add(flashSprite);

  const beamTex = track(createLightBeamTexture(config.innerGlowColor));
  const beamGeo = track(new THREE.CylinderGeometry(0.55, 0.22, 3.8, 24, 1, true));
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const lightBeam = new THREE.Mesh(beamGeo, beamMat);
  lightBeam.position.set(0, 1.0, 0);
  group.add(lightBeam);

  // Palette array for multi-chromatic stardust & organic petal particles
  const palette = [
    config.innerGlowColor,
    config.rimColor,
    config.secondaryRimColor,
    creatureAccent || config.burstCoreColor,
    '#FFFFFF',
  ];

  // 6A. Tilted 3D Keplerian Stardust Crystals (per-instance colored!)
  const starCount = config.ambientParticleCount;
  const ambientGeo = track(new THREE.OctahedronGeometry(config.particleSize * 0.92, 0));
  const ambientMat = track(
    new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const ambientInst = new THREE.InstancedMesh(ambientGeo, ambientMat, starCount);
  ambientInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  ambientInst.frustumCulled = false;

  const ambientSeeds: AmbientSeed[] = [];
  for (let i = 0; i < starCount; i++) {
    _color.set(palette[i % palette.length]);
    ambientInst.setColorAt(i, _color);
    ambientSeeds.push({
      angle: (i / starCount) * Math.PI * 2 + (i % 5) * 0.23,
      radius: 1.15 + (i % 7) * 0.21,
      eccentricity: 0.78 + (i % 4) * 0.14,
      tiltX: (((i % 7) - 3) / 3) * 0.68,
      tiltZ: (((i % 5) - 2) / 2) * 0.52,
      yOffset: ((i % 9) - 4) * 0.14,
      driftSpeed: (i % 2 === 0 ? 1 : -0.75) * (0.34 + (i % 5) * 0.12),
      scale: 0.36 + (i % 5) * 0.15,
      twinkleSpeed: 2.2 + (i % 6) * 0.75,
      phase: i * 0.93,
    });
  }
  if (ambientInst.instanceColor) ambientInst.instanceColor.needsUpdate = true;
  group.add(ambientInst);

  // 6B. Counter-rotating Luminous Firefly Wisp Orbs (soft spheres weaving in helical currents)
  const wispCount = Math.max(10, Math.floor(starCount * 0.55));
  const wispGeo = track(new THREE.SphereGeometry(config.particleSize * 0.74, 8, 8));
  const wispMat = track(
    new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const wispInst = new THREE.InstancedMesh(wispGeo, wispMat, wispCount);
  wispInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  wispInst.frustumCulled = false;

  const wispSeeds: WispSeed[] = [];
  for (let i = 0; i < wispCount; i++) {
    _color.set(palette[(i + 1) % palette.length]);
    wispInst.setColorAt(i, _color);
    wispSeeds.push({
      angle: (i / wispCount) * Math.PI * 2,
      radius: 0.96 + (i % 5) * 0.24,
      yAmp: 0.45 + (i % 4) * 0.22,
      speed: 0.52 + (i % 4) * 0.16,
      scale: 0.45 + (i % 4) * 0.18,
      phase: i * 1.37,
    });
  }
  if (wispInst.instanceColor) wispInst.instanceColor.needsUpdate = true;
  group.add(wispInst);

  // 7A. Organic Rupture Burst — Curved Floating Silk/Gold Petals (staggered aerodynamic flutter)
  const petalCount = Math.max(18, Math.floor(config.burstParticleCount * 0.65));
  const petalGeo = track(createCurvedPetalGeometry(config.particleSize * 1.45));
  const petalMat = track(
    new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  petalInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  petalInst.frustumCulled = false;
  petalInst.visible = false;
  group.add(petalInst);

  const petalSeeds: PetalSeed[] = [];
  for (let i = 0; i < petalCount; i++) {
    _color.set(palette[i % palette.length]);
    petalInst.setColorAt(i, _color);

    const theta = (i / petalCount) * Math.PI * 2 + (i % 5) * 0.29;
    const elev = 0.25 + (i % 7) * 0.16;
    _vec.set(Math.cos(theta), elev, Math.sin(theta)).normalize();

    petalSeeds.push({
      dx: _vec.x,
      dy: _vec.y,
      dz: _vec.z,
      speed: 1.5 + (i % 6) * 0.36,
      spinX: (i % 2 === 0 ? 1 : -1) * (1.8 + (i % 4) * 0.6),
      spinY: (i % 3 - 1) * 2.4,
      spinZ: (i % 2 === 1 ? 1 : -1) * (1.5 + (i % 5) * 0.45),
      flutterFreq: 4.5 + (i % 5) * 1.3,
      flutterAmp: 0.12 + (i % 4) * 0.05,
      scale: 0.62 + (i % 4) * 0.22,
      delay: (i % 6) * 0.042, // Staggered organic puff waves
    });
  }
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;

  // 7B. Soft Glowing Thermal Ember Sparks rising smoothly on air currents
  const emberCount = Math.max(16, Math.floor(config.burstParticleCount * 0.6));
  const emberGeo = track(new THREE.SphereGeometry(config.particleSize * 0.62, 6, 6));
  const emberMat = track(
    new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const emberInst = new THREE.InstancedMesh(emberGeo, emberMat, emberCount);
  emberInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  emberInst.frustumCulled = false;
  emberInst.visible = false;
  group.add(emberInst);

  const emberSeeds: EmberSeed[] = [];
  for (let i = 0; i < emberCount; i++) {
    _color.set(i % 3 === 0 ? config.burstCoreColor : palette[(i + 2) % palette.length]);
    emberInst.setColorAt(i, _color);

    const theta = (i / emberCount) * Math.PI * 2 + (i % 3) * 0.41;
    const elev = 0.45 + (i % 5) * 0.22;
    _vec.set(Math.cos(theta), elev, Math.sin(theta)).normalize();
    emberSeeds.push({
      dx: _vec.x,
      dy: _vec.y,
      dz: _vec.z,
      speed: 1.15 + (i % 5) * 0.34,
      lift: 0.48 + (i % 4) * 0.18,
      swayFreq: 3.2 + (i % 4) * 0.9,
      scale: 0.48 + (i % 4) * 0.18,
      delay: (i % 5) * 0.05,
    });
  }
  if (emberInst.instanceColor) emberInst.instanceColor.needsUpdate = true;

  const updateAmbient: HatchVfxSystem['updateAmbient'] = (
    elapsed,
    stage,
    progress,
    centerY = 0
  ) => {
    let opacity = 0.45;
    let orbitBoost = 1;
    let radiusFactor = 1;
    let spiralPinch = 0;

    if (stage === 'reveal') {
      opacity = Math.min(0.56, progress * 0.72);
      orbitBoost = 0.65;
      radiusFactor = 1.18 - progress * 0.14;
    } else if (stage === 'charge') {
      opacity = 0.56 + progress * 0.36;
      orbitBoost = 1.2 + progress * 2.25;
      radiusFactor = 1.04 - progress * 0.34;
      spiralPinch = progress * 0.35;
    } else if (stage === 'still') {
      opacity = 0.94;
      orbitBoost = 0.12;
      radiusFactor = 0.68;
      spiralPinch = 0.35;
    } else if (stage === 'break') {
      opacity = Math.max(0.42, 0.92 - progress * 0.4);
      orbitBoost = 1.05;
      radiusFactor = 0.74 + progress * 0.85;
    } else if (stage === 'emerge') {
      opacity = 0.48 + progress * 0.14;
      orbitBoost = 0.58;
      radiusFactor = 1.26;
    } else {
      opacity = 0.52;
      orbitBoost = 0.42;
      radiusFactor = 1.32;
    }

    ambientMat.opacity = opacity;
    wispMat.opacity = opacity * 0.85;

    for (let i = 0; i < ambientSeeds.length; i++) {
      const s = ambientSeeds[i];
      const ang = s.angle + elapsed * s.driftSpeed * orbitBoost;
      const rx = s.radius * radiusFactor;
      const rz = rx * s.eccentricity;

      // Local orbital plane coordinates before tilting
      const lx = Math.cos(ang) * rx;
      const lz = Math.sin(ang) * rz;
      const ly = Math.sin(elapsed * 1.4 + s.phase) * 0.14 * (1 - spiralPinch * 0.5);

      _vec.set(lx, ly, lz);
      _euler.set(s.tiltX, 0, s.tiltZ);
      _vec.applyEuler(_euler);

      _dummy.position.set(
        _vec.x,
        centerY + s.yOffset * (1 - spiralPinch * 0.4) + _vec.y,
        _vec.z
      );
      _dummy.rotation.set(
        elapsed * Math.abs(s.driftSpeed) * 1.4,
        ang + s.phase,
        s.tiltZ
      );
      const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * s.twinkleSpeed + s.phase));
      _dummy.scale.setScalar(s.scale * twinkle);
      _dummy.updateMatrix();
      ambientInst.setMatrixAt(i, _dummy.matrix);
    }
    ambientInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < wispSeeds.length; i++) {
      const w = wispSeeds[i];
      const ang = w.angle - elapsed * w.speed * orbitBoost * 0.85;
      const r = w.radius * radiusFactor * (0.94 + 0.08 * Math.sin(elapsed * 1.8 + w.phase));
      const y =
        centerY +
        Math.sin(ang * 2 + elapsed * 0.9 + w.phase) * w.yAmp * (1 - spiralPinch * 0.35);

      _dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
      _dummy.rotation.set(0, 0, 0);
      const breath = 0.6 + 0.4 * Math.sin(elapsed * 3.1 + w.phase);
      _dummy.scale.setScalar(w.scale * breath);
      _dummy.updateMatrix();
      wispInst.setMatrixAt(i, _dummy.matrix);
    }
    wispInst.instanceMatrix.needsUpdate = true;
  };

  const updateChargeRing: HatchVfxSystem['updateChargeRing'] = () => {
    // Circles around the egg intentionally omitted for clean minimal studio visuals
  };

  const updateBurst: HatchVfxSystem['updateBurst'] = (burstElapsed, fadeAfter = 2.6) => {
    if (burstElapsed < 0 || burstElapsed > fadeAfter + 0.45) {
      petalInst.visible = false;
      emberInst.visible = false;
      return;
    }

    const globalNorm = Math.min(1, burstElapsed / fadeAfter);
    const alpha = Math.max(0, 1 - Math.pow(globalNorm, 1.45));
    if (alpha <= 0.01) {
      petalInst.visible = false;
      emberInst.visible = false;
      return;
    }

    petalInst.visible = true;
    emberInst.visible = true;
    petalMat.opacity = alpha * 0.9;
    emberMat.opacity = alpha * 0.85;

    // Aerodynamic curved petals: initial bloom with strong air drag + gentle leaf-like flutter & thermal lift
    for (let i = 0; i < petalSeeds.length; i++) {
      const p = petalSeeds[i];
      const lt = Math.max(0, burstElapsed - p.delay);
      if (lt <= 0.001) {
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        petalInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      // Exponential drag gives organic fast initial puff that softly brakes into floating drift
      const dragDist = ((1 - Math.exp(-lt * 2.15)) / 2.15) * p.speed * 2.05;
      const flutterX = Math.sin(lt * p.flutterFreq + i) * p.flutterAmp * Math.min(1, lt * 1.8);
      const flutterZ = Math.cos(lt * p.flutterFreq * 0.85 + i) * p.flutterAmp * Math.min(1, lt * 1.8);
      const gravityArc = -0.32 * lt * lt + 0.28 * Math.min(1.4, lt);

      _dummy.position.set(
        p.dx * dragDist + flutterX,
        p.dy * dragDist + gravityArc,
        p.dz * dragDist + flutterZ
      );
      _dummy.rotation.set(
        lt * p.spinX + Math.sin(lt * p.flutterFreq) * 0.45,
        lt * p.spinY,
        lt * p.spinZ + Math.cos(lt * p.flutterFreq * 0.8) * 0.45
      );
      const swellIn = Math.min(1, lt / 0.14);
      const fadeShrink = 1 - Math.max(0, (lt - fadeAfter * 0.55) / (fadeAfter * 0.45)) * 0.68;
      _dummy.scale.setScalar(Math.max(0.02, p.scale * swellIn * fadeShrink));
      _dummy.updateMatrix();
      petalInst.setMatrixAt(i, _dummy.matrix);
    }
    petalInst.instanceMatrix.needsUpdate = true;

    // Soft glowing embers rising organically in gentle spirals
    for (let i = 0; i < emberSeeds.length; i++) {
      const e = emberSeeds[i];
      const lt = Math.max(0, burstElapsed - e.delay);
      if (lt <= 0.001) {
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        emberInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const dragDist = ((1 - Math.exp(-lt * 2.4)) / 2.4) * e.speed * 1.75;
      const swirl = Math.sin(lt * e.swayFreq + i * 0.7) * 0.14 * Math.min(1, lt * 1.5);
      _dummy.position.set(
        e.dx * dragDist + swirl,
        e.dy * dragDist + lt * e.lift * 0.45,
        e.dz * dragDist - swirl * 0.7
      );
      _dummy.rotation.set(0, 0, 0);
      const shimmer = 0.65 + 0.35 * Math.sin(lt * 7.5 + i);
      const fadeShrink = 1 - Math.min(1, lt / fadeAfter) * 0.72;
      _dummy.scale.setScalar(Math.max(0.02, e.scale * shimmer * fadeShrink));
      _dummy.updateMatrix();
      emberInst.setMatrixAt(i, _dummy.matrix);
    }
    emberInst.instanceMatrix.needsUpdate = true;
  };

  const updatePedestal: HatchVfxSystem['updatePedestal'] = (
    opacity,
    elapsed,
    pedestalTopY
  ) => {
    const clamped = Math.max(0, Math.min(1, opacity));
    if (clamped <= 0.01) {
      pedestalGroup.visible = false;
      contactShadow.position.y = -1.04;
      shadowMat.opacity = 0.58;
      return;
    }

    pedestalGroup.visible = true;
    pedestalGroup.position.y = pedestalTopY;
    pedestalGroup.scale.setScalar(0.86 + clamped * 0.14);

    baseMat.opacity = clamped * 0.98;
    capMat.opacity = clamped * 0.98;
    ringMat.opacity = clamped;
    ringMat.emissiveIntensity =
      config.pedestalGlowIntensity * (0.85 + Math.sin(elapsed * 2.0) * 0.15) * clamped;
    if (outerRingMat) {
      outerRingMat.opacity = clamped * 0.85;
    }

    contactShadow.position.y = pedestalTopY - 0.135;
    shadowMat.opacity = 0.45 + clamped * 0.25;
  };

  const updateShockwave: HatchVfxSystem['updateShockwave'] = () => {
    // Expanding torus shockwave circles omitted
  };

  const updateFlash: HatchVfxSystem['updateFlash'] = (opacity, scale, beamOpacity = 0) => {
    const safeOpacity = Math.max(0, Math.min(0.92, opacity));
    flashSprite.visible = safeOpacity > 0.008;
    flashMat.opacity = safeOpacity;
    flashSprite.scale.setScalar(Math.max(0.2, scale * 2.2));

    const safeBeam = Math.max(0, Math.min(0.75, beamOpacity));
    lightBeam.visible = safeBeam > 0.008;
    beamMat.opacity = safeBeam;
    lightBeam.scale.set(0.8 + scale * 0.35, 1, 0.8 + scale * 0.35);
  };

  const reset = () => {
    pedestalGroup.visible = false;
    petalInst.visible = false;
    emberInst.visible = false;
    flashSprite.visible = false;
    flashMat.opacity = 0;
    lightBeam.visible = false;
    beamMat.opacity = 0;
    ambientMat.opacity = 0;
    wispMat.opacity = 0;
    contactShadow.position.y = -1.04;
    shadowMat.opacity = 0.58;
  };

  return {
    group,
    pedestalGroup,
    updateAmbient,
    updateChargeRing,
    updateBurst,
    updatePedestal,
    updateShockwave,
    updateFlash,
    reset,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
