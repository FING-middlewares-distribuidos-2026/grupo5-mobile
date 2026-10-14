import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { AppIcon } from '@/components/AppIcon';
import { Avatar } from '@/components/Avatar';
import { chooseImage } from '@/data/imageLibrary';
import {
  countPostCharacters,
  MAX_POST_LENGTH,
  validatePost,
} from '@/domain/postValidation';
import { useSocial } from '@/features/social/SocialProvider';
import type { SelectedImage } from '@/domain/social';
import { colors, radius, spacing } from '@/theme/colors';

export function PostComposer() {
  const { user, publish } = useSocial();
  const [text, setText] = useState('');
  const [image, setImage] = useState<SelectedImage | null>(null);
  const imageUri = image?.uri ?? null;
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const count = countPostCharacters(text);
  const lengthError =
    count > MAX_POST_LENGTH ? validatePost({ text, imageUri }) : null;

  async function addImage() {
    if (busy) return;
    try {
      const selected = await chooseImage();
      if (selected) {
        setImage(selected);
        setError('');
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'No se pudo abrir la galería.',
      );
    }
  }

  async function submit() {
    if (busy) return;
    const validation = validatePost({ text, imageUri });
    if (validation) {
      setError(validation);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await publish({ text, imageUri, ...(image ? { image } : {}) });
      setText('');
      setImage(null);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo publicar. Intentá de nuevo.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <Avatar name={user?.name ?? ''} size={42} />
        <View>
          <Text style={styles.title}>¿Qué querés compartir?</Text>
          <Text style={styles.subtitle}>Publicá como {user?.name}</Text>
        </View>
      </View>
      <TextInput
        accessibilityLabel="Escribí tu posteo"
        multiline
        editable={!busy}
        placeholder="Una idea, una historia, una pregunta..."
        placeholderTextColor={colors.muted}
        value={text}
        onChangeText={(value) => {
          setText(value);
          if (error) setError('');
        }}
        style={styles.input}
        textAlignVertical="top"
      />
      {imageUri && (
        <View style={styles.previewWrap}>
          <Image
            source={{ uri: imageUri }}
            style={styles.preview}
            accessibilityLabel="Imagen seleccionada"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quitar imagen"
            disabled={busy}
            onPress={() => setImage(null)}
            style={styles.removeImage}
          >
            <AppIcon name="close" color={colors.surface} size={18} />
          </Pressable>
        </View>
      )}
      <View style={styles.meta}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Agregar imagen desde galería"
          disabled={busy}
          onPress={() => void addImage()}
          style={styles.addImage}
        >
          <AppIcon name="image-outline" size={21} color={colors.primary} />
          <Text style={styles.addImageText}>
            {imageUri ? 'Cambiar imagen' : 'Agregar imagen'}
          </Text>
        </Pressable>
        <Text
          style={[
            styles.counter,
            count > MAX_POST_LENGTH && styles.counterError,
          ]}
          accessibilityLabel={`${count} de ${MAX_POST_LENGTH} caracteres`}
        >
          {count}/{MAX_POST_LENGTH}
        </Text>
      </View>
      {!!(lengthError || error) && (
        <Text accessibilityRole="alert" style={styles.error}>
          {lengthError || error}
        </Text>
      )}
      <ActionButton
        label="Publicar"
        onPress={() => void submit()}
        loading={busy}
        disabled={!!lengthError}
        icon={<AppIcon name="send" size={16} color={colors.surface} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { color: colors.text, fontWeight: '800', fontSize: 17 },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 2 },
  input: {
    minHeight: 92,
    fontSize: 16,
    lineHeight: 23,
    color: colors.text,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  previewWrap: { position: 'relative' },
  preview: {
    width: '100%',
    height: 200,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
  },
  removeImage: {
    position: 'absolute',
    right: spacing.sm,
    top: spacing.sm,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(36,20,61,0.82)',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addImage: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  addImageText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  counter: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  counterError: { color: colors.danger },
  error: {
    color: colors.danger,
    backgroundColor: colors.dangerSurface,
    padding: spacing.md,
    borderRadius: radius.sm,
    fontSize: 13,
  },
});
