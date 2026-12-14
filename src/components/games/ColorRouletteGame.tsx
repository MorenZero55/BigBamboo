import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Disc, Users } from 'lucide-react';
import { AppLanguage } from '../../types/incubator';
import { formatUsdt } from '../../services/storage';
import { UsdtIcon } from '../UsdtBadge';
import { playLevelUpSound, playTone } from '../../services/sound';
import { hapticImpact, hapticNotification } from '../../services/telegram';
import { ARENA_BOTS, ArenaResultPayload } from './arenaShared';

interface ColorRouletteGameProps {
  balanceUsdt: number;
  language: AppLanguage;
  soundEnabled: boolean;
  onApplyArenaResult: (payload: ArenaResultPayload) => void;
}

type SectorColor = 'blue' | 'emerald' | 'purple' | 'gold';

interface SectorConfig {
  id: SectorColor;
  mult: number;
  labelEn: string;
  labelRu: string;
  bgClass: string;
  accentHex: string;
  weight: number;
}

const SECTORS: SectorConfig[] = [
  {
    id: 'blue',
    mult: 2,
    labelEn: 'Blue',
    labelRu: 'Синий',
    bgClass: 'bg-[#2AABEE]',
    accentHex: '#2AABEE',
    weight: 48,
  },
  {
    id: 'emerald',
    mult: 3,
    labelEn: 'Emerald',
    labelRu: 'Изумруд',
    bgClass: 'bg-emerald-500',
    accentHex: '#10B981',
    weight: 30,
  },
  {
    id: 'purple',
    mult: 5,
    labelEn: 'Amethyst',
    labelRu: 'Аметист',
    bgClass: 'bg-violet-500',
    accentHex: '#8B5CF6',
    weight: 16,
  },
  {
    id: 'gold',
    mult: 14,
    labelEn: 'Gold',
    labelRu: 'Золото',
    bgClass: 'bg-amber-400',
    accentHex: '#FBBF24',
    weight: 6,
  },
];

const TILE_WIDTH = 64;
const WIN_TILE_IDX = 54;
const TOTAL_TILES = 68;

function rollWeightedSector(): SectorConfig {
  const total = SECTORS.reduce((s, c) => s + c.weight, 0);
  let r = Math.random() * total;
  for (const s of SECTORS) {
    if (r < s.weight) return s;
    r -= s.weight;
  }
  return SECTORS[0];
}

