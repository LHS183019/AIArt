'use client';

import { ViewTransition, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <ViewTransition name="page-content" default="page-fade">
      <div key={pathname} className={`page-content${pathname === '/exhibition' ? ' exhibition-page' : ''}`}>{children}</div>
    </ViewTransition>
  );
}
