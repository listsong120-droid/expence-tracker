import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../../constants/categories';
import { haptics } from '../../services/haptics';
import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';

export function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ marginTop: spacing.lg }}>
      <AppText variant="caption" muted uppercase style={{ marginBottom: spacing.xs }}>
        Colour
      </AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {CATEGORY_COLORS.map((color) => (
          <PressableScale
            key={color}
            onPress={() => {
              haptics.select();
              onChange(color);
            }}
            haptic="none"
            style={[
              styles.swatch,
              {
                backgroundColor: color,
                borderColor: value === color ? colors.text : 'transparent',
              },
            ]}
            accessibilityLabel={`Colour ${color}`}
          >
            <View />
          </PressableScale>
        ))}
      </ScrollView>
    </View>
  );
}

export function IconPicker({ value, onChange }: { value: string; onChange: (icon: string) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ marginTop: spacing.lg }}>
      <AppText variant="caption" muted uppercase style={{ marginBottom: spacing.xs }}>
        Icon
      </AppText>
      <View style={styles.iconGrid}>
        {CATEGORY_ICONS.map((icon) => (
          <PressableScale
            key={icon}
            onPress={() => {
              haptics.select();
              onChange(icon);
            }}
            haptic="none"
            style={[
              styles.iconCell,
              {
                backgroundColor: value === icon ? colors.accentSoft : colors.surfaceAlt,
                borderColor: value === icon ? colors.accent : colors.border,
              },
            ]}
            accessibilityLabel={`Icon ${icon}`}
          >
            <Icon name={icon} size={18} color={value === icon ? colors.accent : colors.textMuted} />
          </PressableScale>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  iconCell: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
