import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import ExhibitionHost from '@/components/runtime/ExhibitionHost';
import PageTransition from '@/components/ui/PageTransition';
import './globals.css';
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
        <PageTransition>{children}</PageTransition>
      </body>
    </html>
  );
}
