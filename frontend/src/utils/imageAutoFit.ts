export type ImageFitMode = 'smart' | 'cover' | 'contain';

/**
 * Automatically adjusts, resizes, and compresses any uploaded product image
 * to crisp e-commerce WebP dimensions (720x540 4:3) before upload.
 *
 * - 'smart': Uses clean center-cover fill for normal photos (aspect 0.65..1.85),
 *   and clean pure-white studio contain fit for extreme tall/wide bottles so labels never clip.
 * - 'cover': Always fills the full 720x540 frame edge-to-edge (center crop).
 * - 'contain': Keeps 100% of the original image centered on a clean white studio canvas.
 */
export const autoFitProductImage = (
  file: File,
  mode: ImageFitMode = 'smart'
): Promise<Blob> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;

      img.onload = () => {
        const targetW = 720;
        const targetH = 540;
        const targetRatio = targetW / targetH;
        const srcW = img.naturalWidth || img.width;
        const srcH = img.naturalHeight || img.height;

        if (!srcW || !srcH) {
          resolve(file);
          return;
        }

        const srcRatio = srcW / srcH;
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }

        // Clean pure studio white canvas base
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);

        const shouldCover =
          mode === 'cover' ||
          (mode === 'smart' && srcRatio >= 0.65 && srcRatio <= 1.85);

        if (shouldCover) {
          // Draw scaled center-crop filling the entire 720x540 canvas seamlessly
          let drawW = targetW;
          let drawH = targetH;
          let offsetX = 0;
          let offsetY = 0;

          if (srcRatio > targetRatio) {
            drawH = targetH;
            drawW = srcRatio * targetH;
            offsetX = -(drawW - targetW) / 2;
          } else {
            drawW = targetW;
            drawH = targetW / srcRatio;
            offsetY = -(drawH - targetH) / 2;
          }

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        } else {
          // Extreme tall or extra-wide image: fit 100% inside white canvas with 4% breathing room
          const pad = 20;
          const availW = targetW - pad * 2;
          const availH = targetH - pad * 2;
          const scale = Math.min(availW / srcW, availH / srcH);
          const drawW = srcW * scale;
          const drawH = srcH * scale;
          const offsetX = (targetW - drawW) / 2;
          const offsetY = (targetH - drawH) / 2;

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        }

        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else resolve(file);
          },
          'image/webp',
          0.85
        );
      };

      img.onerror = () => resolve(file);
    };

    reader.onerror = () => resolve(file);
  });
};
