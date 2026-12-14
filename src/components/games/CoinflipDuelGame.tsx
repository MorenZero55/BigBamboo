import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw, Swords, Trophy } from 'lucide-react';
import { AppLanguage, CreatureDefinition, OwnedCreature } from '../../types/incubator';
import { formatUsdt, getRarityColor } from '../../services/storage';
import { getRarityLabel } from '../../services/i18n';
import { CreatureThumb3D } from '../CollectibleThumb';
import { UsdtTag } from '../UsdtBadge';
import { playCreatureSound, playLevelUpSound, playTone } from '../../services/sound';
import { hapticImpact, hapticNotification } from '../../services/telegram';
import {
  ArenaBotProfile,
  ArenaResultPayload,
  pickBotCreatureNearValue,
  pickRandomBots,
} from './arenaShared';

interface CoinflipDuelGameProps {
  collection: OwnedCreature[];
  creaturesCatalog: CreatureDefinition[];
  userName: string;
  language: AppLanguage;
  soundEnabled: boolean;
  onApplyArenaResult: (payload: ArenaResultPayload) => void;
  onGoToStore: () => void;
}

export const CoinflipDuelGame: React.FC<CoinflipDuelGameProps> = ({
  collection,
  creaturesCatalog,
  userName,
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
      .sort((a, b) => b.def.estimatedValueUsdt - a.def.estimatedValueUsdt);
  }, [collection, creaturesCatalog]);

  const [selectedId, setSelectedId] = useState<string>(
    () => enrichedCollection[0]?.owned.instanceId || ''
  );
  const [userSide, setUserSide] = useState<'ton' | 'gold'>('ton');
  const [botOpponent, setBotOpponent] = useState<ArenaBotProfile>(() => pickRandomBots(1)[0]);
  const [botCreature, setBotCreature] = useState<CreatureDefinition>(() =>
    pickBotCreatureNearValue(
      creaturesCatalog,
      enrichedCollection[0]?.def.estimatedValueUsdt || 5,
      0.35
    )
  );
  const [flipping, setFlipping] = useState(false);
  const [coinAngle, setCoinAngle] = useState(0);
  const [resultInfo, setResultInfo] = useState<{
    won: boolean;
    winningSide: 'ton' | 'gold';
    botName: string;
  } | null>(null);

  const timerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const selectedPair = useMemo(
    () =>
      enrichedCollection.find((x) => x.owned.instanceId === selectedId) ||
      enrichedCollection[0] ||
      null,
    [enrichedCollection, selectedId]
  );

  const matchBotForStake = (stakeValue: number) => {
    setBotOpponent(pickRandomBots(1)[0]);
    setBotCreature(pickBotCreatureNearValue(creaturesCatalog, stakeValue, 0.35));
    setResultInfo(null);
  };

  const userWinChancePct = useMemo(() => {
    if (!selectedPair) return 50;
    const total = selectedPair.def.estimatedValueUsdt + botCreature.estimatedValueUsdt;
    if (total <= 0) return 50;
    return Math.round((selectedPair.def.estimatedValueUsdt / total) * 100);
  }, [selectedPair, botCreature]);

  const handleStartDuel = () => {
    if (flipping || !selectedPair) return;
    setFlipping(true);
    setResultInfo(null);
    hapticImpact('medium');

    const total = selectedPair.def.estimatedValueUsdt + botCreature.estimatedValueUsdt;
    const userWins = Math.random() * total <= selectedPair.def.estimatedValueUsdt;
    const winningSide: 'ton' | 'gold' = userWins
      ? userSide
      : userSide === 'ton'
      ? 'gold'
      : 'ton';

    const base = coinAngle - (coinAngle % 360);
    const targetFaceOffset = winningSide === 'ton' ? 0 : 180;
    setCoinAngle(base + 360 * 6 + targetFaceOffset);

    [120, 320, 560, 840, 1180, 1580].forEach((ms, idx) => {
      window.setTimeout(() => {
        playTone(460 + idx * 45, 0.04, 'triangle', 0.04, soundEnabled);
      }, ms);
    });

    const ownedId = selectedPair.owned.instanceId;
    const wonCreature = botCreature;
    const oppName = botOpponent.name;

    timerRef.current = window.setTimeout(() => {
      setFlipping(false);
      setResultInfo({ won: userWins, winningSide, botName: oppName });

      if (userWins) {
        onApplyArenaResult({
          addCreatures: [{ creature: wonCreature, eggName: 'PvP Duel Win' }],
          txType: 'roulette',
          txDescription: `Won PvP Duel vs ${oppName}`,
        });
        playLevelUpSound(soundEnabled);
        playCreatureSound(wonCreature, soundEnabled, language);
        hapticNotification('success');
      } else {
        onApplyArenaResult({
          removeInstanceIds: [ownedId],
          txType: 'roulette',
          txDescription: `Lost PvP Duel vs ${oppName}`,
        });
        playTone(200, 0.25, 'sawtooth', 0.05, soundEnabled, 140);
        hapticNotification('error');
      }
    }, 2400);
  };

  if (enrichedCollection.length === 0) {
    return (
      <div className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-8 text-center space-y-3">
        <div className="font-display text-base font-semibold text-white">
          {isRu ? 'Нужна хотя бы 1 фигурка для дуэли' : 'Need at least 1 figurine for a duel'}
        </div>
        <button
          type="button"
          onClick={onGoToStore}
          className="min-h-[44px] px-6 rounded-xl bg-[#2AABEE] text-[#04101E] font-display font-bold text-xs cursor-pointer"
        >
          {isRu ? 'Открыть магазин' : 'Open Store'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-4 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs text-[#75C9FF] font-semibold inline-flex items-center gap-1.5">
            <Swords className="w-4 h-4" />
            <span>{isRu ? 'Дуэль 1 на 1 · Победитель забирает обе фигурки' : '1v1 Duel · Winner takes both'}</span>
          </div>

          <button
            type="button"
            disabled={flipping}
            onClick={() => selectedPair && matchBotForStake(selectedPair.def.estimatedValueUsdt)}
            className="min-h-[38px] px-3 rounded-xl bg-[#142236] hover:bg-[#1B2F4B] text-xs font-semibold text-[#9BB2D6] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{isRu ? 'Другой соперник' : 'New Opponent'}</span>
          </button>
        </div>

        {/* VS Arena */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          {/* Player Side */}
          <div className="rounded-2xl bg-[#080F1A] border border-white/[0.07] p-4 text-center space-y-2">
            <div className="text-[11px] font-semibold text-[#75C9FF]">
              {userName} · {userWinChancePct}%
            </div>
            {selectedPair && (
              <>
                <CreatureThumb3D creature={selectedPair.def} className="w-20 h-20 mx-auto" />
                <div className="text-xs font-semibold text-white truncate">
                  {isRu && selectedPair.def.nameRu ? selectedPair.def.nameRu : selectedPair.def.name}
                </div>
                <UsdtTag
                  amount={formatUsdt(selectedPair.def.estimatedValueUsdt)}
                  iconSize={11}
                  className="text-xs font-bold text-white justify-center"
                />
              </>
            )}
          </div>

          {/* Center Coin */}
          <div className="flex flex-col items-center justify-center gap-3 py-2">
            <div style={{ perspective: '700px' }}>
              <div
                className="relative w-24 h-24 rounded-full"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: `rotateY(${coinAngle}deg)`,
                  transition: flipping
                    ? 'transform 2.35s cubic-bezier(0.15, 0.85, 0.18, 1)'
                    : 'none',
                }}
              >
                <div
                  className="absolute inset-0 rounded-full bg-gradient-to-br from-[#38AFFF] to-[#1D63D4] border-4 border-[#9CE0FF]/70 flex items-center justify-center font-display font-bold text-lg text-white shadow-[0_0_24px_rgba(56,175,255,0.4)]"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  TON
                </div>
                <div
                  className="absolute inset-0 rounded-full bg-gradient-to-br from-[#FBBF24] to-[#B45309] border-4 border-[#FDE68A]/75 flex items-center justify-center font-display font-bold text-lg text-[#1F1203] shadow-[0_0_24px_rgba(251,191,36,0.4)]"
                  style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                >
                  GOLD
                </div>
              </div>
            </div>

            <div className="inline-flex rounded-xl bg-[#080F1A] p-1 gap-1 border border-white/[0.06]">
              <button
                type="button"
                disabled={flipping}
                onClick={() => setUserSide('ton')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  userSide === 'ton' ? 'bg-[#38AFFF] text-[#04101E]' : 'text-[#8CA3C7]'
                }`}
              >
                TON
              </button>
              <button
                type="button"
                disabled={flipping}
                onClick={() => setUserSide('gold')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  userSide === 'gold' ? 'bg-[#FBBF24] text-[#1A1002]' : 'text-[#8CA3C7]'
                }`}
              >
                GOLD
              </button>
            </div>
          </div>

          {/* Bot Side */}
          <div className="rounded-2xl bg-[#080F1A] border border-white/[0.07] p-4 text-center space-y-2">
            <div className="text-[11px] font-semibold text-[#A78BFA]">
              {botOpponent.name} · {100 - userWinChancePct}%
            </div>
            <CreatureThumb3D creature={botCreature} className="w-20 h-20 mx-auto" />
            <div className="text-xs font-semibold text-white truncate">
              {isRu && botCreature.nameRu ? botCreature.nameRu : botCreature.name}
            </div>
            <UsdtTag
              amount={formatUsdt(botCreature.estimatedValueUsdt)}
              iconSize={11}
              className="text-xs font-bold text-white justify-center"
            />
          </div>
        </div>

        {resultInfo && (
          <div
            className={`rounded-2xl p-3.5 flex items-center justify-center gap-2 text-xs font-semibold border ${
              resultInfo.won
                ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                : 'bg-red-500/10 border-red-400/25 text-red-200'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>
              {resultInfo.won
                ? isRu
                  ? `Выпала сторона ${resultInfo.winningSide.toUpperCase()} — вы забрали фигурку ${resultInfo.botName}!`
                  : `${resultInfo.winningSide.toUpperCase()} landed — you won ${resultInfo.botName}'s figurine!`
                : isRu
                ? `Выпала сторона ${resultInfo.winningSide.toUpperCase()} — победил ${resultInfo.botName}.`
                : `${resultInfo.winningSide.toUpperCase()} landed — ${resultInfo.botName} won.`}
            </span>
          </div>
        )}

        <button
          type="button"
          disabled={flipping || !selectedPair}
          onClick={handleStartDuel}
          className={`w-full min-h-[48px] rounded-2xl font-display font-bold text-sm transition-all cursor-pointer ${
            !flipping && selectedPair
              ? 'bg-[#2AABEE] hover:bg-[#46BAFA] active:scale-[0.98] text-[#04101E]'
              : 'bg-[#142236] text-[#5D7499] cursor-not-allowed'
          }`}
        >
          {flipping
            ? isRu
              ? 'Подбрасываем монету...'
              : 'Flipping Coin...'
            : isRu
            ? 'Начать дуэль'
            : 'Start Duel'}
        </button>
      </section>

      {/* Pick Figurine */}
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-4 space-y-2.5">
        <div className="text-xs font-semibold text-white">
          {isRu ? 'Выберите фигурку для дуэли' : 'Choose your figurine'}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {enrichedCollection.map(({ owned, def }) => {
            const active = selectedPair?.owned.instanceId === owned.instanceId;
            return (
              <button
                key={owned.instanceId}
                type="button"
                disabled={flipping}
                onClick={() => {
                  setSelectedId(owned.instanceId);
                  matchBotForStake(def.estimatedValueUsdt);
                }}
                className={`rounded-xl p-2.5 text-center border transition-colors cursor-pointer flex flex-col items-center gap-1 ${
                  active
                    ? 'bg-[#142947] border-[#38AFFF]'
                    : 'bg-[#080F1A] border-white/[0.06] hover:border-white/20'
                }`}
              >
                <span style={{ color: getRarityColor(def.rarity) }} className="text-[9px] font-semibold">
                  {getRarityLabel(def.rarity, language)}
                </span>
                <CreatureThumb3D creature={def} className="w-14 h-14" />
                <div className="text-[11px] font-semibold text-white truncate w-full">
                  {isRu && def.nameRu ? def.nameRu : def.name}
                </div>
                <UsdtTag
                  amount={formatUsdt(def.estimatedValueUsdt)}
                  iconSize={10}
                  className="text-[10px] text-[#75C9FF]"
                />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
