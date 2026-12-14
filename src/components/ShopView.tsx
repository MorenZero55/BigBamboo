import React, { useMemo, useState } from 'react';
import { Check, Clock, Play, ShoppingBag, Tag, Volume2, X } from 'lucide-react';
import {
  AppLanguage,
  CreatureDefinition,
  EggDefinition,
  PremiumTierConfig,
} from '../types/incubator';
import {
  formatHumanDuration,
  formatUsdt,
  getEggCreaturePoolWithPercents,
  getRarityColor,
  getRarityLabelClass,
} from '../services/storage';
import { getRarityLabel, useCopy } from '../services/i18n';
import { EggThumb3D, CreatureThumb3D } from './CollectibleThumb';
import { Egg3DCanvas } from './Egg3DCanvas';
import { Creature3DCanvas } from './Creature3DCanvas';
import { GiftBackdrop, getCreatureBackdrop, getEggBackdrop } from './GiftBackdrop';
import { GiftTraitsRow } from './GiftTraitsRow';
import { UsdtIcon, UsdtTag } from './UsdtBadge';
import { playCreatureSound } from '../services/sound';
import { TabInfoButton } from './TabInfoModal';

interface ShopViewProps {
  eggsCatalog: EggDefinition[];
  creaturesCatalog: CreatureDefinition[];
  balanceUsdt: number;
  activeEggCount: number;
  tierConfig: PremiumTierConfig;
  lastPurchaseAt: number;
  dailySpendTotalUsdt: number;
  activeDiscountPct: number;
  soundEnabled: boolean;
  language: AppLanguage;
  initialEggId?: string | null;
  onClearInitialEgg?: () => void;
  onBuyEgg: (egg: EggDefinition) => { ok: boolean; error?: string };
  onOpenWallet: (mode: 'deposit' | 'withdraw') => void;
}

