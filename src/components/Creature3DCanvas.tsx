import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CreatureDefinition } from '../types/incubator';
import { buildCreature3D } from '../three/creatureBuilder';
import { detectSoftwareWebGL } from '../three/eggBuilder';

interface Creature3DCanvasProps {
  creature: CreatureDefinition;
  size?: number;
  interactive?: boolean;
  specialTrigger?: number;
  className?: string;
  onTap?: () => void;
}

export const Creature3DCanvas: React.FC<Creature3DCanvasProps> = ({
  creature,
  size = 240,
  interactive = true,
  specialTrigger = 0,
  className = '',
  onTap,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const specialRef = useRef(0);
  const onTapRef = useRef(onTap);
  onTapRef.current = onTap;

  useEffect(() => {
    if (specialTrigger > 0) {
      specialRef.current = 1;
    }
  }, [specialTrigger]);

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

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 25);
    camera.position.set(0, 0.35, 4.45);
    camera.lookAt(0, 0.05, 0);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 2.0);
    keyLight.position.set(3.5, 4.8, 4.2);
    const rimLight = new THREE.DirectionalLight(creature.accentColor, 2.0);
    rimLight.position.set(-3.8, 2.4, -3.2);
    const fillLight = new THREE.AmbientLight('#9EC5EE', 0.65);
    scene.add(keyLight, rimLight, fillLight);

    const built = buildCreature3D(creature);
    scene.add(built.group);

    let dragging = false;
    let downPos = { x: 0, y: 0 };
    let lastPos = { x: 0, y: 0 };
    let rotY = 0;
    let rotX = 0.06;
    let targetRotY = 0;
    let targetRotX = 0.06;
    let tapImpulse = 0;
    let contextLost = false;

    const dom = renderer.domElement;
    dom.style.width = '100%';
    dom.style.height = '100%';
    dom.style.touchAction = interactive ? 'none' : 'auto';
    dom.style.cursor = interactive ? 'grab' : 'default';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    const onPointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      dragging = true;
      downPos = { x: e.clientX, y: e.clientY };
      lastPos = { x: e.clientX, y: e.clientY };
      dom.style.cursor = 'grabbing';
      try {
        dom.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || !interactive) return;
      const dx = e.clientX - lastPos.x;
      const dy = e.clientY - lastPos.y;
      lastPos = { x: e.clientX, y: e.clientY };
      targetRotY += dx * 0.015;
      targetRotX = Math.max(-0.42, Math.min(0.42, targetRotX + dy * 0.01));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!interactive) return;
      if (dragging) {
        const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        if (dist < 7) {
          tapImpulse = 1;
          onTapRef.current?.();
        }
      }
      dragging = false;
      dom.style.cursor = interactive ? 'grab' : 'default';
    };

    if (interactive) {
      dom.addEventListener('pointerdown', onPointerDown);
      dom.addEventListener('pointermove', onPointerMove);
      dom.addEventListener('pointerup', onPointerUp);
      dom.addEventListener('pointercancel', onPointerUp);
    }

    let rafId = 0;
    const start = performance.now();
    let prevTime = start;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || contextLost) {
        prevTime = now;
        return;
      }

      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const elapsed = (now - start) / 1000;

      if (!dragging) {
        targetRotY += 0.3 * dt;
        targetRotX += (0.06 - targetRotX) * (1 - Math.exp(-3 * dt));
      }

      const damp = 1 - Math.exp(-9 * dt);
      rotY += (targetRotY - rotY) * damp;
      rotX += (targetRotX - rotX) * damp;

      if (tapImpulse > 0) tapImpulse = Math.max(0, tapImpulse - 2.1 * dt);
      if (specialRef.current > 0) specialRef.current = Math.max(0, specialRef.current - 1.3 * dt);

      built.group.rotation.y = rotY;
      built.group.rotation.x = rotX;
      built.update(elapsed, tapImpulse, specialRef.current);
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      if (interactive) {
        dom.removeEventListener('pointerdown', onPointerDown);
        dom.removeEventListener('pointermove', onPointerMove);
        dom.removeEventListener('pointerup', onPointerUp);
        dom.removeEventListener('pointercancel', onPointerUp);
      }
      built.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [
    creature.id,
    creature.archetype,
    creature.animationType,
    creature.pattern,
    creature.primaryColor,
    creature.secondaryColor,
    creature.accentColor,
    size,
    interactive,
  ]);

  return (
    <div
      ref={hostRef}
      style={{ width: size, height: size }}
      className={`relative flex items-center justify-center select-none ${className}`}
    />
  );
};
