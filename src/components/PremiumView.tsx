import React from 'react';
import { Check, Crown, ShieldCheck, Zap } from 'lucide-react';
import { AppLanguage, PremiumTierConfig, PremiumTierId } from '../types/incubator';
import { formatUsdt } from '../services/storage';
import { useCopy } from '../services/i18n';
import { UsdtTag } from './UsdtBadge';

interface PremiumViewProps {
  currentTier: PremiumTierId;
  configs: Record<PremiumTierId, PremiumTierConfig>;
  balanceUsdt: number;
  language: AppLanguage;
  onUpgradeTier: (tier: PremiumTierId) => { ok: boolean; error?: string };
}

export const PremiumView: React.FC<PremiumViewProps> = ({
  currentTier,
  configs,
  balanceUsdt,
  language,
  onUpgradeTier,
}) => {
  const copy = useCopy(language).subpages;
  const tiers: PremiumTierConfig[] = [
    configs.FREE,
    configs.PREMIUM,
    configs.PREMIUM_UNLIMITED,
  ];

  const [msg, setMsg] = React.useState<string | null>(null);

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 pb-10 max-w-5xl mx-auto space-y-6">
      <div className="space-y-1">
        <div className="text-xs text-[#8CA3C7]">
          {copy.tiersSub}
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
          {copy.tiersTitle}
        </h1>
      </div>

      {msg && (
        <div className="rounded-2xl bg-[#101B2B] border border-[#38AFFF]/40 px-4 py-3 text-xs text-[#75C9FF]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {tiers.map((tier) => {
          const isCurrent = currentTier === tier.id;
          const canAfford = balanceUsdt >= tier.upgradePriceUsdt;
          return (
            <div
              key={tier.id}
              className={`rounded-3xl p-5 flex flex-col justify-between space-y-5 border ${
                isCurrent
                  ? 'bg-[#132238] border-[#38AFFF]'
                  : 'bg-[#101B2B] border-white/[0.06]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2 font-display text-lg font-bold text-white">
                    {tier.id === 'PREMIUM_UNLIMITED' ? (
                      <Crown className="w-5 h-5 text-[#F5B942]" />
                    ) : tier.id === 'PREMIUM' ? (
                      <Zap className="w-5 h-5 text-[#38AFFF]" />
                    ) : (
                      <ShieldCheck className="w-5 h-5 text-[#8CA3C7]" />
                    )}
                    <span>{tier.name}</span>
                  </div>
                  {isCurrent && (
                    <span className="px-2 py-0.5 rounded-md bg-[#38AFFF]/20 text-[#75C9FF] text-[10px] font-bold">
                      {copy.active}
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#8CA3C7]">{tier.tagline}</p>

                <div className="font-mono-tabular text-2xl font-bold text-white">
                  {tier.upgradePriceUsdt === 0 ? (
                    copy.free
                  ) : (
                    <UsdtTag amount={formatUsdt(tier.upgradePriceUsdt)} iconSize={18} />
                  )}
                </div>

                <ul className="space-y-2 text-xs text-[#BDD1F0] pt-1">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#38AFFF]" />
                    <span>
                      {copy.activeEggs}:{' '}
                      {tier.maxActiveEggs === null ? copy.unlimited : tier.maxActiveEggs}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#38AFFF]" />
                    <span>{copy.purchaseCooldown}: {tier.purchaseCooldownSec}s</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#38AFFF]" />
                    <span className="inline-flex items-center gap-1 flex-wrap">
                      <span>{copy.dailyLimit}:</span>
                      <UsdtTag amount={formatUsdt(tier.dailySpendLimitUsdt)} iconSize={11} />
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || !canAfford}
                onClick={() => {
                  const res = onUpgradeTier(tier.id);
                  setMsg(
                    res.ok
                      ? `${tier.name} · USDT`
                      : res.error || 'Upgrade failed.'
                  );
                }}
                className={`w-full min-h-[44px] rounded-2xl font-display font-bold text-xs cursor-pointer ${
                  isCurrent
                    ? 'bg-[#0B1525] text-[#75C9FF] cursor-default'
                    : canAfford
                    ? 'bg-[#38AFFF] hover:bg-[#58BDFF] text-[#04101E]'
                    : 'bg-[#17253B] text-[#6B82A6] cursor-not-allowed'
                }`}
              >
                {isCurrent
                  ? copy.currentPlan
                  : canAfford
                  ? `${copy.selectTier} ${tier.name}`
                  : copy.insufficientUsdt}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
