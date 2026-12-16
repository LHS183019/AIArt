import type { TalismanResult } from '@/public/mini-games/game-01/talisman.js';

/** V1.0 sealed result. Its creation ID is retained for retries. */
export type AtelierCardResult = TalismanResult;
export type { TalismanSelection } from '@/public/mini-games/game-01/talisman.js';

/** Historical three-attribute cards remain readable and receivable. */
export interface LegacyAtelierCardResult {
  id: string;
  issuedAt: string;
  color: 'brass' | 'silver' | 'copper';
  shape: 'circle' | 'square' | 'diamond';
  symbol: 'star' | 'moon' | 'sun';
}
export type CompatibleAtelierCardResult = AtelierCardResult | LegacyAtelierCardResult;
