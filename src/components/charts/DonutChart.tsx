import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { AppText } from '../ui/AppText';
import { PressableScale } from '../ui/PressableScale';

export interface DonutSlice {
  key: string;
  label: string;
  value: number;
  color: string;
  percentage: number;
}

export interface DonutChartProps {
  slices: DonutSlice[];
  size?: number;
  thickness?: number;
  centerLabel: string;
  centerValue: string;
  legend?: boolean;
  onSelect?: (key: string | null) => void;
}

export function DonutChart({
  slices,
  size = 168,
  thickness = 18,
  centerLabel,
  centerValue,
  legend = true,
  onSelect,
}: DonutChartProps) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<string | null>(null);

  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = useMemo(() => slices.reduce((sum, slice) => sum + slice.value, 0), [slices]);

  const arcs = slices.map((slice, index) => {
    const fraction = total > 0 ? slice.value / total : 0;
    const consumed =
      total > 0
        ? slices.slice(0, index).reduce((sum, item) => sum + item.value, 0) / total
        : 0;
    return {
      ...slice,
      dash: Math.max(fraction * circumference - 3, 0),
      offset: -consumed * circumference,
    };
  });

  const handleSelect = (key: string) => {
    const next = selected === key ? null : key;
    setSelected(next);
    onSelect?.(next);
  };

  return (
    <View style={styles.wrapper}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size}>
          <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={colors.surfaceAlt}
              strokeWidth={thickness}
              fill="none"
            />
            {arcs.map((arc) => {
              const dimmed = selected !== null && selected !== arc.key;
              return (
                <Circle
                  key={arc.key}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={arc.color}
                  strokeWidth={selected === arc.key ? thickness + 4 : thickness}
                  strokeDasharray={`${arc.dash} ${circumference}`}
                  strokeDashoffset={arc.offset}
                  strokeLinecap="round"
                  fill="none"
                  opacity={dimmed ? 0.28 : 1}
                />
              );
            })}
          </G>
        </Svg>
        <View style={styles.center} pointerEvents="none">
          <AppText variant="micro" muted uppercase>
            {centerLabel}
          </AppText>
          <AppText variant="title" weight="bold" tabular style={{ marginTop: 2 }}>
            {centerValue}
          </AppText>
        </View>
      </View>

      {legend ? (
        <View style={styles.legend}>
          {slices.map((slice) => (
            <PressableScale
              key={slice.key}
              haptic="select"
              onPress={() => handleSelect(slice.key)}
              style={[
                styles.legendRow,
                {
                  backgroundColor: selected === slice.key ? colors.surfaceAlt : 'transparent',
                },
              ]}
            >
              <View style={[styles.dot, { backgroundColor: slice.color }]} />
              <AppText variant="label" numberOfLines={1} style={{ flex: 1 }} color={selected === slice.key ? colors.text : colors.textMuted}>
                {slice.label}
              </AppText>
              <AppText variant="caption" weight="semibold" tabular>
                {Math.round(slice.percentage)}%
              </AppText>
            </PressableScale>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  legend: {
    flex: 1,
    gap: 2,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: spacing.xs,
    borderRadius: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
});
