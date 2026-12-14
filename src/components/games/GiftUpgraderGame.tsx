import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Check, Sparkles, X } from 'lucide-react';
import { AppLanguage, CreatureDefinition, OwnedCreature } from '../../types/incubator';
import { formatUsdt, getRarityColor } from '../../services/storage';
import { getRarityLabel } from '../../services/i18n';
import { CreatureThumb3D } from '../CollectibleThumb';
import { UsdtTag } from '../UsdtBadge';
import { GiftBackdrop, getCreatureBackdrop, getOwnedCreatureBackdrop } from '../GiftBackdrop';
import { playCreatureSound, playLevelUpSound, playTone } from '../../services/sound';
import { hapticImpact, hapticNotification } from '../../services/telegram';
import { ArenaResultPayload } from './arenaShared';

interface GiftUpgraderGameProps {
  collection: OwnedCreature[];
  creaturesCatalog: CreatureDefinition[];
  balanceUsdt: number;
  language: AppLanguage;
  soundEnabled: boolean;
  onApplyArenaResult: (payload: ArenaResultPayload) => void;
  onGoToStore: () => void;
}

const MAX_STAKE_FIGURINES = 6;
const QUICK_MULTIPLIERS = [1.5, 2, 3, 5, 10] as const;

export const GiftUpgraderGame: React.FC<GiftUpgraderGameProps> = ({
  collection,
  creaturesCatalog,
  balanceUsdt,
  language,
  soundEnabled,
  onApplyArenaResult,
  onGoToStore,
}) => {
  const isRu = language === 'ru';

  const enrichedCollection = useMemo(() => {
    return collection
      .map((owned) => {
        const def = creaturesCatalog.find((c) => c.id === owned.creatureId);
        return def ? { owned, def } : null;
      })
      .filter((x): x is { owned: OwnedCreature; def: CreatureDefinition } => x !== null)
      .sort((a, b) => a.def.estimatedValueUsdt - b.def.estimatedValueUsdt);
  }, [collection, creaturesCatalog]);

  const [selectedOwnedIds, setSelectedOwnedIds] = useState<string[]>(() =>
    enrichedCollection[0] ? [enrichedCollection[0].owned.instanceId] : []
  );
  const [targetCreatureId, setTargetCreatureId] = useState<string>('');
  const [boostUsdt, setBoostUsdt] = useState<number>(0);
  const [mobilePane, setMobilePane] = useState<'stake' | 'target'>('stake');
  const [spinning, setSpinning] = useState(false);
  const [wheelDeg, setWheelDeg] = useState(0);
  const [resultState, setResultState] = useState<{
    won: boolean;
    target: CreatureDefinition;
  } | null>(null);

  const timerRef = useRef<number | null>(null);
  const tickTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      tickTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  // Keep selectedOwnedIds valid when collection changes
  const validSelectedIds = useMemo(() => {
    const existingSet = new Set(enrichedCollection.map((x) => x.owned.instanceId));
    return selectedOwnedIds.filter((id) => existingSet.has(id));
  }, [enrichedCollection, selectedOwnedIds]);

  const selectedPairs = useMemo(
    () => enrichedCollection.filter((x) => validSelectedIds.includes(x.owned.instanceId)),
    [enrichedCollection, validSelectedIds]
  );

  const totalStakeUsdt = useMemo(
    () => selectedPairs.reduce((sum, x) => sum + x.def.estimatedValueUsdt, 0),
    [selectedPairs]
  );

  const upgradeTargets = useMemo(() => {
    const minValue = totalStakeUsdt > 0 ? totalStakeUsdt * 1.08 : 0.8;
    return creaturesCatalog
      .filter((c) => c.estimatedValueUsdt > minValue)
      .sort((a, b) => a.estimatedValueUsdt - b.estimatedValueUsdt)
      .slice(0, 18);
  }, [creaturesCatalog, totalStakeUsdt]);

  const targetCreature = useMemo(
    () =>
      upgradeTargets.find((c) => c.id === targetCreatureId) ||
      upgradeTargets[0] ||
      null,
    [upgradeTargets, targetCreatureId]
  );

  const chancePct = useMemo(() => {
    if (selectedPairs.length === 0 || !targetCreature || totalStakeUsdt <= 0) return 0;
    const totalInput = totalStakeUsdt + boostUsdt;
    const raw = (totalInput / targetCreature.estimatedValueUsdt) * 92;
    return Math.min(85, Math.max(5, Number(raw.toFixed(1))));
  }, [selectedPairs.length, targetCreature, totalStakeUsdt, boostUsdt]);

  const multiplierValue = useMemo(() => {
    if (!targetCreature || totalStakeUsdt <= 0) return 1.0;
    return targetCreature.estimatedValueUsdt / Math.max(0.1, totalStakeUsdt);
  }, [targetCreature, totalStakeUsdt]);

  const handleToggleOwned = (instanceId: string) => {
    if (spinning) return;
    hapticImpact('light');
    setResultState(null);
    setSelectedOwnedIds((prev) => {
      const existingSet = new Set(enrichedCollection.map((x) => x.owned.instanceId));
      const cleanPrev = prev.filter((id) => existingSet.has(id));
      if (cleanPrev.includes(instanceId)) {
        return cleanPrev.filter((id) => id !== instanceId);
      }
      if (cleanPrev.length >= MAX_STAKE_FIGURINES) {
        return [...cleanPrev.slice(1), instanceId];
      }
      return [...cleanPrev, instanceId];
    });
  };

  const handleAutoSelectCheapest = () => {
    if (spinning || enrichedCollection.length === 0) return;
    hapticImpact('light');
    setResultState(null);
    setSelectedOwnedIds(
      enrichedCollection.slice(0, MAX_STAKE_FIGURINES).map((x) => x.owned.instanceId)
    );
  };

  const handleClearSelection = () => {
    if (spinning) return;
    hapticImpact('light');
    setSelectedOwnedIds([]);
    setBoostUsdt(0);
  };

  const handlePickMultiplier = (mult: number) => {
    if (spinning || upgradeTargets.length === 0) return;
    hapticImpact('light');
    const desired = Math.max(1, totalStakeUsdt * mult);
    let best = upgradeTargets[0];
    let bestDiff = Math.abs(best.estimatedValueUsdt - desired);
    for (const cr of upgradeTargets) {
      const diff = Math.abs(cr.estimatedValueUsdt - desired);
      if (diff < bestDiff) {
        best = cr;
        bestDiff = diff;
      }
    }
    setTargetCreatureId(best.id);
    setMobilePane('target');
  };

  const handleUpgrade = () => {
    if (spinning || selectedPairs.length === 0 || !targetCreature) return;
    if (boostUsdt > balanceUsdt) return;

    setSpinning(true);
    setResultState(null);
    hapticImpact('medium');

    const rollPct = Math.random() * 100;
    const won = rollPct <= chancePct;
    const winArcDeg = (chancePct / 100) * 360;

    // Land pointer cleanly inside [4 .. winArcDeg-4] if won, else in [winArcDeg+4 .. 356]
    const targetSectorAngle = won
      ? 4 + Math.random() * Math.max(4, winArcDeg - 8)
      : winArcDeg + 4 + Math.random() * Math.max(4, 356 - winArcDeg - 8);

    const nextDeg = wheelDeg - (wheelDeg % 360) + 360 * 5 + targetSectorAngle;
    setWheelDeg(nextDeg);

    tickTimersRef.current.forEach((t) => window.clearTimeout(t));
    tickTimersRef.current = [];
    [150, 420, 740, 1120, 1580, 2120].forEach((ms, idx) => {
      const tid = window.setTimeout(() => {
        playTone(500 + idx * 35, 0.04, 'sine', 0.04, soundEnabled);
      }, ms);
      tickTimersRef.current.push(tid);
    });

    const inputOwnedIds = selectedPairs.map((p) => p.owned.instanceId);
    const snapshotTarget = targetCreature;
    const snapshotBoost = boostUsdt;

    timerRef.current = window.setTimeout(() => {
      setSpinning(false);
      setResultState({ won, target: snapshotTarget });

      if (won) {
        onApplyArenaResult({
          removeInstanceIds: inputOwnedIds,
          addCreatures: [{ creature: snapshotTarget, eggName: 'Gift Upgrader Win' }],
          usdtDelta: -snapshotBoost,
          txType: 'fusion',
          txDescription: `Upgraded ${inputOwnedIds.length}x to ${snapshotTarget.name}`,
        });
        playLevelUpSound(soundEnabled);
        playCreatureSound(snapshotTarget, soundEnabled, language);
        hapticNotification('success');
      } else {
        onApplyArenaResult({
          removeInstanceIds: inputOwnedIds,
          usdtDelta: -snapshotBoost,
          txType: 'fusion',
          txDescription: `Upgrade attempt (${inputOwnedIds.length}x) for ${snapshotTarget.name}`,
        });
        playTone(210, 0.25, 'sawtooth', 0.05, soundEnabled, 140);
        hapticNotification('error');
      }
      setSelectedOwnedIds([]);
      setBoostUsdt(0);
    }, 3100);
  };

  if (enrichedCollection.length === 0) {
    return (
      <div className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-8 text-center space-y-3">
        <div className="font-display text-base font-semibold text-white">
          {isRu ? 'Нет фигурок для апгрейда' : 'No figurines to upgrade'}
        </div>
        <p className="text-xs text-[#8CA3C7] max-w-md mx-auto">
          {isRu
            ? 'Купите яйцо в магазине, чтобы получить фигурки и объединять их в редкие модели.'
            : 'Open eggs in the Store to get figurines you can combine and upgrade into rarer models.'}
        </p>
        <button
          type="button"
          onClick={onGoToStore}
          className="min-h-[44px] px-6 rounded-xl bg-[#2AABEE] text-[#04101E] font-display font-bold text-xs cursor-pointer"
        >
          {isRu ? 'Перейти в магазин' : 'Open Store'}
        </button>
      </div>
    );
  }

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const winStroke = (chancePct / 100) * circumference;

  return (
    <div className="space-y-3.5">
      {/* Compact Ergonomic Upgrade Chamber */}
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-3.5 sm:p-5 space-y-3.5">
        {/* Top Quick Multiplier Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[#9BB2D6]">
            {isRu ? 'Камера апгрейда' : 'Upgrade Chamber'}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {QUICK_MULTIPLIERS.map((m) => {
              const isNear =
                targetCreature &&
                totalStakeUsdt > 0 &&
                Math.abs(multiplierValue - m) < Math.max(0.35, m * 0.18);
              return (
                <button
                  key={m}
                  type="button"
                  disabled={spinning || upgradeTargets.length === 0}
                  onClick={() => handlePickMultiplier(m)}
                  className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-mono-tabular font-bold transition-colors cursor-pointer ${
                    isNear
                      ? 'bg-emerald-400 text-[#04101E]'
                      : 'bg-[#142236] text-[#9BB2D6] hover:bg-[#1B2F4B] hover:text-white'
                  }`}
                >
                  {m}x
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-Part Compact Horizontal Stage (Always side-by-side on mobile & desktop) */}
        <div className="grid grid-cols-[1fr_auto_1fr] gap-2 sm:gap-4 items-center">
          {/* Left: Multi-Figurine Stake */}
          <div className="rounded-2xl bg-[#080F1A] border border-white/[0.07] p-2.5 sm:p-3.5 min-h-[132px] flex flex-col items-center justify-between text-center">
            <div className="w-full flex items-center justify-between gap-1 text-[10px] text-[#7E94B8]">
              <span className="truncate font-medium">
                {isRu ? `Ставка (${selectedPairs.length})` : `Stake (${selectedPairs.length})`}
              </span>
              {selectedPairs.length > 0 && !spinning && (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  aria-label="Clear stake"
                  className="text-[#8CA3C7] hover:text-white p-0.5 rounded cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {selectedPairs.length > 0 ? (
              <>
                <div className="flex items-center justify-center -space-x-2.5 my-1.5">
                  {selectedPairs.slice(0, 3).map(({ owned, def }) => {
                    const bd = getOwnedCreatureBackdrop(def, owned);
                    return (
                      <div
                        key={owned.instanceId}
                        className="relative w-11 h-11 sm:w-13 sm:h-13 rounded-xl overflow-hidden border border-white/15 shrink-0 shadow-md"
                      >
                        <GiftBackdrop
                          bgStart={bd.bgStart}
                          bgEnd={bd.bgEnd}
                          pattern={bd.pattern}
                          className="opacity-95"
                        />
                        <CreatureThumb3D creature={def} className="relative z-10 w-full h-full" />
                      </div>
                    );
                  })}
                  {selectedPairs.length > 3 && (
                    <div className="relative z-20 w-8 h-8 rounded-full bg-[#142947] border border-[#38AFFF]/50 flex items-center justify-center text-[10px] font-mono-tabular font-bold text-[#75C9FF]">
                      +{selectedPairs.length - 3}
                    </div>
                  )}
                </div>
                <div className="w-full">
                  <div className="text-[11px] font-semibold text-white truncate">
                    {selectedPairs.length === 1
                      ? isRu && selectedPairs[0].def.nameRu
                        ? selectedPairs[0].def.nameRu
                        : selectedPairs[0].def.name
                      : isRu
                      ? `${selectedPairs.length} фигурки`
                      : `${selectedPairs.length} figurines`}
                  </div>
                  <UsdtTag
                    amount={formatUsdt(totalStakeUsdt)}
                    iconSize={11}
                    className="text-xs font-bold text-[#75C9FF] justify-center mt-0.5"
                  />
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-1.5 py-2">
                <span className="text-[11px] text-[#7E94B8]">
                  {isRu ? 'Выберите снизу' : 'Pick below'}
                </span>
                <button
                  type="button"
                  onClick={handleAutoSelectCheapest}
                  className="px-2.5 py-1 rounded-lg bg-[#142947] text-[10px] font-semibold text-[#75C9FF] hover:text-white cursor-pointer"
                >
                  {isRu ? 'Автовыбор' : 'Auto-pick'}
                </button>
              </div>
            )}
          </div>

          {/* Center: Compact Probability Dial */}
          <div className="flex flex-col items-center justify-center">
            <div className="relative w-28 h-28 sm:w-36 sm:h-36 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#16243B"
                  strokeWidth="12"
                />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#22C55E"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${winStroke} ${circumference}`}
                />
              </svg>

              {/* Rotating Pointer */}
              <div
                className="absolute inset-0 flex items-start justify-center"
                style={{
                  transform: `rotate(${wheelDeg}deg)`,
                  transition: spinning
                    ? 'transform 3.0s cubic-bezier(0.12, 0.85, 0.16, 1)'
                    : 'none',
                }}
              >
                <div className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[13px] border-l-transparent border-r-transparent border-t-white drop-shadow mt-0.5" />
              </div>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="font-display font-mono-tabular text-lg sm:text-2xl font-bold text-white leading-none">
                  {chancePct}%
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-emerald-400 mt-1">
                  {multiplierValue.toFixed(1)}x
                </span>
              </div>
            </div>
          </div>

          {/* Right: Target Gift */}
          <div className="rounded-2xl bg-[#080F1A] border border-white/[0.07] p-2.5 sm:p-3.5 min-h-[132px] flex flex-col items-center justify-between text-center">
            <div className="w-full flex items-center justify-between text-[10px] text-[#7E94B8]">
              <span className="font-medium truncate">{isRu ? 'Цель' : 'Target'}</span>
              {targetCreature && (
                <span style={{ color: getRarityColor(targetCreature.rarity) }} className="font-semibold">
                  {getRarityLabel(targetCreature.rarity, language)}
                </span>
              )}
            </div>

            {targetCreature ? (
              <>
                {(() => {
                  const bd = getCreatureBackdrop(targetCreature);
                  return (
                    <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border border-emerald-400/25 my-1">
                      <GiftBackdrop
                        bgStart={bd.bgStart}
                        bgEnd={bd.bgEnd}
                        pattern={bd.pattern}
                        className="opacity-95"
                      />
                      <CreatureThumb3D
                        creature={targetCreature}
                        className="relative z-10 w-full h-full"
                      />
                    </div>
                  );
                })()}
                <div className="w-full">
                  <div className="text-[11px] font-semibold text-white truncate">
                    {isRu && targetCreature.nameRu ? targetCreature.nameRu : targetCreature.name}
                  </div>
                  <UsdtTag
                    amount={formatUsdt(targetCreature.estimatedValueUsdt)}
                    iconSize={11}
                    className="text-xs font-bold text-emerald-400 justify-center mt-0.5"
                    labelClassName="text-emerald-300"
                  />
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-[11px] text-[#7E94B8]">
                {isRu ? 'Макс. тир' : 'Top tier'}
              </div>
            )}
          </div>
        </div>

        {/* Optional USDT Chance Boost */}
        {targetCreature && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-xs">
            <span className="text-[#8CA3C7] text-[11px]">
              {isRu ? 'Усилить шанс за USDT:' : 'Boost chance with USDT:'}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[0, 1, 5, 10, 25].map((amt) => {
                const disabled = spinning || amt > balanceUsdt;
                return (
                  <button
                    key={amt}
                    type="button"
                    disabled={disabled}
                    onClick={() => setBoostUsdt(amt)}
                    className={`min-h-[32px] px-2.5 rounded-lg font-mono-tabular text-[11px] font-semibold transition-colors cursor-pointer ${
                      boostUsdt === amt
                        ? 'bg-[#2AABEE] text-[#04101E]'
                        : disabled
                        ? 'bg-[#080F1A] text-[#4C6285] cursor-not-allowed'
                        : 'bg-[#142236] text-white hover:bg-[#1B2F4B]'
                    }`}
                  >
                    +{amt} USDT
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {resultState && (
          <div
            className={`rounded-2xl p-3 text-center text-xs font-semibold border ${
              resultState.won
                ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                : 'bg-red-500/10 border-red-400/25 text-red-200'
            }`}
          >
            {resultState.won
              ? isRu
                ? `Успех! Получена фигурка «${
                    resultState.target.nameRu || resultState.target.name
                  }»`
                : `Success! Upgraded to ${resultState.target.name}`
              : isRu
              ? 'Апгрейд не сработал — выберите фигурки и попробуйте снова.'
              : 'Upgrade missed — select figurines and try again.'}
          </div>
        )}

        <button
          type="button"
          disabled={
            spinning || selectedPairs.length === 0 || !targetCreature || boostUsdt > balanceUsdt
          }
          onClick={handleUpgrade}
          className={`w-full min-h-[48px] rounded-2xl font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            !spinning && selectedPairs.length > 0 && targetCreature
              ? 'bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] text-[#04101E]'
              : 'bg-[#142236] text-[#5D7499] cursor-not-allowed'
          }`}
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>
            {spinning
              ? isRu
                ? 'Улучшаем...'
                : 'Upgrading...'
              : selectedPairs.length === 0
              ? isRu
                ? 'Выберите фигурки для апгрейда'
                : 'Select figurines to upgrade'
              : isRu
              ? `Улучшить ${selectedPairs.length} шт. (${chancePct}%)`
              : `Upgrade ${selectedPairs.length} (${chancePct}%)`}
          </span>
        </button>
      </section>

      {/* Mobile Segmented Switcher for Ergonomic Zero-Scroll Picking */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0D1624] border border-white/[0.07] lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane('stake')}
          className={`min-h-[40px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            mobilePane === 'stake'
              ? 'bg-[#142947] text-white border border-[#38AFFF]/50'
              : 'text-[#8CA3C7]'
          }`}
        >
          {isRu
            ? `1. Мои фигурки (${selectedPairs.length}/${MAX_STAKE_FIGURINES})`
            : `1. My Figurines (${selectedPairs.length}/${MAX_STAKE_FIGURINES})`}
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('target')}
          className={`min-h-[40px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            mobilePane === 'target'
              ? 'bg-[#102E24] text-emerald-300 border border-emerald-400/50'
              : 'text-[#8CA3C7]'
          }`}
        >
          {isRu ? `2. Цель (${upgradeTargets.length})` : `2. Target (${upgradeTargets.length})`}
        </button>
      </div>

      {/* Picker Grids: Segmented on Mobile, Side-by-Side on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section
          className={`rounded-3xl bg-[#0D1624] border border-white/[0.07] p-3.5 sm:p-4 space-y-2.5 ${
            mobilePane === 'stake' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-white">
                {isRu
                  ? `1. Ваши фигурки (до ${MAX_STAKE_FIGURINES})`
                  : `1. Your figurines (up to ${MAX_STAKE_FIGURINES})`}
              </div>
              <div className="text-[10px] text-[#7E94B8]">
                {isRu ? 'Можно выбрать сразу несколько в одну ставку' : 'Combine multiple figurines into one stake'}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={spinning}
                onClick={handleAutoSelectCheapest}
                className="min-h-[30px] px-2.5 rounded-lg bg-[#142236] hover:bg-[#1B2F4B] text-[10px] font-semibold text-[#75C9FF] inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{isRu ? 'Набор' : 'Auto'}</span>
              </button>
              {selectedPairs.length > 0 && (
                <button
                  type="button"
                  disabled={spinning}
                  onClick={handleClearSelection}
                  className="min-h-[30px] px-2.5 rounded-lg bg-[#142236] hover:bg-[#1B2F4B] text-[10px] font-semibold text-[#9BB2D6] cursor-pointer"
                >
                  {isRu ? 'Сброс' : 'Clear'}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 gap-2 max-h-[280px] overflow-y-auto pr-0.5">
            {enrichedCollection.map(({ owned, def }) => {
              const active = validSelectedIds.includes(owned.instanceId);
              const bd = getOwnedCreatureBackdrop(def, owned);
              return (
                <button
                  key={owned.instanceId}
                  type="button"
                  disabled={spinning}
                  onClick={() => handleToggleOwned(owned.instanceId)}
                  className={`relative rounded-xl p-2 text-center border transition-all cursor-pointer flex flex-col items-center gap-1 ${
                    active
                      ? 'bg-[#142947] border-[#38AFFF] ring-1 ring-[#38AFFF]/70'
                      : 'bg-[#080F1A] border-white/[0.06] hover:border-white/20'
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[9px]">
                    <span style={{ color: getRarityColor(def.rarity) }} className="font-semibold">
                      {getRarityLabel(def.rarity, language)}
                    </span>
                    {active && <Check className="w-3 h-3 text-[#38AFFF]" />}
                  </div>
                  <div className="relative w-12 h-12 rounded-lg overflow-hidden">
                    <GiftBackdrop
                      bgStart={bd.bgStart}
                      bgEnd={bd.bgEnd}
                      pattern={bd.pattern}
                      className="opacity-90"
                    />
                    <CreatureThumb3D creature={def} className="relative z-10 w-full h-full" />
                  </div>
                  <div className="text-[10px] font-semibold text-white truncate w-full">
                    {isRu && def.nameRu ? def.nameRu : def.name}
                  </div>
                  <UsdtTag
                    amount={formatUsdt(def.estimatedValueUsdt)}
                    iconSize={9}
                    className="text-[10px] text-[#75C9FF]"
                  />
                </button>
              );
            })}
          </div>
        </section>

        <section
          className={`rounded-3xl bg-[#0D1624] border border-white/[0.07] p-3.5 sm:p-4 space-y-2.5 ${
            mobilePane === 'target' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-white">
                {isRu ? '2. Цель апгрейда' : '2. Target gift'}
              </div>
              <div className="text-[10px] text-[#7E94B8]">
                {isRu
                  ? 'Фигурки дороже вашей текущей ставки'
                  : 'Figurines more valuable than your current stake'}
              </div>
            </div>
          </div>

          {upgradeTargets.length === 0 ? (
            <div className="rounded-2xl bg-[#080F1A] p-6 text-center text-xs text-[#7E94B8]">
              {isRu
                ? 'Уменьшите количество выбранных фигурок, чтобы открыть цели дороже.'
                : 'Reduce your selected stake to unlock higher target figurines.'}
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 gap-2 max-h-[280px] overflow-y-auto pr-0.5">
              {upgradeTargets.map((cr) => {
                const active = targetCreature?.id === cr.id;
                const bd = getCreatureBackdrop(cr);
                const multText =
                  totalStakeUsdt > 0
                    ? `${(cr.estimatedValueUsdt / totalStakeUsdt).toFixed(1)}x`
                    : '';
                return (
                  <button
                    key={cr.id}
                    type="button"
                    disabled={spinning}
                    onClick={() => setTargetCreatureId(cr.id)}
                    className={`rounded-xl p-2 text-center border transition-all cursor-pointer flex flex-col items-center gap-1 ${
                      active
                        ? 'bg-[#102E24] border-emerald-400 ring-1 ring-emerald-400/70'
                        : 'bg-[#080F1A] border-white/[0.06] hover:border-white/20'
                    }`}
                  >
                    <div className="w-full flex items-center justify-between text-[9px]">
                      <span style={{ color: getRarityColor(cr.rarity) }} className="font-semibold">
                        {getRarityLabel(cr.rarity, language)}
                      </span>
                      {active ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : multText ? (
                        <span className="font-mono-tabular text-emerald-400/80">{multText}</span>
                      ) : null}
                    </div>
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden">
                      <GiftBackdrop
                        bgStart={bd.bgStart}
                        bgEnd={bd.bgEnd}
                        pattern={bd.pattern}
                        className="opacity-90"
                      />
                      <CreatureThumb3D creature={cr} className="relative z-10 w-full h-full" />
                    </div>
                    <div className="text-[10px] font-semibold text-white truncate w-full">
                      {isRu && cr.nameRu ? cr.nameRu : cr.name}
                    </div>
                    <UsdtTag
                      amount={formatUsdt(cr.estimatedValueUsdt)}
                      iconSize={9}
                      className="text-[10px] text-emerald-300"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
