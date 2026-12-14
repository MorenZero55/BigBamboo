import React from 'react';
import {
  AppLanguage,
  CreatureBackdrop,
  CreatureDefinition,
  EggDefinition,
  EggModelId,
  GiftBackdropPattern,
  OwnedCreature,
} from '../types/incubator';

export interface BackdropPaletteEntry {
  id: string;
  nameEn: string;
  nameRu: string;
  bgStart: string;
  bgEnd: string;
  dropChancePct: number;
}

export interface PatternCatalogEntry {
  id: GiftBackdropPattern;
  nameEn: string;
  nameRu: string;
  dropChancePct: number;
}

export const BACKDROP_PALETTES: BackdropPaletteEntry[] = [
  { id: 'obsidian-noir', nameEn: 'Obsidian Noir', nameRu: 'Обсидиан Нуар', bgStart: '#1E293B', bgEnd: '#050811', dropChancePct: 1.0 },
  { id: 'royal-gold', nameEn: 'Royal Gold', nameRu: 'Королевское золото', bgStart: '#855A10', bgEnd: '#1A1004', dropChancePct: 1.4 },
  { id: 'neon-prism', nameEn: 'Neon Prism', nameRu: 'Неон Призма', bgStart: '#0E6BA8', bgEnd: '#180828', dropChancePct: 1.8 },
  { id: 'imperial-ruby', nameEn: 'Imperial Ruby', nameRu: 'Имперский рубин', bgStart: '#881337', bgEnd: '#190512', dropChancePct: 2.2 },
  { id: 'cyber-emerald', nameEn: 'Cyber Emerald', nameRu: 'Кибер-изумруд', bgStart: '#0C6B42', bgEnd: '#041B12', dropChancePct: 2.6 },
  { id: 'amethyst-velvet', nameEn: 'Amethyst Velvet', nameRu: 'Аметистовый бархат', bgStart: '#4C1D95', bgEnd: '#0D0624', dropChancePct: 3.2 },
  { id: 'crimson-flare', nameEn: 'Crimson Flare', nameRu: 'Багряное пламя', bgStart: '#7C2D12', bgEnd: '#190905', dropChancePct: 3.8 },
  { id: 'aurora-teal', nameEn: 'Aurora Teal', nameRu: 'Аврора Тил', bgStart: '#0F766E', bgEnd: '#04181A', dropChancePct: 4.4 },
  { id: 'rose-quartz', nameEn: 'Rose Quartz', nameRu: 'Розовый кварц', bgStart: '#8B2645', bgEnd: '#190812', dropChancePct: 4.8 },
  { id: 'solar-amber', nameEn: 'Solar Amber', nameRu: 'Солнечный янтарь', bgStart: '#92400E', bgEnd: '#1E0C04', dropChancePct: 5.4 },
  { id: 'cobalt-storm', nameEn: 'Cobalt Storm', nameRu: 'Кобальтовый шторм', bgStart: '#1D4ED8', bgEnd: '#06112E', dropChancePct: 6.0 },
  { id: 'plum-nebula', nameEn: 'Plum Nebula', nameRu: 'Сливовая туманность', bgStart: '#6B21A8', bgEnd: '#140624', dropChancePct: 6.6 },
  { id: 'ocean-abyss', nameEn: 'Ocean Abyss', nameRu: 'Океанская бездна', bgStart: '#0E558A', bgEnd: '#061224', dropChancePct: 7.2 },
  { id: 'jade-forest', nameEn: 'Jade Forest', nameRu: 'Нефритовый лес', bgStart: '#1D5E33', bgEnd: '#071A0E', dropChancePct: 7.8 },
  { id: 'midnight-indigo', nameEn: 'Midnight Indigo', nameRu: 'Полуночный индиго', bgStart: '#2A2C5E', bgEnd: '#0A0B1B', dropChancePct: 8.6 },
  { id: 'sapphire-neon', nameEn: 'Sapphire Neon', nameRu: 'Сапфировый неон', bgStart: '#16528A', bgEnd: '#08182C', dropChancePct: 10.0 },
  { id: 'amber-gold', nameEn: 'Amber Bronze', nameRu: 'Бронзовый янтарь', bgStart: '#70521A', bgEnd: '#191308', dropChancePct: 11.2 },
  { id: 'titanium-slate', nameEn: 'Titanium Slate', nameRu: 'Титановый сланец', bgStart: '#2E3B59', bgEnd: '#090D19', dropChancePct: 12.0 },
];

