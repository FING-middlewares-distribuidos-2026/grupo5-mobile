import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { useSocial } from '@/features/social/SocialProvider';
import { colors, spacing } from '@/theme/colors';

export default function Index() {
  const { user, loading, startupError, retry } = useSocial();
  if (loading)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.brand}>Twitter</Text>
      </View>
    );
  if (startupError)
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{startupError}</Text>
        <ActionButton label="Reintentar" onPress={() => void retry()} />
      </View>
    );
  return <Redirect href={user ? '/(tabs)' : '/login'} />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  brand: { fontSize: 30, fontWeight: '900', color: colors.primary },
  error: { color: colors.danger, textAlign: 'center', fontSize: 16 },
});
