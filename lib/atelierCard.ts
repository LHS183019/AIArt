import type { CompatibleAtelierCardResult, LegacyAtelierCardResult } from '@/types/atelier';
import { attributeLine, renderCard } from '@/public/mini-games/game-01/talisman.js';
import type { TicketInput, TicketReceipt } from '@/types/ticket';
import { receiveTicket } from '@/stores/useTicketWalletStore';

const colors = { brass: ['黄铜', '#d7aa6c'], silver: ['银', '#d2d9dc'], copper: ['赤铜', '#ca8269'] } as const;
const shapes = { circle: '圆形', square: '方形', diamond: '菱形' } as const;
const symbols = { star: ['星芒', '✶'], moon: ['月牙', '☽'], sun: ['太阳', '☉'] } as const;

/** Convert the exact finished card into the wallet's persistent image and metadata. */
export function atelierCardToTicket(card: CompatibleAtelierCardResult): TicketInput {
  if ('paperColor' in card) {
    const attributes = attributeLine(card);
    return {
      id: card.id, issuedAt: card.issuedAt, title: attributes, description: attributes,
      artworkKind: 'talisman-v1', imageUrl: `data:image/svg+xml,${encodeURIComponent(renderCard(card))}`,
    };
  }
  return legacyCardToTicket(card);
}

function legacyCardToTicket(card: LegacyAtelierCardResult): TicketInput {
  const [colorName, color] = colors[card.color];
  const shapeName = shapes[card.shape];
  const [symbolName, glyph] = symbols[card.symbol];
  const outline = card.shape === 'circle' ? '<circle cx="160" cy="160" r="100"/>' :
    card.shape === 'square' ? '<rect x="60" y="60" width="200" height="200" rx="5"/>' :
      '<path d="M160 24 296 160 160 296 24 160Z"/>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320"><rect width="320" height="320" fill="#17120e"/><g fill="none" stroke="${color}" stroke-width="5">${outline}</g><text x="160" y="193" text-anchor="middle" font-size="110" fill="${color}">${glyph}</text></svg>`;
  return { id: card.id, issuedAt: card.issuedAt, title: `${symbolName}守护印`, description: `${colorName} · ${shapeName} · ${symbolName}`, imageUrl: `data:image/svg+xml,${encodeURIComponent(svg)}` };
}

/** Call only after the visitor successfully takes the card from the slot. */
export function receiveTakenAtelierCard(card: CompatibleAtelierCardResult): TicketReceipt {
  return receiveTicket(atelierCardToTicket(card));
}
