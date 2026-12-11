// All storage access lives here so it can be swapped for a cloud backend later.
import { randomUUID } from 'expo-crypto';
import * as SQLite from 'expo-sqlite';

import { detectPlatform, normalizeUrl, type Platform } from './url';

export type SavedVideo = {
  id: string;
  url: string;
  platform: Platform;
  thumbnail_url: string | null;
  title: string | null;
  author_name: string | null;
  embed_html: string | null;
  tags: string; // JSON array string
  is_broken: number;
  saved_at: number;
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('reelbox.db');
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS saved_videos (
          id TEXT PRIMARY KEY NOT NULL,
          url TEXT NOT NULL UNIQUE,
          platform TEXT NOT NULL,
          thumbnail_url TEXT,
          title TEXT,
          author_name TEXT,
          embed_html TEXT,
          tags TEXT DEFAULT '[]',
          is_broken INTEGER DEFAULT 0,
          saved_at INTEGER NOT NULL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

/** All saved videos, newest first. */
export async function listVideos(): Promise<SavedVideo[]> {
  const db = await getDb();
  return db.getAllAsync<SavedVideo>('SELECT * FROM saved_videos ORDER BY saved_at DESC');
}

/**
 * Saves a link. If the same URL is already saved, nothing is inserted and the
 * existing row is returned with created = false.
 */
export async function saveVideo(rawUrl: string): Promise<{ video: SavedVideo; created: boolean }> {
  const db = await getDb();
  const url = normalizeUrl(rawUrl);
  const result = await db.runAsync(
    'INSERT OR IGNORE INTO saved_videos (id, url, platform, saved_at) VALUES (?, ?, ?, ?)',
    randomUUID(),
    url,
    detectPlatform(url),
    Date.now(),
  );
  const video = await db.getFirstAsync<SavedVideo>('SELECT * FROM saved_videos WHERE url = ?', url);
  if (!video) throw new Error('Failed to save link');
  return { video, created: result.changes > 0 };
}

export async function deleteVideo(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM saved_videos WHERE id = ?', id);
}
