import { Redirect, router } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { validateLogin } from '@/domain/authValidation';
import { useSocial } from '@/features/social/SocialProvider';
import { colors } from '@/theme/colors';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { PasswordField } from '@/features/auth/PasswordField';
import { authStyles } from '@/features/auth/styles';

export default function LoginScreen() {
  const { user, login } = useSocial();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const passwordRef = useRef<TextInput>(null);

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
    <AuthLayout
      headline="Las mejores conversaciones empiezan acá."
      intro="Entrá con tu cuenta para compartir ideas y fotos."
      footer={
        <ActionButton
          label="Crear una cuenta"
          variant="secondary"
          onPress={() => router.push('/register')}
          disabled={busy}
        />
      }
    >
      <Text style={authStyles.cardTitle}>Iniciar sesión</Text>
      <View style={authStyles.field}>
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
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
      </View>
      <View style={authStyles.field}>
        <Text style={authStyles.label}>Contraseña</Text>
        <PasswordField
          ref={passwordRef}
          accessibilityLabel="Contraseña"
          placeholder="Tu contraseña"
          autoComplete="current-password"
          editable={!busy}
          value={password}
          onChangeText={setPassword}
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
        />
      </View>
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
    </AuthLayout>
  );
}
