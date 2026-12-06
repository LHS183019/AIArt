'use client';

import { getExhibit } from '@/data';
import { useExhibitionStore } from '@/stores/useExhibitionStore';

export default function ExhibitContent() {
  const id = useExhibitionStore((state) => state.activeExhibitId);
  if (id === '__dev_preview__') return <div className="preview-content"><h3>弹窗内容预览</h3><p>展品将在这里展示。</p></div>;
  const exhibit = id ? getExhibit(id) : undefined;
  if (!exhibit) return <p>找不到该展品。</p>;
  return <article className="exhibit-content">
    <h3>{exhibit.title}</h3>
    <p>{exhibit.content.description}</p>
    {exhibit.type === 'image' && <img src={exhibit.content.url} alt={exhibit.title} style={{ maxWidth: '100%', maxHeight: '60vh', objectFit: 'contain' }} />}
    {exhibit.type === 'video' && <video src={exhibit.content.url} controls playsInline style={{ width: '100%', maxHeight: '60vh' }} />}
    {exhibit.type === 'iframe' && <iframe src={exhibit.content.url} title={exhibit.title} style={{ width: '100%', height: 'min(60vh, 600px)', border: 0 }} />}
  </article>;
}
