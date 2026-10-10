import { Image, StyleSheet, Text, View } from 'react-native';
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
        <Avatar name={post.author.name} uri={post.author.avatarUri} size={44} />
        <View style={styles.author}>
          <Text style={styles.name}>{post.author.name}</Text>
          <Text style={styles.details}>
            @{post.author.nick} · {date}
          </Text>
        </View>
      </View>
      {!!post.text && <Text style={styles.body}>{post.text}</Text>}
      {!!post.imageUri && (
        <Image
          source={{ uri: post.imageUri }}
          style={styles.image}
          resizeMode="cover"
          accessibilityLabel={`Imagen del posteo de ${post.author.nick}`}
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
  image: {
    width: '100%',
    height: 230,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
  },
});
