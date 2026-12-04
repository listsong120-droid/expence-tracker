import React, { useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { TrendPoint } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { AppText } from '../ui/AppText';

export interface TrendChartProps {
  points: TrendPoint[];
  currency: string;
  height?: number;
  color?: string;
  masked?: boolean;
}

function buildSmoothPath(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let path = `M ${coords[0].x} ${coords[0].y}`;
  for (let index = 1; index < coords.length; index += 1) {
    const previous = coords[index - 1];
    const current = coords[index];
    const midX = (previous.x + current.x) / 2;
    path += ` C ${midX} ${previous.y}, ${midX} ${current.y}, ${current.x} ${current.y}`;
  }
  return path;
}

export function TrendChart({ points, currency, height = 150, color, masked }: TrendChartProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const stroke = color ?? colors.accent;

  const max = useMemo(() => {
    const highest = points.reduce((value, point) => Math.max(value, point.value), 0);
    return highest > 0 ? highest * 1.15 : 1;
  }, [points]);

  const chartHeight = height - 26;
  const coords = useMemo(() => {
    if (width === 0 || points.length === 0) return [];
    const step = points.length > 1 ? width / (points.length - 1) : width;
    return points.map((point, index) => ({
      x: points.length === 1 ? width / 2 : index * step,
      y: chartHeight - (point.value / max) * chartHeight,
    }));
  }, [chartHeight, max, points, width]);

  const linePath = useMemo(() => buildSmoothPath(coords), [coords]);
  const areaPath = useMemo(() => {
    if (coords.length === 0) return '';
    return `${linePath} L ${coords[coords.length - 1].x} ${chartHeight} L ${coords[0].x} ${chartHeight} Z`;
  }, [chartHeight, coords, linePath]);

  const activePoint = active !== null ? points[active] : null;
  const activeCoord = active !== null ? coords[active] : null;

  const handleLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const handleTouch = (locationX: number) => {
    if (points.length === 0 || width === 0) return;
    const step = points.length > 1 ? width / (points.length - 1) : width;
    const index = Math.max(0, Math.min(points.length - 1, Math.round(locationX / (step || 1))));
    setActive(index);
  };

  const tickIndexes = points.length <= 5 ? points.map((_, index) => index) : [
    0,
    Math.round((points.length - 1) / 3),
    Math.round(((points.length - 1) * 2) / 3),
    points.length - 1,
  ];

  return (
    <View style={{ height }}>
      <View style={styles.header}>
        <AppText variant="caption" muted>
          {activePoint ? activePoint.label : 'Spending'}
        </AppText>
        <AppText variant="caption" weight="semibold" color={activePoint ? colors.text : colors.textMuted} tabular>
          {formatCurrency(activePoint?.value ?? 0, currency, { masked, decimals: null })}
        </AppText>
      </View>

      <View
        style={styles.canvas}
        onLayout={handleLayout}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(event) => handleTouch(event.nativeEvent.locationX)}
        onResponderMove={(event) => handleTouch(event.nativeEvent.locationX)}
        onResponderRelease={() => setActive(null)}
        onResponderTerminate={() => setActive(null)}
      >
        {width > 0 ? (
          <Svg width={width} height={chartHeight}>
            <Defs>
              <LinearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={stroke} stopOpacity={0.32} />
                <Stop offset="1" stopColor={stroke} stopOpacity={0.02} />
              </LinearGradient>
            </Defs>

            {[0.25, 0.5, 0.75].map((fraction) => (
              <Path
                key={fraction}
                d={`M 0 ${chartHeight * fraction} L ${width} ${chartHeight * fraction}`}
                stroke={colors.border}
                strokeWidth={1}
                strokeDasharray="3 7"
              />
            ))}

            <Path d={areaPath} fill="url(#trendFill)" />
            <Path d={linePath} stroke={stroke} strokeWidth={2.5} fill="none" strokeLinecap="round" />

            {activeCoord ? (
              <>
                <Path
                  d={`M ${activeCoord.x} 0 L ${activeCoord.x} ${chartHeight}`}
                  stroke={colors.border}
                  strokeWidth={1}
                  strokeDasharray="3 5"
                />
                <Circle cx={activeCoord.x} cy={activeCoord.y} r={7} fill={stroke} opacity={0.22} />
                <Circle cx={activeCoord.x} cy={activeCoord.y} r={4} fill={stroke} stroke={colors.surface} strokeWidth={2} />
              </>
            ) : null}
          </Svg>
        ) : null}
      </View>

      <View style={styles.axis}>
        {points.length === 0 ? (
          <AppText variant="caption" muted>
            No spending in this period
          </AppText>
        ) : (
          points.map((point, index) =>
            tickIndexes.includes(index) ? (
              <AppText key={point.key} variant="micro" muted style={{ opacity: 0.85 }}>
                {point.label}
              </AppText>
            ) : (
              <View key={point.key} />
            ),
          )
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  canvas: {
    flex: 1,
  },
  axis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    paddingHorizontal: 2,
    borderRadius: radii.sm,
  },
});
