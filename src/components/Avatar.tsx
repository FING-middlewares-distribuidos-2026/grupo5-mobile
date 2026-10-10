import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';

type Props = { name: string; uri: string | null; size?: number };

export function Avatar({ name, uri, size = 48 }: Props) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
  const dimensions = { width: size, height: size, borderRadius: size / 2 };
  if (uri)
    return (
      <Image
        source={{ uri }}
        style={[styles.avatar, dimensions]}
        accessibilityLabel={`Foto de ${name}`}
      />
    );
  return (
    <View
      style={[styles.placeholder, dimensions]}
      accessibilityLabel={`Avatar de ${name}`}
    >
      <Text style={[styles.initials, { fontSize: size * 0.32 }]}>
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { backgroundColor: colors.lavender },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lavender,
  },
  initials: { color: colors.primaryDark, fontWeight: '800' },
});
