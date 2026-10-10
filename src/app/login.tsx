import { Redirect } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { AppIcon } from '@/components/AppIcon';
import { useSocial } from '@/features/social/SocialProvider';
import { colors, radius, spacing } from '@/theme/colors';

export default function LoginScreen() {
  const { user, login } = useSocial();
  const [nick, setNick] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Redirect href="/(tabs)" />;

  async function submit() {
    if (busy) return;
    if (!nick.trim() || !password) {
      setError('Ingresá tu nick y contraseña.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(nick, password);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'No se pudo iniciar sesión.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logo}>
            <AppIcon name="sparkles" size={32} color={colors.surface} />
          </View>
          <Text style={styles.brand}>plaza.</Text>
          <Text style={styles.headline}>
            Las mejores conversaciones empiezan acá.
          </Text>
          <Text style={styles.intro}>
            Entrá con una cuenta de prueba para compartir ideas y fotos.
          </Text>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Iniciar sesión</Text>
            <Text style={styles.label}>Nick</Text>
            <TextInput
              accessibilityLabel="Nick"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="alex"
              placeholderTextColor={colors.muted}
              value={nick}
              onChangeText={setNick}
              style={styles.input}
              returnKeyType="next"
            />
            <Text style={styles.label}>Contraseña</Text>
            <TextInput
              accessibilityLabel="Contraseña"
              autoCapitalize="none"
              placeholder="Tu contraseña"
              placeholderTextColor={colors.muted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              style={styles.input}
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
            />
            {!!error && (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            )}
            <ActionButton
              label="Entrar"
              onPress={() => void submit()}
              loading={busy}
            />
          </View>
          <View style={styles.demo}>
            <Text style={styles.demoTitle}>Probá la demo</Text>
            <Text style={styles.demoText}>Nicks: alex, luna o nico</Text>
            <Text style={styles.demoText}>
              Contraseña para todos: demo12345
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    paddingBottom: 48,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  brand: {
    color: colors.primary,
    fontWeight: '900',
    fontSize: 38,
    letterSpacing: -1.5,
  },
  headline: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 28,
    lineHeight: 34,
    marginTop: spacing.sm,
  },
  intro: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 23,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 20,
    color: colors.text,
    fontWeight: '800',
    marginBottom: spacing.xs,
  },
  label: { fontSize: 14, color: colors.text, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    minHeight: 50,
    paddingHorizontal: spacing.lg,
    color: colors.text,
    fontSize: 16,
    backgroundColor: colors.background,
  },
  error: {
    color: colors.danger,
    backgroundColor: colors.dangerSurface,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  demo: {
    marginTop: spacing.xl,
    backgroundColor: colors.lavender,
    padding: spacing.lg,
    borderRadius: radius.md,
    gap: spacing.xs,
  },
  demoTitle: { color: colors.primaryDark, fontWeight: '800', fontSize: 15 },
  demoText: { color: colors.text, fontSize: 14 },
});
