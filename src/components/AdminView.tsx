import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  ActiveEggInstance,
  CreatureAnimationType,
  CreatureArchetype,
  CreatureDefinition,
  CreaturePattern,
  CreatureSoundProfile,
  EggCategory,
  EggDefinition,
  EggModelId,
  FusionOutcome,
  FusionRule,
  LevelRewardDefinition,
  PremiumTierConfig,
  PremiumTierId,
  RARITIES,
  Rarity,
} from '../types/incubator';
import { formatUsdt, makeId } from '../services/storage';
import { EggThumb3D, CreatureThumb3D } from './CollectibleThumb';
import { UsdtIcon, UsdtTag } from './UsdtBadge';

interface AdminViewProps {
  eggsCatalog: EggDefinition[];
  creaturesCatalog: CreatureDefinition[];
  fusionRules: FusionRule[];
  levelsConfig: LevelRewardDefinition[];
  activeEggs: ActiveEggInstance[];
  balanceUsdt: number;
  currentTier: PremiumTierId;
  premiumConfigs: Record<PremiumTierId, PremiumTierConfig>;
  onSaveEgg: (egg: EggDefinition) => void;
  onDeleteEgg: (eggId: string) => void;
  onSaveCreature: (creature: CreatureDefinition, assignedEggIds?: string[]) => void;
  onDeleteCreature: (creatureId: string) => void;
  onSaveFusionRule: (rule: FusionRule) => void;
  onDeleteFusionRule: (ruleId: string) => void;
  onSaveLevel: (lvl: LevelRewardDefinition) => void;
  onAdjustTimers: (deltaSeconds: number | 'finish_all') => void;
  onSpawnActiveEgg: (eggId: string) => void;
  onAdjustBalanceUsdt: (newBalance: number) => void;
  onSetTier: (tier: PremiumTierId) => void;
  onResetRouletteCooldown: () => void;
  onResetAll: () => void;
}

const MODEL_IDS: EggModelId[] = [
  'mystery_question',
  'organic_pod',
  'mechanical_gear',
  'crystal_cluster',
  'shadow_cage',
  'magical_rune',
  'golden_filigree',
  'alien_chrysalis',
  'dragon_scales',
  'ancient_monolith',
  'divine_seraph',
  'cosmic_astrolabe',
  'mythic_singularity',
];

const EGG_CATEGORIES: EggCategory[] = [
  'Popular Eggs',
  'Starter Collection',
  'Rare Collection',
  'Premium Eggs',
  'Legendary Eggs',
  'Exclusive Collection',
];

const ARCHETYPES: CreatureArchetype[] = [
  'meme_hero',
  'space_explorer',
  'superhero',
  'world_icon',
  'puffling',
  'horned_beast',
  'alien_squid',
  'magical_owl',
  'elemental_golem',
  'dragon_wyrm',
  'mech_automaton',
  'shadow_wraith',
  'legendary_titan',
  'mythic_sovereign',
];

const ANIMATIONS: CreatureAnimationType[] = [
  'bounce',
  'dragon_breath',
  'ghost_float',
  'mech_whir',
  'magic_pulse',
  'golem_slam',
  'alien_hover',
  'apex_roar',
];

const SOUNDS: CreatureSoundProfile[] = [
  'cute_chirp',
  'dragon_roar',
  'ghost_wail',
  'mech_servo',
  'crystal_chime',
  'beast_growl',
  'alien_warble',
  'mythic_chord',
];

const PATTERNS: CreaturePattern[] = [
  'solid',
  'spots',
  'stripes',
  'scales',
  'circuits',
  'runes',
  'nebula',
];

