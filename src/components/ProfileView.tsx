import React, { useEffect, useState } from 'react';
import {
  Activity,
  BadgeCheck,
  Check,
  ChevronRight,
  Clock,
  Crown,
  Disc,
  FastForward,
  Globe,
  Music,
  Receipt,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AppLanguage,
  AppState,
  AppTab,
  CreatureDefinition,
  LevelRewardDefinition,
  MusicTrackId,
} from '../types/incubator';
import { UserLevelInfo, formatUsdt } from '../services/storage';
import { useCopy } from '../services/i18n';
import { MUSIC_TRACKS } from '../services/sound';
import { LevelInfoModal } from './LevelInfoModal';
import { UsdtIcon, UsdtTag } from './UsdtBadge';
import { TabInfoButton } from './TabInfoModal';
import { hapticNotification } from '../services/telegram';

interface ProfileViewProps {
  state: AppState;
  levelInfo: UserLevelInfo;
  levelsConfig: LevelRewardDefinition[];
  creaturesCatalog: CreatureDefinition[];
  onNavigate: (tab: AppTab) => void;
  onClaimLevelReward: (level: number) => void;
  onFinishAllEggTimers: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onSelectMusicTrack: (track: MusicTrackId) => void;
  onChangeLanguage: (lang: AppLanguage) => void;
  onResetDemo: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  state,
  levelInfo,
  levelsConfig,
  creaturesCatalog,
  onNavigate,
  onClaimLevelReward,
  onFinishAllEggTimers,
  onToggleSound,
  onToggleMusic,
  onSelectMusicTrack,
  onChangeLanguage,
  onResetDemo,
}) => {
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [timersDoneToast, setTimersDoneToast] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const { user, collection, activeEggs, transactions, soundEnabled, musicEnabled, musicTrack, language } = state;
  const copy = useCopy(language).profile;
  const initial = (user.name || 'U').trim().charAt(0).toUpperCase();

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const portfolioValueUsdt = collection.reduce((sum, item) => {
    const def = creaturesCatalog.find((c) => c.id === item.creatureId);
    return sum + (def?.estimatedValueUsdt || 0);
  }, 0);

  const runningTimersCount = activeEggs.filter((e) => e.endsAt > now).length;

  const tierLabel =
    user.tier === 'PREMIUM_UNLIMITED'
      ? copy.tierUnlimited
      : user.tier === 'PREMIUM'
      ? copy.tierPro
      : copy.tierFree;

  const menuItems: {
    tab: AppTab;
    label: string;
    sub: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }[] = [
    {
      tab: 'roulette',
      label: copy.dailyRoulette,
      sub: copy.dailyRouletteSub,
      icon: Disc,
      accent: 'text-[#38AFFF]',
    },
    {
      tab: 'premium',
      label: copy.tiers,
      sub: tierLabel,
      icon: Crown,
      accent: 'text-amber-400',
    },
    {
      tab: 'activity',
      label: copy.liveActivity,
      sub: copy.liveActivitySub,
      icon: Activity,
      accent: 'text-emerald-400',
    },
    {
      tab: 'transactions',
      label: copy.transactions,
      sub: `${transactions.length} ${copy.ledgerRecords}`,
      icon: Receipt,
      accent: 'text-[#75C9FF]',
    },
    {
      tab: 'admin',
      label: copy.adminStudio,
      sub: copy.adminStudioSub,
      icon: Settings,
      accent: 'text-violet-400',
    },
  ];

  const handleFinishAllTimersClick = () => {
    if (runningTimersCount <= 0) return;
    onFinishAllEggTimers();
    hapticNotification('success');
    setTimersDoneToast(true);
    window.setTimeout(() => setTimersDoneToast(false), 2200);
  };

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-5 pb-12 max-w-2xl mx-auto space-y-4">
      {/* Structured Identity & Level Card */}
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] overflow-hidden">
        <div className="p-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {user.photoUrl ? (
              <img
                src={user.photoUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-[#38AFFF]/40 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#2AABEE] to-[#1D74D4] flex items-center justify-center font-display text-xl font-bold text-white shrink-0">
                {initial}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                  {user.name}
                </h1>
                <BadgeCheck className="w-4 h-4 text-[#38AFFF] shrink-0" />
              </div>
              <div className="text-xs text-[#7E94B8] truncate mt-0.5">{user.username}</div>
            </div>
          </div>

          <TabInfoButton topic="profile" language={language} />
        </div>

        {/* Clean Structured Profile Fields */}
        <div className="grid grid-cols-2 border-t border-white/[0.06] divide-x divide-white/[0.06]">
          <div className="px-5 py-3">
            <div className="text-[11px] text-[#7E94B8]">{copy.accountIdLabel}</div>
            <div className="font-mono-tabular text-xs sm:text-sm font-semibold text-[#75C9FF] mt-0.5 truncate">
              {user.id}
            </div>
          </div>
          <div className="px-5 py-3">
            <div className="text-[11px] text-[#7E94B8]">{copy.statusLabel}</div>
            <div className="text-xs sm:text-sm font-semibold text-white mt-0.5 truncate">
              {tierLabel}
            </div>
          </div>
        </div>

        {/* Collector Level Progress Row */}
        <button
          type="button"
          onClick={() => setShowLevelModal(true)}
          className="w-full px-5 py-4 border-t border-white/[0.06] text-left space-y-2 hover:bg-white/[0.02] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs gap-2">
            <span className="font-semibold text-white group-hover:text-[#75C9FF] transition-colors">
              {copy.rank} {levelInfo.current.level} · {levelInfo.current.name}
            </span>
            <span className="inline-flex items-center gap-1 text-[#75C9FF] font-mono-tabular shrink-0">
              {levelInfo.claimableLevels.length > 0 ? (
                <span className="font-semibold text-emerald-400">
                  {levelInfo.claimableLevels.length} {copy.rewardReady}
                </span>
              ) : levelInfo.next ? (
                <>
                  <span>{formatUsdt(levelInfo.neededForNextUsdt)}</span>
                  <UsdtIcon size={11} />
                  <span className="text-[#7E94B8]">{copy.left}</span>
                </>
              ) : (
                <span>{copy.maxRank}</span>
              )}
              <ChevronRight className="w-3.5 h-3.5 text-[#5D7499] group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2AABEE] to-[#75C9FF] transition-all duration-500"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </button>
      </section>

      {/* Account Statistics Structured Fields */}
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] overflow-hidden">
        <div className="px-5 py-3 border-b border-white/[0.06] text-[11px] uppercase tracking-wider font-semibold text-[#7E94B8]">
          {copy.accountStats}
        </div>
        <div className="grid grid-cols-2 divide-x divide-y divide-white/[0.06]">
          <div className="px-5 py-3.5">
            <div className="text-xs text-[#7E94B8]">{copy.figurinesInVault}</div>
            <div className="font-mono-tabular text-xl font-bold text-white mt-1">
              {collection.length}
            </div>
          </div>

          <div className="px-5 py-3.5">
            <div className="text-xs text-[#7E94B8]">{copy.totalValuation}</div>
            <div className="mt-1">
              <UsdtTag
                amount={formatUsdt(portfolioValueUsdt)}
                iconSize={15}
                className="text-xl font-bold text-emerald-400"
                labelClassName="text-emerald-300 text-xs"
              />
            </div>
          </div>

          <div className="px-5 py-3.5">
            <div className="text-xs text-[#7E94B8]">{copy.eggsOpenedLabel}</div>
            <div className="font-mono-tabular text-xl font-bold text-[#75C9FF] mt-1">
              {user.stats.eggsOpened}
            </div>
          </div>

          <div className="px-5 py-3.5">
            <div className="text-xs text-[#7E94B8]">{copy.eggSpend}</div>
            <div className="mt-1">
              <UsdtTag
                amount={formatUsdt(user.stats.totalUsdtSpentOnEggs)}
                iconSize={15}
                className="text-xl font-bold text-white"
                labelClassName="text-[#75C9FF] text-xs"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Dedicated Egg Timers Early Completion Action + Grouped Menu List */}
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] divide-y divide-white/[0.05] overflow-hidden">
        <button
          type="button"
          disabled={runningTimersCount <= 0}
          onClick={handleFinishAllTimersClick}
          className={`w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left transition-colors ${
            runningTimersCount > 0
              ? 'hover:bg-white/[0.03] active:bg-white/[0.05] cursor-pointer'
              : 'opacity-65 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#2AABEE]/15 flex items-center justify-center shrink-0">
              <FastForward className="w-4 h-4 text-[#38AFFF]" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">{copy.finishTimers}</div>
              <div className="text-[11px] text-[#7389AC] truncate">
                {timersDoneToast
                  ? copy.timersFinished
                  : runningTimersCount > 0
                  ? `${copy.finishTimersActive}: ${runningTimersCount}`
                  : copy.noActiveTimers}
              </div>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 ${
              timersDoneToast
                ? 'bg-emerald-500/20 text-emerald-300'
                : runningTimersCount > 0
                ? 'bg-[#2AABEE] text-[#04101E]'
                : 'bg-[#142236] text-[#6F86AA]'
            }`}
          >
            {timersDoneToast ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{copy.doneLabel}</span>
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5" />
                <span>{copy.finishTimersBtn}</span>
              </>
            )}
          </span>
        </button>

        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => onNavigate(item.tab)}
              className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.025] active:bg-white/[0.04] transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#142236] flex items-center justify-center shrink-0">
                  <Icon className={`w-4 h-4 ${item.accent}`} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white truncate">{item.label}</div>
                  <div className="text-[11px] text-[#7389AC] truncate">{item.sub}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#4B6185] shrink-0" />
            </button>
          );
        })}
      </section>

      {/* Settings */}
      <section className="rounded-3xl bg-[#0D1624] border border-white/[0.07] divide-y divide-white/[0.05] overflow-hidden">
        <div className="px-4 sm:px-5 py-2.5 text-[11px] uppercase tracking-wider font-semibold text-[#7E94B8]">
          {copy.settings}
        </div>

        <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#142236] flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4 text-[#75C9FF]" />
            </div>
            <span className="text-sm font-medium text-white">{copy.language}</span>
          </div>

          <div className="inline-flex rounded-xl bg-[#080F1A] p-1 gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onChangeLanguage('ru')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                language === 'ru'
                  ? 'bg-[#2AABEE] text-[#04101E]'
                  : 'text-[#7E94B8] hover:text-white'
              }`}
            >
              RU
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                language === 'en'
                  ? 'bg-[#2AABEE] text-[#04101E]'
                  : 'text-[#7E94B8] hover:text-white'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3.5 space-y-3">
          <button
            type="button"
            onClick={onToggleMusic}
            className="w-full flex items-center justify-between gap-3 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#142236] flex items-center justify-center shrink-0">
                <Music className={`w-4 h-4 ${musicEnabled ? 'text-[#2AABEE]' : 'text-[#6F86AA]'}`} />
              </div>
              <span className="text-sm font-medium text-white">{copy.bgMusic}</span>
            </div>

            <span
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                musicEnabled
                  ? 'bg-[#2AABEE]/20 text-[#75C9FF]'
                  : 'bg-[#152236] text-[#6F86AA]'
              }`}
            >
              {musicEnabled ? copy.on : copy.off}
            </span>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {MUSIC_TRACKS.map((track) => {
              const selected = musicTrack === track.id;
              const playing = musicEnabled && selected;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectMusicTrack(track.id)}
                  className={`px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    playing
                      ? 'bg-[#142947] border-[#38AFFF]/70 text-white'
                      : selected
                      ? 'bg-[#101C2F] border-white/15 text-[#CBD8EE]'
                      : 'bg-[#080F1A] border-white/[0.06] text-[#9EB3D6] hover:border-white/15'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">
                      {language === 'ru' ? track.nameRu : track.nameEn}
                    </div>
                    <div className="text-[10px] text-[#7E94B8] truncate mt-0.5">
                      {language === 'ru' ? track.descRu : track.descEn}
                    </div>
                  </div>
                  {playing && <Check className="w-3.5 h-3.5 text-[#38AFFF] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#142236] flex items-center justify-center shrink-0">
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#2AABEE]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#6F86AA]" />
              )}
            </div>
            <span className="text-sm font-medium text-white">{copy.soundEffects}</span>
          </div>

          <span
            className={`px-3 py-1 rounded-lg text-xs font-semibold ${
              soundEnabled
                ? 'bg-[#2AABEE]/20 text-[#75C9FF]'
                : 'bg-[#152236] text-[#6F86AA]'
            }`}
          >
            {soundEnabled ? copy.on : copy.off}
          </span>
        </button>
      </section>

      <div className="flex justify-end px-1">
        <button
          type="button"
          onClick={onResetDemo}
          className="min-h-[44px] px-4 rounded-xl bg-[#0D1624] border border-white/[0.07] hover:border-red-500/30 text-xs font-medium text-red-300/90 hover:text-red-300 inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{copy.resetAccount}</span>
        </button>
      </div>

      {showLevelModal && (
        <LevelInfoModal
          language={language}
          levelInfo={levelInfo}
          levelsConfig={levelsConfig}
          claimedLevelRewards={user.claimedLevelRewards}
          onClaimLevelReward={onClaimLevelReward}
          onClose={() => setShowLevelModal(false)}
        />
      )}
    </div>
  );
};
