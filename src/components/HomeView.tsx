import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Info, Plus, Store, X } from 'lucide-react';
import {
  ActiveEggInstance,
  AppLanguage,
  AppTab,
  EggDefinition,
  EggVisualStyle,
  LevelRewardDefinition,
  PremiumTierConfig,
} from '../types/incubator';
import { Egg3DCanvas } from './Egg3DCanvas';
import { EggThumb3D } from './CollectibleThumb';
import { LevelInfoModal } from './LevelInfoModal';
import { UsdtTag } from './UsdtBadge';
import {
  UserLevelInfo,
  formatDuration,
  formatUsdt,
  getRarityColor,
} from '../services/storage';
import { getRarityLabel, useCopy } from '../services/i18n';

const MYSTERY_EGG_VISUAL: EggVisualStyle = {
  modelId: 'mystery_question',
  primaryColor: '#0E1C36',
  secondaryColor: '#38AFFF',
  accentColor: '#FDE047',
  glowColor: '#38AFFF',
  bgStart: '#142952',
  bgEnd: '#070E1E',
};

interface HomeViewProps {
  language: AppLanguage;
  activeEggs: ActiveEggInstance[];
  selectedEggInstanceId: string | null;
  eggsCatalog: EggDefinition[];
  tierConfig: PremiumTierConfig;
  levelInfo: UserLevelInfo;
  levelsConfig: LevelRewardDefinition[];
  claimedLevelRewards: number[];
  balanceUsdt: number;
  activeDiscountPct: number;
  rouletteReady: boolean;
  onSelectActiveEgg: (instanceId: string | null) => void;
  onHatchEgg: (instanceId: string) => void;
  onClaimLevelReward: (level: number) => void;
  onNavigate: (tab: AppTab) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  language,
  activeEggs,
  selectedEggInstanceId,
  eggsCatalog,
  tierConfig,
  levelInfo,
  levelsConfig,
  claimedLevelRewards,
  activeDiscountPct,
  onSelectActiveEgg,
  onHatchEgg,
  onClaimLevelReward,
  onNavigate,
}) => {
  const copy = useCopy(language).home;
  const [now, setNow] = useState(() => Date.now());
  const [showLevelInfo, setShowLevelInfo] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState(
    () => typeof window !== 'undefined' && (window.innerWidth < 400 || window.innerHeight < 740)
  );

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    const onResize = () => {
      setIsCompactViewport(window.innerWidth < 400 || window.innerHeight < 740);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Only show a specific active egg when the user explicitly selects one from the bottom strip!
  // Otherwise, default Home centerpiece is the 3D Mystery '?' Egg.
  const selectedActive = useMemo(() => {
    if (!selectedEggInstanceId || activeEggs.length === 0) return null;
    return activeEggs.find((e) => e.instanceId === selectedEggInstanceId) || null;
  }, [activeEggs, selectedEggInstanceId]);

  const activeDef = useMemo(() => {
    if (!selectedActive) return null;
    return eggsCatalog.find((e) => e.id === selectedActive.eggId) || null;
  }, [selectedActive, eggsCatalog]);

  const remainingSec = selectedActive
    ? Math.max(0, Math.ceil((selectedActive.endsAt - now) / 1000))
    : 0;
  const totalSec = selectedActive
    ? Math.max(1, Math.round((selectedActive.endsAt - selectedActive.startedAt) / 1000))
    : 1;
  const progressPct = selectedActive
    ? Math.min(100, Math.max(4, Math.round(((totalSec - remainingSec) / totalSec) * 100)))
    : 0;
  const isReady = Boolean(selectedActive && remainingSec <= 0);

  const slotsLabel =
    tierConfig.maxActiveEggs === null
      ? `${activeEggs.length} / ${language === 'ru' ? 'Безлимит' : 'Unlim'} ${copy.slots}`
      : `${activeEggs.length} / ${tierConfig.maxActiveEggs} ${copy.slots}`;

  const activeEggName = activeDef
    ? language === 'ru' && activeDef.nameRu
      ? activeDef.nameRu
      : activeDef.name
    : '';

  const heroVisual = activeDef ? activeDef.visual : MYSTERY_EGG_VISUAL;

  return (
    <div className="min-h-[calc(var(--tg-viewport-stable-height,100dvh)-8.2rem)] flex flex-col justify-between px-3.5 sm:px-6 lg:px-10 pt-3 pb-4 max-w-4xl mx-auto gap-3">
      {/* Clean Minimal Top Status Line */}
      <div className="flex items-center justify-between gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => setShowLevelInfo(true)}
          className="min-h-[40px] text-left group cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-display font-semibold text-white group-hover:text-[#75C9FF] transition-colors">
              {copy.level} {levelInfo.current.level} · {levelInfo.current.name}
            </span>
            <Info className="w-3.5 h-3.5 text-[#75C9FF]/75 group-hover:text-[#75C9FF]" />
            {levelInfo.claimableLevels.length > 0 && (
              <span className="text-[#38AFFF] font-semibold">
                ({levelInfo.claimableLevels.length} {copy.reward})
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <div className="w-24 sm:w-28 h-1 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#38AFFF] to-[#75C9FF]"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
            <span className="text-[11px] font-mono-tabular text-[#7E94B8] inline-flex items-center gap-1">
              {levelInfo.next ? (
                <>
                  <UsdtTag amount={formatUsdt(levelInfo.neededForNextUsdt)} iconSize={11} />
                  <span>{copy.left}</span>
                </>
              ) : (
                copy.max
              )}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2.5 text-xs shrink-0">
          {activeDiscountPct > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="text-[#C4B5FD] font-semibold cursor-pointer"
            >
              -{activeDiscountPct}% {copy.off}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('premium')}
            className="min-h-[36px] px-2.5 rounded-lg bg-[#101B2B]/80 border border-white/[0.07] font-mono-tabular text-[#8CA3C7] hover:text-white transition-colors cursor-pointer"
          >
            {slotsLabel}
          </button>
        </div>
      </div>

      {/* Central Free-Floating 3D Egg on Clean Dark Background (no pattern backdrop) */}
      <div className="relative flex flex-col items-center justify-center py-2 flex-1 min-h-[280px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[58%] w-64 h-64 rounded-full opacity-25 blur-3xl"
          style={{ background: heroVisual.glowColor }}
        />

        <div className="relative z-10">
          <Egg3DCanvas
            visual={heroVisual}
            size={isCompactViewport ? 218 : 262}
            readyToOpen={isReady}
            interactive
            onTap={!selectedActive ? () => onNavigate('shop') : undefined}
          />
        </div>

        <div className="relative z-10 mt-2 flex flex-col items-center text-center space-y-2 max-w-sm">
          {selectedActive && activeDef ? (
            <>
              <div className="flex items-center gap-2 text-xs font-medium">
                <span style={{ color: getRarityColor(activeDef.rarity) }}>
                  {getRarityLabel(activeDef.rarity, language)}
                </span>
                <span className="text-[#4B6185]">·</span>
                <UsdtTag
                  amount={formatUsdt(activeDef.priceUsdt)}
                  iconSize={12}
                  className="text-[#8CA3C7]"
                  labelClassName="text-[#75C9FF]"
                />
                <button
                  type="button"
                  onClick={() => onSelectActiveEgg(null)}
                  className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-[#9BB2D6] hover:text-white cursor-pointer transition-colors"
                >
                  <X className="w-3 h-3" />
                  <span>{copy.backToMystery}</span>
                </button>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                {activeEggName}
              </h1>

              {isReady ? (
                <button
                  type="button"
                  onClick={() => onHatchEgg(selectedActive.instanceId)}
                  className="mt-2 min-h-[48px] px-8 rounded-2xl bg-gradient-to-r from-[#38AFFF] to-[#63C4FF] hover:brightness-110 active:scale-[0.98] text-[#04101E] font-display font-bold text-sm tracking-wide shadow-[0_0_28px_rgba(56,175,255,0.4)] flex items-center gap-2 transition-all cursor-pointer"
                >
                  <span>{copy.hatchEgg}</span>
                </button>
              ) : (
                <div className="w-full max-w-[260px] pt-1 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono-tabular">
                    <span className="inline-flex items-center gap-1.5 text-[#75C9FF]">
                      <Clock className="w-3.5 h-3.5" />
                      {copy.incubating}
                    </span>
                    <span className="text-white font-semibold">
                      {formatDuration(remainingSec)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${progressPct}%`,
                        background: `linear-gradient(90deg, #38AFFF, ${activeDef.visual.glowColor})`,
                      }}
                    />
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#75C9FF]">
                {copy.mysteryBadge}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
                {activeEggs.length === 0 ? copy.emptyEggsTitle : copy.readyEggsTitle}
              </h1>

              <p className="text-xs sm:text-sm text-[#9BB2D6] max-w-sm leading-relaxed">
                {activeEggs.length === 0 ? copy.emptyEggsSub : copy.readyEggsSub}
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('shop')}
                  className="min-h-[48px] px-8 rounded-2xl bg-[#38AFFF] hover:bg-[#57BDFF] active:scale-[0.98] text-[#04101E] font-display font-bold text-sm tracking-wide shadow-[0_0_26px_rgba(56,175,255,0.32)] inline-flex items-center gap-2 cursor-pointer transition-all"
                >
                  <Store className="w-4 h-4" />
                  <span>{copy.openStore}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Clean Crisp Purchased/Incubating Eggs Strip (No Clipped Borders or Overlap) */}
      {activeEggs.length > 0 && (
        <section className="shrink-0 mt-2 rounded-3xl bg-[#0C1524]/90 border border-white/[0.08] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-[#8CA3C7] px-0.5">
            <span className="font-medium">
              {copy.activeIncubations} ({activeEggs.length})
            </span>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="text-[#75C9FF] hover:text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{copy.store}</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-0.5 px-0.5">
            {activeEggs.map((inst) => {
              const def = eggsCatalog.find((e) => e.id === inst.eggId);
              if (!def) return null;
              const rem = Math.max(0, Math.ceil((inst.endsAt - now) / 1000));
              const ready = rem <= 0;
              const selected = selectedActive?.instanceId === inst.instanceId;
              const label = language === 'ru' && def.nameRu ? def.nameRu : def.name;

              return (
                <button
                  key={inst.instanceId}
                  type="button"
                  onClick={() => onSelectActiveEgg(selected ? null : inst.instanceId)}
                  className={`shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-2xl border-2 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#152845] border-[#38AFFF]'
                      : 'bg-[#101C30] border-white/[0.09] hover:border-white/25'
                  }`}
                >
                  <EggThumb3D visual={def.visual} alt={label} className="w-10 h-10 shrink-0" />
                  <div className="text-left min-w-0">
                    <div className="text-xs font-semibold text-white max-w-[125px] truncate">
                      {label}
                    </div>
                    <div
                      className={`text-[10px] font-mono-tabular ${
                        ready ? 'text-[#38AFFF] font-bold' : 'text-[#8CA3C7]'
                      }`}
                    >
                      {ready ? copy.ready : formatDuration(rem)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {showLevelInfo && (
        <LevelInfoModal
          language={language}
          levelInfo={levelInfo}
          levelsConfig={levelsConfig}
          claimedLevelRewards={claimedLevelRewards}
          onClaimLevelReward={onClaimLevelReward}
          onClose={() => setShowLevelInfo(false)}
        />
      )}
    </div>
  );
};
