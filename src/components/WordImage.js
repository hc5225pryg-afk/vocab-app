import React, { useState } from 'react';
import { View, Image, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { COLORS, SPACING, RADIUS } from '../styles/theme';
import { getWordVisual } from '../utils/wordImages';

/**
 * 單字圖片元件
 * 使用 Pollinations AI 免費生成與單字相關的圖片
 * 載入中或失敗時顯示 emoji 備用圖示
 */
export default function WordImage({ word, meaning, size = 140 }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const visual = getWordVisual(word);

  // 用英文單字建立圖片提示詞，生成簡潔的圖解
  const prompt = encodeURIComponent(
    `simple flat illustration of "${word}" (${meaning}), minimal clean icon style, centered, solid pastel background, no text, no letters`
  );
  const imageUrl = `https://image.pollinations.ai/prompt/${prompt}?width=${size * 2}&height=${size * 2}&nologo=true&seed=${word.length * 7}`;

  if (error) {
    // 備用：顯示大 emoji
    return (
      <View
        style={[
          styles.emojiContainer,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: visual.color + '25',
          },
        ]}
      >
        <Text style={[styles.emoji, { fontSize: size * 0.45 }]}>
          {visual.emoji}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.imageContainer,
        {
          width: size,
          height: size,
          borderRadius: RADIUS.lg,
          borderColor: visual.color + '40',
        },
      ]}
    >
      {loading && (
        <View style={styles.loadingOverlay}>
          <Text style={[styles.loadingEmoji, { fontSize: size * 0.3 }]}>
            {visual.emoji}
          </Text>
          <ActivityIndicator
            size="small"
            color={visual.color}
            style={styles.spinner}
          />
        </View>
      )}
      <Image
        source={{ uri: imageUrl }}
        style={[
          styles.image,
          {
            width: size,
            height: size,
            borderRadius: RADIUS.lg,
            opacity: loading ? 0 : 1,
          },
        ]}
        onLoad={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          setError(true);
        }}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  imageContainer: {
    overflow: 'hidden',
    borderWidth: 2,
    backgroundColor: COLORS.cardLight,
    marginBottom: SPACING.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    position: 'absolute',
  },
  loadingOverlay: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingEmoji: {
    marginBottom: SPACING.xs,
  },
  spinner: {
    marginTop: 4,
  },
  emojiContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  emoji: {
    textAlign: 'center',
  },
});
