import { INITIAL_CREATURES } from '../data/creatures';
import { INITIAL_EGGS } from '../data/eggs';
import { INITIAL_LEVELS } from '../data/levels';
import {
  ActivityEvent,
  AppLanguage,
  AppState,
  CreatureDefinition,
  EggDefinition,
  FusionOutcome,
  FusionRule,
  LevelRewardDefinition,
  MusicTrackId,
  PremiumTierConfig,
  PremiumTierId,
  Rarity,
  RARITIES,
  RoulettePrize,
} from '../types/incubator';

const STORAGE_KEY = 'incubator_ton_gift_state_v1';

export const ROULETTE_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export const ROULETTE_PRIZES: RoulettePrize[] = [
  {
    id: 'prize-usdt-4',
    label: '+4 USDT Bonus',
    shortLabel: '4 USDT',
    kind: 'usdt',
    amountUsdt: 4,
    color: '#38AFFF',
    weight: 22,
  },
  {
    id: 'prize-usdt-12',
    label: '+12 USDT Bonus',
    shortLabel: '12 USDT',
    kind: 'usdt',
    amountUsdt: 12,
    color: '#22C55E',
    weight: 18,
  },
  {
    id: 'prize-usdt-20',
    label: '+20 USDT Bonus',
    shortLabel: '20 USDT',
    kind: 'usdt',
    amountUsdt: 20,
    color: '#75C9FF',
    weight: 18,
  },
  {
    id: 'prize-discount-25',
    label: '25% Next Egg Discount',
    shortLabel: '25% Off',
    kind: 'discount',
    discountPct: 25,
    color: '#A78BFA',
    weight: 14,
  },
  {
    id: 'prize-cobalt-egg',
    label: 'Free Internet Culture Egg',
    shortLabel: 'Culture Egg',
    kind: 'egg',
    eggId: 'blue-egg',
    color: '#2563EB',
    weight: 12,
  },
  {
    id: 'prize-usdt-45',
    label: '+45 USDT Bonus',
    shortLabel: '45 USDT',
    kind: 'usdt',
    amountUsdt: 45,
    color: '#38BDF8',
    weight: 9,
  },
  {
    id: 'prize-rare-gift',
    label: 'Rare Collectible Hero',
    shortLabel: 'Rare Gift',
    kind: 'creature',
    rarity: 'Rare',
    color: '#F5B942',
    weight: 5,
  },
  {
    id: 'prize-usdt-100',
    label: '+100 USDT Grand Prize',
    shortLabel: '100 USDT',
    kind: 'usdt',
    amountUsdt: 100,
    color: '#FF6B9E',
    weight: 2,
  },
];

export function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export const DEFAULT_PREMIUM_CONFIGS: Record<PremiumTierId, PremiumTierConfig> = {
  FREE: {
    id: 'FREE',
    name: 'FREE',
    maxActiveEggs: 1,
    purchaseCooldownSec: 5,
    dailySpendLimitUsdt: 2500,
    upgradePriceUsdt: 0,
    tagline: 'Standard single-slot incubator.',
  },
  PREMIUM: {
    id: 'PREMIUM',
    name: 'PREMIUM',
    maxActiveEggs: 3,
    purchaseCooldownSec: 2,
    dailySpendLimitUsdt: 15000,
    upgradePriceUsdt: 50,
    tagline: '3 simultaneous incubation slots.',
  },
  PREMIUM_UNLIMITED: {
    id: 'PREMIUM_UNLIMITED',
    name: 'UNLIMITED',
    maxActiveEggs: null,
    purchaseCooldownSec: 0,
    dailySpendLimitUsdt: 500000,
    upgradePriceUsdt: 250,
    tagline: 'Unlimited slots and zero cooldown.',
  },
};

export const INITIAL_FUSION_RULES: FusionRule[] = [
  {
    id: 'rule-common-pair',
    eggIdA: 'starter-egg',
    eggIdB: 'blue-egg',
    outcomes: [
      { eggId: 'starter-egg', probability: 15 },
      { eggId: 'blue-egg', probability: 25 },
      { eggId: 'crystal-egg', probability: 45 },
      { eggId: 'shadow-egg', probability: 15 },
    ],
  },
  {
    id: 'rule-crystal-pair',
    eggIdA: 'crystal-egg',
    eggIdB: 'crystal-egg',
    outcomes: [
      { eggId: 'blue-egg', probability: 15 },
      { eggId: 'crystal-egg', probability: 25 },
      { eggId: 'shadow-egg', probability: 45 },
      { eggId: 'magic-egg', probability: 15 },
    ],
  },
  {
    id: 'rule-rare-mix',
    eggIdA: 'crystal-egg',
    eggIdB: 'shadow-egg',
    outcomes: [
      { eggId: 'blue-egg', probability: 12 },
      { eggId: 'shadow-egg', probability: 23 },
      { eggId: 'magic-egg', probability: 42 },
      { eggId: 'golden-egg', probability: 18 },
      { eggId: 'dragon-egg', probability: 5 },
    ],
  },
  {
    id: 'rule-epic-alchemy',
    eggIdA: 'magic-egg',
    eggIdB: 'golden-egg',
    outcomes: [
      { eggId: 'shadow-egg', probability: 15 },
      { eggId: 'golden-egg', probability: 25 },
      { eggId: 'dragon-egg', probability: 45 },
      { eggId: 'ancient-egg', probability: 15 },
    ],
  },
  {
    id: 'rule-legendary-ascension',
    eggIdA: 'dragon-egg',
    eggIdB: 'ancient-egg',
    outcomes: [
      { eggId: 'golden-egg', probability: 15 },
      { eggId: 'dragon-egg', probability: 20 },
      { eggId: 'cosmic-egg', probability: 45 },
      { eggId: 'mythic-egg', probability: 20 },
    ],
  },
];

