import React, { useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { AppLanguage, CreatureDefinition, OwnedCreature } from '../../types/incubator';
import {
  formatUsdt,
  getCreatureFusionOutcomes,
  getRarityColor,
} from '../../services/storage';
import { getRarityLabel, useCopy } from '../../services/i18n';
import { CreatureThumb3D } from '../CollectibleThumb';
import { Fusion3DCanvas, FusionPhase } from '../Fusion3DCanvas';
import { GiftBackdrop, getCreatureBackdrop, getOwnedCreatureBackdrop } from '../GiftBackdrop';
import { UsdtTag } from '../UsdtBadge';
import { playCreatureSound, playFusionSoundStage } from '../../services/sound';

interface CreatureFusionGameProps {
  collection: OwnedCreature[];
  creaturesCatalog: CreatureDefinition[];
  language: AppLanguage;
  soundEnabled: boolean;
  onFuseCreatures: (
    instanceIdA: string,
    instanceIdB: string
  ) => { ok: boolean; error?: string; resultCreature?: CreatureDefinition; serialNumber?: number };
  onGoToStore: () => void;
}

export const CreatureFusionGame: React.FC<CreatureFusionGameProps> = ({
  collection,
  creaturesCatalog,
  language,
  soundEnabled,
  onFuseCreatures,
  onGoToStore,
}) => {
  const copy = useCopy(language).collection;
  const [slotAId, setSlotAId] = useState<string | null>(null);
  const [slotBId, setSlotBId] = useState<string | null>(null);
  const [fusionPhase, setFusionPhase] = useState<FusionPhase | null>(null);
  const [fusionPair, setFusionPair] = useState<{
    creatureA: CreatureDefinition;
    creatureB: CreatureDefinition;
    result: CreatureDefinition;
    serialNumber: number;
  } | null>(null);
  const [fusionError, setFusionError] = useState<string | null>(null);

  const enriched = useMemo(() => {
    return collection
      .map((item) => {
        const def = creaturesCatalog.find((c) => c.id === item.creatureId);
        return def ? { owned: item, def } : null;
      })
      .filter((x): x is { owned: OwnedCreature; def: CreatureDefinition } => x !== null);
  }, [collection, creaturesCatalog]);

  const itemA = useMemo(
    () => enriched.find((x) => x.owned.instanceId === slotAId) || enriched[0] || null,
    [enriched, slotAId]
  );
  const itemB = useMemo(() => {
    const found = enriched.find(
      (x) => x.owned.instanceId === slotBId && x.owned.instanceId !== itemA?.owned.instanceId
    );
    if (found) return found;
    return enriched.find((x) => x.owned.instanceId !== itemA?.owned.instanceId) || null;
  }, [enriched, slotBId, itemA]);

  const previewOutcomes = useMemo(() => {
    if (!itemA || !itemB) return [];
    return getCreatureFusionOutcomes(itemA.def, itemB.def, creaturesCatalog)
      .map((out) => {
        const creature = creaturesCatalog.find((c) => c.id === out.creatureId);
        return creature ? { creature, probability: out.probability } : null;
      })
      .filter((x): x is { creature: CreatureDefinition; probability: number } => x !== null);
  }, [itemA, itemB, creaturesCatalog]);

  const handlePickForSlot = (instanceId: string) => {
    if (fusionPhase && fusionPhase !== 'materialize') return;
    setFusionError(null);
    if (itemA?.owned.instanceId === instanceId) return;
    if (itemB?.owned.instanceId === instanceId) {
      setSlotAId(instanceId);
      if (itemA) setSlotBId(itemA.owned.instanceId);
      return;
    }
    if (!slotAId) {
      setSlotAId(instanceId);
    } else {
      setSlotBId(instanceId);
    }
  };

  const resetFusionCinema = () => {
    setFusionPhase(null);
    setFusionPair(null);
    setSlotAId(null);
    setSlotBId(null);
  };

  const handleStartFusion = () => {
    if (!itemA || !itemB) {
      setFusionError(
        language === 'ru'
          ? 'Выберите две разные фигурки из инвентаря.'
          : 'Select 2 distinct figurines from your Vault.'
      );
      return;
    }
    setFusionError(null);
    const res = onFuseCreatures(itemA.owned.instanceId, itemB.owned.instanceId);
    if (!res.ok || !res.resultCreature) {
      setFusionError(
        res.error ||
          (language === 'ru'
            ? 'Не удалось скрестить эти фигурки.'
            : 'Unable to fuse these figurines.')
      );
      return;
    }

    const resultCreature = res.resultCreature;
    const serialNumber = res.serialNumber ?? 1;

    setFusionPair({
      creatureA: itemA.def,
      creatureB: itemB.def,
      result: resultCreature,
      serialNumber,
    });
    setFusionPhase('orbit');
    playFusionSoundStage('orbit', soundEnabled);

    window.setTimeout(() => {
      setFusionPhase('spiral');
      playFusionSoundStage('spiral', soundEnabled);
    }, 1050);

    window.setTimeout(() => {
      setFusionPhase('flash');
      playFusionSoundStage('flash', soundEnabled);
    }, 2150);

    window.setTimeout(() => {
      setFusionPhase('materialize');
      playFusionSoundStage('materialize', soundEnabled);
      playCreatureSound(resultCreature, soundEnabled, language);
    }, 2680);
  };

  if (fusionPair && fusionPhase) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-white/10 p-6 flex flex-col items-center text-center space-y-4">
        {fusionPhase === 'materialize' ? (
          <GiftBackdrop
            {...getCreatureBackdrop(fusionPair.result)}
            accentColor={fusionPair.result.accentColor}
          />
        ) : (
          <div className="pointer-events-none absolute inset-0 bg-[#0B1525]" />
        )}

        <div className="relative z-10 text-xs font-semibold uppercase tracking-[0.18em] text-[#75C9FF]">
          {fusionPhase === 'orbit' &&
            (language === 'ru' ? 'Синхронизация энергий...' : 'Aligning Essences...')}
          {fusionPhase === 'spiral' &&
            (language === 'ru' ? 'Слияние черт и силы...' : 'Fusing Traits & Energy...')}
          {fusionPhase === 'flash' &&
            (language === 'ru' ? 'Синтез новой фигурки...' : 'Synthesizing New Figurine...')}
          {fusionPhase === 'materialize' &&
            (language === 'ru'
              ? `${getRarityLabel(fusionPair.result.rarity, language)} · Слияние завершено`
              : `${fusionPair.result.rarity} Fusion Complete`)}
        </div>

        <div className="relative z-10 flex items-center justify-center">
          <Fusion3DCanvas
            creatureA={fusionPair.creatureA}
            creatureB={fusionPair.creatureB}
            resultCreature={fusionPair.result}
            phase={fusionPhase}
            size={260}
          />
        </div>

        {fusionPhase === 'materialize' && (
          <div className="relative z-10 w-full max-w-sm space-y-3">
            <div className="space-y-1">
              <div className="text-xs font-mono-tabular text-white/80">
                <span style={{ color: getRarityColor(fusionPair.result.rarity) }} className="font-semibold">
                  {getRarityLabel(fusionPair.result.rarity, language)}
                </span>{' '}
                · #{String(fusionPair.serialNumber).padStart(4, '0')}
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                {language === 'ru' && fusionPair.result.nameRu
                  ? fusionPair.result.nameRu
                  : fusionPair.result.name}
              </h2>
              <div className="flex justify-center">
                <UsdtTag
                  amount={formatUsdt(fusionPair.result.estimatedValueUsdt)}
                  iconSize={14}
                  className="text-sm font-bold text-white"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={resetFusionCinema}
              className="w-full min-h-[46px] rounded-2xl bg-[#38AFFF] hover:bg-[#58BDFF] text-[#04101E] font-display font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{copy.fuseMore}</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  if (enriched.length < 2) {
    return (
      <div className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-8 text-center space-y-3">
        <div className="font-display text-base font-semibold text-white">{copy.needTwo}</div>
        <p className="text-xs text-[#8CA3C7] max-w-md mx-auto">{copy.needTwoDesc}</p>
        <button
          type="button"
          onClick={onGoToStore}
          className="min-h-[44px] px-6 rounded-xl bg-[#38AFFF] text-[#04101E] font-display font-bold text-xs cursor-pointer"
        >
          {copy.openStore}
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      <div className="lg:col-span-2 rounded-3xl bg-[#0D1624] border border-white/[0.07] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-white">{copy.creatureFusion}</h2>
          <span className="text-[11px] text-[#8CA3C7]">{copy.noExtraFee}</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            { label: language === 'ru' ? 'Слот A' : 'Slot A', pair: itemA },
            { label: language === 'ru' ? 'Слот B' : 'Slot B', pair: itemB },
          ].map(({ label, pair }) => {
            const bd = pair ? getOwnedCreatureBackdrop(pair.def, pair.owned) : null;
            return (
              <div
                key={label}
                className="relative overflow-hidden rounded-2xl border border-white/10 p-3 flex flex-col items-center text-center min-h-[146px] justify-between"
              >
                {bd && pair ? (
                  <GiftBackdrop
                    bgStart={bd.bgStart}
                    bgEnd={bd.bgEnd}
                    pattern={bd.pattern}
                    accentColor={pair.def.accentColor}
                  />
                ) : (
                  <div className="pointer-events-none absolute inset-0 bg-[#080F1A]" />
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/70 to-transparent" />

                <div className="relative z-10 w-full flex items-center justify-between text-[10px] text-white/80">
                  <span className="font-semibold">{label}</span>
                  {pair && (
                    <span className="font-mono-tabular">
                      #{String(pair.owned.serialNumber).padStart(4, '0')}
                    </span>
                  )}
                </div>

                {pair ? (
                  <>
                    <CreatureThumb3D creature={pair.def} className="relative z-10 w-16 h-16 my-1" />
                    <div className="relative z-10 w-full">
                      <div className="text-[11px] font-semibold text-white truncate">
                        {language === 'ru' && pair.def.nameRu ? pair.def.nameRu : pair.def.name}
                      </div>
                      <UsdtTag
                        amount={formatUsdt(pair.def.estimatedValueUsdt)}
                        iconSize={10}
                        className="text-[10px] text-white justify-center"
                      />
                    </div>
                  </>
                ) : (
                  <div className="relative z-10 text-[11px] text-[#7E94B8] my-auto">
                    {language === 'ru' ? 'Выберите фигурку' : 'Select figurine'}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {itemA && itemB && (
          <div className="rounded-2xl bg-[#080F1A] px-3.5 py-2.5 flex items-center justify-between text-xs">
            <span className="text-[#8CA3C7]">{copy.combinedValue}</span>
            <UsdtTag
              amount={formatUsdt(itemA.def.estimatedValueUsdt + itemB.def.estimatedValueUsdt)}
              iconSize={12}
              className="text-white font-bold"
            />
          </div>
        )}

        {previewOutcomes.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-white">{copy.possibleOutcomes}</div>
            <div className="space-y-2">
              {previewOutcomes.map(({ creature, probability }) => {
                const bd = getCreatureBackdrop(creature);
                return (
                  <div
                    key={creature.id}
                    className="relative overflow-hidden rounded-2xl border border-white/[0.08] px-3 py-2 flex items-center justify-between gap-2.5"
                  >
                    <GiftBackdrop
                      bgStart={bd.bgStart}
                      bgEnd={bd.bgEnd}
                      pattern={bd.pattern}
                      accentColor={creature.accentColor}
                      className="opacity-70"
                    />
                    <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                      <CreatureThumb3D creature={creature} className="w-10 h-10 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          {language === 'ru' && creature.nameRu ? creature.nameRu : creature.name}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px]">
                          <span style={{ color: getRarityColor(creature.rarity) }}>
                            {getRarityLabel(creature.rarity, language)}
                          </span>
                          <span className="text-white/40">·</span>
                          <UsdtTag
                            amount={formatUsdt(creature.estimatedValueUsdt)}
                            iconSize={10}
                            className="text-white"
                          />
                        </div>
                      </div>
                    </div>
                    <span className="relative z-10 font-mono-tabular text-xs font-bold text-white shrink-0">
                      {probability}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {fusionError && (
          <div className="rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-300">{fusionError}</div>
        )}

        <button
          type="button"
          disabled={!itemA || !itemB}
          onClick={handleStartFusion}
          className={`w-full min-h-[48px] rounded-2xl font-display font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
            itemA && itemB
              ? 'bg-gradient-to-r from-[#38AFFF] to-[#63C4FF] hover:brightness-110 text-[#04101E] shadow-[0_0_24px_rgba(56,175,255,0.3)]'
              : 'bg-[#162338] text-[#6E85AA] cursor-not-allowed'
          }`}
        >
          <span>{copy.fuseTwo}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="lg:col-span-3 space-y-3">
        <div className="flex items-center justify-between text-xs text-[#8CA3C7]">
          <span>{copy.tapToAssign}</span>
          <span>
            {enriched.length} {copy.available}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {enriched.map(({ owned, def }) => {
            const isA = itemA?.owned.instanceId === owned.instanceId;
            const isB = itemB?.owned.instanceId === owned.instanceId;
            const bd = getOwnedCreatureBackdrop(def, owned);

            return (
              <button
                key={owned.instanceId}
                type="button"
                onClick={() => handlePickForSlot(owned.instanceId)}
                className={`relative overflow-hidden rounded-2xl p-3 text-left transition-all cursor-pointer flex flex-col justify-between min-h-[168px] ${
                  isA || isB
                    ? 'ring-2 ring-[#38AFFF] shadow-[0_0_20px_rgba(56,175,255,0.28)]'
                    : 'border border-white/[0.08] hover:border-white/25'
                }`}
              >
                <GiftBackdrop
                  bgStart={bd.bgStart}
                  bgEnd={bd.bgEnd}
                  pattern={bd.pattern}
                  accentColor={def.accentColor}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent" />

                <div className="relative z-10 flex items-center justify-between text-[10px]">
                  <span
                    className={`px-1.5 py-0.5 rounded font-bold ${
                      isA
                        ? 'bg-[#38AFFF] text-[#04101E]'
                        : isB
                        ? 'bg-[#A78BFA] text-[#04101E]'
                        : 'bg-black/40 text-white/80'
                    }`}
                  >
                    {isA
                      ? language === 'ru'
                        ? 'СЛОТ A'
                        : 'SLOT A'
                      : isB
                      ? language === 'ru'
                        ? 'СЛОТ B'
                        : 'SLOT B'
                      : `#${String(owned.serialNumber).padStart(4, '0')}`}
                  </span>
                  <span style={{ color: getRarityColor(def.rarity) }} className="font-semibold">
                    {getRarityLabel(def.rarity, language)}
                  </span>
                </div>

                <div className="relative z-10 my-1 flex items-center justify-center">
                  <CreatureThumb3D creature={def} className="w-20 h-20" />
                </div>

                <div className="relative z-10">
                  <div className="text-xs font-semibold text-white truncate">
                    {language === 'ru' && def.nameRu ? def.nameRu : def.name}
                  </div>
                  <UsdtTag
                    amount={formatUsdt(def.estimatedValueUsdt)}
                    iconSize={11}
                    className="text-[11px] font-semibold text-white"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
