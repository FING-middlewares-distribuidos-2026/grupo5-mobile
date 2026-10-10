import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PostCard } from '@/features/feed/PostCard';
import { PostComposer } from '@/features/feed/PostComposer';
import { useSocial } from '@/features/social/SocialProvider';
import { colors, spacing } from '@/theme/colors';

export default function FeedScreen() {
  const { posts, refreshPosts } = useSocial();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  async function refresh() {
    setRefreshing(true);
    setError('');
    try {
      await refreshPosts();
    } catch {
      setError('No se pudo actualizar el feed.');
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={posts}
        keyExtractor={(post) => post.id}
        renderItem={({ item }) => <PostCard post={item} />}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.brand}>
              plaza<Text style={styles.dot}>.</Text>
            </Text>
            <Text style={styles.tagline}>Tu espacio para compartir</Text>
            <PostComposer />
            <View style={styles.feedHeading}>
              <Text style={styles.feedTitle}>Para vos</Text>
              <Text style={styles.feedCount}>{posts.length} posteos</Text>
            </View>
            {!!error && (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  header: { gap: spacing.md, marginBottom: spacing.md },
  brand: {
    color: colors.text,
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -1,
  },
  dot: { color: colors.primary },
  tagline: {
    color: colors.muted,
    marginTop: -spacing.md,
    marginBottom: spacing.sm,
    fontSize: 14,
  },
  feedHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  feedTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  feedCount: { color: colors.muted, fontSize: 13 },
  error: { color: colors.danger, fontSize: 13 },
});
