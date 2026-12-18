'use client';

import { getExhibit } from '@/data';
import { useExhibitionStore } from '@/stores/useExhibitionStore';
import BookViewer from './BookViewer';
import { useEffect, useState } from 'react';
import type { BookPage, ExhibitSource } from '@/types';

function Sources({ entries }: { entries?: ExhibitSource[] }) {
  return entries && <footer className="exhibit-sources" aria-label="图版来源与延伸阅读">
    {entries.map(({ label, url }) =>
      <a key={url} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}
  </footer>;
}

function ObjectGallery({ pages }: { pages: BookPage[] }) {
  const [index, setIndex] = useState(0);
  const page = pages[index];
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      setIndex(i => (i + step + pages.length) % pages.length);
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [pages.length]);
  return <article className="exhibit-content object-gallery">
    <figure className="object-photo">
      <img key={page.url} src={page.url} alt={page.alt} />
    </figure>
    <div className="object-notes" aria-live="polite" aria-atomic="true">
      <p>{String(index + 1).padStart(2, '0')} / {String(pages.length).padStart(2, '0')}　 {page.period}</p>
      <h3>{page.caption}</h3>
      <p className="exhibit-description">{page.note}</p>
      <Sources entries={page.sources} />
    </div>
    <nav className="object-index" aria-label="同组展品">
      {pages.map((item, i) => <button type="button" key={item.url}
        aria-current={i === index ? 'true' : undefined} onClick={() => setIndex(i)}>
        {item.caption}
      </button>)}
    </nav>
  </article>;
}

export default function ExhibitContent() {
  const id = useExhibitionStore((state) => state.activeExhibitId);
  if (id === '__dev_preview__') return <p className="exhibit-description">展品内容将在这里展示。</p>;
  const exhibit = id ? getExhibit(id) : undefined;
  if (!exhibit) return <p>找不到该展品。</p>;
  if (exhibit.display === 'book' && exhibit.content.pages[0].note) {
    return <ObjectGallery key={exhibit.id} pages={exhibit.content.pages} />;
  }
  return <article className={exhibit.display === 'book' ? 'exhibit-content exhibit-content--book' : 'exhibit-content'}>
    {exhibit.display === 'book' ?
      <BookViewer key={exhibit.id} title={exhibit.title} pages={exhibit.content.pages} /> :
      <div className="exhibit-media">
        {exhibit.type === 'image' && <img src={exhibit.content.url} alt={exhibit.title} />}
        {exhibit.type === 'video' && <video src={exhibit.content.url} controls playsInline />}
        {exhibit.type === 'iframe' && <iframe src={exhibit.content.url} title={exhibit.title} />}
      </div>}
    <p className="exhibit-description">{exhibit.content.description}</p>
    <Sources entries={exhibit.sources} />
  </article>;
}
