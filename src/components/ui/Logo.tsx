import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { radii } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { AppText } from './AppText';

export function Logo({ size = 64 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <LinearGradient
      colors={[colors.gradientAccentStart, colors.gradientAccentEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.logo,
        { width: size, height: size, borderRadius: size * 0.3 },
      ]}
    >
      <View style={[styles.glow, { width: size * 0.7, height: size * 0.7, borderRadius: size }]} />
      <AppText
        weight="extrabold"
        color={colors.onAccent}
        style={{ fontSize: size * 0.52, lineHeight: size * 0.64 }}
      >
        S
      </AppText>
    </LinearGradient>
  );
}

export function Wordmark({ size = 'display' }: { size?: 'title' | 'display' | 'hero' }) {
  const { colors } = useTheme();
  return (
    <AppText variant={size} weight="extrabold" style={{ letterSpacing: 1.4 }}>
      SPENDLY
      <AppText variant={size} weight="extrabold" color={colors.accent} style={{ letterSpacing: 1.4 }}>
        .
      </AppText>
    </AppText>
  );
}

const styles = StyleSheet.create({
  logo: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radii.lg,
  },
  glow: {
    position: 'absolute',
    top: -12,
    right: -12,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
});
