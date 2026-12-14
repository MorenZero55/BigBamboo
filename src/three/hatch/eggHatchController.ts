import * as THREE from 'three';
import { BuiltEgg3D } from '../eggBuilder';
import { BuiltCreature3D } from '../creatureBuilder';
import { RarityVisualConfig } from './rarityEffects';
import { ShellFragmentSystem } from './shellFragments';
import { HatchVfxSystem } from './particleEffects';

export type CinematicHatchStage =
  | 'reveal'
  | 'charge'
  | 'break'
  | 'emerge'
  | 'presentation';

export type HatchMicroCue =
  | 'crack_1'
  | 'crack_2'
  | 'crack_3'
  | 'compression'
  | 'rupture'
  | 'ascend';

export const HATCH_TIMELINE = {
  REVEAL_END: 1.85,
  CHARGE_END: 4.25,
  STILLNESS_END: 4.46,
  BREAK_END: 6.25,
  EMERGE_END: 8.15,
} as const;

export interface HatchControllerContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  spotLight: THREE.SpotLight;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  secondaryRimLight: THREE.DirectionalLight;
  fillLight: THREE.HemisphereLight;
  burstPoint: THREE.PointLight;
  builtEgg: BuiltEgg3D;
  builtCreature: BuiltCreature3D;
  fragments: ShellFragmentSystem;
  vfx: HatchVfxSystem;
  rarityConfig: RarityVisualConfig;
  creatureGroundOffset: number;
  targetCreatureScale: number;
  onCue?: (cue: HatchMicroCue) => void;
}

function easeInOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeInOutQuart(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
}

function easeOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutQuint(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 5);
}