export function createInitialState(): AppState {
  const now = Date.now();
  const todayKey = getTodayKey();

  const detectedLang: AppLanguage =
    typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ru')
      ? 'ru'
      : 'en';

  return {
    version: 6,
    soundEnabled: true,
    musicEnabled: true,
    musicTrack: 'cosmic_chill',
    language: detectedLang,
    user: {
      id: 'TG-84920144',
      name: 'Alexey Volkov',
      username: '@alexey_ton',
      tier: 'FREE',
      balanceUsdt: 150,
      referralBalanceUsdt: 5.5,
      eggsOpened: 2,
      referralCode: 'INC-84920',
      unlockedBadges: ['Initiate Crest'],
      claimedLevelRewards: [1],
      stats: {
        eggsPurchased: 3,
        eggsOpened: 2,
        creaturesSold: 0,
        totalUsdtSpentOnEggs: 8,
        totalSimulatedValueUsdt: 7.25,
        totalReferralRewardsUsdt: 5.5,
        dailyProfitDateKey: todayKey,
        dailyProfitUsdt: 7.25,
      },
    },
    activeEggs: [
      {
        instanceId: 'egg-welcome-1',
        eggId: 'crystal-egg',
        startedAt: now - (8 * 3600 - 15) * 1000,
        endsAt: now + 15 * 1000,
        source: 'starter',
      },
    ],
    selectedEggInstanceId: null,
    collection: [
      {
        instanceId: 'owned-init-1',
        creatureId: 'cr-astro-cadet',
        serialNumber: 14,
        acquiredAt: now - 86400 * 1000,
        eggName: 'Orbital Explorer Egg',
        backdropId: 'sapphire-neon',
        patternId: 'constellation',
      },
      {
        instanceId: 'owned-init-2',
        creatureId: 'cr-doge-shiba',
        serialNumber: 28,
        acquiredAt: now - 43200 * 1000,
        eggName: 'Meme Starter Capsule',
        backdropId: 'amber-gold',
        patternId: 'stars',
      },
    ],
    eggsCatalog: INITIAL_EGGS,
    creaturesCatalog: INITIAL_CREATURES,
    fusionRules: INITIAL_FUSION_RULES,
    levelsConfig: INITIAL_LEVELS,
    premiumConfigs: DEFAULT_PREMIUM_CONFIGS,
    transactions: [
      {
        id: 'tx-init-1',
        type: 'deposit',
        amountUsdt: 213,
        description: 'Starter allocation (USDT)',
        createdAt: now - 90000 * 1000,
        status: 'completed',
        isVirtual: true,
      },
      {
        id: 'tx-init-2',
        type: 'purchase',
        amountUsdt: -3,
        description: 'Purchased Internet Culture Egg',
        createdAt: now - 87000 * 1000,
        status: 'completed',
        isVirtual: true,
      },
      {
        id: 'tx-init-3',
        type: 'purchase',
        amountUsdt: -5,
        description: 'Purchased Orbital Explorer Egg',
        createdAt: now - 45000 * 1000,
        status: 'completed',
        isVirtual: true,
      },
    ],
    activityFeed: [
      {
        id: 'act-demo-1',
        actorName: 'Dmitry K.',
        actorHandle: '@dmitry_gifts',
        action: 'hatched',
        eggName: 'Sovereign Legends Egg',
        subjectName: 'Golden Trump',
        rarity: 'Mythic',
        simulatedValueUsdt: 1200,
        createdAt: now - 90 * 1000,
        isDemo: true,
      },
      {
        id: 'act-demo-2',
        actorName: 'Elena M.',
        actorHandle: '@elena_prism',
        action: 'hatched',
        eggName: 'Crypto Founders Egg',
        subjectName: 'Pavel Durov',
        rarity: 'Mythic',
        simulatedValueUsdt: 130,
        createdAt: now - 340 * 1000,
        isDemo: true,
      },
      {
        id: 'act-demo-3',
        actorName: 'Max R.',
        actorHandle: '@max_ton',
        action: 'hatched',
        eggName: 'Avengers Vault Egg',
        subjectName: 'Titanium MK-X',
        rarity: 'Epic',
        simulatedValueUsdt: 60,
        createdAt: now - 820 * 1000,
        isDemo: true,
      },
      {
        id: 'act-demo-4',
        actorName: 'Sophia L.',
        actorHandle: '@sophia_mint',
        action: 'sold',
        subjectName: 'Night Bat',
        rarity: 'Epic',
        amountUsdt: 31.25,
        simulatedValueUsdt: 31.25,
        createdAt: now - 1400 * 1000,
        isDemo: true,
      },
      {
        id: 'act-demo-5',
        actorName: 'Alexey Volkov',
        actorHandle: '@alexey_ton',
        action: 'hatched',
        eggName: 'Orbital Explorer Egg',
        subjectName: 'Apollo Cadet',
        rarity: 'Rare',
        simulatedValueUsdt: 6.0,
        createdAt: now - 43200 * 1000,
        isDemo: false,
      },
    ],
    referralFriends: [
      {
        id: 'ref-demo-1',
        name: 'Artem V.',
        handle: '@artem_nft',
        joinedAt: now - 172800 * 1000,
        bonusEarnedUsdt: 3.75,
        eggsHatched: 3,
        active: true,
        isDemo: true,
      },
      {
        id: 'ref-demo-2',
        name: 'Nika S.',
        handle: '@nika_crypto',
        joinedAt: now - 95400 * 1000,
        bonusEarnedUsdt: 1.75,
        eggsHatched: 2,
        active: true,
        isDemo: true,
      },
    ],
    referralHistory: [
      {
        id: 'rh-1',
        kind: 'reward',
        title: '@artem_nft · Egg 50 / 62.50 USDT (+12.50 net · 20%)',
        amountUsdt: 2.5,
        createdAt: now - 170000 * 1000,
        isDemo: true,
      },
      {
        id: 'rh-2',
        kind: 'reward',
        title: '@artem_nft · Egg 25 / 31.25 USDT (+6.25 net · 20%)',
        amountUsdt: 1.25,
        createdAt: now - 140000 * 1000,
        isDemo: true,
      },
      {
        id: 'rh-3',
        kind: 'reward',
        title: '@nika_crypto · Egg 25 / 33.75 USDT (+8.75 net · 20%)',
        amountUsdt: 1.75,
        createdAt: now - 90000 * 1000,
        isDemo: true,
      },
    ],
    demoUsers: [
      {
        id: 'TG-84920144',
        name: 'Alexey Volkov',
        username: '@alexey_ton',
        tier: 'FREE',
        balanceUsdt: 180,
        eggsOpened: 2,
        creaturesCount: 2,
        dailyProfitUsdt: 18.5,
        referralsCount: 2,
        joinedAt: now - 250000 * 1000,
      },
      {
        id: 'TG-51029384',
        name: 'Dmitry K.',
        username: '@dmitry_gifts',
        tier: 'PREMIUM_UNLIMITED',
        balanceUsdt: 7850,
        eggsOpened: 48,
        creaturesCount: 19,
        dailyProfitUsdt: 4920,
        referralsCount: 14,
        joinedAt: now - 864000 * 1000,
      },
      {
        id: 'TG-30918472',
        name: 'Elena M.',
        username: '@elena_prism',
        tier: 'PREMIUM',
        balanceUsdt: 1120,
        eggsOpened: 16,
        creaturesCount: 9,
        dailyProfitUsdt: 980,
        referralsCount: 7,
        joinedAt: now - 432000 * 1000,
      },
      {
        id: 'TG-77412903',
        name: 'Sophia L.',
        username: '@sophia_mint',
        tier: 'PREMIUM',
        balanceUsdt: 1650,
        eggsOpened: 27,
        creaturesCount: 12,
        dailyProfitUsdt: 1420,
        referralsCount: 9,
        joinedAt: now - 540000 * 1000,
      },
    ],
    lastPurchaseAt: 0,
    lastRouletteSpinAt: 0,
    activeEggDiscountPct: 0,
    rouletteHistory: [],
    dailySpend: {
      dateKey: todayKey,
      totalUsdt: 0,
    },
    nextSerialNumber: 29,
  };
}

