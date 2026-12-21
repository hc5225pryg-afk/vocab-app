import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import theme from '../styles/theme';

/**
 * ProgressBar 進度條元件
 *
 * Props:
 *   current  - 目前完成數量 (number)
 *   total    - 總數量 (number)
 *   height   - 進度條高度，預設 8 (number, optional)
 *   showText - 是否顯示文字，預設 true (boolean, optional)
 *   style    - 額外樣式 (ViewStyle, optional)
 */
const ProgressBar = ({ current = 0, total = 1, height = 8, showText = true, style }) => {
  const safeTotal = Math.max(total, 1);
  const progress = Math.min(current / safeTotal, 1);
  const percentage = Math.round(progress * 100);

  return (
    <View style={[styles.container, style]}>
      {showText && (
        <View style={styles.textRow}>
          <Text style={styles.progressCount}>
            {current}
            <Text style={styles.progressTotal}> / {safeTotal}</Text>
          </Text>
          <Text style={styles.progressPercent}>{percentage}%</Text>
        </View>
      )}
      <View style={[styles.track, { height }]}>
        <View style={[styles.fill, { width: `${percentage}%`, height }]}>
          {/* 漸層模擬：疊加兩層半透明色塊 */}
          <View style={[StyleSheet.absoluteFill, styles.gradientBase]} />
          <View style={[StyleSheet.absoluteFill, styles.gradientOverlay]} />
          {/* 高光效果 */}
          <View style={styles.sheen} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },

  textRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: theme.spacing.xs,
  },

  progressCount: {
    fontSize: theme.fonts.sizes.medium,
    fontWeight: theme.fonts.weights.bold,
    color: theme.colors.text,
  },

  progressTotal: {
    fontSize: theme.fonts.sizes.medium,
    fontWeight: theme.fonts.weights.regular,
    color: theme.colors.textSecondary,
  },

  progressPercent: {
    fontSize: theme.fonts.sizes.small,
    fontWeight: theme.fonts.weights.semibold,
    color: theme.colors.textSecondary,
  },

  track: {
    width: '100%',
    backgroundColor: theme.colors.cardHighlight,
    borderRadius: theme.borderRadius.full,
    overflow: 'hidden',
  },

  fill: {
    borderRadius: theme.borderRadius.full,
    overflow: 'hidden',
    minWidth: 4, // 即使 0% 也有微小圓角
  },

  // 用 primary 藍色當底
  gradientBase: {
    backgroundColor: theme.colors.primary, // #4361ee
  },

  // 疊一層半透明紫色，右側越深 → 模擬 blue→purple 漸層
  gradientOverlay: {
    backgroundColor: theme.colors.secondary, // #7209b7
    opacity: 0.45,
  },

  // 頂部高光條
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderTopLeftRadius: theme.borderRadius.full,
    borderTopRightRadius: theme.borderRadius.full,
  },
});

export default ProgressBar;