export const PATTERN_CATALOG: PatternCatalogEntry[] = [
  { id: 'crowns', nameEn: 'Royal Crowns', nameRu: 'Короны', dropChancePct: 1.2 },
  { id: 'spiral', nameEn: 'Vortex Spiral', nameRu: 'Спираль', dropChancePct: 1.8 },
  { id: 'crystals', nameEn: 'Prism Crystals', nameRu: 'Кристаллы', dropChancePct: 2.4 },
  { id: 'flames', nameEn: 'Solar Flames', nameRu: 'Пламя', dropChancePct: 3.0 },
  { id: 'clover', nameEn: 'Lucky Clover', nameRu: 'Клевер', dropChancePct: 3.6 },
  { id: 'lightning', nameEn: 'Volt Bolts', nameRu: 'Молнии', dropChancePct: 4.2 },
  { id: 'hearts', nameEn: 'Ruby Hearts', nameRu: 'Сердца', dropChancePct: 4.8 },
  { id: 'runes', nameEn: 'Arcane Runes', nameRu: 'Руны', dropChancePct: 5.5 },
  { id: 'constellation', nameEn: 'Star Map', nameRu: 'Созвездия', dropChancePct: 6.2 },
  { id: 'diamonds', nameEn: 'TON Diamonds', nameRu: 'Бриллианты', dropChancePct: 7.0 },
  { id: 'scales', nameEn: 'Dragon Scales', nameRu: 'Чешуя', dropChancePct: 7.8 },
  { id: 'circuits', nameEn: 'Cyber Grid', nameRu: 'Кибер-схема', dropChancePct: 8.5 },
  { id: 'hexagons', nameEn: 'Obsidian Hex', nameRu: 'Соты', dropChancePct: 9.5 },
  { id: 'waves', nameEn: 'Neon Waves', nameRu: 'Волны', dropChancePct: 10.5 },
  { id: 'stars', nameEn: 'Astral Stars', nameRu: 'Звёздная россыпь', dropChancePct: 11.5 },
  { id: 'dots', nameEn: 'Confetti Dots', nameRu: 'Конфетти', dropChancePct: 12.5 },
];

function pickWeightedEntry<T extends { dropChancePct: number }>(items: T[]): T {
  const total = items.reduce((s, item) => s + item.dropChancePct, 0);
  let r = Math.random() * total;
  for (const item of items) {
    if (r <= item.dropChancePct) return item;
    r -= item.dropChancePct;
  }
  return items[items.length - 1];
}

export function rollMixedGiftBackdrop(): { backdropId: string; patternId: GiftBackdropPattern } {
  const palette = pickWeightedEntry(BACKDROP_PALETTES);
  const pattern = pickWeightedEntry(PATTERN_CATALOG);
  return {
    backdropId: palette.id,
    patternId: pattern.id,
  };
}

const EGG_PATTERN_MAP: Record<EggModelId, GiftBackdropPattern> = {
  mystery_question: 'diamonds',
  organic_pod: 'dots',
  mechanical_gear: 'circuits',
  crystal_cluster: 'constellation',
  shadow_cage: 'hexagons',
  magical_rune: 'runes',
  golden_filigree: 'crowns',
  alien_chrysalis: 'stars',
  dragon_scales: 'diamonds',
  ancient_monolith: 'crowns',
  divine_seraph: 'stars',
  cosmic_astrolabe: 'constellation',
  mythic_singularity: 'crowns',
};

export function getEggBackdrop(egg: EggDefinition): CreatureBackdrop {
  return {
    bgStart: egg.visual.bgStart,
    bgEnd: egg.visual.bgEnd,
    pattern: EGG_PATTERN_MAP[egg.visual.modelId] || 'stars',
  };
}

export function getCreatureBackdrop(creature: CreatureDefinition): CreatureBackdrop {
  if (creature.backdrop) return creature.backdrop;
  const map: Record<CreatureDefinition['pattern'], GiftBackdropPattern> = {
    solid: 'dots',
    spots: 'stars',
    stripes: 'waves',
    scales: 'scales',
    circuits: 'circuits',
    runes: 'runes',
    nebula: 'constellation',
  };
  return {
    bgStart: creature.primaryColor,
    bgEnd: '#08101E',
    pattern: map[creature.pattern] || 'stars',
  };
}

