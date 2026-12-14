import React from 'react';
import { Award, Flame, Layers, PackageOpen, ShoppingBag, Tag, Trophy } from 'lucide-react';
import { ActivityEvent, AppLanguage, DemoUserSummary } from '../types/incubator';
import { formatUsdt, getRarityColor } from '../services/storage';
import { useCopy } from '../services/i18n';
import { UsdtTag } from './UsdtBadge';
import { TabInfoButton } from './TabInfoModal';

interface ActivityViewProps {
  events: ActivityEvent[];
  leaderboard: DemoUserSummary[];
  language: AppLanguage;
}

function formatLocalizedTime(ts: number, lang: AppLanguage, justNow: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return justNow;
  const min = Math.floor(diffSec / 60);
  if (min < 60) return lang === 'ru' ? `${min} мин` : `${min}m`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return lang === 'ru' ? `${hrs} ч` : `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return lang === 'ru' ? `${days} д` : `${days}d`;
}

export const ActivityView: React.FC<ActivityViewProps> = ({ events, leaderboard, language }) => {
  const copy = useCopy(language).subpages;
  const top3 = [...leaderboard]
    .sort((a, b) => b.dailyProfitUsdt - a.dailyProfitUsdt)
    .slice(0, 3);

  const getLocalizedAction = (action: ActivityEvent['action']): string => {
    switch (action) {
      case 'hatched':
        return copy.actionHatched;
      case 'purchased':
        return copy.actionPurchased;
      case 'sold':
        return copy.actionSold;
      case 'fused':
        return copy.actionFused;
      default:
        return action;
    }
  };

  const getActionIcon = (action: ActivityEvent['action'], color: string) => {
    if (action === 'leveled') return <Award className="w-4 h-4 text-[#F5B942]" />;
    if (action === 'purchased') return <ShoppingBag className="w-4 h-4" style={{ color }} />;
    if (action === 'sold') return <Tag className="w-4 h-4" style={{ color }} />;
    if (action === 'fused') return <Layers className="w-4 h-4" style={{ color }} />;
    return <PackageOpen className="w-4 h-4" style={{ color }} />;
  };

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-5 pb-12 max-w-5xl mx-auto space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="text-xs text-[#8CA3C7]">{copy.activityFeed}</div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {copy.liveActivity}
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded-lg bg-[#0D1624] border border-[#2AABEE]/25 text-[11px] font-semibold text-[#75C9FF] inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            {copy.realtime}
          </span>
          <TabInfoButton topic="activity" language={language} />
        </div>
      </div>

      {/* Top 3 Collectors Podium */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-display font-semibold uppercase tracking-wider text-[#9BB2D6]">
          <Trophy className="w-3.5 h-3.5 text-[#F5B942]" />
          <span>{copy.topCollectors}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {top3.map((u, idx) => (
            <div
              key={u.id}
              className="rounded-2xl bg-[#0D1624] p-4 flex items-center justify-between gap-3 border border-white/[0.07]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center font-display font-bold text-xs shrink-0 ${
                    idx === 0
                      ? 'bg-[#F5B942]/18 text-[#F5B942] border border-[#F5B942]/30'
                      : idx === 1
                      ? 'bg-[#94A3B8]/18 text-[#CBD5E1] border border-[#94A3B8]/25'
                      : 'bg-[#D97706]/18 text-[#FBBF24] border border-[#D97706]/25'
                  }`}
                >
                  #{idx + 1}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{u.name}</div>
                  <div className="text-[11px] text-[#7E94B8] truncate">{u.username}</div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <UsdtTag
                  amount={formatUsdt(u.dailyProfitUsdt)}
                  prefix="+"
                  iconSize={11}
                  className="text-xs font-bold text-emerald-400"
                  labelClassName="text-emerald-300"
                />
                <div className="text-[10px] text-[#7E94B8] mt-0.5">
                  {u.eggsOpened} {language === 'ru' ? 'яиц' : 'eggs'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Telegram Gift Market Live Feed */}
      <section className="rounded-3xl bg-[#0D1624] overflow-hidden border border-white/[0.07]">
        <div className="px-4 sm:px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between text-xs">
          <span className="font-semibold text-white inline-flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[#2AABEE]" />
            {copy.recentEvents}
          </span>
          <span className="text-[#7E94B8]">{copy.liveUpdates}</span>
        </div>

        <div className="divide-y divide-white/[0.05]">
          {events.map((ev) => {
            const rarityColor = ev.rarity ? getRarityColor(ev.rarity) : '#38AFFF';
            return (
              <div
                key={ev.id}
                className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                    style={{
                      backgroundColor: `${rarityColor}14`,
                      borderColor: `${rarityColor}2E`,
                    }}
                  >
                    {getActionIcon(ev.action, rarityColor)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-white truncate">
                      <span className="font-semibold">{ev.actorName}</span>{' '}
                      <span className="text-[#8CA3C7]">{getLocalizedAction(ev.action)}</span>{' '}
                      <span className="font-semibold" style={{ color: rarityColor }}>
                        {ev.subjectName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-[#7E94B8] mt-0.5">
                      <span>{ev.actorHandle}</span>
                      <span>·</span>
                      <span>{formatLocalizedTime(ev.createdAt, language, copy.justNow)}</span>
                    </div>
                  </div>
                </div>

                {(ev.simulatedValueUsdt !== undefined || ev.amountUsdt !== undefined) && (
                  <div className="text-right shrink-0">
                    <UsdtTag
                      amount={formatUsdt(ev.simulatedValueUsdt ?? ev.amountUsdt ?? 0)}
                      iconSize={11}
                      className="font-mono-tabular font-semibold text-[#75C9FF]"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
