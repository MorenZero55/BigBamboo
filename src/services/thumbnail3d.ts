import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CreatureDefinition, EggVisualStyle } from '../types/incubator';
import { buildEgg3D } from '../three/eggBuilder';
import { buildCreature3D } from '../three/creatureBuilder';

const thumbCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string>>();

interface QueueJob {
  key: string;
  renderFn: () => string;
  resolve: (url: string) => void;
}

const jobQueue: QueueJob[] = [];
let draining = false;

let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedScene: THREE.Scene | null = null;
let sharedCamera: THREE.PerspectiveCamera | null = null;
let sharedEnvRT: THREE.WebGLRenderTarget | null = null;

function ensureRenderer() {
  if (sharedRenderer && sharedScene && sharedCamera) return;
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 240;

  sharedRenderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  sharedRenderer.setSize(240, 240, false);
  sharedRenderer.setPixelRatio(1);
  sharedRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  sharedRenderer.toneMappingExposure = 1.15;

  sharedScene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(sharedRenderer);
  sharedEnvRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  sharedScene.environment = sharedEnvRT.texture;
  pmrem.dispose();

  const keyLight = new THREE.DirectionalLight('#FFFFFF', 2.4);
  keyLight.position.set(2.8, 3.8, 4.0);
  const rimLight = new THREE.DirectionalLight('#75C9FF', 1.8);
  rimLight.position.set(-3.2, 2.0, -2.5);
  const fillLight = new THREE.AmbientLight('#8CB4E8', 0.9);
  sharedScene.add(keyLight, rimLight, fillLight);

  sharedCamera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  sharedCamera.position.set(0, 0.25, 4.4);
  sharedCamera.lookAt(0, 0, 0);
}

function drainQueue() {
  if (draining) return;
  draining = true;

  const step = () => {
    const job = jobQueue.shift();
    if (!job) {
      draining = false;
      return;
    }
    try {
      const url = job.renderFn();
      thumbCache.set(job.key, url);
      job.resolve(url);
    } catch {
      job.resolve('');
    }
    if (jobQueue.length > 0) {
      requestAnimationFrame(step);
    } else {
      draining = false;
    }
  };

  requestAnimationFrame(step);
}

function enqueue(key: string, renderFn: () => string): Promise<string> {
  const cached = thumbCache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = inFlight.get(key);
  if (pending) return pending;

  const promise = new Promise<string>((resolve) => {
    jobQueue.push({
      key,
      renderFn,
      resolve: (url) => {
        inFlight.delete(key);
        resolve(url);
      },
    });
    drainQueue();
  });

  inFlight.set(key, promise);
  return promise;
}

export function getEggThumbKey(visual: EggVisualStyle): string {
  return `egg_logo_v10:${visual.modelId}:${visual.primaryColor}:${visual.secondaryColor}:${visual.accentColor}:${visual.glowColor}`;
}

export function getCreatureThumbKey(c: CreatureDefinition): string {
  return `cr_v8:${c.id}:${c.archetype}:${c.pattern}:${c.primaryColor}:${c.secondaryColor}:${c.accentColor}:${c.eyeColor}:${c.scale}`;
}

export function renderEggThumbnail(visual: EggVisualStyle): Promise<string> {
  const key = getEggThumbKey(visual);
  return enqueue(key, () => {
    ensureRenderer();
    if (!sharedRenderer || !sharedScene || !sharedCamera) return '';

    const built = buildEgg3D(visual);
    built.group.rotation.set(0.07, visual.modelId === 'mystery_question' ? -0.06 : -0.35, 0);
    built.update(0.8, 0.15, 0, 0.016);
    sharedScene.add(built.group);

    sharedCamera.position.set(0, 0.15, 4.35);
    sharedCamera.lookAt(0, 0, 0);
    sharedRenderer.render(sharedScene, sharedCamera);

    const dataUrl = sharedRenderer.domElement.toDataURL('image/png');
    sharedScene.remove(built.group);
    built.dispose();
    return dataUrl;
  });
}

export function renderCreatureThumbnail(creature: CreatureDefinition): Promise<string> {
  const key = getCreatureThumbKey(creature);
  return enqueue(key, () => {
    ensureRenderer();
    if (!sharedRenderer || !sharedScene || !sharedCamera) return '';

    const built = buildCreature3D(creature);
    built.group.rotation.set(0.08, -0.32, 0);
    built.update(0.6, 0, 0);
    sharedScene.add(built.group);

    sharedCamera.position.set(0, 0.2, 3.6);
    sharedCamera.lookAt(0, 0.08, 0);
    sharedRenderer.render(sharedScene, sharedCamera);

    const dataUrl = sharedRenderer.domElement.toDataURL('image/png');
    sharedScene.remove(built.group);
    built.dispose();
    return dataUrl;
  });
}
