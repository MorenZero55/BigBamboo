import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Info, X } from 'lucide-react';
import { formatUsdt } from '../services/storage';
import { UsdtIcon, UsdtTag } from './UsdtBadge';

import { AppLanguage } from '../types/incubator';
import { useCopy } from '../services/i18n';

interface WalletModalProps {
  language: AppLanguage;
  initialMode: 'deposit' | 'withdraw';
  balanceUsdt: number;
  onClose: () => void;
  onDeposit: (amountUsdt: number) => void;
  onWithdraw: (amountUsdt: number, destination: string) => { ok: boolean; error?: string };
}

const PRESETS = [25, 100, 500, 2500];

export const WalletModal: React.FC<WalletModalProps> = ({
  language,
  initialMode,
  balanceUsdt,
  onClose,
  onDeposit,
  onWithdraw,
}) => {
  const copy = useCopy(language).wallet;
  const [mode, setMode] = useState<'deposit' | 'withdraw'>(initialMode);
  const [amountInput, setAmountInput] = useState('100');
  const [destination, setDestination] = useState('TON-USDT-WALLET');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(amountInput);
    if (!Number.isFinite(val) || val <= 0) {
      setFeedback(copy.invalidAmount);
      return;
    }

    if (mode === 'deposit') {
      onDeposit(val);
      onClose();
    } else {
      const res = onWithdraw(val, destination.trim() || 'TON-USDT-WALLET');
      if (!res.ok) {
        setFeedback(res.error || copy.withdrawFailed);
        return;
      }
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#0C1628] border border-white/10 p-5 sm:p-6 pb-safe space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#75C9FF]">
              {copy.network}
            </div>
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <UsdtIcon size={18} />
              <span>{copy.title}</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-[#101E33] p-4 flex items-center justify-between">
          <span className="text-xs text-[#8CA3C7]">{copy.available}</span>
          <UsdtTag
            amount={formatUsdt(balanceUsdt)}
            iconSize={15}
            className="text-lg font-bold text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#080F1B]">
          <button
            type="button"
            onClick={() => {
              setMode('deposit');
              setFeedback(null);
            }}
            className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'deposit' ? 'bg-[#38AFFF] text-[#04101E]' : 'text-[#8CA3C7]'
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            {copy.depositBtn}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('withdraw');
              setFeedback(null);
            }}
            className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'withdraw' ? 'bg-[#38AFFF] text-[#04101E]' : 'text-[#8CA3C7]'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            {copy.withdrawBtn}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'deposit' && (
            <div className="grid grid-cols-4 gap-2">
              {PRESETS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setAmountInput(String(amt))}
                  className={`h-9 rounded-xl text-xs font-mono-tabular font-semibold cursor-pointer ${
                    Number(amountInput) === amt
                      ? 'bg-[#38AFFF]/20 text-[#75C9FF] border border-[#38AFFF]'
                      : 'bg-[#122035] text-white'
                  }`}
                >
                  +{amt}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs text-[#8CA3C7] inline-flex items-center gap-1.5">
              <span>{copy.amount}</span>
              <UsdtIcon size={12} />
              <span>(USDT)</span>
            </label>
            <input
              type="number"
              step="any"
              min="1"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#080F1B] border border-white/10 text-sm font-mono-tabular text-white outline-none focus:border-[#38AFFF]"
            />
          </div>

          {mode === 'withdraw' && (
            <div className="space-y-1.5">
              <label className="text-xs text-[#8CA3C7]">{copy.destination}</label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#080F1B] border border-white/10 text-sm text-white outline-none focus:border-[#38AFFF]"
              />
            </div>
          )}

          {feedback && (
            <div className="rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-300">
              {feedback}
            </div>
          )}

          <div className="rounded-xl bg-[#101B2B] px-3 py-2.5 flex items-start gap-2 text-[11px] text-[#8CA3C7]">
            <Info className="w-4 h-4 text-[#75C9FF] shrink-0 mt-0.5" />
            <span>{copy.info}</span>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-2xl bg-[#38AFFF] hover:bg-[#57BDFF] text-[#04101E] font-display font-bold text-sm cursor-pointer transition-colors"
          >
            {mode === 'deposit' ? copy.confirmDeposit : copy.confirmWithdraw}
          </button>
        </form>
      </div>
    </div>
  );
};