export function getOwnedCreatureBackdrop(
  creature: CreatureDefinition,
  owned?: Pick<OwnedCreature, 'backdropId' | 'patternId'>
): CreatureBackdrop {
  const fallback = getCreatureBackdrop(creature);
  const palette = owned?.backdropId
    ? BACKDROP_PALETTES.find((p) => p.id === owned.backdropId)
    : undefined;
  return {
    bgStart: palette?.bgStart || fallback.bgStart,
    bgEnd: palette?.bgEnd || fallback.bgEnd,
    pattern: owned?.patternId || fallback.pattern,
    backdropId: palette?.id || owned?.backdropId,
  };
}

function getFallbackBackdropPaletteName(hex: string, lang: AppLanguage): string {
  const norm = hex.replace('#', '');
  const num = parseInt(norm, 16);
  if (Number.isNaN(num)) return lang === 'ru' ? 'Обсидиан' : 'Obsidian';
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;

  if (r > g + 35 && r > b + 35) return lang === 'ru' ? 'Имперский алый' : 'Imperial Crimson';
  if (r > 120 && g > 75 && b < 55) return lang === 'ru' ? 'Янтарное золото' : 'Amber Gold';
  if (g > r + 20 && g >= b) return lang === 'ru' ? 'Изумрудная мята' : 'Emerald Mint';
  if (b > r + 30 && g > 80) return lang === 'ru' ? 'Сапфировый неон' : 'Sapphire Neon';
  if (b > r + 15 && r > 60) return lang === 'ru' ? 'Королевский индиго' : 'Royal Indigo';
  if (r > 95 && b > 80) return lang === 'ru' ? 'Аметистовый бархат' : 'Amethyst Velvet';
  return lang === 'ru' ? 'Титан графит' : 'Titanium Slate';
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getModelPercent(seed: string, rarity: CreatureDefinition['rarity']): string {
  const ranges: Record<CreatureDefinition['rarity'], [number, number]> = {
    Common: [24, 45],
    Rare: [15, 28],
    Epic: [9, 18],
    Legendary: [5, 11],
    Mythic: [2, 6],
  };
  const [min, max] = ranges[rarity] || [15, 28];
  const h = hashString(seed);
  const val = (min + (h % (max - min + 1))) / 10;
  return `${val.toFixed(1)}%`;
}

export interface GiftTraitMetadata {
  model: string;
  modelRarityPct: string;
  backdropName: string;
  backdropColor: string;
  backdropRarityPct: string;
  pattern: GiftBackdropPattern;
  patternName: string;
  patternRarityPct: string;
}

export function getCreatureGiftTraits(
  creature: CreatureDefinition,
  lang: AppLanguage,
  owned?: Pick<OwnedCreature, 'backdropId' | 'patternId'>
): GiftTraitMetadata {
  const bd = getOwnedCreatureBackdrop(creature, owned);
  const paletteEntry = bd.backdropId
    ? BACKDROP_PALETTES.find((p) => p.id === bd.backdropId)
    : BACKDROP_PALETTES.find((p) => p.bgStart.toLowerCase() === bd.bgStart.toLowerCase());
  const patternEntry = PATTERN_CATALOG.find((p) => p.id === bd.pattern) || PATTERN_CATALOG[0];

  const model = lang === 'ru' && creature.nameRu ? creature.nameRu : creature.name;
  const backdropName = paletteEntry
    ? lang === 'ru'
      ? paletteEntry.nameRu
      : paletteEntry.nameEn
    : getFallbackBackdropPaletteName(bd.bgStart, lang);
  const backdropDropPct = paletteEntry ? `${paletteEntry.dropChancePct.toFixed(1)}%` : '6.0%';

  return {
    model,
    modelRarityPct: getModelPercent(creature.id, creature.rarity),
    backdropName,
    backdropColor: bd.bgStart,
    backdropRarityPct: backdropDropPct,
    pattern: bd.pattern,
    patternName: lang === 'ru' ? patternEntry.nameRu : patternEntry.nameEn,
    patternRarityPct: `${patternEntry.dropChancePct.toFixed(1)}%`,
  };
}

interface GiftBackdropProps {
  bgStart: string;
  bgEnd: string;
  pattern: GiftBackdropPattern;
  accentColor?: string;
  className?: string;
}

export const GiftBackdrop: React.FC<GiftBackdropProps> = React.memo(({
  bgStart,
  bgEnd,
  pattern,
  accentColor = '#FFFFFF',
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const patternId = `tg-pat-${pattern}-${uid}`;

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 30%, ${bgStart}F2 0%, ${bgStart}99 42%, ${bgEnd} 100%)`,
      }}
    >
      {/* Subtle luminous halo ring behind collectible subject */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${accentColor}26 0%, transparent 56%)`,
        }}
      />
      <svg
        className="w-full h-full opacity-[0.26]"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <pattern id={patternId} width="36" height="36" patternUnits="userSpaceOnUse">
            {pattern === 'stars' && (
              <path
                d="M18 4L19.9 11.1L27 13L19.9 14.9L18 22L16.1 14.9L9 13L16.1 11.1Z"
                fill={accentColor}
                opacity="0.72"
              />
            )}
            {pattern === 'diamonds' && (
              <path
                d="M18 5L26 18L18 31L10 18Z"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.2"
              />
            )}
            {pattern === 'circuits' && (
              <path
                d="M4 18H13L17 12H26M18 12V4M18 32V24L25 20"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            )}
            {pattern === 'scales' && (
              <path
                d="M0 18A18 18 0 0 0 36 18M-18 36A18 18 0 0 0 18 36M18 36A18 18 0 0 0 54 36"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.2"
              />
            )}
            {pattern === 'runes' && (
              <g stroke={accentColor} strokeWidth="1.2" fill="none">
                <path d="M18 6V30M11 13L18 6L25 13M12 23L18 30L24 23" />
              </g>
            )}
            {pattern === 'waves' && (
              <path
                d="M0 12Q9 4 18 12T36 12M0 28Q9 20 18 28T36 28"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.2"
              />
            )}
            {pattern === 'hexagons' && (
              <polygon
                points="18,4 30,11 30,25 18,32 6,25 6,11"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.15"
              />
            )}
            {pattern === 'constellation' && (
              <g fill={accentColor} stroke={accentColor} strokeWidth="0.9">
                <circle cx="8" cy="10" r="1.5" />
                <circle cx="24" cy="8" r="1.8" />
                <circle cx="16" cy="25" r="1.4" />
                <circle cx="30" cy="28" r="1.2" />
                <path d="M8 10L24 8L16 25L8 10M24 8L30 28" fill="none" opacity="0.65" />
              </g>
            )}
            {pattern === 'crowns' && (
              <path
                d="M8 24L10 13L15 18L18 11L21 18L26 13L28 24Z"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            )}
            {pattern === 'lightning' && (
              <path
                d="M20 4L11 18H18L15 32L25 16H18Z"
                fill={accentColor}
                opacity="0.72"
              />
            )}
            {pattern === 'hearts' && (
              <path
                d="M18 28C18 28 8 21 8 14C8 10.5 10.8 8 14 8C16 8 17.5 9.2 18 10.5C18.5 9.2 20 8 22 8C25.2 8 28 10.5 28 14C28 21 18 28 18 28Z"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.25"
              />
            )}
            {pattern === 'flames' && (
              <path
                d="M18 6C21 11 25 14 25 20C25 24.5 21.8 28 18 28C14.2 28 11 24.5 11 20C11 16 14 13 15 11C15.5 13.5 17 14 18 6Z"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.2"
              />
            )}
            {pattern === 'crystals' && (
              <path
                d="M18 4L25 12L22 29L18 32L14 29L11 12Z"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.15"
              />
            )}
            {pattern === 'spiral' && (
              <path
                d="M18 18C18 15 22 15 22 18C22 22 14 22 14 18C14 12 26 12 26 18C26 26 10 26 10 18"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            )}
            {pattern === 'clover' && (
              <g fill="none" stroke={accentColor} strokeWidth="1.15">
                <circle cx="18" cy="11" r="4" />
                <circle cx="12" cy="19" r="4" />
                <circle cx="24" cy="19" r="4" />
                <path d="M18 20V30" strokeLinecap="round" />
              </g>
            )}
            {pattern === 'dots' && (
              <g fill={accentColor}>
                <circle cx="9" cy="9" r="1.7" />
                <circle cx="27" cy="27" r="1.7" />
                <circle cx="27" cy="9" r="1" opacity="0.6" />
                <circle cx="9" cy="27" r="1" opacity="0.6" />
              </g>
            )}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
});
