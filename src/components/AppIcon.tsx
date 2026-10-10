import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { colors } from '@/theme/colors';

type Props = {
  name: ComponentProps<typeof Ionicons>['name'];
  size?: number;
  color?: ComponentProps<typeof Ionicons>['color'];
};

export function AppIcon({ name, size = 22, color = colors.text }: Props) {
  return <Ionicons name={name} size={size} color={color} />;
}
