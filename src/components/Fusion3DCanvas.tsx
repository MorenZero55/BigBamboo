import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CreatureDefinition } from '../types/incubator';
import { buildCreature3D } from '../three/creatureBuilder';
import { detectSoftwareWebGL } from '../three/eggBuilder';

export type FusionPhase = 'orbit' | 'spiral' | 'flash' | 'materialize';

interface Fusion3DCanvasProps {
  creatureA: CreatureDefinition;
  creatureB: CreatureDefinition;
  resultCreature?: CreatureDefinition | null;
  phase: FusionPhase;
  size?: number;
  className?: string;
}

export const Fusion3DCanvas: React.FC<Fusion3DCanvasProps> = ({
  creatureA,
  creatureB,
  resultCreature,
  phase,
  size = 280,
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<FusionPhase>(phase);
  const phaseAtRef = useRef<number>(performance.now());

  useEffect(() => {
    phaseRef.current = phase;
    phaseAtRef.current = performance.now();
  }, [phase]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const isSW = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isSW,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSW ? 1.15 : 1.5));
    renderer.setSize(size, size);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 35);
    camera.position.set(0, 0.42, 5.25);
    camera.lookAt(0, 0, 0);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 2.0);
    keyLight.position.set(4, 5, 4);
    const glowCol = resultCreature?.accentColor || '#38AFFF';
    const rimLight = new THREE.DirectionalLight(glowCol, 2.2);
    rimLight.position.set(-4, 2, -4);
    const fillLight = new THREE.AmbientLight('#8BB8E8', 0.65);
    scene.add(keyLight, rimLight, fillLight);

    const cA = buildCreature3D(creatureA);
    const cB = buildCreature3D(creatureB);
    cA.group.scale.setScalar(0.68);
    cB.group.scale.setScalar(0.68);
    scene.add(cA.group, cB.group);

    const cRes = buildCreature3D(resultCreature || creatureA);
    cRes.group.visible = false;
    cRes.group.scale.setScalar(0.01);
    scene.add(cRes.group);

    const ringGeo = new THREE.TorusGeometry(1.15, 0.025, 10, 48);
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#75C9FF',
      emissive: '#38AFFF',
      emissiveIntensity: 2.0,
      roughness: 0.15,
      transparent: true,
      opacity: 0.85,
    });
    const vortexRing1 = new THREE.Mesh(ringGeo, ringMat);
    vortexRing1.rotation.x = Math.PI / 2.2;
    const vortexRing2 = new THREE.Mesh(ringGeo, ringMat);
    vortexRing2.rotation.set(Math.PI / 3, 0.5, 0);
    scene.add(vortexRing1, vortexRing2);

    const flashGeo = new THREE.SphereGeometry(0.45, 18, 18);
    const flashMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0,
    });
    const flashOrb = new THREE.Mesh(flashGeo, flashMat);
    scene.add(flashOrb);

    let contextLost = false;
    const dom = renderer.domElement;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    let rafId = 0;
    const start = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || contextLost) return;

      const elapsed = (now - start) / 1000;
      const pTime = (now - phaseAtRef.current) / 1000;
      const curPhase = phaseRef.current;

      if (curPhase === 'orbit') {
        const t = Math.min(1, pTime / 1.0);
        const radius = 1.24 - t * 0.1;
        const angle = elapsed * 2.8;
        cA.group.visible = true;
        cB.group.visible = true;
        cRes.group.visible = false;

        cA.group.position.set(Math.cos(angle) * radius, Math.sin(elapsed * 3) * 0.15, Math.sin(angle) * radius);
        cB.group.position.set(-Math.cos(angle) * radius, -Math.sin(elapsed * 3) * 0.15, -Math.sin(angle) * radius);
        cA.group.rotation.y = elapsed * 1.4;
        cB.group.rotation.y = -elapsed * 1.4;
        cA.update(elapsed, 0.2, 0);
        cB.update(elapsed, 0.2, 0);

        vortexRing1.rotation.z = elapsed * 1.8;
        vortexRing2.rotation.z = -elapsed * 2.2;
        ringMat.opacity = 0.45 + t * 0.35;
        flashMat.opacity = 0;
      } else if (curPhase === 'spiral') {
        const t = Math.min(1, pTime / 1.1);
        const radius = Math.max(0.05, 1.14 * (1 - t * 0.92));
        const angle = elapsed * (3.6 + t * 6.5);
        const scale = 0.68 * (1 - t * 0.42);

        cA.group.position.set(Math.cos(angle) * radius, (1 - t) * 0.14, Math.sin(angle) * radius);
        cB.group.position.set(-Math.cos(angle) * radius, -(1 - t) * 0.14, -Math.sin(angle) * radius);
        cA.group.scale.setScalar(scale);
        cB.group.scale.setScalar(scale);
        cA.update(elapsed, 0.5, t * 0.6);
        cB.update(elapsed, 0.5, t * 0.6);

        vortexRing1.scale.setScalar(1 + t * 0.32);
        vortexRing1.rotation.z = elapsed * 5.0;
        vortexRing2.rotation.z = -elapsed * 5.5;
        ringMat.opacity = 0.88;
        flashMat.opacity = t * 0.45;
        flashOrb.scale.setScalar(0.4 + t * 1.05);
      } else if (curPhase === 'flash') {
        const t = Math.min(1, pTime / 0.48);
        cA.group.visible = false;
        cB.group.visible = false;
        cRes.group.visible = true;
        cRes.group.scale.setScalar(Math.max(0.05, t * 0.98));
        cRes.group.rotation.y = elapsed * 3.0;
        cRes.update(elapsed, 0.85, 0.5);

        flashMat.opacity = Math.sin(t * Math.PI);
        flashOrb.scale.setScalar(1.15 + t * 2.2);
        ringMat.opacity = 1 - t * 0.4;
      } else {
        const t = Math.min(1, pTime / 0.55);
        const ease = 1 - Math.pow(1 - t, 3);
        cA.group.visible = false;
        cB.group.visible = false;
        flashMat.opacity = 0;
        ringMat.opacity = Math.max(0.16, 0.55 - ease * 0.39);
        vortexRing1.rotation.z = elapsed * 1.0;
        vortexRing2.rotation.z = -elapsed * 1.2;

        cRes.group.visible = true;
        cRes.group.scale.setScalar(0.95 + ease * 0.1);
        cRes.group.position.y = Math.sin(elapsed * 2) * 0.06;
        cRes.group.rotation.y = elapsed * 0.75;
        cRes.update(elapsed, 0, Math.max(0, 1 - t * 1.4));
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      cA.dispose();
      cB.dispose();
      cRes.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      flashGeo.dispose();
      flashMat.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [creatureA, creatureB, resultCreature, size]);

  return (
    <div
      ref={hostRef}
      style={{ width: size, height: size }}
      className={`relative flex items-center justify-center select-none ${className}`}
    />
  );
};
