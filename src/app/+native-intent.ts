import { getShareExtensionKey } from 'expo-share-intent';

// Shares arrive as a deep link (reelbox://dataUrl=...). Send them to the list
// screen, where the share-intent hook picks up the content.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (path.includes(`dataUrl=${getShareExtensionKey()}`)) {
      return '/';
    }
    return path;
  } catch {
    return '/';
  }
}
