'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import ExhibitPopup from '@/components/ui/ExhibitPopup';
import ExhibitContent from '@/components/ui/ExhibitContent';
import ExitConfirmation from '@/components/ui/ExitConfirmation';
const ExhibitionCanvas = dynamic(() => import('@/components/scene/ExhibitionCanvas'), {
  ssr: false,
  loading: () => null,
});

export default function ExhibitionHost() {
  const active = usePathname() === '/exhibition';
  const [created, setCreated] = useState(false);
  const isPopupOpen = useExhibitionStore((state) => state.isPopupOpen);
  const cursor = useExhibitionStore((state) => state.installationCursor);

  useEffect(() => {
    if (active) setCreated(true);
    else {
      const store = useExhibitionStore.getState();
      store.closeExhibit();
      store.exitInstallation();
      store.setResumingWalk(false);
      store.closeExitPrompt();
      store.setDebugMode(false);
      if (document.pointerLockElement) document.exitPointerLock();
      // pointerlockchange is the authority; exitPointerLock may finish later.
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
      <div className="scene-host" data-scene-host data-active={active} hidden={!active} inert={!active} style={{ cursor: cursor ?? undefined }}>
        {(created || active) && <ExhibitionCanvas active={active} />}
      </div>
      <ExhibitPopup><ExhibitContent /></ExhibitPopup>
      <ExitConfirmation active={active} />
    </>
  );
}
