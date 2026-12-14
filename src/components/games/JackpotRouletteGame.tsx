import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Clock, Trophy, Users } from 'lucide-react';
import { AppLanguage, CreatureDefinition, OwnedCreature } from '../../types/incubator';
import { formatUsdt, getRarityColor } from '../../services/storage';
import { getRarityLabel } from '../../services/i18n';
import { CreatureThumb3D } from '../CollectibleThumb';
import { GiftBackdrop, getOwnedCreatureBackdrop } from '../GiftBackdrop';
import { UsdtTag } from '../UsdtBadge';
import { playCreatureSound, playLevelUpSound, playTone } from '../../services/sound';
import { hapticImpact, hapticNotification } from '../../services/telegram';
import {
  ArenaBotProfile,
  ArenaResultPayload,
  pickBotCreatureNearValue,
  pickRandomBots,
} from './arenaShared';

interface JackpotRouletteGameProps {
  collection: OwnedCreature[];
  creaturesCatalog: CreatureDefinition[];
  userName: string;
  userHandle: string;
  language: AppLanguage;
  soundEnabled: boolean;
  onApplyArenaResult: (payload: ArenaResultPayload) => void;
  onGoToStore: () => void;
}

interface BotBet {
  bot: ArenaBotProfile;
  creature: CreatureDefinition;
}

interface TapeItem {
  id: string;
  name: string;
  initial: string;
  color: string;
  isUser: boolean;
}

interface Participant {
  id: string;
  name: string;
  handle: string;
  color: string;
  isUser: boolean;
  stakeUsdt: number;
  creatures: CreatureDefinition[];
}

const TAPE_SLOTS = 72;
const WIN_INDEX = 58;
const CELL_WIDTH = 74;
const ROUND_DURATION_MS = 10_000;
const RESULT_DURATION_MS = 2_800;
const MAX_USER_STAKE_ITEMS = 5;

function createBotBets(
  catalog: CreatureDefinition[],
  count: number,
  referenceStakeUsdt?: number
): BotBet[] {
  const bots = pickRandomBots(count);
  return bots.map((bot, idx) => {
    const target =
      referenceStakeUsdt && referenceStakeUsdt > 0
        ? referenceStakeUsdt * (0.65 + idx * 0.35)
        : [3.5, 7.5, 14, 22][idx] || 6;
    return {
      bot,
      creature: pickBotCreatureNearValue(catalog, target, 0.6),
    };
  });
}

