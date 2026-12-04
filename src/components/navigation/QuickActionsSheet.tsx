import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { haptics } from '../../services/haptics';
import { AppText } from '../ui/AppText';
import { Icon, type IconName } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';
import { Sheet } from '../ui/Sheet';

export interface QuickActionsSheetProps {
  visible: boolean;
  onClose: () => void;
}

const ACTIONS: { type: 'expense' | 'income' | 'transfer'; label: string; description: string; icon: IconName }[] = [
  {
    type: 'expense',
    label: 'Add expense',
    description: 'Record money going out',
    icon: 'arrow-up-right',
  },
  {
    type: 'income',
    label: 'Add income',
    description: 'Log salary, refunds or gifts',
    icon: 'arrow-down-left',
  },
  {
    type: 'transfer',
    label: 'Transfer money',
    description: 'Move funds between accounts',
    icon: 'arrow-left-right',
  },
];

export function QuickActionsSheet({ visible, onClose }: QuickActionsSheetProps) {
  const { colors } = useTheme();

  return (
    <Sheet visible={visible} onClose={onClose} title="What would you like to do?" subtitle="Quick entry — it takes seconds.">
      <View style={{ gap: spacing.sm }}>
        {ACTIONS.map((action) => {
          const tint =
            action.type === 'expense'
              ? colors.expense
              : action.type === 'income'
                ? colors.income
                : colors.secondary;
          return (
            <PressableScale
              key={action.type}
              haptic="press"
              onPress={() => {
                onClose();
                haptics.tap();
                router.push({ pathname: '/transaction/add', params: { type: action.type } });
              }}
              style={[
                styles.action,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
              accessibilityRole="button"
              accessibilityLabel={action.label}
            >
              <View style={[styles.iconWrap, { backgroundColor: `${tint}22` }]}>
                <Icon name={action.icon} size={18} color={tint} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <AppText variant="bodyLg" weight="semibold">
                  {action.label}
                </AppText>
                <AppText variant="caption" muted style={{ marginTop: 1 }}>
                  {action.description}
                </AppText>
              </View>
              <Icon name="chevron-right" size={16} color={colors.textFaint} />
            </PressableScale>
          );
        })}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