function sanitizeEgg(egg: Partial<EggDefinition>, fallbackRef?: EggDefinition): EggDefinition {
  const ref = fallbackRef || INITIAL_EGGS[0];
  return {
    ...ref,
    ...egg,
    priceUsdt: typeof egg.priceUsdt === 'number' && Number.isFinite(egg.priceUsdt) ? egg.priceUsdt : ref.priceUsdt,
    incubationSeconds:
      typeof egg.incubationSeconds === 'number' && Number.isFinite(egg.incubationSeconds)
        ? egg.incubationSeconds
        : ref.incubationSeconds,
    visual: {
      ...ref.visual,
      ...(egg.visual || {}),
      modelId: egg.visual?.modelId || ref.visual.modelId,
      bgStart: egg.visual?.bgStart || ref.visual.bgStart,
      bgEnd: egg.visual?.bgEnd || ref.visual.bgEnd,
    },
    creaturePool:
      Array.isArray(egg.creaturePool) && egg.creaturePool.length > 0
        ? egg.creaturePool
        : ref.creaturePool,
  };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialState();
      saveAppState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const defaults = createInitialState();

    if (!parsed || typeof parsed !== 'object' || !parsed.user) {
      saveAppState(defaults);
      return defaults;
    }

    const version = typeof parsed.version === 'number' ? parsed.version : 1;
    const todayKey = getTodayKey();

    if (version < 3) {
      const oldUser = parsed.user as Record<string, unknown>;
      const oldBalances = (oldUser.balances as Record<string, number> | undefined) || {};
      const oldRefBalances = (oldUser.referralBalances as Record<string, number> | undefined) || {};
      const oldStats = (oldUser.stats as Record<string, number | string> | undefined) || {};

      const usdtBalance =
        typeof oldBalances.USDT === 'number'
          ? oldBalances.USDT + (typeof oldBalances.TON === 'number' ? oldBalances.TON * 5 : 0)
          : defaults.user.balanceUsdt;

      const refUsdt =
        typeof oldRefBalances.USDT === 'number'
          ? oldRefBalances.USDT + (typeof oldRefBalances.TON === 'number' ? oldRefBalances.TON * 5 : 0)
          : defaults.user.referralBalanceUsdt;

      const migrated: AppState = {
        ...defaults,
        soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
        user: {
          ...defaults.user,
          id: typeof oldUser.id === 'string' ? oldUser.id : defaults.user.id,
          name: typeof oldUser.name === 'string' ? oldUser.name : defaults.user.name,
          username: typeof oldUser.username === 'string' ? oldUser.username : defaults.user.username,
          tier: (oldUser.tier as PremiumTierId) || 'FREE',
          balanceUsdt: Number(usdtBalance.toFixed(2)),
          referralBalanceUsdt: Number(refUsdt.toFixed(2)),
          eggsOpened:
            typeof oldUser.eggsOpened === 'number' ? oldUser.eggsOpened : defaults.user.eggsOpened,
          referralCode:
            typeof oldUser.referralCode === 'string'
              ? oldUser.referralCode
              : defaults.user.referralCode,
          unlockedBadges: defaults.user.unlockedBadges,
          claimedLevelRewards: defaults.user.claimedLevelRewards,
          stats: {
            ...defaults.user.stats,
            eggsPurchased:
              typeof oldStats.eggsPurchased === 'number'
                ? oldStats.eggsPurchased
                : defaults.user.stats.eggsPurchased,
            eggsOpened:
              typeof oldStats.eggsOpened === 'number'
                ? oldStats.eggsOpened
                : defaults.user.stats.eggsOpened,
            creaturesSold:
              typeof oldStats.charactersSold === 'number'
                ? oldStats.charactersSold
                : defaults.user.stats.creaturesSold,
            totalUsdtSpentOnEggs: defaults.user.stats.totalUsdtSpentOnEggs,
            totalSimulatedValueUsdt: defaults.user.stats.totalSimulatedValueUsdt,
            totalReferralRewardsUsdt: Number(refUsdt.toFixed(2)),
            dailyProfitDateKey: todayKey,
            dailyProfitUsdt: defaults.user.stats.dailyProfitUsdt,
          },
        },
        activeEggs: Array.isArray(parsed.activeEggs)
          ? (parsed.activeEggs as AppState['activeEggs']).filter((e) =>
              INITIAL_EGGS.some((cat) => cat.id === e.eggId)
            )
          : defaults.activeEggs,
        lastRouletteSpinAt:
          typeof parsed.lastRouletteSpinAt === 'number' ? parsed.lastRouletteSpinAt : 0,
        activeEggDiscountPct:
          typeof parsed.activeEggDiscountPct === 'number' ? parsed.activeEggDiscountPct : 0,
        nextSerialNumber:
          typeof parsed.nextSerialNumber === 'number'
            ? parsed.nextSerialNumber
            : defaults.nextSerialNumber,
      };
      saveAppState(migrated);
      return migrated;
    }

    const p3 = parsed as unknown as Partial<AppState>;
    const existingStats = p3.user?.stats || defaults.user.stats;
    const syncedDailyProfit =
      existingStats.dailyProfitDateKey === todayKey ? existingStats.dailyProfitUsdt : 0;
    const dailySpend =
      p3.dailySpend && p3.dailySpend.dateKey === todayKey
        ? p3.dailySpend
        : { dateKey: todayKey, totalUsdt: 0 };

    // Upgrade v4/v5 -> v6 seamlessly to enforce the expanded 60-figurine catalog (6 per egg)
    const isLegacyV4 = version < 6;

    const mergedEggs: EggDefinition[] = isLegacyV4
      ? defaults.eggsCatalog
      : Array.isArray(p3.eggsCatalog) && p3.eggsCatalog.length > 0
      ? p3.eggsCatalog.map((egg) =>
          sanitizeEgg(egg, INITIAL_EGGS.find((d) => d.id === egg.id))
        )
      : defaults.eggsCatalog;

    const mergedCreatures: CreatureDefinition[] = isLegacyV4
      ? defaults.creaturesCatalog
      : Array.isArray(p3.creaturesCatalog) && p3.creaturesCatalog.length > 0
      ? p3.creaturesCatalog
      : defaults.creaturesCatalog;

    const validEggIds = new Set(mergedEggs.map((e) => e.id));
    const validCreatureIds = new Set(mergedCreatures.map((c) => c.id));
    const safeActiveEggs = Array.isArray(p3.activeEggs)
      ? p3.activeEggs.filter((e) => validEggIds.has(e.eggId))
      : defaults.activeEggs;

    const safeCollection = Array.isArray(p3.collection)
      ? p3.collection.map((owned, idx) => {
          if (validCreatureIds.has(owned.creatureId)) return owned;
          const fallback = mergedCreatures[idx % mergedCreatures.length];
          return fallback ? { ...owned, creatureId: fallback.id } : owned;
        })
      : defaults.collection;

    const state: AppState = {
      ...defaults,
      ...p3,
      version: 6,
      musicEnabled:
        typeof p3.musicEnabled === 'boolean' ? p3.musicEnabled : defaults.musicEnabled,
      musicTrack: (
        ['cosmic_chill', 'neon_lounge', 'cyber_arcade', 'golden_vault', 'crystal_zen'] as MusicTrackId[]
      ).includes(p3.musicTrack as MusicTrackId)
        ? (p3.musicTrack as MusicTrackId)
        : defaults.musicTrack,
      language: p3.language === 'ru' || p3.language === 'en' ? p3.language : defaults.language,
      activeEggs: safeActiveEggs.length > 0 ? safeActiveEggs : defaults.activeEggs,
      selectedEggInstanceId: isLegacyV4
        ? null
        : typeof p3.selectedEggInstanceId === 'string' &&
          safeActiveEggs.some((e) => e.instanceId === p3.selectedEggInstanceId)
        ? p3.selectedEggInstanceId
        : null,
      collection: safeCollection,
      eggsCatalog: mergedEggs,
      creaturesCatalog: mergedCreatures,
      fusionRules: isLegacyV4
        ? defaults.fusionRules
        : Array.isArray(p3.fusionRules) && p3.fusionRules.length > 0
        ? p3.fusionRules
        : defaults.fusionRules,
      levelsConfig: isLegacyV4
        ? defaults.levelsConfig
        : Array.isArray(p3.levelsConfig) && p3.levelsConfig.length > 0
        ? p3.levelsConfig
        : defaults.levelsConfig,
      premiumConfigs: isLegacyV4
        ? defaults.premiumConfigs
        : p3.premiumConfigs || defaults.premiumConfigs,
      user: {
        ...defaults.user,
        ...p3.user,
        balanceUsdt:
          typeof p3.user?.balanceUsdt === 'number' && Number.isFinite(p3.user.balanceUsdt)
            ? p3.user.balanceUsdt
            : defaults.user.balanceUsdt,
        referralBalanceUsdt:
          typeof p3.user?.referralBalanceUsdt === 'number' &&
          Number.isFinite(p3.user.referralBalanceUsdt)
            ? p3.user.referralBalanceUsdt
            : defaults.user.referralBalanceUsdt,
        unlockedBadges: p3.user?.unlockedBadges || defaults.user.unlockedBadges,
        claimedLevelRewards: p3.user?.claimedLevelRewards || defaults.user.claimedLevelRewards,
        stats: {
          ...defaults.user.stats,
          ...existingStats,
          dailyProfitDateKey: todayKey,
          dailyProfitUsdt: Number.isFinite(syncedDailyProfit) ? syncedDailyProfit : 0,
        },
      },
      dailySpend,
    };

    return state;
  } catch {
    return createInitialState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetAppState(): AppState {
  const fresh = createInitialState();
  saveAppState(fresh);
  return fresh;
}

export function formatUsdt(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const decimals = abs >= 1000 ? 0 : abs >= 50 ? 1 : 2;
  return Number(safe.toFixed(decimals)).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function formatDuration(secondsTotal: number): string {
  const s = Math.max(0, Math.floor(secondsTotal));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;

  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`;
  }
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(
    seconds
  ).padStart(2, '0')}`;
}

export function formatHumanDuration(secondsTotal: number): string {
  if (secondsTotal < 60) return `${secondsTotal}s`;
  if (secondsTotal < 3600) return `${Math.round(secondsTotal / 60)}m`;
  if (secondsTotal < 86400) {
    const h = secondsTotal / 3600;
    return `${Number.isInteger(h) ? h : h.toFixed(1)}h`;
  }
  const d = secondsTotal / 86400;
  return `${Number.isInteger(d) ? d : d.toFixed(1)}d`;
}

export function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function getEggCreaturePoolWithPercents(
  egg: EggDefinition,
  creaturesCatalog: CreatureDefinition[]
): { creature: CreatureDefinition; probability: number }[] {
  const valid = egg.creaturePool
    .map((entry) => {
      const creature = creaturesCatalog.find((c) => c.id === entry.creatureId);
      return creature && entry.weight > 0 ? { creature, weight: entry.weight } : null;
    })
    .filter((x): x is { creature: CreatureDefinition; weight: number } => x !== null);

  if (valid.length === 0) {
    return creaturesCatalog
      .filter((c) => (egg.probabilities[c.rarity] || 0) > 0)
      .slice(0, 6)
      .map((creature, _, arr) => ({
        creature,
        probability: Number((100 / Math.max(1, arr.length)).toFixed(1)),
      }));
  }

  const totalWeight = valid.reduce((s, item) => s + item.weight, 0);
  return valid
    .map((item) => ({
      creature: item.creature,
      probability: Number(((item.weight / totalWeight) * 100).toFixed(1)),
    }))
    .sort((a, b) => {
      const rDiff = RARITIES.indexOf(b.creature.rarity) - RARITIES.indexOf(a.creature.rarity);
      if (rDiff !== 0) return rDiff;
      return b.probability - a.probability;
    });
}

export function rollCreatureFromEgg(
  egg: EggDefinition,
  creaturesCatalog: CreatureDefinition[]
): CreatureDefinition {
  const pool = egg.creaturePool
    .map((entry) => ({
      creature: creaturesCatalog.find((c) => c.id === entry.creatureId),
      weight: entry.weight,
    }))
    .filter(
      (x): x is { creature: CreatureDefinition; weight: number } =>
        Boolean(x.creature) && x.weight > 0
    );

  if (pool.length > 0) {
    const total = pool.reduce((s, x) => s + x.weight, 0);
    let roll = Math.random() * total;
    for (const item of pool) {
      if (roll < item.weight) return item.creature;
      roll -= item.weight;
    }
    return pool[pool.length - 1].creature;
  }

  const rarity = rollRarityFromEgg(egg);
  return rollCreatureByRarity(rarity, creaturesCatalog);
}

export function rollRarityFromEgg(egg: EggDefinition): Rarity {
  const total = RARITIES.reduce((sum, r) => sum + (egg.probabilities[r] || 0), 0);
  if (total <= 0) return 'Common';
  let roll = Math.random() * total;
  for (const r of RARITIES) {
    const weight = egg.probabilities[r] || 0;
    if (roll < weight) return r;
    roll -= weight;
  }
  return 'Common';
}

export function rollCreatureByRarity(
  rarity: Rarity,
  catalog: CreatureDefinition[]
): CreatureDefinition {
  const pool = catalog.filter((c) => c.rarity === rarity);
  if (pool.length > 0) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  return catalog[Math.floor(Math.random() * catalog.length)];
}

export function rollRoulettePrize(): RoulettePrize {
  const total = ROULETTE_PRIZES.reduce((s, p) => s + p.weight, 0);
  let r = Math.random() * total;
  for (const p of ROULETTE_PRIZES) {
    if (r < p.weight) return p;
    r -= p.weight;
  }
  return ROULETTE_PRIZES[0];
}

export function getFusionOutcomes(
  eggA: EggDefinition,
  eggB: EggDefinition,
  catalog: EggDefinition[],
  rules: FusionRule[] = []
): FusionOutcome[] {
  const matchedRule = rules.find(
    (r) =>
      (r.eggIdA === eggA.id && r.eggIdB === eggB.id) ||
      (r.eggIdA === eggB.id && r.eggIdB === eggA.id)
  );

  if (matchedRule && matchedRule.outcomes.length > 0) {
    const valid = matchedRule.outcomes.filter(
      (o) => catalog.some((e) => e.id === o.eggId) && o.probability > 0
    );
    const total = valid.reduce((s, o) => s + o.probability, 0);
    if (valid.length > 0 && total > 0) {
      return valid
        .map((o) => ({
          eggId: o.eggId,
          probability: Number(((o.probability / total) * 100).toFixed(1)),
        }))
        .sort((a, b) => b.probability - a.probability);
    }
  }

  const sorted = [...catalog].sort((a, b) => a.tierOrder - b.tierOrder);
  if (sorted.length === 0) return [];

  const idxA = Math.max(0, sorted.findIndex((e) => e.id === eggA.id));
  const idxB = Math.max(0, sorted.findIndex((e) => e.id === eggB.id));
  const minIdx = Math.min(idxA, idxB);
  const maxIdx = Math.max(idxA, idxB);
  const avgIdx = Math.round((idxA + idxB) / 2);

  const lowerIdx = Math.max(0, minIdx - 1);
  const sameIdx = Math.min(sorted.length - 1, avgIdx);
  const higherIdx = Math.min(sorted.length - 1, maxIdx + 1);
  const jackpotIdx = Math.min(sorted.length - 1, maxIdx + 2);

  const weights = new Map<string, number>();
  const addWeight = (idx: number, w: number) => {
    const item = sorted[idx];
    if (!item || w <= 0) return;
    weights.set(item.id, (weights.get(item.id) || 0) + w);
  };

  if (maxIdx >= sorted.length - 1) {
    addWeight(Math.max(0, sorted.length - 3), 18);
    addWeight(Math.max(0, sorted.length - 2), 34);
    addWeight(sorted.length - 1, 48);
  } else if (minIdx === 0 && maxIdx === 0) {
    addWeight(0, 22);
    addWeight(1, 52);
    addWeight(Math.min(sorted.length - 1, 2), 26);
  } else {
    addWeight(lowerIdx, 18);
    addWeight(sameIdx, 24);
    addWeight(higherIdx, 43);
    addWeight(jackpotIdx, 15);
  }

  const total = Array.from(weights.values()).reduce((a, b) => a + b, 0);
  const entries = Array.from(weights.entries()).map(([eggId, w]) => ({
    eggId,
    probability: Math.round((w / total) * 100),
  }));

  const sum = entries.reduce((s, e) => s + e.probability, 0);
  if (entries.length > 0 && sum !== 100) {
    entries[0].probability += 100 - sum;
  }

  return entries.sort((a, b) => {
    const ea = catalog.find((x) => x.id === a.eggId);
    const eb = catalog.find((x) => x.id === b.eggId);
    return (ea?.tierOrder ?? 0) - (eb?.tierOrder ?? 0);
  });
}

export function rollFusionOutcome(outcomes: FusionOutcome[]): string {
  const total = outcomes.reduce((sum, o) => sum + o.probability, 0);
  let r = Math.random() * total;
  for (const o of outcomes) {
    if (r < o.probability) return o.eggId;
    r -= o.probability;
  }
  return outcomes[0]?.eggId || '';
}

export interface CreatureFusionOutcome {
  creatureId: string;
  probability: number;
}

export function getCreatureFusionOutcomes(
  creatureA: CreatureDefinition,
  creatureB: CreatureDefinition,
  catalog: CreatureDefinition[]
): CreatureFusionOutcome[] {
  const sorted = [...catalog].sort((a, b) => a.estimatedValueUsdt - b.estimatedValueUsdt);
  if (sorted.length === 0) return [];

  const combined = creatureA.estimatedValueUsdt + creatureB.estimatedValueUsdt;
  const maxInput = Math.max(creatureA.estimatedValueUsdt, creatureB.estimatedValueUsdt);

  // Pick up to 4 distinct candidate creatures around the combined value:
  // - Slight dip / fallback (~0.82x combined)
  // - Balanced fusion (~1.05x combined)
  // - Upgraded fusion (~1.25x combined)
  // - Lucky ascension (~1.55x combined)
  const excludeSame = new Set<string>();
  if (creatureA.id === creatureB.id) {
    excludeSame.add(creatureA.id);
  }

  const pickClosest = (targetVal: number, preferHigherThanMax: boolean, used: Set<string>): CreatureDefinition => {
    const pool = sorted.filter((c) => !used.has(c.id) && !excludeSame.has(c.id));
    const fallbackPool = pool.length > 0 ? pool : sorted.filter((c) => !used.has(c.id));
    const finalPool = fallbackPool.length > 0 ? fallbackPool : sorted;

    let best = finalPool[0];
    let bestScore = Infinity;
    for (const c of finalPool) {
      if (preferHigherThanMax && c.estimatedValueUsdt <= maxInput && finalPool.some((x) => x.estimatedValueUsdt > maxInput)) {
        continue;
      }
      const dist = Math.abs(c.estimatedValueUsdt - targetVal);
      if (dist < bestScore) {
        bestScore = dist;
        best = c;
      }
    }
    return best;
  };

  const used = new Set<string>();
  const cMid = pickClosest(combined * 1.04, true, used);
  used.add(cMid.id);
  const cHigh = pickClosest(Math.max(maxInput * 1.25, combined * 1.22), true, used);
  used.add(cHigh.id);
  const cJackpot = pickClosest(Math.max(maxInput * 1.6, combined * 1.48), true, used);
  used.add(cJackpot.id);
  const cLow = pickClosest(Math.max(1.2, combined * 0.82), false, used);

  const candidates = [
    { creature: cLow, weight: 15 },
    { creature: cMid, weight: 32 },
    { creature: cHigh, weight: 38 },
    { creature: cJackpot, weight: 15 },
  ];

  // Deduplicate if catalog is tiny
  const map = new Map<string, number>();
  for (const item of candidates) {
    map.set(item.creature.id, (map.get(item.creature.id) || 0) + item.weight);
  }

  const total = Array.from(map.values()).reduce((s, w) => s + w, 0);
  return Array.from(map.entries())
    .map(([creatureId, w]) => ({
      creatureId,
      probability: Math.round((w / total) * 100),
    }))
    .sort((a, b) => {
      const ca = catalog.find((c) => c.id === a.creatureId);
      const cb = catalog.find((c) => c.id === b.creatureId);
      return (ca?.estimatedValueUsdt ?? 0) - (cb?.estimatedValueUsdt ?? 0);
    });
}

export function rollCreatureFusionOutcome(outcomes: CreatureFusionOutcome[]): string {
  const total = outcomes.reduce((s, o) => s + o.probability, 0);
  let r = Math.random() * total;
  for (const o of outcomes) {
    if (r < o.probability) return o.creatureId;
    r -= o.probability;
  }
  return outcomes[0]?.creatureId || '';
}

export interface UserLevelInfo {
  current: LevelRewardDefinition;
  next: LevelRewardDefinition | null;
  progressPct: number;
  spentUsdt: number;
  neededForNextUsdt: number;
  claimableLevels: LevelRewardDefinition[];
}

export function getUserLevelInfo(
  totalUsdtSpentOnEggs: number,
  levelsConfig: LevelRewardDefinition[],
  claimedLevelRewards: number[]
): UserLevelInfo {
  const sorted = [...levelsConfig].sort((a, b) => a.level - b.level);
  let current = sorted[0] || INITIAL_LEVELS[0];

  for (const lvl of sorted) {
    if (totalUsdtSpentOnEggs >= lvl.thresholdUsdt) {
      current = lvl;
    }
  }

  const next = sorted.find((l) => l.level > current.level) || null;
  const span = next ? Math.max(1, next.thresholdUsdt - current.thresholdUsdt) : 1;
  const progressed = next ? Math.max(0, totalUsdtSpentOnEggs - current.thresholdUsdt) : 1;
  const progressPct = next ? Math.min(100, Math.round((progressed / span) * 100)) : 100;
  const neededForNextUsdt = next
    ? Math.max(0, Number((next.thresholdUsdt - totalUsdtSpentOnEggs).toFixed(2)))
    : 0;

  const claimableLevels = sorted.filter(
    (l) =>
      l.enabled &&
      totalUsdtSpentOnEggs >= l.thresholdUsdt &&
      !claimedLevelRewards.includes(l.level)
  );

  return {
    current,
    next,
    progressPct,
    spentUsdt: Number(totalUsdtSpentOnEggs.toFixed(2)),
    neededForNextUsdt,
    claimableLevels,
  };
}

export function getRarityColor(rarity: Rarity): string {
  switch (rarity) {
    case 'Common':
      return '#94A3B8';
    case 'Rare':
      return '#38AFFF';
    case 'Epic':
      return '#A78BFA';
    case 'Legendary':
      return '#F5B942';
    case 'Mythic':
      return '#FF6B9E';
  }
}

export function getRarityLabelClass(rarity: Rarity): string {
  switch (rarity) {
    case 'Common':
      return 'text-slate-300';
    case 'Rare':
      return 'text-[#75C9FF]';
    case 'Epic':
      return 'text-[#C4B5FD]';
    case 'Legendary':
      return 'text-[#FCD34D]';
    case 'Mythic':
      return 'text-[#FDA4AF]';
  }
}

export const REFERRAL_TIERS = [
  { minFriends: 0, ratePct: 20, labelEn: 'Starter', labelRu: 'Базовый' },
  { minFriends: 3, ratePct: 30, labelEn: 'Silver', labelRu: 'Серебро' },
  { minFriends: 6, ratePct: 40, labelEn: 'Gold', labelRu: 'Золото' },
  { minFriends: 10, ratePct: 50, labelEn: 'Diamond', labelRu: 'Алмаз' },
] as const;

export function getReferralShareInfo(friendCount: number) {
  let current: (typeof REFERRAL_TIERS)[number] = REFERRAL_TIERS[0];
  for (const tier of REFERRAL_TIERS) {
    if (friendCount >= tier.minFriends) {
      current = tier;
    }
  }
  const next = REFERRAL_TIERS.find((t) => t.minFriends > friendCount) || null;
  return {
    ratePct: current.ratePct,
    tier: current,
    next,
    neededFriends: next ? next.minFriends - friendCount : 0,
  };
}

export function calculateReferralProfitCommission(
  eggPriceUsdt: number,
  creatureValueUsdt: number,
  shareRatePct: number
): { netProfitUsdt: number; commissionUsdt: number } {
  const netProfitUsdt = Math.max(0, Number((creatureValueUsdt - eggPriceUsdt).toFixed(2)));
  const commissionUsdt = Number(((netProfitUsdt * shareRatePct) / 100).toFixed(2));
  return { netProfitUsdt, commissionUsdt };
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createDemoActivity(
  partial: Omit<ActivityEvent, 'id' | 'createdAt'>
): ActivityEvent {
  return {
    ...partial,
    id: makeId('act'),
    createdAt: Date.now(),
  };
}
