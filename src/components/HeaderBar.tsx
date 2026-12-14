import React from 'react';
import { Plus } from 'lucide-react';
import { AppTab } from '../types/incubator';
import { formatUsdt } from '../services/storage';
import { UsdtIcon } from './UsdtBadge';

interface HeaderBarProps {
  balanceUsdt: number;
  onNavigate: (tab: AppTab) => void;
  onOpenWallet: (mode: 'deposit' | 'withdraw') => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  balanceUsdt,
  onNavigate,
  onOpenWallet,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full pt-safe bg-[#080F1B]/95 border-b border-white/[0.06]">
      <div className="max-w-6xl mx-auto h-13 sm:h-14 px-3.5 sm:px-6 flex items-center justify-between gap-3">
        {/* Plain Egg Outline Logo */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="group min-h-[40px] flex items-center gap-2 cursor-pointer shrink-0 active:scale-[0.98] transition-transform"
        >
          <svg
            width="21"
            height="25"
            viewBox="0 0 24 28"
            fill="none"
            aria-hidden="true"
            className="text-[#75C9FF] group-hover:text-white transition-colors"
          >
            <path
              d="M12 2.5C7.6 2.5 3.8 9.2 3.8 16.2C3.8 21.6 7.3 25.5 12 25.5C16.7 25.5 20.2 21.6 20.2 16.2C20.2 9.2 16.4 2.5 12 2.5Z"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-display text-base sm:text-[17px] font-bold tracking-[0.09em] text-white whitespace-nowrap">
            INCUBATOR
          </span>
        </button>

        {/* Right: Single Virtual USDT Balance with USDT Coin Icon */}
        <div className="flex items-center shrink-0">
          <div className="flex items-center rounded-xl bg-[#101B2B] border border-white/[0.08] pl-2.5 pr-1 py-1 gap-2">
            <UsdtIcon size={15} />
            <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-white whitespace-nowrap">
              {formatUsdt(balanceUsdt)} <span className="text-[#75C9FF] text-[11px]">USDT</span>
            </span>
            <button
              type="button"
              onClick={() => onOpenWallet('deposit')}
              aria-label="Deposit USDT"
              className="w-7 h-7 rounded-lg bg-[#38AFFF] hover:bg-[#5EC0FF] active:scale-[0.95] text-[#04101E] flex items-center justify-center transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.7]" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
