'use client';

import { publicUrl } from '@/lib/publicUrl';
import { useEffect, useRef } from 'react';

export default function PromoVideo() {
  const media = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = media.current;
    return () => { video?.pause(); };
  }, []);

  return <video ref={media} className="promo-video" src={publicUrl('/videos/video_test.mp4')}
    controls playsInline preload="metadata" aria-label="宣传视频（测试片）">
    你的浏览器无法播放此视频。<a href={publicUrl('/videos/video_test.mp4')}>打开测试视频</a>
  </video>;
}
