import React, { useState } from 'react';
import { View, Image, Text, StyleSheet, Platform, Dimensions } from 'react-native';
import { getWordVisual } from '../utils/wordImages';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * 單字圖片元件 — 自適應寬度，固定比例
 */
export default function WordImage({ word, meaning, height = 220 }) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const visual = getWordVisual(word);

  const prompt = encodeURIComponent(
    `realistic scene of "${word}" meaning "${meaning}", cinematic, detailed, no text no letters`
  );
  const imgUrl = `https://image.pollinations.ai/prompt/${prompt}?width=800&height=500&nologo=true&seed=${word.length * 13}`;

  if (error) {
    return (
      <View style={[styles.fallback, { height }]}>
        <Text style={styles.fallbackEmoji}>{visual.emoji}</Text>
        <Text style={styles.fallbackLabel}>{visual.label}</Text>
      </View>
    );
  }

  // Web: 用原生 img 標籤確保正確顯示
  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, { height }]}>
        {!loaded && (
          <View style={[styles.fallback, { height }]}>
            <Text style={styles.fallbackEmoji}>{visual.emoji}</Text>
            <Text style={styles.loadingText}>圖片載入中...</Text>
          </View>
        )}
        <img
          src={imgUrl}
          alt={word}
          style={{
            width: '100%',
            height: height,
            objectFit: 'cover',
            display: loaded ? 'block' : 'none',
            borderRadius: 0,
          }}
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
        />
      </View>
    );
  }

  // Native: 用 RN Image
  return (
    <View style={[styles.container, { height }]}>
      {!loaded && (
        <View style={[styles.fallback, { height }]}>
          <Text style={styles.fallbackEmoji}>{visual.emoji}</Text>
        </View>
      )}
      <Image
        source={{ uri: imgUrl }}
        style={{ width: '100%', height, opacity: loaded ? 1 : 0 }}
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#e8e8e8',
  },
  fallback: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0ebe3',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  fallbackEmoji: { fontSize: 56 },
  fallbackLabel: { fontSize: 14, color: '#999', marginTop: 4 },
  loadingText: { fontSize: 12, color: '#aaa', marginTop: 6 },
});
