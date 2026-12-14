import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CreatureDefinition, EggVisualStyle } from '../types/incubator';
import { buildCreature3D } from '../three/creatureBuilder';
import { buildEgg3D, detectSoftwareWebGL } from '../three/eggBuilder';
import { getRarityVisualConfig } from '../three/hatch/rarityEffects';
import { createShellFragmentSystem } from '../three/hatch/shellFragments';
import { createHatchVfxSystem } from '../three/hatch/particleEffects';
import {
  CinematicHatchStage,
  EggHatchController,
  HatchMicroCue,
} from '../three/hatch/eggHatchController';

export type HatchPhase = CinematicHatchStage;

interface Hatch3DCanvasProps {
  eggVisual: EggVisualStyle;
  creature: CreatureDefinition;
  skipRequested?: boolean;
  onStageChange?: (stage: CinematicHatchStage) => void;
  onHatchCue?: (cue: HatchMicroCue) => void;
  className?: string;
  onCreatureTap?: () => void;
}

export const Hatch3DCanvas: React.FC<Hatch3DCanvasProps> = ({
  eggVisual,
  creature,
  skipRequested = false,
  onStageChange,
  onHatchCue,
  className = '',
  onCreatureTap,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<EggHatchController | null>(null);
  const onStageChangeRef = useRef(onStageChange);
  const onCueRef = useRef(onHatchCue);
  const onTapRef = useRef(onCreatureTap);
  onStageChangeRef.current = onStageChange;
  onCueRef.current = onHatchCue;
  onTapRef.current = onCreatureTap;

  useEffect(() => {
    if (skipRequested && controllerRef.current) {
      controllerRef.current.jumpToPresentation();
      onStageChangeRef.current?.('presentation');
    }
  }, [skipRequested]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const initialW = Math.max(300, container.clientWidth || window.innerWidth || 390);
    const initialH = Math.max(420, container.clientHeight || window.innerHeight || 720);
    const isSW = detectSoftwareWebGL();

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isSW,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSW ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialW, initialH, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSW;
    if (!isSW) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(38, initialW / initialH, 0.1, 40);

    const updateViewportMetrics = (w: number, h: number) => {
      const safeW = Math.max(240, w);
      const safeH = Math.max(320, h);
      const aspect = safeW / safeH;
      renderer.setSize(safeW, safeH, false);
      camera.aspect = aspect;
      camera.fov = aspect < 0.72 ? 43 : aspect < 1.0 ? 40 : 35;
      camera.updateProjectionMatrix();
      return aspect;
    };

    let currentAspect = updateViewportMetrics(initialW, initialH);

    const resizeObserver = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      currentAspect = updateViewportMetrics(rect.width, rect.height);
    });
    resizeObserver.observe(container);

    const rarityConfig = getRarityVisualConfig(creature.rarity);

    // Luxury collectible lighting rig
    const spotLight = new THREE.SpotLight(
      rarityConfig.spotColor,
      rarityConfig.spotlightIntensity,
      18,
      Math.PI / 4.2,
      0.58,
      1.2
    );
    spotLight.position.set(0.65, 5.4, 2.8);
    spotLight.target.position.set(0, -0.35, 0);
    if (!isSW) {
      spotLight.castShadow = true;
      spotLight.shadow.mapSize.set(1024, 1024);
      spotLight.shadow.bias = -0.0005;
      spotLight.shadow.camera.near = 1.5;
      spotLight.shadow.camera.far = 12;
    }
    scene.add(spotLight, spotLight.target);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 1.6);
    keyLight.position.set(3.4, 4.6, 4.2);

    const rimLight = new THREE.DirectionalLight(rarityConfig.rimColor, 2.4);
    rimLight.position.set(-3.6, 2.6, -3.8);

    const secondaryRimLight = new THREE.DirectionalLight(
      rarityConfig.secondaryRimColor,
      0.95
    );
    secondaryRimLight.position.set(3.6, 2.1, -3.4);

    const fillLight = new THREE.HemisphereLight('#B8D8FF', '#090E19', 0.65);

    const burstPoint = new THREE.PointLight(
      rarityConfig.innerGlowColor,
      0.5,
      11,
      1.4
    );
    burstPoint.position.set(0, 0.15, 0.85);

    scene.add(
      keyLight,
      rimLight,
      secondaryRimLight,
      fillLight,
      burstPoint
    );

    const builtEgg = buildEgg3D(eggVisual);
    if (!isSW) {
      builtEgg.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
        }
      });
    }
    scene.add(builtEgg.group);

    const builtCreature = buildCreature3D(creature);
    const targetCreatureScale = creature.scale || 1;
    // Measure exact resting foot offset at target scale before hiding/animating
    builtCreature.group.scale.setScalar(targetCreatureScale);
    builtCreature.group.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(builtCreature.group);
    const creatureGroundOffset = Number.isFinite(bounds.min.y)
      ? bounds.min.y
      : -0.78 * targetCreatureScale;

    if (!isSW) {
      builtCreature.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
    }
    builtCreature.group.scale.setScalar(0.01);
    builtCreature.group.visible = false;
    scene.add(builtCreature.group);

    const fragments = createShellFragmentSystem(
      eggVisual,
      rarityConfig.fragmentCount,
      rarityConfig.rimColor
    );
    scene.add(fragments.group);

    const vfx = createHatchVfxSystem(rarityConfig, creature.accentColor);
    scene.add(vfx.group);

    const controller = new EggHatchController({
      scene,
      camera,
      spotLight,
      keyLight,
      rimLight,
      secondaryRimLight,
      fillLight,
      burstPoint,
      builtEgg,
      builtCreature,
      fragments,
      vfx,
      rarityConfig,
      creatureGroundOffset,
      targetCreatureScale,
      onCue: (cue) => onCueRef.current?.(cue),
    });
    controllerRef.current = controller;

    // Pre-warm shaders before frame 1 on hardware WebGL to prevent mid-reveal stutter
    if (!isSW) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // Ignore
      }
    }

    let dragging = false;
    let downPos = { x: 0, y: 0 };
    let lastPos = { x: 0, y: 0 };
    let contextLost = false;
    let lastStage: CinematicHatchStage | null = null;

    const dom = renderer.domElement;
    dom.style.width = '100%';
    dom.style.height = '100%';
    dom.style.display = 'block';
    dom.style.touchAction = 'none';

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
      dragging = true;
      downPos = { x: e.clientX, y: e.clientY };
      lastPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      controller.addDragRotation(e.clientX - lastPos.x);
      lastPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (dragging && controller.getStage() === 'presentation') {
        if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) < 10) {
          controller.triggerTapImpulse();
          onTapRef.current?.();
        }
      }
      dragging = false;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);

    let rafId = 0;
    let prevTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || contextLost) {
        prevTime = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const stage = controller.update(dt, currentAspect, dragging);
      if (stage !== lastStage) {
        lastStage = stage;
        onStageChangeRef.current?.(stage);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      controllerRef.current = null;
      resizeObserver.disconnect();
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      builtEgg.dispose();
      builtCreature.dispose();
      fragments.dispose();
      vfx.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [
    eggVisual.modelId,
    eggVisual.primaryColor,
    eggVisual.secondaryColor,
    eggVisual.accentColor,
    eggVisual.glowColor,
    creature.id,
    creature.rarity,
    creature.scale,
    creature.accentColor,
  ]);

  return (
    <div
      ref={hostRef}
      className={`w-full h-full select-none ${className}`}
    />
  );
};
