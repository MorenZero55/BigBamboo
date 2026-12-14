import * as THREE from 'three';
import { EggVisualStyle } from '../../types/incubator';

interface ShellShard {
  mesh: THREE.Mesh;
  origin: THREE.Vector3;
  velocity: THREE.Vector3;
  angVel: THREE.Vector3;
  swayFreq: number;
  swayAmp: number;
  delay: number;
}

export interface ShellFragmentSystem {
  group: THREE.Group;
  trigger: (velocityScale: number) => void;
  reset: () => void;
  update: (burstElapsed: number) => void;
  dispose: () => void;
}

function eggProfilePoint(t: number, height = 1.92): { r: number; y: number } {
  const clamped = Math.max(0.002, Math.min(0.998, t));
  const y = (clamped - 0.5) * height;
  const r = Math.sin(clamped * Math.PI) * (1 - 0.24 * clamped) * 0.72 * 1.08;
  return { r: Math.max(0.02, r), y };
}

/**
 * Generates an organic asymmetrical polygonal curved eggshell shard
 * (irregular Voronoi-like edges instead of rigid uniform grid tiles).
 */
function createOrganicShardGeometry(
  tCenter: number,
  phiCenter: number,
  tRadius: number,
  phiRadius: number,
  seed: number
): THREE.BufferGeometry {
  const sides = 5 + (seed % 3); // 5, 6, or 7 irregular sides
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  const centerPt = eggProfilePoint(tCenter);
  const cx = Math.cos(phiCenter) * centerPt.r;
  const cy = centerPt.y;
  const cz = Math.sin(phiCenter) * centerPt.r;

  const pushVertexOnEgg = (t: number, phi: number) => {
    const { r, y } = eggProfilePoint(t);
    const cosP = Math.cos(phi);
    const sinP = Math.sin(phi);
    positions.push(cosP * r - cx, y - cy, sinP * r - cz);

    const pNext = eggProfilePoint(Math.min(0.999, t + 0.01));
    const pPrev = eggProfilePoint(Math.max(0.001, t - 0.01));
    const dr = pNext.r - pPrev.r;
    const dy = pNext.y - pPrev.y;
    const nx = cosP * dy;
    const ny = -dr;
    const nz = sinP * dy;
    const len = Math.hypot(nx, ny, nz) || 1;
    normals.push(nx / len, ny / len, nz / len);
  };

  // Center vertex (index 0)
  pushVertexOnEgg(tCenter, phiCenter);

  // Irregular jagged perimeter vertices around the center
  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * Math.PI * 2 + (seed % 7) * 0.25;
    const wobble = 0.65 + ((seed * 19 + i * 37) % 10) * 0.06;
    const t = Math.max(0.08, Math.min(0.92, tCenter + Math.sin(ang) * tRadius * wobble));
    const phi = phiCenter + Math.cos(ang) * phiRadius * wobble;
    pushVertexOnEgg(t, phi);
  }

  for (let i = 1; i <= sides; i++) {
    const next = i === sides ? 1 : i + 1;
    indices.push(0, i, next);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.userData.anchor = new THREE.Vector3(cx, cy, cz);
  return geo;
}

