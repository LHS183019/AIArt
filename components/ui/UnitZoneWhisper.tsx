'use client';

import { useEffect, useRef, useState } from 'react';
import { EXHIBITION_ZONES, PRELUDE_ZONE, type ExhibitionZone } from '@/components/scene/exhibitionZones';
import { useExhibitionStore } from '@/stores/useExhibitionStore';

const ZONE_BY_ID = new Map<string, ExhibitionZone>([
  [PRELUDE_ZONE.id, PRELUDE_ZONE],
  ...EXHIBITION_ZONES.map((z): [string, ExhibitionZone] => [z.id, z]),
]);
const WHISPER_MS = 7500;

export default function UnitZoneWhisper({ visible }: { visible: boolean }) {
  const currentZoneId = useExhibitionStore((state) => state.currentZoneId);
  const [mode, setMode] = useState<'whisper' | 'badge' | 'full'>('badge');
  const lastZoneRef = useRef<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const zone = currentZoneId ? ZONE_BY_ID.get(currentZoneId) ?? null : null;

  // Trigger a gentle curatorial arrival whisper whenever the visitor crosses into a new unit.
  useEffect(() => {
    if (!visible) {
      setMode((prev) => (prev === 'full' ? 'badge' : prev));
      return;
    }
    if (!currentZoneId) {
      lastZoneRef.current = null;
      setMode('badge');
      return;
    }
    if (currentZoneId !== lastZoneRef.current) {
      lastZoneRef.current = currentZoneId;
      setMode('whisper');
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setMode((curr) => (curr === 'whisper' ? 'badge' : curr));
        timerRef.current = null;
      }, WHISPER_MS);
    }
  }, [currentZoneId, visible]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  // Press I while roaming to expand/collapse the current unit's full curatorial essay.
  useEffect(() => {
    if (!visible || !zone) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'KeyI') {
        event.preventDefault();
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        setMode((curr) => (curr === 'full' ? 'badge' : 'full'));
      } else if (mode === 'full' && (event.code === 'ArrowDown' || event.code === 'ArrowUp')) {
        bodyRef.current?.scrollBy({ top: event.code === 'ArrowDown' ? 96 : -96, behavior: 'smooth' });
      }
    };
    const onWheel = (event: WheelEvent) => {
      if (mode === 'full' && bodyRef.current) {
        bodyRef.current.scrollTop += event.deltaY;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheel);
    };
  }, [visible, zone, mode]);

  if (!visible || !zone) return null;

  return (
    <aside
      className={`zone-whisper zone-whisper--${mode}`}
      style={{ '--zone-accent': zone.accentColor } as React.CSSProperties}
      aria-live="polite"
      aria-label={`第${zone.number}单元导语：${zone.title}`}
    >
      {mode === 'badge' ? (
        <div className="zone-badge">
          <span className="zone-badge-num">{zone.number}</span>
          <span className="zone-badge-title">{zone.title}</span>
          <span className="zone-badge-key"><kbd>I</kbd> 导言</span>
        </div>
      ) : (
        <div className="zone-card">
          <header className="zone-card-head">
            <span className="zone-card-kicker">
              {zone.id === 'prelude' ? `PRELUDE · ${zone.relation}` : `UNIT ${zone.number} · ${zone.relation}`}
            </span>
            <h2 className="zone-card-title">{zone.title}</h2>
          </header>
          {mode === 'whisper' ? (
            <p className="zone-card-lead">{zone.lead}</p>
          ) : (
            <div ref={bodyRef} className="zone-card-essay">
              {zone.essay.map((paragraph, idx) => <p key={idx}>{paragraph}</p>)}
            </div>
          )}
          <footer className="zone-card-foot">
            {mode === 'whisper'
              ? <><span>按</span><kbd>I</kbd><span>展开本单元完整导言</span></>
              : <><span>按</span><kbd>I</kbd><span>收起导言 · 滚轮翻阅全文</span></>}
          </footer>
        </div>
      )}
    </aside>
  );
}
