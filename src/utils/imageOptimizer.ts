/**
 * Optimizes and resizes user-uploaded images to a standardized 4:3 aspect ratio
 * and lightweight WebP/JPEG format for fast delivery via Supabase Storage & CDN.
 */
async function renderOptimized4x3Canvas(
  fileOrDataUrl: File | string,
  maxWidth = 1000
): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const srcW = img.naturalWidth || img.width;
        const srcH = img.naturalHeight || img.height;

        let targetW = Math.min(srcW, maxWidth);
        let targetH = Math.round(targetW * (3 / 4));

        if (targetW < 320) {
          targetW = 320;
          targetH = 240;
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Canvas 2D context unavailable for image optimization.'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        const srcAspect = srcW / srcH;
        const targetAspect = 4 / 3;

        let renderW = srcW;
        let renderH = srcH;
        let cropX = 0;
        let cropY = 0;

        if (srcAspect > targetAspect) {
          renderW = srcH * targetAspect;
          cropX = (srcW - renderW) / 2;
        } else {
          renderH = srcW / targetAspect;
          cropY = (srcH - renderH) / 2;
        }

        ctx.fillStyle = '#0B0B0C';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, cropX, cropY, renderW, renderH, 0, 0, targetW, targetH);

        resolve(canvas);
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      reject(new Error('Failed to decode selected image file.'));
    };

    if (typeof fileOrDataUrl === 'string') {
      img.src = fileOrDataUrl;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Failed reading image file.'));
      reader.readAsDataURL(fileOrDataUrl);
    }
  });
}

export async function optimizeImageTo4x3(
  fileOrDataUrl: File | string,
  maxWidth = 1000,
  quality = 0.84
): Promise<string> {
  try {
    const canvas = await renderOptimized4x3Canvas(fileOrDataUrl, maxWidth);
    return canvas.toDataURL('image/jpeg', quality);
  } catch (err) {
    console.warn('Image optimization fallback:', err);
    if (typeof fileOrDataUrl === 'string') return fileOrDataUrl;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(fileOrDataUrl);
    });
  }
}

export async function optimizeImageTo4x3Blob(
  file: File,
  maxWidth = 1200,
  quality = 0.84
): Promise<{ blob: Blob; contentType: string }> {
  try {
    const canvas = await renderOptimized4x3Canvas(file, maxWidth);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', quality)
    );
    if (blob && blob.size > 0) {
      return { blob, contentType: 'image/webp' };
    }
    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
    );
    if (jpegBlob && jpegBlob.size > 0) {
      return { blob: jpegBlob, contentType: 'image/jpeg' };
    }
  } catch (err) {
    console.warn('Canvas blob optimization fallback:', err);
  }
  return {
    blob: file,
    contentType: file.type || 'image/jpeg'
  };
}
