import React from 'react';
import { Award, Check, Gift, X } from 'lucide-react';
import { AppLanguage, LevelRewardDefinition } from '../types/incubator';
import { UserLevelInfo, formatUsdt } from '../services/storage';
import { useCopy } from '../services/i18n';
import { UsdtIcon, UsdtTag } from './UsdtBadge';

interface LevelInfoModalProps {
  language?: AppLanguage;
  levelInfo: UserLevelInfo;
  levelsConfig: LevelRewardDefinition[];
  claimedLevelRewards: number[];
  onClaimLevelReward: (level: number) => void;
  onClose: () => void;
}

export const LevelInfoModal: React.FC<LevelInfoModalProps> = ({
  language = 'en',
  levelInfo,
  levelsConfig,
  claimedLevelRewards,
  onClaimLevelReward,
  onClose,
}) => {
  const copy = useCopy(language).levels;
  const sortedLevels = [...levelsConfig].sort((a, b) => a.level - b.level);

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#0B1525] border border-white/10 shadow-2xl p-5 sm:p-6 pb-safe space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#38AFFF]/15 border border-[#38AFFF]/40 flex items-center justify-center text-[#75C9FF] shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#75C9FF]">
                {copy.progression}
              </div>
              <h2 className="font-display text-xl font-bold text-white">
                {copy.level} {levelInfo.current.level} · {levelInfo.current.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar Card */}
        <div className="rounded-2xl bg-[#101B2B] border border-white/[0.06] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#8CA3C7]">{copy.cumulativeSpend}</span>
            <span className="font-mono-tabular font-semibold text-white inline-flex items-center gap-1">
              {formatUsdt(levelInfo.spentUsdt)}
              {levelInfo.next ? ` / ${formatUsdt(levelInfo.next.thresholdUsdt)}` : ''}
              <UsdtIcon size={12} />
              <span className="text-[#75C9FF]">USDT</span>
            </span>
          </div>

          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#38AFFF] to-[#75C9FF] transition-all duration-500"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#8CA3C7]">
            <span>
              {levelInfo.next
                ? `${copy.next}: Lv.${levelInfo.next.level} ${levelInfo.next.name}`
                : copy.maxReached}
            </span>
            {levelInfo.next && (
              <span className="inline-flex items-center gap-1 text-[#75C9FF]">
                <UsdtTag amount={formatUsdt(levelInfo.neededForNextUsdt)} iconSize={11} />
                <span>{copy.toLevelUp}</span>
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-[#101B2B]/70 border border-white/[0.05] px-4 py-3 text-xs text-[#A3B9DB]">
          {copy.infoText}
        </div>

        {/* All Levels & Rewards Track */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white inline-flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-[#F5B942]" />
              {copy.milestones}
            </span>
            {levelInfo.claimableLevels.length > 0 && (
              <span className="text-[#38AFFF] font-semibold">
                {levelInfo.claimableLevels.length} {copy.readyToClaim}
              </span>
            )}
          </div>

          <div className="space-y-2">
            {sortedLevels.map((lvl) => {
              const unlocked = levelInfo.spentUsdt >= lvl.thresholdUsdt;
              const claimed = claimedLevelRewards.includes(lvl.level);
              const canClaim = unlocked && !claimed && lvl.enabled;
              const isCurrent = levelInfo.current.level === lvl.level;

              return (
                <div
                  key={lvl.level}
                  className={`rounded-2xl px-3.5 py-3 flex items-center justify-between gap-3 border ${
                    canClaim
                      ? 'bg-[#142742] border-[#38AFFF]'
                      : isCurrent
                      ? 'bg-[#122238] border-[#38AFFF]/40'
                      : unlocked
                      ? 'bg-[#101B2B] border-white/[0.06]'
                      : 'bg-[#09121F] border-white/[0.03] opacity-70'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white flex items-center gap-1.5 flex-wrap">
                      <span>
                        Lv.{lvl.level} {lvl.name}
                      </span>
                      <span className="text-[#4B6185]">·</span>
                      <UsdtTag amount={formatUsdt(lvl.thresholdUsdt)} iconSize={11} className="text-[11px]" />
                    </div>
                    <div className="text-[11px] text-[#8CA3C7] mt-0.5 truncate">
                      {lvl.enabled ? lvl.rewardTitle : '—'}
                    </div>
                  </div>

                  {claimed ? (
                    <span className="shrink-0 inline-flex items-center gap-1 text-[11px] text-emerald-400 font-semibold">
                      <Check className="w-3.5 h-3.5" />
                      {copy.claimed}
                    </span>
                  ) : canClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaimLevelReward(lvl.level)}
                      className="shrink-0 min-h-[34px] px-3.5 rounded-xl bg-[#38AFFF] hover:bg-[#58BDFF] text-[#04101E] text-xs font-bold cursor-pointer"
                    >
                      {copy.claim}
                    </button>
                  ) : (
                    <span className="shrink-0 text-[11px] text-[#5C7297]">{copy.locked}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
