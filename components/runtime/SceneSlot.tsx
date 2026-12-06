// Agent 2 integration: replace this import in ExhibitionHost with
// dynamic(() => import('@/components/scene/ExhibitionCanvas'), { ssr: false }).
// Keep the host and its mount condition unchanged; the scene receives active.
export default function SceneSlot({ active }: { active: boolean }) {
  return (
    <div className="scene-placeholder" data-scene-placeholder data-active={active} aria-hidden="true">
      <div className="horizon" /><div className="placeholder-orb" />
    </div>
  );
}
