import { type ReactNode, useCallback, useEffect, useRef } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppIcon } from '@/components/AppIcon';
import { colors, spacing } from '@/theme/colors';
import { authStyles as styles } from './styles';

type Props = {
  headline: string;
  intro: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthLayout({ headline, intro, children, footer }: Props) {
  const scrollRef = useRef<ScrollView>(null);
  const frameRef = useRef<number | null>(null);

  const revealFocusedInput = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      const input = TextInput.State.currentlyFocusedInput();
      if (input && Keyboard.isVisible()) {
        scrollRef.current?.scrollResponderScrollNativeHandleToKeyboard(
          input,
          spacing.lg,
          true,
        );
      }
    });
  }, []);

  useEffect(() => {
    const subscription = Keyboard.addListener(
      'keyboardDidShow',
      revealFocusedInput,
    );
    return () => {
      subscription.remove();
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, [revealFocusedInput]);

  return (
    <SafeAreaView
      style={styles.safe}
      edges={Platform.OS === 'ios' ? [] : ['top', 'right', 'bottom', 'left']}
    >
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.fill}
          contentContainerStyle={styles.content}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === 'ios' ? 'interactive' : 'on-drag'
          }
          onFocus={revealFocusedInput}
          onLayout={revealFocusedInput}
        >
          <View style={styles.form}>
            <View style={styles.header}>
              <View style={styles.logo}>
                <AppIcon name="sparkles" size={32} color={colors.surface} />
              </View>
              <Text style={styles.brand}>Twitter</Text>
              <Text style={styles.headline}>{headline}</Text>
              <Text style={styles.intro}>{intro}</Text>
            </View>
            <View style={styles.card}>{children}</View>
            <View>{footer}</View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
