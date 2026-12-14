import React, { useMemo, useState } from 'react';
import { Gamepad2, Play, Volume2, VolumeX, X } from 'lucide-react';
import {
  AppLanguage,
  CreatureDefinition,
  OwnedCreature,
  RARITIES,
  Rarity,
} from '../types/incubator';
import { formatUsdt, getRarityColor } from '../services/storage';
import { getRarityLabel, useCopy } from '../services/i18n';
import { CreatureThumb3D } from './CollectibleThumb';
import { Creature3DCanvas } from './Creature3DCanvas';
import { GiftBackdrop, getOwnedCreatureBackdrop } from './GiftBackdrop';
import { GiftTraitsRow } from './GiftTraitsRow';
import { UsdtIcon, UsdtTag } from './UsdtBadge';
import { playCreatureSound } from '../services/sound';
import { TabInfoButton } from './TabInfoModal';

interface CollectionViewProps {
  collection: OwnedCreature[];
  creaturesCatalog: CreatureDefinition[];
  soundEnabled: boolean;
  language: AppLanguage;
  onToggleSound: () => void;
  onSellCreature: (instanceId: string) => void;
  onGoToStore: () => void;
  onGoToGames: () => void;
}

export const CollectionView: React.FC<CollectionViewProps> = ({
  collection,
  creaturesCatalog,
  soundEnabled,
  language,
  onToggleSound,
  onSellCreature,
  onGoToStore,
  onGoToGames,
}) => {
  const copy = useCopy(language).collection;
  const [rarityFilter, setRarityFilter] = useState<'All' | Rarity>('All');
  const [selectedOwned, setSelectedOwned] = useState<OwnedCreature | null>(null);
  const [specialTrigger, setSpecialTrigger] = useState(0);
  const [confirmSell, setConfirmSell] = useState(false);

  const enriched = useMemo(() => {
    return collection
      .map((item) => {
        const def = creaturesCatalog.find((c) => c.id === item.creatureId);
        return def ? { owned: item, def } : null;
      })
      .filter((x): x is { owned: OwnedCreature; def: CreatureDefinition } => x !== null);
  }, [collection, creaturesCatalog]);

  const totalPortfolioUsdt = useMemo(
    () => enriched.reduce((sum, x) => sum + x.def.estimatedValueUsdt, 0),
    [enriched]
  );

  const filtered = useMemo(() => {
    return enriched
      .filter((item) => rarityFilter === 'All' || item.def.rarity === rarityFilter)
      .sort((a, b) => b.owned.acquiredAt - a.owned.acquiredAt);
  }, [enriched, rarityFilter]);

  const selectedPair = useMemo(() => {
    if (!selectedOwned) return null;
    const def = creaturesCatalog.find((c) => c.id === selectedOwned.creatureId);
    return def ? { owned: selectedOwned, def } : null;
  }, [selectedOwned, creaturesCatalog]);

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 pb-10 max-w-6xl mx-auto space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            {copy.title}
          </h1>
          <p className="text-xs text-[#8CA3C7] mt-0.5 flex items-center gap-1.5 flex-wrap">
            <span>
              {collection.length} {copy.collectibles}
            </span>
            <span>·</span>
            <UsdtTag
              amount={formatUsdt(totalPortfolioUsdt)}
              iconSize={12}
              className="text-white font-semibold"
            />
            <span>{copy.value}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onGoToGames}
            className="min-h-[38px] px-3.5 rounded-xl bg-[#101B2B] border border-white/[0.08] hover:border-[#38AFFF]/50 text-[#75C9FF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>{language === 'ru' ? 'Играть фигурками' : 'Play in Arena'}</span>
          </button>
          <TabInfoButton topic="vault" language={language} />
        </div>
      </div>

      {/* Rarity Filter Bar */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#101B2B] overflow-x-auto no-scrollbar w-fit max-w-full">
        {(['All', ...RARITIES] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRarityFilter(r)}
            className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
              rarityFilter === r ? 'bg-[#38AFFF] text-[#04101E] font-semibold' : 'text-[#8CA3C7]'
            }`}
          >
            {r === 'All' ? copy.all : getRarityLabel(r, language)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#101B2B] p-8 text-center space-y-3">
          <div className="text-sm text-[#8CA3C7]">
            {collection.length === 0 ? copy.emptyVault : copy.noRarity}
          </div>
          {collection.length === 0 && (
            <button
              type="button"
              onClick={onGoToStore}
              className="px-6 py-2.5 rounded-xl bg-[#38AFFF] text-[#04101E] font-display font-bold text-xs cursor-pointer"
            >
              {copy.openStore}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {filtered.map(({ owned, def }) => {
            const backdrop = getOwnedCreatureBackdrop(def, owned);
            return (
              <button
                key={owned.instanceId}
                type="button"
                onClick={() => {
                  setConfirmSell(false);
                  setSelectedOwned(owned);
                  playCreatureSound(def, soundEnabled, language);
                }}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.1] hover:border-[#38AFFF]/60 p-3 sm:p-4 text-left transition-all cursor-pointer flex flex-col justify-between min-h-[196px]"
              >
                <GiftBackdrop
                  bgStart={backdrop.bgStart}
                  bgEnd={backdrop.bgEnd}
                  pattern={backdrop.pattern}
                  accentColor={def.accentColor}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />

                <div className="relative z-10 flex items-center justify-between text-[11px]">
                  <span
                    className="font-semibold drop-shadow"
                    style={{ color: getRarityColor(def.rarity) }}
                  >
                    {getRarityLabel(def.rarity, language)}
                  </span>
                  <span className="font-mono-tabular text-white/75">
                    #{String(owned.serialNumber).padStart(4, '0')}
                  </span>
                </div>

                <div className="relative z-10 my-2 flex items-center justify-center">
                  <CreatureThumb3D
                    creature={def}
                    className="w-24 h-24 group-hover:scale-105 transition-transform duration-200 drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
                  />
                </div>

                <div className="relative z-10 space-y-0.5">
                  <div className="font-display text-xs sm:text-sm font-semibold text-white truncate">
                    {language === 'ru' && def.nameRu ? def.nameRu : def.name}
                  </div>
                  <UsdtTag
                    amount={formatUsdt(def.estimatedValueUsdt)}
                    iconSize={12}
                    className="text-xs font-semibold text-white"
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* CREATURE DETAIL MODAL */}
      {selectedPair && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#0B1525] border border-white/10 shadow-2xl">
            {(() => {
              const bd = getOwnedCreatureBackdrop(selectedPair.def, selectedPair.owned);
              return (
                <div className="relative overflow-hidden p-5 flex flex-col items-center">
                  <GiftBackdrop
                    bgStart={bd.bgStart}
                    bgEnd={bd.bgEnd}
                    pattern={bd.pattern}
                    accentColor={selectedPair.def.accentColor}
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0B1525] to-transparent" />

                  <div className="relative z-10 w-full flex items-center justify-between">
                    <button
                      type="button"
                      onClick={onToggleSound}
                      className="w-9 h-9 rounded-full bg-black/45 text-white/85 hover:text-white flex items-center justify-center cursor-pointer"
                      aria-label="Toggle creature sound"
                    >
                      {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    </button>
                    <span className="font-mono-tabular text-xs text-white/85">
                      #{String(selectedPair.owned.serialNumber).padStart(4, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedOwned(null)}
                      aria-label="Close"
                      className="w-9 h-9 rounded-full bg-black/45 text-white/85 hover:text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="relative z-10">
                    <Creature3DCanvas
                      creature={selectedPair.def}
                      size={240}
                      specialTrigger={specialTrigger}
                      onTap={() => playCreatureSound(selectedPair.def, soundEnabled, language)}
                    />
                  </div>

                  <span className="relative z-10 text-[11px] text-white/75">{copy.dragRotate}</span>
                </div>
              );
            })()}

            <div className="p-5 pb-safe space-y-4">
              <div className="text-center space-y-1">
                <div
                  className="text-xs font-medium"
                  style={{ color: getRarityColor(selectedPair.def.rarity) }}
                >
                  {getRarityLabel(selectedPair.def.rarity, language)} · {selectedPair.owned.eggName}
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  {language === 'ru' && selectedPair.def.nameRu
                    ? selectedPair.def.nameRu
                    : selectedPair.def.name}
                </h2>
                <p className="text-xs text-[#9EB5D8]">
                  {language === 'ru' && selectedPair.def.descriptionRu
                    ? selectedPair.def.descriptionRu
                    : selectedPair.def.description}
                </p>
              </div>

              <GiftTraitsRow creature={selectedPair.def} owned={selectedPair.owned} language={language} />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSpecialTrigger((n) => n + 1);
                    playCreatureSound(selectedPair.def, soundEnabled, language);
                  }}
                  className="flex-1 min-h-[42px] rounded-xl bg-[#15253E] hover:bg-[#1B3050] text-[#75C9FF] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  {copy.animate}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOwned(null);
                    onGoToGames();
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-[#38AFFF]/15 hover:bg-[#38AFFF]/25 text-[#75C9FF] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>{language === 'ru' ? 'В игры' : 'Arena'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => playCreatureSound(selectedPair.def, soundEnabled, language)}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#15253E] hover:bg-[#1B3050] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              {!confirmSell ? (
                <button
                  type="button"
                  onClick={() => setConfirmSell(true)}
                  className="w-full min-h-[48px] rounded-2xl bg-[#19283F] hover:bg-[#233757] text-white font-display font-semibold text-sm cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <span>{copy.sellFor}</span>
                  <UsdtTag amount={formatUsdt(selectedPair.def.estimatedValueUsdt)} iconSize={14} />
                </button>
              ) : (
                <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-3 space-y-2.5">
                  <div className="text-xs text-red-200 flex items-center justify-center gap-1">
                    <span>{copy.sellFor}</span>
                    <UsdtIcon size={12} />
                    <span className="font-mono-tabular font-bold">
                      {formatUsdt(selectedPair.def.estimatedValueUsdt)} USDT
                    </span>
                    <span>?</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmSell(false)}
                      className="flex-1 h-10 rounded-xl bg-[#132033] text-xs text-white cursor-pointer"
                    >
                      {copy.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSellCreature(selectedPair.owned.instanceId);
                        setSelectedOwned(null);
                        setConfirmSell(false);
                      }}
                      className="flex-1 h-10 rounded-xl bg-red-500 hover:bg-red-400 text-white font-semibold text-xs cursor-pointer"
                    >
                      {copy.confirmSale}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
