import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { AppIcon } from '@/components/AppIcon';
import { Avatar } from '@/components/Avatar';
import { useSocial } from '@/features/social/SocialProvider';
import { colors, radius, spacing } from '@/theme/colors';

export default function ProfileScreen() {
  const { user, logout } = useSocial();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signOut() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await logout();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'No se pudo cerrar sesión.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Tu perfil</Text>
        <Text style={styles.subtitle}>Tu cuenta de Twitter.</Text>
        <View style={styles.card}>
          <Avatar name={user?.name ?? ''} size={104} />
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>
        {!!error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}
        <View style={styles.logout}>
          <ActionButton
            label="Cerrar sesión"
            variant="ghost"
            onPress={() => void signOut()}
            disabled={busy}
            icon={
              <AppIcon
                name="log-out-outline"
                color={colors.primaryDark}
                size={18}
              />
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingBottom: spacing.xxl, flexGrow: 1 },
  title: { color: colors.text, fontSize: 29, fontWeight: '900' },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    alignItems: 'center',
    padding: spacing.xl,
  },
  name: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    marginTop: spacing.lg,
  },
  email: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  error: {
    color: colors.danger,
    backgroundColor: colors.dangerSurface,
    padding: spacing.md,
    borderRadius: radius.sm,
    marginTop: spacing.lg,
  },
  logout: { marginTop: spacing.xl },
});
