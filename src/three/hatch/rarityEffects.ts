import { Rarity } from '../../types/incubator';

export interface RarityVisualConfig {
  rarity: Rarity;
  spotColor: string;
  spotlightIntensity: number;
  rimColor: string;
  secondaryRimColor: string;
  innerGlowColor: string;
  burstCoreColor: string;
  auraBgStart: string;
  auraBgEnd: string;
  pedestalRingColor: string;
  pedestalGlowIntensity: number;
  rayCount: number;
  rayIntensity: number;
  fragmentCount: number;
  fragmentVelocityScale: number;
  ambientParticleCount: number;
  burstParticleCount: number;
  particleSize: number;
  shockwaveScale: number;
  hasSecondaryShockwave: boolean;
  hasPrismaticHalo: boolean;
}

const RARITY_CONFIGS: Record<Rarity, RarityVisualConfig> = {
  Common: {
    rarity: 'Common',
    spotColor: '#F4F8FF',
    spotlightIntensity: 3.3,
    rimColor: '#94A3B8',
    secondaryRimColor: '#CBD5E1',
    innerGlowColor: '#DCEBFF',
    burstCoreColor: '#FFFFFF',
    auraBgStart: '#141E30',
    auraBgEnd: '#050912',
    pedestalRingColor: '#94A3B8',
    pedestalGlowIntensity: 0.75,
    rayCount: 3,
    rayIntensity: 0.24,
    fragmentCount: 8,
    fragmentVelocityScale: 0.92,
    ambientParticleCount: 22,
    burstParticleCount: 28,
    particleSize: 0.044,
    shockwaveScale: 2.8,
    hasSecondaryShockwave: false,
    hasPrismaticHalo: false,
  },
  Rare: {
    rarity: 'Rare',
    spotColor: '#EDF6FF',
    spotlightIntensity: 3.7,
    rimColor: '#38AFFF',
    secondaryRimColor: '#60A5FA',
    innerGlowColor: '#54C5FF',
    burstCoreColor: '#D6F0FF',
    auraBgStart: '#0D2647',
    auraBgEnd: '#040914',
    pedestalRingColor: '#38AFFF',
    pedestalGlowIntensity: 1.05,
    rayCount: 5,
    rayIntensity: 0.42,
    fragmentCount: 10,
    fragmentVelocityScale: 1.02,
    ambientParticleCount: 34,
    burstParticleCount: 46,
    particleSize: 0.048,
    shockwaveScale: 3.35,
    hasSecondaryShockwave: true,
    hasPrismaticHalo: false,
  },
  Epic: {
    rarity: 'Epic',
    spotColor: '#F6EFFF',
    spotlightIntensity: 4.1,
    rimColor: '#C084FC',
    secondaryRimColor: '#818CF8',
    innerGlowColor: '#D8B4FE',
    burstCoreColor: '#F3E8FF',
    auraBgStart: '#231342',
    auraBgEnd: '#050712',
    pedestalRingColor: '#C084FC',
    pedestalGlowIntensity: 1.35,
    rayCount: 7,
    rayIntensity: 0.58,
    fragmentCount: 13,
    fragmentVelocityScale: 1.12,
    ambientParticleCount: 46,
    burstParticleCount: 64,
    particleSize: 0.052,
    shockwaveScale: 3.85,
    hasSecondaryShockwave: true,
    hasPrismaticHalo: false,
  },
  Legendary: {
    rarity: 'Legendary',
    spotColor: '#FFF7E0',
    spotlightIntensity: 4.5,
    rimColor: '#FBBF24',
    secondaryRimColor: '#FB923C',
    innerGlowColor: '#FDE68A',
    burstCoreColor: '#FFFBEB',
    auraBgStart: '#2D1D08',
    auraBgEnd: '#06070E',
    pedestalRingColor: '#FBBF24',
    pedestalGlowIntensity: 1.65,
    rayCount: 9,
    rayIntensity: 0.74,
    fragmentCount: 16,
    fragmentVelocityScale: 1.22,
    ambientParticleCount: 58,
    burstParticleCount: 84,
    particleSize: 0.056,
    shockwaveScale: 4.3,
    hasSecondaryShockwave: true,
    hasPrismaticHalo: true,
  },
  Mythic: {
    rarity: 'Mythic',
    spotColor: '#FFF1F6',
    spotlightIntensity: 4.85,
    rimColor: '#FF4778',
    secondaryRimColor: '#38BDF8',
    innerGlowColor: '#FF5C8D',
    burstCoreColor: '#FFE4EC',
    auraBgStart: '#2E0A24',
    auraBgEnd: '#04060E',
    pedestalRingColor: '#FF4778',
    pedestalGlowIntensity: 1.95,
    rayCount: 12,
    rayIntensity: 0.88,
    fragmentCount: 18,
    fragmentVelocityScale: 1.32,
    ambientParticleCount: 72,
    burstParticleCount: 108,
    particleSize: 0.06,
    shockwaveScale: 4.75,
    hasSecondaryShockwave: true,
    hasPrismaticHalo: true,
  },
};

export function getRarityVisualConfig(rarity: Rarity): RarityVisualConfig {
  return RARITY_CONFIGS[rarity] ?? RARITY_CONFIGS.Common;
}