function easeOutBackSoft(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  const c1 = 1.12;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

export class EggHatchController {
  private ctx: HatchControllerContext;
  private eggYaw = -0.18;
  private eggSpinVel = 0.25;
  private creatureRotY = -0.1;
  private targetCreatureRotY = 0.08;
  private camX = 0.0;
  private camZ = 6.45;
  private camY = 0.68;
  private lookY = 0.0;
  private tapImpulse = 0;
  private fragmentsTriggered = false;
  private skipped = false;
  private virtualTime = 0;
  private lastAspect = 0.6;
  private currentStage: CinematicHatchStage = 'reveal';
  private firedCues = new Set<HatchMicroCue>();

  constructor(ctx: HatchControllerContext) {
    this.ctx = ctx;
  }

  private emitCue(cue: HatchMicroCue) {
    if (this.skipped || this.firedCues.has(cue)) return;
    this.firedCues.add(cue);
    this.ctx.onCue?.(cue);
  }

  public getStage(): CinematicHatchStage {
    return this.currentStage;
  }

  public getElapsed(): number {
    return this.virtualTime;
  }

  public triggerTapImpulse() {
    this.tapImpulse = 1.0;
  }

  public addDragRotation(deltaX: number) {
    if (this.currentStage !== 'presentation') return;
    this.targetCreatureRotY += deltaX * 0.014;
  }

  public jumpToPresentation() {
    if (this.skipped || this.virtualTime >= HATCH_TIMELINE.EMERGE_END) return;
    this.skipped = true;
    this.virtualTime = HATCH_TIMELINE.EMERGE_END + 0.45;
    this.fragmentsTriggered = true;

    const {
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
    } = this.ctx;

    const isPortrait = this.lastAspect < 0.9;
    const portraitDist = isPortrait ? 0.78 : 0.12;
    const heroLiftY = isPortrait ? 0.62 : 0.34;
    const presentationLookY = isPortrait ? -0.18 : -0.08;
    const pedestalTopY = heroLiftY + creatureGroundOffset - 0.02;

    fragments.reset();
    builtEgg.group.visible = false;
    builtCreature.group.visible = true;
    builtCreature.group.scale.setScalar(targetCreatureScale);
    builtCreature.group.position.set(0, heroLiftY, 0);
    this.creatureRotY = 0.08;
    this.targetCreatureRotY = 0.08;
    builtCreature.group.rotation.y = this.creatureRotY;
    builtCreature.update(this.virtualTime, 0, 0);

    spotLight.intensity = rarityConfig.spotlightIntensity * 1.08;
    keyLight.intensity = 2.25;
    fillLight.intensity = 0.8;
    rimLight.intensity = 2.65;
    secondaryRimLight.intensity = 1.05;
    scene.environmentIntensity = 1.08;
    burstPoint.intensity = 0.4;

    vfx.updateBurst(-1);
    vfx.updateShockwave(-1);
    vfx.updateChargeRing(0, 0.4, this.virtualTime);
    vfx.updateFlash(0, 0.2, 0);
    vfx.updatePedestal(1, this.virtualTime, pedestalTopY);
    vfx.updateAmbient(this.virtualTime, 'presentation', 1, heroLiftY);

    this.camX = 0;
    this.camZ = 5.38 + portraitDist;
    this.camY = 0.38;
    this.lookY = presentationLookY;
    camera.position.set(this.camX, this.camY, this.camZ);
    camera.lookAt(0, this.lookY, 0);

    this.currentStage = 'presentation';
  }

  public update(dt: number, aspect: number, isDragging: boolean): CinematicHatchStage {
    this.lastAspect = aspect;
    this.virtualTime += dt;
    const t = this.virtualTime;

    if (this.tapImpulse > 0) {
      this.tapImpulse = Math.max(0, this.tapImpulse - dt * 1.9);
    }

    const {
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
    } = this.ctx;

    const isPortrait = aspect < 0.9;
    const portraitDist = isPortrait ? 0.78 : 0.12;
    const heroLiftY = isPortrait ? 0.62 : 0.34;
    const presentationLookY = isPortrait ? -0.18 : -0.08;
    const pedestalTopY = heroLiftY + creatureGroundOffset - 0.02;

    let desiredCamX = 0.0;
    let desiredCamZ = 5.3 + portraitDist;
    let desiredCamY = 0.34;
    let desiredLookY = 0.0;

    // ------------------------------------------------------------------
    // STAGE 1 (0 - 1.85s): CINEMATIC REVEAL & FLOATING AWAKENING
    // ------------------------------------------------------------------
    if (t < HATCH_TIMELINE.REVEAL_END) {
      this.currentStage = 'reveal';
      const rawU = t / HATCH_TIMELINE.REVEAL_END;
      const u = easeInOutCubic(rawU);

      desiredCamX = Math.sin((1 - u) * Math.PI * 0.5) * 0.28;
      desiredCamZ = 6.45 + portraitDist - u * 1.5;
      desiredCamY = 0.68 - u * 0.44;
      desiredLookY = 0.0;

      const fadeIn = easeOutCubic(Math.min(1, t / 0.85));
      spotLight.intensity = rarityConfig.spotlightIntensity * (0.28 + fadeIn * 0.68);
      keyLight.intensity = 0.9 + fadeIn * 0.95;
      rimLight.intensity = 1.3 + fadeIn * 1.15;
      secondaryRimLight.intensity = 0.65 * fadeIn;
      fillLight.intensity = 0.45 + fadeIn * 0.28;
      scene.environmentIntensity = 0.55 + fadeIn * 0.48;
      burstPoint.intensity = 0.35 + u * 0.65;

      // Gentle front-facing showcase poise (keeps egg face readable, never spinning wildly)
      const targetYaw = Math.sin(t * 1.15) * 0.2;
      this.eggYaw = THREE.MathUtils.damp(this.eggYaw, targetYaw, 3.2, dt);

      const riseY = -0.22 * (1 - easeOutCubic(Math.min(1, rawU / 0.75))) + Math.sin(t * 2.1) * 0.036;
      const tiltZ = Math.sin(t * 1.45) * 0.025;

      builtEgg.group.visible = true;
      builtEgg.topShell.visible = true;
      builtEgg.bottomShell.visible = true;
      builtEgg.innerCore.scale.setScalar(1);
      builtEgg.setShellOpacity(fadeIn, fadeIn);
      builtEgg.topShell.position.set(0, 0, 0);
      builtEgg.topShell.rotation.set(0, 0, 0);
      builtEgg.bottomShell.position.set(0, 0, 0);
      builtEgg.bottomShell.rotation.set(0, 0, 0);
      builtEgg.group.position.set(0, riseY, 0);
      builtEgg.group.rotation.set(0.06, this.eggYaw, tiltZ);
      builtEgg.group.scale.setScalar(0.86 + fadeIn * 0.14);
      builtEgg.update(t, u * 0.08, 0, dt);

      builtCreature.group.visible = false;
      vfx.updateAmbient(t, 'reveal', u, 0);
      vfx.updateChargeRing(fadeIn * 0.35, 1.35 - u * 0.15, t);
      vfx.updateBurst(-1);
      vfx.updatePedestal(0, t, pedestalTopY);
      vfx.updateShockwave(-1);
      vfx.updateFlash(fadeIn * 0.12, 0.35, 0);

      // ------------------------------------------------------------------
      // STAGE 2 (1.85 - 4.25s): THREE SEQUENTIAL FRACTURE PULSES
      // ------------------------------------------------------------------
    } else if (t < HATCH_TIMELINE.CHARGE_END) {
      this.currentStage = 'charge';
      const rawU =
        (t - HATCH_TIMELINE.REVEAL_END) /
        (HATCH_TIMELINE.CHARGE_END - HATCH_TIMELINE.REVEAL_END);
      const u = easeInOutCubic(rawU);

      // 3 distinct fracture pulses at rawU = 0.06, 0.40, 0.74
      if (rawU >= 0.06) this.emitCue('crack_1');
      if (rawU >= 0.40) this.emitCue('crack_2');
      if (rawU >= 0.74) this.emitCue('crack_3');

      const pulseAt = (center: number) => {
        const d = rawU - center;
        if (d < 0 || d > 0.28) return 0;
        const n = d / 0.28;
        return Math.sin(n * Math.PI) * Math.exp(-n * 2.4);
      };
      const p1 = pulseAt(0.06);
      const p2 = pulseAt(0.40);
      const p3 = pulseAt(0.74);
      const beatImpulse = Math.max(p1, p2 * 1.25, p3 * 1.55);

      const crackStep =
        (rawU >= 0.06 ? 0.32 * easeOutCubic(Math.min(1, (rawU - 0.06) / 0.18)) : 0) +
        (rawU >= 0.40 ? 0.34 * easeOutCubic(Math.min(1, (rawU - 0.40) / 0.18)) : 0) +
        (rawU >= 0.74 ? 0.34 * easeOutCubic(Math.min(1, (rawU - 0.74) / 0.2)) : 0);

      desiredCamX = Math.sin(t * 14) * beatImpulse * 0.014;
      desiredCamZ = 4.95 + portraitDist - u * 0.62 - beatImpulse * 0.12;
      desiredCamY = 0.24 - u * 0.04;
      desiredLookY = 0.04;

      spotLight.intensity = rarityConfig.spotlightIntensity * (0.96 + u * 0.25 + beatImpulse * 0.2);
      keyLight.intensity = 1.85 - u * 0.35;
      rimLight.intensity = 2.45 + u * 1.85 + beatImpulse * 0.6;
      secondaryRimLight.intensity = 0.65 + u * 0.95;
      fillLight.intensity = 0.72 - u * 0.24;
      scene.environmentIntensity = 1.0 - u * 0.22;
      burstPoint.intensity = 1.0 + u * 4.2 + beatImpulse * 2.1;

      // Center smoothly toward 0 rad before rupture so the top shell always hinges cleanly backward
      this.eggSpinVel = THREE.MathUtils.damp(this.eggSpinVel, 0, 4, dt);
      this.eggYaw = THREE.MathUtils.damp(this.eggYaw, Math.sin(t * 2.2) * 0.09 * (1 - u), 3.6, dt);

      const vibAmp = 0.003 + u * 0.012 + beatImpulse * 0.015;
      const vibX = Math.sin(t * 34) * vibAmp;
      const vibY = Math.cos(t * 28) * (vibAmp * 0.55);
      const recoilZ = (p1 * 0.08 - p2 * 0.1 + p3 * 0.12) + Math.sin(t * 26) * (0.006 + u * 0.015);

      const swell = 1 + u * 0.04 + beatImpulse * 0.055;

      builtEgg.group.visible = true;
      builtEgg.setShellOpacity(1, 1);
      builtEgg.group.position.set(vibX, 0.04 + u * 0.09 + vibY, 0);
      builtEgg.group.rotation.set(0.06 + beatImpulse * 0.08, this.eggYaw, recoilZ);
      builtEgg.group.scale.set(swell, swell * (1 + beatImpulse * 0.025), swell);
      builtEgg.update(t, Math.min(1, 0.08 + crackStep), beatImpulse, dt);

      builtCreature.group.visible = false;
      vfx.updateAmbient(t, 'charge', u, 0.08);
      vfx.updateChargeRing(0.35 + u * 0.55, 1.2 - u * 0.48 - beatImpulse * 0.08, t);
      vfx.updateBurst(-1);
      vfx.updatePedestal(0, t, pedestalTopY);
      vfx.updateShockwave(-1);
      vfx.updateFlash(0.14 + u * 0.22 + beatImpulse * 0.14, 0.45 + u * 0.45, u * 0.18);

      // ------------------------------------------------------------------
      // STAGE 3 (4.25 - 6.25s): ELASTIC COMPRESSION -> SHELL RUPTURE -> ZERO-POP EMERGE
      // ------------------------------------------------------------------
    } else if (t < HATCH_TIMELINE.BREAK_END) {
      this.currentStage = 'break';

      if (t < HATCH_TIMELINE.STILLNESS_END) {
        this.emitCue('compression');
        const stillU = easeInOutCubic(
          (t - HATCH_TIMELINE.CHARGE_END) /
            (HATCH_TIMELINE.STILLNESS_END - HATCH_TIMELINE.CHARGE_END)
        );

        desiredCamZ = 4.33 + portraitDist - stillU * 0.14;
        desiredCamY = 0.2;
        desiredLookY = 0.05;

        spotLight.intensity = rarityConfig.spotlightIntensity * (0.85 - stillU * 0.25);
        keyLight.intensity = 1.2 - stillU * 0.45;
        rimLight.intensity = 4.3 + stillU * 0.9;
        burstPoint.intensity = 5.2 + stillU * 2.4;

        this.eggYaw = THREE.MathUtils.damp(this.eggYaw, 0, 8, dt);
        builtEgg.group.visible = true;
        builtEgg.setShellOpacity(1, 1);
        builtEgg.group.position.set(0, 0.13 - stillU * 0.05, 0);
        builtEgg.group.rotation.set(0.05, this.eggYaw, 0);

        const sqXZ = 1.04 + stillU * 0.05;
        const sqY = 1.04 - stillU * 0.14;
        builtEgg.group.scale.set(sqXZ, sqY, sqXZ);
        builtEgg.update(t, 1.0, 0.6, dt);

        builtCreature.group.visible = false;
        vfx.updateAmbient(t, 'still', stillU, 0.1);
        vfx.updateChargeRing(0.9 * (1 - stillU), 0.72 * (1 - stillU * 0.55), t);
        vfx.updateFlash(0.36 + stillU * 0.22, 0.85 - stillU * 0.22, 0.22 + stillU * 0.16);
      } else {
        this.emitCue('rupture');
        const burstElapsed = t - HATCH_TIMELINE.STILLNESS_END;
        const breakDur = HATCH_TIMELINE.BREAK_END - HATCH_TIMELINE.STILLNESS_END;
        const rawB = Math.min(1, burstElapsed / breakDur);
        const smoothOpen = easeInOutQuart(rawB);
        const softOut = easeOutQuint(rawB);

        if (!this.fragmentsTriggered) {
          this.fragmentsTriggered = true;
          fragments.trigger(rarityConfig.fragmentVelocityScale);
        }

        desiredCamZ = 4.2 + portraitDist + smoothOpen * 1.15;
        desiredCamY = 0.2 + smoothOpen * 0.18;
        desiredLookY = smoothOpen * (presentationLookY * 0.45);

        // Smooth independent fade for top & bottom shells — zero frame snapping!
        const topFade = 1 - easeInOutCubic(Math.max(0, Math.min(1, (rawB - 0.16) / 0.56)));
        const botFade = 1 - easeInOutCubic(Math.max(0, Math.min(1, (rawB - 0.36) / 0.58)));
        builtEgg.setShellOpacity(topFade, botFade);
        builtEgg.innerCore.scale.setScalar(Math.max(0.02, 1 - easeOutCubic(Math.min(1, rawB / 0.32))));
        builtEgg.topShell.visible = topFade > 0.005;
        builtEgg.bottomShell.visible = botFade > 0.005;
        builtEgg.group.visible = botFade > 0.005;

        builtEgg.group.position.set(0, 0.08 + smoothOpen * 0.05, 0);
        builtEgg.group.rotation.set(0.05 * (1 - smoothOpen), this.eggYaw * (1 - smoothOpen), 0);
        builtEgg.group.scale.setScalar(0.95 + softOut * 0.12);

        // Top shell arcs cleanly up and backward away from camera, revealing glowing inner lining
        builtEgg.topShell.position.y = softOut * 2.15;
        builtEgg.topShell.position.z = -softOut * 1.1;
        builtEgg.topShell.position.x = softOut * 0.32;
        builtEgg.topShell.rotation.x = -softOut * 1.02;
        builtEgg.topShell.rotation.z = -softOut * 0.22;

        // Bottom shell cushions downward as a luminous cradle
        builtEgg.bottomShell.position.y = -softOut * 0.56;
        builtEgg.bottomShell.rotation.x = softOut * 0.14;
        builtEgg.update(t, 1.0, 0, dt);

        fragments.update(burstElapsed);

        const flashEnvelope =
          burstElapsed < 1.15 ? Math.sin((burstElapsed / 1.15) * Math.PI) : 0;
        const beamEnv =
          burstElapsed < 1.55 ? Math.sin((burstElapsed / 1.55) * Math.PI) * 0.62 : 0;
        vfx.updateChargeRing(0, 0.4, t);
        vfx.updateFlash(0.18 + flashEnvelope * 0.72, 0.75 + softOut * 1.45, beamEnv);
        vfx.updateShockwave(burstElapsed);
        vfx.updateBurst(burstElapsed, 2.6);
        vfx.updateAmbient(t, 'break', rawB, 0.15 + smoothOpen * 0.25);

        burstPoint.intensity = Math.max(1.4, (1 - rawB * 0.7) * 7.2);
        spotLight.intensity = rarityConfig.spotlightIntensity * (0.42 + rawB * 0.25);
        rimLight.intensity = 4.4;
        keyLight.intensity = 0.3 + rawB * 0.22;
        fillLight.intensity = 0.22;
        scene.environmentIntensity = 0.24;

        // HEROIC FRONT-FACING EMERGENCE: Never spins sideways or loops before appearing!
        if (rawB > 0.1) {
          const emergeP = Math.min(1, (rawB - 0.1) / 0.9);
          const scaleE = easeOutCubic(emergeP);
          const liftE = easeInOutCubic(emergeP);
          builtCreature.group.visible = true;
          builtCreature.group.scale.setScalar(
            targetCreatureScale * (0.06 + scaleE * 0.86)
          );
          builtCreature.group.position.set(
            0,
            THREE.MathUtils.lerp(-0.16, heroLiftY + 0.12, liftE),
            0
          );
          // Always facing front (-0.1 -> +0.04 rad), zero wild pre-spin!
          this.creatureRotY = THREE.MathUtils.lerp(-0.1, 0.04, liftE);
          builtCreature.group.rotation.y = this.creatureRotY;
          builtCreature.update(t, 0, 0);
        } else {
          builtCreature.group.visible = false;
        }
      }

      // ------------------------------------------------------------------
      // STAGE 4 (6.25 - 8.15s): STUDIO ILLUMINATION + PEDESTAL LANDING
      // ------------------------------------------------------------------
    } else if (t < HATCH_TIMELINE.EMERGE_END) {
      this.currentStage = 'emerge';
      this.emitCue('ascend');
      const u = Math.min(
        1,
        (t - HATCH_TIMELINE.BREAK_END) /
          (HATCH_TIMELINE.EMERGE_END - HATCH_TIMELINE.BREAK_END)
      );
      const smoothU = easeOutCubic(u);

      desiredCamZ = 5.38 + portraitDist;
      desiredCamY = 0.38;
      desiredLookY = THREE.MathUtils.lerp(presentationLookY * 0.45, presentationLookY, smoothU);

      builtEgg.group.visible = false;
      fragments.update(t - HATCH_TIMELINE.STILLNESS_END);
      vfx.updateBurst(t - HATCH_TIMELINE.STILLNESS_END, 2.6);
      vfx.updateShockwave(t - HATCH_TIMELINE.STILLNESS_END);
      vfx.updateChargeRing(0, 0.4, t);
      vfx.updateFlash((1 - u) * 0.16, 1.4, (1 - u) * 0.14);

      const lightReveal = easeInOutCubic(Math.max(0, Math.min(1, (u - 0.18) / 0.72)));
      spotLight.intensity = rarityConfig.spotlightIntensity * (0.45 + lightReveal * 0.65);
      keyLight.intensity = 0.45 + lightReveal * 1.8;
      fillLight.intensity = 0.22 + lightReveal * 0.58;
      scene.environmentIntensity = 0.26 + lightReveal * 0.82;
      rimLight.intensity = 4.2 - lightReveal * 1.55;
      secondaryRimLight.intensity = 1.55 - lightReveal * 0.5;
      burstPoint.intensity = Math.max(0.4, (1 - u) * 1.9);

      const scaleSpring = 0.92 + easeOutBackSoft(Math.min(1, u / 0.78)) * 0.08;
      builtCreature.group.visible = true;
      builtCreature.group.scale.setScalar(targetCreatureScale * scaleSpring);

      let posY = heroLiftY;
      if (u < 0.74) {
        const settle = easeInOutCubic(u / 0.74);
        posY = THREE.MathUtils.lerp(heroLiftY + 0.12, heroLiftY, settle);
      } else {
        const bounceU = (u - 0.74) / 0.26;
        posY = heroLiftY + Math.abs(Math.sin(bounceU * Math.PI)) * 0.028 * (1 - bounceU);
      }
      builtCreature.group.position.set(0, posY, 0);

      // Smoothly settles face-forward without any extra 360-degree spin
      this.creatureRotY = THREE.MathUtils.lerp(0.04, 0.08, easeInOutCubic(u));
      this.targetCreatureRotY = 0.08;
      builtCreature.group.rotation.y = this.creatureRotY;
      builtCreature.update(t, 0, 0);

      const pedestalAlpha = easeOutCubic(Math.max(0, (u - 0.22) / 0.68));
      vfx.updatePedestal(pedestalAlpha, t, pedestalTopY);
      vfx.updateAmbient(t, 'emerge', u, heroLiftY);

      // ------------------------------------------------------------------
      // STAGE 5 (8.15s+): FINAL INTERACTIVE STUDIO PRESENTATION
      // ------------------------------------------------------------------
    } else {
      this.currentStage = 'presentation';

      desiredCamZ = 5.38 + portraitDist;
      desiredCamY = 0.38;
      desiredLookY = presentationLookY;

      builtEgg.group.visible = false;
      fragments.group.visible = false;
      vfx.updateBurst(-1);
      vfx.updateShockwave(-1);
      vfx.updateChargeRing(0, 0.4, t);
      vfx.updateFlash(0, 0.2, 0);

      spotLight.intensity = THREE.MathUtils.damp(
        spotLight.intensity,
        rarityConfig.spotlightIntensity * 1.08,
        6,
        dt
      );
      keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, 2.25, 6, dt);
      fillLight.intensity = THREE.MathUtils.damp(fillLight.intensity, 0.8, 6, dt);
      rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, 2.65, 6, dt);
      secondaryRimLight.intensity = THREE.MathUtils.damp(
        secondaryRimLight.intensity,
        1.05,
        6,
        dt
      );
      scene.environmentIntensity = THREE.MathUtils.damp(
        scene.environmentIntensity,
        1.08,
        6,
        dt
      );
      burstPoint.intensity = THREE.MathUtils.damp(burstPoint.intensity, 0.4, 6, dt);

      builtCreature.group.visible = true;
      const s = THREE.MathUtils.damp(
        builtCreature.group.scale.x,
        targetCreatureScale,
        8,
        dt
      );
      builtCreature.group.scale.setScalar(s);
      builtCreature.group.position.y = THREE.MathUtils.damp(
        builtCreature.group.position.y,
        heroLiftY,
        9,
        dt
      );

      if (!isDragging) {
        this.targetCreatureRotY += 0.22 * dt;
      }
      this.creatureRotY = THREE.MathUtils.damp(
        this.creatureRotY,
        this.targetCreatureRotY,
        8,
        dt
      );
      builtCreature.group.rotation.y = this.creatureRotY;
      builtCreature.update(t, this.tapImpulse, 0);

      vfx.updatePedestal(1, t, pedestalTopY);
      vfx.updateAmbient(t, 'presentation', 1, heroLiftY);
    }

    this.camX = THREE.MathUtils.damp(this.camX, desiredCamX, 5.8, dt);
    this.camZ = THREE.MathUtils.damp(this.camZ, desiredCamZ, 5.8, dt);
    this.camY = THREE.MathUtils.damp(this.camY, desiredCamY, 5.8, dt);
    this.lookY = THREE.MathUtils.damp(this.lookY, desiredLookY, 5.8, dt);

    camera.position.set(this.camX, this.camY, this.camZ);
    camera.lookAt(0, this.lookY, 0);

    return this.currentStage;
  }
}
