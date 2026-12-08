import { isImageWithAsset } from '@sanity/image-url';
import { urlFor } from './image';
import type { SanityHeroImage } from './types';

export interface ResolvedHeroMedia {
  url: string;
  isGif: boolean;
  objectPosition: string;
}

/**
 * Resolves a Sanity hero image while:
 * 1. Detecting animated GIFs (`mimeType === 'image/gif'` or `.gif`) and preserving
 *    their original CDN URL so neither Sanity CDN nor Next.js freezes the animation.
 * 2. Computing CSS `object-position` from Sanity `hotspot` coordinates so faces
 *    and focal points are never cropped awkwardly on mobile or desktop.
 */
export function resolveHeroMedia(
  image?: SanityHeroImage | null,
): ResolvedHeroMedia | null {
  if (!image || !isImageWithAsset(image)) {
    return null;
  }

  const asset = image.asset;
  const rawUrl =
    asset && typeof asset === 'object' && 'url' in asset && asset.url
      ? asset.url
      : null;
  const mimeType =
    asset && typeof asset === 'object' && 'mimeType' in asset
      ? asset.mimeType
      : null;
  const extension =
    asset && typeof asset === 'object' && 'extension' in asset
      ? asset.extension
      : null;

  const isGif = Boolean(
    mimeType === 'image/gif' ||
      extension?.toLowerCase() === 'gif' ||
      (rawUrl && /\.gif(?:[?#]|$)/i.test(rawUrl)),
  );

  const hotspotX =
    typeof image.hotspot?.x === 'number'
      ? Math.min(100, Math.max(0, Math.round(image.hotspot.x * 100)))
      : 50;
  const hotspotY =
    typeof image.hotspot?.y === 'number'
      ? Math.min(100, Math.max(0, Math.round(image.hotspot.y * 100)))
      : 50;
  const objectPosition = `${hotspotX}% ${hotspotY}%`;

  if (isGif && rawUrl) {
    return {
      url: rawUrl,
      isGif: true,
      objectPosition,
    };
  }

  const optimizedUrl = urlFor(image)
    .width(1920)
    .quality(82)
    .auto('format')
    .url();

  return {
    url: optimizedUrl,
    isGif,
    objectPosition,
  };
}
