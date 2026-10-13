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
import { validateRegistration } from '@/domain/authValidation';
import { useSocial } from '@/features/social/SocialProvider';
import { colors } from '@/theme/colors';
import { authStyles as styles } from '@/features/auth/styles';

export default function RegisterScreen() {
  const { user, register } = useSocial();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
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
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.brand}>plaza.</Text>
          <Text style={styles.headline}>Sumate a la conversación.</Text>
          <Text style={styles.intro}>
            Tu cuenta también sirve para entrar desde la web.
          </Text>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Crear cuenta</Text>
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
            />
            <Text style={styles.label}>Email</Text>
            <TextInput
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
            />
            <Text style={styles.label}>Contraseña</Text>
            <TextInput
              accessibilityLabel="Contraseña"
              value={password}
              onChangeText={setPassword}
              placeholder="Entre 8 y 72 caracteres"
              placeholderTextColor={colors.muted}
              style={styles.input}
              autoCapitalize="none"
              secureTextEntry
              autoComplete="new-password"
              editable={!busy}
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
            />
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
          </View>
          <ActionButton
            label="Ya tengo una cuenta"
            variant="secondary"
            onPress={() => router.replace('/login')}
            disabled={busy}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
