import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveEggInstance,
  AppState,
  AppTab,
  CreatureDefinition,
  EggDefinition,
  FusionRule,
  GiftBackdropPattern,
  LevelRewardDefinition,
  MusicTrackId,
  PremiumTierId,
  RoulettePrize,
  TransactionRecord,
} from './types/incubator';
import {
  ROULETTE_COOLDOWN_MS,
  createDemoActivity,
  formatUsdt,
  getCreatureFusionOutcomes,
  getTodayKey,
  getUserLevelInfo,
  loadAppState,
  makeId,
  resetAppState,
  rollCreatureByRarity,
  rollCreatureFromEgg,
  rollCreatureFusionOutcome,
  saveAppState,
} from './services/storage';
import {
  playLevelUpSound,
  playTone,
  resumeBackgroundMusicOnGesture,
  syncBackgroundMusic,
} from './services/sound';
import {
  getTelegramUserSeed,
  hapticImpact,
  hapticNotification,
  hapticSelection,
  initTelegramMiniApp,
} from './services/telegram';
import { HeaderBar } from './components/HeaderBar';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { ShopView } from './components/ShopView';
import { CollectionView } from './components/CollectionView';
import { MiniGameView } from './components/MiniGameView';
import { FriendsView } from './components/FriendsView';
import { ProfileView } from './components/ProfileView';
import { ActivityView } from './components/ActivityView';
import { RouletteView } from './components/RouletteView';
import { PremiumView } from './components/PremiumView';
import { TransactionsView } from './components/TransactionsView';
import { AdminView } from './components/AdminView';
import { WalletModal } from './components/WalletModal';
import { HatchCinematicModal } from './components/HatchCinematicModal';
import { LevelUpModal } from './components/LevelUpModal';
import { rollMixedGiftBackdrop } from './components/GiftBackdrop';
import { ArenaResultPayload } from './components/games/arenaShared';

const DEMO_ACTORS = [
  { name: 'Viktor K.', handle: '@viktor_ton' },
  { name: 'Sofia M.', handle: '@sofia_mint' },
  { name: 'Danil R.', handle: '@danil_x' },
  { name: 'Elena S.', handle: '@elena_nft' },
  { name: 'Maxim P.', handle: '@max_gifts' },
];

