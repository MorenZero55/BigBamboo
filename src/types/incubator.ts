export type Currency = 'USDT';
export type AppLanguage = 'en' | 'ru';

export type Rarity = 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';

export const RARITIES: Rarity[] = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];

export type PremiumTierId = 'FREE' | 'PREMIUM' | 'PREMIUM_UNLIMITED';

export interface PremiumTierConfig {
  id: PremiumTierId;
  name: string;
  maxActiveEggs: number | null;
  purchaseCooldownSec: number;
  dailySpendLimitUsdt: number;
  upgradePriceUsdt: number;
  tagline: string;
}

export type EggModelId =
  | 'mystery_question'
  | 'organic_pod'
  | 'mechanical_gear'
  | 'crystal_cluster'
  | 'shadow_cage'
  | 'magical_rune'
  | 'golden_filigree'
  | 'alien_chrysalis'
  | 'dragon_scales'
  | 'ancient_monolith'
  | 'divine_seraph'
  | 'cosmic_astrolabe'
  | 'mythic_singularity';

export interface EggVisualStyle {
  modelId: EggModelId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  glowColor: string;
  bgStart: string;
  bgEnd: string;
}

export type EggCategory =
  | 'Popular Eggs'
  | 'Starter Collection'
  | 'Rare Collection'
  | 'Premium Eggs'
  | 'Legendary Eggs'
  | 'Exclusive Collection';

export interface EggCreatureDrop {
  creatureId: string;
  weight: number;
}

export interface EggDefinition {
  id: string;
  name: string;
  nameRu?: string;
  rarity: Rarity;
  category: EggCategory;
  popular?: boolean;
  description: string;
  descriptionRu?: string;
  priceUsdt: number;
  incubationSeconds: number;
  probabilities: Record<Rarity, number>;
  creaturePool: EggCreatureDrop[];
  visual: EggVisualStyle;
  tierOrder: number;
}

export interface ActiveEggInstance {
  instanceId: string;
  eggId: string;
  startedAt: number;
  endsAt: number;
  source: 'shop' | 'fusion' | 'starter' | 'admin' | 'roulette' | 'level';
}

export type CreatureArchetype =
  | 'meme_hero'
  | 'space_explorer'
  | 'superhero'
  | 'world_icon'
  | 'puffling'
  | 'horned_beast'
  | 'alien_squid'
  | 'magical_owl'
  | 'elemental_golem'
  | 'dragon_wyrm'
  | 'mech_automaton'
  | 'shadow_wraith'
  | 'legendary_titan'
  | 'mythic_sovereign';

export type CreatureAnimationType =
  | 'bounce'
  | 'dragon_breath'
  | 'ghost_float'
  | 'mech_whir'
  | 'magic_pulse'
  | 'golem_slam'
  | 'alien_hover'
  | 'apex_roar';

export type CreatureSoundProfile =
  | 'cute_chirp'
  | 'dragon_roar'
  | 'ghost_wail'
  | 'mech_servo'
  | 'crystal_chime'
  | 'beast_growl'
  | 'alien_warble'
  | 'mythic_chord';

export type CreaturePattern =
  | 'solid'
  | 'spots'
  | 'stripes'
  | 'scales'
  | 'circuits'
  | 'runes'
  | 'nebula';

export type GiftBackdropPattern =
  | 'stars'
  | 'diamonds'
  | 'circuits'
  | 'scales'
  | 'runes'
  | 'waves'
  | 'hexagons'
  | 'constellation'
  | 'crowns'
  | 'dots'
  | 'lightning'
  | 'hearts'
  | 'flames'
  | 'crystals'
  | 'spiral'
  | 'clover';

export interface CreatureBackdrop {
  bgStart: string;
  bgEnd: string;
  pattern: GiftBackdropPattern;
  backdropId?: string;
}

export interface CreatureDefinition {
  id: string;
  name: string;
  nameRu?: string;
  rarity: Rarity;
  series: string;
  seriesRu?: string;
  personality: string;
  description: string;
  descriptionRu?: string;
  archetype: CreatureArchetype;
  animationType: CreatureAnimationType;
  soundProfile: CreatureSoundProfile;
  pattern: CreaturePattern;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  eyeColor: string;
  scale: number;
  hornCount: number;
  hasWings: boolean;
  hasTail: boolean;
  estimatedValueUsdt: number;
  backdrop?: CreatureBackdrop;
}

export interface OwnedCreature {
  instanceId: string;
  creatureId: string;
  serialNumber: number;
  acquiredAt: number;
  eggName: string;
  backdropId?: string;
  patternId?: GiftBackdropPattern;
}

