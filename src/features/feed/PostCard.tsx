import { StyleSheet, Text, View } from 'react-native';
import { PostImage } from './PostImage';
import { Avatar } from '@/components/Avatar';
import type { FeedPost } from '@/domain/social';
import { colors, radius, spacing } from '@/theme/colors';

export function PostCard({ post }: { post: FeedPost }) {
  const date = new Date(post.createdAt).toLocaleString('es-AR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <Avatar name={post.author.name} size={44} />
        <View style={styles.author}>
          <Text style={styles.name}>{post.author.name}</Text>
          <Text style={styles.details}>{date}</Text>
        </View>
      </View>
      {!!post.text && <Text style={styles.body}>{post.text}</Text>}
      {post.image && (
        <PostImage
          key={`${post.image.refS3}:${post.image.contentType}`}
          image={post.image}
          authorName={post.author.name}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  author: { flex: 1 },
  name: { color: colors.text, fontSize: 15, fontWeight: '800' },
  details: { color: colors.muted, fontSize: 12, marginTop: 3 },
  body: { color: colors.text, fontSize: 15, lineHeight: 22 },
});