export const JackpotRouletteGame: React.FC<JackpotRouletteGameProps> = ({
  collection,
  creaturesCatalog,
  userName,
  userHandle,
  language,
  soundEnabled,
  onApplyArenaResult,
  onGoToStore,
}) => {
  const isRu = language === 'ru';
  const [roundNumber, setRoundNumber] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [botBets, setBotBets] = useState<BotBet[]>(() => createBotBets(creaturesCatalog, 2));
  const [phase, setPhase] = useState<'betting' | 'spinning' | 'result'>('betting');
  const [roundEndsAt, setRoundEndsAt] = useState<number>(() => Date.now() + ROUND_DURATION_MS);
  const [msLeft, setMsLeft] = useState<number>(ROUND_DURATION_MS);
  const [tape, setTape] = useState<TapeItem[]>([]);
  const [translateX, setTranslateX] = useState(0);
  const [winnerInfo, setWinnerInfo] = useState<{
    isUser: boolean;
    userStaked: boolean;
    name: string;
    handle: string;
    potValue: number;
    wonCount: number;
  } | null>(null);

  const trackViewportRef = useRef<HTMLDivElement | null>(null);
  const spinTimerRef = useRef<number | null>(null);
  const nextRoundTimerRef = useRef<number | null>(null);
  const tickTimersRef = useRef<number[]>([]);
  const botTimersRef = useRef<number[]>([]);
  const spinLockRef = useRef<boolean>(false);

  const clearAllTimers = useCallback(() => {
    if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
    if (nextRoundTimerRef.current) window.clearTimeout(nextRoundTimerRef.current);
    tickTimersRef.current.forEach((t) => window.clearTimeout(t));
    botTimersRef.current.forEach((t) => window.clearTimeout(t));
    tickTimersRef.current = [];
    botTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const enrichedCollection = useMemo(() => {
    return collection
      .map((owned) => {
        const def = creaturesCatalog.find((c) => c.id === owned.creatureId);
        return def ? { owned, def } : null;
      })
      .filter((x): x is { owned: OwnedCreature; def: CreatureDefinition } => x !== null)
      .sort((a, b) => b.def.estimatedValueUsdt - a.def.estimatedValueUsdt);
  }, [collection, creaturesCatalog]);

  const validSelectedIds = useMemo(() => {
    const validSet = new Set(enrichedCollection.map((x) => x.owned.instanceId));
    return selectedIds.filter((id) => validSet.has(id));
  }, [enrichedCollection, selectedIds]);

  const userSelected = useMemo(
    () => enrichedCollection.filter((x) => validSelectedIds.includes(x.owned.instanceId)),
    [enrichedCollection, validSelectedIds]
  );

  const userStakeUsdt = useMemo(
    () => userSelected.reduce((sum, x) => sum + x.def.estimatedValueUsdt, 0),
    [userSelected]
  );

  // Schedule extra bots organically joining during each 10s betting round
  const scheduleRoundBotArrivals = useCallback(
    (anchorStakeUsdt?: number) => {
      botTimersRef.current.forEach((t) => window.clearTimeout(t));
      botTimersRef.current = [];

      const existingIds = new Set(botBets.map((b) => b.bot.id));
      const candidates = pickRandomBots(6).filter((b) => !existingIds.has(b.id));

      [2800, 6000].forEach((delayMs, idx) => {
        const extraBot = candidates[idx];
        if (!extraBot) return;
        const tid = window.setTimeout(() => {
          setBotBets((prev) => {
            if (prev.some((b) => b.bot.id === extraBot.id) || prev.length >= 4) return prev;
            const targetVal =
              anchorStakeUsdt && anchorStakeUsdt > 0
                ? anchorStakeUsdt * (0.75 + idx * 0.4)
                : 6 + idx * 9;
            return [
              ...prev,
              {
                bot: extraBot,
                creature: pickBotCreatureNearValue(creaturesCatalog, targetVal, 0.65),
              },
            ];
          });
        }, delayMs);
        botTimersRef.current.push(tid);
      });
    },
    // Intentionally exclude botBets so rescheduling only happens on round start
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [creaturesCatalog]
  );

  useEffect(() => {
    scheduleRoundBotArrivals();
    // Only on initial mount; subsequent rounds schedule inside startNextRound
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleSelect = (instanceId: string) => {
    if (phase !== 'betting') return;
    hapticImpact('light');

    const exists = validSelectedIds.includes(instanceId);
    const next = exists
      ? validSelectedIds.filter((id) => id !== instanceId)
      : validSelectedIds.length < MAX_USER_STAKE_ITEMS
      ? [...validSelectedIds, instanceId]
      : [...validSelectedIds.slice(1), instanceId];

    setSelectedIds(next);

    const nextStake = enrichedCollection
      .filter((x) => next.includes(x.owned.instanceId))
      .reduce((s, x) => s + x.def.estimatedValueUsdt, 0);

    if (nextStake > 0) {
      setBotBets((prev) =>
        prev.map((entry, idx) => ({
          bot: entry.bot,
          creature: pickBotCreatureNearValue(
            creaturesCatalog,
            nextStake * (0.65 + idx * 0.35),
            0.55
          ),
        }))
      );
    }
  };

  const participants: Participant[] = useMemo(() => {
    const list: Participant[] = botBets.map((b) => ({
      id: b.bot.id,
      name: b.bot.name,
      handle: b.bot.handle,
      color: b.bot.color,
      isUser: false,
      stakeUsdt: b.creature.estimatedValueUsdt,
      creatures: [b.creature],
    }));

    if (userSelected.length > 0) {
      list.unshift({
        id: 'user',
        name: userName,
        handle: userHandle,
        color: '#2AABEE',
        isUser: true,
        stakeUsdt: userStakeUsdt,
        creatures: userSelected.map((x) => x.def),
      });
    }
    return list;
  }, [botBets, userSelected, userName, userHandle, userStakeUsdt]);

  const totalPotUsdt = useMemo(
    () => participants.reduce((sum, p) => sum + p.stakeUsdt, 0),
    [participants]
  );

  const latestRoundRef = useRef({
    participants,
    botBets,
    userSelected,
    totalPotUsdt,
    soundEnabled,
    language,
    creaturesCatalog,
    onApplyArenaResult,
  });

  latestRoundRef.current = {
    participants,
    botBets,
    userSelected,
    totalPotUsdt,
    soundEnabled,
    language,
    creaturesCatalog,
    onApplyArenaResult,
  };

  const startNextRound = useCallback(() => {
    const { creaturesCatalog: catalog } = latestRoundRef.current;
    spinLockRef.current = false;
    setWinnerInfo(null);
    setTape([]);
    setTranslateX(0);
    setSelectedIds([]);
    const freshBots = createBotBets(catalog, 2);
    setBotBets(freshBots);
    setRoundNumber((n) => n + 1);
    setPhase('betting');
    setRoundEndsAt(Date.now() + ROUND_DURATION_MS);
    setMsLeft(ROUND_DURATION_MS);

    botTimersRef.current.forEach((t) => window.clearTimeout(t));
    botTimersRef.current = [];
    const existingIds = new Set(freshBots.map((b) => b.bot.id));
    const candidates = pickRandomBots(6).filter((b) => !existingIds.has(b.id));
    [2800, 6000].forEach((delayMs, idx) => {
      const extraBot = candidates[idx];
      if (!extraBot) return;
      const tid = window.setTimeout(() => {
        setBotBets((prev) => {
          if (prev.some((b) => b.bot.id === extraBot.id) || prev.length >= 4) return prev;
          return [
            ...prev,
            {
              bot: extraBot,
              creature: pickBotCreatureNearValue(catalog, 5 + idx * 8, 0.65),
            },
          ];
        });
      }, delayMs);
      botTimersRef.current.push(tid);
    });
  }, []);

  const triggerAutoSpin = useCallback(() => {
    if (spinLockRef.current) return;
    const {
      participants: activeParticipants,
      botBets: activeBots,
      userSelected: activeUserSelected,
      totalPotUsdt: pot,
      soundEnabled: soundOn,
      language: lang,
      onApplyArenaResult: applyResult,
    } = latestRoundRef.current;

    if (activeParticipants.length === 0 || pot <= 0) {
      startNextRound();
      return;
    }

    spinLockRef.current = true;
    botTimersRef.current.forEach((t) => window.clearTimeout(t));
    botTimersRef.current = [];
    tickTimersRef.current.forEach((t) => window.clearTimeout(t));
    tickTimersRef.current = [];
    if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
    if (nextRoundTimerRef.current) window.clearTimeout(nextRoundTimerRef.current);

    setPhase('spinning');
    setWinnerInfo(null);
    if (activeUserSelected.length > 0) {
      hapticImpact('medium');
    }

    // Weighted winner roll based on USDT stake
    let roll = Math.random() * pot;
    let winner = activeParticipants[activeParticipants.length - 1];
    for (const p of activeParticipants) {
      if (roll < p.stakeUsdt) {
        winner = p;
        break;
      }
      roll -= p.stakeUsdt;
    }

    const builtTape: TapeItem[] = [];
    for (let i = 0; i < TAPE_SLOTS; i++) {
      if (i === WIN_INDEX) {
        builtTape.push({
          id: `${winner.id}-${i}`,
          name: winner.name,
          initial: winner.name.trim().charAt(0).toUpperCase(),
          color: winner.color,
          isUser: winner.isUser,
        });
      } else {
        let r = Math.random() * pot;
        let pick = activeParticipants[0];
        for (const p of activeParticipants) {
          if (r < p.stakeUsdt) {
            pick = p;
            break;
          }
          r -= p.stakeUsdt;
        }
        builtTape.push({
          id: `${pick.id}-${i}`,
          name: pick.name,
          initial: pick.name.trim().charAt(0).toUpperCase(),
          color: pick.color,
          isUser: pick.isUser,
        });
      }
    }

    setTape(builtTape);
    setTranslateX(0);

    const containerW = trackViewportRef.current?.clientWidth || 340;
    const jitter = (Math.random() - 0.5) * 28;
    const targetOffset = WIN_INDEX * CELL_WIDTH + CELL_WIDTH / 2 - containerW / 2 + jitter;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTranslateX(targetOffset);
      });
    });

    if (activeUserSelected.length > 0) {
      const tickTimes = [120, 260, 420, 620, 860, 1140, 1480, 1880, 2340, 2860, 3440];
      tickTimes.forEach((ms, idx) => {
        const id = window.setTimeout(() => {
          playTone(620 - idx * 20, 0.04, 'triangle', 0.04, soundOn);
        }, ms);
        tickTimersRef.current.push(id);
      });
    }

    const botCreatures = activeBots.map((b) => b.creature);
    const snapshotIds = activeUserSelected.map((x) => x.owned.instanceId);
    const userStaked = snapshotIds.length > 0;
    const potSnapshot = Number(pot.toFixed(2));
    const totalWonCount = botCreatures.length + snapshotIds.length;

    spinTimerRef.current = window.setTimeout(() => {
      setPhase('result');
      setRoundEndsAt(Date.now() + RESULT_DURATION_MS);
      setMsLeft(RESULT_DURATION_MS);

      if (userStaked) {
        if (winner.isUser) {
          applyResult({
            addCreatures: botCreatures.map((creature) => ({
              creature,
              eggName: 'Jackpot Roulette Win',
            })),
            txType: 'roulette',
            txDescription: `Won Jackpot #${roundNumber} (${totalWonCount} figurines)`,
          });
          playLevelUpSound(soundOn);
          hapticNotification('success');
          if (botCreatures[0]) {
            playCreatureSound(botCreatures[0], soundOn, lang);
          }
        } else {
          applyResult({
            removeInstanceIds: snapshotIds,
            txType: 'roulette',
            txDescription: `Jackpot #${roundNumber} Stake (${winner.handle} won)`,
          });
          playTone(220, 0.25, 'sawtooth', 0.05, soundOn, 140);
          hapticNotification('error');
        }
      }

      setWinnerInfo({
        isUser: winner.isUser,
        userStaked,
        name: winner.name,
        handle: winner.handle,
        potValue: potSnapshot,
        wonCount: totalWonCount,
      });
      setSelectedIds([]);

      nextRoundTimerRef.current = window.setTimeout(() => {
        startNextRound();
      }, RESULT_DURATION_MS);
    }, 4200);
  }, [roundNumber, startNextRound]);

  // 100ms precision countdown tick for 10s betting & 2.8s result phases
  useEffect(() => {
    if (phase === 'spinning') return;

    const tick = () => {
      const remaining = Math.max(0, roundEndsAt - Date.now());
      setMsLeft(remaining);
      if (phase === 'betting' && remaining === 0) {
        triggerAutoSpin();
      }
    };

    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [phase, roundEndsAt, triggerAutoSpin]);

  const secondsDisplay = Math.ceil(msLeft / 1000);
  const progressPct =
    phase === 'betting'
      ? Math.max(0, Math.min(100, (msLeft / ROUND_DURATION_MS) * 100))
      : phase === 'result'
      ? Math.max(0, Math.min(100, (msLeft / RESULT_DURATION_MS) * 100))
      : 0;

  return (
    <div className="space-y-4">
      {/* Top Room Pot & Live 10s Auto-Round Timer */}
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[#75C9FF] font-medium flex items-center gap-2">
              <span className="font-mono-tabular font-bold text-white">
                {isRu ? `Раунд #${roundNumber}` : `Round #${roundNumber}`}
              </span>
              <span className="text-white/25">•</span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                {participants.length}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-[#8CA3C7]">{isRu ? 'Общий банк:' : 'Total Pot:'}</span>
              <UsdtTag
                amount={formatUsdt(totalPotUsdt)}
                iconSize={15}
                className="font-display text-xl font-bold text-white"
              />
            </div>
          </div>

          {/* Live 10s Countdown Pill */}
          <div
            className={`px-3.5 py-2 rounded-2xl border flex items-center gap-2 text-xs font-semibold ${
              phase === 'betting'
                ? secondsDisplay <= 3
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                  : 'bg-[#142236] border-[#38AFFF]/35 text-[#75C9FF]'
                : phase === 'spinning'
                ? 'bg-[#2AABEE]/15 border-[#38AFFF]/45 text-white'
                : 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="font-mono-tabular">
              {phase === 'betting'
                ? isRu
                  ? `Старт через ${secondsDisplay}с`
                  : `Spin in ${secondsDisplay}s`
                : phase === 'spinning'
                ? isRu
                  ? 'Крутится...'
                  : 'Spinning...'
                : isRu
                ? `Новый через ${secondsDisplay}с`
                : `Next in ${secondsDisplay}s`}
            </span>
          </div>
        </div>

        {/* 10s Smooth Progress Bar */}
        <div className="w-full h-1.5 rounded-full bg-[#080F1A] overflow-hidden">
          <div
            className={`h-full rounded-full transition-[width] duration-100 ease-linear ${
              phase === 'betting'
                ? secondsDisplay <= 3
                  ? 'bg-amber-400'
                  : 'bg-[#2AABEE]'
                : phase === 'result'
                ? 'bg-emerald-400'
                : 'bg-[#75C9FF]'
            }`}
            style={{ width: `${phase === 'spinning' ? 100 : progressPct}%` }}
          />
        </div>

        {/* CS-Style Horizontal Roulette Tape */}
        <div className="relative rounded-2xl bg-[#080F1A] border border-white/[0.07] py-4 overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] bg-[#38AFFF] z-20 shadow-[0_0_14px_rgba(56,175,255,0.9)]" />
          <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#080F1A] to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#080F1A] to-transparent z-10" />

          <div ref={trackViewportRef} className="overflow-hidden w-full">
            {tape.length > 0 ? (
              <div
                className="flex items-center"
                style={{
                  transform: `translate3d(-${translateX}px, 0, 0)`,
                  transition:
                    phase === 'spinning'
                      ? 'transform 4.1s cubic-bezier(0.08, 0.85, 0.14, 1)'
                      : 'none',
                }}
              >
                {tape.map((item) => (
                  <div
                    key={item.id}
                    style={{ width: `${CELL_WIDTH}px` }}
                    className="shrink-0 px-1.5 flex flex-col items-center gap-1"
                  >
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center font-display font-bold text-lg text-white border ${
                        item.isUser
                          ? 'border-[#38AFFF] shadow-[0_0_16px_rgba(56,175,255,0.3)]'
                          : 'border-white/10'
                      }`}
                      style={{ backgroundColor: `${item.color}2B` }}
                    >
                      {item.initial}
                    </div>
                    <span className="text-[10px] text-[#9BB2D6] truncate max-w-[66px]">
                      {item.name.split(' ')[0]}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-[74px] flex items-center justify-center gap-3 px-4">
                {participants.map((p) => {
                  const pct = totalPotUsdt > 0 ? Math.round((p.stakeUsdt / totalPotUsdt) * 100) : 0;
                  return (
                    <div key={p.id} className="flex flex-col items-center gap-1">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center font-display font-bold text-base text-white border ${
                          p.isUser ? 'border-[#38AFFF]' : 'border-white/10'
                        }`}
                        style={{ backgroundColor: `${p.color}2B` }}
                      >
                        {p.name.trim().charAt(0).toUpperCase()}
                      </div>
                      <span className="text-[10px] font-mono-tabular text-[#8CA3C7]">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Result Banner */}
        {winnerInfo && (
          <div
            className={`rounded-2xl p-3.5 flex items-center justify-between gap-3 border ${
              winnerInfo.isUser
                ? 'bg-emerald-500/12 border-emerald-400/35'
                : winnerInfo.userStaked
                ? 'bg-red-500/10 border-red-400/25'
                : 'bg-[#101C30] border-white/10'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  winnerInfo.isUser
                    ? 'bg-emerald-400 text-[#04101E]'
                    : winnerInfo.userStaked
                    ? 'bg-red-400/20 text-red-300'
                    : 'bg-[#142947] text-[#75C9FF]'
                }`}
              >
                <Trophy className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-display font-bold text-white truncate">
                  {winnerInfo.isUser
                    ? isRu
                      ? `Вы забрали весь банк (${winnerInfo.wonCount} шт.)!`
                      : `You won the entire pot (${winnerInfo.wonCount} items)!`
                    : isRu
                    ? `Победил ${winnerInfo.name} (${winnerInfo.handle})`
                    : `${winnerInfo.name} (${winnerInfo.handle}) won`}
                </div>
                <div className="text-xs text-[#9BB2D6]">
                  {isRu ? 'Банк раунда:' : 'Round pot:'} {formatUsdt(winnerInfo.potValue)} USDT
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Participants Breakdown + Staked Figurines */}
        <div className="divide-y divide-white/[0.06] rounded-2xl bg-[#080F1A] border border-white/[0.06] overflow-hidden">
          {participants.map((p) => {
            const chance =
              totalPotUsdt > 0 ? ((p.stakeUsdt / totalPotUsdt) * 100).toFixed(1) : '0.0';
            return (
              <div
                key={p.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-xs text-white shrink-0"
                    style={{ backgroundColor: `${p.color}38` }}
                  >
                    {p.name.trim().charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">
                      {p.name}{' '}
                      {p.isUser && (
                        <span className="text-[#38AFFF] font-normal">
                          ({isRu ? 'Вы' : 'You'})
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#7E94B8] truncate">{p.handle}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex -space-x-2">
                    {p.creatures.map((cr, idx) => (
                      <CreatureThumb3D
                        key={`${cr.id}-${idx}`}
                        creature={cr}
                        className="w-8 h-8 rounded-lg bg-[#0D1624] border border-white/10"
                      />
                    ))}
                  </div>
                  <div className="text-right min-w-[74px]">
                    <UsdtTag
                      amount={formatUsdt(p.stakeUsdt)}
                      iconSize={11}
                      className="font-semibold text-white justify-end"
                    />
                    <div className="font-mono-tabular text-[11px] font-bold text-[#75C9FF]">
                      {chance}%
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Stake Status Strip */}
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-2 border ${
            userSelected.length > 0
              ? 'bg-[#10243C] border-[#38AFFF]/40 text-white'
              : 'bg-[#080F1A] border-white/[0.06] text-[#8CA3C7]'
          }`}
        >
          <span>
            {phase === 'betting'
              ? userSelected.length > 0
                ? isRu
                  ? `Ваша ставка в раунде #${roundNumber}: ${userSelected.length} шт.`
                  : `Your stake in Round #${roundNumber}: ${userSelected.length} item(s)`
                : isRu
                ? 'Нажмите на фигурки ниже, чтобы успеть войти в раунд'
                : 'Tap figurines below to join this 10s round'
              : phase === 'spinning'
              ? isRu
                ? 'Приём ставок закрыт — крутим рулетку'
                : 'Bets locked — spinning roulette'
              : isRu
              ? 'Следующий раунд запустится автоматически'
              : 'Next round starts automatically'}
          </span>
          {userSelected.length > 0 && (
            <UsdtTag
              amount={formatUsdt(userStakeUsdt)}
              iconSize={12}
              className="font-bold text-[#75C9FF] shrink-0"
            />
          )}
        </div>
      </section>

      {/* Player's Inventory Figurine Selector */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between text-xs px-1">
          <span className="font-semibold text-white">
            {isRu
              ? `Ваши фигурки в ставку (до ${MAX_USER_STAKE_ITEMS})`
              : `Your Figurines to Stake (max ${MAX_USER_STAKE_ITEMS})`}
          </span>
          <span className="text-[#7E94B8]">
            {isRu ? 'Выбрано:' : 'Selected:'} {userSelected.length}/{MAX_USER_STAKE_ITEMS}
          </span>
        </div>

        {enrichedCollection.length === 0 ? (
          <div className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-6 text-center space-y-3">
            <div className="text-xs text-[#8CA3C7]">
              {isRu
                ? 'У вас пока нет фигурок в инвентаре для ставки в рулетку.'
                : 'You have no figurines in your Vault to stake yet.'}
            </div>
            <button
              type="button"
              onClick={onGoToStore}
              className="min-h-[42px] px-5 rounded-xl bg-[#2AABEE] text-[#04101E] font-display font-bold text-xs cursor-pointer"
            >
              {isRu ? 'Перейти в магазин' : 'Open Store'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {enrichedCollection.map(({ owned, def }) => {
              const active = validSelectedIds.includes(owned.instanceId);
              const bd = getOwnedCreatureBackdrop(def, owned);
              return (
                <button
                  key={owned.instanceId}
                  type="button"
                  disabled={phase !== 'betting'}
                  onClick={() => handleToggleSelect(owned.instanceId)}
                  className={`rounded-2xl p-3 text-left transition-all cursor-pointer flex flex-col items-center gap-1.5 border ${
                    active
                      ? 'bg-[#142947] border-[#38AFFF] ring-1 ring-[#38AFFF]'
                      : 'bg-[#0D1624] border-white/[0.07] hover:border-white/20'
                  } ${phase !== 'betting' ? 'opacity-75 cursor-not-allowed' : ''}`}
                >
                  <div className="w-full flex items-center justify-between text-[10px]">
                    <span style={{ color: getRarityColor(def.rarity) }} className="font-semibold">
                      {getRarityLabel(def.rarity, language)}
                    </span>
                    {active ? (
                      <Check className="w-3.5 h-3.5 text-[#38AFFF]" />
                    ) : (
                      <span className="font-mono-tabular text-[#7E94B8]">
                        #{String(owned.serialNumber).padStart(4, '0')}
                      </span>
                    )}
                  </div>
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden">
                    <GiftBackdrop
                      bgStart={bd.bgStart}
                      bgEnd={bd.bgEnd}
                      pattern={bd.pattern}
                      className="opacity-90"
                    />
                    <CreatureThumb3D creature={def} className="relative z-10 w-full h-full" />
                  </div>
                  <div className="w-full text-center">
                    <div className="text-xs font-semibold text-white truncate">
                      {isRu && def.nameRu ? def.nameRu : def.name}
                    </div>
                    <UsdtTag
                      amount={formatUsdt(def.estimatedValueUsdt)}
                      iconSize={11}
                      className="text-[11px] font-bold text-[#75C9FF] justify-center mt-0.5"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
