import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { invalidateImage, loadImage } from '@/data/imageCache';
import type { UploadedImage } from '@/domain/social';
import { colors, radius, spacing } from '@/theme/colors';

export function PostImage({
  image,
  authorName,
}: {
  image: UploadedImage;
  authorName: string;
}) {
  const [uri, setUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    loadImage({ refS3: image.refS3, contentType: image.contentType })
      .then((value) => {
        if (active) setUri(value);
      })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : 'No se pudo descargar la imagen.',
          );
      });
    return () => {
      active = false;
    };
  }, [image.refS3, image.contentType, attempt]);
  if (error)
    return (
      <View style={styles.status}>
        <Text accessibilityRole="alert" style={styles.message}>
          {error}
        </Text>
        <ActionButton
          label="Reintentar imagen"
          variant="secondary"
          onPress={() => {
            invalidateImage(image.refS3);
            setUri(null);
            setError(null);
            setAttempt((value) => value + 1);
          }}
        />
      </View>
    );
  if (!uri) return <Text style={styles.message}>Cargando imagen...</Text>;
  return (
    <Image
      source={{ uri }}
      style={styles.image}
      resizeMode="cover"
      accessibilityLabel={`Imagen del posteo de ${authorName}`}
      onError={() => setError('No se pudo mostrar la imagen.')}
    />
  );
}
const styles = StyleSheet.create({
  image: {
    width: '100%',
    height: 230,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
  },
  status: { gap: spacing.sm },
  message: { color: colors.muted, fontSize: 13 },
});
