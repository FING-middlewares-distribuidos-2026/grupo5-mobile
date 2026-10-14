import { Redirect, router } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { validateRegistration } from '@/domain/authValidation';
import { useSocial } from '@/features/social/SocialProvider';
import { colors } from '@/theme/colors';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { PasswordField } from '@/features/auth/PasswordField';
import { authStyles as styles } from '@/features/auth/styles';

export default function RegisterScreen() {
  const { user, register } = useSocial();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const passwordRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  if (user) return <Redirect href="/(tabs)" />;
  async function submit() {
    if (busy) return;
    const validation = validateRegistration({ name, email, password });
    if (validation) {
      setError(validation);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await register({ name, email, password });
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'No se pudo crear la cuenta.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout
      headline="Sumate a la conversación."
      intro="Tu cuenta también sirve para entrar desde la web."
      footer={
        <ActionButton
          label="Ya tengo una cuenta"
          variant="secondary"
          onPress={() => router.replace('/login')}
          disabled={busy}
        />
      }
    >
      <Text style={styles.cardTitle}>Crear cuenta</Text>
      <View style={styles.field}>
        <Text style={styles.label}>Nombre</Text>
        <TextInput
          accessibilityLabel="Nombre"
          value={name}
          onChangeText={setName}
          placeholder="Tu nombre"
          placeholderTextColor={colors.muted}
          style={styles.input}
          autoComplete="name"
          maxLength={50}
          editable={!busy}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
        />
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          ref={emailRef}
          accessibilityLabel="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="tu@email.com"
          placeholderTextColor={colors.muted}
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          editable={!busy}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>Contraseña</Text>
        <PasswordField
          ref={passwordRef}
          accessibilityLabel="Contraseña"
          value={password}
          onChangeText={setPassword}
          placeholder="Entre 8 y 72 caracteres"
          autoComplete="new-password"
          editable={!busy}
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
        />
      </View>
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      <ActionButton
        label="Crear cuenta"
        onPress={() => void submit()}
        loading={busy}
      />
    </AuthLayout>
  );
}
