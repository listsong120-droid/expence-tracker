import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { Category } from '../../types';
import { haptics } from '../../services/haptics';
import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';

export interface CategoryPickerProps {
  categories: Category[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  error?: string | null;
}

export function CategoryPicker({ categories, selectedId, onSelect, error }: CategoryPickerProps) {
  const { colors } = useTheme();

  return (
    <View style={{ marginTop: spacing.lg }}>
      <View style={styles.header}>
        <AppText variant="caption" muted uppercase>
          Category
        </AppText>
        {error ? (
          <AppText variant="caption" color={colors.expense}>
            {error}
          </AppText>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.xs, paddingRight: spacing.lg }}
      >
        {categories.map((category) => {
          const selected = category.id === selectedId;
          return (
            <PressableScale
              key={category.id}
              onPress={() => {
                haptics.select();
                onSelect(category.id);
              }}
              haptic="none"
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? `${category.color}22` : colors.surfaceAlt,
                  borderColor: selected ? category.color : colors.border,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <Icon name={category.icon} size={16} color={category.color} />
              <AppText
                variant="caption"
                weight="semibold"
                color={selected ? colors.text : colors.textMuted}
                style={{ marginTop: 6 }}
                numberOfLines={1}
              >
                {category.name}
              </AppText>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chip: {
    width: 92,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
  },
});