export const ShopView: React.FC<ShopViewProps> = ({
  eggsCatalog,
  creaturesCatalog,
  balanceUsdt,
  activeEggCount,
  tierConfig,
  lastPurchaseAt,
  activeDiscountPct,
  soundEnabled,
  language,
  initialEggId,
  onClearInitialEgg,
  onBuyEgg,
  onOpenWallet,
}) => {
  const copy = useCopy(language).shop;
  const [detailEgg, setDetailEgg] = useState<EggDefinition | null>(() =>
    initialEggId ? eggsCatalog.find((e) => e.id === initialEggId) || null : null
  );
  const [inspectCreature, setInspectCreature] = useState<CreatureDefinition | null>(null);
  const [specialTrigger, setSpecialTrigger] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'ok'; text: string } | null>(null);
  const [justBoughtEggId, setJustBoughtEggId] = useState<string | null>(null);

  const getDiscountedPrice = (egg: EggDefinition) => {
    const base = Number(egg.priceUsdt || 0);
    if (activeDiscountPct <= 0) return base;
    return Number((base * (1 - activeDiscountPct / 100)).toFixed(2));
  };

  // Purely 10 items sorted ascending by price — zero category filters
  const sortedEggs = useMemo(
    () => [...eggsCatalog].sort((a, b) => a.priceUsdt - b.priceUsdt),
    [eggsCatalog]
  );

  const poolCreatures = useMemo(() => {
    if (!detailEgg) return [];
    return getEggCreaturePoolWithPercents(detailEgg, creaturesCatalog);
  }, [detailEgg, creaturesCatalog]);

  const handleCloseDetail = () => {
    setDetailEgg(null);
    setFeedback(null);
    onClearInitialEgg?.();
  };

  const handleAttemptBuy = (egg: EggDefinition) => {
    const res = onBuyEgg(egg);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error || copy.unableAcquire });
      return;
    }
    setJustBoughtEggId(egg.id);
    window.setTimeout(() => {
      setJustBoughtEggId((curr) => (curr === egg.id ? null : curr));
    }, 1500);
    setFeedback({
      type: 'ok',
      text: `${language === 'ru' && egg.nameRu ? egg.nameRu : egg.name} ${copy.addedToIncubator}`,
    });
  };

  const slotsFull =
    tierConfig.maxActiveEggs !== null && activeEggCount >= tierConfig.maxActiveEggs;

  const cooldownRemainingSec = Math.max(
    0,
    Math.ceil((lastPurchaseAt + tierConfig.purchaseCooldownSec * 1000 - Date.now()) / 1000)
  );

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 pb-10 max-w-6xl mx-auto space-y-5">
      {/* Clean Header without filters */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            {copy.title}
          </h1>
          <p className="text-xs text-[#8CA3C7]">
            {copy.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeDiscountPct > 0 && (
            <div className="text-xs text-[#C4B5FD] font-semibold inline-flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              <span>-{activeDiscountPct}%</span>
            </div>
          )}
          <TabInfoButton topic="shop" language={language} />
        </div>
      </div>

      {feedback && !detailEgg && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs flex items-center justify-between gap-3 border ${
            feedback.type === 'error'
              ? 'bg-red-500/10 border-red-500/25 text-red-300'
              : 'bg-[#38AFFF]/12 border-[#38AFFF]/30 text-[#75C9FF]'
          }`}
        >
          <span>{feedback.text}</span>
          {feedback.type === 'error' &&
          (feedback.text.toLowerCase().includes('insufficient') ||
            feedback.text.toLowerCase().includes('недостаточно')) ? (
            <button
              type="button"
              onClick={() => onOpenWallet('deposit')}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-[#38AFFF] text-[#04101E] font-semibold cursor-pointer"
            >
              {copy.addUsdt}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss"
              className="shrink-0 text-white/60 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* 10 Telegram-Gift Styled Cards Ordered Ascending by Price */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {sortedEggs.map((egg) => {
          const finalPrice = getDiscountedPrice(egg);
          const rarityColor = getRarityColor(egg.rarity);
          const canAfford = balanceUsdt >= finalPrice;
          const justBought = justBoughtEggId === egg.id;
          const buyDisabled = slotsFull || cooldownRemainingSec > 0;
          const eggBd = getEggBackdrop(egg);

          return (
            <div
              key={egg.id}
              className="group relative overflow-hidden rounded-2xl p-3 sm:p-3.5 text-left border border-white/[0.1] hover:border-[#38AFFF]/50 transition-all flex flex-col justify-between gap-2.5"
            >
              <GiftBackdrop
                bgStart={eggBd.bgStart}
                bgEnd={eggBd.bgEnd}
                pattern={eggBd.pattern}
                accentColor={egg.visual.accentColor}
              />
              {/* Seamless top & bottom contrast scrims + top rarity spectrum bar */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] z-10"
                style={{
                  background: `linear-gradient(90deg, ${rarityColor}, ${rarityColor}33 78%, transparent)`,
                }}
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/55 via-black/20 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />

              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setDetailEgg(egg);
                }}
                className="relative z-10 w-full text-left cursor-pointer flex flex-col"
              >
                <div className="flex items-center justify-between gap-1.5 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1 font-display text-[11.5px] font-bold tracking-wide whitespace-nowrap shrink-0 ${getRarityLabelClass(
                      egg.rarity
                    )}`}
                    style={{
                      textShadow: `0 1px 6px rgba(0,0,0,0.85), 0 0 12px ${rarityColor}66`,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="text-[9px] leading-none"
                      style={{ color: rarityColor }}
                    >
                      ◆
                    </span>
                    <span className="border-b pb-[1px]" style={{ borderColor: `${rarityColor}88` }}>
                      {getRarityLabel(egg.rarity, language)}
                    </span>
                  </span>
                  <span className="font-mono-tabular text-[#DCE9FC] inline-flex items-center gap-1 shrink-0 drop-shadow">
                    <Clock className="w-3 h-3" />
                    {formatHumanDuration(egg.incubationSeconds)}
                  </span>
                </div>

                <div className="my-2 flex items-center justify-center">
                  <EggThumb3D
                    visual={egg.visual}
                    alt={language === 'ru' && egg.nameRu ? egg.nameRu : egg.name}
                    className="w-24 h-24 sm:w-28 sm:h-28 group-hover:scale-105 transition-transform duration-200"
                  />
                </div>

                <div className="space-y-1">
                  <div className="font-display text-xs sm:text-sm font-semibold text-white truncate">
                    {language === 'ru' && egg.nameRu ? egg.nameRu : egg.name}
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <UsdtTag
                      amount={formatUsdt(finalPrice)}
                      iconSize={12}
                      className="text-xs sm:text-sm font-bold text-white"
                    />
                    {activeDiscountPct > 0 && (
                      <span className="font-mono-tabular text-[10px] text-[#7E94B8] line-through">
                        {formatUsdt(egg.priceUsdt)}
                      </span>
                    )}
                  </div>
                </div>
              </button>

              <button
                type="button"
                disabled={buyDisabled}
                onClick={() => {
                  if (!canAfford) {
                    onOpenWallet('deposit');
                    return;
                  }
                  handleAttemptBuy(egg);
                }}
                className={`relative z-10 w-full min-h-[38px] rounded-xl font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  justBought
                    ? 'bg-emerald-500 text-[#04101E]'
                    : buyDisabled
                    ? 'bg-[#162338] text-[#6E85AA] cursor-not-allowed'
                    : canAfford
                    ? 'bg-[#38AFFF] hover:bg-[#58BDFF] text-[#04101E]'
                    : 'bg-[#162742] hover:bg-[#1E3356] text-[#75C9FF]'
                }`}
              >
                {justBought ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{copy.added}</span>
                  </>
                ) : slotsFull ? (
                  <span>{copy.slotsFull}</span>
                ) : cooldownRemainingSec > 0 ? (
                  <span>{cooldownRemainingSec}s</span>
                ) : canAfford ? (
                  <>
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{copy.buy}</span>
                  </>
                ) : (
                  <>
                    <UsdtIcon size={12} />
                    <span>{copy.topUp}</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Egg Detail Modal */}
      {detailEgg && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#0B1525] border border-white/10 shadow-2xl">
            {(() => {
              const detailBd = getEggBackdrop(detailEgg);
              return (
                <div className="relative overflow-hidden p-5 sm:p-6 flex flex-col items-center">
                  <GiftBackdrop
                    bgStart={detailBd.bgStart}
                    bgEnd={detailBd.bgEnd}
                    pattern={detailBd.pattern}
                    accentColor={detailEgg.visual.accentColor}
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0B1525] to-transparent" />
                  <button
                    type="button"
                    onClick={handleCloseDetail}
                    aria-label="Close"
                    className="relative z-10 self-end -mb-7 w-9 h-9 rounded-full bg-black/45 text-white/80 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <div className="relative z-10 flex items-center gap-2 mb-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 font-display text-xs sm:text-[13px] font-bold tracking-wide whitespace-nowrap ${getRarityLabelClass(
                        detailEgg.rarity
                      )}`}
                      style={{
                        textShadow: `0 1px 8px rgba(0,0,0,0.9), 0 0 14px ${getRarityColor(
                          detailEgg.rarity
                        )}75`,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="text-[10px]"
                        style={{ color: getRarityColor(detailEgg.rarity) }}
                      >
                        ◆
                      </span>
                      <span
                        className="border-b-2 pb-0.5"
                        style={{ borderColor: getRarityColor(detailEgg.rarity) }}
                      >
                        {getRarityLabel(detailEgg.rarity, language)}
                      </span>
                    </span>
                    <span className="text-white/40" aria-hidden="true">·</span>
                    <span className="text-xs font-mono-tabular text-[#DCE9FC] font-medium">
                      {formatHumanDuration(detailEgg.incubationSeconds)}
                    </span>
                  </div>
                  <h2 className="relative z-10 font-display text-xl sm:text-2xl font-bold text-white text-center">
                    {language === 'ru' && detailEgg.nameRu ? detailEgg.nameRu : detailEgg.name}
                  </h2>

                  <div className="relative z-10">
                    <Egg3DCanvas visual={detailEgg.visual} size={230} interactive />
                  </div>

                  <p className="relative z-10 text-xs sm:text-sm text-[#BFD3F2] text-center max-w-md">
                    {language === 'ru' && detailEgg.descriptionRu ? detailEgg.descriptionRu : detailEgg.description}
                  </p>
                </div>
              );
            })()}

            <div className="p-5 sm:p-6 pb-safe space-y-5">
              {/* Price / Timer / Balance */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl bg-[#101B2B] p-3">
                  <div className="text-[11px] text-[#7E94B8]">{copy.price}</div>
                  <div className="mt-0.5 flex justify-center">
                    <UsdtTag
                      amount={formatUsdt(getDiscountedPrice(detailEgg))}
                      iconSize={12}
                      className="text-sm font-bold text-white"
                    />
                  </div>
                </div>
                <div className="rounded-2xl bg-[#101B2B] p-3">
                  <div className="text-[11px] text-[#7E94B8]">{copy.timer}</div>
                  <div className="font-mono-tabular text-sm font-bold text-[#75C9FF] mt-0.5">
                    {formatHumanDuration(detailEgg.incubationSeconds)}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#101B2B] p-3">
                  <div className="text-[11px] text-[#7E94B8]">{copy.balance}</div>
                  <div className="mt-0.5 flex justify-center">
                    <UsdtTag
                      amount={formatUsdt(balanceUsdt)}
                      iconSize={12}
                      className="text-sm font-bold text-white"
                    />
                  </div>
                </div>
              </div>

              {/* 6 Possible Figurines with Telegram Gift Backdrops */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">
                    {copy.possibleCreatures} ({poolCreatures.length})
                  </span>
                  <span className="text-[#7E94B8]">{copy.tapPreview}</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {poolCreatures.map(({ creature, probability }) => {
                    const bd = getCreatureBackdrop(creature);
                    return (
                      <button
                        key={creature.id}
                        type="button"
                        onClick={() => {
                          setInspectCreature(creature);
                          playCreatureSound(creature, soundEnabled, language);
                        }}
                        className="relative overflow-hidden rounded-2xl border border-white/[0.08] hover:border-[#38AFFF]/50 p-3 text-left flex sm:flex-col items-center gap-3 sm:gap-2 transition-all cursor-pointer"
                      >
                        <GiftBackdrop
                          bgStart={bd.bgStart}
                          bgEnd={bd.bgEnd}
                          pattern={bd.pattern}
                          accentColor={creature.accentColor}
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/60 to-transparent" />
                        <CreatureThumb3D creature={creature} className="relative z-10 w-14 h-14 shrink-0" />
                        <div className="relative z-10 min-w-0 flex-1 sm:w-full sm:text-center">
                          <div className="text-xs font-semibold text-white truncate">
                            {language === 'ru' && creature.nameRu ? creature.nameRu : creature.name}
                          </div>
                          <div className="text-[11px] font-mono-tabular text-white/90 font-semibold mt-0.5 flex items-center sm:justify-center gap-1 flex-wrap">
                            <UsdtTag
                              amount={formatUsdt(creature.estimatedValueUsdt)}
                              iconSize={10}
                              className="text-[11px]"
                            />
                            <span>· {probability}%</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {feedback && (
                <div
                  className={`rounded-xl px-4 py-2.5 text-xs ${
                    feedback.type === 'error'
                      ? 'bg-red-500/15 text-red-300'
                      : 'bg-[#38AFFF]/15 text-[#75C9FF]'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <div>
                {balanceUsdt < getDiscountedPrice(detailEgg) ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleCloseDetail();
                      onOpenWallet('deposit');
                    }}
                    className="w-full min-h-[48px] rounded-2xl bg-[#182A44] hover:bg-[#1F3557] text-[#75C9FF] font-display font-semibold text-sm cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <UsdtIcon size={14} />
                    <span>{copy.depositUsdtToBuy}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={slotsFull || cooldownRemainingSec > 0}
                    onClick={() => handleAttemptBuy(detailEgg)}
                    className={`w-full min-h-[48px] rounded-2xl font-display font-bold text-sm transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      slotsFull || cooldownRemainingSec > 0
                        ? 'bg-[#162338] text-[#6E85AA] cursor-not-allowed'
                        : 'bg-[#38AFFF] hover:bg-[#58BDFF] text-[#04101E] shadow-[0_0_24px_rgba(56,175,255,0.28)]'
                    }`}
                  >
                    {slotsFull ? (
                      <span>{`${copy.slotsFull} (${activeEggCount}/${tierConfig.maxActiveEggs})`}</span>
                    ) : cooldownRemainingSec > 0 ? (
                      <span>{`${copy.wait} ${cooldownRemainingSec}s`}</span>
                    ) : (
                      <>
                        <span>{copy.buyEgg} ·</span>
                        <UsdtIcon size={14} />
                        <span>{formatUsdt(getDiscountedPrice(detailEgg))} USDT</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive 3D Creature Preview Sub-Modal with Telegram Gift Backdrop */}
      {inspectCreature && (
        <div className="fixed inset-0 z-[60] bg-black/88 flex items-center justify-center p-4">
          {(() => {
            const bd = getCreatureBackdrop(inspectCreature);
            return (
              <div className="w-full max-w-sm rounded-3xl bg-[#0C1628] border border-white/10 overflow-hidden">
                <div className="relative overflow-hidden p-5 pb-3">
                  <GiftBackdrop
                    bgStart={bd.bgStart}
                    bgEnd={bd.bgEnd}
                    pattern={bd.pattern}
                    accentColor={inspectCreature.accentColor}
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0C1628] to-transparent" />

                  <div className="relative z-10 flex items-start justify-between">
                    <div>
                      <div className="text-xs font-medium flex items-center gap-1.5 mb-1">
                        <span
                          className={`inline-flex items-center gap-1 font-display font-bold tracking-wide whitespace-nowrap ${getRarityLabelClass(
                            inspectCreature.rarity
                          )}`}
                          style={{
                            textShadow: `0 1px 6px rgba(0,0,0,0.85), 0 0 10px ${getRarityColor(
                              inspectCreature.rarity
                            )}66`,
                          }}
                        >
                          <span
                            aria-hidden="true"
                            className="text-[9px]"
                            style={{ color: getRarityColor(inspectCreature.rarity) }}
                          >
                            ◆
                          </span>
                          <span>{getRarityLabel(inspectCreature.rarity, language)}</span>
                        </span>
                        <span className="text-white/50">·</span>
                        <UsdtTag
                          amount={formatUsdt(inspectCreature.estimatedValueUsdt)}
                          iconSize={11}
                          className="text-white"
                        />
                      </div>
                      <h3 className="font-display text-xl font-bold text-white">
                        {language === 'ru' && inspectCreature.nameRu ? inspectCreature.nameRu : inspectCreature.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectCreature(null)}
                      aria-label="Close"
                      className="w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="relative z-10 flex flex-col items-center">
                    <Creature3DCanvas
                      creature={inspectCreature}
                      size={220}
                      specialTrigger={specialTrigger}
                      onTap={() => playCreatureSound(inspectCreature, soundEnabled, language)}
                    />
                    <span className="text-[11px] text-white/75">{copy.dragRotate}</span>
                  </div>
                </div>

                <div className="p-5 pt-3 space-y-3.5">
                  <GiftTraitsRow creature={inspectCreature} language={language} compact />

                  <p className="text-xs text-[#BDD1F0] text-center">
                    {language === 'ru' && inspectCreature.descriptionRu
                      ? inspectCreature.descriptionRu
                      : inspectCreature.description}
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSpecialTrigger((n) => n + 1);
                        playCreatureSound(inspectCreature, soundEnabled, language);
                      }}
                      className="flex-1 min-h-[42px] rounded-xl bg-[#162742] hover:bg-[#1E3356] text-[#75C9FF] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {copy.animate}
                    </button>
                    <button
                      type="button"
                      onClick={() => playCreatureSound(inspectCreature, soundEnabled, language)}
                      className="min-h-[42px] px-4 rounded-xl bg-[#162742] hover:bg-[#1E3356] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      {copy.sound}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};
