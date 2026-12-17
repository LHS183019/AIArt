// Keep drawing in the original 360 × 480 coordinate system, including text and hairlines.
export function createTicketContext(scale = 3) {
  const canvas = document.createElement('canvas');
  canvas.width = 360 * scale;
  canvas.height = 480 * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = 'high';
  return ctx;
}

export function encodeTicket(canvas) {
  // Leave room for multiple creations in the shared localStorage wallet.
  const image = canvas.toDataURL('image/webp', 0.94);
  if (image.length <= 450_000) return image;
  // Browsers without a WebP encoder return a PNG regardless of requested type.
  return image.startsWith('data:image/webp,')
    ? canvas.toDataURL('image/webp', 0.85)
    : canvas.toDataURL('image/jpeg', 0.91);
}
