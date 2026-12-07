'use client';

import { getExhibit } from '@/data';
import { useExhibitionStore } from '@/stores/useExhibitionStore';

export default function ExhibitContent() {
  const id = useExhibitionStore((state) => state.activeExhibitId);
  if (id === '__dev_preview__') return <p className="exhibit-description">展品内容将在这里展示。</p>;
  const exhibit = id ? getExhibit(id) : undefined;
  if (!exhibit) return <p>找不到该展品。</p>;
  return <article className="exhibit-content">
    <div className="exhibit-media">
      {exhibit.type === 'image' && <img src={exhibit.content.url} alt={exhibit.title} />}
      {exhibit.type === 'video' && <video src={exhibit.content.url} controls playsInline />}
      {exhibit.type === 'iframe' && <iframe src={exhibit.content.url} title={exhibit.title} />}
    </div>
    <p className="exhibit-description">{exhibit.content.description}</p>
  </article>;
}
