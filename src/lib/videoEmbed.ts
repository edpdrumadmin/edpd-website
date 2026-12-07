export type VideoPlatform = 'youtube' | 'facebook' | 'other';

export interface ParsedVideoUrl {
  platform: VideoPlatform;
  videoId?: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  isShort?: boolean;
}

const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Parses YouTube (watch, youtu.be, embed, shorts, live) and Facebook video URLs
 * and generates embed and thumbnail URLs automatically for YouTube.
 */
export function parseVideoUrl(url?: string | null): ParsedVideoUrl | null {
  const trimmed = url?.trim();
  if (!trimmed) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const hostname = parsed.hostname.replace(/^www\./, '').toLowerCase();

  if (hostname === 'youtu.be') {
    const candidate = parsed.pathname.replace(/^\//, '').split('/')[0];
    if (candidate && YOUTUBE_ID_PATTERN.test(candidate)) {
      return {
        platform: 'youtube',
        videoId: candidate,
        embedUrl: `https://www.youtube.com/embed/${candidate}`,
        thumbnailUrl: `https://img.youtube.com/vi/${candidate}/hqdefault.jpg`,
        isShort: false,
      };
    }
  }

  if (
    hostname === 'youtube.com' ||
    hostname === 'm.youtube.com' ||
    hostname === 'youtube-nocookie.com'
  ) {
    const vParam = parsed.searchParams.get('v');
    if (vParam && YOUTUBE_ID_PATTERN.test(vParam)) {
      return {
        platform: 'youtube',
        videoId: vParam,
        embedUrl: `https://www.youtube.com/embed/${vParam}`,
        thumbnailUrl: `https://img.youtube.com/vi/${vParam}/hqdefault.jpg`,
        isShort: false,
      };
    }

    const shortsMatch = /^\/shorts\/([a-zA-Z0-9_-]{11})/.exec(parsed.pathname);
    if (shortsMatch) {
      const videoId = shortsMatch[1];
      return {
        platform: 'youtube',
        videoId,
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        isShort: true,
      };
    }

    const pathMatch = /^\/(?:embed|live)\/([a-zA-Z0-9_-]{11})/.exec(
      parsed.pathname,
    );
    if (pathMatch) {
      const videoId = pathMatch[1];
      return {
        platform: 'youtube',
        videoId,
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        isShort: false,
      };
    }
  }

  if (
    hostname === 'facebook.com' ||
    hostname.endsWith('.facebook.com') ||
    hostname === 'fb.watch'
  ) {
    return {
      platform: 'facebook',
    };
  }

  return {
    platform: 'other',
  };
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
