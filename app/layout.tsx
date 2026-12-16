import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import ExhibitionHost from '@/components/runtime/ExhibitionHost';
import PageTransition from '@/components/ui/PageTransition';
import TicketWallet from '@/components/ui/TicketWallet';
import './globals.css';
import './visual-system.css';
import './exhibition-ui.css';
import './book-viewer.css';
import './ticket-wallet.css';
import { exhibitionCopy } from '@/content/exhibition';

export const metadata: Metadata = {
  title: exhibitionCopy.title,
  description: exhibitionCopy.introduction,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <ExhibitionHost />
        <TicketWallet />
        <PageTransition>{children}</PageTransition>
      </body>
    </html>
  );
}
