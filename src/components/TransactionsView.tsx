import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Gift,
  Layers,
  Receipt,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import { AppLanguage, TransactionRecord, TransactionType } from '../types/incubator';
import { formatUsdt } from '../services/storage';
import { useCopy } from '../services/i18n';
import { UsdtTag } from './UsdtBadge';
import { TabInfoButton } from './TabInfoModal';

interface TransactionsViewProps {
  transactions: TransactionRecord[];
  language: AppLanguage;
}

type FilterGroup = 'all' | 'deposit' | 'purchase' | 'sale' | 'rewards';

export const TransactionsView: React.FC<TransactionsViewProps> = ({ transactions, language }) => {
  const copy = useCopy(language).subpages;
  const [filter, setFilter] = useState<FilterGroup>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return transactions;
    if (filter === 'rewards') {
      return transactions.filter(
        (t) =>
          t.type === 'referral' ||
          t.type === 'roulette' ||
          t.type === 'level_reward' ||
          t.type === 'admin'
      );
    }
    return transactions.filter((t) => t.type === filter);
  }, [transactions, filter]);

  const totals = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    for (const tx of filtered) {
      if (tx.amountUsdt >= 0) inflow += tx.amountUsdt;
      else outflow += Math.abs(tx.amountUsdt);
    }
    return { inflow, outflow };
  }, [filtered]);

  const groupedByDate = useMemo(() => {
    const groups: { dateLabel: string; items: TransactionRecord[] }[] = [];
    const locale = language === 'ru' ? 'ru-RU' : 'en-US';
    for (const tx of filtered) {
      const dateLabel = new Date(tx.createdAt).toLocaleDateString(locale, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const existing = groups.find((g) => g.dateLabel === dateLabel);
      if (existing) existing.items.push(tx);
      else groups.push({ dateLabel, items: [tx] });
    }
    return groups;
  }, [filtered, language]);

  const filterChips: { id: FilterGroup; label: string }[] = [
    { id: 'all', label: copy.allTypes },
    { id: 'purchase', label: copy.filterPurchases },
    { id: 'sale', label: copy.filterSales },
    { id: 'rewards', label: copy.filterRewards },
    { id: 'deposit', label: copy.filterDeposits },
  ];

  const getTypeIcon = (type: TransactionType, isPositive: boolean) => {
    if (type === 'deposit') return <ArrowDownLeft className="w-4 h-4 text-emerald-400" />;
    if (type === 'withdraw') return <ArrowUpRight className="w-4 h-4 text-amber-400" />;
    if (type === 'purchase') return <ShoppingBag className="w-4 h-4 text-[#75C9FF]" />;
    if (type === 'sale') return <Tag className="w-4 h-4 text-emerald-400" />;
    if (type === 'fusion') return <Layers className="w-4 h-4 text-violet-400" />;
    if (type === 'referral' || type === 'roulette' || type === 'level_reward') {
      return <Gift className="w-4 h-4 text-[#38AFFF]" />;
    }
    return <Receipt className={`w-4 h-4 ${isPositive ? 'text-emerald-400' : 'text-[#75C9FF]'}`} />;
  };

  const getLocalizedType = (type: TransactionType): string => {
    if (language === 'ru') {
      const map: Record<TransactionType, string> = {
        deposit: 'Пополнение',
        withdraw: 'Вывод',
        purchase: 'Покупка',
        sale: 'Продажа',
        fusion: 'Синтез',
        level_reward: 'Уровень',
        roulette: 'Рулетка',
        referral: 'Реферал',
        premium: 'Тариф',
        admin: 'Бонус',
      };
      return map[type] || type;
    }
    return type.replace('_', ' ').toUpperCase();
  };

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-5 pb-12 max-w-5xl mx-auto space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="text-xs text-[#8CA3C7]">{copy.txHistory}</div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {copy.transactions}
          </h1>
        </div>
        <TabInfoButton topic="transactions" language={language} />
      </div>

      {/* Summary KPI Strip */}
      <div className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-4 grid grid-cols-3 divide-x divide-white/[0.07] text-xs">
        <div className="pr-3">
          <div className="text-[#7E94B8]">{copy.ledgerTotalIn}</div>
          <div className="mt-1">
            <UsdtTag
              amount={formatUsdt(totals.inflow)}
              prefix="+"
              iconSize={12}
              className="font-mono-tabular text-sm sm:text-base font-bold text-emerald-400"
              labelClassName="text-emerald-300"
            />
          </div>
        </div>
        <div className="px-3">
          <div className="text-[#7E94B8]">{copy.ledgerTotalOut}</div>
          <div className="mt-1">
            <UsdtTag
              amount={formatUsdt(totals.outflow)}
              prefix="-"
              iconSize={12}
              className="font-mono-tabular text-sm sm:text-base font-bold text-white"
            />
          </div>
        </div>
        <div className="pl-3">
          <div className="text-[#7E94B8]">{copy.ledgerOpsCount}</div>
          <div className="font-mono-tabular text-sm sm:text-base font-bold text-[#75C9FF] mt-1">
            {filtered.length}
          </div>
        </div>
      </div>

      {/* Horizontal Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {filterChips.map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                active
                  ? 'bg-[#2AABEE] text-[#04101E]'
                  : 'bg-[#0D1624] border border-white/[0.07] text-[#9BB2D6] hover:text-white'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Date-Grouped Ledger List */}
      {groupedByDate.length === 0 ? (
        <div className="rounded-3xl bg-[#0D1624] border border-white/[0.07] p-8 text-center text-xs text-[#7E94B8]">
          {copy.noTx}
        </div>
      ) : (
        <div className="space-y-3">
          {groupedByDate.map((group) => (
            <section
              key={group.dateLabel}
              className="rounded-3xl bg-[#0D1624] border border-white/[0.07] overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-2.5 bg-[#0A111D] border-b border-white/[0.05] text-[11px] font-semibold uppercase tracking-wider text-[#7E94B8]">
                {group.dateLabel}
              </div>

              <div className="divide-y divide-white/[0.05]">
                {group.items.map((tx) => {
                  const isPositive = tx.amountUsdt >= 0;
                  const shortId = tx.id.slice(-6).toUpperCase();
                  const timeStr = new Date(tx.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <div
                      key={tx.id}
                      className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#132033] flex items-center justify-center shrink-0">
                          {getTypeIcon(tx.type, isPositive)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-white truncate">{tx.description}</div>
                          <div className="text-[10px] text-[#7E94B8] flex items-center gap-1.5 mt-0.5 font-mono-tabular">
                            <span>{getLocalizedType(tx.type)}</span>
                            <span>·</span>
                            <span>{timeStr}</span>
                            <span>·</span>
                            <span>#{shortId}</span>
                          </div>
                        </div>
                      </div>

                      <UsdtTag
                        amount={formatUsdt(tx.amountUsdt)}
                        prefix={isPositive ? '+' : ''}
                        iconSize={12}
                        className={`font-mono-tabular font-bold shrink-0 ${
                          isPositive ? 'text-emerald-400' : 'text-white'
                        }`}
                        labelClassName={isPositive ? 'text-emerald-300' : 'text-[#75C9FF]'}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
