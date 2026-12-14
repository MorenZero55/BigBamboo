import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Swords, Trophy } from 'lucide-react';
import { AppLanguage, CreatureDefinition, EggDefinition } from '../../types/incubator';
import { formatUsdt, getRarityColor, rollCreatureFromEgg } from '../../services/storage';
import { getRarityLabel } from '../../services/i18n';
import { CreatureThumb3D, EggThumb3D } from '../CollectibleThumb';
import { UsdtIcon, UsdtTag } from '../UsdtBadge';
import { playCreatureSound, playLevelUpSound, playTone } from '../../services/sound';
import { hapticImpact, hapticNotification } from '../../services/telegram';
import { ArenaBotProfile, ArenaResultPayload, pickRandomBots } from './arenaShared';

interface EggBattleGameProps {
  eggsCatalog: EggDefinition[];
  creaturesCatalog: CreatureDefinition[];
  balanceUsdt: number;
  userName: string;
  language: AppLanguage;
  soundEnabled: boolean;
  onApplyArenaResult: (payload: ArenaResultPayload) => void;
}

export const EggBattleGame: React.FC<EggBattleGameProps> = ({
  eggsCatalog,
  creaturesCatalog,
  balanceUsdt,
  userName,
  language,
  soundEnabled,
  onApplyArenaResult,
}) => {
  const isRu = language === 'ru';
  const sortedEggs = useMemo(
    () => [...eggsCatalog].sort((a, b) => a.priceUsdt - b.priceUsdt),
    [eggsCatalog]
  );

  const [selectedEggId, setSelectedEggId] = useState<string>(sortedEggs[0]?.id || '');
  const [battling, setBattling] = useState(false);
  const [botOpponent, setBotOpponent] = useState<ArenaBotProfile>(() => pickRandomBots(1)[0]);
  const [outcome, setOutcome] = useState<{
    playerRoll: CreatureDefinition;
    botRoll: CreatureDefinition;
    winner: 'player' | 'bot' | 'tie';
  } | null>(null);

  const timerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const selectedEgg = useMemo(
    () => sortedEggs.find((e) => e.id === selectedEggId) || sortedEggs[0],
    [sortedEggs, selectedEggId]
  );

  const canAfford = Boolean(selectedEgg && balanceUsdt >= selectedEgg.priceUsdt);

  const handleBattle = () => {
    if (battling || !selectedEgg || !canAfford) return;

    const bot = pickRandomBots(1)[0];
    setBotOpponent(bot);
    setBattling(true);
    setOutcome(null);
    hapticImpact('medium');

    // Deduct entry immediately so double click can't double-spend
    onApplyArenaResult({
      usdtDelta: -selectedEgg.priceUsdt,
      txType: 'purchase',
      txDescription: `Egg Battle Entry: ${selectedEgg.name}`,
    });

    [150, 420, 740, 1100].forEach((ms, i) => {
      window.setTimeout(() => {
        playTone(420 + i * 70, 0.06, 'sine', 0.04, soundEnabled);
      }, ms);
    });

    const playerRoll = rollCreatureFromEgg(selectedEgg, creaturesCatalog);
    const botRoll = rollCreatureFromEgg(selectedEgg, creaturesCatalog);

    timerRef.current = window.setTimeout(() => {
      setBattling(false);
      const winner: 'player' | 'bot' | 'tie' =
        playerRoll.estimatedValueUsdt > botRoll.estimatedValueUsdt
          ? 'player'
          : playerRoll.estimatedValueUsdt < botRoll.estimatedValueUsdt
          ? 'bot'
          : 'tie';

      setOutcome({ playerRoll, botRoll, winner });

      if (winner === 'player') {
        onApplyArenaResult({
          addCreatures: [
            { creature: playerRoll, eggName: `Egg Battle (${selectedEgg.name})` },
            { creature: botRoll, eggName: `Egg Battle Won (${selectedEgg.name})` },
          ],
          txType: 'roulette',
          txDescription: `Won Egg Battle vs ${bot.handle}`,
        });
        playLevelUpSound(soundEnabled);
        playCreatureSound(playerRoll, soundEnabled, language);
        hapticNotification('success');
      } else if (winner === 'tie') {
        onApplyArenaResult({
          addCreatures: [{ creature: playerRoll, eggName: `Egg Battle (${selectedEgg.name})` }],
        });
        playTone(540, 0.16, 'triangle', 0.05, soundEnabled);
        hapticNotification('warning');
      } else {
        playTone(210, 0.24, 'sawtooth', 0.05, soundEnabled, 140);
        hapticNotification('error');
      }
    }, 1750);
  };

  if (!selectedEgg) return null;

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-4 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-semibold text-[#75C9FF] inline-flex items-center gap-1.5">
            <Swords className="w-4 h-4" />
            <span>
              {isRu
                ? 'Битва яиц · Кто выбьет дороже — забирает оба дропа'
                : 'Egg Battle · Higher drop value takes both figurines'}
            </span>
          </div>
        </div>

        {/* Battle Arena Stage */}
        <div className="grid grid-cols-2 gap-3">
          {/* Player */}
          <div className="rounded-2xl bg-[#080F1A] border border-white/[0.07] p-4 text-center space-y-2">
            <div className="text-xs font-semibold text-[#75C9FF] truncate">{userName}</div>
            {outcome ? (
              <>
                <CreatureThumb3D creature={outcome.playerRoll} className="w-20 h-20 mx-auto" />
                <div className="text-xs font-semibold text-white truncate">
                  {isRu && outcome.playerRoll.nameRu
                    ? outcome.playerRoll.nameRu
                    : outcome.playerRoll.name}
                </div>
                <div className="text-[10px]" style={{ color: getRarityColor(outcome.playerRoll.rarity) }}>
                  {getRarityLabel(outcome.playerRoll.rarity, language)}
                </div>
                <UsdtTag
                  amount={formatUsdt(outcome.playerRoll.estimatedValueUsdt)}
                  iconSize={12}
                  className="text-sm font-bold text-white justify-center"
                />
              </>
            ) : (
              <div className="py-3 flex flex-col items-center gap-2">
                <div className={battling ? 'animate-bounce' : ''}>
                  <EggThumb3D visual={selectedEgg.visual} alt={selectedEgg.name} className="w-20 h-20" />
                </div>
                <div className="text-[11px] text-[#8CA3C7]">
                  {battling
                    ? isRu
                      ? 'Открываем...'
                      : 'Opening...'
                    : isRu
                    ? 'Готов к битве'
                    : 'Ready'}
                </div>
              </div>
            )}
          </div>

          {/* Bot */}
          <div className="rounded-2xl bg-[#080F1A] border border-white/[0.07] p-4 text-center space-y-2">
            <div className="text-xs font-semibold text-[#A78BFA] truncate">{botOpponent.name}</div>
            {outcome ? (
              <>
                <CreatureThumb3D creature={outcome.botRoll} className="w-20 h-20 mx-auto" />
                <div className="text-xs font-semibold text-white truncate">
                  {isRu && outcome.botRoll.nameRu ? outcome.botRoll.nameRu : outcome.botRoll.name}
                </div>
                <div className="text-[10px]" style={{ color: getRarityColor(outcome.botRoll.rarity) }}>
                  {getRarityLabel(outcome.botRoll.rarity, language)}
                </div>
                <UsdtTag
                  amount={formatUsdt(outcome.botRoll.estimatedValueUsdt)}
                  iconSize={12}
                  className="text-sm font-bold text-white justify-center"
                />
              </>
            ) : (
              <div className="py-3 flex flex-col items-center gap-2">
                <div className={battling ? 'animate-bounce' : ''}>
                  <EggThumb3D visual={selectedEgg.visual} alt={selectedEgg.name} className="w-20 h-20" />
                </div>
                <div className="text-[11px] text-[#8CA3C7]">
                  {battling
                    ? isRu
                      ? 'Открывает...'
                      : 'Opening...'
                    : botOpponent.handle}
                </div>
              </div>
            )}
          </div>
        </div>

        {outcome && (
          <div
            className={`rounded-2xl p-3.5 flex items-center justify-center gap-2 text-xs font-semibold border ${
              outcome.winner === 'player'
                ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                : outcome.winner === 'tie'
                ? 'bg-amber-500/12 border-amber-400/30 text-amber-200'
                : 'bg-red-500/10 border-red-400/25 text-red-200'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>
              {outcome.winner === 'player'
                ? isRu
                  ? 'Победа! Вы забрали обе выпавшие фигурки в инвентарь!'
                  : 'Victory! Both hatched figurines added to your Vault!'
                : outcome.winner === 'tie'
                ? isRu
                  ? 'Ничья — вы оставили свою фигурку себе.'
                  : 'Tie — you kept your own hatched figurine.'
                : isRu
                ? `Победил ${botOpponent.name} (${formatUsdt(outcome.botRoll.estimatedValueUsdt)} vs ${formatUsdt(outcome.playerRoll.estimatedValueUsdt)} USDT).`
                : `${botOpponent.name} won (${formatUsdt(outcome.botRoll.estimatedValueUsdt)} vs ${formatUsdt(outcome.playerRoll.estimatedValueUsdt)} USDT).`}
            </span>
          </div>
        )}

        <button
          type="button"
          disabled={battling || !canAfford}
          onClick={handleBattle}
          className={`w-full min-h-[48px] rounded-2xl font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            !battling && canAfford
              ? 'bg-[#2AABEE] hover:bg-[#46BAFA] active:scale-[0.98] text-[#04101E]'
              : 'bg-[#142236] text-[#5D7499] cursor-not-allowed'
          }`}
        >
          <span>
            {battling
              ? isRu
                ? 'Идёт битва...'
                : 'Battling...'
              : !canAfford
              ? isRu
                ? 'Недостаточно USDT'
                : 'Insufficient USDT'
              : isRu
              ? 'Открыть битву за'
              : 'Battle for'}
          </span>
          {!battling && canAfford && (
            <>
              <UsdtIcon size={14} />
              <span>{formatUsdt(selectedEgg.priceUsdt)}</span>
            </>
          )}
        </button>
      </section>

      {/* Pick Egg Pack */}
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-4 space-y-2.5">
        <div className="text-xs font-semibold text-white">
          {isRu ? 'Выберите яйцо для битвы' : 'Choose Egg Pack'}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {sortedEggs.map((egg) => {
            const active = selectedEgg.id === egg.id;
            return (
              <button
                key={egg.id}
                type="button"
                disabled={battling}
                onClick={() => {
                  setSelectedEggId(egg.id);
                  setOutcome(null);
                }}
                className={`rounded-xl p-2.5 text-center border transition-colors cursor-pointer flex flex-col items-center gap-1 ${
                  active
                    ? 'bg-[#142947] border-[#38AFFF]'
                    : 'bg-[#080F1A] border-white/[0.06] hover:border-white/20'
                }`}
              >
                <EggThumb3D visual={egg.visual} alt={egg.name} className="w-12 h-12" />
                <div className="text-[11px] font-semibold text-white truncate w-full">
                  {isRu && egg.nameRu ? egg.nameRu : egg.name}
                </div>
                <UsdtTag
                  amount={formatUsdt(egg.priceUsdt)}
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
