import React from 'react';
import { motion } from 'motion/react';
import { Award, Gift, X } from 'lucide-react';
import { AppLanguage, LevelRewardDefinition } from '../types/incubator';
import { useCopy } from '../services/i18n';
import { UsdtIcon } from './UsdtBadge';

interface LevelUpModalProps {
  language?: AppLanguage;
  levelDef: LevelRewardDefinition;
  alreadyClaimed: boolean;
  onClaimAndClose: (level: number) => void;
  onClose: () => void;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  language = 'en',
  levelDef,
  alreadyClaimed,
  onClaimAndClose,
  onClose,
}) => {
  const copy = useCopy(language).levels;
  return (
    <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-lg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-[#132542] to-[#0B1525] border border-[#38AFFF]/40 p-6 text-center space-y-5 shadow-[0_0_50px_rgba(56,175,255,0.25)]"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 text-white/80 hover:text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mx-auto w-16 h-16 rounded-2xl bg-[#38AFFF]/20 border border-[#38AFFF]/50 flex items-center justify-center text-[#75C9FF]">
          <Award className="w-8 h-8" />
        </div>

        <div className="space-y-1">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#75C9FF]">
            {copy.levelUpUnlocked}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {copy.level} {levelDef.level} · {levelDef.name}
          </h2>
          <p className="text-xs text-[#9BB2D6] inline-flex items-center justify-center gap-1 flex-wrap">
            <span>{levelDef.thresholdUsdt}</span>
            <UsdtIcon size={12} />
            <span>USDT</span>
          </p>
        </div>

        <div className="rounded-2xl bg-[#0B1525] border border-white/10 p-4 flex items-center gap-3 text-left">
          <div className="w-10 h-10 rounded-xl bg-[#F5B942]/15 text-[#F5B942] flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#7E94B8]">
              {copy.levelReward}
            </div>
            <div className="text-sm font-semibold text-white">{levelDef.rewardTitle}</div>
          </div>
        </div>

        {levelDef.enabled && !alreadyClaimed ? (
          <button
            type="button"
            onClick={() => onClaimAndClose(levelDef.level)}
            className="w-full min-h-[48px] rounded-2xl bg-[#38AFFF] hover:bg-[#58BDFF] text-[#04101E] font-display font-bold text-sm shadow-[0_0_24px_rgba(56,175,255,0.35)] cursor-pointer"
          >
            {copy.claimContinue}
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-2xl bg-[#1A2D4A] hover:bg-[#233B60] text-white font-display font-bold text-sm cursor-pointer"
          >
            {copy.awesome}
          </button>
        )}
      </motion.div>
    </div>
  );
};
