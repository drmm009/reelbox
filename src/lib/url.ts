export type Platform = 'tiktok' | 'youtube' | 'instagram' | 'twitter' | 'facebook' | 'other';

const URL_PATTERN = /https?:\/\/[^\s<>"'`]+/gi;
// Punctuation that often trails a link in shared text ("Look at this: https://... !").
const TRAILING_PUNCTUATION = /[.,;:!?)\]}>'"]+$/;

/** Returns the first valid http/https URL found in arbitrary shared text, or null. */
export function extractFirstUrl(text: string | null | undefined): string | null {
  if (!text) return null;
  for (const match of text.match(URL_PATTERN) ?? []) {
    const candidate = match.replace(TRAILING_PUNCTUATION, '');
    try {
      const parsed = new URL(candidate);
      if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname.includes('.')) {
        return candidate;
      }
    } catch {
      // not a valid URL, keep looking
    }
  }
  return null;
}

// Per-share tracking params that would otherwise make the same video look like a new link.
const TRACKING_PARAMS = new Set(['si', 'igsh', 'igshid', 'fbclid', 'feature']);
const TWITTER_TRACKING_PARAMS = new Set(['s', 't']);

/** Normalizes a URL so that re-sharing the same video maps to the same saved row. */
export function normalizeUrl(url: string): string {
  const parsed = new URL(url);
  const platform = detectPlatform(url);
  for (const key of [...parsed.searchParams.keys()]) {
    if (
      TRACKING_PARAMS.has(key) ||
      key.startsWith('utm_') ||
      (platform === 'twitter' && TWITTER_TRACKING_PARAMS.has(key))
    ) {
      parsed.searchParams.delete(key);
    }
  }
  parsed.hash = '';
  let result = parsed.toString();
  // Drop a trailing slash on the path (instagram.com/reel/abc/ == instagram.com/reel/abc).
  if (!parsed.search && result.endsWith('/') && parsed.pathname !== '/') {
    result = result.slice(0, -1);
  }
  return result;
}

const PLATFORM_DOMAINS: [Platform, string[]][] = [
  ['instagram', ['instagram.com', 'instagr.am']],
  ['tiktok', ['tiktok.com']], // includes vm.tiktok.com / vt.tiktok.com short links
  ['youtube', ['youtube.com', 'youtu.be']],
  ['twitter', ['x.com', 'twitter.com']],
  ['facebook', ['facebook.com', 'fb.watch', 'fb.com']],
];

/** Maps a URL to the platform it belongs to, based on its host name. */
export function detectPlatform(url: string): Platform {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return 'other';
  }
  for (const [platform, domains] of PLATFORM_DOMAINS) {
    if (domains.some((d) => host === d || host.endsWith(`.${d}`))) {
      return platform;
    }
  }
  return 'other';
}

/** Short display form of a URL: host and path without protocol or "www.". */
export function shortenUrl(url: string, max = 42): string {
  const short = url.replace(/^https?:\/\/(www\.)?/i, '');
  return short.length > max ? `${short.slice(0, max - 1)}…` : short;
}
