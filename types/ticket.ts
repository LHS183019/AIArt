/** One creation has one stable ID, even when it is submitted more than once. */
export interface TicketInput {
  id: string;
  title: string;
  issuedAt: string;
  description?: string;
  imageUrl?: string;
  /** Workshop sheet with the four selected attributes. */
  artworkKind?: 'talisman-v1';
}

export interface WalletTicket extends TicketInput { receivedAt: string }
export interface TicketReceipt {
  accepted: boolean;
  persisted: boolean;
  reason?: 'duplicate' | 'invalid' | 'unavailable';
}
