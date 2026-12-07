/** Immutable result for one card, created by the installation and reused on retries. */
export interface AtelierCardResult {
  id: string;
  issuedAt: string;
  color: 'brass' | 'silver' | 'copper';
  shape: 'circle' | 'square' | 'diamond';
  symbol: 'star' | 'moon' | 'sun';
}
