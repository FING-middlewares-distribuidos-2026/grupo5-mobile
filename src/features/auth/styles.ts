import { StyleSheet } from 'react-native';
import { colors, radius, spacing } from '@/theme/colors';

export const authStyles = StyleSheet.create({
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
});
