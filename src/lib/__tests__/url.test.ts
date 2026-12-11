import { detectPlatform, extractFirstUrl, normalizeUrl, shortenUrl } from '../url';

describe('detectPlatform', () => {
  it.each([
    ['https://www.instagram.com/reel/C1a2b3c4d5/', 'instagram'],
    ['https://instagram.com/reel/C1a2b3c4d5/?igsh=abc123', 'instagram'],
    ['https://www.instagram.com/p/C1a2b3c4d5/', 'instagram'],
    ['https://www.tiktok.com/@some.user/video/7234567890123456789', 'tiktok'],
    ['https://m.tiktok.com/@some.user/video/7234567890123456789', 'tiktok'],
    ['https://vm.tiktok.com/ZMabc123/', 'tiktok'],
    ['https://vt.tiktok.com/ZSabc123/', 'tiktok'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'youtube'],
    ['https://youtube.com/shorts/dQw4w9WgXcQ?si=xyz', 'youtube'],
    ['https://m.youtube.com/shorts/dQw4w9WgXcQ', 'youtube'],
    ['https://youtu.be/dQw4w9WgXcQ', 'youtube'],
    ['https://x.com/someone/status/1790000000000000000', 'twitter'],
    ['https://twitter.com/someone/status/1790000000000000000', 'twitter'],
    ['https://mobile.twitter.com/someone/status/1790000000000000000', 'twitter'],
    ['https://www.facebook.com/reel/1234567890', 'facebook'],
    ['https://m.facebook.com/reel/1234567890', 'facebook'],
    ['https://fb.watch/abcDEF123/', 'facebook'],
    ['https://example.com/video/123', 'other'],
    ['https://notyoutube.com/shorts/abc', 'other'],
    ['https://box.com/x', 'other'],
    ['not a url', 'other'],
  ])('%s -> %s', (url, expected) => {
    expect(detectPlatform(url)).toBe(expected);
  });

  it('is case-insensitive on the host', () => {
    expect(detectPlatform('HTTPS://WWW.TIKTOK.COM/@u/video/1')).toBe('tiktok');
  });
});

describe('extractFirstUrl', () => {
  it('returns a bare URL', () => {
    expect(extractFirstUrl('https://vm.tiktok.com/ZMabc123/')).toBe('https://vm.tiktok.com/ZMabc123/');
  });

  it('pulls the URL out of surrounding words', () => {
    expect(
      extractFirstUrl('Check out this reel! https://www.instagram.com/reel/C1a2b3/?igsh=abc so funny'),
    ).toBe('https://www.instagram.com/reel/C1a2b3/?igsh=abc');
  });

  it('returns the first of several URLs', () => {
    expect(extractFirstUrl('a http://one.com/a and https://two.com/b')).toBe('http://one.com/a');
  });

  it('strips trailing punctuation', () => {
    expect(extractFirstUrl('Watch this (https://youtu.be/abc).')).toBe('https://youtu.be/abc');
  });

  it('handles URLs on a new line', () => {
    expect(extractFirstUrl('Title of the post\nhttps://x.com/u/status/1')).toBe('https://x.com/u/status/1');
  });

  it.each([null, undefined, '', 'just some words', 'ftp://files.example.com/a', 'www.youtube.com/shorts/abc', 'https://localhost'])(
    'returns null for %p',
    (text) => {
      expect(extractFirstUrl(text)).toBeNull();
    },
  );
});

describe('normalizeUrl', () => {
  it('drops per-share tracking params so re-shares dedupe', () => {
    expect(normalizeUrl('https://youtube.com/shorts/abc?si=111')).toBe(
      normalizeUrl('https://youtube.com/shorts/abc?si=222'),
    );
    expect(normalizeUrl('https://www.instagram.com/reel/C1/?igsh=aaa')).toBe('https://www.instagram.com/reel/C1');
    expect(normalizeUrl('https://x.com/u/status/1?s=46&t=abc')).toBe('https://x.com/u/status/1');
  });

  it('keeps meaningful params', () => {
    expect(normalizeUrl('https://www.youtube.com/watch?v=abc&si=x')).toBe('https://www.youtube.com/watch?v=abc');
  });

  it('drops the hash and trailing slash', () => {
    expect(normalizeUrl('https://vm.tiktok.com/ZMabc123/#x')).toBe('https://vm.tiktok.com/ZMabc123');
  });
});

describe('shortenUrl', () => {
  it('removes protocol and www', () => {
    expect(shortenUrl('https://www.youtube.com/shorts/abc')).toBe('youtube.com/shorts/abc');
  });

  it('truncates long URLs', () => {
    const short = shortenUrl('https://www.tiktok.com/@a.very.long.username/video/7234567890123456789', 30);
    expect(short).toHaveLength(30);
    expect(short.endsWith('…')).toBe(true);
  });
});
