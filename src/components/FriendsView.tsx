import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Gift,
  Link2,
  Send,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { AppLanguage, ReferralFriend, ReferralHistoryItem } from '../types/incubator';
import {
  formatUsdt,
  getReferralShareInfo,
} from '../services/storage';
import { useCopy } from '../services/i18n';
import { UsdtIcon, UsdtTag } from './UsdtBadge';
import { hapticImpact, openTelegramShare } from '../services/telegram';
import { TabInfoButton } from './TabInfoModal';

interface FriendsViewProps {
  language: AppLanguage;
  referralCode: string;
  referralBalanceUsdt: number;
  friends: ReferralFriend[];
  history: ReferralHistoryItem[];
  onWithdrawReferralToMain: () => void;
}

export const FriendsView: React.FC<FriendsViewProps> = ({
  language,
  referralCode,
  referralBalanceUsdt,
  friends,
  history,
  onWithdrawReferralToMain,
}) => {
  const copy = useCopy(language).friends;
  const [copied, setCopied] = useState(false);
  const [sectionTab, setSectionTab] = useState<'network' | 'payouts'>('network');

  const shareInfo = useMemo(() => getReferralShareInfo(friends.length), [friends.length]);

  const shareLink = `https://t.me/IncubatorGiftBot?start=${referralCode}`;
  const telegramShareText =
    language === 'ru'
      ? 'Открывай коллекционные 3D-яйца и получай редких героев в INCUBATOR!'
      : 'Hatch collectible 3D eggs and earn USDT rewards on INCUBATOR!';
  const telegramShareUrl = `https://t.me/share/url?url=${encodeURIComponent(
    shareLink
  )}&text=${encodeURIComponent(telegramShareText)}`;

  const totalEarnedUsdt = useMemo(
    () => friends.reduce((sum, f) => sum + f.bonusEarnedUsdt, 0),
    [friends]
  );

  const progressPct = useMemo(() => {
    if (!shareInfo.next) return 100;
    const prevMin = shareInfo.tier.minFriends;
    const span = Math.max(1, shareInfo.next.minFriends - prevMin);
    const done = Math.max(0, friends.length - prevMin);
    return Math.min(100, Math.max(10, Math.round((done / span) * 100)));
  }, [friends.length, shareInfo]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareLink);
    } catch {
      // Fallback copy confirmation
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-5 pb-12 max-w-3xl mx-auto space-y-4">
      {/* Header + Info Trigger */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="text-xs font-medium text-[#75C9FF]">{copy.badge}</div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {copy.title}
          </h1>
        </div>
        <TabInfoButton topic="friends" language={language} />
      </div>

      {/* Main Partner Earnings & Rate Card */}
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#7E94B8] font-medium">{copy.availableToClaim}</span>
              <span className="px-2 py-0.5 rounded-md bg-[#2AABEE]/15 text-[#75C9FF] font-mono-tabular font-semibold text-[11px]">
                {copy.revShare}: {shareInfo.ratePct}%
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <UsdtIcon size={24} />
              <span className="font-display font-mono-tabular text-3xl sm:text-4xl font-bold text-white tracking-tight">
                {formatUsdt(referralBalanceUsdt)}
              </span>
              <span className="text-sm font-semibold text-[#75C9FF]">USDT</span>
            </div>
          </div>

          <button
            type="button"
            disabled={referralBalanceUsdt <= 0}
            onClick={onWithdrawReferralToMain}
            className={`min-h-[46px] px-5 rounded-2xl font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 ${
              referralBalanceUsdt > 0
                ? 'bg-[#2AABEE] hover:bg-[#46BAFA] active:scale-[0.98] text-[#04101E]'
                : 'bg-[#142236] text-[#5D7499] cursor-not-allowed'
            }`}
          >
            <Wallet className="w-4 h-4" />
            <span>{copy.claimToWallet}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        {/* Two Simple Key Totals */}
        <div className="grid grid-cols-2 divide-x divide-white/[0.07] pt-4 border-t border-white/[0.06] text-xs">
          <div className="pr-3">
            <div className="text-[#7E94B8]">{copy.invitedFriends}</div>
            <div className="font-mono-tabular text-lg font-bold text-white mt-0.5">
              {friends.length}
            </div>
          </div>
          <div className="pl-4">
            <div className="text-[#7E94B8]">{copy.totalEarned}</div>
            <div className="mt-0.5">
              <UsdtTag
                amount={formatUsdt(totalEarnedUsdt)}
                iconSize={13}
                className="text-lg font-bold text-emerald-400"
                labelClassName="text-emerald-300"
              />
            </div>
          </div>
        </div>

        {/* Clean Progress Bar to Next % Tier */}
        <div className="pt-3.5 border-t border-white/[0.06] space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#9AB3D9] font-medium">
              {shareInfo.next
                ? `${copy.nextTierPrefix} ${shareInfo.neededFriends} ${copy.nextTierSuffix} ${shareInfo.next.ratePct}%`
                : copy.maxTierReached}
            </span>
            <span className="font-mono-tabular text-[11px] font-semibold text-[#75C9FF]">
              20% / 30% / 40% / 50%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2AABEE] to-[#75C9FF] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Clear 3-Step Visual Explainer */}
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-[#080F1A] border border-white/[0.05] p-3 space-y-1.5">
            <div className="w-8 h-8 rounded-xl bg-[#2AABEE]/15 text-[#75C9FF] flex items-center justify-center mx-auto">
              <Link2 className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-semibold text-white leading-snug">{copy.step1}</div>
          </div>
          <div className="rounded-2xl bg-[#080F1A] border border-white/[0.05] p-3 space-y-1.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-semibold text-white leading-snug">{copy.step2}</div>
          </div>
          <div className="rounded-2xl bg-[#080F1A] border border-white/[0.05] p-3 space-y-1.5">
            <div className="w-8 h-8 rounded-xl bg-amber-400/15 text-amber-300 flex items-center justify-center mx-auto">
              <Gift className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-semibold text-white leading-snug">{copy.step3}</div>
          </div>
        </div>

        <p className="text-xs text-[#9AB3D9] leading-relaxed px-1">{copy.earnDesc}</p>
      </section>

      {/* Clean Invite Link & 2 Action Buttons */}
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm sm:text-base font-semibold text-white">
            {copy.yourLink}
          </h2>
          <span className="font-mono-tabular text-xs font-semibold text-[#75C9FF] bg-[#142236] px-2.5 py-1 rounded-lg">
            {referralCode}
          </span>
        </div>

        <div className="min-h-[44px] px-3.5 rounded-xl bg-[#080F1A] border border-white/[0.07] flex items-center text-xs font-mono-tabular text-[#A9C0E2] truncate">
          {shareLink}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={telegramShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              hapticImpact('light');
              if (openTelegramShare(shareLink, telegramShareText)) {
                e.preventDefault();
              }
            }}
            className="min-h-[46px] px-4 rounded-xl bg-[#2AABEE] hover:bg-[#46BAFA] text-[#04101E] text-xs sm:text-sm font-display font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4 shrink-0" />
            <span>{copy.share}</span>
          </a>

          <button
            type="button"
            onClick={() => {
              hapticImpact('light');
              handleCopy();
            }}
            className="min-h-[46px] px-4 rounded-xl bg-[#142236] hover:bg-[#1B2F4B] border border-white/[0.07] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <Copy className="w-4 h-4 text-[#75C9FF] shrink-0" />
            )}
            <span>{copied ? copy.copied : copy.copy}</span>
          </button>
        </div>
      </section>

      {/* Friends & Payouts List */}
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-white/[0.06] flex items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-[#080F1A] p-1 gap-1">
            <button
              type="button"
              onClick={() => setSectionTab('network')}
              className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                sectionTab === 'network'
                  ? 'bg-[#172842] text-white'
                  : 'text-[#7E94B8] hover:text-white'
              }`}
            >
              {copy.network} ({friends.length})
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('payouts')}
              className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                sectionTab === 'payouts'
                  ? 'bg-[#172842] text-white'
                  : 'text-[#7E94B8] hover:text-white'
              }`}
            >
              {copy.payouts} ({history.length})
            </button>
          </div>
          <Users className="w-4 h-4 text-[#5D7499] hidden sm:block" />
        </div>

        {sectionTab === 'network' ? (
          friends.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#7E94B8]">{copy.noFriends}</div>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {friends.map((f) => {
                const initials = f.name.trim().charAt(0).toUpperCase();
                return (
                  <div
                    key={f.id}
                    className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#15253D] border border-white/[0.08] flex items-center justify-center font-display font-bold text-xs text-[#75C9FF] shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{f.name}</div>
                        <div className="text-[11px] text-[#7E94B8] truncate">
                          {f.handle} · {f.eggsHatched} {copy.eggsHatched}
                        </div>
                      </div>
                    </div>

                    <UsdtTag
                      amount={formatUsdt(f.bonusEarnedUsdt)}
                      prefix="+"
                      iconSize={12}
                      className="font-mono-tabular font-bold text-emerald-400 shrink-0"
                      labelClassName="text-emerald-300"
                    />
                  </div>
                );
              })}
            </div>
          )
        ) : history.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#7E94B8]">{copy.noPayouts}</div>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {history.map((item) => (
              <div
                key={item.id}
                className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-white truncate">{item.title}</div>
                  <div className="text-[11px] text-[#7E94B8] mt-0.5">
                    {new Date(item.createdAt).toLocaleDateString()} ·{' '}
                    {item.kind === 'reward' ? copy.commission : copy.walletClaim}
                  </div>
                </div>
                <UsdtTag
                  amount={formatUsdt(item.amountUsdt)}
                  prefix="+"
                  iconSize={12}
                  className={`font-mono-tabular font-bold shrink-0 ${
                    item.kind === 'reward' ? 'text-emerald-400' : 'text-[#75C9FF]'
                  }`}
                  labelClassName={item.kind === 'reward' ? 'text-emerald-300' : 'text-[#75C9FF]'}
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
