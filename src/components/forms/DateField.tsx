import React, { useState } from 'react';
import { Modal, Platform, StyleSheet, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { formatDate, parseISODate, toISODate } from '../../utils/date';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';

export interface DateFieldProps {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  minimumDate?: string;
  maximumDate?: string;
  allowClear?: boolean;
  error?: string | null;
}

export function DateField({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
  allowClear,
  error,
}: DateFieldProps) {
  const { colors } = useTheme();
  const [iosPicker, setIosPicker] = useState(false);
  const [draft, setDraft] = useState<Date>(parseISODate(value));

  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: parseISODate(value),
        mode: 'date',
        is24Hour: true,
        minimumDate: minimumDate ? parseISODate(minimumDate) : undefined,
        maximumDate: maximumDate ? parseISODate(maximumDate) : undefined,
        onChange: (event, selected) => {
          if (event.type === 'set' && selected) onChange(toISODate(selected));
        },
      });
      return;
    }
    setDraft(parseISODate(value));
    setIosPicker(true);
  };

  return (
    <View style={{ marginTop: spacing.lg }}>
      <AppText variant="caption" muted uppercase style={{ marginBottom: spacing.xs }}>
        {label}
      </AppText>
      <PressableScale
        onPress={open}
        haptic="tap"
        style={[
          styles.field,
          { backgroundColor: colors.surfaceAlt, borderColor: error ? colors.expense : colors.border },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatDate(value)}`}
      >
        <Icon name="calendar" size={16} color={colors.textMuted} />
        <AppText variant="body" style={{ flex: 1, marginLeft: spacing.xs }}>
          {formatDate(value)}
        </AppText>
        {allowClear && value ? (
          <AppText
            variant="caption"
            weight="semibold"
            color={colors.textMuted}
            onPress={() => onChange('')}
            style={{ paddingHorizontal: spacing.xs }}
          >
            Clear
          </AppText>
        ) : null}
        <Icon name="chevron-down" size={15} color={colors.textFaint} />
      </PressableScale>
      {error ? (
        <AppText variant="caption" color={colors.expense} style={{ marginTop: 4 }}>
          {error}
        </AppText>
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal visible={iosPicker} transparent animationType="fade" onRequestClose={() => setIosPicker(false)}>
          <View style={styles.modalRoot}>
            <PressableScale onPress={() => setIosPicker(false)} haptic="none" style={StyleSheet.absoluteFill}>
              <View />
            </PressableScale>
            <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <AppText variant="title" style={{ marginBottom: spacing.sm }}>
                {label}
              </AppText>
              <DateTimePicker
                value={draft}
                mode="date"
                display="spinner"
                themeVariant={colors.background === '#0B0F19' ? 'dark' : 'light'}
                minimumDate={minimumDate ? parseISODate(minimumDate) : undefined}
                maximumDate={maximumDate ? parseISODate(maximumDate) : undefined}
                onChange={(_, selected) => selected && setDraft(selected)}
              />
              <Button
                label="Done"
                onPress={() => {
                  onChange(toISODate(draft));
                  setIosPicker(false);
                }}
                fullWidth
                style={{ marginTop: spacing.sm }}
              />
            </View>
          </View>
        </Modal>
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
  modalRoot: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalCard: {
    borderRadius: radii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
  },
});
