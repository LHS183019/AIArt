import { publicUrl } from '@/lib/publicUrl';
import { ITEMS, REELS, drawArchive, drawScaphe } from '@/public/mini-games/photo-tickets.js';

async function loadPhoto(folder: string, src: string) {
  const photo = new Image();
  photo.src = publicUrl(`/mini-games/${folder}/${src}`);
  await photo.decode();
  return photo;
}

// The original Scaphe ticket did not record which of the three views was selected.
// Compare just the photograph, ignoring the caption and platform-specific fonts.
function samplePhoto(source: HTMLImageElement | HTMLCanvasElement) {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 28;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 30, 32, 300, 260, 0, 0, 32, 28);
  return ctx.getImageData(0, 0, 32, 28).data;
}

/** Rebuild the enlarged view only. Keep the original image in the wallet. */
export async function restorePhotoTicket(original: HTMLImageElement, description: string) {
  if (description.startsWith('陈哲《星骨仪：流光盏》')) {
    const saved = samplePhoto(original);
    for (const item of ITEMS) {
      if (!item.src) continue;
      const photo = await loadPhoto('scaphe-of-light', item.src);
      const candidate = samplePhoto(drawScaphe(photo, 1));
      const difference = candidate.reduce((sum, value, i) => sum + Math.abs(saved[i] - value), 0);
      if (difference / saved.length < 6) return drawScaphe(photo).toDataURL();
    }
  }
  const index = REELS.findIndex(reel => description.startsWith(`奇珍异物档案馆检定卷宗 ${reel.code}：`));
  if (index < 0) return null;
  const src = REELS[index].img;
  const photo = src ? await loadPhoto('wonder-archive', src) : null;
  return drawArchive(index, photo).toDataURL();
}