export const ColorRouletteGame: React.FC<ColorRouletteGameProps> = ({
  balanceUsdt,
  language,
  soundEnabled,
  onApplyArenaResult,
}) => {
  const isRu = language === 'ru';
  const [selectedColor, setSelectedColor] = useState<SectorColor>('blue');
  const [betAmount, setBetAmount] = useState<number>(2);
  const [spinning, setSpinning] = useState(false);
  const [translateX, setTranslateX] = useState(0);
  const [tape, setTape] = useState<SectorConfig[]>(() =>
    Array.from({ length: TOTAL_TILES }, () => rollWeightedSector())
  );
  const [history, setHistory] = useState<SectorConfig[]>(() =>
    Array.from({ length: 10 }, () => rollWeightedSector())
  );
  const [lastResult, setLastResult] = useState<{
    won: boolean;
    landed: SectorConfig;
    payout: number;
  } | null>(null);

  const [botBets, setBotBets] = useState<
    { handle: string; color: SectorColor; amount: number }[]
  >(() =>
    ARENA_BOTS.slice(0, 5).map((b, idx) => ({
      handle: b.handle,
      color: SECTORS[idx % SECTORS.length].id,
      amount: [2, 5, 10, 3, 15][idx] || 5,
    }))
  );

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const canBet = !spinning && betAmount > 0 && betAmount <= balanceUsdt;

  const botsByColor = useMemo(() => {
    const map: Record<SectorColor, { handle: string; amount: number }[]> = {
      blue: [],
      emerald: [],
      purple: [],
      gold: [],
    };
    for (const b of botBets) {
      map[b.color].push({ handle: b.handle, amount: b.amount });
    }
    return map;
  }, [botBets]);

  const handleSpin = () => {
    if (!canBet) return;
    setSpinning(true);
    setLastResult(null);
    hapticImpact('medium');

    onApplyArenaResult({
      usdtDelta: -betAmount,
      txType: 'roulette',
      txDescription: `Color Roulette Bet (${selectedColor})`,
    });

    const winner = rollWeightedSector();
    const nextTape = Array.from({ length: TOTAL_TILES }, (_, idx) =>
      idx === WIN_TILE_IDX ? winner : rollWeightedSector()
    );
    setTape(nextTape);
    setTranslateX(0);

    const viewW = viewportRef.current?.clientWidth || 340;
    const jitter = (Math.random() - 0.5) * 24;
    const targetOffset = WIN_TILE_IDX * TILE_WIDTH + TILE_WIDTH / 2 - viewW / 2 + jitter;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTranslateX(targetOffset);
      });
    });

    [120, 300, 520, 780, 1100, 1480, 1940, 2480].forEach((ms, idx) => {
      window.setTimeout(() => {
        playTone(580 - idx * 24, 0.035, 'triangle', 0.04, soundEnabled);
      }, ms);
    });

    const stakeSnapshot = betAmount;
    const pickSnapshot = selectedColor;

    timerRef.current = window.setTimeout(() => {
      setSpinning(false);
      setHistory((prev) => [winner, ...prev].slice(0, 12));

      const won = winner.id === pickSnapshot;
      const payout = won ? Number((stakeSnapshot * winner.mult).toFixed(2)) : 0;

      if (won && payout > 0) {
        onApplyArenaResult({
          usdtDelta: payout,
          txType: 'roulette',
          txDescription: `Color Roulette Win x${winner.mult}`,
        });
        playLevelUpSound(soundEnabled);
        hapticNotification('success');
      } else {
        playTone(210, 0.22, 'sawtooth', 0.05, soundEnabled, 140);
        hapticNotification('error');
      }

      setLastResult({ won, landed: winner, payout });

      // Refresh live bot bets for next round
      setBotBets(
        ARENA_BOTS.slice(0, 5).map((b) => ({
          handle: b.handle,
          color: SECTORS[Math.floor(Math.random() * SECTORS.length)].id,
          amount: [1, 2, 5, 10, 15, 25][Math.floor(Math.random() * 6)],
        }))
      );
    }, 3600);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[#75C9FF] inline-flex items-center gap-1.5">
            <Disc className="w-4 h-4" />
            <span>{isRu ? 'Онлайн рулетка множителей' : 'Live Multiplier Roulette'}</span>
          </div>
          <div className="flex items-center gap-1">
            {history.slice(0, 8).map((h, i) => (
              <span
                key={`${h.id}-${i}`}
                className={`w-6 h-6 rounded-md ${h.bgClass} text-[#04101E] font-mono-tabular font-bold text-[10px] flex items-center justify-center`}
              >
                {h.mult}x
              </span>
            ))}
          </div>
        </div>

        {/* Horizontal Multiplier Tape */}
        <div className="relative rounded-2xl bg-[#080F1A] border border-white/[0.07] py-4 overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] bg-white z-20 shadow-[0_0_12px_rgba(255,255,255,0.9)]" />
          <div ref={viewportRef} className="overflow-hidden w-full">
            <div
              className="flex items-center"
              style={{
                transform: `translate3d(-${translateX}px, 0, 0)`,
                transition: spinning
                  ? 'transform 3.5s cubic-bezier(0.08, 0.85, 0.14, 1)'
                  : 'none',
              }}
            >
              {tape.map((tile, idx) => (
                <div
                  key={`${tile.id}-${idx}`}
                  style={{ width: `${TILE_WIDTH}px` }}
                  className="shrink-0 px-1"
                >
                  <div
                    className={`h-14 rounded-xl ${tile.bgClass} flex items-center justify-center font-display font-mono-tabular font-bold text-sm text-[#04101E]`}
                  >
                    x{tile.mult}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bet Amount Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#8CA3C7]">{isRu ? 'Ставка USDT:' : 'USDT Stake:'}</span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {[1, 2, 5, 10, 25].map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={spinning}
                onClick={() => setBetAmount(amt)}
                className={`min-h-[36px] px-3 rounded-lg font-mono-tabular font-semibold cursor-pointer transition-colors ${
                  betAmount === amt
                    ? 'bg-[#2AABEE] text-[#04101E]'
                    : 'bg-[#142236] text-white hover:bg-[#1B2F4B]'
                }`}
              >
                {amt}
              </button>
            ))}
          </div>
        </div>

        {/* 4 Color Multiplier Cards + Live Bot Bets */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {SECTORS.map((sec) => {
            const active = selectedColor === sec.id;
            const bots = botsByColor[sec.id];
            return (
              <button
                key={sec.id}
                type="button"
                disabled={spinning}
                onClick={() => setSelectedColor(sec.id)}
                className={`rounded-2xl p-3 text-left border transition-all cursor-pointer space-y-2 ${
                  active
                    ? 'bg-[#142844] border-white ring-1 ring-white/50'
                    : 'bg-[#080F1A] border-white/[0.07] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`px-2 py-0.5 rounded-md text-xs font-bold text-[#04101E] ${sec.bgClass}`}>
                    x{sec.mult}
                  </span>
                  <span className="text-xs font-semibold text-white">
                    {isRu ? sec.labelRu : sec.labelEn}
                  </span>
                </div>
                <div className="space-y-1 min-h-[34px]">
                  {bots.length === 0 ? (
                    <div className="text-[10px] text-[#5D7499]">
                      {isRu ? 'Ожидание ставок...' : 'Waiting bets...'}
                    </div>
                  ) : (
                    bots.slice(0, 2).map((b, i) => (
                      <div
                        key={`${b.handle}-${i}`}
                        className="flex items-center justify-between text-[10px] text-[#9BB2D6]"
                      >
                        <span className="truncate flex items-center gap-1">
                          <Users className="w-2.5 h-2.5 shrink-0" />
                          {b.handle}
                        </span>
                        <span className="font-mono-tabular text-white shrink-0">
                          {b.amount}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {lastResult && (
          <div
            className={`rounded-2xl p-3 text-center text-xs font-semibold border ${
              lastResult.won
                ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                : 'bg-red-500/10 border-red-400/25 text-red-200'
            }`}
          >
            {lastResult.won
              ? isRu
                ? `Выпало x${lastResult.landed.mult} — выигрыш +${formatUsdt(lastResult.payout)} USDT!`
                : `Landed x${lastResult.landed.mult} — you won +${formatUsdt(lastResult.payout)} USDT!`
              : isRu
              ? `Выпало x${lastResult.landed.mult} (${lastResult.landed.labelRu}). Попробуйте ещё раз!`
              : `Landed x${lastResult.landed.mult} (${lastResult.landed.labelEn}). Try again!`}
          </div>
        )}

        <button
          type="button"
          disabled={!canBet}
          onClick={handleSpin}
          className={`w-full min-h-[48px] rounded-2xl font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            canBet
              ? 'bg-[#2AABEE] hover:bg-[#46BAFA] active:scale-[0.98] text-[#04101E]'
              : 'bg-[#142236] text-[#5D7499] cursor-not-allowed'
          }`}
        >
          <span>
            {spinning
              ? isRu
                ? 'Крутится колесо...'
                : 'Spinning...'
              : betAmount > balanceUsdt
              ? isRu
                ? 'Недостаточно USDT'
                : 'Insufficient USDT'
              : isRu
              ? 'Поставить и крутить'
              : 'Place Bet & Spin'}
          </span>
          {!spinning && betAmount <= balanceUsdt && (
            <>
              <UsdtIcon size={14} />
              <span>{betAmount}</span>
            </>
          )}
        </button>
      </section>
    </div>
  );
};
