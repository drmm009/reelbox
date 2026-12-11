import { useShareIntentContext } from 'expo-share-intent';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { deleteVideo, listVideos, saveVideo, type SavedVideo } from '../lib/db';
import { extractFirstUrl, shortenUrl, type Platform } from '../lib/url';

const ROW_HEIGHT = 72;

const PLATFORM_STYLE: Record<Platform, { label: string; color: string }> = {
  instagram: { label: 'Instagram', color: '#C13584' },
  tiktok: { label: 'TikTok', color: '#111111' },
  youtube: { label: 'YouTube', color: '#FF0000' },
  twitter: { label: 'X', color: '#1D9BF0' },
  facebook: { label: 'Facebook', color: '#1877F2' },
  other: { label: 'Link', color: '#6B7280' },
};

export default function HomeScreen() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();
  const [videos, setVideos] = useState<SavedVideo[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const listRef = useRef<FlatList<SavedVideo>>(null);
  const handlingShare = useRef(false);

  const refresh = useCallback(async () => {
    const rows = await listVideos();
    setVideos(rows);
    return rows;
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Clear the notice and highlight a few seconds after they appear.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => {
      setNotice(null);
      setHighlightId(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Handle an incoming share: parse, save, then show it in the list.
  useEffect(() => {
    if (!hasShareIntent || handlingShare.current) return;
    handlingShare.current = true;
    const url = extractFirstUrl(shareIntent.text) ?? extractFirstUrl(shareIntent.webUrl);
    resetShareIntent();

    (async () => {
      try {
        if (!url) {
          setNotice("That share didn't include a link, so nothing was saved.");
          return;
        }
        const { video, created } = await saveVideo(url);
        const rows = await refresh();
        setHighlightId(video.id);
        setNotice(created ? 'Saved!' : 'Already saved. Here it is.');
        const index = rows.findIndex((v) => v.id === video.id);
        if (index >= 0) {
          requestAnimationFrame(() => listRef.current?.scrollToIndex({ index, animated: true }));
        }
      } catch (e) {
        setNotice('Could not save that link.');
        console.warn(e);
      } finally {
        handlingShare.current = false;
      }
    })();
  }, [hasShareIntent, shareIntent, resetShareIntent, refresh]);

  const confirmDelete = (video: SavedVideo) => {
    Alert.alert('Delete this link?', shortenUrl(video.url), [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteVideo(video.id);
          refresh();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      {notice && (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      )}
      <FlatList
        ref={listRef}
        data={videos}
        keyExtractor={(item) => item.id}
        getItemLayout={(_, index) => ({ length: ROW_HEIGHT, offset: ROW_HEIGHT * index, index })}
        contentContainerStyle={videos.length === 0 ? styles.emptyContainer : undefined}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No saved videos yet</Text>
            <Text style={styles.emptyText}>Open Instagram or TikTok, tap Share, choose ReelBox.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const platform = PLATFORM_STYLE[item.platform] ?? PLATFORM_STYLE.other;
          return (
            <Pressable
              onPress={() => Linking.openURL(item.url)}
              onLongPress={() => confirmDelete(item)}
              style={({ pressed }) => [
                styles.row,
                item.id === highlightId && styles.rowHighlight,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={[styles.badge, { backgroundColor: platform.color }]}>
                <Text style={styles.badgeText}>{platform.label}</Text>
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.url} numberOfLines={1}>
                  {shortenUrl(item.url)}
                </Text>
                <Text style={styles.date}>{new Date(item.saved_at).toLocaleString()}</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  notice: { backgroundColor: '#EEF2FF', paddingVertical: 10, paddingHorizontal: 16 },
  noticeText: { color: '#3730A3', fontSize: 14 },
  emptyContainer: { flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyTitle: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  emptyText: { fontSize: 15, color: '#6B7280', textAlign: 'center' },
  row: {
    height: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
  },
  rowHighlight: { backgroundColor: '#FEF9C3' },
  rowPressed: { backgroundColor: '#F3F4F6' },
  badge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, minWidth: 80, alignItems: 'center' },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  rowBody: { flex: 1, marginLeft: 12 },
  url: { fontSize: 15, color: '#111827' },
  date: { fontSize: 12, color: '#6B7280', marginTop: 2 },
});
