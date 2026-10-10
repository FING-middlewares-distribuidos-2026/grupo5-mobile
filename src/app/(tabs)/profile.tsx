import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { AppIcon } from '@/components/AppIcon';
import { Avatar } from '@/components/Avatar';
import { chooseImage, persistImage } from '@/data/imageLibrary';
import { useSocial } from '@/features/social/SocialProvider';
import { colors, radius, spacing } from '@/theme/colors';

export default function ProfileScreen() {
  const { user, updateAvatar, logout } = useSocial();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function changeAvatar() {
    if (busy) return;
    try {
      const selected = await chooseImage();
      if (!selected) return;
      setBusy(true);
      setError('');
      await updateAvatar(await persistImage(selected));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo actualizar la foto.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function removeAvatar() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await updateAvatar(null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'No se pudo quitar la foto.',
      );
    } finally {
      setBusy(false);
    }
  }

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
        <Text style={styles.subtitle}>Elegí cómo te ven en Plaza.</Text>
        <View style={styles.card}>
          <Avatar
            name={user?.name ?? ''}
            uri={user?.avatarUri ?? null}
            size={104}
          />
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.nick}>@{user?.nick}</Text>
          <Text style={styles.hint}>
            Tu foto aparece junto a todos tus posteos.
          </Text>
          <View style={styles.actions}>
            <ActionButton
              label={user?.avatarUri ? 'Cambiar foto' : 'Elegir foto'}
              onPress={() => void changeAvatar()}
              disabled={busy}
              icon={
                <AppIcon
                  name="images-outline"
                  size={18}
                  color={colors.surface}
                />
              }
            />
            {!!user?.avatarUri && (
              <ActionButton
                label="Quitar foto"
                variant="secondary"
                onPress={() => void removeAvatar()}
                disabled={busy}
              />
            )}
          </View>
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
        <Text style={styles.demo}>
          Versión demo · Los datos se guardan en este dispositivo.
        </Text>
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
  nick: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  hint: {
    color: colors.muted,
    textAlign: 'center',
    marginTop: spacing.lg,
    fontSize: 14,
  },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.xl },
  error: {
    color: colors.danger,
    backgroundColor: colors.dangerSurface,
    padding: spacing.md,
    borderRadius: radius.sm,
    marginTop: spacing.lg,
  },
  logout: { marginTop: spacing.xl },
  demo: {
    color: colors.muted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 'auto',
    paddingTop: spacing.xxl,
  },
});
