import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EggVisualStyle } from '../types/incubator';
import { buildEgg3D, detectSoftwareWebGL } from '../three/eggBuilder';

interface Egg3DCanvasProps {
  visual: EggVisualStyle;
  size?: number;
  readyToOpen?: boolean;
  interactive?: boolean;
  className?: string;
  onTap?: () => void;
}

export const Egg3DCanvas: React.FC<Egg3DCanvasProps> = ({
  visual,
  size = 280,
  readyToOpen = false,
  interactive = true,
  className = '',
  onTap,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const readyRef = useRef(readyToOpen);
  readyRef.current = readyToOpen;
  const onTapRef = useRef(onTap);
  onTapRef.current = onTap;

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
    renderer.toneMappingExposure = 1.22;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 25);
    camera.position.set(0, 0.2, 4.65);
    camera.lookAt(0, 0, 0);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 2.15);
    keyLight.position.set(3.5, 4.8, 4.5);
    const rimLight = new THREE.DirectionalLight(visual.glowColor, 2.2);
    rimLight.position.set(-4, 2.4, -3.5);
    const fillLight = new THREE.AmbientLight('#8BB8E8', 0.65);
    scene.add(keyLight, rimLight, fillLight);

    const built = buildEgg3D(visual);
    scene.add(built.group);

    let dragging = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastPos = { x: 0, y: 0 };
    let rotY = 0;
    let rotX = 0.08;
    let targetRotY = 0;
    let targetRotX = 0.08;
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
      pointerDownPos = { x: e.clientX, y: e.clientY };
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
      targetRotY += dx * 0.013;
      targetRotX = Math.max(-0.48, Math.min(0.48, targetRotX + dy * 0.009));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!interactive) return;
      if (dragging) {
        const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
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
        if (built.animationStyle === 'mystery_poise') {
          // Keep the front '?' facing forward with a sleek gentle showcase sway (never 360 spin)
          const idleYaw = Math.sin(elapsed * 0.85) * 0.22;
          targetRotY += (idleYaw - targetRotY) * (1 - Math.exp(-3.4 * dt));
        } else {
          let autoSpeed = 0.42;
          if (built.animationStyle === 'turntable_pulse') {
            // Dramatic mechanical ratchet burst spin
            const burst = Math.pow(Math.max(0, Math.sin(elapsed * 1.9)), 3);
            autoSpeed = 0.2 + burst * 1.9;
          } else if (built.animationStyle === 'singularity_ascend') {
            autoSpeed = 0.55 + Math.pow(Math.max(0, Math.sin(elapsed * 1.3)), 4) * 2.1;
          } else if (built.animationStyle === 'celestial_waltz') {
            autoSpeed = 0.65;
          } else if (built.animationStyle === 'regal_poise') {
            autoSpeed = 0.34;
          }
          targetRotY += autoSpeed * dt;
        }
        targetRotX += (0.08 - targetRotX) * (1 - Math.exp(-3 * dt));
      }

      const damp = 1 - Math.exp(-9 * dt);
      rotY += (targetRotY - rotY) * damp;
      rotX += (targetRotX - rotX) * damp;

      if (tapImpulse > 0) {
        tapImpulse = Math.max(0, tapImpulse - 1.95 * dt);
      }

      const readyShake = readyRef.current ? Math.sin(elapsed * 20) * 0.055 : 0;
      const crackVal = readyRef.current ? 0.72 + Math.sin(elapsed * 4.5) * 0.28 : 0;

      // Dramatic, engaging per-egg motion choreography
      let floatY = 0;
      let driftX = 0;
      let swayX = 0;
      let swayZ = 0;
      let breathScale = 1;
      let rimBoost = 2.0;

      switch (built.animationStyle) {
        case 'mystery_poise': {
          // Subtle floating poise keeping the front '?' heroically readable
          floatY = Math.sin(elapsed * 2.0) * 0.085;
          swayX = Math.cos(elapsed * 1.3) * 0.045;
          swayZ = Math.sin(elapsed * 1.5) * 0.06;
          breathScale = 1 + Math.sin(elapsed * 2.0) * 0.018;
          rimBoost = 2.1 + Math.sin(elapsed * 2.2) * 0.85;
          break;
        }
        case 'gentle_bob': {
          // Lively bouncy hop with playful wobble
          const hop = Math.abs(Math.sin(elapsed * 2.2));
          floatY = hop * 0.14 - 0.04;
          swayZ = Math.sin(elapsed * 2.2) * 0.11;
          breathScale = 1 + (1 - hop) * 0.032;
          rimBoost = 1.9 + hop * 0.8;
          break;
        }
        case 'turntable_pulse': {
          // Precision mechanical pulse & sharp recoil tilt
          const snap = Math.pow(Math.max(0, Math.sin(elapsed * 1.9)), 4);
          floatY = Math.sin(elapsed * 3.8) * 0.05 + snap * 0.09;
          swayX = snap * 0.14;
          swayZ = Math.sin(elapsed * 3.8) * 0.045;
          rimBoost = 2.0 + snap * 2.0;
          break;
        }
        case 'prism_shimmer': {
          // Sweeping figure-8 light-catching crystal dance
          driftX = Math.sin(elapsed * 1.4) * 0.09;
          floatY = Math.sin(elapsed * 2.8) * 0.11;
          swayX = Math.sin(elapsed * 1.4) * 0.14;
          swayZ = Math.cos(elapsed * 1.4) * 0.13;
          rimBoost = 2.4 + Math.abs(Math.sin(elapsed * 2.1)) * 1.6;
          break;
        }
        case 'orbit_tilt': {
          // Dramatic gyroscopic swoop with sudden dark-energy micro-shiver
          const shiver = Math.pow(Math.max(0, Math.sin(elapsed * 1.6)), 14) * Math.sin(elapsed * 34) * 0.07;
          driftX = Math.sin(elapsed * 1.55) * 0.1;
          floatY = Math.sin(elapsed * 3.1) * 0.11;
          swayZ = -Math.sin(elapsed * 1.55) * 0.16 + shiver;
          swayX = Math.cos(elapsed * 1.55) * 0.08;
          rimBoost = 2.0 + Math.abs(shiver) * 24;
          break;
        }
        case 'rune_levitate': {
          // Arcane surge rising dramatically in midair with glowing light flare
          const surge = Math.pow((Math.sin(elapsed * 1.65) + 1) * 0.5, 2);
          floatY = 0.02 + surge * 0.2;
          swayX = Math.sin(elapsed * 2.1) * 0.1;
          swayZ = Math.cos(elapsed * 1.7) * 0.09;
          breathScale = 1 + surge * 0.035;
          rimBoost = 2.0 + surge * 2.4;
          break;
        }
        case 'regal_poise': {
          // Majestic royal showcase arc catching warm gold reflections
          floatY = Math.sin(elapsed * 1.5) * 0.1 + 0.03;
          swayX = 0.08 + Math.sin(elapsed * 1.1) * 0.12;
          swayZ = Math.sin(elapsed * 0.9) * 0.1;
          rimBoost = 2.2 + Math.sin(elapsed * 1.8) * 0.9;
          break;
        }
        case 'heartbeat_surge': {
          // Dramatic double lub-DUB dragon heartbeat with physical shudder
          const lub = Math.pow(Math.max(0, Math.sin(elapsed * 2.6)), 8);
          const dub = Math.pow(Math.max(0, Math.sin(elapsed * 2.6 - 0.55)), 10);
          const beat = lub + dub * 0.85;
          floatY = Math.sin(elapsed * 1.8) * 0.07 + beat * 0.12;
          breathScale = 1 + beat * 0.085;
          swayX = beat * -0.11;
          swayZ = Math.sin(elapsed * 18) * beat * 0.06;
          rimBoost = 1.9 + beat * 3.0;
          break;
        }
        case 'pendulum_arc': {
          // Deep mystical relic pendulum swing
          const swing = Math.sin(elapsed * 1.35);
          driftX = swing * 0.12;
          floatY = Math.abs(Math.cos(elapsed * 1.35)) * 0.1;
          swayZ = -swing * 0.19;
          swayX = Math.cos(elapsed * 2.7) * 0.07;
          rimBoost = 2.1 + Math.abs(swing) * 1.1;
          break;
        }
        case 'celestial_waltz': {
          // Soaring 3D orbital helix
          driftX = Math.cos(elapsed * 1.7) * 0.1;
          floatY = Math.sin(elapsed * 2.4) * 0.14;
          swayX = Math.sin(elapsed * 1.7) * 0.16;
          swayZ = Math.cos(elapsed * 1.7) * 0.15;
          rimBoost = 2.3 + Math.sin(elapsed * 3.0) * 1.2;
          break;
        }
        case 'singularity_ascend': {
          // Gravity-defying surge & weightless snap
          const pulse = Math.pow(Math.max(0, Math.sin(elapsed * 1.3)), 4);
          floatY = 0.04 + Math.sin(elapsed * 2.6) * 0.13 + pulse * 0.12;
          swayX = Math.sin(elapsed * 1.9) * 0.14;
          swayZ = Math.cos(elapsed * 2.1) * 0.14;
          breathScale = 1 + pulse * 0.06;
          rimBoost = 2.2 + pulse * 2.8;
          break;
        }
      }

      rimLight.intensity = rimBoost + tapImpulse * 2.8;
      rimLight.position.x = Math.cos(elapsed * 1.4) * 4.2;
      rimLight.position.z = Math.sin(elapsed * 1.4) * 3.6;

      const tapArc = Math.sin(tapImpulse * Math.PI) * 0.24;
      const tapSpin =
        built.animationStyle === 'mystery_poise'
          ? Math.sin(tapImpulse * Math.PI) * 0.16
          : Math.sin(tapImpulse * Math.PI) * 0.55;
      built.group.position.set(driftX, floatY + tapArc, 0);
      built.group.rotation.y = rotY + tapSpin;
      built.group.rotation.x = rotX + swayX + Math.sin(tapImpulse * Math.PI * 2) * 0.14;
      built.group.rotation.z = swayZ + readyShake + Math.sin(tapImpulse * Math.PI * 3) * 0.16;

      const squash = breathScale + Math.sin(tapImpulse * Math.PI * 2) * 0.045;
      built.group.scale.setScalar(squash);

      built.update(elapsed, crackVal, tapImpulse, dt);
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
    visual.modelId,
    visual.primaryColor,
    visual.secondaryColor,
    visual.accentColor,
    visual.glowColor,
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
