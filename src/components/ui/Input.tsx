import React, { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { fontSize, fontFamily, radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { AppText } from './AppText';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  hint?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}

export function Input({
  label,
  error,
  hint,
  left,
  right,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...rest
}: InputProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText variant="caption" muted uppercase style={{ marginBottom: spacing.xs }}>
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: error ? colors.expense : focused ? colors.accent : colors.border,
          },
        ]}
      >
        {left ? <View style={styles.adornment}>{left}</View> : null}
        <TextInput
          {...rest}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          placeholderTextColor={colors.textFaint}
          selectionColor={colors.accent}
          style={[
            styles.input,
            { color: colors.text, fontFamily: fontFamily.regular, fontSize: fontSize.body },
            style,
          ]}
        />
        {right ? <View style={styles.adornment}>{right}</View> : null}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.expense} style={{ marginTop: spacing.xxs }}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" muted style={{ marginTop: spacing.xxs }}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    minHeight: 54,
  },
  input: {
    flex: 1,
    paddingVertical: spacing.sm,
  },
  adornment: {
    paddingRight: spacing.xs,
  },
});
