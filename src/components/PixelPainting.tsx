import { useEffect, useState } from 'react';
import { ArtWork, imgPath } from '../data/museum';

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const pixelDataUrlCache = new Map<string, string>();
const pendingCache = new Map<string, Promise<string>>();

/**
 * Runtime HD-2D pixelation (192-240px grid, nearest-neighbor, light 4x4 Bayer dithering).
 * Keeps original image files completely untouched and faces unmistakably recognizable.
 */
function buildPixelatedDataUrl(src: string, targetSize: number): Promise<string> {
  const key = `${src}@${targetSize}`;
  const cached = pixelDataUrlCache.get(key);
  if (cached) return Promise.resolve(cached);
  const inflight = pendingCache.get(key);
  if (inflight) return inflight;

  const promise = new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        const iw = img.naturalWidth || img.width || 1;
        const ih = img.naturalHeight || img.height || 1;
        let w = targetSize;
        let h = targetSize;
        if (iw >= ih) {
          h = Math.max(1, Math.round((targetSize * ih) / iw));
        } else {
          w = Math.max(1, Math.round((targetSize * iw) / ih));
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const ditherAmp = 5.5; // light ordered dithering preserving original colors
        for (let y = 0; y < h; y++) {
          const row = BAYER_4X4[y & 3];
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const b = (row[x & 3] / 16 - 0.5) * ditherAmp;
            d[idx] = Math.min(255, Math.max(0, Math.round((d[idx] + b) / 6) * 6));
            d[idx + 1] = Math.min(255, Math.max(0, Math.round((d[idx + 1] + b) / 6) * 6));
            d[idx + 2] = Math.min(255, Math.max(0, Math.round((d[idx + 2] + b) / 6) * 6));
          }
        }
        ctx.putImageData(imgData, 0, 0);
        const url = canvas.toDataURL('image/png');
        pixelDataUrlCache.set(key, url);
        pendingCache.delete(key);
        resolve(url);
      } catch {
        pendingCache.delete(key);
        resolve(src);
      }
    };
    img.onerror = () => {
      pendingCache.delete(key);
      reject(new Error('load-failed'));
    };
    img.src = src;
  });

  pendingCache.set(key, promise);
  return promise;
}

interface PixelPaintingProps {
  art: ArtWork;
  alt?: string;
  mode?: 'pixel' | 'original';
  gridSize?: number;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function PixelPainting({
  art,
  alt,
  mode = 'pixel',
  gridSize = 216,
  className = '',
  loading = 'lazy',
}: PixelPaintingProps) {
  const originalSrc = imgPath(art);
  const cacheKey = `${originalSrc}@${gridSize}`;
  const [pixelSrc, setPixelSrc] = useState<string | null>(() =>
    pixelDataUrlCache.get(cacheKey) || null
  );

  useEffect(() => {
    if (mode !== 'pixel') return;
    const hit = pixelDataUrlCache.get(cacheKey);
    if (hit) {
      setPixelSrc(hit);
      return;
    }
    let alive = true;
    buildPixelatedDataUrl(originalSrc, gridSize)
      .then((url) => {
        if (alive) setPixelSrc(url);
      })
      .catch(() => {
        if (alive) setPixelSrc(originalSrc);
      });
    return () => {
      alive = false;
    };
  }, [cacheKey, gridSize, mode, originalSrc]);

  const showPixel = mode === 'pixel' && !!pixelSrc;
  const src = mode === 'original' ? originalSrc : pixelSrc || originalSrc;

  return (
    <img
      src={src}
      alt={alt ?? art.title}
      loading={loading}
      referrerPolicy="no-referrer"
      className={className}
      style={showPixel ? { imageRendering: 'pixelated' } : undefined}
    />
  );
}