export function createShellFragmentSystem(
  eggVisual: EggVisualStyle,
  fragmentCount: number,
  rimGlowColor: string
): ShellFragmentSystem {
  const group = new THREE.Group();
  group.visible = false;

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Primary shard material + subtle luminous accent shard material
  const primaryMat = track(
    new THREE.MeshStandardMaterial({
      color: eggVisual.primaryColor,
      emissive: new THREE.Color(rimGlowColor),
      emissiveIntensity: 0.6,
      metalness: 0.56,
      roughness: 0.22,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const accentMat = track(
    new THREE.MeshStandardMaterial({
      color: eggVisual.secondaryColor,
      emissive: new THREE.Color(eggVisual.glowColor),
      emissiveIntensity: 0.85,
      metalness: 0.62,
      roughness: 0.18,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const shards: ShellShard[] = [];
  const count = Math.max(10, Math.min(18, fragmentCount));

  for (let i = 0; i < count; i++) {
    // Organic scattered angles around the fracture seam (non-uniform spacing!)
    const basePhi = (i / count) * Math.PI * 2 + ((i * 7) % 5) * 0.16;
    const tCenter = 0.36 + ((i * 3) % 5) * 0.065;
    const isFineSplinter = i % 3 === 2;
    const tRadius = isFineSplinter ? 0.045 : 0.075 + (i % 3) * 0.022;
    const phiRadius = isFineSplinter ? 0.16 : 0.26 + (i % 4) * 0.06;

    const geo = track(createOrganicShardGeometry(tCenter, basePhi, tRadius, phiRadius, i + 3));
    const anchor = (geo.userData.anchor as THREE.Vector3).clone();

    const shardMesh = new THREE.Mesh(geo, i % 4 === 1 ? accentMat : primaryMat);
    shardMesh.castShadow = false;

    const radialX = Math.cos(basePhi);
    const radialZ = Math.sin(basePhi);
    const tangentialShift = ((i % 2 === 0 ? 1 : -1) * 0.32);
    const outSpeed = isFineSplinter ? 1.85 + (i % 4) * 0.35 : 1.45 + (i % 4) * 0.28;
    const upward = 0.65 + (i % 4) * 0.36;

    const velocity = new THREE.Vector3(
      (radialX - radialZ * tangentialShift) * outSpeed,
      upward,
      (radialZ + radialX * tangentialShift) * outSpeed
    );

    const angVel = new THREE.Vector3(
      (i % 2 === 0 ? 1 : -1) * (2.6 + (i % 5) * 0.55),
      (i % 3 - 1) * 3.1,
      (i % 2 === 1 ? 1 : -1) * (2.4 + (i % 4) * 0.6)
    );

    shardMesh.position.copy(anchor);
    group.add(shardMesh);

    shards.push({
      mesh: shardMesh,
      origin: anchor,
      velocity,
      angVel,
      swayFreq: 3.4 + (i % 4) * 0.85,
      swayAmp: isFineSplinter ? 0.09 : 0.045,
      delay: (i % 5) * 0.026,
    });
  }

  let activePower = 1;
  let triggered = false;

  const reset = () => {
    triggered = false;
    group.visible = false;
    primaryMat.opacity = 1;
    accentMat.opacity = 1;
    primaryMat.emissiveIntensity = 0.6;
    accentMat.emissiveIntensity = 0.85;
    for (const s of shards) {
      s.mesh.position.copy(s.origin);
      s.mesh.rotation.set(0, 0, 0);
      s.mesh.scale.setScalar(1);
    }
  };

  return {
    group,
    trigger: (velocityScale: number) => {
      activePower = Math.max(0.65, velocityScale);
      triggered = true;
      group.visible = true;
      primaryMat.opacity = 1;
      accentMat.opacity = 1;
    },
    reset,
    update: (burstElapsed: number) => {
      if (!triggered || burstElapsed < 0) return;

      const fadeProgress = Math.max(0, Math.min(1, (burstElapsed - 0.55) / 1.15));
      const alpha = Math.pow(1 - fadeProgress, 1.55);

      if (alpha <= 0.01) {
        group.visible = false;
        return;
      }

      group.visible = true;
      primaryMat.opacity = alpha;
      accentMat.opacity = alpha;
      primaryMat.emissiveIntensity = 0.6 + (1 - fadeProgress) * 0.7;
      accentMat.emissiveIntensity = 0.85 + (1 - fadeProgress) * 0.9;

      const gravity = -2.45;
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        const rawT = Math.max(0, burstElapsed - s.delay);
        const dragT = (1 - Math.exp(-rawT * 2.15)) / 2.15;
        const p = activePower * 0.72;
        const flutter = Math.sin(rawT * s.swayFreq + i) * s.swayAmp * Math.min(1, rawT * 2);

        s.mesh.position.set(
          s.origin.x + s.velocity.x * p * dragT + flutter,
          s.origin.y + s.velocity.y * p * dragT + 0.5 * gravity * rawT * rawT,
          s.origin.z + s.velocity.z * p * dragT - flutter * 0.7
        );
        s.mesh.rotation.set(
          s.angVel.x * dragT * 0.78,
          s.angVel.y * dragT * 0.78,
          s.angVel.z * dragT * 0.78
        );
        s.mesh.scale.setScalar(Math.max(0.24, 1 - fadeProgress * 0.5));
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
