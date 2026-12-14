import React from 'react';
import {
  AppLanguage,
  CreatureDefinition,
  GiftBackdropPattern,
  OwnedCreature,
} from '../types/incubator';
import { getCreatureGiftTraits } from './GiftBackdrop';

interface GiftTraitsRowProps {
  creature: CreatureDefinition;
  language: AppLanguage;
  compact?: boolean;
  owned?: Pick<OwnedCreature, 'backdropId' | 'patternId'>;
}

const PatternMiniIcon: React.FC<{ pattern: GiftBackdropPattern; color: string }> = ({
  pattern,
  color,
}) => {
  return (
    <svg
      viewBox="0 0 20 20"
      className="w-3.5 h-3.5 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      {pattern === 'stars' && (
        <path
          d="M10 2L11.7 7.6L17.4 9.3L11.7 11L10 16.6L8.3 11L2.6 9.3L8.3 7.6Z"
          fill={color}
        />
      )}
      {pattern === 'diamonds' && (
        <path
          d="M10 2.5L16 10L10 17.5L4 10Z"
          stroke={color}
          strokeWidth="1.6"
          fill={`${color}33`}
        />
      )}
      {pattern === 'circuits' && (
        <path
          d="M3 10H7.5L10 6H16M10 6V2.5M10 17.5V13L15 10.5"
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
      {pattern === 'scales' && (
        <path
          d="M3 10C3 13.5 6.2 16 10 16C13.8 16 17 13.5 17 10M5.5 6.5C6.8 8.6 8.3 9.5 10 9.5C11.7 9.5 13.2 8.6 14.5 6.5"
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
      {pattern === 'runes' && (
        <path
          d="M10 2.5V17.5M5.5 7L10 2.5L14.5 7M6 13.5L10 17.5L14 13.5"
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {pattern === 'waves' && (
        <path
          d="M2.5 7.5Q6.2 3.5 10 7.5T17.5 7.5M2.5 13Q6.2 9 10 13T17.5 13"
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
      {pattern === 'hexagons' && (
        <polygon
          points="10,2.5 16.5,6.2 16.5,13.8 10,17.5 3.5,13.8 3.5,6.2"
          stroke={color}
          strokeWidth="1.6"
          fill={`${color}22`}
        />
      )}
      {pattern === 'constellation' && (
        <g fill={color} stroke={color} strokeWidth="1.2">
          <circle cx="4.5" cy="5.5" r="1.5" />
          <circle cx="13.5" cy="4.5" r="1.7" />
          <circle cx="8.5" cy="14.5" r="1.4" />
          <circle cx="16" cy="14" r="1.3" />
          <path d="M4.5 5.5L13.5 4.5L8.5 14.5Z" fill="none" opacity="0.8" />
        </g>
      )}
      {pattern === 'crowns' && (
        <path
          d="M3.5 14.5L5 7L8.5 10.5L10 5.5L11.5 10.5L15 7L16.5 14.5Z"
          stroke={color}
          strokeWidth="1.5"
          strokeLinejoin="round"
          fill={`${color}2E`}
        />
      )}
      {pattern === 'lightning' && (
        <path d="M11 2L5 11H10L8 18L15 9H10Z" fill={color} />
      )}
      {pattern === 'hearts' && (
        <path
          d="M10 16.5C10 16.5 3.5 12 3.5 7.5C3.5 5.2 5.3 3.5 7.3 3.5C8.6 3.5 9.6 4.2 10 5.2C10.4 4.2 11.4 3.5 12.7 3.5C14.7 3.5 16.5 5.2 16.5 7.5C16.5 12 10 16.5 10 16.5Z"
          stroke={color}
          strokeWidth="1.5"
          fill={`${color}2E`}
        />
      )}
      {pattern === 'flames' && (
        <path
          d="M10 2.5C12.5 6 15 8 15 11.8C15 14.8 12.8 17 10 17C7.2 17 5 14.8 5 11.8C5 9 7 7 7.8 5.8C8.2 7.5 9.2 8 10 2.5Z"
          stroke={color}
          strokeWidth="1.5"
          fill={`${color}28`}
        />
      )}
      {pattern === 'crystals' && (
        <path
          d="M10 2.2L14.8 7L12.8 16.2L10 18L7.2 16.2L5.2 7Z"
          stroke={color}
          strokeWidth="1.5"
          fill={`${color}2E`}
        />
      )}
      {pattern === 'spiral' && (
        <path
          d="M10 10C10 8 12.8 8 12.8 10C12.8 13 7.2 13 7.2 10C7.2 5.5 15.5 5.5 15.5 10C15.5 15.8 4.5 15.8 4.5 10"
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
      {pattern === 'clover' && (
        <g stroke={color} strokeWidth="1.4" fill={`${color}22`}>
          <circle cx="10" cy="6" r="2.5" />
          <circle cx="6.2" cy="11" r="2.5" />
          <circle cx="13.8" cy="11" r="2.5" />
          <path d="M10 11.5V17.5" strokeLinecap="round" />
        </g>
      )}
      {pattern === 'dots' && (
        <g fill={color}>
          <circle cx="6" cy="6" r="2" />
          <circle cx="14" cy="14" r="2" />
          <circle cx="14" cy="6" r="1.4" opacity="0.7" />
          <circle cx="6" cy="14" r="1.4" opacity="0.7" />
        </g>
      )}
    </svg>
  );
};

export const GiftTraitsRow: React.FC<GiftTraitsRowProps> = ({
  creature,
  language,
  compact = false,
  owned,
}) => {
  const traits = getCreatureGiftTraits(creature, language, owned);
  const labels =
    language === 'ru'
      ? { model: 'Модель', backdrop: 'Фон', pattern: 'Узор' }
      : { model: 'Model', backdrop: 'Backdrop', pattern: 'Symbol' };

  const rowPadding = compact ? 'px-3 py-1.5' : 'px-3.5 py-2.5';

  return (
    <div className="rounded-2xl bg-[#0B1526]/95 border border-white/[0.08] divide-y divide-white/[0.06] text-left overflow-hidden">
      {/* Model row */}
      <div className={`${rowPadding} flex items-center justify-between gap-2 text-xs`}>
        <span className="text-[#7E95BA] font-medium shrink-0">{labels.model}</span>
        <div className="flex items-center gap-2 min-w-0 justify-end">
          <span className="font-semibold text-white truncate">{traits.model}</span>
          <span className="px-1.5 py-0.5 rounded-md bg-[#2AABEE]/15 text-[#75C9FF] font-mono-tabular text-[10px] font-semibold shrink-0">
            {traits.modelRarityPct}
          </span>
        </div>
      </div>

      {/* Backdrop row */}
      <div className={`${rowPadding} flex items-center justify-between gap-2 text-xs`}>
        <span className="text-[#7E95BA] font-medium shrink-0">{labels.backdrop}</span>
        <div className="flex items-center gap-2 min-w-0 justify-end">
          <span
            className="w-3 h-3 rounded-full shrink-0 border border-white/30 shadow-sm"
            style={{ backgroundColor: traits.backdropColor }}
          />
          <span className="font-semibold text-white truncate">{traits.backdropName}</span>
          <span className="px-1.5 py-0.5 rounded-md bg-[#2AABEE]/15 text-[#75C9FF] font-mono-tabular text-[10px] font-semibold shrink-0">
            {traits.backdropRarityPct}
          </span>
        </div>
      </div>

      {/* Symbol / Pattern row */}
      <div className={`${rowPadding} flex items-center justify-between gap-2 text-xs`}>
        <span className="text-[#7E95BA] font-medium shrink-0">{labels.pattern}</span>
        <div className="flex items-center gap-2 min-w-0 justify-end">
          <PatternMiniIcon pattern={traits.pattern} color={creature.accentColor || '#75C9FF'} />
          <span className="font-semibold text-white truncate">{traits.patternName}</span>
          <span className="px-1.5 py-0.5 rounded-md bg-[#2AABEE]/15 text-[#75C9FF] font-mono-tabular text-[10px] font-semibold shrink-0">
            {traits.patternRarityPct}
          </span>
        </div>
      </div>
    </div>
  );
};
