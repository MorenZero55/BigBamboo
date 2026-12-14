import React from 'react';
import { Home, ShoppingBag, Grid3X3, Gamepad2, Users, User } from 'lucide-react';
import { AppLanguage, AppTab } from '../types/incubator';
import { useCopy } from '../services/i18n';

interface BottomNavProps {
  activeTab: AppTab;
  language: AppLanguage;
  readyCount: number;
  collectionCount: number;
  claimableRewardsCount: number;
  onSelect: (tab: AppTab) => void;
}

const ITEMS: { id: AppTab; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', icon: Home },
  { id: 'shop', icon: ShoppingBag },
  { id: 'collection', icon: Grid3X3 },
  { id: 'game', icon: Gamepad2 },
  { id: 'friends', icon: Users },
  { id: 'profile', icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  language,
  readyCount,
  collectionCount,
  claimableRewardsCount,
  onSelect,
}) => {
  const navCopy = useCopy(language).nav;

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-[#080F1B]/95 pb-safe border-t border-white/[0.07]">
      <div className="max-w-2xl mx-auto h-14 sm:h-16 px-1.5 sm:px-2 flex items-center justify-between gap-0.5">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeTab === item.id ||
            (item.id === 'profile' &&
              ['premium', 'transactions', 'admin', 'roulette', 'activity'].includes(activeTab));

          const badge =
            item.id === 'home' && readyCount > 0
              ? readyCount
              : item.id === 'collection' && collectionCount > 0
              ? collectionCount
              : item.id === 'profile' && claimableRewardsCount > 0
              ? claimableRewardsCount
              : null;

          const label = navCopy[item.id as keyof typeof navCopy] || item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 sm:gap-1 px-0.5 sm:px-2 py-1.5 rounded-xl min-h-[46px] active:scale-[0.95] transition-all cursor-pointer ${
                isActive ? 'text-[#38AFFF]' : 'text-[#7389AC] hover:text-[#BFD5F5]'
              }`}
            >
              <div className="relative">
                <Icon className={`w-[19px] h-[19px] sm:w-5 sm:h-5 ${isActive ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
                {badge !== null && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-mono-tabular font-bold flex items-center justify-center ${
                      item.id === 'home' || item.id === 'profile'
                        ? 'bg-[#38AFFF] text-[#05101E]'
                        : 'bg-[#172844] text-[#9CC7F8]'
                    }`}
                  >
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </div>
              <span className="text-[9.5px] sm:text-[10px] font-medium tracking-tight truncate max-w-full">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
