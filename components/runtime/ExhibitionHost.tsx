'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import ExhibitPopup from '@/components/ui/ExhibitPopup';
import SceneSlot from './SceneSlot';

export default function ExhibitionHost() {
  const active = usePathname() === '/exhibition';
  const [created, setCreated] = useState(false);
  const isPopupOpen = useExhibitionStore((state) => state.isPopupOpen);

  useEffect(() => {
    if (active) setCreated(true);
    else {
      const store = useExhibitionStore.getState();
      store.closeExhibit();
      store.setDebugMode(false);
      if (document.pointerLockElement) document.exitPointerLock();
      store.setPointerLocked(false);
    }
  }, [active]);

  useEffect(() => {
    const syncPointer = () => useExhibitionStore.getState().setPointerLocked(Boolean(document.pointerLockElement));
    const pause = () => {
      useExhibitionStore.getState().setDebugMode(false);
      if (document.pointerLockElement) document.exitPointerLock();
      syncPointer();
    };
    const onVisibility = () => { if (document.hidden) pause(); };
    document.addEventListener('pointerlockchange', syncPointer);
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', onVisibility);
    syncPointer();
    return () => {
      document.removeEventListener('pointerlockchange', syncPointer);
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    if (isPopupOpen && document.pointerLockElement) document.exitPointerLock();
  }, [isPopupOpen]);

  return (
    <>
      <div className="scene-host" data-scene-host hidden={!active} inert={!active}>
        {(created || active) && <SceneSlot active={active} />}
      </div>
      <ExhibitPopup>
        {process.env.NODE_ENV === 'development' && <div className="preview-content">
          <div className="preview-art" aria-hidden="true"><span /></div>
          <p className="eyebrow">DEVELOPMENT PREVIEW</p>
          <h3>光的回声</h3>
          <p>当你靠近，一道边界开始显形。此刻，观看也是作品的一部分。</p>
          <p className="muted">这是弹窗外壳预览。展品内容将在数据与场景接入后呈现。</p>
        </div>}
      </ExhibitPopup>
    </>
  );
}
