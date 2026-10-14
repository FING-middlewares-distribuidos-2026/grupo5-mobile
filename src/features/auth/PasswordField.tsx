import { type Ref, useState } from 'react';
import { Pressable, TextInput, type TextInputProps, View } from 'react-native';
import { AppIcon } from '@/components/AppIcon';
import { colors } from '@/theme/colors';
import { authStyles as styles } from './styles';

type Props = Omit<TextInputProps, 'secureTextEntry'> & {
  ref?: Ref<TextInput>;
};

export function PasswordField({
  ref,
  editable = true,
  style,
  ...props
}: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={[styles.input, styles.passwordContainer]}>
      <TextInput
        {...props}
        ref={ref}
        editable={editable}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={colors.muted}
        style={[styles.input, styles.passwordInput, style]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          visible ? 'Ocultar contraseña' : 'Mostrar contraseña'
        }
        accessibilityState={{ disabled: !editable }}
        disabled={!editable}
        onPress={() => setVisible((current) => !current)}
        style={({ pressed }) => [
          styles.passwordToggle,
          pressed && styles.passwordTogglePressed,
        ]}
      >
        <AppIcon name={visible ? 'eye-off-outline' : 'eye-outline'} />
      </Pressable>
    </View>
  );
}