export type TransactionType =
  | 'deposit'
  | 'withdraw'
  | 'purchase'
  | 'sale'
  | 'fusion'
  | 'premium'
  | 'referral'
  | 'roulette'
  | 'level_reward'
  | 'admin';

export interface TransactionRecord {
  id: string;
  type: TransactionType;
  amountUsdt: number;
  description: string;
  createdAt: number;
  status: 'completed' | 'pending';
  isVirtual: true;
}

export interface ActivityEvent {
  id: string;
  actorName: string;
  actorHandle: string;
  action: 'hatched' | 'purchased' | 'fused' | 'upgraded' | 'sold' | 'roulette' | 'leveled';
  eggName?: string;
  subjectName: string;
  rarity?: Rarity;
  amountUsdt?: number;
  simulatedValueUsdt?: number;
  createdAt: number;
  isDemo: boolean;
}

export interface ReferralFriend {
  id: string;
  name: string;
  handle: string;
  joinedAt: number;
  bonusEarnedUsdt: number;
  eggsHatched: number;
  active: boolean;
  isDemo: boolean;
}

export interface ReferralHistoryItem {
  id: string;
  kind: 'reward' | 'transfer';
  title: string;
  amountUsdt: number;
  createdAt: number;
  isDemo: boolean;
}

export interface DemoUserSummary {
  id: string;
  name: string;
  username: string;
  tier: PremiumTierId;
  balanceUsdt: number;
  eggsOpened: number;
  creaturesCount: number;
  dailyProfitUsdt: number;
  referralsCount: number;
  joinedAt: number;
}

export interface FusionOutcome {
  eggId: string;
  probability: number;
}

export interface FusionRule {
  id: string;
  eggIdA: string;
  eggIdB: string;
  outcomes: FusionOutcome[];
}

export interface LevelRewardDefinition {
  level: number;
  name: string;
  thresholdUsdt: number;
  enabled: boolean;
  rewardKind: 'usdt' | 'egg' | 'creature' | 'badge';
  rewardTitle: string;
  rewardUsdt?: number;
  rewardEggId?: string;
  rewardCreatureId?: string;
  badgeTitle?: string;
}

export interface RoulettePrize {
  id: string;
  label: string;
  shortLabel: string;
  kind: 'usdt' | 'discount' | 'egg' | 'creature';
  amountUsdt?: number;
  discountPct?: number;
  eggId?: string;
  rarity?: Rarity;
  color: string;
  weight: number;
}

export interface RouletteHistoryEntry {
  id: string;
  prizeLabel: string;
  spunAt: number;
}

export interface UserStats {
  eggsPurchased: number;
  eggsOpened: number;
  creaturesSold: number;
  totalUsdtSpentOnEggs: number;
  totalSimulatedValueUsdt: number;
  totalReferralRewardsUsdt: number;
  dailyProfitDateKey: string;
  dailyProfitUsdt: number;
}

export type MusicTrackId =
  | 'cosmic_chill'
  | 'neon_lounge'
  | 'cyber_arcade'
  | 'golden_vault'
  | 'crystal_zen';

export interface AppState {
  version: number;
  soundEnabled: boolean;
  musicEnabled: boolean;
  musicTrack: MusicTrackId;
  language: AppLanguage;
  user: {
    id: string;
    name: string;
    username: string;
    photoUrl?: string;
    tier: PremiumTierId;
    balanceUsdt: number;
    referralBalanceUsdt: number;
    eggsOpened: number;
    referralCode: string;
    unlockedBadges: string[];
    claimedLevelRewards: number[];
    stats: UserStats;
  };
  activeEggs: ActiveEggInstance[];
  selectedEggInstanceId: string | null;
  collection: OwnedCreature[];
  eggsCatalog: EggDefinition[];
  creaturesCatalog: CreatureDefinition[];
  fusionRules: FusionRule[];
  levelsConfig: LevelRewardDefinition[];
  premiumConfigs: Record<PremiumTierId, PremiumTierConfig>;
  transactions: TransactionRecord[];
  activityFeed: ActivityEvent[];
  referralFriends: ReferralFriend[];
  referralHistory: ReferralHistoryItem[];
  demoUsers: DemoUserSummary[];
  lastPurchaseAt: number;
  lastRouletteSpinAt: number;
  activeEggDiscountPct: number;
  rouletteHistory: RouletteHistoryEntry[];
  dailySpend: {
    dateKey: string;
    totalUsdt: number;
  };
  nextSerialNumber: number;
}

export type AppTab =
  | 'home'
  | 'shop'
  | 'collection'
  | 'game'
  | 'friends'
  | 'profile'
  | 'activity'
  | 'roulette'
  | 'premium'
  | 'transactions'
  | 'admin';