export const AdminView: React.FC<AdminViewProps> = ({
  eggsCatalog,
  creaturesCatalog,
  fusionRules,
  levelsConfig,
  activeEggs,
  balanceUsdt,
  currentTier,
  onSaveEgg,
  onDeleteEgg,
  onSaveCreature,
  onDeleteCreature,
  onSaveFusionRule,
  onDeleteFusionRule,
  onSaveLevel,
  onAdjustTimers,
  onSpawnActiveEgg,
  onAdjustBalanceUsdt,
  onSetTier,
  onResetRouletteCooldown,
  onResetAll,
}) => {
  const [tab, setTab] = useState<'eggs' | 'creatures' | 'fusion' | 'levels' | 'sim'>('eggs');
  const [notice, setNotice] = useState<string | null>(null);

  // Egg editor state
  const [editingEgg, setEditingEgg] = useState<EggDefinition>(eggsCatalog[0]);

  // Creature editor state
  const [editingCreature, setEditingCreature] = useState<CreatureDefinition>(creaturesCatalog[0]);
  const assignedEggIdsForEditingCreature = useMemo(() => {
    return eggsCatalog
      .filter((e) => e.creaturePool.some((p) => p.creatureId === editingCreature.id))
      .map((e) => e.id);
  }, [eggsCatalog, editingCreature.id]);
  const [creatureEggsSelected, setCreatureEggsSelected] = useState<string[]>(
    assignedEggIdsForEditingCreature
  );

  // Sync creature eggs checkboxes when switching creature
  const selectCreatureForEdit = (c: CreatureDefinition) => {
    setEditingCreature(c);
    setCreatureEggsSelected(
      eggsCatalog
        .filter((e) => e.creaturePool.some((p) => p.creatureId === c.id))
        .map((e) => e.id)
    );
  };

  // Fusion editor state
  const [ruleId, setRuleId] = useState<string>('');
  const [ruleEggA, setRuleEggA] = useState<string>(eggsCatalog[0]?.id || '');
  const [ruleEggB, setRuleEggB] = useState<string>(eggsCatalog[1]?.id || eggsCatalog[0]?.id || '');
  const [ruleOutcomes, setRuleOutcomes] = useState<FusionOutcome[]>([
    { eggId: eggsCatalog[0]?.id || '', probability: 20 },
    { eggId: eggsCatalog[2]?.id || eggsCatalog[0]?.id || '', probability: 80 },
  ]);

  // Level editor state
  const [editingLevel, setEditingLevel] = useState<LevelRewardDefinition>(levelsConfig[0]);

  // Balance input
  const [balanceInput, setBalanceInput] = useState(String(balanceUsdt));

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const fusionSum = ruleOutcomes.reduce((s, o) => s + Number(o.probability || 0), 0);

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6 pb-12 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="text-xs text-[#75C9FF] font-semibold">
            Control Center · Full Catalog, 3D Models, Fusion & Levels
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Admin Studio
          </h1>
        </div>
        {notice && (
          <div className="px-4 py-2 rounded-xl bg-[#38AFFF]/20 text-[#75C9FF] text-xs font-semibold inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            <span>{notice}</span>
          </div>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'eggs', label: `Eggs (${eggsCatalog.length})` },
          { id: 'creatures', label: `Creatures (${creaturesCatalog.length})` },
          { id: 'fusion', label: `Fusion Rules (${fusionRules.length})` },
          { id: 'levels', label: `Levels (${levelsConfig.length})` },
          { id: 'sim', label: 'Timers & Balance' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`shrink-0 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              tab === t.id
                ? 'bg-[#38AFFF] text-[#04101E]'
                : 'bg-[#101B2B] text-[#8CA3C7] hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* EGGS TAB */}
      {tab === 'eggs' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="rounded-3xl bg-[#101B2B] p-4 space-y-2.5 max-h-[600px] overflow-y-auto">
            <div className="flex items-center justify-between pb-1">
              <span className="text-xs font-semibold text-white">Eggs Catalog</span>
              <button
                type="button"
                onClick={() =>
                  setEditingEgg({
                    id: makeId('egg'),
                    name: 'New Custom Egg',
                    rarity: 'Rare',
                    category: 'Rare Collection',
                    description: 'Custom 3D capsule configured in Admin Studio.',
                    priceUsdt: 25,
                    incubationSeconds: 3600,
                    probabilities: { Common: 25, Rare: 55, Epic: 18, Legendary: 2, Mythic: 0 },
                    creaturePool: creaturesCatalog.slice(0, 4).map((c) => ({
                      creatureId: c.id,
                      weight: 25,
                    })),
                    visual: {
                      modelId: 'crystal_cluster',
                      primaryColor: '#1E4E8C',
                      secondaryColor: '#38AFFF',
                      accentColor: '#BCEEFF',
                      glowColor: '#38AFFF',
                      bgStart: '#12294B',
                      bgEnd: '#08111F',
                    },
                    tierOrder: eggsCatalog.length + 1,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-[#38AFFF] text-[#04101E] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> New Egg
              </button>
            </div>
            {eggsCatalog.map((e) => (
              <div
                key={e.id}
                onClick={() => setEditingEgg(e)}
                className={`p-2.5 rounded-2xl flex items-center justify-between gap-2 cursor-pointer ${
                  editingEgg.id === e.id ? 'bg-[#172B47] ring-1 ring-[#38AFFF]' : 'bg-[#0B1525]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <EggThumb3D visual={e.visual} alt={e.name} className="w-10 h-10 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{e.name}</div>
                    <div className="text-[10px] text-[#7E94B8] font-mono-tabular flex items-center gap-1">
                      <UsdtTag amount={formatUsdt(e.priceUsdt)} iconSize={10} />
                      <span>· {e.visual.modelId}</span>
                    </div>
                  </div>
                </div>
                {eggsCatalog.length > 1 && (
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onDeleteEgg(e.id);
                      showToast(`Deleted ${e.name}`);
                    }}
                    className="p-1.5 text-[#7E94B8] hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="lg:col-span-2 rounded-3xl bg-[#101B2B] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">
                Edit Egg · {editingEgg.name}
              </h2>
              <button
                type="button"
                onClick={() => {
                  onSpawnActiveEgg(editingEgg.id);
                  showToast(`Spawned ${editingEgg.name} into Active Incubator`);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#182B47] text-[#75C9FF] text-xs font-semibold cursor-pointer"
              >
                + Spawn Active Egg
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Name</span>
                <input
                  value={editingEgg.name}
                  onChange={(e) => setEditingEgg({ ...editingEgg, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">3D Model Geometry</span>
                <select
                  value={editingEgg.visual.modelId}
                  onChange={(e) =>
                    setEditingEgg({
                      ...editingEgg,
                      visual: { ...editingEgg.visual, modelId: e.target.value as EggModelId },
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
                >
                  {MODEL_IDS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Price (USDT)</span>
                <input
                  type="number"
                  step="any"
                  value={editingEgg.priceUsdt}
                  onChange={(e) =>
                    setEditingEgg({ ...editingEgg, priceUsdt: Number(e.target.value) || 1 })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10 font-mono-tabular"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Incubation (seconds)</span>
                <input
                  type="number"
                  value={editingEgg.incubationSeconds}
                  onChange={(e) =>
                    setEditingEgg({
                      ...editingEgg,
                      incubationSeconds: Math.max(5, Number(e.target.value) || 60),
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10 font-mono-tabular"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Rarity</span>
                <select
                  value={editingEgg.rarity}
                  onChange={(e) =>
                    setEditingEgg({ ...editingEgg, rarity: e.target.value as Rarity })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
                >
                  {RARITIES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Category</span>
                <select
                  value={editingEgg.category}
                  onChange={(e) =>
                    setEditingEgg({ ...editingEgg, category: e.target.value as EggCategory })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
                >
                  {EGG_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Card Background Start</span>
                <input
                  type="color"
                  value={editingEgg.visual.bgStart}
                  onChange={(e) =>
                    setEditingEgg({
                      ...editingEgg,
                      visual: { ...editingEgg.visual, bgStart: e.target.value },
                    })
                  }
                  className="w-full h-10 p-1 rounded-xl bg-[#080F1B] border border-white/10"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Card Background End</span>
                <input
                  type="color"
                  value={editingEgg.visual.bgEnd}
                  onChange={(e) =>
                    setEditingEgg({
                      ...editingEgg,
                      visual: { ...editingEgg.visual, bgEnd: e.target.value },
                    })
                  }
                  className="w-full h-10 p-1 rounded-xl bg-[#080F1B] border border-white/10"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="text-[#8CA3C7]">Description</span>
              <textarea
                rows={2}
                value={editingEgg.description}
                onChange={(e) => setEditingEgg({ ...editingEgg, description: e.target.value })}
                className="w-full p-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                onSaveEgg(editingEgg);
                showToast(`Saved ${editingEgg.name}`);
              }}
              className="w-full min-h-[44px] rounded-2xl bg-[#38AFFF] hover:bg-[#58BDFF] text-[#04101E] font-display font-bold text-xs cursor-pointer"
            >
              SAVE EGG CONFIGURATION
            </button>
          </div>
        </div>
      )}

      {/* CREATURES TAB */}
      {tab === 'creatures' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="rounded-3xl bg-[#101B2B] p-4 space-y-2 max-h-[600px] overflow-y-auto">
            <div className="flex items-center justify-between pb-1">
              <span className="text-xs font-semibold text-white">Creatures ({creaturesCatalog.length})</span>
              <button
                type="button"
                onClick={() =>
                  selectCreatureForEdit({
                    id: makeId('cr'),
                    name: 'New 3D Monster',
                    rarity: 'Epic',
                    series: 'Admin Series',
                    personality: 'Fierce & Curious',
                    description: 'Created inside Admin Studio.',
                    archetype: 'dragon_wyrm',
                    animationType: 'dragon_breath',
                    soundProfile: 'dragon_roar',
                    pattern: 'scales',
                    primaryColor: '#2B4C7E',
                    secondaryColor: '#567EBB',
                    accentColor: '#75C9FF',
                    eyeColor: '#FFFFFF',
                    scale: 1,
                    hornCount: 2,
                    hasWings: true,
                    hasTail: true,
                    estimatedValueUsdt: 48,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-[#38AFFF] text-[#04101E] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> New Monster
              </button>
            </div>
            {creaturesCatalog.map((c) => (
              <div
                key={c.id}
                onClick={() => selectCreatureForEdit(c)}
                className={`p-2.5 rounded-2xl flex items-center justify-between gap-2 cursor-pointer ${
                  editingCreature.id === c.id ? 'bg-[#172B47] ring-1 ring-[#38AFFF]' : 'bg-[#0B1525]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CreatureThumb3D creature={c} className="w-10 h-10 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{c.name}</div>
                    <div className="text-[10px] text-[#7E94B8] flex items-center gap-1">
                      <span>{c.rarity} ·</span>
                      <UsdtTag amount={formatUsdt(c.estimatedValueUsdt)} iconSize={10} />
                    </div>
                  </div>
                </div>
                {creaturesCatalog.length > 1 && (
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onDeleteCreature(c.id);
                      showToast(`Deleted ${c.name}`);
                    }}
                    className="p-1.5 text-[#7E94B8] hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="lg:col-span-2 rounded-3xl bg-[#101B2B] p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-white">
              Edit Creature · {editingCreature.name}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Name</span>
                <input
                  value={editingCreature.name}
                  onChange={(e) =>
                    setEditingCreature({ ...editingCreature, name: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Est. Value (USDT)</span>
                <input
                  type="number"
                  step="any"
                  value={editingCreature.estimatedValueUsdt}
                  onChange={(e) =>
                    setEditingCreature({
                      ...editingCreature,
                      estimatedValueUsdt: Number(e.target.value) || 1,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10 font-mono-tabular"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">3D Archetype</span>
                <select
                  value={editingCreature.archetype}
                  onChange={(e) =>
                    setEditingCreature({
                      ...editingCreature,
                      archetype: e.target.value as CreatureArchetype,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
                >
                  {ARCHETYPES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Rarity</span>
                <select
                  value={editingCreature.rarity}
                  onChange={(e) =>
                    setEditingCreature({ ...editingCreature, rarity: e.target.value as Rarity })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
                >
                  {RARITIES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Animation</span>
                <select
                  value={editingCreature.animationType}
                  onChange={(e) =>
                    setEditingCreature({
                      ...editingCreature,
                      animationType: e.target.value as CreatureAnimationType,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
                >
                  {ANIMATIONS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Sound Profile</span>
                <select
                  value={editingCreature.soundProfile}
                  onChange={(e) =>
                    setEditingCreature({
                      ...editingCreature,
                      soundProfile: e.target.value as CreatureSoundProfile,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
                >
                  {SOUNDS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Surface Pattern</span>
                <select
                  value={editingCreature.pattern}
                  onChange={(e) =>
                    setEditingCreature({
                      ...editingCreature,
                      pattern: e.target.value as CreaturePattern,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
                >
                  {PATTERNS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center gap-4 pt-4">
                <label className="flex items-center gap-1.5 text-white">
                  <input
                    type="checkbox"
                    checked={editingCreature.hasWings}
                    onChange={(e) =>
                      setEditingCreature({ ...editingCreature, hasWings: e.target.checked })
                    }
                  />
                  <span>Wings</span>
                </label>
                <label className="flex items-center gap-1.5 text-white">
                  <input
                    type="checkbox"
                    checked={editingCreature.hasTail}
                    onChange={(e) =>
                      setEditingCreature({ ...editingCreature, hasTail: e.target.checked })
                    }
                  />
                  <span>Tail</span>
                </label>
              </div>
            </div>

            {/* Assign to Eggs */}
            <div className="space-y-2 text-xs">
              <span className="text-[#8CA3C7] font-semibold">Assigned Egg Drop Pools</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {eggsCatalog.map((e) => {
                  const checked = creatureEggsSelected.includes(e.id);
                  return (
                    <label
                      key={e.id}
                      className={`px-3 py-2 rounded-xl flex items-center gap-2 cursor-pointer border ${
                        checked
                          ? 'bg-[#172B47] border-[#38AFFF]/50 text-white'
                          : 'bg-[#080F1B] border-white/5 text-[#7E94B8]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(ev) => {
                          if (ev.target.checked) {
                            setCreatureEggsSelected((prev) => [...prev, e.id]);
                          } else {
                            setCreatureEggsSelected((prev) => prev.filter((id) => id !== e.id));
                          }
                        }}
                      />
                      <span className="truncate">{e.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onSaveCreature(editingCreature, creatureEggsSelected);
                showToast(`Saved ${editingCreature.name}`);
              }}
              className="w-full min-h-[44px] rounded-2xl bg-[#38AFFF] hover:bg-[#58BDFF] text-[#04101E] font-display font-bold text-xs cursor-pointer"
            >
              SAVE CREATURE & DROP ASSIGNMENTS
            </button>
          </div>
        </div>
      )}

      {/* FUSION RULES TAB */}
      {tab === 'fusion' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-3xl bg-[#101B2B] p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-white">Existing Fusion Rules</h2>
            {fusionRules.map((r) => {
              const a = eggsCatalog.find((e) => e.id === r.eggIdA);
              const b = eggsCatalog.find((e) => e.id === r.eggIdB);
              return (
                <div
                  key={r.id}
                  className="rounded-2xl bg-[#0B1525] p-3.5 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="font-semibold text-white">
                      {a?.name || r.eggIdA} + {b?.name || r.eggIdB}
                    </div>
                    <div className="text-[11px] text-[#8CA3C7]">
                      {r.outcomes
                        .map((o) => {
                          const t = eggsCatalog.find((e) => e.id === o.eggId);
                          return `${t?.name || o.eggId} (${o.probability}%)`;
                        })
                        .join(' · ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setRuleId(r.id);
                        setRuleEggA(r.eggIdA);
                        setRuleEggB(r.eggIdB);
                        setRuleOutcomes(r.outcomes);
                      }}
                      className="text-[#75C9FF] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteFusionRule(r.id);
                        showToast('Deleted fusion rule');
                      }}
                      className="text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-3xl bg-[#101B2B] p-5 space-y-4 text-xs">
            <h2 className="font-display text-base font-semibold text-white">
              {ruleId ? 'Edit Fusion Rule' : 'Create Fusion Rule'}
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Input Egg A</span>
                <select
                  value={ruleEggA}
                  onChange={(e) => setRuleEggA(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
                >
                  {eggsCatalog.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[#8CA3C7]">Input Egg B</span>
                <select
                  value={ruleEggB}
                  onChange={(e) => setRuleEggB(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
                >
                  {eggsCatalog.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[#8CA3C7]">Outcomes (Must Total 100%)</span>
                <span
                  className={`font-mono-tabular font-bold ${
                    Math.abs(fusionSum - 100) < 0.01 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  Total: {fusionSum}%
                </span>
              </div>

              {ruleOutcomes.map((out, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    value={out.eggId}
                    onChange={(e) =>
                      setRuleOutcomes((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, eggId: e.target.value } : x))
                      )
                    }
                    className="flex-1 h-9 px-2.5 rounded-xl bg-[#080F1B] text-white border border-white/10"
                  >
                    {eggsCatalog.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name} (T{e.tierOrder})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={out.probability}
                    onChange={(e) =>
                      setRuleOutcomes((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, probability: Number(e.target.value) || 0 } : x
                        )
                      )
                    }
                    className="w-20 h-9 px-2.5 rounded-xl bg-[#080F1B] text-white border border-white/10 font-mono-tabular"
                  />
                  {ruleOutcomes.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setRuleOutcomes((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  setRuleOutcomes((prev) => [
                    ...prev,
                    { eggId: eggsCatalog[0]?.id || '', probability: 0 },
                  ])
                }
                className="text-[#75C9FF] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Outcome
              </button>
            </div>

            <button
              type="button"
              disabled={Math.abs(fusionSum - 100) >= 0.01}
              onClick={() => {
                onSaveFusionRule({
                  id: ruleId || makeId('rule'),
                  eggIdA: ruleEggA,
                  eggIdB: ruleEggB,
                  outcomes: ruleOutcomes,
                });
                setRuleId('');
                showToast('Saved fusion rule (100% validated)');
              }}
              className={`w-full min-h-[44px] rounded-2xl font-display font-bold text-xs cursor-pointer ${
                Math.abs(fusionSum - 100) < 0.01
                  ? 'bg-[#38AFFF] text-[#04101E]'
                  : 'bg-[#17253B] text-[#6B82A6] cursor-not-allowed'
              }`}
            >
              SAVE FUSION RULE
            </button>
          </div>
        </div>
      )}

      {/* LEVELS TAB */}
      {tab === 'levels' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-3xl bg-[#101B2B] p-4 space-y-2">
            {levelsConfig
              .slice()
              .sort((a, b) => a.level - b.level)
              .map((lvl) => (
                <button
                  key={lvl.level}
                  type="button"
                  onClick={() => setEditingLevel(lvl)}
                  className={`w-full p-3 rounded-2xl text-left flex items-center justify-between text-xs cursor-pointer ${
                    editingLevel.level === lvl.level
                      ? 'bg-[#172B47] ring-1 ring-[#38AFFF]'
                      : 'bg-[#0B1525]'
                  }`}
                >
                  <div>
                    <div className="font-semibold text-white">
                      Lv.{lvl.level} · {lvl.name}
                    </div>
                    <div className="text-[11px] text-[#8CA3C7]">{lvl.rewardTitle}</div>
                  </div>
                  <div className="text-right font-mono-tabular">
                    <UsdtTag
                      amount={formatUsdt(lvl.thresholdUsdt)}
                      iconSize={11}
                      className="text-[#75C9FF]"
                    />
                    <div className="text-[10px] text-[#7E94B8]">
                      {lvl.enabled ? 'Enabled' : 'Disabled'}
                    </div>
                  </div>
                </button>
              ))}
          </div>

          <div className="rounded-3xl bg-[#101B2B] p-5 space-y-3 text-xs">
            <h2 className="font-display text-base font-semibold text-white">
              Configure Level {editingLevel.level}
            </h2>
            <label className="block space-y-1">
              <span className="text-[#8CA3C7]">Rank Name</span>
              <input
                value={editingLevel.name}
                onChange={(e) => setEditingLevel({ ...editingLevel, name: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[#8CA3C7]">Required Cumulative Egg Spend (USDT)</span>
              <input
                type="number"
                value={editingLevel.thresholdUsdt}
                onChange={(e) =>
                  setEditingLevel({
                    ...editingLevel,
                    thresholdUsdt: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10 font-mono-tabular"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[#8CA3C7]">Reward Title</span>
              <input
                value={editingLevel.rewardTitle}
                onChange={(e) =>
                  setEditingLevel({ ...editingLevel, rewardTitle: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10"
              />
            </label>
            <label className="flex items-center gap-2 text-white py-1">
              <input
                type="checkbox"
                checked={editingLevel.enabled}
                onChange={(e) =>
                  setEditingLevel({ ...editingLevel, enabled: e.target.checked })
                }
              />
              <span>Reward Enabled</span>
            </label>
            <button
              type="button"
              onClick={() => {
                onSaveLevel(editingLevel);
                showToast(`Updated Level ${editingLevel.level}`);
              }}
              className="w-full min-h-[44px] rounded-2xl bg-[#38AFFF] text-[#04101E] font-display font-bold text-xs cursor-pointer"
            >
              SAVE LEVEL CONFIG
            </button>
          </div>
        </div>
      )}

      {/* TIMERS & BALANCES TAB */}
      {tab === 'sim' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="rounded-3xl bg-[#101B2B] p-5 space-y-4">
            <div className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <Clock className="w-4 h-4 text-[#38AFFF]" />
              <span>Incubation Timers ({activeEggs.length} active)</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onAdjustTimers('finish_all');
                  showToast('All active eggs marked ready to hatch!');
                }}
                className="h-11 rounded-xl bg-[#38AFFF] text-[#04101E] font-bold cursor-pointer"
              >
                Finish All Now
              </button>
              <button
                type="button"
                onClick={() => {
                  onAdjustTimers(-3600);
                  showToast('Reduced active timers by 1 hour');
                }}
                className="h-11 rounded-xl bg-[#162742] text-white font-semibold cursor-pointer"
              >
                -1 Hour
              </button>
              <button
                type="button"
                onClick={() => {
                  onAdjustTimers(3600);
                  showToast('Added 1 hour to active timers');
                }}
                className="h-11 rounded-xl bg-[#162742] text-white font-semibold cursor-pointer"
              >
                +1 Hour
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetRouletteCooldown();
                  showToast('Daily Roulette cooldown cleared');
                }}
                className="h-11 rounded-xl bg-[#162742] text-[#75C9FF] font-semibold cursor-pointer"
              >
                Reset Roulette Timer
              </button>
            </div>
          </div>

          <div className="rounded-3xl bg-[#101B2B] p-5 space-y-4">
            <div className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <Layers className="w-4 h-4 text-[#75C9FF]" />
              <UsdtIcon size={15} />
              <span>Virtual USDT & Tier Override</span>
            </div>

            <div className="flex gap-2">
              <input
                type="number"
                value={balanceInput}
                onChange={(e) => setBalanceInput(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl bg-[#080F1B] text-white border border-white/10 font-mono-tabular"
              />
              <button
                type="button"
                onClick={() => {
                  const val = Math.max(0, Number(balanceInput) || 0);
                  onAdjustBalanceUsdt(val);
                  showToast(`Virtual balance set to ${formatUsdt(val)} USDT`);
                }}
                className="px-4 h-10 rounded-xl bg-[#38AFFF] text-[#04101E] font-bold cursor-pointer"
              >
                Set USDT
              </button>
            </div>

            <div className="flex gap-2">
              {(['FREE', 'PREMIUM', 'PREMIUM_UNLIMITED'] as PremiumTierId[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    onSetTier(t);
                    showToast(`Switched tier to ${t}`);
                  }}
                  className={`flex-1 h-10 rounded-xl font-semibold cursor-pointer ${
                    currentTier === t
                      ? 'bg-[#38AFFF] text-[#04101E]'
                      : 'bg-[#080F1B] text-[#8CA3C7]'
                  }`}
                >
                  {t.replace('PREMIUM_', '')}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                onResetAll();
                showToast('Reset app state to defaults');
              }}
              className="w-full h-10 rounded-xl bg-red-500/15 text-red-300 font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Entire App State</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