function addTx(list: TransactionRecord[], tx: TransactionRecord): TransactionRecord[] {
  return [tx, ...list].slice(0, 80);
}

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [storeFocusEggId, setStoreFocusEggId] = useState<string | null>(null);
  const [walletMode, setWalletMode] = useState<'deposit' | 'withdraw' | null>(null);
  const [hatchingSession, setHatchingSession] = useState<{
    instanceId: string;
    egg: EggDefinition;
    creature: CreatureDefinition;
    serialNumber: number;
    backdropId: string;
    patternId: GiftBackdropPattern;
  } | null>(null);
  const [pendingLevelUp, setPendingLevelUp] = useState<LevelRewardDefinition | null>(null);
  const prevLevelRef = useRef<number | null>(null);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Initialize Telegram Mini App SDK (fullscreen, safe-areas, header/bottom colors, swipe lock)
  useEffect(() => {
    const cleanup = initTelegramMiniApp();
    const tgSeed = getTelegramUserSeed();
    if (tgSeed) {
      setState((prev) => ({
        ...prev,
        language: tgSeed.language ?? prev.language,
        user: {
          ...prev.user,
          id: tgSeed.id,
          name: tgSeed.name,
          username: tgSeed.username,
          photoUrl: tgSeed.photoUrl ?? prev.user.photoUrl,
        },
      }));
    }
    return cleanup;
  }, []);

  // Keep pleasant background music synced with settings
  useEffect(() => {
    syncBackgroundMusic(state.musicEnabled, state.musicTrack);
  }, [state.musicEnabled, state.musicTrack]);

  // Unlock Web Audio playback smoothly on first user gesture
  useEffect(() => {
    const unlock = () => resumeBackgroundMusicOnGesture();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const tierConfig = state.premiumConfigs[state.user.tier];

  const levelInfo = useMemo(
    () =>
      getUserLevelInfo(
        state.user.stats.totalUsdtSpentOnEggs,
        state.levelsConfig,
        state.user.claimedLevelRewards
      ),
    [state.user.stats.totalUsdtSpentOnEggs, state.levelsConfig, state.user.claimedLevelRewards]
  );

  // Trigger celebratory LevelUpModal whenever level increases
  useEffect(() => {
    if (prevLevelRef.current === null) {
      prevLevelRef.current = levelInfo.current.level;
      return;
    }
    if (levelInfo.current.level > prevLevelRef.current) {
      prevLevelRef.current = levelInfo.current.level;
      setPendingLevelUp(levelInfo.current);
      playLevelUpSound(state.soundEnabled);
    } else if (levelInfo.current.level < prevLevelRef.current) {
      prevLevelRef.current = levelInfo.current.level;
    }
  }, [levelInfo.current, state.soundEnabled]);

  // Simulated DEMO live activity ticks in virtual USDT
  useEffect(() => {
    const timer = window.setInterval(() => {
      setState((prev) => {
        if (prev.eggsCatalog.length === 0 || prev.creaturesCatalog.length === 0) return prev;
        const actor = DEMO_ACTORS[Math.floor(Math.random() * DEMO_ACTORS.length)];
        const egg = prev.eggsCatalog[Math.floor(Math.random() * prev.eggsCatalog.length)];
        const creature = rollCreatureFromEgg(egg, prev.creaturesCatalog);
        const actions = ['hatched', 'purchased', 'fused'] as const;
        const action = actions[Math.floor(Math.random() * actions.length)];

        const ev = createDemoActivity({
          actorName: actor.name,
          actorHandle: actor.handle,
          action,
          eggName: egg.name,
          subjectName: action === 'hatched' ? creature.name : egg.name,
          rarity: action === 'hatched' ? creature.rarity : egg.rarity,
          simulatedValueUsdt:
            action === 'hatched' ? creature.estimatedValueUsdt : egg.priceUsdt,
          isDemo: true,
        });

        return {
          ...prev,
          activityFeed: [ev, ...prev.activityFeed].slice(0, 40),
        };
      });
    }, 18000);
    return () => window.clearInterval(timer);
  }, []);

  const readyCount = useMemo(() => {
    const now = Date.now();
    return state.activeEggs.filter((e) => e.endsAt <= now).length;
  }, [state.activeEggs]);

  const rouletteReady =
    Date.now() - state.lastRouletteSpinAt >= ROULETTE_COOLDOWN_MS;

  const handleBuyEgg = (egg: EggDefinition): { ok: boolean; error?: string } => {
    const isRu = state.language === 'ru';
    const now = Date.now();
    if (
      tierConfig.maxActiveEggs !== null &&
      state.activeEggs.length >= tierConfig.maxActiveEggs
    ) {
      return {
        ok: false,
        error: isRu
          ? `Достигнут лимит слотов (${tierConfig.maxActiveEggs}). Откройте яйцо или повысьте тариф.`
          : `Active slot limit reached (${tierConfig.maxActiveEggs}). Upgrade tier or hatch an egg first.`,
      };
    }

    const cooldownLeft = Math.ceil(
      (state.lastPurchaseAt + tierConfig.purchaseCooldownSec * 1000 - now) / 1000
    );
    if (cooldownLeft > 0) {
      return {
        ok: false,
        error: isRu
          ? `Подождите ${cooldownLeft}с перед следующей покупкой.`
          : `Please wait ${cooldownLeft}s before next purchase.`,
      };
    }

    const discount = state.activeEggDiscountPct > 0 ? state.activeEggDiscountPct : 0;
    const costUsdt = Number((egg.priceUsdt * (1 - discount / 100)).toFixed(2));
    const todayKey = getTodayKey();
    const todaySpent =
      state.dailySpend.dateKey === todayKey ? state.dailySpend.totalUsdt : 0;

    if (todaySpent + costUsdt > tierConfig.dailySpendLimitUsdt) {
      return {
        ok: false,
        error: isRu
          ? `Достигнут дневной лимит (${formatUsdt(tierConfig.dailySpendLimitUsdt)} USDT).`
          : `Daily spend limit (${formatUsdt(tierConfig.dailySpendLimitUsdt)} USDT) reached.`,
      };
    }

    if (state.user.balanceUsdt < costUsdt) {
      return {
        ok: false,
        error: isRu ? 'Недостаточно USDT на балансе.' : 'Insufficient USDT balance.',
      };
    }

    const newInst: ActiveEggInstance = {
      instanceId: makeId('egg-inst'),
      eggId: egg.id,
      startedAt: now,
      endsAt: now + egg.incubationSeconds * 1000,
      source: 'shop',
    };

    playTone(540, 0.14, 'sine', 0.06, state.soundEnabled, 780);
    hapticNotification('success');

    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        balanceUsdt: Number((prev.user.balanceUsdt - costUsdt).toFixed(2)),
        stats: {
          ...prev.user.stats,
          eggsPurchased: prev.user.stats.eggsPurchased + 1,
          totalUsdtSpentOnEggs: Number(
            (prev.user.stats.totalUsdtSpentOnEggs + costUsdt).toFixed(2)
          ),
        },
      },
      activeEggs: [...prev.activeEggs, newInst],
      selectedEggInstanceId: newInst.instanceId,
      lastPurchaseAt: now,
      activeEggDiscountPct: 0,
      dailySpend: {
        dateKey: todayKey,
        totalUsdt: Number((todaySpent + costUsdt).toFixed(2)),
      },
      transactions: addTx(prev.transactions, {
        id: makeId('tx'),
        type: 'purchase',
        amountUsdt: -costUsdt,
        description: `Acquired ${egg.name}${discount ? ` (-${discount}%)` : ''}`,
        createdAt: now,
        status: 'completed',
        isVirtual: true,
      }),
      activityFeed: [
        createDemoActivity({
          actorName: prev.user.name,
          actorHandle: prev.user.username,
          action: 'purchased',
          subjectName: egg.name,
          rarity: egg.rarity,
          amountUsdt: costUsdt,
          isDemo: false,
        }),
        ...prev.activityFeed,
      ].slice(0, 40),
    }));

    return { ok: true };
  };

  const handleStartHatch = (instanceId: string) => {
    if (hatchingSession) return;
    const inst = state.activeEggs.find((e) => e.instanceId === instanceId);
    if (!inst) return;
    const egg = state.eggsCatalog.find((e) => e.id === inst.eggId);
    if (!egg) return;
    const creature = rollCreatureFromEgg(egg, state.creaturesCatalog);
    const mixed = rollMixedGiftBackdrop();
    setHatchingSession({
      instanceId,
      egg,
      creature,
      serialNumber: state.nextSerialNumber,
      backdropId: mixed.backdropId,
      patternId: mixed.patternId,
    });
  };

  const handleFinishHatch = (decision: 'keep' | 'sell') => {
    if (!hatchingSession) return;
    const { instanceId, egg, creature, serialNumber, backdropId, patternId } = hatchingSession;
    const now = Date.now();
    const todayKey = getTodayKey();

    setState((prev) => {
      const remaining = prev.activeEggs.filter((e) => e.instanceId !== instanceId);
      const nextSelected =
        prev.selectedEggInstanceId === instanceId
          ? remaining[0]?.instanceId || null
          : prev.selectedEggInstanceId;

      const prevDaily =
        prev.user.stats.dailyProfitDateKey === todayKey
          ? prev.user.stats.dailyProfitUsdt
          : 0;

      const addedBalance = decision === 'sell' ? creature.estimatedValueUsdt : 0;

      return {
        ...prev,
        user: {
          ...prev.user,
          balanceUsdt: Number((prev.user.balanceUsdt + addedBalance).toFixed(2)),
          eggsOpened: prev.user.eggsOpened + 1,
          stats: {
            ...prev.user.stats,
            eggsOpened: prev.user.stats.eggsOpened + 1,
            creaturesSold:
              prev.user.stats.creaturesSold + (decision === 'sell' ? 1 : 0),
            totalSimulatedValueUsdt: Number(
              (prev.user.stats.totalSimulatedValueUsdt + creature.estimatedValueUsdt).toFixed(2)
            ),
            dailyProfitDateKey: todayKey,
            dailyProfitUsdt: Number((prevDaily + creature.estimatedValueUsdt).toFixed(2)),
          },
        },
        activeEggs: remaining,
        selectedEggInstanceId: nextSelected,
        nextSerialNumber: prev.nextSerialNumber + 1,
        collection:
          decision === 'keep'
            ? [
                {
                  instanceId: makeId('owned'),
                  creatureId: creature.id,
                  serialNumber,
                  acquiredAt: now,
                  eggName: egg.name,
                  backdropId,
                  patternId,
                },
                ...prev.collection,
              ]
            : prev.collection,
        transactions:
          decision === 'sell'
            ? addTx(prev.transactions, {
                id: makeId('tx'),
                type: 'sale',
                amountUsdt: creature.estimatedValueUsdt,
                description: `Sold hatched ${creature.name} #${serialNumber}`,
                createdAt: now,
                status: 'completed',
                isVirtual: true,
              })
            : prev.transactions,
        activityFeed: [
          createDemoActivity({
            actorName: prev.user.name,
            actorHandle: prev.user.username,
            action: 'hatched',
            eggName: egg.name,
            subjectName: creature.name,
            rarity: creature.rarity,
            simulatedValueUsdt: creature.estimatedValueUsdt,
            isDemo: false,
          }),
          ...prev.activityFeed,
        ].slice(0, 40),
      };
    });

    setHatchingSession(null);
  };

  const handleSellFromCollection = (ownedInstanceId: string) => {
    const owned = state.collection.find((c) => c.instanceId === ownedInstanceId);
    if (!owned) return;
    const def = state.creaturesCatalog.find((c) => c.id === owned.creatureId);
    if (!def) return;
    const now = Date.now();

    playTone(620, 0.16, 'triangle', 0.06, state.soundEnabled, 880);

    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        balanceUsdt: Number((prev.user.balanceUsdt + def.estimatedValueUsdt).toFixed(2)),
        stats: {
          ...prev.user.stats,
          creaturesSold: prev.user.stats.creaturesSold + 1,
        },
      },
      collection: prev.collection.filter((c) => c.instanceId !== ownedInstanceId),
      transactions: addTx(prev.transactions, {
        id: makeId('tx'),
        type: 'sale',
        amountUsdt: def.estimatedValueUsdt,
        description: `Sold ${def.name} #${String(owned.serialNumber).padStart(4, '0')}`,
        createdAt: now,
        status: 'completed',
        isVirtual: true,
      }),
      activityFeed: [
        createDemoActivity({
          actorName: prev.user.name,
          actorHandle: prev.user.username,
          action: 'sold',
          subjectName: def.name,
          rarity: def.rarity,
          amountUsdt: def.estimatedValueUsdt,
          isDemo: false,
        }),
        ...prev.activityFeed,
      ].slice(0, 40),
    }));
  };

  const handleFuseCreatures = (
    instanceIdA: string,
    instanceIdB: string
  ): { ok: boolean; error?: string; resultCreature?: CreatureDefinition; serialNumber?: number } => {
    if (instanceIdA === instanceIdB) {
      return { ok: false, error: 'Select two distinct creatures from your Vault.' };
    }
    const ownedA = state.collection.find((c) => c.instanceId === instanceIdA);
    const ownedB = state.collection.find((c) => c.instanceId === instanceIdB);
    if (!ownedA || !ownedB) {
      return { ok: false, error: 'Selected creatures are no longer in your Vault.' };
    }

    const defA = state.creaturesCatalog.find((c) => c.id === ownedA.creatureId);
    const defB = state.creaturesCatalog.find((c) => c.id === ownedB.creatureId);
    if (!defA || !defB) {
      return { ok: false, error: 'Invalid creature definitions.' };
    }

    const outcomes = getCreatureFusionOutcomes(defA, defB, state.creaturesCatalog);
    const resultId = rollCreatureFusionOutcome(outcomes);
    const resultCreature =
      state.creaturesCatalog.find((c) => c.id === resultId) || state.creaturesCatalog[0];
    if (!resultCreature) {
      return { ok: false, error: 'No fusion outcomes available.' };
    }

    const now = Date.now();
    const newSerial = state.nextSerialNumber;
    const mixed = rollMixedGiftBackdrop();

    setState((prev) => ({
      ...prev,
      nextSerialNumber: prev.nextSerialNumber + 1,
      collection: [
        {
          instanceId: makeId('owned-fus'),
          creatureId: resultCreature.id,
          serialNumber: newSerial,
          acquiredAt: now,
          eggName: `Fused (${defA.name} + ${defB.name})`,
          backdropId: mixed.backdropId,
          patternId: mixed.patternId,
        },
        ...prev.collection.filter(
          (c) => c.instanceId !== instanceIdA && c.instanceId !== instanceIdB
        ),
      ],
      transactions: addTx(prev.transactions, {
        id: makeId('tx'),
        type: 'fusion',
        amountUsdt: 0,
        description: `Fused ${defA.name} + ${defB.name} into ${resultCreature.name} #${String(
          newSerial
        ).padStart(4, '0')}`,
        createdAt: now,
        status: 'completed',
        isVirtual: true,
      }),
      activityFeed: [
        createDemoActivity({
          actorName: prev.user.name,
          actorHandle: prev.user.username,
          action: 'fused',
          subjectName: resultCreature.name,
          rarity: resultCreature.rarity,
          simulatedValueUsdt: resultCreature.estimatedValueUsdt,
          isDemo: false,
        }),
        ...prev.activityFeed,
      ].slice(0, 40),
    }));

    return { ok: true, resultCreature, serialNumber: newSerial };
  };

  const handleClaimRoulettePrize = (prize: RoulettePrize) => {
    const now = Date.now();
    setState((prev) => {
      let nextBalance = prev.user.balanceUsdt;
      let nextDiscount = prev.activeEggDiscountPct;
      let nextActive = [...prev.activeEggs];
      let nextCollection = [...prev.collection];
      let nextSerial = prev.nextSerialNumber;
      const newTxs = [...prev.transactions];

      if (prize.kind === 'usdt' && prize.amountUsdt) {
        nextBalance = Number((nextBalance + prize.amountUsdt).toFixed(2));
        newTxs.unshift({
          id: makeId('tx'),
          type: 'roulette',
          amountUsdt: prize.amountUsdt,
          description: `Daily Roulette: ${prize.label}`,
          createdAt: now,
          status: 'completed',
          isVirtual: true,
        });
      } else if (prize.kind === 'discount' && prize.discountPct) {
        nextDiscount = Math.max(nextDiscount, prize.discountPct);
      } else if (prize.kind === 'egg' && prize.eggId) {
        const eggDef = prev.eggsCatalog.find((e) => e.id === prize.eggId);
        if (eggDef) {
          nextActive.push({
            instanceId: makeId('egg-rlt'),
            eggId: eggDef.id,
            startedAt: now,
            endsAt: now + eggDef.incubationSeconds * 1000,
            source: 'roulette',
          });
        }
      } else if (prize.kind === 'creature') {
        const cr = rollCreatureByRarity(prize.rarity || 'Rare', prev.creaturesCatalog);
        const mixed = rollMixedGiftBackdrop();
        nextCollection.unshift({
          instanceId: makeId('owned-rlt'),
          creatureId: cr.id,
          serialNumber: nextSerial,
          acquiredAt: now,
          eggName: 'Daily Roulette Prize',
          backdropId: mixed.backdropId,
          patternId: mixed.patternId,
        });
        nextSerial += 1;
      }

      return {
        ...prev,
        user: {
          ...prev.user,
          balanceUsdt: nextBalance,
        },
        activeEggs: nextActive,
        collection: nextCollection,
        nextSerialNumber: nextSerial,
        activeEggDiscountPct: nextDiscount,
        lastRouletteSpinAt: now,
        rouletteHistory: [
          { id: makeId('rlt'), prizeLabel: prize.label, spunAt: now },
          ...prev.rouletteHistory,
        ].slice(0, 12),
        transactions: newTxs.slice(0, 80),
      };
    });
  };

  const handleClaimLevelReward = (level: number) => {
    const lvl = state.levelsConfig.find((l) => l.level === level);
    if (!lvl || !lvl.enabled) return;
    if (state.user.stats.totalUsdtSpentOnEggs < lvl.thresholdUsdt) return;
    if (state.user.claimedLevelRewards.includes(level)) return;

    const now = Date.now();
    playLevelUpSound(state.soundEnabled);

    setState((prev) => {
      let nextBal = prev.user.balanceUsdt;
      const nextActive = [...prev.activeEggs];
      const nextCollection = [...prev.collection];
      let nextSerial = prev.nextSerialNumber;
      const nextBadges = [...prev.user.unlockedBadges];
      const newTxs = [...prev.transactions];

      if (lvl.rewardKind === 'usdt' && lvl.rewardUsdt) {
        nextBal = Number((nextBal + lvl.rewardUsdt).toFixed(2));
        newTxs.unshift({
          id: makeId('tx'),
          type: 'level_reward',
          amountUsdt: lvl.rewardUsdt,
          description: `Level ${lvl.level} Reward: ${lvl.rewardTitle}`,
          createdAt: now,
          status: 'completed',
          isVirtual: true,
        });
      } else if (lvl.rewardKind === 'egg' && lvl.rewardEggId) {
        const eggDef = prev.eggsCatalog.find((e) => e.id === lvl.rewardEggId);
        if (eggDef) {
          nextActive.push({
            instanceId: makeId('egg-lvl'),
            eggId: eggDef.id,
            startedAt: now,
            endsAt: now + eggDef.incubationSeconds * 1000,
            source: 'level',
          });
        }
      } else if (lvl.rewardKind === 'creature' && lvl.rewardCreatureId) {
        const cr = prev.creaturesCatalog.find((c) => c.id === lvl.rewardCreatureId);
        if (cr) {
          const mixed = rollMixedGiftBackdrop();
          nextCollection.unshift({
            instanceId: makeId('owned-lvl'),
            creatureId: cr.id,
            serialNumber: nextSerial,
            acquiredAt: now,
            eggName: `Level ${lvl.level} Milestone`,
            backdropId: mixed.backdropId,
            patternId: mixed.patternId,
          });
          nextSerial += 1;
        }
      }

      if (lvl.badgeTitle && !nextBadges.includes(lvl.badgeTitle)) {
        nextBadges.push(lvl.badgeTitle);
      }

      return {
        ...prev,
        user: {
          ...prev.user,
          balanceUsdt: nextBal,
          unlockedBadges: nextBadges,
          claimedLevelRewards: [...prev.user.claimedLevelRewards, level],
        },
        activeEggs: nextActive,
        collection: nextCollection,
        nextSerialNumber: nextSerial,
        transactions: newTxs.slice(0, 80),
      };
    });
  };

  const handleApplyArenaResult = (payload: ArenaResultPayload) => {
    const now = Date.now();
    setState((prev) => {
      const removeSet = new Set(payload.removeInstanceIds || []);
      let nextCollection = prev.collection.filter((c) => !removeSet.has(c.instanceId));
      let nextSerial = prev.nextSerialNumber;

      if (payload.addCreatures && payload.addCreatures.length > 0) {
        const added = payload.addCreatures.map((item) => {
          const mixed = rollMixedGiftBackdrop();
          const entry = {
            instanceId: makeId('owned-arena'),
            creatureId: item.creature.id,
            serialNumber: nextSerial,
            acquiredAt: now,
            eggName: item.eggName,
            backdropId: mixed.backdropId,
            patternId: mixed.patternId,
          };
          nextSerial += 1;
          return entry;
        });
        nextCollection = [...added, ...nextCollection];
      }

      const nextBalance = payload.usdtDelta
        ? Math.max(0, Number((prev.user.balanceUsdt + payload.usdtDelta).toFixed(2)))
        : prev.user.balanceUsdt;

      const nextTransactions = payload.txDescription
        ? addTx(prev.transactions, {
            id: makeId('tx'),
            type: payload.txType || 'roulette',
            amountUsdt: payload.usdtDelta || 0,
            description: payload.txDescription,
            createdAt: now,
            status: 'completed',
            isVirtual: true,
          })
        : prev.transactions;

      const firstAdded = payload.addCreatures?.[0]?.creature;
      const nextActivity = firstAdded
        ? [
            createDemoActivity({
              actorName: prev.user.name,
              actorHandle: prev.user.username,
              action: 'roulette',
              subjectName: firstAdded.name,
              rarity: firstAdded.rarity,
              simulatedValueUsdt: firstAdded.estimatedValueUsdt,
              isDemo: false,
            }),
            ...prev.activityFeed,
          ].slice(0, 40)
        : prev.activityFeed;

      return {
        ...prev,
        user: {
          ...prev.user,
          balanceUsdt: nextBalance,
        },
        collection: nextCollection,
        nextSerialNumber: nextSerial,
        transactions: nextTransactions,
        activityFeed: nextActivity,
      };
    });
  };

  const switchTab = (tab: AppTab) => {
    hapticSelection();
    setActiveTab(tab);
  };

  return (
    <div className="min-h-tg bg-[#080F1B] text-[#F4F8FF] pb-[calc(4.35rem+max(env(safe-area-inset-bottom,0px),var(--tg-safe-bottom,0px)))] selection:bg-[#38AFFF]/30">
      <HeaderBar
        balanceUsdt={state.user.balanceUsdt}
        onNavigate={switchTab}
        onOpenWallet={(mode) => {
          hapticImpact('light');
          setWalletMode(mode);
        }}
      />

      <main className="w-full">
        {activeTab === 'home' && (
          <HomeView
            language={state.language}
            activeEggs={state.activeEggs}
            selectedEggInstanceId={state.selectedEggInstanceId}
            eggsCatalog={state.eggsCatalog}
            tierConfig={tierConfig}
            levelInfo={levelInfo}
            levelsConfig={state.levelsConfig}
            claimedLevelRewards={state.user.claimedLevelRewards}
            balanceUsdt={state.user.balanceUsdt}
            activeDiscountPct={state.activeEggDiscountPct}
            rouletteReady={rouletteReady}
            onSelectActiveEgg={(id) =>
              setState((prev) => ({ ...prev, selectedEggInstanceId: id }))
            }
            onHatchEgg={handleStartHatch}
            onClaimLevelReward={handleClaimLevelReward}
            onNavigate={(tab) => {
              if (tab === 'shop') setStoreFocusEggId(null);
              setActiveTab(tab);
            }}
          />
        )}

        {activeTab === 'shop' && (
          <ShopView
            eggsCatalog={state.eggsCatalog}
            creaturesCatalog={state.creaturesCatalog}
            balanceUsdt={state.user.balanceUsdt}
            activeEggCount={state.activeEggs.length}
            tierConfig={tierConfig}
            lastPurchaseAt={state.lastPurchaseAt}
            dailySpendTotalUsdt={
              state.dailySpend.dateKey === getTodayKey() ? state.dailySpend.totalUsdt : 0
            }
            activeDiscountPct={state.activeEggDiscountPct}
            soundEnabled={state.soundEnabled}
            language={state.language}
            initialEggId={storeFocusEggId}
            onClearInitialEgg={() => setStoreFocusEggId(null)}
            onBuyEgg={handleBuyEgg}
            onOpenWallet={(mode) => setWalletMode(mode)}
          />
        )}

        {activeTab === 'collection' && (
          <CollectionView
            collection={state.collection}
            creaturesCatalog={state.creaturesCatalog}
            soundEnabled={state.soundEnabled}
            language={state.language}
            onToggleSound={() =>
              setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            onSellCreature={handleSellFromCollection}
            onGoToStore={() => setActiveTab('shop')}
            onGoToGames={() => setActiveTab('game')}
          />
        )}

        {activeTab === 'game' && (
          <MiniGameView
            creaturesCatalog={state.creaturesCatalog}
            collection={state.collection}
            balanceUsdt={state.user.balanceUsdt}
            userName={state.user.name}
            userHandle={state.user.username}
            language={state.language}
            soundEnabled={state.soundEnabled}
            onApplyArenaResult={handleApplyArenaResult}
            onFuseCreatures={handleFuseCreatures}
            onGoToStore={() => setActiveTab('shop')}
          />
        )}

        {activeTab === 'roulette' && (
          <RouletteView
            lastSpinAt={state.lastRouletteSpinAt}
            history={state.rouletteHistory}
            soundEnabled={state.soundEnabled}
            language={state.language}
            onClaimPrize={handleClaimRoulettePrize}
          />
        )}

        {activeTab === 'activity' && (
          <ActivityView
            events={state.activityFeed}
            leaderboard={state.demoUsers}
            language={state.language}
          />
        )}

        {activeTab === 'friends' && (
          <FriendsView
            language={state.language}
            referralCode={state.user.referralCode}
            referralBalanceUsdt={state.user.referralBalanceUsdt}
            friends={state.referralFriends}
            history={state.referralHistory}
            onWithdrawReferralToMain={() => {
              const amt = state.user.referralBalanceUsdt;
              if (amt <= 0) return;
              const now = Date.now();
              setState((prev) => ({
                ...prev,
                user: {
                  ...prev.user,
                  balanceUsdt: Number((prev.user.balanceUsdt + amt).toFixed(2)),
                  referralBalanceUsdt: 0,
                },
                referralHistory: [
                  {
                    id: makeId('rh'),
                    kind: 'transfer',
                    title: 'Claimed to Main USDT Balance',
                    amountUsdt: amt,
                    createdAt: now,
                    isDemo: false,
                  },
                  ...prev.referralHistory,
                ],
                transactions: addTx(prev.transactions, {
                  id: makeId('tx'),
                  type: 'referral',
                  amountUsdt: amt,
                  description: 'Claimed Referral Bonus to Main Balance',
                  createdAt: now,
                  status: 'completed',
                  isVirtual: true,
                }),
              }));
            }}
          />
        )}

        {activeTab === 'premium' && (
          <PremiumView
            currentTier={state.user.tier}
            configs={state.premiumConfigs}
            balanceUsdt={state.user.balanceUsdt}
            language={state.language}
            onUpgradeTier={(tier) => {
              const cfg = state.premiumConfigs[tier];
              if (state.user.balanceUsdt < cfg.upgradePriceUsdt) {
                return {
                  ok: false,
                  error:
                    state.language === 'ru'
                      ? 'Недостаточно USDT на балансе.'
                      : 'Insufficient USDT balance.',
                };
              }
              const now = Date.now();
              setState((prev) => ({
                ...prev,
                user: {
                  ...prev.user,
                  tier,
                  balanceUsdt: Number(
                    (prev.user.balanceUsdt - cfg.upgradePriceUsdt).toFixed(2)
                  ),
                },
                transactions: addTx(prev.transactions, {
                  id: makeId('tx'),
                  type: 'premium',
                  amountUsdt: -cfg.upgradePriceUsdt,
                  description: `Activated ${cfg.name} Tier`,
                  createdAt: now,
                  status: 'completed',
                  isVirtual: true,
                }),
              }));
              return { ok: true };
            }}
          />
        )}

        {activeTab === 'transactions' && (
          <TransactionsView
            transactions={state.transactions}
            language={state.language}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            state={state}
            levelInfo={levelInfo}
            levelsConfig={state.levelsConfig}
            creaturesCatalog={state.creaturesCatalog}
            onNavigate={(tab) => setActiveTab(tab)}
            onClaimLevelReward={handleClaimLevelReward}
            onFinishAllEggTimers={() =>
              setState((prev) => ({
                ...prev,
                activeEggs: prev.activeEggs.map((e) => ({
                  ...e,
                  endsAt: Math.min(e.endsAt, Date.now() - 1000),
                })),
              }))
            }
            onToggleSound={() =>
              setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            onToggleMusic={() =>
              setState((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }))
            }
            onSelectMusicTrack={(musicTrack: MusicTrackId) =>
              setState((prev) => ({ ...prev, musicEnabled: true, musicTrack }))
            }
            onChangeLanguage={(language) =>
              setState((prev) => ({ ...prev, language }))
            }
            onResetDemo={() => {
              const fresh = resetAppState();
              setState(fresh);
            }}
          />
        )}

        {activeTab === 'admin' && (
          <AdminView
            eggsCatalog={state.eggsCatalog}
            creaturesCatalog={state.creaturesCatalog}
            fusionRules={state.fusionRules}
            levelsConfig={state.levelsConfig}
            activeEggs={state.activeEggs}
            balanceUsdt={state.user.balanceUsdt}
            currentTier={state.user.tier}
            premiumConfigs={state.premiumConfigs}
            onSaveEgg={(egg) =>
              setState((prev) => {
                const exists = prev.eggsCatalog.some((e) => e.id === egg.id);
                return {
                  ...prev,
                  eggsCatalog: exists
                    ? prev.eggsCatalog.map((e) => (e.id === egg.id ? egg : e))
                    : [...prev.eggsCatalog, egg],
                };
              })
            }
            onDeleteEgg={(eggId) =>
              setState((prev) => ({
                ...prev,
                eggsCatalog: prev.eggsCatalog.filter((e) => e.id !== eggId),
              }))
            }
            onSaveCreature={(creature, assignedEggIds) =>
              setState((prev) => {
                const exists = prev.creaturesCatalog.some((c) => c.id === creature.id);
                const nextCatalog = exists
                  ? prev.creaturesCatalog.map((c) => (c.id === creature.id ? creature : c))
                  : [...prev.creaturesCatalog, creature];

                const nextEggs = assignedEggIds
                  ? prev.eggsCatalog.map((egg) => {
                      const hasIt = egg.creaturePool.some(
                        (p) => p.creatureId === creature.id
                      );
                      const shouldHave = assignedEggIds.includes(egg.id);
                      if (shouldHave && !hasIt) {
                        return {
                          ...egg,
                          creaturePool: [
                            ...egg.creaturePool,
                            { creatureId: creature.id, weight: 15 },
                          ],
                        };
                      }
                      if (!shouldHave && hasIt) {
                        return {
                          ...egg,
                          creaturePool: egg.creaturePool.filter(
                            (p) => p.creatureId !== creature.id
                          ),
                        };
                      }
                      return egg;
                    })
                  : prev.eggsCatalog;

                return {
                  ...prev,
                  creaturesCatalog: nextCatalog,
                  eggsCatalog: nextEggs,
                };
              })
            }
            onDeleteCreature={(creatureId) =>
              setState((prev) => ({
                ...prev,
                creaturesCatalog: prev.creaturesCatalog.filter((c) => c.id !== creatureId),
                eggsCatalog: prev.eggsCatalog.map((egg) => ({
                  ...egg,
                  creaturePool: egg.creaturePool.filter((p) => p.creatureId !== creatureId),
                })),
              }))
            }
            onSaveFusionRule={(rule: FusionRule) =>
              setState((prev) => {
                const exists = prev.fusionRules.some((r) => r.id === rule.id);
                return {
                  ...prev,
                  fusionRules: exists
                    ? prev.fusionRules.map((r) => (r.id === rule.id ? rule : r))
                    : [...prev.fusionRules, rule],
                };
              })
            }
            onDeleteFusionRule={(ruleId) =>
              setState((prev) => ({
                ...prev,
                fusionRules: prev.fusionRules.filter((r) => r.id !== ruleId),
              }))
            }
            onSaveLevel={(lvl) =>
              setState((prev) => ({
                ...prev,
                levelsConfig: prev.levelsConfig.map((l) =>
                  l.level === lvl.level ? lvl : l
                ),
              }))
            }
            onAdjustTimers={(delta) =>
              setState((prev) => ({
                ...prev,
                activeEggs: prev.activeEggs.map((e) => ({
                  ...e,
                  endsAt:
                    delta === 'finish_all'
                      ? Date.now() - 1000
                      : e.endsAt + delta * 1000,
                })),
              }))
            }
            onSpawnActiveEgg={(eggId) => {
              const def = state.eggsCatalog.find((e) => e.id === eggId);
              if (!def) return;
              const now = Date.now();
              const inst: ActiveEggInstance = {
                instanceId: makeId('egg-adm'),
                eggId: def.id,
                startedAt: now,
                endsAt: now + def.incubationSeconds * 1000,
                source: 'admin',
              };
              setState((prev) => ({
                ...prev,
                activeEggs: [...prev.activeEggs, inst],
                selectedEggInstanceId: inst.instanceId,
              }));
            }}
            onAdjustBalanceUsdt={(val) =>
              setState((prev) => ({
                ...prev,
                user: { ...prev.user, balanceUsdt: Number(val.toFixed(2)) },
              }))
            }
            onSetTier={(tier) =>
              setState((prev) => ({ ...prev, user: { ...prev.user, tier } }))
            }
            onResetRouletteCooldown={() =>
              setState((prev) => ({ ...prev, lastRouletteSpinAt: 0 }))
            }
            onResetAll={() => {
              const fresh = resetAppState();
              setState(fresh);
            }}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        language={state.language}
        readyCount={readyCount}
        collectionCount={state.collection.length}
        claimableRewardsCount={levelInfo.claimableLevels.length}
        onSelect={switchTab}
      />

      {walletMode && (
        <WalletModal
          language={state.language}
          initialMode={walletMode}
          balanceUsdt={state.user.balanceUsdt}
          onClose={() => setWalletMode(null)}
          onDeposit={(amt) => {
            const now = Date.now();
            setState((prev) => ({
              ...prev,
              user: {
                ...prev.user,
                balanceUsdt: Number((prev.user.balanceUsdt + amt).toFixed(2)),
              },
              transactions: addTx(prev.transactions, {
                id: makeId('tx'),
                type: 'deposit',
                amountUsdt: amt,
                description: 'USDT Deposit',
                createdAt: now,
                status: 'completed',
                isVirtual: true,
              }),
            }));
          }}
          onWithdraw={(amt, dest) => {
            if (amt > state.user.balanceUsdt) {
              return {
                ok: false,
                error:
                  state.language === 'ru'
                    ? 'Недостаточно USDT на балансе.'
                    : 'Insufficient USDT balance.',
              };
            }
            const now = Date.now();
            setState((prev) => ({
              ...prev,
              user: {
                ...prev.user,
                balanceUsdt: Number((prev.user.balanceUsdt - amt).toFixed(2)),
              },
              transactions: addTx(prev.transactions, {
                id: makeId('tx'),
                type: 'withdraw',
                amountUsdt: -amt,
                description: `Withdraw: ${dest}`,
                createdAt: now,
                status: 'completed',
                isVirtual: true,
              }),
            }));
            return { ok: true };
          }}
        />
      )}

      {hatchingSession && (
        <HatchCinematicModal
          egg={hatchingSession.egg}
          creature={hatchingSession.creature}
          serialNumber={hatchingSession.serialNumber}
          backdropId={hatchingSession.backdropId}
          patternId={hatchingSession.patternId}
          soundEnabled={state.soundEnabled}
          language={state.language}
          onKeep={() => handleFinishHatch('keep')}
          onSell={() => handleFinishHatch('sell')}
        />
      )}

      {pendingLevelUp && (
        <LevelUpModal
          levelDef={pendingLevelUp}
          alreadyClaimed={state.user.claimedLevelRewards.includes(pendingLevelUp.level)}
          language={state.language}
          onClaimAndClose={(lvl) => {
            handleClaimLevelReward(lvl);
            setPendingLevelUp(null);
          }}
          onClose={() => setPendingLevelUp(null)}
        />
      )}
    </div>
  );
}

export default App;
