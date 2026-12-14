import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Clock, Disc, Gift } from 'lucide-react';
import { AppLanguage, RouletteHistoryEntry, RoulettePrize } from '../types/incubator';
import {
  ROULETTE_COOLDOWN_MS,
  ROULETTE_PRIZES,
  formatDuration,
  rollRoulettePrize,
} from '../services/storage';
import { useCopy } from '../services/i18n';
import { playTone } from '../services/sound';
import { UsdtIcon } from './UsdtBadge';

interface RouletteViewProps {
  lastSpinAt: number;
  history: RouletteHistoryEntry[];
  soundEnabled: boolean;
  language: AppLanguage;
  onClaimPrize: (prize: RoulettePrize) => void;
}

export const RouletteView: React.FC<RouletteViewProps> = ({
  lastSpinAt,
  history,
  soundEnabled,
  language,
  onClaimPrize,
}) => {
  const copy = useCopy(language).subpages;
  const [now, setNow] = useState(() => Date.now());
  const [spinning, setSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [wonPrize, setWonPrize] = useState<RoulettePrize | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  const remainingMs = Math.max(0, lastSpinAt + ROULETTE_COOLDOWN_MS - now);
  const canSpin = remainingMs <= 0 && !spinning;

  const sliceAngle = 360 / ROULETTE_PRIZES.length;

  const handleSpin = () => {
    if (!canSpin) return;

    const chosen = rollRoulettePrize();
    const chosenIdx = ROULETTE_PRIZES.findIndex((p) => p.id === chosen.id);

    // Top pointer is at 0deg (12 o'clock). Segment i center is at i * sliceAngle + sliceAngle / 2 clockwise from top.
    const targetSliceCenter = chosenIdx * sliceAngle + sliceAngle / 2;
    const jitter = (Math.random() - 0.5) * (sliceAngle * 0.45);
    const fullSpins = 360 * 5;
    const currentMod = ((rotationDeg % 360) + 360) % 360;
    const desiredMod = (360 - targetSliceCenter + jitter + 360) % 360;
    const delta = (desiredMod - currentMod + 360) % 360;

    const nextAngle = rotationDeg + fullSpins + delta;

    setWonPrize(null);
    setSpinning(true);
    setRotationDeg(nextAngle);
    playTone(320, 0.14, 'triangle', 0.05, soundEnabled);

    window.setTimeout(() => {
      setSpinning(false);
      setWonPrize(chosen);
      onClaimPrize(chosen);
      playTone(660, 0.28, 'sine', 0.07, soundEnabled);
    }, 3900);
  };

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 pb-10 max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="text-xs text-[#8CA3C7]">
            {copy.rouletteSub}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            {copy.rouletteTitle}
          </h1>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#101B2B] text-xs font-mono-tabular text-[#75C9FF] self-start sm:self-auto">
          <Clock className="w-3.5 h-3.5" />
          <span>
            {remainingMs <= 0
              ? copy.freeSpinReady
              : `${copy.nextSpinIn} ${formatDuration(Math.ceil(remainingMs / 1000))}`}
          </span>
        </div>
      </div>

      {/* Roulette Stage */}
      <div className="rounded-3xl bg-[#101B2B] p-6 sm:p-8 flex flex-col items-center space-y-6">
        <div className="relative flex items-center justify-center">
          {/* Top Pointer */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20">
            <svg width="24" height="20" viewBox="0 0 24 20" fill="none" aria-hidden="true">
              <polygon points="12,19 2,2 22,2" fill="#38AFFF" stroke="#080F1B" strokeWidth="2" />
            </svg>
          </div>

          {/* Precision SVG Wheel */}
          <motion.div
            animate={{ rotate: rotationDeg }}
            transition={{ duration: 3.85, ease: [0.12, 0.85, 0.2, 1] }}
            className="w-[272px] h-[272px] sm:w-[310px] sm:h-[310px] rounded-full relative"
          >
            <svg viewBox="0 0 200 200" className="w-full h-full">
              <circle cx="100" cy="100" r="98" fill="#0B1422" stroke="#1E3252" strokeWidth="2" />
              {ROULETTE_PRIZES.map((prize, idx) => {
                const startDeg = idx * sliceAngle - 90;
                const endDeg = startDeg + sliceAngle;
                const startRad = (startDeg * Math.PI) / 180;
                const endRad = (endDeg * Math.PI) / 180;
                const x1 = 100 + 94 * Math.cos(startRad);
                const y1 = 100 + 94 * Math.sin(startRad);
                const x2 = 100 + 94 * Math.cos(endRad);
                const y2 = 100 + 94 * Math.sin(endRad);

                const midDeg = startDeg + sliceAngle / 2;
                const midRad = (midDeg * Math.PI) / 180;
                const tx = 100 + 62 * Math.cos(midRad);
                const ty = 100 + 62 * Math.sin(midRad);

                return (
                  <g key={prize.id}>
                    <path
                      d={`M100,100 L${x1},${y1} A94,94 0 0,1 ${x2},${y2} Z`}
                      fill={idx % 2 === 0 ? '#112036' : '#0C1728'}
                      stroke="#1B2E4B"
                      strokeWidth="1"
                    />
                    <circle
                      cx={100 + 84 * Math.cos(midRad)}
                      cy={100 + 84 * Math.sin(midRad)}
                      r="3"
                      fill={prize.color}
                    />
                    <text
                      x={tx}
                      y={ty}
                      fill="#F4F8FF"
                      fontSize="7.2"
                      fontWeight="600"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${midDeg + 90}, ${tx}, ${ty})`}
                    >
                      {prize.shortLabel}
                    </text>
                  </g>
                );
              })}
              <circle cx="100" cy="100" r="22" fill="#080F1B" stroke="#38AFFF" strokeWidth="2.5" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Disc className="w-5 h-5 text-[#75C9FF]" />
            </div>
          </motion.div>
        </div>

        {/* Won Prize Reveal */}
        {wonPrize && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="w-full max-w-md rounded-2xl bg-[#162742] p-4 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#38AFFF]/20 flex items-center justify-center text-[#75C9FF]">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-[#75C9FF] font-semibold">{copy.rewardClaimed}</div>
                <div className="font-display text-base font-semibold text-white flex items-center gap-1.5">
                  {wonPrize.kind === 'usdt' && <UsdtIcon size={15} />}
                  <span>{wonPrize.label}</span>
                </div>
              </div>
            </div>
            <Check className="w-5 h-5 text-[#38AFFF] shrink-0" />
          </motion.div>
        )}

        {/* Primary Spin Button */}
        <button
          type="button"
          disabled={!canSpin}
          onClick={handleSpin}
          className={`min-h-[48px] px-9 rounded-2xl font-display font-semibold text-sm tracking-wide transition-all cursor-pointer ${
            canSpin
              ? 'bg-[#38AFFF] hover:bg-[#57BDFF] active:scale-[0.98] text-[#05101F] shadow-[0_0_28px_rgba(56,175,255,0.25)]'
              : 'bg-[#16243A] text-[#7E94B8] cursor-not-allowed'
          }`}
        >
          {spinning
            ? copy.spinning
            : remainingMs <= 0
            ? copy.spinBtn
            : `${copy.cooldown} · ${formatDuration(Math.ceil(remainingMs / 1000))}`}
        </button>
      </div>

      {/* Available Prizes Grid */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-semibold text-white">{copy.availableRewards}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {ROULETTE_PRIZES.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl bg-[#101B2B] p-3.5 flex flex-col justify-between gap-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="font-mono-tabular text-[11px] text-[#7E94B8]">{p.weight}%</span>
              </div>
              <div className="text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5">
                {p.kind === 'usdt' && <UsdtIcon size={13} />}
                <span>{p.shortLabel}</span>
              </div>
              <div className="text-[11px] text-[#8CA3C7] truncate">{p.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Spin History */}
      {history.length > 0 && (
        <section className="rounded-2xl bg-[#101B2B] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#182842] text-xs font-semibold text-[#8CA3C7]">
            {copy.recentRewards}
          </div>
          <div className="divide-y divide-[#17263D]">
            {history.slice(0, 6).map((h) => (
              <div key={h.id} className="px-5 py-3 flex items-center justify-between text-xs">
                <span className="font-medium text-white">{h.prizeLabel}</span>
                <span className="font-mono-tabular text-[#7E94B8]">
                  {new Date(h.spunAt).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
