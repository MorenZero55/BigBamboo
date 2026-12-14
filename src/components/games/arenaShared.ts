import { CreatureDefinition, TransactionRecord } from '../../types/incubator';

export interface ArenaResultPayload {
  removeInstanceIds?: string[];
  addCreatures?: { creature: CreatureDefinition; eggName: string }[];
  usdtDelta?: number;
  txType?: TransactionRecord['type'];
  txDescription?: string;
}

export interface ArenaBotProfile {
  id: string;
  name: string;
  handle: string;
  color: string;
}

export const ARENA_BOTS: ArenaBotProfile[] = [
  { id: 'bot-1', name: 'Dmitry K.', handle: '@dmitry_gifts', color: '#38AFFF' },
  { id: 'bot-2', name: 'Elena M.', handle: '@elena_prism', color: '#A78BFA' },
  { id: 'bot-3', name: 'Artem V.', handle: '@artem_ton', color: '#34D399' },
  { id: 'bot-4', name: 'Nika S.', handle: '@nika_mint', color: '#F59E0B' },
  { id: 'bot-5', name: 'Viktor R.', handle: '@viktor_eth', color: '#FB7185' },
  { id: 'bot-6', name: 'Sofia L.', handle: '@sofia_drops', color: '#60A5FA' },
  { id: 'bot-7', name: 'Maxim P.', handle: '@max_vault', color: '#2DD4BF' },
];

export function pickBotCreatureNearValue(
  catalog: CreatureDefinition[],
  targetUsdt: number,
  tolerance = 0.75
): CreatureDefinition {
  if (catalog.length === 0) {
    throw new Error('Empty creatures catalog');
  }
  const minVal = Math.max(0.5, targetUsdt * (1 - tolerance));
  const maxVal = Math.max(minVal + 2, targetUsdt * (1 + tolerance));
  const matched = catalog.filter(
    (c) => c.estimatedValueUsdt >= minVal && c.estimatedValueUsdt <= maxVal
  );
  if (matched.length > 0) {
    return matched[Math.floor(Math.random() * matched.length)];
  }
  const sorted = [...catalog].sort(
    (a, b) =>
      Math.abs(a.estimatedValueUsdt - targetUsdt) - Math.abs(b.estimatedValueUsdt - targetUsdt)
  );
  const topSlice = sorted.slice(0, Math.min(4, sorted.length));
  return topSlice[Math.floor(Math.random() * topSlice.length)];
}

export function pickRandomBots(count: number): ArenaBotProfile[] {
  const pool = [...ARENA_BOTS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
