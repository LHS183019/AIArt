import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import ExhibitionHost from '@/components/runtime/ExhibitionHost';
import PageTransition from '@/components/ui/PageTransition';
import './globals.css';

export const metadata: Metadata = {
  title: '无界 · 沉浸式云观展',
  description: '在光与留白之间，重新感知艺术的边界。',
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
