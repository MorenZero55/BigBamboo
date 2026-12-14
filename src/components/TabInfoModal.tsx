import React, { useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { AppLanguage } from '../types/incubator';
import { useCopy } from '../services/i18n';
import { hapticImpact } from '../services/telegram';

export type InfoTopic =
  | 'shop'
  | 'vault'
  | 'game'
  | 'friends'
  | 'profile'
  | 'activity'
  | 'transactions';

interface TabInfoButtonProps {
  topic: InfoTopic;
  language: AppLanguage;
  className?: string;
}

export const TabInfoButton: React.FC<TabInfoButtonProps> = ({
  topic,
  language,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const info = useCopy(language).info;

  const contentMap: Record<
    InfoTopic,
    { title: string; desc: string; points: readonly string[] }
  > = {
    shop: { title: info.shopTitle, desc: info.shopDesc, points: info.shopPoints },
    vault: { title: info.vaultTitle, desc: info.vaultDesc, points: info.vaultPoints },
    game: { title: info.gameTitle, desc: info.gameDesc, points: info.gamePoints },
    friends: { title: info.friendsTitle, desc: info.friendsDesc, points: info.friendsPoints },
    profile: { title: info.profileTitle, desc: info.profileDesc, points: info.profilePoints },
    activity: { title: info.activityTitle, desc: info.activityDesc, points: info.activityPoints },
    transactions: {
      title: info.transactionsTitle,
      desc: info.transactionsDesc,
      points: info.transactionsPoints,
    },
  };

  const entry = contentMap[topic];

  return (
    <>
      <button
        type="button"
        aria-label={entry.title}
        onClick={() => {
          hapticImpact('light');
          setOpen(true);
        }}
        className={`w-8 h-8 rounded-full bg-[#132033] hover:bg-[#1A2C46] border border-white/10 text-[#86A3CC] hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${className}`}
      >
        <Info className="w-4 h-4" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#0D1624] border border-white/10 p-5 sm:p-6 pb-safe space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#2AABEE]/15 border border-[#2AABEE]/30 flex items-center justify-center shrink-0">
                  <Info className="w-4 h-4 text-[#38AFFF]" />
                </div>
                <h2 className="font-display text-base sm:text-lg font-bold text-white leading-snug">
                  {entry.title}
                </h2>
              </div>

              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpen(false)}
                className="w-9 h-9 rounded-xl bg-[#152236] hover:bg-[#1D2E47] text-[#9BB2D6] hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[#A5BBE0] leading-relaxed">
              {entry.desc}
            </p>

            <div className="rounded-2xl bg-[#080F1A] border border-white/[0.06] divide-y divide-white/[0.05]">
              {entry.points.map((pt, idx) => (
                <div key={idx} className="px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#D5E3FA]">
                  <CheckCircle2 className="w-4 h-4 text-[#38AFFF] shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full min-h-[44px] rounded-2xl bg-[#38AFFF] hover:bg-[#58BDFF] text-[#04101E] font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors"
            >
              {info.gotIt}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
