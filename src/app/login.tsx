import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { AppIcon } from '@/components/AppIcon';
import { validateLogin } from '@/domain/authValidation';
import { useSocial } from '@/features/social/SocialProvider';
import { colors } from '@/theme/colors';
import { authStyles } from '@/features/auth/styles';

export default function LoginScreen() {
  const { user, login } = useSocial();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Redirect href="/(tabs)" />;

  async function submit() {
    if (busy) return;
    const validation = validateLogin(email, password);
    if (validation) {
      setError(validation);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(email, password);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'No se pudo iniciar sesión.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={authStyles.safe}>
      <KeyboardAvoidingView
        style={authStyles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={authStyles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={authStyles.logo}>
            <AppIcon name="sparkles" size={32} color={colors.surface} />
          </View>
          <Text style={authStyles.brand}>plaza.</Text>
          <Text style={authStyles.headline}>
            Las mejores conversaciones empiezan acá.
          </Text>
          <Text style={authStyles.intro}>
            Entrá con tu cuenta para compartir ideas y fotos.
          </Text>
          <View style={authStyles.card}>
            <Text style={authStyles.cardTitle}>Iniciar sesión</Text>
            <Text style={authStyles.label}>Email</Text>
            <TextInput
              accessibilityLabel="Email"
              keyboardType="email-address"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="tu@email.com"
              placeholderTextColor={colors.muted}
              editable={!busy}
              value={email}
              onChangeText={setEmail}
              style={authStyles.input}
              returnKeyType="next"
            />
            <Text style={authStyles.label}>Contraseña</Text>
            <TextInput
              accessibilityLabel="Contraseña"
              autoCapitalize="none"
              placeholder="Tu contraseña"
              placeholderTextColor={colors.muted}
              secureTextEntry
              editable={!busy}
              value={password}
              onChangeText={setPassword}
              style={authStyles.input}
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
            />
            {!!error && (
              <Text accessibilityRole="alert" style={authStyles.error}>
                {error}
              </Text>
            )}
            <ActionButton
              label="Entrar"
              onPress={() => void submit()}
              loading={busy}
            />
          </View>
          <ActionButton
            label="Crear una cuenta"
            variant="secondary"
            onPress={() => router.push('/register')}
            disabled={busy}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
