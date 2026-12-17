'use client';

import { restoreCardArtwork } from '@/public/mini-games/game-01/talisman.js';
import { create } from 'zustand';
import type { TicketInput, TicketReceipt, WalletTicket } from '@/types/ticket';

export const TICKET_STORAGE_KEY = 'exhibition.ticket-wallet.v1';
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const shortText = (value: unknown, max: number): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= max;

export function parseTicket(value: unknown): TicketInput | null {
  if (!record(value) || !shortText(value.id, 160) || !shortText(value.title, 100) ||
    typeof value.issuedAt !== 'string' || !Number.isFinite(Date.parse(value.issuedAt))) return null;
  if (value.description !== undefined && (typeof value.description !== 'string' || value.description.length > 2000)) return null;
  if (value.artworkKind !== undefined && value.artworkKind !== 'talisman-v1') return null;
  if (value.imageUrl !== undefined && (typeof value.imageUrl !== 'string' || value.imageUrl.length > 2_000_000 ||
    !/^(?:\/(?!\/)|data:image\/(?:png|jpeg|webp|svg\+xml)[;,])/.test(value.imageUrl))) return null;
  let imageUrl = typeof value.imageUrl === 'string' ? value.imageUrl : undefined;
  if (value.artworkKind === 'talisman-v1' && imageUrl?.startsWith('data:image/svg+xml') &&
      imageUrl.includes('NOMEN') && typeof value.description === 'string') {
    const artwork = restoreCardArtwork(value.description);
    if (artwork) imageUrl = 'data:image/svg+xml,' + encodeURIComponent(artwork);
  }
  return { id: value.id.trim(), title: value.title.trim(), issuedAt: value.issuedAt,
    ...(typeof value.description === 'string' ? { description: value.description } : {}),
    ...(value.artworkKind === 'talisman-v1' ? { artworkKind: value.artworkKind } : {}),
    ...(imageUrl ? { imageUrl } : {}) };
}

function unique(tickets: WalletTicket[]) {
  const seen = new Set<string>();
  return tickets.filter((ticket) => { if (seen.has(ticket.id)) return false; seen.add(ticket.id); return true; });
}

function readTickets(): WalletTicket[] {
  const raw = localStorage.getItem(TICKET_STORAGE_KEY);
  if (!raw) return [];
  const saved: unknown = JSON.parse(raw);
  if (!record(saved) || saved.version !== 1 || !Array.isArray(saved.tickets)) throw new Error('Invalid wallet');
  return saved.tickets.flatMap((item: unknown) => {
    const ticket = parseTicket(item);
    return ticket && record(item) && typeof item.receivedAt === 'string' && Number.isFinite(Date.parse(item.receivedAt))
      ? [{ ...ticket, receivedAt: item.receivedAt }] : [];
  });
}

interface TicketWalletState {
  tickets: WalletTicket[];
  hydrated: boolean;
  storageError: boolean;
  newestId: string | null;
  hydrate: (refresh?: boolean) => void;
  receive: (input: unknown) => TicketReceipt;
  rename: (id: string, title: string) => boolean;
  clearWallet: () => boolean;
  acknowledge: () => void;
}

export const useTicketWalletStore = create<TicketWalletState>((set, get) => ({
  tickets: [], hydrated: false, storageError: false, newestId: null,
  hydrate: (refresh) => {
    if (typeof window === 'undefined' || (get().hydrated && !refresh)) return;
    try {
      const saved = readTickets();
      const savedIds = new Set(saved.map((ticket) => ticket.id));
      const tickets = unique([...saved, ...get().tickets]).sort((a, b) => Date.parse(b.receivedAt) - Date.parse(a.receivedAt));
      set({ tickets, hydrated: true, storageError: tickets.some((ticket) => !savedIds.has(ticket.id)) });
    }
    catch { set({ hydrated: true, storageError: true }); }
  },
  receive: (input) => {
    const ticket = parseTicket(input);
    if (!ticket) return { accepted: false, persisted: false, reason: 'invalid' };
    if (typeof window === 'undefined') return { accepted: false, persisted: false, reason: 'unavailable' };
    get().hydrate(true);
    if (get().tickets.some((item) => item.id === ticket.id)) {
      // A previous insertion may exist only in memory after a quota/permission
      // failure. Retry the write with the same ID; never create a second card.
      let persisted = true;
      try { localStorage.setItem(TICKET_STORAGE_KEY, JSON.stringify({ version: 1, tickets: get().tickets })); }
      catch { persisted = false; }
      set({ storageError: !persisted });
      return { accepted: false, persisted, reason: 'duplicate' };
    }
    const tickets = [{ ...ticket, receivedAt: new Date().toISOString() }, ...get().tickets];
    let persisted = true;
    try { localStorage.setItem(TICKET_STORAGE_KEY, JSON.stringify({ version: 1, tickets })); }
    catch { persisted = false; }
    set({ tickets, newestId: ticket.id, storageError: !persisted });
    return { accepted: true, persisted };
  },
  rename: (id, value) => {
    const title = value.trim();
    if (!shortText(title, 100)) return false;
    get().hydrate(true);
    if (!get().tickets.some(ticket => ticket.id === id && ticket.artworkKind === 'talisman-v1')) return false;
    const tickets = get().tickets.map(ticket => ticket.id === id ? { ...ticket, title } : ticket);
    try {
      localStorage.setItem(TICKET_STORAGE_KEY, JSON.stringify({ version: 1, tickets }));
      set({ tickets, storageError: false });
      return true;
    } catch {
      set({ storageError: true });
      return false;
    }
  },
  clearWallet: () => {
    try {
      localStorage.removeItem(TICKET_STORAGE_KEY);
      set({ tickets: [], newestId: null, hydrated: true, storageError: false });
      return true;
    } catch {
      set({ storageError: true });
      return false;
    }
  },
  acknowledge: () => set({ newestId: null }),
}));

/** Shared receipt entry for React exhibits. Iframes use the same receiver via postMessage. */
export function receiveTicket(ticket: TicketInput): TicketReceipt { return useTicketWalletStore.getState().receive(ticket); }
