import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Layers, Sparkles, Trophy } from 'lucide-react';
import {
  AppLanguage,
  CreatureDefinition,
  OwnedCreature,
} from '../types/incubator';
import { TabInfoButton } from './TabInfoModal';
import { ArenaResultPayload } from './games/arenaShared';
import { JackpotRouletteGame } from './games/JackpotRouletteGame';
import { GiftUpgraderGame } from './games/GiftUpgraderGame';
import { CreatureFusionGame } from './games/CreatureFusionGame';
import { hapticImpact } from '../services/telegram';

export type ArenaGameId = 'jackpot' | 'upgrade' | 'fusion';

interface MiniGameViewProps {
  creaturesCatalog: CreatureDefinition[];
  collection: OwnedCreature[];
  balanceUsdt: number;
  userName: string;
  userHandle: string;
  language: AppLanguage;
  soundEnabled: boolean;
  onApplyArenaResult: (payload: ArenaResultPayload) => void;
  onFuseCreatures: (
    instanceIdA: string,
    instanceIdB: string
  ) => { ok: boolean; error?: string; resultCreature?: CreatureDefinition; serialNumber?: number };
  onGoToStore: () => void;
}

const GameCardArtwork: React.FC<{ id: ArenaGameId; accent: string; active: boolean }> = ({
  id,
  accent,
  active,
}) => {
  const opacity = active ? 0.34 : 0.18;
  if (id === 'jackpot') {
    return (
      <svg
        viewBox="0 0 140 110"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -bottom-4 w-28 h-24 sm:w-32 sm:h-28 transition-opacity duration-200"
        style={{ opacity }}
      >
        <circle cx="92" cy="70" r="44" stroke={accent} strokeWidth="2" strokeDasharray="7 5" />
        <circle cx="92" cy="70" r="30" stroke={accent} strokeWidth="2.5" />
        <circle cx="92" cy="70" r="14" stroke={accent} strokeWidth="1.5" />
        <path d="M92 22V32M92 108V118M44 70H54M130 70H140" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        <path d="M78 44L84 34L92 41L100 34L106 44H78Z" fill={accent} />
      </svg>
    );
  }
  if (id === 'upgrade') {
    return (
      <svg
        viewBox="0 0 140 110"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute -right-3 -bottom-3 w-28 h-24 sm:w-32 sm:h-28 transition-opacity duration-200"
        style={{ opacity }}
      >
        <path d="M44 92A48 48 0 0 1 132 70" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeDasharray="8 6" />
        <path d="M62 88L92 42L122 88H62Z" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
        <path d="M92 42V88M77 65H107" stroke={accent} strokeWidth="1.5" />
        <path d="M96 34L114 20M114 20H102M114 20V32" stroke="#22C55E" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 140 110"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute -right-3 -bottom-3 w-28 h-24 sm:w-32 sm:h-28 transition-opacity duration-200"
      style={{ opacity }}
    >
      <ellipse
        cx="90"
        cy="66"
        rx="42"
        ry="18"
        transform="rotate(-24 90 66)"
        stroke={accent}
        strokeWidth="2"
      />
      <ellipse
        cx="90"
        cy="66"
        rx="42"
        ry="18"
        transform="rotate(24 90 66)"
        stroke={accent}
        strokeWidth="2"
      />
      <circle cx="90" cy="66" r="11" fill={accent} fillOpacity="0.45" stroke={accent} strokeWidth="2" />
      <circle cx="52" cy="52" r="4" fill={accent} />
      <circle cx="126" cy="80" r="4" fill={accent} />
    </svg>
  );
};

export const MiniGameView: React.FC<MiniGameViewProps> = ({
  creaturesCatalog,
  collection,
  balanceUsdt,
  userName,
  userHandle,
  language,
  soundEnabled,
  onApplyArenaResult,
  onFuseCreatures,
  onGoToStore,
}) => {
  const isRu = language === 'ru';
  const [activeGame, setActiveGame] = useState<ArenaGameId>('jackpot');
  const [onlineCount, setOnlineCount] = useState(() => 28 + Math.floor(Math.random() * 14));

  useEffect(() => {
    const id = window.setInterval(() => {
      setOnlineCount((prev) => {
        const delta = Math.floor(Math.random() * 5) - 2;
        return Math.min(48, Math.max(18, prev + delta));
      });
    }, 6000);
    return () => window.clearInterval(id);
  }, []);

  const games: {
    id: ArenaGameId;
    title: string;
    sub: string;
    rule: string;
    accent: string;
    glowBg: string;
    borderActive: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'jackpot',
      title: isRu ? 'Джекпот' : 'Jackpot',
      sub: isRu ? 'Раунд 10с' : '10s Rounds',
      rule: isRu
        ? 'Ставьте до 5 фигурок каждые 10 секунд — победитель забирает весь банк.'
        : 'Stake up to 5 figurines every 10 seconds — the winner takes the entire pot.',
      accent: '#F59E0B',
      glowBg: 'radial-gradient(circle at 85% 15%, rgba(245,158,11,0.28), rgba(16,28,48,0) 70%)',
      borderActive: 'border-[#F59E0B]/80 shadow-[0_12px_30px_rgba(245,158,11,0.18)]',
      icon: Trophy,
    },
    {
      id: 'upgrade',
      title: isRu ? 'Апгрейд' : 'Upgrade',
      sub: isRu ? 'До 10x' : 'Up to 10x',
      rule: isRu
        ? 'Объединяйте до 6 фигурок в одну ставку и повышайте редкость на колесе шанса.'
        : 'Combine up to 6 figurines into one stake and spin the probability wheel up to 10x.',
      accent: '#38AFFF',
      glowBg: 'radial-gradient(circle at 85% 15%, rgba(56,175,255,0.28), rgba(16,28,48,0) 70%)',
      borderActive: 'border-[#38AFFF]/85 shadow-[0_12px_30px_rgba(56,175,255,0.2)]',
      icon: ArrowUpRight,
    },
    {
      id: 'fusion',
      title: isRu ? 'Скрещивание' : 'Fusion',
      sub: isRu ? '2 в 1' : '2 into 1',
      rule: isRu
        ? 'Скрещивайте любые 2 фигурки из инвентаря в новую модель без комиссии.'
        : 'Merge any 2 figurines from your Vault into a higher-tier collectible with zero fee.',
      accent: '#A855F7',
      glowBg: 'radial-gradient(circle at 85% 15%, rgba(168,85,247,0.3), rgba(16,28,48,0) 70%)',
      borderActive: 'border-[#A855F7]/80 shadow-[0_12px_30px_rgba(168,85,247,0.2)]',
      icon: Layers,
    },
  ];

  const activeMeta = games.find((g) => g.id === activeGame) || games[0];
  const ActiveIcon = activeMeta.icon;

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-5 pb-12 max-w-5xl mx-auto space-y-4 sm:space-y-5">
      {/* Clean Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#8CA3C7] font-mono-tabular">
            <span className="text-[#75C9FF] font-semibold">
              {isRu ? `Игроков онлайн: ${onlineCount}` : `Online players: ${onlineCount}`}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isRu ? `Фигурок: ${collection.length}` : `Vault: ${collection.length}`}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {isRu ? 'Игры' : 'Games'}
          </h1>
        </div>
        <TabInfoButton topic="game" language={language} />
      </div>

      {/* 3 Rich Illustrated Game Selector Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        {games.map((g) => {
          const Icon = g.icon;
          const active = activeGame === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                if (activeGame !== g.id) {
                  hapticImpact('light');
                  setActiveGame(g.id);
                }
              }}
              className={`group relative overflow-hidden min-h-[108px] sm:min-h-[124px] p-3 sm:p-4 rounded-2xl border text-left transition-all duration-200 active:scale-[0.98] cursor-pointer flex flex-col justify-between ${
                active
                  ? `bg-[#101C31] ${g.borderActive}`
                  : 'bg-[#0B1424] border-white/[0.08] hover:border-white/20 hover:bg-[#0F1B30]'
              }`}
            >
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
                  active ? 'opacity-100' : 'opacity-50 group-hover:opacity-80'
                }`}
                style={{ background: g.glowBg }}
              />

              <GameCardArtwork id={g.id} accent={g.accent} active={active} />

              {active && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3.5 top-0 h-[2.5px] rounded-full"
                  style={{ background: g.accent }}
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-1.5">
                <div
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center border transition-colors"
                  style={{
                    backgroundColor: active ? `${g.accent}24` : 'rgba(255,255,255,0.04)',
                    borderColor: active ? `${g.accent}60` : 'rgba(255,255,255,0.08)',
                    color: active ? g.accent : '#8CA3C7',
                  }}
                >
                  <Icon className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
                </div>
              </div>

              <div className="relative z-10 min-w-0 pt-2">
                <div className="font-display text-xs sm:text-base font-bold text-white truncate">
                  {g.title}
                </div>
                <div
                  className="text-[10px] sm:text-xs font-medium truncate mt-0.5"
                  style={{ color: active ? g.accent : '#8CA3C7' }}
                >
                  {g.sub}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Concise Spotlight Strip for Active Mode */}
      <div
        className="rounded-2xl px-4 py-3 border border-white/[0.07] bg-[#0B1424] flex items-center justify-between gap-3"
        style={{ backgroundImage: activeMeta.glowBg }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: `${activeMeta.accent}1E`,
              borderColor: `${activeMeta.accent}45`,
              color: activeMeta.accent,
            }}
          >
            <ActiveIcon className="w-4 h-4" />
          </div>
          <p className="text-xs text-[#C7D7F2] leading-snug">{activeMeta.rule}</p>
        </div>

        {collection.length === 0 && (
          <button
            type="button"
            onClick={onGoToStore}
            className="shrink-0 min-h-[34px] px-3 rounded-xl bg-[#2AABEE] text-[#04101E] text-[11px] font-display font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isRu ? 'Магазин' : 'Store'}</span>
          </button>
        )}
      </div>

      {/* Active Game Viewport */}
      {activeGame === 'jackpot' && (
        <JackpotRouletteGame
          collection={collection}
          creaturesCatalog={creaturesCatalog}
          userName={userName}
          userHandle={userHandle}
          language={language}
          soundEnabled={soundEnabled}
          onApplyArenaResult={onApplyArenaResult}
          onGoToStore={onGoToStore}
        />
      )}

      {activeGame === 'upgrade' && (
        <GiftUpgraderGame
          collection={collection}
          creaturesCatalog={creaturesCatalog}
          balanceUsdt={balanceUsdt}
          language={language}
          soundEnabled={soundEnabled}
          onApplyArenaResult={onApplyArenaResult}
          onGoToStore={onGoToStore}
        />
      )}

      {activeGame === 'fusion' && (
        <CreatureFusionGame
          collection={collection}
          creaturesCatalog={creaturesCatalog}
          language={language}
          soundEnabled={soundEnabled}
          onFuseCreatures={onFuseCreatures}
          onGoToStore={onGoToStore}
        />
      )}
    </div>
  );
};
