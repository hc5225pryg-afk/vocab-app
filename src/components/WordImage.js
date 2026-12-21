import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { getWordVisual } from '../utils/wordImages';

/**
 * 單字圖卡 — 用精美 emoji + 漸層背景，不需要網路
 * 每個分類有獨特的配色方案
 */

const CATEGORY_STYLES = {
  office:        { bg: '#dbeafe', accent: '#3b82f6', dark: '#1e3a5f' },
  meeting:       { bg: '#e0e7ff', accent: '#6366f1', dark: '#312e81' },
  finance:       { bg: '#d1fae5', accent: '#10b981', dark: '#064e3b' },
  travel:        { bg: '#cffafe', accent: '#06b6d4', dark: '#164e63' },
  hr:            { bg: '#ede9fe', accent: '#8b5cf6', dark: '#4c1d95' },
  marketing:     { bg: '#fce7f3', accent: '#ec4899', dark: '#831843' },
  legal:         { bg: '#fee2e2', accent: '#ef4444', dark: '#7f1d1d' },
  document:      { bg: '#fef3c7', accent: '#f59e0b', dark: '#78350f' },
  communication: { bg: '#d1fae5', accent: '#34d399', dark: '#065f46' },
  technology:    { bg: '#e0f2fe', accent: '#0ea5e9', dark: '#0c4a6e' },
  shipping:      { bg: '#ffedd5', accent: '#f97316', dark: '#7c2d12' },
  manufacture:   { bg: '#f3e8ff', accent: '#a855f7', dark: '#581c87' },
  time:          { bg: '#ffe4e6', accent: '#fb7185', dark: '#881337' },
  money:         { bg: '#d1fae5', accent: '#10b981', dark: '#064e3b' },
  people:        { bg: '#ede9fe', accent: '#8b5cf6', dark: '#4c1d95' },
  place:         { bg: '#fed7aa', accent: '#f97316', dark: '#7c2d12' },
  general:       { bg: '#e0e7ff', accent: '#6366f1', dark: '#312e81' },
};

export default function WordImage({ word, meaning, height = 220 }) {
  const visual = getWordVisual(word);
  const catStyle = CATEGORY_STYLES[visual.category] || CATEGORY_STYLES.general;

  return (
    <View style={[styles.container, { height, backgroundColor: catStyle.bg }]}>
      {/* 裝飾圓形 */}
      <View style={[styles.circle1, { backgroundColor: catStyle.accent + '20' }]} />
      <View style={[styles.circle2, { backgroundColor: catStyle.accent + '15' }]} />
      <View style={[styles.circle3, { backgroundColor: catStyle.accent + '10' }]} />

      {/* 主要 Emoji */}
      <Text style={styles.emoji}>{visual.emoji}</Text>

      {/* 分類標籤 */}
      <View style={[styles.labelBg, { backgroundColor: catStyle.accent + '25' }]}>
        <Text style={[styles.labelText, { color: catStyle.dark }]}>{visual.label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  // 裝飾圓形背景
  circle1: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    top: -40,
    right: -40,
  },
  circle2: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    bottom: -30,
    left: -30,
  },
  circle3: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    top: 20,
    left: 40,
  },
  emoji: {
    fontSize: 80,
    marginBottom: 8,
  },
  labelBg: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
  },
  labelText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
